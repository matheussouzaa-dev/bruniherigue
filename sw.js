// Guarda os arquivos do app no celular, para abrir mesmo sem internet.
const CAIXA = "bruniherigue";
const ARQUIVOS = ["./", "index.html", "estilo.css", "app.js", "regras.js", "banco.js", "imagem.js",
  "manifest.json", "logo.png", "coracao.png", "icone-192.png", "icone-512.png", "nunito.woff2"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CAIXA)
    .then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

// Abre o que está guardado na hora e busca a versão nova por trás.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const chave = e.request.mode === "navigate" ? "./" : e.request;
  const nova = fetch(e.request.url, { cache: "no-cache" }).then(async (r) => {
    if (r.ok) await (await caches.open(CAIXA)).put(chave, r.clone());
    return r;
  });
  e.waitUntil(nova.catch(() => {}));
  e.respondWith(caches.open(CAIXA).then((c) => c.match(chave, { ignoreSearch: true })).then((r) => r || nova));
});
