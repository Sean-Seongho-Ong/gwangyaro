// 썰물벌의 홍수: 바다 높이의 일정, 헤엄, 쓸려 가고 떠내려오는 것, 우두머리, 목표. peril.js 다음, map.js 앞에 읽는다
// 예고 때는 물이 멀리 빠지고, 본번에는 들판이 잠긴다. 썰물등대를 밝히면 두 번에 한 번만, 얕게 온다
PERILS.flood = { n: '홍수', every: DAY * 2, warn: 100, on: 170, after: 55 };
const EBB = -2.3, SURGE = 3.4, SURGE2 = 2.3, WASH = 35; // WASH: 본번이 시작되고 물이 다 차기까지
const flood = { t: -1, s: null, ph: 'calm', v: 0, left: 0, i: -1 };
let calmTide = i => !!S.lit3 && (i % 2 === 1 || S.deluge + i * PERILS.flood.every < S.lit3) || quietAt(S.deluge + i * PERILS.flood.every, PERILS.flood);
function floodNow() {
  if (flood.t === S.t && flood.s === S) return flood; const p = PERILS.flood, q = doomOn ? doomAt('flood') : perilAt('flood', S.t, S.deluge, calmTide); Object.assign(flood, q, { t: S.t, s: S });
  const s = p[q.ph] - q.left, top = doomOn ? doomTide(q) : S.lit3 ? SURGE2 : SURGE; flood.y = q.ph === 'warn' ? EBB * smooth(0, 22, s) * smooth(p.warn, p.warn - 16, s) : q.ph === 'on' ? top * smooth(0, WASH, s) : q.ph === 'after' ? top * smooth(p.after, 0, s) : 0; return flood;
}
const seaCaps = nodes.filter(n => n.k === 'salt' && !n.dry && !n.bed), pans = nodes.filter(n => n.dry), // pans: 물이 빠진 뒤 갯벌에 남는 소금수정
  logs = nodes.filter(n => n.k === 'drift' && !n.bed), maw = () => beasts.find(e => e.k === 'maw');
const swimming = () => !sail && !(pl.lv > 0) && !pl.perch && !pl.climb && awash(pl);
let fphWas = null, fFor = null, tickT = 0, staWas = 100, pushT = 0, crest = 0;
// 물이 다 찼던 홍수를 차례로 센다. 자는 사이에 지나간 홍수도 빠뜨리지 않는다
function washStep() {
  if (!(S.deluge >= 0)) return; const p = PERILS.flood, n = Math.floor((S.t - S.deluge - p.warn - WASH) / p.every); if (!(n > (S.washed ?? -1))) return; let hit = 0; for (let i = (S.washed ?? -1) + 1; i <= n; i++) if (!calmTide(i)) hit = 1; S.washed = n; if (!hit) return;
  S.seen.flood = 1; const top = S.lit3 ? SURGE2 : SURGE; for (const b of S.blds) if (b.k === 'farm' && landAt(b.x) === 2 && height(b.x, b.z) < top - .5 && !levees().some(o => dist(o, b) < BERM_R)) { b.grow = 0; cropDraw(b); }
  for (const d of logs) { delete S.nodes[d.id]; d.back = 0; if (d.hp > 0) d.hp = NODES.drift.hp; } for (const n of pans) { delete S.nodes[n.id]; n.back = 0; } dirty = true;
}
function show_(n, want) { if (want === n.hp > 0) return; n.hp = want ? NODES[n.k].hp : 0; if (want) { n.back = 0; n.grow = .05; } drawNode(n); }
// 배를 띄울 수 있는 가장 가까운 물
function deepNear(b) { for (let r = 1; r < 90; r += r < 8 ? 1 : 2.5) for (let i = 0; i < 20; i++) { const a = i * .3142, x = b.x + Math.sin(a) * r, z = b.z + Math.cos(a) * r; if (navigable(x, z) && navigable(x + Math.sin(a) * 1.6, z + Math.cos(a) * 1.6)) return { x: x + Math.sin(a), z: z + Math.cos(a) }; } }
function floodStep(dt) {
  if (fFor !== S) { fFor = S; fphWas = null; staWas = S.sta; crest = 0; pl.perch = null; }
  const here = landAt(pl.x) === 2; if (S.seen.flat && !(S.deluge >= 0) && !sail) { S.deluge = S.t + DAY * .75; S.washed = -1; dirty = true;
    tale('바다가 숨을 고릅니다', '썰물벌은 하루아침에 바다가 되었다가 다시 땅이 되는 섬입니다. 한나절 뒤부터 이따금 물이 아주 멀리 빠집니다. 그때 바다 밑에서 소금수정(salt crystal)이 드러나지만, 곧 홍수(flood)가 들이닥칩니다. 홍수가 지나간 갯벌에도 소금수정이 조금 남습니다. 솟을언덕으로 피하거나, 기둥집(stilt house)이나 둑(levee)을 미리 세워 두세요.'); }
  const f = floodNow(); tide = f.y; washStep();
  if (f.ph !== fphWas) { if (fphWas !== null && here && !doomOn) {
      if (f.ph === 'warn') { toast('바다가 멀리 물러납니다. 갯벌에 소금수정이 드러났습니다'); sfx('roar'); } else if (f.ph === 'on') { toast(sail ? '물이 밀려듭니다. 배로 들판 위를 지날 수 있습니다' : '홍수가 밀려듭니다! 높은 곳으로 가세요'); sfx('roar'); } else if (f.ph === 'after') toast('물이 빠지기 시작합니다', 1); else if (fphWas === 'after') toast('물이 지나간 갯벌에 소금수정이, 들판에 통나무가 남았습니다', 1); } fphWas = f.ph; tickT = 0; dirty = true; }
  if ((tickT -= dt) < 0) { tickT = 1; for (const n of seaCaps) show_(n, tide < -1.1 && !(n.back > S.t)); const left = (S.washed ?? -1) >= 0 && !!S.seen.flood && tide < 1; for (const n of logs) show_(n, left && !(n.back > S.t)); for (const n of pans) show_(n, left && tide > -1.1 && !(n.back > S.t) && !S.blds.some(b => b.k === 'home' ? HOME.gap(b, n.x, n.z) < .8 : b.k !== 'levee' && dist(b, n) < roomOf(b) + .6)); }
  if (pl.perch && (!S.blds.includes(pl.perch) || ride)) pl.perch = null;
  // 헤엄: 기력이 줄고, 기력이 없으면 체력이 줄어든다
  const swim = swimming(), vest = S.gear.vest; if (swim) { if (pl.act) { pl.act = null; hold(); } S.sta = Math.max(0, Math.min(S.sta, staWas) - dt * (vest ? 3 : 8.1) * (ride ? PETS[ride.k].swim ? 0 : .5 : 1)); S.warm = Math.max(0, S.warm - dt * (vest ? 2.6 : 4)); if (S.sta <= 0) S.hp -= dt * (vest ? 1.5 : 4.5); if (!S.seen.swim) { S.seen.swim = 1; toast('헤엄치는 동안 기력이 줄어듭니다. 언덕이나 배로 가세요'); } if (tide > .5 && f.ph === 'on' && Math.random() < dt * 3) burst(pl.x, seaAt(pl.x, pl.z), pl.z, 0xe6fbf6, 1); }
  staWas = S.sta;
  // 물이 빠지면 배는 가까운 물로 밀려난다
  const b = mine(); if (b && landAt(b.x) === 2 && (pushT -= dt) < 0) { pushT = sail ? .12 : 1; if (!navigable(b.x, b.z)) { const w = deepNear(b); if (w) { if (sail === b) { const d = dist(w, b), k = Math.min(1, 1.6 / d); b.x += (w.x - b.x) * k; b.z += (w.z - b.z) * k; pl.x = b.x; pl.z = b.z; } else { if (dist(b, pl) < 40) toast('물이 빠지며 배가 가까운 물가로 밀려났습니다'); b.x = w.x; b.z = w.z; } } } }
}
// 재해 일정은 독안개와 같은 자리에서 함께 돈다
{ const p0 = perilStep; perilStep = dt => { p0(dt); floodStep(dt); moorStep(dt); };
  const r0 = revive; revive = () => { pl.perch = null; r0(); staWas = S.sta; };
  const l0 = load; load = d => { tide = 0; pl.perch = null; l0(d); if (S.deluge >= 0) { flood.t = -1; tide = floodNow().y; } }; }

// 기둥집: 오르면 그 자리에 머물고, 걸으려 하면 사다리로 내려온다
function climbUp(b) { if (ride) dismount(); pl.perch = b; pl.goal = pl.act = null; const c0 = Math.cos(b.ry), s0 = Math.sin(b.ry); pl.x = b.x + s0 * 1.05 - c0 * .5; pl.z = b.z + c0 * 1.05 + s0 * .5; pl.dir = b.ry; sfx('build'); if (!S.seen.perch) { S.seen.perch = 1; toast('물도 생물도 닿지 않는 자리입니다. 걸으면 내려갑니다', 1); } dirty = true; }
function climbDown() { const b = pl.perch; if (!b) return; pl.perch = null; const c0 = Math.cos(b.ry), s0 = Math.sin(b.ry); pl.x = b.x + s0 * 3.3 + c0 * 1.05; pl.z = b.z + c0 * 3.3 - s0 * 1.05; sfx('pick'); dirty = true; }
// 낮은 곳에서는 바다가 물러나는 소리에 잠을 깬다. 홍수가 와 있으면 잘 수 없다
let lowBed = () => landAt(pl.x) === 2 && !pl.perch && !(pl.lv > 0) && height(pl.x, pl.z) < (S.lit3 ? SURGE2 : SURGE) + .2 && !levees().some(b => dist(b, pl) < BERM_R);
function napCap(skip) { if (!(S.deluge >= 0) || !lowBed()) return skip; const e = PERILS.flood.every, i = Math.max(0, Math.ceil((S.t - S.deluge) / e)); for (const k of [i, i + 1]) { const at = S.deluge + k * e - S.t; if (!calmTide(k) && at >= 0 && at < skip) return Math.max(1, at + 1); } return skip; }

// ---- 생물: 낮은 땅의 생물은 언덕으로 달아나고, 밀물아귀는 물이 차면 깊이 숨는다
{ const p0 = place; place = e => {
  if (e.k !== 'maw') return p0(e); let best, m = -1e9; for (let i = 0; i < 260; i++) { const x = FLAT.x + (Math.random() - .5) * 190, z = (Math.random() - .5) * 190; if (biome(x, z) !== 'mudflat' || height(x, z) < .5) continue; let near = 50; for (const b of S?.blds || []) near = Math.min(near, Math.hypot(b.x - x, b.z - z)); near = Math.min(near, Math.hypot(x - pl.x, z - pl.z)); if (near > m) { m = near; best = [x, z]; } if (m >= 50) break; }
  best = best || [FLAT.x, 60]; Object.assign(e, { x: best[0], z: best[1], hx: best[0], hz: best[1], hp: BEASTS.maw.hp, dead: 0, st: 'idle', t: 1, dir: 0, mv: 0, mad: 0, gone: 0, hurt: 0, on: 0 }); e.mesh.rotation.z = 0; const wait = !S?.seen.flood ? 1e12 : S.mawBack > S.t ? S.mawBack : 0; e.asleep = !S?.seen.flood; e.gone = wait; e.mesh.visible = !wait; };
  const v0 = vanish; vanish = e => { v0(e); if (e.k === 'maw') e.gone = S.mawBack; };
  const s0 = beastStep; beastStep = (e, dt) => {
    if (landAt(e.x) !== 2) return s0(e, dt);
    if (e.k === 'maw') { if (e.asleep && S.seen.flood) { e.asleep = 0; if (!(S.mawBack > S.t)) place(e); } if (!e.dead && !e.gone && tide > 1) { if (pl.goal?.e === e) pl.goal = null; if (dist(e, pl) < 40) toast('밀물아귀가 물속으로 숨었습니다'); e.gone = S.t + 1; e.mesh.visible = false; return; } if (e.gone && !e.asleep && tide > .3 && !(S.mawBack > S.t)) return; }
    else if (!e.dead && !e.gone && dist(e, pl) < 60 && (tide > .2 && rel(e.x, e.z) < .3 || tide < -.8 && height(e.x, e.z) < 2.2 && !(e.mad > 0) && e.k !== 'snap')) { // 물에 쫓기면 가까운 언덕 쪽으로 간다
      let k = null, m = 1e9; for (const q of KNOLLS) { const d = Math.hypot(FLAT.x + q[0] - e.x, q[1] - e.z); if (d < m) { m = d; k = q; } } const a = Math.atan2(FLAT.x + k[0] - e.x, k[1] - e.z), v = (tide > 0 ? 2.4 : 1.8) * dt; if (m > 5) { e.x += Math.sin(a) * v; e.z += Math.cos(a) * v; e.hx = e.x; e.hz = e.z; e.dir = a; if (rel(e.x, e.z) < -.4) { e.st = 'idle'; e.t = 1; e.on = 0; e.mad = 0; e.mv = .6; e.mesh.visible = dist(e, pl) < 42; drawBeast(e, dt); return; } } }
    s0(e, dt); }; }

// ---- 목표와 등대
const shard3 = () => S.inv.shard || S.stock.shard || S.blds.some(b => b.k === 'light3');
Object.assign(EAST_QUEST, { flat: () => !!S.seen.flat, refuge: () => S.blds.some(b => b.k === 'stilt' || b.k === 'levee'), shard3: () => !!shard3(), lit3: () => !!S.lit3 });
QUESTS.push(
  { x: '세 번째 땅 썰물벌에 닿기', t: 'flat', c: 1, h: '해돋이땅에서 배를 타고 북쪽(지도의 위쪽)으로 나아가세요. 막고 있던 안개가 걷혔습니다.' },
  { x: '기둥집이나 둑 세우기', t: 'refuge', c: 1, h: '홍수를 피할 자리입니다. 부들밭의 부들과 나무, 찰흙으로 세웁니다.' },
  { x: '뜸조끼 만들기', t: 'make', k: 'vest', c: 1, h: '부들과 가죽, 밧줄로 만듭니다. 헤엄칠 때 기력이 훨씬 덜 줄어듭니다.' },
  { x: '소금수정 캐기', t: 'get', k: 'salt', c: 4, h: '홍수가 지나간 갯벌에 남습니다. 지도에 하늘색 점으로 나옵니다. 홍수 직전 바다가 물러났을 때는 바닷가 바닥에 더 많습니다.' },
  { x: '밀물아귀에게서 별조각 얻기', t: 'shard3', c: 1, h: '홍수가 한 번 지나간 뒤 물결갯벌에 나타납니다. 큰 지도에 자리가 나옵니다.' },
  { x: '썰물등대 세우기', t: 'build', k: 'light3', c: 1, h: '소금수정과 별조각, 벽돌, 널빤지로 썰물벌에 세우세요.' },
  { x: '썰물등대에 불 밝히기', t: 'lit3', c: 1, h: '등대 곁에서 불 밝히기를 누르세요.' });
RECIPES.push({ id: 'vest', need: { cattail: 8, leather: 1, rope: 2 }, d: '헤엄칠 때 기력이 3분의 1만 줄고 더 빨리 나아갑니다.' });
function lightUp3() { S.lit3 = Math.max(1, S.t); sfx('quest'); fade(() => { S.t += ((21 - hour() + 24) % 24) / 24 * DAY; S.lit3 = S.t; S.warm = 100; flood.t = -1; save(); tale('썰물등대가 빛납니다', '빛이 닿은 곳마다 바다가 제 숨을 되찾았습니다. 홍수는 이제 드물고 얕게 찾아옵니다. 서쪽 하늘의 별이 꼬리를 끌기 시작했습니다. 그 아래 먼 땅에서 낮은 울림이 들려옵니다.'); }); }

// ---- 저장
function tidyFlood(o) { for (const k of ['deluge', 'lit3', 'mawBack']) if (!(Number.isFinite(o[k]) && o[k] >= 0)) delete o[k]; if (!Number.isInteger(o.washed)) delete o.washed; if (!(Number.isFinite(o.land3?.x) && Number.isFinite(o.land3?.z))) delete o.land3; let n = 0; o.blds = o.blds.filter(b => (b.k !== 'light3' || b.x > GAPX && !n++) && (b.k !== 'levee' || b.x > GAPX || o.lit5)); if (!n) delete o.lit3; return o; }
{ const p0 = parseSave; parseSave = t => { const o = p0(t); return o && tidyFlood(o); }; }

// ---- 그리기
function floodDraw(title) {
  const u = water.material.uniforms, L = landAt(camAt.x), y = title ? 0 : tideFor(camAt.x, camAt.z); water.position.y = y - .02; u.lvl.value = y / 6;
  if (L === 1 && eastOpen) { u.tE.value = eastDepth; u.ex.value = EAST.x / SIZE; u.east.value = 1; } else if (L === 2 && flatOpen) { u.tE.value = flatDepth; u.ex.value = FLAT.x / SIZE; u.east.value = 1; }
  let i = 0; if (y > 0) for (const b of levees()) if (i < 6 && dist(b, camAt) < 60) u.dry.value[i++].set(b.x, b.z, BERM_R); while (i < 6) u.dry.value[i++].set(0, 0, 0);
  const m = !title && S.lit3 && S.blds.find(b => b.k === 'light3'); beam3.visible = !!m; if (m) { beam3.position.set(m.x, height(m.x, m.z) + 7, m.z); beam3.rotation.set(0, clock * .4 + 4, 0); }
  jacket.visible = !!S.gear.vest && !title && hits(pl.x, 2);
}
const beam3 = beam.clone(); beam3.visible = false; scene.add(beam3);
const jacket = (() => { const m = mesh([...[...Array(10)].map((_, i) => { const a = i * .6283; return c(.075, .075, .42, 8, i % 2 ? 0xb98a4e : 0xa67c42, Math.sin(a) * .34, 1.12, Math.cos(a) * .27); }), L([0xf0663f, 0xf0663f, 0xf0663f], [[0, 1.0, 0, .39, .32], [0, 1.03, 0, .41, .345], [0, 1.06, 0, .39, .32]], { seg: 14, sub: 2 }), L([0xf0663f, 0xf0663f, 0xf0663f], [[0, 1.2, 0, .39, .32], [0, 1.23, 0, .41, .345], [0, 1.26, 0, .39, .32]], { seg: 14, sub: 2 })]); m.visible = false; m.position.y = -1; m.scale.set(.74, 1, .82); pl.mesh.chest.add(m); return m; })();
// 지도에 겹칠, 홍수 때 잠기는 땅
let wetImg = null, wetTop = -1; function wetMap() { const top = S.lit3 ? SURGE2 : SURGE; if (wetTop === top) return wetImg; wetTop = top; const N = 128, c = document.createElement('canvas'), g = c.getContext('2d'), d = g.createImageData(N, N); c.width = c.height = N; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = height(FLAT.x + ((i + .5) / N - .5) * SIZE, ((j + .5) / N - .5) * SIZE), k = (j * N + i) * 4; if (h > -.1 && h < top) { d.data[k] = 24; d.data[k + 1] = 120; d.data[k + 2] = 165; d.data[k + 3] = 150; } } g.putImageData(d, 0, 0); return wetImg = c; }
function floodHud() {
  if (landAt(pl.x) !== 2) return; const f = floodNow(), show = f.ph !== 'calm'; document.body.classList.toggle('peril', show); $('peril').hidden = !show; $('peril').className = 'sea'; if (!show) return; const s = Math.ceil(f.left), left = s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`, dry = !awash({ x: pl.x, z: pl.z }), top = S.lit3 ? SURGE2 : SURGE, safe = sail || pl.perch || pl.lv > 0 || height(pl.x, pl.z) > top - .3 || levees().some(b => dist(b, pl) < BERM_R);
  text('periln', f.ph === 'warn' ? `${left} 뒤 홍수` : f.ph === 'on' ? `홍수 ${left} 남음` : '물이 빠지고 있습니다');
  text('perilh', f.ph === 'warn' ? '갯벌에 소금수정이 드러났습니다. 늦기 전에 돌아오세요.' : safe ? '지금 자리는 안전합니다.' : !dry ? '기력이 다하기 전에 언덕이나 배로 가세요.' : f.ph === 'on' ? '솟을언덕이나 기둥집, 둑 안으로 피하세요.' : '물이 빠지면 갯벌에 소금수정이 남습니다.'); $('perilb').style.width = f.left / PERILS.flood[f.ph] * 100 + '%';
}
{ const h0 = perilHud; perilHud = () => { $('peril').className = ''; h0(); floodHud(); }; const d0 = perilDraw; perilDraw = (dt, title) => { d0(dt, title); floodDraw(title); }; }
