// 금간뫼의 지진: 일정, 세 번의 흔들림, 갈라지는 땅과 떨어지는 바위, 건물 손상과 수리, 우두머리, 목표. flood.js 다음, map.js 앞에 읽는다
PERILS.quake = { n: '지진', every: DAY * 2, warn: 70, on: 78, after: 90 };
const SHOCKS = [[0, .55], [28, .75], [56, 1]], SHOCK_LEN = 11; // 본번이 시작되고 몇 초 뒤, 얼마나 세게
const quake = { t: -1, s: null, ph: 'calm', v: 0, left: 0, i: -1, sh: 0, k: -1 };
const calmQuake = i => !!S.lit4 && (i % 2 === 1 || S.tremor + i * PERILS.quake.every < S.lit4) || doomOver(S.tremor + i * PERILS.quake.every, PERILS.quake), quakeWeak = () => doomOn ? doomShock(quake) : S.lit4 ? .5 : 1;
function quakeNow() {
  if (quake.t === S.t && quake.s === S) return quake; const p = PERILS.quake, q = doomOn ? doomAt('quake') : perilAt('quake', S.t, S.tremor, calmQuake); Object.assign(quake, q, { t: S.t, s: S, sh: 0, k: -1, open: 0 }); const s = q.ph === 'calm' ? 0 : p[q.ph] - q.left;
  if (q.ph === 'on') SHOCKS.forEach(([at, w], k) => { if (s >= at) { quake.k = k; quake.sh = w * smooth(0, 1, s - at) * smooth(SHOCK_LEN, SHOCK_LEN - 3, s - at); quake.open = lerp(k ? SHOCKS[k - 1][1] : 0, w, smooth(.5, 6, s - at)); } }); else if (q.ph === 'after') quake.open = smooth(p.after, p.after - 25, s); else if (q.ph === 'warn') quake.sh = .07 * smooth(8, 0, Math.abs((s % 24) - 12)); quake.open *= quakeWeak(); return quake;
}
const irons = nodes.filter(n => n.k === 'iron'), mount = () => beasts.find(e => e.k === 'mount'), here3 = () => landAt(pl.x) === 3 && !sail;
let qPh = null, qFor = null, qTick = 0, rockT = 0, slipT = 0, runDir = 1.5; const rocks = [];
// 흔들림 하나가 건물에 주는 손상. 떠나 있는 동안에는 무너지기 직전에서 멈춘다
function shockHit(k, live) {
  const w = SHOCKS[k][1] * quakeWeak(); let fell = 0; for (const b of S.blds) { if (landAt(b.x) !== (doomOn ? landAt(pl.x) : 3) || !frail(b) || broken(b)) continue; const f = floorsOf(b), on = faultDist(b.x, b.z) < (b.k === 'home' ? 4.5 : BUILDS[b.k].r + 1.6), d = 13 * w * frail(b) * (1 + .6 * (f - 1)) * (on ? 2.6 : 1) * (b.br ? .3 : 1); b.dm = Math.min(live ? 100 : 90, (b.dm || 0) + d); if (broken(b)) { fell++; burst(b.x, height(b.x, b.z) + 1, b.z, 0xcbb79a, 14); } }
  if (fell) { toast(`건물 ${fell}채가 무너졌습니다. 널빤지로 다시 세울 수 있습니다`); sfx('chop'); } dirty = true;
}
function shockLive(k) { sfx('roar'); if (pl.room && !(pl.room.b.br) && !(pl.hurt > 0)) { hurt(Math.round((14 + pl.lv * 6) * SHOCKS[k][1])); toast('집 안의 세간이 쏟아졌습니다. 흔들리는 동안에는 탁 트인 곳이 안전합니다'); } }
function shockStep() { // 지나간 흔들림을 차례로 센다. 잠을 자거나 다른 섬에 있어도 빠뜨리지 않는다
  if (!(S.tremor >= 0)) return; const p = PERILS.quake, t = S.t - S.tremor - p.warn, i = Math.floor(t / p.every); let n = i * 3 - 1; if (t >= 0) SHOCKS.forEach(([at], k) => { if (t - i * p.every >= at + 1) n = i * 3 + k; }); if (!(n > (S.shock ?? -1))) return;
  const from = Math.max((S.shock ?? -1) + 1, n - 11); S.shock = n; for (let q = from; q <= n; q++) if (!calmQuake(Math.floor(q / 3))) { S.seen.quake = 1; const live = q === n && here3(); shockHit(q % 3, live); if (live) shockLive(q % 3); }
}
// 바위는 바위산 가까이에서만 떨어진다. 붉은 원이 다 차기 전에 벗어난다
// 별돌의 사흘에는 물과 안개를 피할 곳이 바위산뿐이라 바위가 떨어지지 않는다
const underCrag = (x, z) => !doomOn && landAt(x) === 3 && (cragAt(x - RIFT.x, z) > .25 || CRAGS.some(([a, b, r]) => Math.hypot(x - RIFT.x - a, z - b) < r + 3));
const rockG = [merge([rk(.8, 0x6c717b, 0x9a96a6, 0, 0, 0, 1, .9, 1)]), merge([rk(.72, 0xd8451c, 0xffb03f, 0, 0, 0, 1, .9, 1), ...[[.45, .3, .3], [-.45, .1, .35], [.1, -.4, .45], [-.2, .45, -.35], [.35, -.1, -.5]].map(([x, y, z]) => rk(.34, 0x2f282c, 0x4a3c3e, x, y, z))])];
function dropRock(x, z, hot) {
  if (rocks.filter(q => q.t > 0).length >= 6) return; let q = rocks.find(q => !(q.t > 0) && q.rest <= 0); if (!q && rocks.length < 9) { q = { m: new THREE.Mesh(rockG[0], MAT), w: warnRing(), g: glow(0xff7a2a, 4.5, .9) }; q.m.castShadow = true; scene.add(q.m, q.g); rocks.push(q); } if (!q) return; q.m.geometry = rockG[hot]; Object.assign(q, { x, z, hot, t: 1.5, rest: 0, r: 1.7 });
}
function rockStep(dt) {
  if (quake.ph === 'on' && quake.sh > .25 && hits(pl.x, 3) && !sail && (rockT -= dt) < 0) { rockT = .55; const a = Math.random() * 6.28, d = rocks.length % 3 ? Math.random() * 9 : Math.random() * 1.5, x = pl.x + Math.cos(a) * d, z = pl.z + Math.sin(a) * d; if (underCrag(x, z)) dropRock(x, z, 0); }
  for (const q of rocks) { if (q.t > 0) { q.t -= dt; if (q.t <= 0) { q.rest = 2.2; burst(q.x, height(q.x, q.z) + .4, q.z, q.hot ? 0xff8a3a : 0xb9b2c0, 9); sfx('mine'); if (Math.hypot(pl.x - q.x, pl.z - q.z) < q.r && !pl.room && !pl.under && !pl.perch && !(q.hot && roofed())) hurt(q.hot ? 22 : 18); for (const b of S.blds) if (frail(b) && landAt(b.x) === landAt(q.x) && b.k !== 'home' && dist(b, q) < BUILDS[b.k].r + .8 && !broken(b)) b.dm = Math.min(99, (b.dm || 0) + 8 * (b.br ? .3 : 1)); } } else if (q.rest > 0) q.rest -= dt; }
}
function warnRing() { const g = warn[0].clone(true); g.f = g.children[1]; g.visible = false; scene.add(g); return g; }
function quakeStep(dt) {
  if (qFor !== S) { qFor = S; qPh = null; for (const q of rocks) q.t = q.rest = 0; }
  if (S.seen.rift && !(S.tremor >= 0) && !sail) { S.tremor = S.t + DAY * .75; S.shock = -1; dirty = true;
    tale('땅이 낮게 웁니다', '금간뫼는 깨진 그릇처럼 이어 붙은 섬입니다. 한나절 뒤부터 이따금 땅이 세 번 흔들리고, 금이 간 줄을 따라 갈라집니다. 갈라지는 줄은 늘 같아서 지도에 나옵니다. 건물은 줄에서 떨어진 곳에 낮게 짓고, 버팀목(brace)을 대어 두세요. 흔들릴 때는 바위산과 집에서 나와 탁 트인 곳에 서세요. 땅이 벌어진 동안에만 쇳돌(iron ore)을 캘 수 있습니다.'); }
  const f = quakeNow(), here = landAt(pl.x) === 3; gape = f.open; shockStep(); rockStep(dt);
  if (f.ph !== qPh) { if (qPh !== null && here && !doomOn) { if (f.ph === 'warn') { runDir = Math.random() * 6.28; toast('땅이 낮게 울고 동물들이 달아납니다. 곧 지진이 옵니다'); sfx('roar'); } else if (f.ph === 'on') toast('땅이 흔들립니다! 바위산과 집에서 떨어지세요'); else if (f.ph === 'after') toast('흔들림이 멎었습니다. 갈라진 틈에 쇳돌이 드러났습니다', 1); else if (qPh === 'after') toast('갈라진 땅이 다시 닫혔습니다'); } qPh = f.ph; qTick = 0; dirty = true; }
  if ((qTick -= dt) < 0) { qTick = 1; const up = gape > .35; for (const n of irons) show_(n, up && !(n.back > S.t)); }
  // 벌어진 틈에 발을 디디고 있으면 가장자리로 튕겨 나온다
  if (here && !sail && !pl.perch && !(pl.roll > 0) && !pl.climb && !(pl.lv > 0) && inRift(pl.x, pl.z)) { const q = faultNear(pl.x, pl.z), w = FAULT_W * gape + .45 - q.d; pl.x += q.a * w; pl.z += q.b * w; pl.goal = pl.act = null; hurt(12); if (slipT <= 0) { slipT = 8; toast('갈라진 틈은 구르기로 뛰어넘을 수 있습니다'); } } slipT -= dt;
}
{ const p0 = perilStep; perilStep = dt => { p0(dt); quakeStep(dt); };
  const l0 = load; load = d => { gape = 0; l0(d); if (S.tremor >= 0) { quake.t = -1; gape = quakeNow().open; } };
  const n0 = napCap; napCap = skip => { skip = n0(skip); if (!(S.tremor >= 0) || landAt(pl.x) !== 3) return skip; const e = PERILS.quake.every, i = Math.max(0, Math.ceil((S.t - S.tremor) / e)); for (const k of [i, i + 1]) { const at = S.tremor + k * e - S.t; if (!calmQuake(k) && at >= 0 && at < skip) return Math.max(1, at + 1); } return skip; }; }
const quaky = x => landAt(x) === 3 || S.fall >= 0; // 버팀목을 댈 수 있는 곳
const noNap = () => doomOn ? '별돌의 재해 속에서는 잠들 수 없습니다' : hunterNear() ? '밤울음이가 가까이 있어 잠들 수 없습니다' : pl.under ? caveNap() : S.fall > S.t && S.fall - S.t < 60 ? '하늘이 불타올라 잘 수 없습니다' : lowBed() && floodNow().ph !== 'calm' ? '물이 들고 나는 동안 낮은 곳에서는 잘 수 없습니다' : landAt(pl.x) === 4 && ['warn', 'on'].includes(blowNow().ph) ? '화산이 요란해 잘 수 없습니다' : landAt(pl.x) === 3 && ['warn', 'on'].includes(quakeNow().ph) ? '땅이 흔들려 잘 수 없습니다' : pl.room && broken(pl.room.b) ? '무너진 집에서는 잘 수 없습니다' : '';
const wokeBy = () => S.fall > S.t && S.fall - S.t < 60 ? '하늘이 붉게 타올라 잠이 깼습니다. 곧 별돌이 떨어집니다' : landAt(pl.x) === 4 ? '산이 으르렁대는 소리에 잠이 깼습니다. 곧 화산이 터집니다' : landAt(pl.x) === 3 ? '땅이 우는 소리에 잠이 깼습니다. 곧 지진이 옵니다' : '바다가 물러나는 소리에 잠이 깼습니다. 곧 홍수가 옵니다';

// ---- 고치기와 버팀목: 가까이 가면 왼쪽 아래에 단추가 나온다
const scaleOf = b => b.k === 'home' ? Math.max(1, b.cells.length * .5) : BUILDS[b.k].r > 2 ? 1.5 : 1;
const mendNeed = b => b.k === 'dam' ? { stone: Math.max(2, Math.ceil(b.dm / 9)) } : ({ plank: Math.max(1, Math.ceil(b.dm / 25 * scaleOf(b))), ...(broken(b) ? { rope: 1 } : {}) }), braceNeed = b => ({ wood: Math.ceil(3 * scaleOf(b)), rope: Math.ceil(scaleOf(b)) });
function mendable() { if (!quaky(pl.x) && !S.blds.some(b => b.dm > 0) || pl.lv > 0) return null; let best, m = 1e9; for (const b of S.blds) { if (!frail(b) || !(b.dm >= 1) && (b.br || !quaky(b.x))) continue; const d = b.k === 'home' ? HOME.gap(b, pl.x, pl.z) : dist(b, pl) - BUILDS[b.k].r, w = d - (b.dm >= 1 ? 2 : 0); if (d < 2.4 && w < m) { m = w; best = b; } } return best; }
function mend() {
  const b = mendable(); if (!b || !playing || paused) return; const fix = b.dm >= 1, need = fix ? mendNeed(b) : braceNeed(b); if (!can(need)) return pop(`${Object.entries(need).map(([k, n]) => `${ITEMS[k].n} ${n}`).join(', ')}이(가) 필요합니다`, 1);
  pay(need); if (fix) delete b.dm; else { b.br = 1; } sfx('build'); xp('build', 6); burst(b.x, height(b.x, b.z) + 1, b.z, 0xd9ab6b, 12); pop(fix ? '말끔히 고쳤습니다' : '버팀목을 댔습니다'); hurtDraw(b, true); dirty = true; save();
}
$('mendb').onclick = () => mend(); addEventListener('keydown', e => { if (e.code === 'KeyZ' && playing && !paused && !e.repeat && !e.ctrlKey && !e.metaKey && !e.target.matches('input,textarea')) mend(); });
function mendHud() { const b = !ghost && !HOME.fixing && !sail && !fish ? mendable() : null; $('mendb').hidden = !b; document.body.classList.toggle('mending', !!b); if (!b) return; const fix = b.dm >= 1, need = fix ? mendNeed(b) : braceNeed(b); $('mendb').className = can(need) ? '' : 'off'; text('mendt', `${touch ? '' : 'Z '}${broken(b) ? '다시 세우기' : fix ? '고치기' : '버팀목 대기'} · ${Object.entries(need).map(([k, n]) => `${ITEMS[k].n} ${n}`).join(', ')}`); }
// 상한 만큼 기울고, 버팀목은 네 귀퉁이에 세운다
const braceGeo = {}, rubGeo = {}, b_ = b; function hurtDraw(b, force) {
  const g = bMesh.get(b); if (!g) return; const dm = b.dm || 0, a = broken(b) ? (b.k === 'home' ? .06 : .3) : dm > 20 ? dm / 100 * (b.k === 'home' ? .02 : .08) : 0, q = b.id % 2 ? 1 : -1; g.rotation.set(a * .5, b.ry, a * q, 'YXZ'); if (b.k !== 'home') g.position.y = height(b.x, b.z) - (broken(b) ? .5 : 0);
  if (broken(b) !== !!g.rub) { if (g.rub) { g.remove(g.rub); g.rub = null; } else { const R = b.k === 'home' ? 2.4 : BUILDS[b.k].r + .35, m = g.rub = new THREE.Mesh(rubGeo[R] = rubGeo[R] || merge([...Array(11)].flatMap((_, i) => { const a = i * 2.4, d = R * (.85 + (i * 7 % 5) * .07), x = Math.cos(a) * d, z = Math.sin(a) * d; return i % 3 ? [{ ...b_(1.1 + (i % 4) * .25, .12, .26, i % 2 ? 0xa87a4a : 0x7a5236, x, .7 + (i % 3) * .08, z), r: [.1 * (i % 3), a * 1.7, .16 * (i % 2 ? 1 : -1)] }] : [rk(.3, 0x8d8a92, 0xb6b0c0, x, .6, z, 1.2, .7, 1)]; })), MAT); m.castShadow = true; if (b.k === 'home') m.position.y = height(b.x, b.z) - .6; g.add(m); } }
  if (b.br && (!g.br || g.br.parent !== g || g.brN !== b.cells?.length || force)) { if (g.br) g.remove(g.br); let hw, hd, cx = 0, cz = 0, top = 1.7; if (b.k === 'home') { const l = b.cells.filter(c => !c.f), xs = l.map(c => c.x * 3), zs = l.map(c => c.z * 3); hw = (Math.max(...xs) - Math.min(...xs)) / 2 + 1.5; hd = (Math.max(...zs) - Math.min(...zs)) / 2 + 1.5; cx = (Math.max(...xs) + Math.min(...xs)) / 2; cz = (Math.max(...zs) + Math.min(...zs)) / 2; top = 2; } else hw = hd = BUILDS[b.k].r * .72; const y0 = b.k === 'home' ? height(b.x, b.z) - 0 : 0, id = [b.k, hw, hd].join();
    const m = new THREE.Mesh(braceGeo[id] = braceGeo[id] || merge([[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([i, j]) => [L([0x5f3b26, 0x8a6342, 0xa87a4a], [[i * (hw + .95), -.25, j * (hd + .95), .11, .11], [i * hw * .98, top, j * hd * .98, .09, .09]], { seg: 7, sub: 1 }), rk(.22, 0x747c7b, 0x9aa0a6, i * (hw + 1), .02, j * (hd + 1), 1.2, .7, 1.2), c(.13, .13, .16, 8, COL.rope, i * hw, top - .12, j * hd)])), MAT); m.castShadow = true; m.position.set(cx, y0, cz); g.add(m); g.br = m; g.brN = b.cells?.length; }
  if (!b.br && g.br) { g.remove(g.br); g.br = null; }
}

// ---- 생물
{ const p0 = place; place = e => {
  if (e.k !== 'mount') return p0(e); let best, m = -1e9; for (let i = 0; i < 260; i++) { const x = RIFT.x + (Math.random() - .5) * 160, z = (Math.random() - .5) * 160; if (biome(x, z) !== 'heath' || faultDist(x, z) < 5) continue; let near = 55; for (const b of S?.blds || []) near = Math.min(near, Math.hypot(b.x - x, b.z - z)); near = Math.min(near, Math.hypot(x - pl.x, z - pl.z)); if (near > m) { m = near; best = [x, z]; } if (m >= 55) break; }
  best = best || [RIFT.x, 30]; Object.assign(e, { x: best[0], z: best[1], hx: best[0], hz: best[1], hp: BEASTS.mount.hp, dead: 0, st: 'idle', t: 1, dir: 0, mv: 0, mad: 0, gone: 0, hurt: 0, on: 0 }); e.mesh.rotation.z = 0; const wait = !S?.seen.quake ? 1e12 : S.mountBack > S.t ? S.mountBack : 0; e.asleep = !S?.seen.quake; e.gone = wait; e.mesh.visible = !wait; };
  const v0 = vanish; vanish = e => { v0(e); if (e.k === 'mount') e.gone = S.mountBack; };
  const s0 = beastStep; beastStep = (e, dt) => { if (landAt(e.x) === 3) { if (e.asleep && S.seen.quake) { e.asleep = 0; if (!(S.mountBack > S.t)) place(e); } else if (quakeNow().ph === 'warn' && !e.dead && !e.gone && !(e.mad > 0) && e.k !== 'mount' && dist(e, pl) < 60) { const x = e.x + Math.sin(runDir) * 3 * dt, z = e.z + Math.cos(runDir) * 3 * dt; if (height(x, z) > .8) { e.x = e.hx = x; e.z = e.hz = z; e.dir = runDir; if (e.st === 'idle') { e.st = 'walk'; e.t = 1; } } } } s0(e, dt); }; }

// ---- 목표와 등대
const shard4 = () => S.inv.shard || S.stock.shard || S.blds.some(b => b.k === 'light4');
Object.assign(EAST_QUEST, { rift: () => !!S.seen.rift, brace: () => S.blds.some(b => b.br), shard4: () => !!shard4(), lit4: () => !!S.lit4 });
QUESTS.push(
  { x: '네 번째 땅 금간뫼에 닿기', t: 'rift', c: 1, h: '썰물벌에서 배를 타고 서쪽(지도의 왼쪽)으로 나아가세요.' },
  { x: '건물에 버팀목 대기', t: 'brace', c: 1, h: '금간뫼에 건물을 짓고 가까이 서면 단추가 나옵니다. 통나무와 밧줄이 듭니다.' },
  { x: '쇳돌 캐기', t: 'get', k: 'iron', c: 6, h: '지진으로 땅이 갈라진 동안에만 틈 가장자리에 드러납니다. 곡괭이가 필요합니다.' },
  { x: '쇠메 만들기', t: 'make', k: 'maul', c: 1, h: '가마에서 쇳돌로 쇠붙이를 굽고, 작업대에서 쇠메를 만드세요.' },
  { x: '흔들뫼에게서 별조각 얻기', t: 'shard4', c: 1, h: '지진이 한 번 지나간 뒤 보라덤불벌에 나타납니다. 큰 지도에 자리가 나옵니다.' },
  { x: '금빛등대 세우기', t: 'build', k: 'light4', c: 1, h: '쇠붙이와 별조각, 벽돌, 널빤지로 금간뫼에 세우세요.' },
  { x: '금빛등대에 불 밝히기', t: 'lit4', c: 1, h: '등대 곁에서 불 밝히기를 누르세요.' });
RECIPES.push({ id: 'ingot', st: 'kiln', need: { iron: 2, branch: 2 }, d: '쇳돌을 녹여 만듭니다. 쇠메와 금빛등대에 쓰입니다.' }, { id: 'maul', st: 'bench', need: { ingot: 2, bluewood: 2, leather: 2, rope: 1 }, lv: ['hunt', 6], d: '묵직한 쇠 망치입니다. 가장 세고, 생물을 자주 휘청이게 합니다.' });
ARMS.push('maul'); Object.assign(GRIP, { maul: [.74, .4] });
function lightUp4() { S.lit4 = Math.max(1, S.t); sfx('quest'); fade(() => { S.t += ((21 - hour() + 24) % 24) / 24 * DAY; S.lit4 = S.t; S.warm = 100; quake.t = -1; save(); tale('금빛등대가 빛납니다', '갈라진 섬이 금빛 줄로 이어졌습니다. 지진은 이제 드물고 약하게 찾아옵니다. 하늘의 별은 낮에도 보일 만큼 커졌습니다. 남쪽 바다 너머, 붉게 타는 산 위에 마지막 등대가 꺼진 채 서 있습니다.'); }); }

// ---- 저장
function tidyQuake(o) { for (const k of ['tremor', 'lit4', 'mountBack']) if (!(Number.isFinite(o[k]) && o[k] >= 0)) delete o[k]; if (!Number.isInteger(o.shock)) delete o.shock; if (!(Number.isFinite(o.land4?.x) && Number.isFinite(o.land4?.z))) delete o.land4; let n = 0; o.blds = o.blds.filter(b => b.k !== 'light4' || b.x > GAPR && !n++); for (const b of o.blds) { if (!(b.dm > 0)) delete b.dm; else b.dm = Math.min(100, +b.dm); if (b.br) b.br = 1; else delete b.br; } if (!n) delete o.lit4; return o; }
{ const p0 = parseSave; parseSave = t => { const o = p0(t); return o && tidyQuake(o); }; }

// ---- 그리기
let shakeX = 0, shakeY = 0;
function quakeDraw(title) {
  const L = landAt(camAt.x), u = water.material.uniforms; if (L === 3 && riftOpen) { u.tE.value = riftDepth; u.ex.value = RIFT.x / SIZE; u.east.value = 1; }
  const k = title || !hits(camAt.x, 3) || !playing || paused ? 0 : quakeNow().sh * quakeWeak() * (still ? .12 : 1); shakeX = k ? (Math.sin(clock * 41) + Math.sin(clock * 67 + 1)) * .24 * k : 0; shakeY = k ? (Math.sin(clock * 53 + 2) + Math.sin(clock * 79)) * .2 * k : 0;
  if (riftMesh) { riftMesh.visible = L === 3 && !title; const m = riftMesh.material.uniforms; m.gape.value = gape; m.lit.value.copy(u.lit.value); m.fogC.value.copy(scene.background); }
  if ((L === 3 || S.fall >= 0) && !title) { for (const b of S.blds) if ((b.dm || b.br || bMesh.get(b)?.wasHurt) && dist(b, camAt) < 60) { hurtDraw(b); const g = bMesh.get(b); if (g) g.wasHurt = b.dm > 0; }
    if (k > .2 && Math.random() < k * .5) { const a = Math.random() * 6.28, d = 3 + Math.random() * 14, x = pl.x + Math.cos(a) * d, z = pl.z + Math.sin(a) * d; if (height(x, z) > .3) burst(x, height(x, z) + .1, z, 0xcbb79a, 2); } }
  for (const q of rocks) { const on = q.t > 0, y = height(q.x, q.z); q.w.visible = on && !title; q.m.visible = !title && (on || q.rest > 0); q.g.visible = q.m.visible && !!q.hot; if (on) { q.w.position.set(q.x, y + .12, q.z); q.w.scale.set(q.r, 1, q.r); q.f_ = clamp(1 - q.t / 1.5, .01, 1); q.w.f.scale.setScalar(q.f_); q.m.position.set(q.x, y + .5 + Math.max(0, q.t) ** 2 * 16, q.z); q.m.rotation.set(clock * 3, clock * 2, 0); q.m.scale.setScalar(1); } else if (q.rest > 0) { q.m.position.y = y + .45; q.m.scale.setScalar(Math.min(1, q.rest * 2)); } }
  for (const q of rocks) if (q.g.visible) { q.g.position.copy(q.m.position); q.g.material.opacity = q.t > 0 ? .9 : clamp(q.rest / 2.2, 0, 1) * .6; }
  const m = !title && S.lit4 && S.blds.find(b => b.k === 'light4'); beam4.visible = !!m; if (m) { beam4.position.set(m.x, height(m.x, m.z) + 7, m.z); beam4.rotation.set(0, clock * .42 + 1, 0); }
}
const beam4 = beam.clone(); beam4.visible = false; scene.add(beam4);
function drawFaults(g, at, w) { g.strokeStyle = quakeNow().ph === 'calm' ? '#4a3440cc' : '#ff5a3c'; g.lineWidth = w; g.lineJoin = 'round'; for (const l of FAULTS) { g.beginPath(); l.forEach(([u, z], i) => { if (height(RIFT.x + u, z) < 0) return; const [a, b] = at(RIFT.x + u, z); g[i ? 'lineTo' : 'moveTo'](a, b); }); g.stroke(); } }
function quakeHud() {
  mendHud(); if (landAt(pl.x) !== 3) return; const f = quakeNow(), show = f.ph !== 'calm'; document.body.classList.toggle('peril', show); $('peril').hidden = !show; $('peril').className = 'quake'; if (!show) return; const s = Math.ceil(f.left), left = s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`;
  const bad = pl.room || underCrag(pl.x, pl.z), crackle = faultDist(pl.x, pl.z) < 4;
  text('periln', f.ph === 'warn' ? `${left} 뒤 지진` : f.ph === 'on' ? f.sh > .1 ? `${f.k + 1}번째 흔들림` : f.k < 2 ? '잠시 멎었습니다' : '흔들림이 잦아듭니다' : `땅이 닫히기까지 ${left}`);
  text('perilh', f.ph === 'after' ? '갈라진 틈 가장자리에서 쇳돌을 캐세요.' : pl.room ? '집 밖으로 나오세요.' : bad ? '바위가 떨어집니다. 바위산에서 멀어지세요.' : crackle ? '금이 간 줄 위입니다. 옆으로 비키세요.' : '지금 자리는 안전합니다.'); $('perilb').style.width = f.left / PERILS.quake[f.ph] * 100 + '%';
}
{ const h0 = perilHud; perilHud = () => { h0(); quakeHud(); }; const d0 = perilDraw; perilDraw = (dt, title) => { d0(dt, title); quakeDraw(title); }; }
