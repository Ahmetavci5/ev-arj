/* Elektrikli Araç Asistanı — çevrimdışı katmanı
   Uygulama kabuğu önbelleğe alınır; sonraki açılışlar internetsiz de çalışır.
   Yeni sürüm yayınlarken SURUM değerini artır: eski önbellek otomatik silinir. */

const SURUM = "ev-asistan-v6";
const KABUK = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(SURUM)
      .then(c => c.addAll(KABUK))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(k => Promise.all(k.filter(n => n !== SURUM).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const istek = e.request;
  if (istek.method !== "GET") return;

  const url = new URL(istek.url);
  const kendi = url.origin === location.origin;

  // Uygulama dosyaları: önce önbellek, arkada tazele
  if (kendi) {
    e.respondWith(
      caches.match(istek).then(bulunan => {
        const ag = fetch(istek).then(y => {
          if (y && y.ok) caches.open(SURUM).then(c => c.put(istek, y.clone()));
          return y;
        }).catch(() => bulunan);
        return bulunan || ag;
      })
    );
    return;
  }

  // Dış kaynaklar (istasyon verisi, konum servisi): önce ağ, olmazsa önbellek
  e.respondWith(
    fetch(istek)
      .then(y => {
        if (y && y.ok && url.protocol === "https:") {
          const kopya = y.clone();
          caches.open(SURUM + "-dis").then(c => c.put(istek, kopya));
        }
        return y;
      })
      .catch(() => caches.match(istek))
  );
});
