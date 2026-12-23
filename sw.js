const CACHE_NAME = "traductor-voz-v1";
const ARCHIVOS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.json",
  "./icon-512.png"
];

// Instalar y guardar archivos básicos en caché
self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ARCHIVOS))
  );
});

// Responder con caché o red (sin bloquear las peticiones a Cloudflare)
self.addEventListener("fetch", (evento) => {
  if (evento.request.method !== "GET") return;
  
  evento.respondWith(
    caches.match(evento.request).then((respuesta) => {
      return respuesta || fetch(evento.request);
    })
  );
});
