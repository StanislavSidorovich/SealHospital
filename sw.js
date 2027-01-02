/* Service Worker: кеширует игру, чтобы браузер предлагал «Установить на экран» и чтобы она
   открывалась без интернета. Регистрируется только на https и не во фрейме (см. index.html) —
   локально (file://) и в Claude Artifact игра просто работает без него, как раньше.
   js/css — «сначала сеть, потом кеш»: так Сабрина не застревает на старой версии после правок.
   vendor/ и иконки почти не меняются — «сначала кеш, потом сеть», это быстрее.
   Поменяй CACHE, если нужно один раз сбросить старый кеш у всех разом (например, после большой правки).
   На старом адресе (github.io) игры больше нет: воркер только удаляет свой кеш sh-v… и себя. */
const CACHE = 'sh-v34';
const MOVED = self.location.hostname === 'stanislavsidorovich.github.io';
const CORE = [
  './', './manifest.json', './css/style.css', './js/move.js',
  './vendor/three.min.js', './vendor/peerjs.min.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './js/i18n.js', './js/data.js', './js/letters.js', './js/audio.js', './js/world.js', './js/seal.js',
  './js/minigames.js', './js/shop.js', './js/shift.js', './js/pet.js', './js/walk.js', './js/home.js',
  './js/adventure.js', './js/neighbors.js', './js/mail.js', './js/holidays.js', './js/net.js', './js/coop.js',
  './js/gull.js', './js/rescue.js', './js/grotto.js', './js/blizzard.js', './js/glowcave.js', './js/kelpforest.js',
  './js/festival.js', './js/walrus.js', './js/bayride.js', './js/cloudroad.js', './js/icecode.js', './js/dive.js', './js/gloom.js', './js/chase.js',
  './js/sharktooth.js', './js/cloudcure.js', './js/guests.js', './js/visit.js', './js/storm.js', './js/finale.js', './js/slide.js', './js/swimrace.js', './js/boardgames.js', './js/story.js', './js/beats.js', './js/roam.js', './js/gear.js', './js/island.js', './js/isledeco.js', './js/hospisle.js', './js/floedeco.js', './js/isleduo.js', './js/ocean.js', './js/rooms.js', './js/gameroom.js', './js/trophyroom.js', './js/homewalk.js', './js/editor.js', './js/homeedit.js', './js/homeduo.js', './js/decorduo.js', './js/builder.js', './js/buildduo.js', './js/cave.js', './js/game.js'
];

self.addEventListener('install', e => {
  self.skipWaiting();
  if(!MOVED) e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {}));
});
// Убираем только свои старые кеши (sh-v…) и офлайн-копию математики (sausage-seal-…), которая раньше жила на seal.simexio.com.
// Если копия математики была — открытые вкладки показывают старую игру, обновляем их один раз.
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    if(MOVED){   // чужие кеши на этом адресе не трогаем
      await Promise.all((await caches.keys()).filter(k => /^sh-v\d+$/.test(k)).map(k => caches.delete(k)));
      await self.registration.unregister();
      return;
    }
    const old = (await caches.keys()).filter(k => k !== CACHE && /^(sh-v|sausage-seal-)/.test(k));
    await Promise.all(old.map(k => caches.delete(k)));
    await self.clients.claim();
    if(!old.some(k => k.startsWith('sausage-seal-'))) return;
    const tabs = await self.clients.matchAll({type:'window'});
    tabs.forEach(t => t.navigate(t.url).catch(() => {}));   // без await: страница ждёт, пока воркер активируется
  })());
});

const NET_FIRST = /\.(?:js|css)$/;   // js/css — свежее важнее скорости
self.addEventListener('fetch', e => {
  const req = e.request;
  if(MOVED) return;
  if(req.method !== 'GET' || !req.url.startsWith(self.location.origin)) return;   // чужие запросы (TURN, сигнализация) не трогаем
  const url = new URL(req.url), isPage = req.mode === 'navigate';
  if(isPage || NET_FIRST.test(url.pathname)){
    e.respondWith(
      fetch(req).then(res => { caches.open(CACHE).then(c => c.put(req, res.clone())); return res; })
        .catch(() => caches.match(req).then(r => r || (isPage && caches.match('./'))))
    );
  }else{
    e.respondWith(
      caches.match(req).then(r => r || fetch(req).then(res => { caches.open(CACHE).then(c => c.put(req, res.clone())); return res; }))
    );
  }
});
