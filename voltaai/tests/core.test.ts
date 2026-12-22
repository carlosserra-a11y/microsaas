import { test } from "node:test";
import assert from "node:assert/strict";
import * as c from "../src/lib/core.ts";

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
test("csv", () => {
  const r = c.parseCsv("nome;telefone;data\nBia;11988887777;01/12/2026\nRuim;1;x\nFutura;11988887777;01/01/2030", now);
  assert.deepEqual(r.rows, [{ name: "Bia", phone: "5511988887777", lastVisit: "2026-12-01" }]);
  assert.equal(r.invalid, 2);
});
