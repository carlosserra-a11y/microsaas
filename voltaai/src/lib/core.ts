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
  t.replaceAll("{nome}", name.split(" ")[0]).replaceAll("{servico}", service.toLowerCase());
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

export function pixKey(key: string, type: PixType): string | null {
  const k = key.trim();
  if (type === "cpf") { const d = k.replace(/\D/g, ""); return d.length === 11 || d.length === 14 ? d : null; }
  if (type === "telefone") { const p = normalizePhone(k); return p ? "+" + p : null; }
  if (type === "email") return /^\S+@\S+\.\S+$/.test(k) && k.length <= 77 ? k.toLowerCase() : null;
  return /^[0-9a-f-]{36}$/i.test(k) ? k.toLowerCase() : null;
}
export function pixPayload(o: { key: string; type: PixType; name: string; city: string; amount: number }): string | null {
  const key = pixKey(o.key, o.type), name = ascii(o.name, 25), city = ascii(o.city, 15);
  if (!key || !name || !city || !(o.amount > 0)) return null;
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
    const [name = "", tel = "", date = ""] = line.split(line.includes(";") ? ";" : ",").map((x) => x.trim());
    if (/^nome$/i.test(name)) continue;
    const phone = normalizePhone(tel);
    const br = date.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    const iso = !date ? now : br ? `${br[3]}-${br[2]}-${br[1]}` : date;
    const real = /^\d{4}-\d{2}-\d{2}$/.test(iso) && !Number.isNaN(utc(iso)) && addDays(iso, 0) === iso && iso <= now;
    if (name && phone && real) rows.push({ name, phone, lastVisit: iso }); else invalid++;
  }
  return { rows, invalid };
}
