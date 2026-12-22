export type Service = { id: string; name: string; intervalDays: number; price: number };
export type ContactStatus = "agendou" | "sem_resposta" | "nao_quer";
export type Client = {
  id: string; name: string; phone: string; serviceId: string; lastVisit: string; value: number;
  status?: ContactStatus; statusAt?: string; contactedAt?: string;
};
export type Visit = { clientId: string; date: string; value: number; recovered: boolean };
export type Contact = { clientId: string; date: string };
export type Data = {
  profile?: { name: string; specialty: string; pixKey: string; pixType: PixType; city: string; message: string };
  services: Service[]; clients: Client[]; visits: Visit[]; contacts: Contact[];
};
export type PixType = "cpf" | "telefone" | "email" | "aleatoria";

export const FREE_LIMIT = 30;
export const DEFAULT_MESSAGE = "Oi {nome}! Já está na hora da manutenção de {servico} Quer que eu reserve um horário para você?";
export const PRESETS: Record<string, Omit<Service, "id">[]> = {
  "Lash designer": [{ name: "Extensão de cílios", intervalDays: 18, price: 0 }],
  "Nail designer": [{ name: "Alongamento de unhas", intervalDays: 21, price: 0 }],
  "Designer de sobrancelhas": [{ name: "Design de sobrancelha", intervalDays: 20, price: 0 }],
};

const DAY = 86_400_000;
const utc = (iso: string) => Date.parse(iso + "T00:00:00Z");
export const addDays = (iso: string, n: number) => new Date(utc(iso) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / DAY);
export function today(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Data real no formato aaaa-mm-dd */
export const isDate = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(utc(v)) && addDays(v, 0) === v;

// --- Validação: nada entra no app nem sai do navegador sem passar por aqui ---
export const MAX = { name: 80, message: 600, city: 40, pixKey: 77, value: 99_999.99, csvBytes: 1_000_000 };
/** Tira caracteres de controle e os que invertem a direção do texto (usados para disfarçar nomes). */
export const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[^\P{Cc}\n]|\p{Bidi_Control}/gu, "").trim().slice(0, max) : "";
export const money = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(MAX.value, Math.max(0, Math.round(n * 100) / 100)) : 0;
};
const obj = (v: unknown) => (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
const list = (v: unknown) => (Array.isArray(v) ? v.map(obj) : []);
const PIX_TYPES: PixType[] = ["cpf", "telefone", "email", "aleatoria"];
const STATUSES: ContactStatus[] = ["agendou", "sem_resposta", "nao_quer"];

/** Reconstrói os dados campo a campo; o que não for válido fica de fora. */
export function sanitizeData(raw: unknown): Data {
  const d = obj(raw), p = obj(d.profile);
  const name = clean(p.name, MAX.name);
  const date = (v: unknown) => (isDate(v) ? v : undefined);
  return {
    ...(name && { profile: {
      name, specialty: clean(p.specialty, MAX.name), city: clean(p.city, MAX.city), pixKey: clean(p.pixKey, MAX.pixKey),
      pixType: PIX_TYPES.find((t) => t === p.pixType) ?? "telefone",
      message: clean(p.message, MAX.message) || DEFAULT_MESSAGE,
    } }),
    services: list(d.services).flatMap((s) => {
      const id = clean(s.id, 36), service = clean(s.name, MAX.name), days = Math.round(Number(s.intervalDays));
      return id && service ? [{ id, name: service, intervalDays: Math.min(365, Math.max(1, days || 21)), price: money(s.price) }] : [];
    }),
    clients: list(d.clients).flatMap((x) => {
      const id = clean(x.id, 36), client = clean(x.name, MAX.name), phone = normalizePhone(clean(x.phone, 30));
      return id && client && phone && isDate(x.lastVisit) ? [{
        id, name: client, phone, serviceId: clean(x.serviceId, 36), lastVisit: x.lastVisit, value: money(x.value),
        status: STATUSES.find((s) => s === x.status), statusAt: date(x.statusAt), contactedAt: date(x.contactedAt),
      }] : [];
    }),
    visits: list(d.visits).flatMap((v) => isDate(v.date) && clean(v.clientId, 36)
      ? [{ clientId: clean(v.clientId, 36), date: v.date, value: money(v.value), recovered: v.recovered === true }] : []),
    contacts: list(d.contacts).flatMap((v) => isDate(v.date) && clean(v.clientId, 36)
      ? [{ clientId: clean(v.clientId, 36), date: v.date }] : []),
  };
}

export type Bucket = "atrasadas" | "semana" | "sumidas";
export function bucketOf(c: Client, service: Service | undefined, now: string): Bucket | null {
  if (c.status === "nao_quer") return null;
  // "agendou" some por 14 dias, "sem resposta" por 3; depois volta para a lista
  if (c.status && c.statusAt && daysBetween(c.statusAt, now) < (c.status === "agendou" ? 14 : 3)) return null;
  const due = addDays(c.lastVisit, service?.intervalDays ?? 21);
  if (due <= now) return daysBetween(c.lastVisit, now) > 60 ? "sumidas" : "atrasadas";
  return daysBetween(now, due) <= 7 ? "semana" : null;
}

/** Recuperada = atendida até 30 dias depois de um contato feito desde a última visita. */
export function registerVisit(data: Data, clientId: string, now: string): Data {
  const c = data.clients.find((x) => x.id === clientId);
  if (!c || data.visits.some((v) => v.clientId === clientId && v.date === now)) return data;
  const recovered = !!c.contactedAt && daysBetween(c.contactedAt, now) <= 30;
  return {
    ...data,
    visits: [...data.visits, { clientId, date: now, value: c.value, recovered }],
    clients: data.clients.map((x) =>
      x.id === clientId ? { ...x, lastVisit: now, status: undefined, statusAt: undefined, contactedAt: undefined } : x),
  };
}

export function monthStats(data: Data, now: string) {
  const month = now.slice(0, 7);
  const back = data.visits.filter((v) => v.recovered && v.date.startsWith(month));
  return {
    called: new Set(data.contacts.filter((c) => c.date.startsWith(month)).map((c) => c.clientId)).size,
    returned: new Set(back.map((v) => v.clientId)).size,
    revenue: back.reduce((s, v) => s + v.value, 0),
  };
}

export function normalizePhone(raw: string): string | null {
  let d = raw.replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = "55" + d;
  return d.startsWith("55") && (d.length === 12 || d.length === 13) ? d : null;
}
export const fillMessage = (t: string, name: string, service: string) =>
  t.replace(/\{(nome|servico)\}/g, (_, k) => (k === "nome" ? name.split(" ")[0] : service.toLowerCase()));
export const waLink = (phone: string, text: string) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// --- Pix "copia e cola" (BR Code estático) ---
export function crc16(s: string): string {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(s)) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}
const field = (id: string, v: string) => id + String(v.length).padStart(2, "0") + v;
const ascii = (s: string, max: number) =>
  s.normalize("NFD").replace(/[^A-Za-z0-9 ]/g, "").trim().toUpperCase().slice(0, max);

/** Confere os dígitos verificadores, para o dinheiro não ir a outra pessoa por um erro de digitação. */
export function validDocument(d: string): boolean {
  if (!/^(\d{11}|\d{14})$/.test(d) || /^(\d)\1+$/.test(d)) return false;
  const cpf = d.length === 11;
  const digit = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (cpf ? len + 1 - i : ((len - 1 - i) % 8) + 2);
    return sum % 11 < 2 ? 0 : 11 - (sum % 11);
  };
  return digit(d.length - 2) === Number(d.at(-2)) && digit(d.length - 1) === Number(d.at(-1));
}
export function pixKey(key: string, type: PixType): string | null {
  const k = key.trim();
  if (type === "cpf") { const d = k.replace(/\D/g, ""); return validDocument(d) ? d : null; }
  if (type === "telefone") { const p = normalizePhone(k); return p ? "+" + p : null; }
  if (type === "email") return /^[\w.!#$%&'*+/=?^`{|}~-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(k) && k.length <= MAX.pixKey ? k.toLowerCase() : null;
  return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(k) ? k.toLowerCase() : null;
}
export function pixPayload(o: { key: string; type: PixType; name: string; city: string; amount: number }): string | null {
  const key = pixKey(o.key, o.type), name = ascii(o.name, 25), city = ascii(o.city, 15);
  if (!key || !name || !city || !(o.amount >= 0.01 && o.amount <= MAX.value)) return null;
  const body = field("00", "01") + field("26", field("00", "br.gov.bcb.pix") + field("01", key)) +
    field("52", "0000") + field("53", "986") + field("54", o.amount.toFixed(2)) + field("58", "BR") +
    field("59", name) + field("60", city) + field("62", field("05", "***")) + "6304";
  return body + crc16(body);
}

/** CSV: nome;telefone;data (dd/mm/aaaa ou aaaa-mm-dd). Aceita ; ou , */
export function parseCsv(text: string, now: string) {
  const rows: { name: string; phone: string; lastVisit: string }[] = [];
  let invalid = 0;
  for (const line of text.split(/\r?\n/).filter((l) => l.trim())) {
    const [rawName = "", tel = "", date = ""] = line.split(line.includes(";") ? ";" : ",").map((x) => x.trim());
    const name = clean(rawName, MAX.name);
    if (/^nome$/i.test(name)) continue;
    const phone = normalizePhone(tel);
    const br = date.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    const iso = !date ? now : br ? `${br[3]}-${br[2]}-${br[1]}` : date;
    const real = isDate(iso) && iso <= now;
    if (name && phone && real) rows.push({ name, phone, lastVisit: iso }); else invalid++;
  }
  return { rows, invalid };
}
