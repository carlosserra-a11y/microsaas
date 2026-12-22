import type { SupabaseClient } from "@supabase/supabase-js";
import { sanitizeData, type Data } from "./core.ts";

type Row = Record<string, unknown>;
export type Step =
  | { op: "insert"; table: string; rows: Row[]; onConflict: string }
  | { op: "update"; table: string; id: string; row: Row }
  | { op: "delete"; table: string; ids: string[] }
  | { op: "profile"; row: Row };

function toRows(d: Data) {
  const services = new Set(d.services.map((s) => s.id)), clients = new Set(d.clients.map((c) => c.id));
  const byDay = <T extends { clientId: string; date: string }>(list: T[], row: (x: T) => Row) =>
    new Map(list.filter((x) => clients.has(x.clientId)).map((x) => [`${x.clientId}|${x.date}`, row(x)]));
  const p = d.profile;
  return {
    profile: p && { name: p.name, specialty: p.specialty, pix_key: p.pixKey, pix_type: p.pixType, city: p.city, message: p.message },
    services: new Map(d.services.map((s) => [s.id, { id: s.id, name: s.name, interval_days: s.intervalDays, price: s.price } as Row])),
    clients: new Map(d.clients.map((c) => [c.id, {
      id: c.id, service_id: services.has(c.serviceId) ? c.serviceId : d.services[0]?.id, name: c.name, phone: c.phone,
      last_visit: c.lastVisit, value: c.value, status: c.status ?? null, status_at: c.statusAt ?? null, contacted_at: c.contactedAt ?? null,
    } as Row])),
    visits: byDay(d.visits, (v) => ({ client_id: v.clientId, date: v.date, value: v.value, recovered: v.recovered })),
    contacts_log: byDay(d.contacts, (v) => ({ client_id: v.clientId, date: v.date })),
  };
}

/** O que mudou entre dois estados, na ordem que o banco aceita. Repetir os mesmos passos não duplica nada. */
export function diff(before: Data, after: Data): Step[] {
  const a = toRows(before), b = toRows(after), steps: Step[] = [];
  const same = (x: unknown, y: unknown) => JSON.stringify(x) === JSON.stringify(y);
  if (b.profile && !same(a.profile, b.profile)) steps.push({ op: "profile", row: b.profile });
  // Exclusões antes das inclusões, para liberar vaga no limite e o telefone. Visitas e contatos saem em cascata.
  const gone = [...a.clients.keys()].filter((id) => !b.clients.has(id));
  if (gone.length) steps.push({ op: "delete", table: "clients", ids: gone });
  for (const table of ["services", "clients", "visits", "contacts_log"] as const) {
    const fresh = [...b[table]].filter(([k]) => !a[table].has(k)).map(([, r]) => r);
    if (fresh.length) steps.push({ op: "insert", table, rows: fresh, onConflict: table === "services" || table === "clients" ? "id" : "user_id,client_id,date" });
    if (table === "services" || table === "clients")
      for (const [id, row] of b[table]) if (a[table].has(id) && !same(a[table].get(id), row)) steps.push({ op: "update", table, id, row });
  }
  return steps;
}

/** refused: o banco recusou (repetir não adianta). Caso contrário, foi conexão e vale tentar de novo. */
export class CloudError extends Error {
  refused: boolean; code: string;
  constructor(message: string, status: number, code = "") {
    super(message);
    this.code = code;
    this.refused = status >= 400 && status < 500 && ![401, 408, 429].includes(status);
  }
}
type Result = { error: { message: string; code?: string } | null; status: number };
const check = (r: Result) => { if (r.error) throw new CloudError(r.error.message, r.status, r.error.code); };

export async function push(db: SupabaseClient, userId: string, steps: Step[], stillValid: () => boolean) {
  for (const s of steps) {
    if (!stillValid()) return;
    if (s.op === "profile") check(await db.from("profiles").upsert({ user_id: userId, ...s.row }));
    if (s.op === "insert") check(await db.from(s.table).upsert(s.rows.map((r) => ({ user_id: userId, ...r })), { onConflict: s.onConflict, ignoreDuplicates: true }));
    if (s.op === "update") check(await db.from(s.table).update(s.row).eq("id", s.id));
    if (s.op === "delete") check(await db.from(s.table).delete().in("id", s.ids));
  }
}

const PAGE = 1000; // máximo que a API devolve por vez
async function all(db: SupabaseClient, table: string): Promise<Row[]> {
  const rows: Row[] = [];
  for (;;) {
    const r = await db.from(table).select("*").order("id").range(rows.length, rows.length + PAGE - 1);
    check(r);
    rows.push(...(r.data ?? []));
    if ((r.data?.length ?? 0) < PAGE) return rows;
  }
}
export async function fetchAll(db: SupabaseClient): Promise<Data> {
  const [profile, services, clients, visits, contacts] = await Promise.all([
    db.from("profiles").select("*").maybeSingle(), all(db, "services"), all(db, "clients"), all(db, "visits"), all(db, "contacts_log")]);
  check(profile);
  const p = profile.data;
  return sanitizeData({
    profile: p && { name: p.name, specialty: p.specialty, pixKey: p.pix_key, pixType: p.pix_type, city: p.city, message: p.message },
    services: services.map((s) => ({ id: s.id, name: s.name, intervalDays: s.interval_days, price: s.price })),
    clients: clients.map((c) => ({ id: c.id, name: c.name, phone: c.phone, serviceId: c.service_id, lastVisit: c.last_visit, value: c.value,
      status: c.status, statusAt: c.status_at, contactedAt: c.contacted_at })),
    visits: visits.map((v) => ({ clientId: v.client_id, date: v.date, value: v.value, recovered: v.recovered })),
    contacts: contacts.map((v) => ({ clientId: v.client_id, date: v.date })),
  });
}
