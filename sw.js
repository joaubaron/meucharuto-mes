// Service Workers
// A versão é atualizada automaticamente pelo deploy.yml
const CACHE_VERSION = '09.12.2026-1019'; // O robô vai mudar isso
const CACHE_NAME = `meucharuto-mes-${CACHE_VERSION}`;

// Arquivos guardados na instalação (caminhos relativos funcionam em /meucharuto-mes/)
const PRECACHE = ['./charuto-mes.json'];

// Instala e já assume o lugar do service worker antigo
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE))
  );
});

// Ativa, apaga caches de versões antigas e assume as abas abertas
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('meucharuto-mes-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // charuto-mes.json: sempre tenta a internet primeiro (para mostrar o charuto novo)
  // e só usa o guardado se estiver sem conexão
  if (url.pathname.endsWith('/charuto-mes.json')) {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Demais arquivos: usa o guardado e atualiza em segundo plano
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
