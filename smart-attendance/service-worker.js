const CACHE_NAME = "smart-portal-cache-v1";
const urlsToCache = [
  "./",
  "./index.html",
  "./style.css",
  "./Login.js",
  "./Firebase.js",
  "./icons/dut.png"
];

// Install service worker and cache files
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("Caching app shell...");
      return cache.addAll(urlsToCache);
    })
  );
});

// Fetch files from cache or network
self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});
