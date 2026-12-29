// Regras do ateliê: status, dinheiro, datas e mensagens. Não mexe na tela.
export const STATUS = ["Recebido", "Em produção", "Pronto", "Entregue"];
export const MEDIDAS = ["busto", "cintura", "quadril", "comprimento"];
export const GRUPOS = ["Atrasados", "Retirada hoje", "Retirada amanhã", "Esperando a cliente buscar",
  "Próximos 7 dias", "Mais para frente", "Entregues"];

// ---------- Datas (texto no formato 2026-12-29) ----------
export function paraIso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export const hoje = () => paraIso(new Date());
export function somarDias(iso, dias) {
  const [a, m, d] = iso.split("-").map(Number);
  return paraIso(new Date(a, m - 1, d + dias));
}
export const dataBr = (iso) => iso.split("-").reverse().join("/");
export function dataValida(iso) {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) && somarDias(iso, 0) === iso;
}

// ---------- Dinheiro (sempre em centavos, sem erro de arredondamento) ----------
export function paraCentavos(texto) {
  let t = String(texto ?? "").replace(/R\$|\s/g, "");
  if (!t) return 0;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(t)) throw new Error("Valor inválido. Escreva assim: 45 ou 45,90.");
  const [reais, centavos = ""] = t.split(".");
  return Number(reais) * 100 + Number(centavos.padEnd(2, "0"));
}
export function semCifrao(centavos) {
  const reais = String(Math.floor(centavos / 100)).replace(/\B(?=(\d{3})+$)/g, ".");
  return `${reais},${String(centavos % 100).padStart(2, "0")}`;
}
export const emReais = (centavos) => `R$ ${semCifrao(centavos)}`;

// ---------- Pedidos ----------
export function statusDoPedido(pecas) {
  const s = pecas.map((p) => p.status);
  if (s.every((x) => x === "Entregue")) return "Entregue";
  if (s.every((x) => x === "Pronto" || x === "Entregue")) return "Pronto";
  if (s.every((x) => x === "Recebido")) return "Recebido";
  return "Em produção";
}
export const proximoStatus = (s) => STATUS[STATUS.indexOf(s) + 1] ?? null;

export function grupoDoPedido(status, retirada, dia = hoje()) {
  if (status === "Entregue") return "Entregues";
  if (retirada < dia) return status === "Pronto" ? "Esperando a cliente buscar" : "Atrasados";
  if (retirada === dia) return "Retirada hoje";
  if (retirada === somarDias(dia, 1)) return "Retirada amanhã";
  return retirada <= somarDias(dia, 7) ? "Próximos 7 dias" : "Mais para frente";
}

// Junta o pedido com a cliente e calcula o que a tela precisa.
export function resumir(pedido, clientes, dia = hoje()) {
  const cliente = clientes.find((c) => c.id === pedido.clienteId);
  const status = statusDoPedido(pedido.pecas);
  const total = pedido.pecas.reduce((soma, p) => soma + p.valor, 0);
  return { ...pedido, cliente, status, total, falta: Math.max(total - pedido.pago, 0),
    grupo: grupoDoPedido(status, pedido.retirada, dia) };
}

// ---------- WhatsApp ----------
export function telefoneWhatsapp(telefone) {
  const n = String(telefone ?? "").replace(/\D/g, "").replace(/^0+/, "");
  if (n.length === 10 || n.length === 11) return `55${n}`;
  return (n.length === 12 || n.length === 13) && n.startsWith("55") ? n : "";
}
export function linkWhatsapp(telefone, texto) {
  const n = telefoneWhatsapp(telefone);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(texto)}` : "";
}
export function textoComprovante(atelie, p) {
  const linhas = [`*${atelie}*`, `Comprovante do pedido nº ${p.id}`, "", `Cliente: ${p.cliente.nome}`,
    `Data do pedido: ${dataBr(p.data)}`, `Data de retirada: ${dataBr(p.retirada)}`, "", "*Peças*",
    ...p.pecas.map((x) => `• ${x.tipo}${x.servico ? ` (${x.servico})` : ""}: ${emReais(x.valor)}`),
    "", `Total: ${emReais(p.total)}`, `Pago: ${emReais(p.pago)}`, `*Falta pagar: ${emReais(p.falta)}*`];
  if (p.observacao) linhas.push("", `Obs.: ${p.observacao}`);
  return [...linhas, "", "Obrigada pela preferência!"].join("\n");
}
export function textoPronto(atelie, p) {
  const falta = p.falta ? ` Falta pagar ${emReais(p.falta)}.` : "";
  return `Olá, ${p.cliente.nome}! Seu pedido nº ${p.id} está pronto para retirada.${falta}\n\n${atelie}`;
}

// ---------- Dados ----------
export function dadosVazios() {
  return { app: "bruniherigue", versao: 1, atelie: "Bruniherigue Artesanatos", desde: hoje(), copia: "",
    proximoCliente: 1, proximoPedido: 1, clientes: [], pedidos: [] };
}

// Confere uma cópia de segurança antes de aceitar. Nunca aceita dados pela metade.
export function lerCopia(texto) {
  const erro = new Error("Este arquivo não é uma cópia do app ou está estragado.");
  let d;
  try { d = JSON.parse(texto); } catch { throw erro; }
  const id = (n) => Number.isSafeInteger(n) && n > 0;
  const dinheiro = (n) => Number.isSafeInteger(n) && n >= 0;
  const t = (x) => (typeof x === "string" ? x : "");
  if (d?.app !== "bruniherigue" || d.versao !== 1 || !Array.isArray(d.clientes) || !Array.isArray(d.pedidos)) throw erro;
  const clientes = d.clientes.map((c) => {
    if (!id(c?.id) || !t(c.nome)) throw erro;
    return { id: c.id, nome: c.nome, telefone: t(c.telefone), observacao: t(c.observacao),
      ...Object.fromEntries(MEDIDAS.map((m) => [m, t(c[m])])) };
  });
  const ids = new Set(clientes.map((c) => c.id));
  const pedidos = d.pedidos.map((p) => {
    if (!id(p?.id) || !ids.has(p.clienteId) || !dataValida(t(p.data)) || !dataValida(t(p.retirada))
      || !dinheiro(p.pago) || !Array.isArray(p.pecas) || !p.pecas.length) throw erro;
    return { id: p.id, clienteId: p.clienteId, data: p.data, retirada: p.retirada, pago: p.pago,
      observacao: t(p.observacao), pecas: p.pecas.map((x) => {
        if (!t(x?.tipo) || !dinheiro(x.valor) || !STATUS.includes(x.status)) throw erro;
        return { tipo: x.tipo, servico: t(x.servico), valor: x.valor, status: x.status };
      }) };
  });
  if (ids.size !== clientes.length || new Set(pedidos.map((p) => p.id)).size !== pedidos.length) throw erro;
  const maior = (lista) => Math.max(0, ...lista.map((x) => x.id)) + 1;
  return { ...dadosVazios(), atelie: t(d.atelie) || "Bruniherigue Artesanatos", clientes, pedidos,
    proximoCliente: Math.max(maior(clientes), id(d.proximoCliente) ? d.proximoCliente : 1),
    proximoPedido: Math.max(maior(pedidos), id(d.proximoPedido) ? d.proximoPedido : 1) };
}
export function precisaDeCopia(dados, dia = hoje()) {
  return dados.pedidos.length > 0 && somarDias(dados.copia || dados.desde, 7) <= dia;
}
