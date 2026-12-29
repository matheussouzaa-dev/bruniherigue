# 🧵 Bruniherigue: caderno de pedidos

App de celular para organizar os pedidos de um ateliê de costura.
Feito para o ateliê da minha mãe, **Bruniherigue Artesanatos**.

Eu levantei o que ela precisava, testei e coloquei em uso. O código foi escrito pelo Claude Code.

<p>
  <img src="imagens/pedidos.png" alt="Lista de pedidos em retalhos coloridos" width="280">
  <img src="imagens/comprovante.png" alt="Comprovante com a logo do ateliê" width="280">
</p>

*As telas usam dados inventados.*

## O que ele faz

- Numera os pedidos por ordem de chegada, com várias peças em cada um
- Mostra primeiro o que está atrasado e as próximas retiradas
- Envia o comprovante como imagem ou texto e avisa quando está pronto
- Controla o que foi pago e o que falta receber
- Guarda medidas e observações das clientes
- Funciona sem internet, instalado na tela inicial

## Privacidade

Os dados ficam só no celular de quem usa. Este repositório tem apenas o app vazio.
Cópias de segurança têm dados de clientes e **não devem** ser enviadas para cá.

## Como o código está organizado

| Arquivo | Para que serve |
| :--- | :--- |
| `regras.js` | Status, valores, datas e textos das mensagens |
| `banco.js` | Guarda os dados no celular (IndexedDB) |
| `app.js` | Telas e botões |
| `imagem.js` | Desenha o comprovante com a logo |
| `sw.js` | Faz o app abrir sem internet |
| `testes/` | Testes automáticos: `npm test` |

Feito com HTML, CSS e JavaScript, sem bibliotecas.

A logo pertence ao ateliê e não pode ser reutilizada. A fonte é a Nunito, com licença em `nunito-licenca.txt`.
