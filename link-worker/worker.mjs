/* seal-link (link.simexio.com): выдаёт игре «Тюлений остров» временные пропуска на посредника Cloudflare TURN.
   POST /ice    {code?}  → {iceServers, ttl, family}   пропуск примерно на 2 часа
   POST /family {code}   → {family}                    проверка семейного кода
   Стоп-кран: расход за календарный месяц (UTC) из GraphQL; с LIMIT_ALL обычным парам пропуска нет, семье — до LIMIT_FAMILY.
   Пропуска живут 2 часа и статистика чуть запаздывает, поэтому пороги с запасом от бесплатной 1000 ГБ.
   IP нужен только как ключ ограничителя частоты: не сохраняется и в журнал не пишется (журнал выключен в wrangler.jsonc).
   Секреты (wrangler secret put): TURN_KEY_ID, TURN_KEY_API_TOKEN, ACCOUNT_ID, ANALYTICS_TOKEN, FAMILY_CODE. */
export const GB = 1e9;
export const LIMIT_ALL = 800*GB, LIMIT_FAMILY = 950*GB;
export const TTL = 2*60*60;
const FRESH = 5*60*1000;          // как часто спрашиваем статистику
const STALE = 24*60*60*1000;      // статистика не отвечает: столько ещё верим последнему числу…
const STALE_MARGIN = 100*GB;      // …но с запасом побольше
const ORIGINS = ['https://stanislavsidorovich.github.io', 'https://seal.simexio.com'];
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const okOrigin = o => ORIGINS.includes(o) || LOCAL.test(o);

export const cache = {bytes:null, month:'', at:0, tried:0};   // живёт, пока жив экземпляр Worker

async function monthBytes(env, now){
  const d = new Date(now), month = d.toISOString().slice(0, 7);
  if(cache.month === month && cache.bytes !== null && now - cache.at < FRESH) return {bytes:cache.bytes, stale:false};
  if(now - cache.tried > 30000){   // после неудачи не долбим API на каждый запрос
    cache.tried = now;
    try{
      if(!env.ANALYTICS_TOKEN || !env.ACCOUNT_ID) throw new Error('no analytics secrets');
      const query = `query($a:String!,$from:Date!,$to:Date!){viewer{accounts(filter:{accountTag:$a}){callsTurnUsageAdaptiveGroups(limit:1,filter:{date_geq:$from,date_leq:$to}){sum{egressBytes}}}}}`;
      const r = await fetch('https://api.cloudflare.com/client/v4/graphql', {
        method:'POST', headers:{Authorization:`Bearer ${env.ANALYTICS_TOKEN}`, 'Content-Type':'application/json'},
        body:JSON.stringify({query, variables:{a:env.ACCOUNT_ID, from:`${month}-01`, to:d.toISOString().slice(0, 10)}}), signal:AbortSignal.timeout(4000)});
      const j = await r.json();
      const groups = j?.data?.viewer?.accounts?.[0]?.callsTurnUsageAdaptiveGroups;
      if(!r.ok || j.errors?.length || !Array.isArray(groups)) throw new Error('bad analytics answer');
      const bytes = groups.length ? Number(groups[0].sum.egressBytes) : 0;   // за месяц ещё ничего не было
      if(!Number.isFinite(bytes)) throw new Error('bad analytics number');
      Object.assign(cache, {bytes, month, at:now});
      return {bytes, stale:false};
    }catch(e){ console.log('usage check failed:', e.message); }
  }
  if(cache.month === month && cache.bytes !== null && now - cache.at < STALE) return {bytes:cache.bytes, stale:true};
  return {bytes:null, stale:true};
}
// можно ли выдать пропуск: '' или причина отказа
export async function refuse(env, family, now = Date.now()){
  const {bytes, stale} = await monthBytes(env, now);
  if(bytes === null) return family ? '' : 'stats';   // расход неизвестен совсем: только семья (она тратит крохи)
  return bytes + (stale ? STALE_MARGIN : 0) >= (family ? LIMIT_FAMILY : LIMIT_ALL) ? 'limit' : '';
}

async function sameText(a, b){   // сравнение без подсказки по времени ответа
  const h = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([h(a), h(b)]);
  return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0;
}
const allowed = async (limiter, key) => !limiter || (await limiter.limit({key})).success;

export default {
  async fetch(req, env){
    const origin = req.headers.get('Origin') || '';
    if(!okOrigin(origin)) return new Response('forbidden', {status:403});
    const cors = {'Access-Control-Allow-Origin':origin, 'Vary':'Origin', 'Cache-Control':'no-store'};
    const json = (status, body) => new Response(JSON.stringify(body), {status, headers:{...cors, 'Content-Type':'application/json'}});
    if(req.method === 'OPTIONS') return new Response(null, {status:204, headers:{...cors, 'Access-Control-Allow-Methods':'POST', 'Access-Control-Allow-Headers':'Content-Type'}});
    const path = new URL(req.url).pathname;
    if(req.method !== 'POST' || (path !== '/ice' && path !== '/family')) return json(404, {why:'not-found'});

    const ip = req.headers.get('CF-Connecting-IP') || 'local';
    if(!await allowed(env.RATE, ip)) return json(429, {why:'rate'});
    let code = '';
    try{ const b = JSON.parse((await req.text()).slice(0, 500) || '{}'); if(typeof b?.code === 'string') code = b.code.trim().slice(0, 64); }catch(e){}
    if(code && !await allowed(env.RATE_CODE, ip)) return json(429, {why:'rate'});   // подбор семейного кода — ещё строже
    const family = !!code && !!env.FAMILY_CODE && await sameText(code, env.FAMILY_CODE.trim());
    if(path === '/family') return json(200, {family});

    const why = await refuse(env, family);
    if(why) return json(503, {why, family});
    try{
      if(!env.TURN_KEY_ID || !env.TURN_KEY_API_TOKEN) throw new Error('no turn secrets');
      const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, {
        method:'POST', headers:{Authorization:`Bearer ${env.TURN_KEY_API_TOKEN}`, 'Content-Type':'application/json'},
        body:JSON.stringify({ttl:TTL, customIdentifier:family ? 'family' : 'guest'}), signal:AbortSignal.timeout(4000)});
      const j = await r.json();
      if(!r.ok || !Array.isArray(j.iceServers)) throw new Error(`turn answered ${r.status}`);
      // порт 53 браузеры блокируют: такие адреса только тянут время
      const iceServers = j.iceServers.map(s => ({...s, urls:[].concat(s.urls).filter(u => !/:53(\?|$)/.test(u))})).filter(s => s.urls.length);
      return json(200, {iceServers, ttl:TTL, family});
    }catch(e){ console.log('turn pass failed:', e.message); return json(502, {why:'turn', family}); }
  },
};
