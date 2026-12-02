// 한마디 오프라인 보관(한 번 열면 인터넷 없이도 열린다). 파일을 바꾸면 V 를 올린다.
const V = 'hanmadi-v5'
const FILES = ['./', './index.html', './data.js', './en-words.js', './en-learn.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png']
// 글꼴은 처음 받은 뒤 보관해 두고 인터넷 없이도 쓴다
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net']
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()))
})
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', e => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url), same = url.origin === location.origin
  if (!same && !FONT_HOSTS.includes(url.hostname)) return
  e.respondWith(caches.match(req, {ignoreSearch: same}).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(V).then(c => c.put(req, copy)) }
    return r
  })))
})
