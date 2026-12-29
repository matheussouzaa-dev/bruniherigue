// Desenha o comprovante como imagem, com a logo, para enviar à cliente.
import { dataBr, emReais } from "./regras.js";

const L = 1080, M = 90;

function quebrar(c, texto, largura) {
  const linhas = [];
  for (const paragrafo of texto.split("\n")) {
    let linha = "";
    for (let palavra of paragrafo.split(" ")) {
      while (c.measureText(palavra).width > largura) { // palavra maior que a linha
        let n = palavra.length;
        while (c.measureText(palavra.slice(0, n)).width > largura) n--;
        if (linha) { linhas.push(linha); linha = ""; }
        linhas.push(palavra.slice(0, n)); palavra = palavra.slice(n);
      }
      const teste = linha ? `${linha} ${palavra}` : palavra;
      if (c.measureText(teste).width > largura) { linhas.push(linha); linha = palavra; } else linha = teste;
    }
    linhas.push(linha);
  }
  return linhas;
}

export async function desenharComprovante(p) {
  const logo = new Image();
  logo.src = "logo.png";
  await Promise.all([logo.decode(), document.fonts.load("700 40px Nunito"), document.fonts.load("400 40px Nunito")]);
  const tela = document.createElement("canvas");
  const c = tela.getContext("2d");
  const fonte = (peso, px) => { c.font = `${peso} ${px}px Nunito, sans-serif`; };

  // Passa duas vezes: a primeira só mede a altura, a segunda desenha.
  const passar = (desenhar) => {
    let y = 480;
    const escrever = (texto, x, cor = "#231f20", lado = "left") => {
      if (desenhar) { c.fillStyle = cor; c.textAlign = lado; c.fillText(texto, x, y); }
    };
    const costura = () => {
      if (desenhar) { c.strokeStyle = "#f26d70"; c.lineWidth = 5; c.setLineDash([22, 14]);
        c.beginPath(); c.moveTo(M, y); c.lineTo(L - M, y); c.stroke(); }
    };
    fonte(800, 52); escrever(`Pedido nº ${p.id}`, M); y += 66;
    fonte(400, 40);
    for (const linha of quebrar(c, p.cliente.nome, L - 2 * M)) { escrever(linha, M); y += 54; }
    escrever(`Pedido em ${dataBr(p.data)}`, M, "#6b4a54"); y += 54;
    fonte(700, 40); escrever(`Retirada em ${dataBr(p.retirada)}`, M, "#9c2f45"); y += 44;
    costura(); y += 70;
    for (const x of p.pecas) {
      fonte(700, 42); escrever(emReais(x.valor), L - M, "#231f20", "right");
      for (const linha of quebrar(c, x.tipo, 600)) { escrever(linha, M); y += 52; }
      fonte(400, 36);
      if (x.servico) for (const linha of quebrar(c, x.servico, 600)) { escrever(linha, M, "#6b4a54"); y += 46; }
      y += 24;
    }
    costura(); y += 74;
    for (const [nome, valor, peso] of [["Total", p.total, 400], ["Pago", p.pago, 400], ["Falta pagar", p.falta, 800]]) {
      fonte(peso, peso === 800 ? 50 : 42);
      escrever(nome, M); escrever(emReais(valor), L - M, "#231f20", "right"); y += 62;
    }
    if (p.observacao) { y += 16; fonte(400, 36); for (const linha of quebrar(c, p.observacao, L - 2 * M)) { escrever(linha, M, "#6b4a54"); y += 48; } }
    y += 40; fonte(700, 40); escrever("Obrigada pela preferência!", L / 2, "#9c2f45", "center");
    return y + 80;
  };

  const altura = passar(false);
  tela.width = L; tela.height = altura;
  c.fillStyle = "#fff"; c.fillRect(0, 0, L, altura);
  c.fillStyle = "#fbd1dd"; c.fillRect(0, 0, L, 370);
  for (let x = 0; x <= L; x += 72) { c.beginPath(); c.arc(x + 0, 370, 36, 0, Math.PI); c.fill(); }
  const w = 560, h = (w * logo.height) / logo.width;
  c.drawImage(logo, (L - w) / 2, (370 - h) / 2 + 10, w, h);
  passar(true);
  const blob = await new Promise((ok) => tela.toBlob(ok, "image/png"));
  return new File([blob], `comprovante-${p.id}.png`, { type: "image/png" });
}
