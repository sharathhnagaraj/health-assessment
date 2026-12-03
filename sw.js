// Offline support for the web app. The app files are saved on first visit; each voice clip is saved the first time
// it plays, and the app asks for all clips of the chosen language when an assessment starts. Pages and scripts come
// from the network when online (so updates show up at once) and from the saved copy when offline.
// Change VERSION whenever the app is published again (deploy.sh does this).
const VERSION = 'ha-20261203-134025';
const CORE = ['./', 'index.html', 'app.css', 'mobile.css', 'app.js', 'lib/stage.css', 'lib/stage.js', 'lib/icons.js', 'lib/bodymap.js',
  'lib/abhi_logo.png', 'data/questions.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Voice clips: from the saved copy if there is one. iPhones ask for audio in byte ranges, so a saved clip is
// answered with just the bytes asked for (a whole-file answer would not play on Safari).
async function clip(req) {
  const cache = await caches.open(VERSION);
  let full = await cache.match(req.url);
  if (!full) {
    full = await fetch(req.url);
    if (!full.ok) return full;
    await cache.put(req.url, full.clone());
  }
  const range = req.headers.get('range');
  if (!range) return full;
  const buf = await full.arrayBuffer(), size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  let start = m[1] ? +m[1] : 0, end = m[2] ? +m[2] : size - 1;
  if (!m[1] && m[2]) { start = Math.max(0, size - +m[2]); end = size - 1; }   // "bytes=-500": the last 500 bytes
  end = Math.min(end, size - 1);
  return new Response(buf.slice(start, end + 1), { status: 206, statusText: 'Partial Content', headers: {
    'Content-Type': full.headers.get('Content-Type') || 'audio/mp4', 'Content-Range': `bytes ${start}-${end}/${size}`,
    'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}

async function networkFirst(req) {
  const cache = await caches.open(VERSION);
  try {
    const res = await fetch(req);
    if (res.ok && res.type === 'basic') cache.put(req, res.clone());
    return res;
  } catch (e) {
    const saved = await cache.match(req, { ignoreSearch: true });
    if (saved) return saved;
    if (req.mode === 'navigate') return cache.match('index.html');
    return Response.error();
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(/\.m4a$/.test(url.pathname) ? clip(req) : networkFirst(req));
});

// The app sends the clips of the language just chosen, so the questions play without waiting on the network.
self.addEventListener('message', (e) => {
  const urls = (e.data && e.data.clips) || [];
  e.waitUntil(caches.open(VERSION).then(async (cache) => {
    for (const u of urls) {
      if (await cache.match(u)) continue;
      try { const res = await fetch(u); if (res.ok) await cache.put(u, res); } catch (err) { return; }   // offline: stop
    }
  }));
});
