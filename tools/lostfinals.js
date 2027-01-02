#!/usr/bin/env node
/* 🌿✨ Проверка финалов «Подводного леса» (js/kelpforest.js) и «Пещеры сияния» (js/glowcave.js): headless Edge, 375×812,
   двумя «пальцами» по кнопкам экрана, как ребёнок. Уровень до финала пропускаем командой, финал играет бот вместо ребёнка.
   Меряет у каждого игрока: сколько нажатий, долю времени «палец без дела» (ничего не нажимали дольше 1 с), длину финала.
   Случаи: jump, strong — с Пингом; solo — без напарника; idle-jump, idle-strong — ребёнок стоит 10 с (Пинг один не пройдёт и зовёт), потом победа;
   net — по сети: два окна (сообщения пересылает скрипт), хозяйка Прыгун; net2 — хозяйка Силач; left — гость ушёл посреди финала.
   Запуск:  node tools/lostfinals.js [--lv=kelp,glow] [--case=jump,strong,solo,idle-jump,idle-strong,net,net2,left] [--shots=папка] [--lang=en] */
const { findPlaywright, serve, launch } = require('./lib');
const path = require('path'), fs = require('fs');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const LVS = arg('lv', 'kelp,glow').split(','), CASES = arg('case', 'jump,strong,solo,idle-jump,idle-strong,net,net2,left').split(','), SHOTS = arg('shots', ''), LANG = arg('lang', 'ru');
const [VW, VH] = arg('size', '375x812').split('x').map(Number);
let fails = 0;
const ok = (c, msg) => { console.log(`${c ? '✓' : '✗'} ${msg}`); if(!c) fails++; };
const save = { version: 3, free: true, progress: 12, shifts: 6, shells: 300, who: { name: 'Аня', g: 'f', asked: true },
  pet: { name: 'Тюпа', f: true, coat: 'snow', stage: 3, played: true, finds: [] }, story: { open: 8, fest: [], seen: 8, sa: true },
  coop: { wins: 3, resc: { wins: 3, lv: { bay: 1, grot: 1, snow: 1, glow: 1, kelp: 1 } } }, adv: { tips: ['ch1', 'isle'] } };

/* на странице: что сейчас сделал бы ребёнок (не идеально: иногда промахивается) —
   {dir:'l'|'r'|null, dive:держит ли кнопку нырка, tap:'jump'|'act'|'swap'|null, gap} */
const brain = () => {
  const me = Q.me, k = Q.actB.hidden ? '' : Q.actB.dataset.k, J = me.role === 'jump', kelp = Q.L.id === 'kelp', solo = Q.mode === 'solo';
  const out = { st: Q.st, end: Q.end, k, dir: null, dive: false, tap: null, ph: kelp ? 'sw' + KFW.sw + 'r' + KFW.fs.r + 's' + KFW.fs.s : 'esc' + GCW.esc };
  if(Q.st !== 'go' || me.bub) return out;
  const go = (x, e = 0.25) => { out.dir = Math.abs(x - me.x) < e ? null : x > me.x ? 'r' : 'l'; }, tap = (t, g) => { out.tap = t; out.gap = g; };
  if(kelp){
    const F = KFW.fs, i = Math.min(2, F.r), c = kfMid(i), need = F.r < 3 ? KF_ROPE[F.r].stomp : 0;
    if(J){
      if(!kfOnHop(me, i)){
        if(!me.air || me.inW || Math.abs(me.x - c) > 0.3) go(c, 0.3);
        if(!me.air && !me.inW && KF.hop.concat([KF.berg2]).some(b => me.x > b[1] - 0.4 && me.x < b[1] + 0.42)) tap('jump', 500);
      } else if(F.r === 3){ if(F.s === 1 && k === 'loop') tap('act', 900); }
      else if(F.s === 0 && F.n < need) tap('jump', 800);
      else if(F.s === 2){ const u = kfFly().u; if(u > 0.25 && u < 0.7 && (!me.air || F.r === 2 && me.jumps === 1 && me.vy < 1.5)) tap('jump', 150); }
      if(solo && !out.tap && !out.dir && (F.s === 1 && F.r < 3 || F.s === 0 && F.n >= need)) tap('swap', 900);
    } else {
      const x = F.r === 3 ? KF.loopX : F.s === 3 ? F.x : KF.roots[F.r];
      go(x, 0.25);
      if(F.r === 3){ if(me.x < KF.hop[2][1] + 0.3) out.dive = true; else if(F.s === 2 && kfFly().u > 0.4) tap('jump', 500); else if(solo && F.s === 1 && !out.dir) tap('swap', 900); }
      else if(F.s === 0){ if(k === 'pluck'){ if(F.n >= need || Math.random() < 0.05) tap('act', 330); } else out.dive = true; if(solo && F.n < need) tap('swap', 900); }
      else if(F.s === 1 && k === 'toss'){ if(solo ? kfOnHop(Q.pal, F.r) : true) tap('act', 700); else tap('swap', 900); }
    }
  } else {
    if(GCW.esc < 2) return out;
    const E = GC.esc, seg = gcSeg(), P = Q.pup, S = gcSeal('strong'), dig = GCW.esc === 3 && GCW.pile.n < GC_ICE.dig;
    if(GCW.esc === 4) return out;
    if(GCW.esc === 5){ out.dir = 'r'; return out; }
    if(J){
      if(me.climb){
        const d = GCW.bx - P.x; if(d < (window.__far ? 1.9 : 1)) window.__far = true; if(d > 1.9) window.__far = false;   // повёл — подождал — повёл
        if(gcSunOn(S)) out.dir = window.__far ? 'r' : null;
        if(solo && !gcSunOn(S)) tap('swap', 900);
        if(solo && dig && P.x > E.pile[0] - 0.8) tap('swap', 900);
      } else if(k === 'lens') tap('act', 400);
      else if(GCW.esc === 3 && me.x < E.pile[1] + 0.4 && me.y > 1.9){ out.dir = 'r'; if(!me.air && me.x > E.seg[0].lens + 0.6 && me.x < E.pile[0]) tap('jump', 400); }
      else {
        const x = seg.lens; if(!me.air && me.y < 1){ if(me.x > x - 0.9) window.__run = false; else if(me.x < x - 2) window.__run = true; }
        if(me.y > 1.9 && !me.air) go(x, 0.3); else if(window.__run === false && !me.air) out.dir = 'l';
        else { out.dir = 'r'; if(!me.air && me.x > x - 2 && me.x < x - 1.1) tap('jump', 250); else if(me.air && me.jumps === 1 && me.vy < 1.5 && me.x < x) tap('jump', 250); }
      }
    } else if(k === 'dig') tap('act', 400);
    else if(dig) go(E.pile[0] - 0.5); else { go(GCW.sun, 0.35); if(solo && !out.dir && (GCW.esc !== 3 || !dig)) tap('swap', 900); }
  }
  return out;
};
/* на странице: уровень до финала — командой */
const toFinal = () => {
  const kelp = Q.L.id === 'kelp', J = Q.me.role === 'jump', put = (p, x, y) => { p.x = p.nx = x; p.y = p.ny = y; p.vx = p.vy = 0; };
  if(kelp){
    rsLever(0, true); rsLever(1, true); KFW.wall.k = KFW.gate.k = 1;
    put(J ? Q.me : Q.pal, 50, 1.5); put(J ? Q.pal : Q.me, 53, -1); Q.cx = 53;
    if(Q.mode !== 'net' || net.host){ for(let i = 0; i < 3; i++) kfKnot(); kfBell(); }
  } else {
    gcMelt(0, true); gcMelt(1, true);
    put(J ? Q.me : Q.pal, 49.8, 2); put(J ? Q.pal : Q.me, 46, 0); Q.cx = 51;
    if(Q.mode !== 'net' || net.host) gcFree();
  }
};

(async () => {
  const pw = findPlaywright(), { srv, port } = await serve(), browser = await launch(pw);
  if(SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const open = async tag => {
    const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, hasTouch: true, isMobile: VW < 1000, locale: LANG === 'en' ? 'en-US' : 'ru-RU' });
    await ctx.addInitScript(([s, l]) => { try{ localStorage.setItem('sh.save', JSON.stringify(s)); localStorage.setItem('sh.lang', l); }catch(e){} }, [save, LANG]);
    const page = await ctx.newPage(); page.errs = []; page.tag = tag; page.cdp = await ctx.newCDPSession(page); page.shots = 0;
    page.on('pageerror', e => page.errs.push((e.stack || e.message).split('\n').slice(0, 2).join(' | ')));
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof $ === 'function' && !$('#intro').hidden, null, { timeout: 30000 });
    await page.waitForTimeout(1200);
    await page.evaluate(`window.__brain = ${brain}; window.__toFinal = ${toFinal}`);
    return page;
  };
  const begin = (page, mode, lv) => page.evaluate(([m, lv]) => { $('#intro').hidden = true; started = true; rsLvPick = lv; rsLvAuto = true; rescueGame(m); }, [mode, lv]);
  const role = async (page, r) => { await page.waitForSelector('.rs-roles .picks', { state: 'attached' }); await page.waitForTimeout(500); await page.tap(`.rs-roles [data-r="${r}"]`); };
  const ready = async page => {
    await page.waitForFunction(() => typeof Q !== 'undefined' && Q && Q.st === 'go', null, { timeout: 20000 });
    await page.evaluate(() => {
      __toFinal();
      const P = performance, M = window.__m = { idle: 0, all: 0, last: P.now(), held: 0, taps: 0, log: [] }; let t = P.now();
      const on = () => Q && Q.st === 'go' && (Q.L.id === 'kelp' ? KFW.sw === 1 : GCW.esc >= 2);
      addEventListener('pointerdown', () => { M.held = 1; if(on()) M.taps++; M.last = P.now(); }, true);
      for(const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { M.held = 0; M.last = P.now(); }, true);
      const f = () => { const n = P.now(), dt = (n - t)/1000; t = n;
        if(on()){ M.fr = (M.fr || 0) + 1; if(!M.all) M.last = n; M.all += dt; if(!M.held && n - M.last > 1000) M.idle += dt; }
        requestAnimationFrame(f); };
      f();
    });
  };
  const snap = (page, key) => page.screenshot({ path: path.join(SHOTS, `${page.tag}-${String(page.shots++).padStart(2, '0')}-${key}.png`) });
  // играет до конца финала (или пока until — время, с — не вышло): два «пальца» живут на самой странице, скрипт только ждёт и снимает
  const play = async (page, max = 60) => {
    await page.evaluate(() => {
      const fire = (type, sel, id) => { const b = document.querySelector(sel); if(!b || b.hidden) return false;
        const r = b.getBoundingClientRect(), x = r.x + r.width/2, y = r.y + r.height/2, top = document.elementFromPoint(x, y);
        if(type === 'pointerdown' && !(top && b.contains(top))) return false;   // кнопку что-то закрыло — палец не попал
        b.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch', clientX: x, clientY: y })); return true; };
      let dir = null, dive = false, last = 0, tapUp = 0, tapSel = '';
      window.__play = true;
      const f = () => {
        const n = performance.now(), s = Q && window.__play ? __brain() : null;
        if(tapSel && n > tapUp){ fire('pointerup', tapSel, 12); tapSel = ''; }
        const stop = !s || s.end;
        // левый палец — ◀ ▶, правый — прыжок и кнопка действия
        const d = stop ? null : s.dir;
        if(d !== dir){ if(dir) fire('pointerup', '.rs-' + dir, 11); dir = d && fire('pointerdown', '.rs-' + d, 11) ? d : null; }
        const dv = !stop && s.dive && s.k === 'dive' && !s.tap;
        if(dv !== dive){ fire(dv ? 'pointerdown' : 'pointerup', '.rs-act', 12); dive = dv; }
        if(!stop && s.tap && !tapSel && n - last > (s.gap || 230)){ const q = { jump: '.rs-jump', act: '.rs-act', swap: '.rs-swap' }[s.tap]; last = n;
          if(s.tap === 'swap') document.querySelector(q).click(); else if(fire('pointerdown', q, 12)){ tapSel = q; tapUp = n + 60; } }
        if(!stop || tapSel) requestAnimationFrame(f);
      };
      f();
    });
    const t0 = Date.now(); let key = '', shot = 0;
    while(Date.now() - t0 < max*1000){
      const s = await page.evaluate(() => Q && !Q.end ? { ph: (Q.L.id === 'kelp' ? 'sw' + KFW.sw + (KFW.fs ? 'r' + KFW.fs.r + 's' + KFW.fs.s : '') : 'esc' + GCW.esc) + Q.st } : null);
      if(!s) break;
      if(SHOTS && (s.ph !== key || Date.now() - shot > 2000)){ key = s.ph; shot = Date.now(); await snap(page, key); }
      await page.waitForTimeout(120);
    }
    await page.evaluate(() => { window.__play = false; }); await page.waitForTimeout(100);
  };
  const finish = async page => {
    const won = await page.waitForSelector('.co-end', { timeout: 6000 }).then(() => true, () => false), m = await page.evaluate(() => ({ ...__m, where: Q && { x: Q.me.x, y: Q.me.y, st: Q.st } }));
    ok(won, `${page.tag}: победа · финал ${m.all.toFixed(1)} с · нажатий ${m.taps} · без дела ${m.idle.toFixed(1)} с (${Math.round(m.idle/Math.max(0.1, m.all)*100)}%) · ${Math.round(m.fr/m.all)} к/с` + (won ? '' : ' ' + JSON.stringify(m.where)));
    if(SHOTS){ await page.waitForTimeout(900); await snap(page, 'win'); }
    ok(!page.errs.length, `${page.tag}: ошибок на странице нет` + (page.errs.length ? ': ' + page.errs.join(' ; ') : ''));
    return m;
  };
  for(const lv of LVS) for(const c of CASES){
    const tag = `${lv}-${c}`;
    if(!/^(net|net2|left)$/.test(c)){
      const page = await open(tag), r = c.replace('idle-', '');
      await begin(page, c === 'solo' ? 'solo' : 'ping', lv); await role(page, r === 'strong' ? 'strong' : 'jump'); await ready(page);
      if(c.startsWith('idle')){
        await page.waitForTimeout(10000);
        const s = await page.evaluate(() => ({ st: Q.st }));
        ok(s.st === 'go', `${tag}: стою 10 с — Пинг один не проходит`);
      }
      await play(page); await finish(page); await page.context().close(); continue;
    }
    const A = await open(tag + '-host'), B = await open(tag + '-guest');
    for(const [pg, host] of [[A, true], [B, false]]) await pg.evaluate(h => { window.__out = []; net.host = h; net.conn = { open: true, send: m => __out.push(JSON.parse(JSON.stringify(m))) }; net.peer = { destroyed: false, destroy(){} }; }, host);
    let live = true;
    const give = (pg, ms) => ms.length && pg.evaluate(ms => { for(const m of ms) if(net.on[m.t]) net.on[m.t](m); }, ms);
    const relay = (async () => { while(live){ try{ await give(B, await A.evaluate(() => __out.splice(0))); await give(A, await B.evaluate(() => __out.splice(0))); }catch(e){} await new Promise(r => setTimeout(r, 60)); } })();
    await begin(B, 'net', lv); await begin(A, 'net', lv); await role(A, c === 'net2' ? 'strong' : 'jump');
    await Promise.all([ready(A), ready(B)]);
    if(c !== 'left'){
      await Promise.all([play(A), play(B)]);
      const [a, b] = [await finish(A), await finish(B)];
      ok(Math.abs(a.all - b.all) < 1, `${tag}: финал кончился у обоих вместе (${a.all.toFixed(1)} и ${b.all.toFixed(1)} с)`);
    } else {
      await Promise.all([play(A, 9), play(B, 9)]);
      live = false; await relay; await A.evaluate(() => net.on.bye({ t: 'bye' }));
      await play(A); await finish(A);
    }
    live = false; await relay; await A.context().close(); await B.context().close();
  }
  await browser.close(); srv.close();
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
