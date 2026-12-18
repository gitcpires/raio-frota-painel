// Painel da Frota - service worker
// Cache so dos arquivos do proprio painel. Dados/login (Firebase) nunca entram no cache.
const CACHE = "painel-frota-v1";
const ARQUIVOS = ["./", "./index.html", "./config.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png", "./icon.svg", "./icon-maskable.svg"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // So mexe nos arquivos do proprio painel; o resto (Firebase, login, dados) passa direto.
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  const ehPagina = e.request.mode === "navigate" || url.pathname.endsWith("/") || url.pathname.endsWith("/index.html");
  if (ehPagina) {
    // Network-first: atualizacao do painel chega; cache so se estiver sem internet.
    e.respondWith(fetch(e.request).then((r) => {
      const copia = r.clone();
      caches.open(CACHE).then((c) => c.put("./index.html", copia));
      return r;
    }).catch(() => caches.match("./index.html")));
    return;
  }
  // Arquivos fixos (icones, manifesto, config): cache primeiro, atualiza em segundo plano.
  e.respondWith(caches.match(e.request).then((cacheado) => {
    const rede = fetch(e.request).then((r) => {
      if (r.ok) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)); }
      return r;
    }).catch(() => cacheado);
    return cacheado || rede;
  }));
});
