// Guarda os dados dentro do celular (IndexedDB). Nada sai do aparelho.
import { dadosVazios } from "./regras.js";

let conexao;
function abrir() {
  conexao ??= new Promise((ok, erro) => {
    const pedido = indexedDB.open("bruniherigue", 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore("caderno");
    pedido.onsuccess = () => ok(pedido.result);
    pedido.onerror = () => erro(pedido.error);
  });
  return conexao;
}

// Lê, muda e grava de uma vez só: ou salva tudo ou não salva nada.
export async function mudar(funcao) {
  const db = await abrir();
  return new Promise((ok, erro) => {
    const tx = db.transaction("caderno", "readwrite", { durability: "strict" });
    const caderno = tx.objectStore("caderno");
    const leitura = caderno.get("dados");
    let dados, falha;
    leitura.onsuccess = () => {
      try {
        dados = leitura.result ?? dadosVazios();
        dados = funcao(dados) ?? dados;
        caderno.put(dados, "dados");
      } catch (e) { falha = e; tx.abort(); }
    };
    tx.oncomplete = () => ok(dados);
    tx.onabort = () => erro(falha ?? tx.error);
  });
}
export const ler = () => mudar(() => {});
