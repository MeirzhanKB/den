// Само приложение сохраняется на телефоне сразу, анимации докачиваются по одной. Дальше всё работает без интернета.
const VERSION = 'den-b2f0edee98', PICS = 'den-m-64b4b79b36';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/start.js', 'js/app.js', 'js/form.js', 'js/ui.js', 'js/plan.js', 'js/data.js', 'js/art.js', 'js/store.js', 'js/more.js', 'js/train.js', 'js/body.js', 'js/activity.js', 'js/men.js', 'icons/icon-180.png', 'img/run-0.webp', 'img/run-still.webp'];
const MEDIA = ['icons/icon-192.png', 'icons/icon-512.png', 'img/body/0.webp', 'img/body/1.webp', 'img/body/2.webp', 'img/body/3.webp', 'img/body/4.webp', 'img/body/5.webp', 'img/ex/bend.webp', 'img/ex/bird.webp', 'img/ex/blades.webp', 'img/ex/box.webp', 'img/ex/bridge.webp', 'img/ex/calf.webp', 'img/ex/march.webp', 'img/ex/plank.webp', 'img/ex/push.webp', 'img/ex/row.webp', 'img/ex/squat.webp', 'img/ex/twist.webp', 'img/run-a.webp', 'img/run-loop.webp', 'img/ex/bend-a.webp', 'img/ex/bird-a.webp', 'img/ex/blades-a.webp', 'img/ex/box-a.webp', 'img/ex/bridge-a.webp', 'img/ex/calf-a.webp', 'img/ex/march-a.webp', 'img/ex/plank-a.webp', 'img/ex/push-a.webp', 'img/ex/row-a.webp', 'img/ex/squat-a.webp', 'img/ex/twist-a.webp', 'img/run.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('den-') && x !== VERSION && x !== PICS).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// Обрыв связи не страшен: при следующем открытии качаем только то, чего ещё нет.
let busy = null;
async function fill() {
  const c = await caches.open(PICS);
  if (await c.match('done')) return;
  for (const f of MEDIA) if (!await c.match(f)) { const r = await fetch(f, { cache: 'no-cache' }); if (!r.ok) throw new Error(f); await c.put(f, r); }
  await c.put('done', new Response('1'));
}
self.addEventListener('message', e => { if (e.data === 'fill') e.waitUntil(busy = busy || fill().catch(() => {}).finally(() => { busy = null; })); });
const find = async q => await (await caches.open(VERSION)).match(q, { ignoreSearch: true }) || await (await caches.open(PICS)).match(q, { ignoreSearch: true });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(find(e.request.mode === 'navigate' ? 'index.html' : e.request).then(r => r || fetch(e.request)));
});
