// Telas do app. As contas ficam em regras.js e os dados em banco.js.
import * as r from "./regras.js";
import { ler, mudar } from "./banco.js";
import { desenharComprovante } from "./imagem.js";

const app = document.getElementById("app");
let dados, instalar, comprovante;

// html`...` protege a tela: o que a pessoa digita nunca vira código.
class Html { constructor(t) { this.t = t; } }
const seguro = (x) => {
  if (x instanceof Html) return x.t;
  if (Array.isArray(x)) return x.map(seguro).join("");
  if (x === null || x === undefined || x === false) return "";
  return String(x).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
};
const html = (partes, ...valores) => new Html(partes.map((p, i) => p + (i < valores.length ? seguro(valores[i]) : "")).join(""));

const DESENHOS = {
  pedidos: '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7"/>',
  clientes: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3.5-7 8-7s8 2 8 7"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  mais: '<path d="M12 5v14M5 12h14"/>', voltar: '<path d="M15 5l-7 7 7 7"/>',
};
const icone = (n) => new Html(`<svg viewBox="0 0 24 24" aria-hidden="true">${DESENHOS[n]}</svg>`);
const n = (s) => r.STATUS.indexOf(s);
const etiqueta = (s) => html`<span class="etiqueta">${s}</span>`;
const plural = (q, um, varios) => `${q} ${q === 1 ? um : varios}`;

function recado(texto, tipo = "ok") {
  const el = document.getElementById("recado");
  el.textContent = texto; el.className = `mostra ${tipo}`;
  clearTimeout(recado.tempo);
  recado.tempo = setTimeout(() => { el.className = ""; }, tipo === "erro" ? 5000 : 2800);
}

function pagina({ titulo, voltar, conteudo, aba, inicio }) {
  document.title = `${titulo} · ${dados.atelie}`;
  const item = (id, destino, nome) => html`<a href="${destino}" ${aba === id && html`aria-current="page"`}>${icone(id)}${nome}</a>`;
  app.innerHTML = html`
    <header class="topo ${inicio ? "grande" : ""}"><div class="miolo">${inicio
      ? html`<h1><img src="logo.png" alt="${dados.atelie}" width="618" height="326"></h1>`
      : html`${voltar && html`<a class="voltar" href="${voltar}" aria-label="Voltar">${icone("voltar")}</a>`}<h1>${titulo}</h1>`}</div></header>
    <main class="miolo">${conteudo}</main>
    <nav class="menu" aria-label="Menu"><div>
      ${item("pedidos", "#/", "Pedidos")}
      ${item("clientes", "#/clientes", "Clientes")}
      ${item("ajustes", "#/ajustes", "Ajustes")}
      <a class="novo" href="#/pedidos/novo">${icone("mais")}Novo pedido</a>
    </div></nav>`.t;
}

// ---------- Pedidos ----------
const cartao = (p) => html`<a class="retalho s${n(p.status)}" href="#/pedidos/${p.id}">
  <span class="botao-costura">${p.id}</span>
  <span class="quem"><strong>${p.cliente.nome}</strong>
    <span>${p.pecas.slice(0, 3).map((x) => x.tipo).join(", ")}${p.pecas.length > 3 && ` e mais ${p.pecas.length - 3}`}</span>
    <span>Retirada ${r.dataBr(p.retirada)}</span>${p.falta > 0 && html`<span>Falta ${r.emReais(p.falta)}</span>`}</span>
  ${etiqueta(p.status)}</a>`;

const vazio = (titulo, texto) => html`<div class="vazio"><img src="coracao.png" alt="" width="150"><h2>${titulo}</h2><p>${texto}</p></div>`;

function telaInicio(q) {
  const busca = (q.get("busca") ?? "").trim(), ver = q.get("ver") ?? "abertos";
  const todos = dados.pedidos.map((p) => r.resumir(p, dados.clientes))
    .sort((a, b) => a.retirada.localeCompare(b.retirada) || a.id - b.id);
  const abertos = todos.filter((p) => p.status !== "Entregue");
  const atrasados = abertos.filter((p) => p.grupo === "Atrasados");
  const prontos = abertos.filter((p) => p.status === "Pronto");
  let lista = { atrasados, prontos, entregues: todos.filter((p) => p.status === "Entregue").reverse() }[ver] ?? abertos;
  if (busca) {
    const limpar = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const t = limpar(busca);
    lista = todos.filter((p) => limpar(p.cliente.nome).includes(t) || String(p.id) === t || p.pecas.some((x) => limpar(x.tipo).includes(t)));
  }
  const grupos = r.GRUPOS.map((g) => [g, lista.filter((p) => p.grupo === g)]).filter((g) => g[1].length);
  const filtro = (id, nome, quantos, cor) => html`<a class="retalho resumo ${cor}" href="#/?ver=${id}" ${!busca && ver === id && html`aria-current="true"`}><strong>${quantos}</strong>${nome}</a>`;
  const receber = todos.reduce((s, p) => s + p.falta, 0);
  pagina({ titulo: "Pedidos", aba: "pedidos", inicio: true, conteudo: html`
    ${instalar && html`<button class="botao largo" data-acao="instalar">Instalar no celular</button>`}
    ${r.precisaDeCopia(dados) && html`<p class="aviso">Está na hora de guardar uma cópia dos pedidos. <a href="#/ajustes">Guardar agora</a></p>`}
    ${todos.length > 0 && html`<div class="resumos">
      ${filtro("abertos", "Abertos", abertos.length, "s0")}${filtro("atrasados", "Atrasados", atrasados.length, "tarde")}${filtro("prontos", "Prontos", prontos.length, "s2")}${filtro("entregues", "Entregues", todos.length - abertos.length, "s3")}</div>
      <p class="receber">A receber <strong>${r.emReais(receber)}</strong></p>
      <form class="busca" data-form="busca"><input type="search" name="busca" value="${busca}" placeholder="Cliente, peça ou número" aria-label="Buscar pedido"><button class="botao claro">Buscar</button></form>`}
    ${busca && html`<p>Resultado para “${busca}”. <a href="#/">Limpar busca</a></p>`}
    ${grupos.map(([g, ps]) => html`<section><h2 class="${g === "Atrasados" ? "alerta" : ""}">${g}</h2>${ps.map(cartao)}</section>`)}
    ${!todos.length ? vazio("Seu caderno está novinho", "Toque em “Novo pedido” para cadastrar o primeiro.") : !lista.length && vazio("Nada por aqui", "Nenhum pedido nesta lista.")}` });
}

const TIPOS = ["Vestido", "Calça", "Saia", "Blusa", "Camisa", "Short", "Bermuda", "Jaqueta", "Blazer", "Macacão", "Uniforme", "Cortina"];
const campoPeca = (x = { status: "Recebido" }) => html`<fieldset class="peca"><legend>Peça</legend>
  <label>Tipo <input name="tipo" list="tipos" maxlength="80" value="${x.tipo}" placeholder="Vestido"></label>
  <label>O que fazer <input name="servico" maxlength="200" value="${x.servico}" placeholder="Ajustar a cintura"></label>
  <div class="dupla"><label>Valor (R$) <input name="valor" inputmode="decimal" value="${x.valor ? r.semCifrao(x.valor) : ""}" placeholder="0,00"></label>
  <label>Status <select name="status">${r.STATUS.map((s) => html`<option ${s === x.status && "selected"}>${s}</option>`)}</select></label></div>
  <button type="button" class="link perigo" data-acao="tirar-peca">Tirar esta peça</button></fieldset>`;

function telaFormPedido(q, id) {
  const p = id && dados.pedidos.find((x) => x.id === id);
  if (id && !p) return telaPerdida();
  const escolhida = p ? p.clienteId : Number(q.get("cliente"));
  const clientes = [...dados.clientes].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  pagina({ titulo: p ? `Editar pedido nº ${id}` : "Novo pedido", voltar: p ? `#/pedidos/${id}` : "#/", conteudo: html`
    <form data-form="pedido" data-id="${id}" novalidate>
      <section class="bloco"><h2>Cliente</h2>
        <label>Escolha a cliente <select name="clienteId">${!p && html`<option value="">Cliente nova</option>`}
          ${clientes.map((c) => html`<option value="${c.id}" ${c.id === escolhida && "selected"}>${c.nome}${c.telefone && ` · ${c.telefone}`}</option>`)}</select></label>
        ${!p && html`<div id="cliente-nova"><label>Nome <input name="nome" maxlength="100" autocomplete="off"></label>
        <label>WhatsApp <input name="telefone" type="tel" maxlength="30" autocomplete="off" placeholder="(11) 91234-5678"></label></div>`}</section>
      <section class="bloco"><h2>Datas</h2><div class="dupla">
        <label>Pedido <input type="date" name="data" value="${p ? p.data : r.hoje()}"></label>
        <label>Retirada <input type="date" name="retirada" value="${p?.retirada}"></label></div></section>
      <section class="bloco"><h2>Peças</h2><div id="pecas">${(p?.pecas ?? [undefined]).map((x) => campoPeca(x))}</div>
        <button type="button" class="botao claro largo" data-acao="mais-peca">Adicionar outra peça</button>
        <p class="total">Total <strong id="total"></strong></p></section>
      <section class="bloco"><h2>Pagamento e observação</h2>
        <label>Valor já pago (R$) <input name="pago" inputmode="decimal" placeholder="0,00" value="${p?.pago ? r.semCifrao(p.pago) : ""}"></label>
        <label>Observação do pedido <textarea name="observacao" rows="3" maxlength="1000">${p?.observacao}</textarea><small>Aparece no comprovante da cliente.</small></label></section>
      <button class="botao largo">Salvar pedido</button></form>
    <datalist id="tipos">${TIPOS.map((t) => html`<option value="${t}">`)}</datalist>` });
  atualizarForm();
}

function atualizarForm() {
  const total = [...document.querySelectorAll("#pecas [name=valor]")].reduce((s, c) => { try { return s + r.paraCentavos(c.value); } catch { return s; } }, 0);
  document.getElementById("total").textContent = r.emReais(total);
  const nova = document.getElementById("cliente-nova");
  if (nova) nova.hidden = document.querySelector("[name=clienteId]").value !== "";
}

function lerPedido(form) {
  const v = (nome) => form.elements[nome]?.value.trim() ?? "";
  const pecas = [...form.querySelectorAll(".peca")].map((f) => {
    const g = (nome) => f.querySelector(`[name=${nome}]`).value.trim();
    return { tipo: g("tipo"), servico: g("servico"), texto: g("valor"), status: g("status") };
  }).filter((x) => x.tipo || x.servico || x.texto).map(({ texto, ...x }) => {
    if (!x.tipo) throw new Error("Escreva o tipo de cada peça, como vestido ou calça.");
    return { ...x, valor: r.paraCentavos(texto) };
  });
  const p = { data: v("data"), retirada: v("retirada"), observacao: v("observacao"), pecas, pago: r.paraCentavos(v("pago")) };
  const clienteId = Number(v("clienteId")), nome = v("nome"), telefone = v("telefone");
  if (!clienteId && !nome) throw new Error("Escreva o nome da cliente.");
  if (!clienteId && telefone && !r.telefoneWhatsapp(telefone)) throw new Error("WhatsApp inválido. Escreva com DDD: (11) 91234-5678.");
  if (!r.dataValida(p.data) || !r.dataValida(p.retirada)) throw new Error("Preencha a data do pedido e a de retirada.");
  if (p.retirada < p.data) throw new Error("A retirada não pode ser antes da data do pedido.");
  if (!pecas.length) throw new Error("Coloque pelo menos uma peça.");
  if (p.pago > pecas.reduce((s, x) => s + x.valor, 0)) throw new Error("O valor já pago é maior que o total das peças.");
  return { p, clienteId, nome, telefone };
}

function telaPedido(id) {
  const original = dados.pedidos.find((x) => x.id === id);
  if (!original) return telaPerdida();
  const p = r.resumir(original, dados.clientes);
  pagina({ titulo: `Pedido nº ${id}`, voltar: "#/", conteudo: html`
    <section class="retalho ficha s${n(p.status)}"><h2><a href="#/clientes/${p.clienteId}">${p.cliente.nome}</a></h2>
      <ol class="caminho" aria-label="Andamento">${r.STATUS.map((s, i) => html`<li class="${i <= n(p.status) ? "feito" : ""}" ${i === n(p.status) && html`aria-current="step"`}>${s}</li>`)}</ol>
      <dl><div><dt>Pedido</dt><dd>${r.dataBr(p.data)}</dd></div><div><dt>Retirada</dt><dd>${r.dataBr(p.retirada)}${p.grupo === "Atrasados" && html` <span class="alerta">atrasado</span>`}</dd></div></dl>
      ${p.observacao && html`<p class="obs">${p.observacao}</p>`}</section>
    <a class="botao largo" href="#/pedidos/${id}/comprovante">Enviar comprovante</a>
    <section class="bloco"><h2>Peças</h2>${p.pecas.map((x, i) => html`<div class="item s${n(x.status)}">
      <div class="linha"><strong>${x.tipo}</strong><span>${r.emReais(x.valor)}</span></div>${x.servico && html`<p>${x.servico}</p>`}
      <div class="linha">${etiqueta(x.status)}${r.proximoStatus(x.status) && html`<button class="botao claro" data-acao="avancar" data-id="${id}" data-i="${i}" data-status="${r.proximoStatus(x.status)}">Mudar para ${r.proximoStatus(x.status)}</button>`}</div></div>`)}
      ${p.status === "Pronto" && html`<button class="botao largo" data-acao="entregar" data-id="${id}">Entregar tudo</button>`}</section>
    <section class="bloco"><h2>Pagamento</h2><dl><div><dt>Total</dt><dd>${r.emReais(p.total)}</dd></div><div><dt>Pago</dt><dd>${r.emReais(p.pago)}</dd></div><div><dt>Falta</dt><dd>${r.emReais(p.falta)}</dd></div></dl>
      ${p.falta > 0 && html`<form data-form="pagamento" data-id="${id}"><label>Quanto recebeu agora (R$) <input name="valor" inputmode="decimal" value="${r.semCifrao(p.falta)}"></label><button class="botao claro largo">Registrar pagamento</button></form>`}</section>
    <div class="linha"><a class="link" href="#/pedidos/${id}/editar">Editar pedido</a><button class="link perigo" data-acao="excluir-pedido" data-id="${id}">Excluir pedido</button></div>` });
}

async function telaComprovante(id) {
  const original = dados.pedidos.find((x) => x.id === id);
  if (!original) return telaPerdida();
  const p = r.resumir(original, dados.clientes), onde = location.hash;
  const texto = r.linkWhatsapp(p.cliente.telefone, r.textoComprovante(dados.atelie, p));
  comprovante = null;
  pagina({ titulo: "Comprovante", voltar: `#/pedidos/${id}`, conteudo: html`
    <div id="recibo" class="recibo"><p>Preparando…</p></div>
    <button class="botao largo" data-acao="enviar-imagem" disabled>Enviar imagem</button>
    ${texto ? html`<a class="botao claro largo" target="_blank" rel="noopener" href="${texto}">Enviar texto pelo WhatsApp</a>
      ${p.status === "Pronto" && html`<a class="botao claro largo" target="_blank" rel="noopener" href="${r.linkWhatsapp(p.cliente.telefone, r.textoPronto(dados.atelie, p))}">Avisar que está pronto</a>`}`
      : html`<p class="aviso">Essa cliente está sem WhatsApp. <a href="#/clientes/${p.clienteId}/editar">Adicionar número</a></p>`}` });
  try {
    const arquivo = await desenharComprovante(p);
    if (location.hash !== onde) return;
    comprovante = arquivo;
    const img = new Image();
    img.src = URL.createObjectURL(arquivo); img.onload = () => URL.revokeObjectURL(img.src);
    img.alt = r.textoComprovante(dados.atelie, p);
    document.getElementById("recibo").replaceChildren(img);
    document.querySelector("[data-acao=enviar-imagem]").disabled = false;
  } catch { if (location.hash === onde) document.getElementById("recibo").textContent = "Não deu para criar a imagem. Use o envio por texto."; }
}

// ---------- Clientes ----------
function telaClientes() {
  const lista = [...dados.clientes].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  pagina({ titulo: "Clientes", aba: "clientes", conteudo: html`<a class="botao claro largo" href="#/clientes/novo">Nova cliente</a>
    ${lista.map((c, i) => html`<a class="retalho s${i % 3}" href="#/clientes/${c.id}"><span class="botao-costura">${[...c.nome][0].toUpperCase()}</span><span class="quem"><strong>${c.nome}</strong><span>${c.telefone || "Sem WhatsApp"}</span></span><span>${plural(dados.pedidos.filter((p) => p.clienteId === c.id).length, "pedido", "pedidos")}</span></a>`)}
    ${!lista.length && vazio("Nenhuma cliente ainda", "Ela aparece aqui quando você cadastrar um pedido.")}` });
}
const maiuscula = (t) => t[0].toUpperCase() + t.slice(1);

function telaCliente(id) {
  const c = dados.clientes.find((x) => x.id === id);
  if (!c) return telaPerdida();
  const pedidos = dados.pedidos.filter((p) => p.clienteId === id).map((p) => r.resumir(p, dados.clientes)).reverse();
  pagina({ titulo: c.nome, voltar: "#/clientes", conteudo: html`<section class="bloco"><h2>Medidas (cm)</h2>
    <dl class="medidas">${r.MEDIDAS.map((m) => html`<div><dt>${maiuscula(m)}</dt><dd>${c[m] || "–"}</dd></div>`)}</dl>
    <p>WhatsApp: ${c.telefone || "não informado"}</p>${c.observacao && html`<p class="obs">${c.observacao}</p>`}</section>
    <a class="botao largo" href="#/pedidos/novo?cliente=${id}">Novo pedido desta cliente</a>
    <section><h2>Pedidos</h2>${pedidos.length ? pedidos.map(cartao) : html`<p>Nenhum pedido ainda.</p>`}</section>
    <div class="linha"><a class="link" href="#/clientes/${id}/editar">Editar cliente</a>${!pedidos.length && html`<button class="link perigo" data-acao="excluir-cliente" data-id="${id}">Excluir cliente</button>`}</div>` });
}

function telaFormCliente(id) {
  const c = id ? dados.clientes.find((x) => x.id === id) : {};
  if (!c) return telaPerdida();
  pagina({ titulo: id ? "Editar cliente" : "Nova cliente", voltar: id ? `#/clientes/${id}` : "#/clientes", conteudo: html`
    <form class="bloco" data-form="cliente" data-id="${id}" novalidate><label>Nome <input name="nome" maxlength="100" value="${c.nome}"></label>
    <label>WhatsApp <input name="telefone" type="tel" maxlength="30" value="${c.telefone}" placeholder="(11) 91234-5678"></label>
    <div class="dupla">${r.MEDIDAS.map((m) => html`<label>${maiuscula(m)} (cm) <input name="${m}" inputmode="decimal" maxlength="20" value="${c[m]}"></label>`)}</div>
    <label>Observação <textarea name="observacao" rows="3" maxlength="1000">${c.observacao}</textarea><small>Só você vê. Não vai no comprovante.</small></label>
    <button class="botao largo">Salvar cliente</button></form>` });
}

// ---------- Ajustes ----------
function telaAjustes() {
  pagina({ titulo: "Ajustes", aba: "ajustes", conteudo: html`
    <section class="bloco"><h2>Cópia de segurança</h2><p>Os pedidos ficam só neste celular. Guarde uma cópia toda semana, no Drive ou no seu e-mail. Ela tem dados das clientes, então não mande para outras pessoas.</p>
      <p><strong>${dados.copia ? `Última cópia: ${r.dataBr(dados.copia)}` : "Nenhuma cópia guardada ainda."}</strong></p>
      <button class="botao largo" data-acao="copiar-dados">Guardar cópia</button>
      <label class="botao claro largo">Recuperar uma cópia<input type="file" id="recuperar" accept=".txt,.json,text/plain,application/json"></label></section>
    <form class="bloco" data-form="ajustes"><label>Nome nas mensagens <input name="atelie" maxlength="60" value="${dados.atelie}"></label><button class="botao claro largo">Salvar nome</button></form>` });
}
function telaPerdida() { pagina({ titulo: "Não encontrado", voltar: "#/", conteudo: vazio("Não achei essa página", "O pedido ou a cliente pode ter sido excluído.") }); }

function mostrar() {
  const [caminho, consulta] = (location.hash.slice(1) || "/").split("?");
  const q = new URLSearchParams(consulta), [, parte, id, acao] = caminho.split("/");
  if (!parte) telaInicio(q);
  else if (parte === "pedidos" && (id === "novo" || acao === "editar")) telaFormPedido(q, id === "novo" ? null : Number(id));
  else if (parte === "pedidos" && acao === "comprovante") telaComprovante(Number(id));
  else if (parte === "pedidos" && id) telaPedido(Number(id));
  else if (parte === "clientes" && (id === "novo" || acao === "editar")) telaFormCliente(id === "novo" ? null : Number(id));
  else if (parte === "clientes" && id) telaCliente(Number(id));
  else if (parte === "clientes") telaClientes();
  else if (parte === "ajustes") telaAjustes();
  else telaPerdida();
}
// Troca de tela sem deixar o formulário já salvo no botão Voltar.
const ir = (destino) => { location.replace(destino); };
const achar = (d, id) => { const p = d.pedidos.find((x) => x.id === id); if (!p) throw new Error("Esse pedido não existe mais."); return p; };

// ---------- O que cada formulário faz ----------
const FORMULARIOS = {
  busca(form) { location.hash = `#/?busca=${encodeURIComponent(form.elements.busca.value.trim())}`; },
  async pedido(form) {
    let id = Number(form.dataset.id);
    const { p, clienteId, nome, telefone } = lerPedido(form);
    dados = await mudar((d) => {
      if (id) { Object.assign(achar(d, id), p, { clienteId }); return; }
      let dono = clienteId;
      if (!dono) {
        dono = d.proximoCliente++;
        d.clientes.push({ id: dono, nome, telefone, observacao: "", ...Object.fromEntries(r.MEDIDAS.map((m) => [m, ""])) });
      }
      id = d.proximoPedido++;
      d.pedidos.push({ id, clienteId: dono, ...p });
    });
    recado("Pedido salvo"); ir(`#/pedidos/${id}`);
    navigator.storage?.persist?.(); // pede ao celular para não apagar os dados
  },
  async pagamento(form) {
    const id = Number(form.dataset.id), valor = r.paraCentavos(form.elements.valor.value);
    if (!valor) throw new Error("Escreva o valor que a cliente pagou.");
    dados = await mudar((d) => {
      const p = achar(d, id), falta = p.pecas.reduce((s, x) => s + x.valor, 0) - p.pago;
      if (valor > falta) throw new Error(`É mais do que falta pagar (${r.emReais(Math.max(falta, 0))}).`);
      p.pago += valor;
    });
    mostrar(); recado(`Pagamento de ${r.emReais(valor)} registrado`);
  },
  async cliente(form) {
    let id = Number(form.dataset.id);
    const c = Object.fromEntries(["nome", "telefone", ...r.MEDIDAS, "observacao"].map((k) => [k, form.elements[k].value.trim()]));
    if (!c.nome) throw new Error("Escreva o nome da cliente.");
    if (c.telefone && !r.telefoneWhatsapp(c.telefone)) throw new Error("WhatsApp inválido. Escreva com DDD: (11) 91234-5678.");
    dados = await mudar((d) => {
      if (id) Object.assign(d.clientes.find((x) => x.id === id), c);
      else { id = d.proximoCliente++; d.clientes.push({ id, ...c }); }
    });
    recado("Cliente salva"); ir(`#/clientes/${id}`);
  },
  async ajustes(form) {
    const atelie = form.elements.atelie.value.trim();
    if (!atelie) throw new Error("Escreva o nome do ateliê.");
    dados = await mudar((d) => { d.atelie = atelie; });
    mostrar(); recado("Nome salvo");
  },
};

async function compartilhar(arquivo) {
  if (navigator.canShare?.({ files: [arquivo] })) {
    try { await navigator.share({ files: [arquivo] }); return true; } catch (e) { if (e.name === "AbortError") return false; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(arquivo); a.download = arquivo.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  recado("Arquivo salvo em Downloads");
  return true;
}

// ---------- O que cada botão faz ----------
const ACOES = {
  "mais-peca"() { const area = document.getElementById("pecas"); area.insertAdjacentHTML("beforeend", campoPeca().t); area.lastElementChild.querySelector("input").focus(); },
  "tirar-peca"(b) { b.closest(".peca").remove(); atualizarForm(); },
  async avancar(b) {
    const { id, i, status } = b.dataset;
    dados = await mudar((d) => { achar(d, Number(id)).pecas[i].status = status; });
    mostrar(); recado(`Agora está: ${status}`);
  },
  async entregar(b) {
    dados = await mudar((d) => { achar(d, Number(b.dataset.id)).pecas.forEach((x) => { x.status = "Entregue"; }); });
    mostrar(); recado("Pedido entregue. Mais um pronto!");
  },
  async "excluir-pedido"(b) {
    const id = Number(b.dataset.id);
    if (!confirm(`Excluir o pedido nº ${id}? Não dá para desfazer.`)) return;
    dados = await mudar((d) => { d.pedidos = d.pedidos.filter((p) => p.id !== id); });
    recado("Pedido excluído"); ir("#/");
  },
  async "excluir-cliente"(b) {
    const id = Number(b.dataset.id);
    if (!confirm("Excluir esta cliente? Não dá para desfazer.")) return;
    dados = await mudar((d) => {
      if (d.pedidos.some((p) => p.clienteId === id)) throw new Error("Essa cliente tem pedidos.");
      d.clientes = d.clientes.filter((c) => c.id !== id);
    });
    recado("Cliente excluída"); ir("#/clientes");
  },
  async "enviar-imagem"() { if (comprovante) await compartilhar(comprovante); },
  async "copiar-dados"() {
    const arquivo = new File([JSON.stringify(dados)], `bruniherigue-copia-${r.hoje()}.txt`, { type: "text/plain" });
    if (!await compartilhar(arquivo)) return;
    dados = await mudar((d) => { d.copia = r.hoje(); });
    mostrar();
  },
  async instalar() { const pedido = instalar; instalar = null; await pedido.prompt(); mostrar(); },
};

async function tentar(funcao) {
  try { await funcao(); } catch (e) { console.warn(e); recado(e?.message || "Não deu para salvar. Tente de novo.", "erro"); }
}
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  if (form.dataset.enviando) return; // evita salvar duas vezes com toque duplo
  form.dataset.enviando = "1";
  tentar(() => FORMULARIOS[form.dataset.form](form)).finally(() => { delete form.dataset.enviando; });
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-acao]");
  if (b) tentar(() => ACOES[b.dataset.acao](b));
});
document.addEventListener("input", (e) => { if (e.target.closest("[data-form=pedido]")) atualizarForm(); });
document.addEventListener("change", (e) => {
  if (e.target.id !== "recuperar" || !e.target.files[0]) return;
  tentar(async () => {
    const campo = e.target, novos = r.lerCopia(await campo.files[0].text());
    campo.value = "";
    if (!confirm(`Esta cópia tem ${plural(novos.pedidos.length, "pedido", "pedidos")}. Ela vai substituir tudo o que está no app agora. Continuar?`)) return;
    dados = await mudar(() => novos);
    recado("Cópia recuperada"); ir("#/");
  });
});
window.addEventListener("hashchange", () => { mostrar(); scrollTo(0, 0); });
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); instalar = e; if (dados && !location.hash.slice(2)) mostrar(); });
document.addEventListener("visibilitychange", async () => { // ao voltar, atualiza os dias e os dados
  if (document.hidden || !dados || document.querySelector("form[data-form=pedido], form[data-form=cliente]")) return;
  dados = await ler(); mostrar();
});

try { dados = await ler(); mostrar(); } catch (e) {
  console.warn(e);
  app.textContent = "Não foi possível abrir os dados. Saia do modo anônimo e abra o app de novo.";
}
navigator.serviceWorker?.register("sw.js");
