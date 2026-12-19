/* Offline support for the GZ trip site. Generated into public/sw.js by scripts/build-sw.mjs — edit the template, not the output. */
const VERSION = "__VERSION__";
const FILES = __FILES__; // { "/places/x.jpg": "<content hash>", ... } — photos, icons, manifest

const PAGE_CACHE = "gz-page"; // the HTML page, refreshed whenever online
const STATIC_CACHE = `gz-static-${VERSION}`; // /_next/static JS, CSS, fonts for this build
const FILE_CACHE = "gz-files"; // photos + icons, keyed by url?v=hash so unchanged ones survive deploys

const fileKey = (path) => `${path}?v=${FILES[path]}`;

// Every /_next/static URL the page and its CSS refer to (scripts, styles, fonts).
async function staticUrlsFrom(html) {
  const urls = new Set(html.match(/\/_next\/static\/[^"'\s)\\<>]+/g) ?? []);
  for (const css of [...urls].filter((u) => u.endsWith(".css"))) {
    try {
      const text = await (await fetch(css)).text();
      for (const m of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
        if (m[1].startsWith("data:")) continue;
        const u = new URL(m[1], new URL(css, self.location.origin));
        if (u.origin === self.location.origin) urls.add(u.pathname);
      }
    } catch {}
  }
  return [...urls];
}

async function addEach(cache, urls, keyOf = (u) => u) {
  await Promise.all(
    urls.map(async (u) => {
      try {
        if (await cache.match(keyOf(u))) return;
        const res = await fetch(u, { cache: "no-cache" });
        if (res.ok) await cache.put(keyOf(u), res);
      } catch {}
    }),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const res = await fetch("/", { cache: "no-cache" });
      const html = await res.clone().text();
      await (await caches.open(PAGE_CACHE)).put("/", res);
      await addEach(await caches.open(STATIC_CACHE), await staticUrlsFrom(html));
      await addEach(await caches.open(FILE_CACHE), Object.keys(FILES), fileKey);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith("gz-static-") && name !== STATIC_CACHE) await caches.delete(name);
      }
      const files = await caches.open(FILE_CACHE);
      const keep = new Set(Object.keys(FILES).map((p) => new URL(fileKey(p), self.location.origin).href));
      for (const req of await files.keys()) if (!keep.has(req.url)) await files.delete(req);
      await self.clients.claim();
    })(),
  );
});

// Network first for the page (with a short timeout), saved copy when offline.
async function page(request) {
  const cache = await caches.open(PAGE_CACHE);
  try {
    const res = await Promise.race([
      fetch(request),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 5000)),
    ]);
    if (res.ok && new URL(request.url).pathname === "/") cache.put("/", res.clone());
    return res;
  } catch {
    return (await cache.match("/")) ?? Response.error();
  }
}

async function cacheFirst(request, cacheName, key = request) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(key);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(key, res.clone());
  return res;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") return event.respondWith(page(request));
  if (url.pathname.startsWith("/_next/static/")) return event.respondWith(cacheFirst(request, STATIC_CACHE));
  if (FILES[url.pathname]) return event.respondWith(cacheFirst(request, FILE_CACHE, fileKey(url.pathname)));
});
