#!/usr/bin/env node
/* Утечки памяти (headless Edge, playwright-core): много раз входим и выходим из одного режима, после каждого круга — сборка мусора и замер.
   Запуск:  node tools/memory.js --only=blizzard,storm [--cycles=5] [--sec=4] [--who] [--long=60]
   --who     после кругов показать, где созданы геометрии и текстуры, которых стало больше (строка js);
   --no-sweep  не звать gpuSweep() перед замером (первые 10 с круга без уборки видно то, что копится);
   --long=N  не входить и выходить, а один раз войти и играть N секунд, замер каждые 10 с (рост внутри одной игры).
   Столбцы: heap — куча JS, МБ; buf — массивы вершин и пикселей вне кучи, МБ; geo/tex — renderer.info.memory (занято в видеопамяти и не освобождено); prog — шейдеры;
   geoJS/texJS/pxMB — геометрии и canvas-текстуры, ещё живые в JS после сборки мусора (pxMB — их пиксели);
   dom/lsn — узлы DOM и слушатели; audio — живые AudioNode. «Рост за круг» считается от 2-го замера (1-й — разогрев).
   Режимы — из списка MODES ниже; без --only идут все по очереди, по одному. */
const { findPlaywright, serve, launch } = require('./lib');

const arg = (k, d) => { const a = process.argv.find(x => x === '--' + k || x.startsWith('--' + k + '=')); return a ? (a.includes('=') ? a.split('=')[1] : true) : d; };
const CYCLES = +arg('cycles', 5), SEC = +arg('sec', 4), WHO = !!arg('who', false), LONG = +arg('long', 0), NOSWEEP = !!arg('no-sweep', false);
const ONLY = arg('only', '') ? String(arg('only')).split(',') : null;

const HIDE = `$('#intro').hidden = true; started = true;`;
const HOME_BTN = `{ const b = document.getElementById('btnRunHome'); if(b) b.click(); }`;
/* pet — сначала уголок малыша; enter — войти (без ожидания конца игры); click — нажать после входа; exit — выйти. */
const rs = lv => ({ enter: `rsLvPick = '${lv}'; rescueGame('ping');`, click: ['.rs-lvs [data-lv="' + lv + '"]', '.rs-roles [data-r="jump"]'], exit: HOME_BTN, warm: `Q ? Q.L.id : ''` });
const storm = n => ({ enter: `stormRun('ping', null, ${n})`, exit: HOME_BTN });
const petFun = (k, extra = '') => ({ pet: 1, enter: `funPre = '${k}'; petDo('fun'); ${extra}` });
const room = id => ({ pet: 1, taps: false, done: `!homeMode && !busy`, enter: `save.home.rooms = {games: 2, trophy: 2, ocean: 2}; homeEnter().then(() => ${id === 'ocean' ? 'ocGo()' : `rmGo('${id}')`})`, exit: `homeLeave()` });
const MODES = {
  blizzard: rs('snow'),
  walrus: { ...rs('snow'), enter: `rsLvPick = 'snow'; rescueGame('ping'); const iv = setInterval(() => { if(Q && Q.L.id === 'snow' && Q.st === 'go'){ clearInterval(iv); Q.won = true; const m = Q.moms.find(m => m.ok); if(m) wlStart(m); } }, 200)`, warm: `Q ? Q.L.id + (typeof WL !== 'undefined' && WL ? ' финал' : ' без финала') : ''` },
  gloom: { ...petFun('dive', `setTimeout(() => { save.dive.n = 3; save.dive.gloom.st = 2; if(DV) DV.gl.t = 0.05; }, 1500)`), exit: `if(DV) DV.quit()`, warm: `DV && DV.gl ? DV.gl.st + (DV.gl.boss ? ' boss' : '') : ''` },
  'swim-race': { enter: `swimGame('race')`, exit: HOME_BTN },
  'slide-race': { enter: `slideGame('race')`, exit: HOME_BTN },
  'storm-1': storm(0), 'storm-2': storm(1), 'storm-3': storm(2), 'storm-4': storm(3),
  hospital: { taps: false, anyBusy: 1, done: `!S`, enter: `spawnPatient()`, exit: `{ const s = S && S.seal; if(s){ S = null; leave(s); } }`, sec: 6 },
  home: { pet: 1, taps: false, done: `!homeMode && !busy`, enter: `homeEnter()`, exit: `homeLeave()` },
  ocean: room('ocean'), games: room('games'), trophy: room('trophy'),
  isle: { ...petFun('isle'), exit: `if(ISL) ISL.done(null)` }
};

function makeSave(){
  return {
    version: 1, free: true, progress: 12, shifts: 6, shells: 300,
    who: { name: 'Сабрина', g: 'f', asked: true },
    pet: { name: 'Тюпа', f: true, coat: 'snow', stage: 3, played: true, finds: ['a'] },
    story: { open: 8, fest: [], seen: [], sa: true },
    storm: { st: 4 }, dive: { n: 5, seen: [] }, coop: { wins: 3, resc: { wins: 3, lv: { bay: 1, grot: 1, snow: 1, glow: 1, kelp: 1, fest: 1 } } },
    pt: { blot: true, bear: true }
  };
}
const IGNORE = [/vibrate/i, /Failed to load resource/i, /fonts\.g(oogleapis|static)/i, /net::ERR_/i, /peerjs|WebSocket/i, /AudioContext was not allowed/i, /favicon/i];

/* Считаем живые объекты без удержания ссылок: FinalizationRegistry сообщает, когда объект действительно собран. */
function probes(){
  const c = window.__c = { geo: 0, tex: 0, px: 0, audio: 0 };
  const reg = new FinalizationRegistry(h => { c[h.k]--; if(h.px) c.px -= h.px; });
  const B = window.BaseAudioContext;
  if(B) for(const k of Object.getOwnPropertyNames(B.prototype)){
    if(!/^create[A-Z]/.test(k) || k === 'createBuffer' || k === 'createPeriodicWave') continue;
    const f = B.prototype[k];
    B.prototype[k] = function(...a){ const n = f.apply(this, a); c.audio++; reg.register(n, { k: 'audio' }); return n; };
  }
  window.__arm = who => {
    const G = THREE.BufferGeometry.prototype, set = G.setAttribute, seen = new WeakSet();
    const site = () => (new Error().stack.split('\n').filter(l => /\/js\//.test(l) && !/world\.js.*(canvasTex|toon|addOutline)/.test(l)).slice(0, 2).map(l => l.replace(/^\s*at /, '').replace(/https?:\/\/[^/]+\//, '')).join(' ← ')) || '(three)';
    const live = window.__live = new Set();   // только с --who: что занято в видеопамяти и не освобождено
    G.setAttribute = function(n, a){ if(!seen.has(this)){ seen.add(this); c.geo++; reg.register(this, { k: 'geo' }); if(who) this.__site = site(); } return set.call(this, n, a); };
    const ct = window.canvasTex;
    window.canvasTex = function(...a){ const t = ct.apply(this, a); c.tex++; const px = t.image.width*t.image.height*4; c.px += px; reg.register(t, { k: 'tex', px }); if(who) t.__site = site(); return t; };
    if(who) for(const [P, kind] of [[THREE.BufferGeometry.prototype, 'geo'], [THREE.Texture.prototype, 'tex']]){
      const add = P.addEventListener;
      P.addEventListener = function(type, fn){ if(type === 'dispose' && !live.has(this)){ live.add(this); this.__kind = kind; add.call(this, 'dispose', () => live.delete(this)); } return add.call(this, type, fn); };
    }
  };
}

const COLS = ['heap', 'buf', 'geo', 'tex', 'prog', 'geoJS', 'texJS', 'pxMB', 'dom', 'lsn', 'audio'];
async function measure(page, cdp){
  if(!NOSWEEP){ await page.evaluate(() => { if(window.gpuSweep) gpuSweep(); }); await page.waitForTimeout(300); }   // уборка видеопамяти (world.js): не ждём её 10 с
  for(let i = 0; i < 3; i++){ await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(150); }
  const hu = await cdp.send('Runtime.getHeapUsage'), heap = hu.usedSize / 1048576, buf = (hu.backingStorageSize || 0) / 1048576;
  const dc = await cdp.send('Memory.getDOMCounters');
  const r = await page.evaluate(() => ({ geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures, prog: renderer.info.programs.length, geoJS: __c.geo, texJS: __c.tex, pxMB: __c.px / 1048576, audio: __c.audio }));
  return { heap: +heap.toFixed(1), buf: +buf.toFixed(1), ...r, pxMB: +r.pxMB.toFixed(1), dom: dc.nodes, lsn: dc.jsEventListeners };
}
const line = (label, m) => label.padEnd(8) + COLS.map(k => String(m[k]).padStart(8)).join('');
const whoNow = page => page.evaluate(() => { const o = {}; for(const x of __live){ const k = x.__kind + ' ' + (x.__site || '(до замера)'); o[k] = (o[k] || 0) + 1; } return o; });

async function taps(page, sec){
  const t = Date.now();
  while(Date.now() - t < sec*1000){
    const x = 20 + Math.random()*335, y = 180 + Math.random()*540;
    await page.mouse.click(x, y);
    await page.waitForTimeout(300);
  }
}

async function runMode(browser, base, name, m){
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, deviceScaleFactor: 1 });
  const errors = [], rows = [];
  await ctx.addInitScript(s => { try{ localStorage.setItem('sh.save', JSON.stringify(s)); localStorage.setItem('sh.lang', 'ru'); }catch(e){} }, makeSave());
  await ctx.addInitScript(probes);
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  page.on('pageerror', e => errors.push('pageerror: ' + (e.stack || e.message).split('\n').slice(0, 2).join(' | ')));
  page.on('console', c => { if(c.type() === 'error' && !IGNORE.some(r => r.test(c.text()))) errors.push('console: ' + c.text().slice(0, 240)); });
  page.on('crash', () => errors.push('ВКЛАДКА УПАЛА'));
  const t0 = Date.now();
  console.log(`\n== ${name} ==\n` + ''.padEnd(8) + COLS.map(k => k.padStart(8)).join(''));
  try{
    await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof $ === 'function' && document.getElementById('intro') && !document.getElementById('intro').hidden, null, { timeout: 30000 });
    await page.evaluate(who => __arm(who), WHO);
    await page.waitForTimeout(1200);
    if(m.pet){ await page.evaluate(() => { $('#btnIntroPet').click(); }); await page.waitForTimeout(3000); }
    else await page.evaluate(`(() => { ${HIDE} })()`);
    const enter = async () => {
      await page.evaluate(`(() => { ${m.enter}; })()`);
      for(const sel of m.click || []){   // меню уровней и роли (без ElementHandle: он держал бы кнопку в памяти)
        await page.waitForFunction(q => !!document.querySelector(q), sel, { timeout: 8000 }); await page.waitForTimeout(400); await page.evaluate(q => document.querySelector(q).click(), sel);
      }
    };
    if(LONG){
      await enter();
      for(let t = 0; t < LONG; t += 10){
        await taps(page, 10);
        const r = await measure(page, cdp); rows.push(r);
        console.log(line(`${t + 10} с`, r) + (m.warm ? '  ' + await page.evaluate(m.warm) : ''));
      }
    }else{
      let first = null;
      for(let i = 1; i <= CYCLES; i++){
        await enter();
        if(m.taps === false) await page.waitForTimeout((m.sec || SEC)*1000); else await taps(page, m.sec || SEC);
        const state = m.warm ? await page.evaluate(m.warm) : '';
        // выход может отказать («сначала закончи»), поэтому просим, пока режим действительно не закроется
        const done = m.done || `!document.getElementById('btnRunHome') && mgRoot.hidden && !busy`;
        let closed = false;
        for(let k = 0; k < 12 && !closed; k++){
          if(!m.anyBusy) await page.waitForFunction(() => !busy, null, { timeout: 9000 }).catch(() => {});
          await page.evaluate(`(() => { ${m.exit}; })()`);
          closed = await page.waitForFunction(done, null, { timeout: 2500 }).then(() => true, () => false);
        }
        if(!closed) errors.push(`круг ${i}: режим не закрылся`);
        await page.waitForTimeout(3000);
        const r = await measure(page, cdp); rows.push(r);
        console.log(line(`круг ${i}`, r) + (state ? '  ' + state : ''));
        if(WHO && i === 2) first = await whoNow(page);
      }
      if(rows.length > 2){
        const a = rows[1], b = rows[rows.length - 1], d = {};
        for(const k of COLS) d[k] = +((b[k] - a[k]) / (rows.length - 2)).toFixed(1);
        console.log(line('рост', d));
      }
      if(WHO && first){
        const last = await whoNow(page);
        const up = Object.entries(last).map(([k, v]) => [k, (v - (first[k] || 0)) / (CYCLES - 2)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 15);
        console.log('не освобождено, за круг:'); for(const [k, v] of up) console.log(`  +${v.toFixed(1)}  ${k}`);
      }
    }
  }catch(e){ errors.push('runner: ' + e.message.split('\n')[0]); }
  await ctx.close().catch(() => {});
  for(const e of new Set(errors)) console.log('  ! ' + e);
  console.log(`  (${Math.round((Date.now() - t0)/1000)} с)`);
}

(async () => {
  const pw = findPlaywright();
  const { srv, port } = await serve(), base = `http://127.0.0.1:${port}`;
  for(const n of ONLY || Object.keys(MODES)){
    if(!MODES[n]){ console.log('нет режима ' + n); continue; }
    const browser = await launch(pw);   // свой браузер на режим: чужой мусор не мешает
    await runMode(browser, base, n, MODES[n]);
    await browser.close();
  }
  srv.close();
})().catch(e => { console.error(e); process.exit(2); });
