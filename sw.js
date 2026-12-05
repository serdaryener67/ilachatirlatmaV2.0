// İlaç Hatırlatıcı - Service Worker
// index.html'i güncellersen CACHE_NAME sonundaki sayıyı artır (v8 -> v9), yoksa eski sürüm önbellekte kalır.
const CACHE_PREFIX = "ilac-hatirlatici-";   // aynı github.io adresindeki diğer uygulamaların önbelleğine dokunmamak için
const CACHE_NAME = CACHE_PREFIX + "v8";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(ASSETS.map((url) => new Request(url, { cache: "reload" })))
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          // SADECE bu uygulamanın eski önbelleklerini sil (Şifre Kasası'nınkine dokunma)
          .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  // Sayfa açılışı: adres sonuna ek gelse bile önbellekteki index.html'i ver
  if (req.mode === "navigate") {
    event.respondWith(
      caches.match("./index.html", { ignoreSearch: true })
        .then((cached) => cached || fetch(req))
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((resp) => {
        // sadece başarılı ve kendi sitemizden gelen yanıtları önbelleğe al
        if (resp && resp.ok && new URL(req.url).origin === self.location.origin) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return resp;
      });
    })
  );
});
