// 把整个页面存进手机，以后没网也从手机里拿。版本号由 build.sh 按内容算，内容变了手机会自己换新。
const NAME = "four-six-b6f8a47b2f7f";
const FILES = ["./", "install.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => e.waitUntil(
  caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, {cache: "reload"}))))));

self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith("four-six-") && key !== NAME) await caches.delete(key);
  await self.clients.claim();
})()));

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const saved = await caches.open(NAME);
    const hit = await saved.match(e.request.mode === "navigate" ? "./" : e.request, {ignoreSearch: true});
    return hit || fetch(e.request);
  })());
});
