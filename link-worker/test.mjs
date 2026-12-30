// node link-worker/test.mjs — проверки Worker с подменными ответами Cloudflare (настоящий TURN без ключей не проверить)
import worker, {cache, GB, TTL} from './worker.mjs';
let fails = 0;
const ok = (c, msg) => { console.log(`${c ? '✓' : '✗'} ${msg}`); if(!c) fails++; };

let usage = 0, statsDown = false, turnDown = false, seen = [];
globalThis.fetch = async (url, o) => {
  const body = JSON.parse(o.body); seen.push({url, body});
  if(url.includes('graphql')){
    if(statsDown) return new Response('oops', {status:500});
    return Response.json({data:{viewer:{accounts:[{callsTurnUsageAdaptiveGroups:usage ? [{sum:{egressBytes:usage}}] : []}]}}});
  }
  if(turnDown) return new Response('no', {status:500});
  return Response.json({iceServers:[{urls:['stun:stun.cloudflare.com:3478', 'stun:stun.cloudflare.com:53']}, {urls:['turn:turn.cloudflare.com:3478?transport=udp', 'turn:turn.cloudflare.com:53?transport=udp', 'turns:turn.cloudflare.com:5349?transport=tcp'], username:'u', credential:'p'}]}, {status:201});
};
const realLog = console.log, logged = [];
const env = {TURN_KEY_ID:'kid', TURN_KEY_API_TOKEN:'tok', ACCOUNT_ID:'acc', ANALYTICS_TOKEN:'an', FAMILY_CODE:'semya-2026-tjulen'};
const reset = () => { Object.assign(cache, {bytes:null, month:'', at:0, tried:0}); usage = 0; statsDown = turnDown = false; seen = []; };
const call = async ({path = '/ice', origin = 'https://seal.simexio.com', body = {}, method = 'POST', e = env} = {}) => {
  console.log = (...a) => logged.push(a.join(' '));
  try{
    const headers = {'CF-Connecting-IP':'203.0.113.7', ...(origin ? {Origin:origin} : {})};
    const r = await worker.fetch(new Request('https://link.simexio.com' + path, {method, headers, body:method === 'POST' ? JSON.stringify(body) : undefined}), e);
    const t = await r.text(); let j = null; try{ j = JSON.parse(t); }catch(x){}
    return {status:r.status, j, headers:r.headers};
  }finally{ console.log = realLog; }
};

let r;
reset(); r = await call();
ok(r.status === 200 && r.j.ttl === TTL && !r.j.family, 'обычный запрос: пропуск на 2 часа');
ok(r.headers.get('Access-Control-Allow-Origin') === 'https://seal.simexio.com', 'CORS на свой адрес');
ok(!/:53["?]/.test(JSON.stringify(r.j.iceServers)) && JSON.stringify(r.j.iceServers).includes(':5349'), 'порт 53 убран, 5349 остался');
ok(seen.find(s => s.url.includes('generate-ice-servers')).body.ttl === TTL, 'ttl уходит в Cloudflare');
for(const o of ['https://stanislavsidorovich.github.io', 'http://localhost:8766', 'http://127.0.0.1:5000']) ok((await call({origin:o})).status === 200, `адрес разрешён: ${o}`);
reset();
for(const o of ['https://evil.example', 'http://localhost.evil.example', 'https://seal.simexio.com.evil.example', 'null', '']) ok((await call({origin:o})).status === 403, `чужой адрес: ${o || '(без Origin)'}`);
ok(seen.length === 0, 'чужим — ни одного обращения к Cloudflare');

reset(); r = await call({body:{code:'semya-2026-tjulen'}}); ok(r.status === 200 && r.j.family, 'верный семейный код');
r = await call({body:{code:'не тот'}}); ok(r.status === 200 && !r.j.family, 'неверный код: обычный пропуск, не семья');
ok((await call({path:'/family', body:{code:'semya-2026-tjulen'}})).j.family === true, '/family: верный');
ok((await call({path:'/family', body:{code:'x'}})).j.family === false, '/family: неверный');
ok((await call({path:'/family', body:{code:''}, e:{...env, FAMILY_CODE:undefined}})).j.family === false, 'без FAMILY_CODE никто не семья');

reset(); usage = 799*GB; ok((await call()).status === 200, '799 ГБ: ещё выдаём');
reset(); usage = 800*GB; r = await call(); ok(r.status === 503 && r.j.why === 'limit', '800 ГБ: обычным нет');
ok((await call({body:{code:'semya-2026-tjulen'}})).status === 200, '800 ГБ: семье да');
reset(); usage = 950*GB; r = await call({body:{code:'semya-2026-tjulen'}}); ok(r.status === 503 && r.j.why === 'limit', '950 ГБ: и семье нет');

reset(); statsDown = true; r = await call(); ok(r.status === 503 && r.j.why === 'stats', 'статистики нет и не было: обычным нет');
ok((await call({body:{code:'semya-2026-tjulen'}})).status === 200, 'статистики нет и не было: семье да');
reset(); usage = 100*GB; await call(); statsDown = true; cache.at -= 10*60*1000; cache.tried = 0;
ok((await call()).status === 200, 'статистика пропала, последнее число малое: выдаём');
reset(); usage = 750*GB; await call(); statsDown = true; cache.at -= 10*60*1000; cache.tried = 0;
ok((await call()).status === 503, 'статистика пропала на 750 ГБ: запас 100 ГБ — обычным нет');
reset(); await call(); statsDown = true; cache.at -= 25*60*60*1000; cache.tried = 0;
ok((await call()).status === 503, 'число старше суток не в счёт');
reset(); await call(); await call(); ok(seen.filter(s => s.url.includes('graphql')).length === 1, 'статистику не спрашиваем на каждый запрос');

reset(); turnDown = true; r = await call(); ok(r.status === 502 && r.j.why === 'turn', 'Cloudflare не выдал пропуск: 502');
reset(); ok((await call({e:{...env, RATE:{limit:async () => ({success:false})}}})).status === 429, 'слишком часто: 429');
ok((await call({body:{code:'a'}, e:{...env, RATE_CODE:{limit:async () => ({success:false})}}})).status === 429, 'подбор кода: 429');
ok((await call({method:'GET'})).status === 404, 'GET — 404');
ok(!logged.join('\n').match(/203\.0\.113|semya|\btok\b/), 'в журнале нет IP, кода и ключей');

console.log(fails ? `✗ ошибок: ${fails}` : '✓ всё прошло');
process.exit(fails ? 1 : 0);
