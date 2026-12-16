// Installability only. Deliberately caches NOTHING: pages contain private data and must never be served from a shared or stale cache.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
