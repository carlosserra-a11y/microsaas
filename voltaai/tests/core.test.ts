import { test } from "node:test";
import assert from "node:assert/strict";
import * as c from "../src/lib/core.ts";
import { diff } from "../src/lib/cloud.ts";

const s = { id: "s", name: "Cílios", intervalDays: 18, price: 100 };
const client = (lastVisit: string, extra = {}) =>
  ({ id: "1", name: "Ana Souza", phone: "5511999998888", serviceId: "s", lastVisit, value: 100, ...extra });
const now = "2026-12-21";

test("datas e listas", () => {
  assert.equal(c.addDays("2026-12-21", 18), "2027-01-08");
  assert.equal(c.bucketOf(client("2026-12-03"), s, now), "atrasadas");
  assert.equal(c.bucketOf(client("2026-12-08"), s, now), "semana");
  assert.equal(c.bucketOf(client("2026-12-20"), s, now), null);
  assert.equal(c.bucketOf(client("2026-09-01"), s, now), "sumidas");
});
test("status esconde e devolve", () => {
  assert.equal(c.bucketOf(client("2026-11-25", { status: "nao_quer" }), s, now), null);
  assert.equal(c.bucketOf(client("2026-11-25", { status: "sem_resposta", statusAt: "2026-12-20" }), s, now), null);
  assert.equal(c.bucketOf(client("2026-11-25", { status: "sem_resposta", statusAt: "2026-12-17" }), s, now), "atrasadas");
});
test("receita recuperada só com contato antes", () => {
  const base = { services: [s], visits: [], contacts: [], clients: [client("2026-11-25", { contactedAt: "2026-12-19" })] };
  const after = c.registerVisit(base, "1", now);
  assert.equal(after.visits[0].recovered, true);
  assert.equal(c.monthStats(after, now).revenue, 100);
  assert.equal(c.registerVisit(after, "1", now).visits.length, 1);
  const semContato = c.registerVisit({ ...base, clients: [client("2026-11-25")] }, "1", now);
  assert.equal(c.monthStats(semContato, now).revenue, 0);
});
test("telefone e mensagem", () => {
  assert.equal(c.normalizePhone("(11) 99999-8888"), "5511999998888");
  assert.equal(c.normalizePhone("123"), null);
  assert.equal(c.fillMessage("Oi {nome}, {servico}", "Ana Souza", "Cílios"), "Oi Ana, cílios");
});
test("pix", () => {
  assert.equal(c.crc16("123456789"), "29B1");
  // exemplo do Manual do BR Code (Banco Central)
  const ex = "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304";
  assert.equal(c.crc16(ex), "1D3D");
  const p = c.pixPayload({ key: "11999998888", type: "telefone", name: "Júlia", city: "São Paulo", amount: 30 })!;
  assert.ok(p.includes("0114+5511999998888") && p.includes("540530.00") && p.includes("6009SAO PAULO"));
  assert.equal(c.crc16(p.slice(0, -4)), p.slice(-4));
  assert.equal(c.pixPayload({ key: "x", type: "email", name: "a", city: "b", amount: 1 }), null);
});
test("dados salvos adulterados não quebram o app", () => {
  for (const bad of [null, 1, "x", [], { clients: "x", services: 3, visits: [null], profile: [] }])
    assert.deepEqual(c.sanitizeData(bad), { services: [], clients: [], visits: [], contacts: [] });
  const d = c.sanitizeData({
    profile: { name: "Ju\u202Elia\u0000", pixType: "hack", message: "a\nb" },
    clients: [client("2026-12-01"), client("2026-99-99"), client("2026-12-01", { phone: "javascript:alert(1)" }),
      client("2026-12-01", { value: 1e999, status: "x", name: "a".repeat(500), extra: 1 })],
  });
  assert.equal(d.profile!.name, "Julia");
  assert.equal(d.profile!.pixType, "telefone");
  assert.equal(d.profile!.message, "a\nb");
  assert.equal(d.clients.length, 2);
  assert.equal(d.clients[1].name.length, c.MAX.name);
  assert.equal(d.clients[1].value, 0);
  assert.equal(d.clients[1].status, undefined);
  assert.ok(!("extra" in d.clients[1]));
  assert.deepEqual(c.sanitizeData(JSON.parse(JSON.stringify(d))), d); // salvar e reabrir não muda nada
});
test("mensagem e link não aceitam injeção", () => {
  assert.equal(c.fillMessage("Oi {nome}, {servico}", "$& x", "{nome}"), "Oi $&, {nome}");
  const u = new URL(c.waLink("5511999998888", "a&phone=1#x"));
  assert.equal(u.host + u.pathname, "wa.me/5511999998888");
  assert.equal([...u.searchParams].length, 1);
});
test("pix recusa chave e valor errados", () => {
  assert.equal(c.pixKey("529.982.247-25", "cpf"), "52998224725");
  assert.equal(c.pixKey("529.982.247-26", "cpf"), null);
  assert.equal(c.pixKey("111.111.111-11", "cpf"), null);
  assert.equal(c.pixKey("11.222.333/0001-81", "cpf"), "11222333000181");
  assert.equal(c.pixKey("11.222.333/0001-82", "cpf"), null);
  assert.equal(c.pixKey("-".repeat(36), "aleatoria"), null);
  assert.equal(c.pixKey("ana@exámple.com", "email"), null);
  assert.equal(c.pixKey("Ana.b@example.com", "email"), "ana.b@example.com");
  for (const amount of [0, 0.001, -1, NaN, Infinity, 1e9])
    assert.equal(c.pixPayload({ key: "11999998888", type: "telefone", name: "a", city: "b", amount }), null);
});
test("nuvem envia só o que mudou, na ordem certa", () => {
  const empty = c.sanitizeData({});
  const a = c.sanitizeData({ profile: { name: "Ju" }, services: [s], clients: [client("2026-12-01")], visits: [], contacts: [] });
  assert.deepEqual(diff(empty, a).map((x) => x.op), ["profile", "insert", "insert"]);
  assert.deepEqual(diff(a, c.sanitizeData(a)), []);
  const visited = diff(a, c.registerVisit(a, "1", now));
  assert.deepEqual(visited.map((x) => [x.op, "table" in x && x.table]), [["update", "clients"], ["insert", "visits"]]);
  const twice = { ...a, contacts: [{ clientId: "1", date: now }, { clientId: "1", date: now }, { clientId: "sumiu", date: now }] };
  assert.equal((diff(a, twice)[0] as { rows: unknown[] }).rows.length, 1);
  assert.deepEqual(diff(twice, { ...a, clients: [] }), [{ op: "delete", table: "clients", ids: ["1"] }]);
});
test("csv", () => {
  const r = c.parseCsv("nome;telefone;data\nBia;11988887777;01/12/2026\nRuim;1;x\nFutura;11988887777;01/01/2030", now);
  assert.deepEqual(r.rows, [{ name: "Bia", phone: "5511988887777", lastVisit: "2026-12-01" }]);
  assert.equal(r.invalid, 2);
});
