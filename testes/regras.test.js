import assert from "node:assert/strict";
import { test } from "node:test";
import * as r from "../regras.js";

const dia = "2026-12-31";
const peca = (status, valor = 1000) => ({ tipo: "Saia", servico: "", valor, status });

test("dinheiro", () => {
  assert.equal(r.paraCentavos("1.250,90"), 125090);
  assert.equal(r.paraCentavos("1.250"), 125000);
  assert.equal(r.paraCentavos("19,99"), 1999);
  assert.equal(r.paraCentavos("45,9"), 4590);
  assert.equal(r.paraCentavos(""), 0);
  assert.equal(r.emReais(123456789), "R$ 1.234.567,89");
  for (const ruim of ["abc", "-5", "1,999"]) assert.throws(() => r.paraCentavos(ruim));
});
test("datas e grupos na virada do ano", () => {
  assert.equal(r.somarDias(dia, 1), "2027-01-01");
  assert.equal(r.dataValida("2026-02-30"), false);
  assert.equal(r.grupoDoPedido("Recebido", "2027-01-01", dia), "Retirada amanhã");
  assert.equal(r.grupoDoPedido("Recebido", "2026-12-30", dia), "Atrasados");
  assert.equal(r.grupoDoPedido("Pronto", "2026-12-30", dia), "Esperando a cliente buscar");
});
test("status do pedido", () => {
  assert.equal(r.statusDoPedido([peca("Pronto"), peca("Recebido")]), "Em produção");
  assert.equal(r.statusDoPedido([peca("Pronto"), peca("Entregue")]), "Pronto");
});
test("whatsapp", () => {
  assert.equal(r.telefoneWhatsapp("(11) 91234-5678"), "5511912345678");
  assert.equal(r.telefoneWhatsapp("+55 11 91234-5678"), "5511912345678");
  assert.equal(r.linkWhatsapp("123", "oi"), "");
});
test("cópia de segurança", () => {
  const d = r.dadosVazios();
  d.clientes.push({ id: 4, nome: "Ana", telefone: "", observacao: "", busto: "", cintura: "70", quadril: "", comprimento: "" });
  d.pedidos.push({ id: 7, clienteId: 4, data: dia, retirada: dia, observacao: "", pago: 0, pecas: [peca("Pronto")] });
  const volta = r.lerCopia(JSON.stringify(d));
  assert.deepEqual(volta.pedidos, d.pedidos); assert.deepEqual(volta.clientes, d.clientes);
  assert.equal(volta.proximoPedido, 8);
  for (const estragar of [(x) => { x.app = "outro"; }, (x) => { x.pedidos[0].clienteId = 99; }, (x) => { x.pedidos[0].pecas = []; }, (x) => { x.pedidos[0].pago = "1"; }]) {
    const ruim = structuredClone(d); estragar(ruim);
    assert.throws(() => r.lerCopia(JSON.stringify(ruim)));
  }
  assert.throws(() => r.lerCopia("oi"));
});
test("lembrete de cópia depois de 7 dias", () => {
  const d = { ...r.dadosVazios(), desde: "2026-12-20", pedidos: [1] };
  assert.equal(r.precisaDeCopia(d, dia), true);
  assert.equal(r.precisaDeCopia({ ...d, copia: "2026-12-30" }, dia), false);
});
