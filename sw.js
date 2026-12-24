// Все файлы сохраняются на телефоне при первом открытии, дальше приложение работает без интернета.
const VERSION = 'den-843c1a841d';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/app.js', 'js/form.js', 'js/ui.js', 'js/plan.js', 'js/data.js', 'js/art.js', 'js/store.js', 'js/more.js', 'js/train.js', 'js/body.js', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'img/body/0.webp', 'img/body/1.webp', 'img/body/2.webp', 'img/body/3.webp', 'img/body/4.webp', 'img/body/5.webp', 'img/ex/bend-a.webp', 'img/ex/bend.webp', 'img/ex/bird-a.webp', 'img/ex/bird.webp', 'img/ex/blades-a.webp', 'img/ex/blades.webp', 'img/ex/box-a.webp', 'img/ex/box.webp', 'img/ex/bridge-a.webp', 'img/ex/bridge.webp', 'img/ex/calf-a.webp', 'img/ex/calf.webp', 'img/ex/march-a.webp', 'img/ex/march.webp', 'img/ex/plank-a.webp', 'img/ex/plank.webp', 'img/ex/push-a.webp', 'img/ex/push.webp', 'img/ex/row-a.webp', 'img/ex/row.webp', 'img/ex/squat-a.webp', 'img/ex/squat.webp', 'img/ex/twist-a.webp', 'img/ex/twist.webp', 'img/run-loop.webp', 'img/run-still.webp', 'img/run.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('den-') && x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
