// 굴: 곡괭이로 한 칸씩 파 들어가 사는 땅속 집. star.js 다음, map.js 앞에 읽는다
// 굴 안은 입구와 같은 x, z를 쓰고 높이만 땅 밑(CAVE_Y)에 둔다. 그래서 재해가 어느 섬의 일인지, 무엇이 가까운지는 지상과 같은 식으로 센다
// 저장 모양: { k:'cave', x, z, cells:[{x,z,t,at,fall}], gate }. 한 칸은 3x3이고 (0,0)이 입구, 문은 늘 화면 앞쪽(+z)이다
// t: 꾸민 방(없으면 빈 칸), at: 버섯을 심은 시각, fall: 천장이 무너진 칸, gate: 막이문
const CAVE_Y = -60, CU = 3, CAVE_MAX = 45, CAVE_LV = 9, MUSH = 260;
const DENS = {
  hearth: { n: '화덕', act: '요리', d: '굴 전체가 따뜻해지고 요리도 합니다. 빙하시대에도 꺼지지 않습니다.', need: { stone: 8, wood: 3 } },
  bed: { n: '잠자리', act: '잠자기', d: '밤에 잠을 잡니다. 주민 2명이 삽니다.', need: { plank: 5, fiber: 6 } },
  work: { n: '작업대', act: '제작', d: '지상의 작업대처럼 제작하고 무기를 벼립니다.', need: { wood: 6, stone: 4, rope: 2 } },
  store: { n: '저장고', act: '열기', d: '창고와 이어져 있습니다. 굴 안 어디서나 창고의 재료를 씁니다.', need: { wood: 6, plank: 4, rope: 2 } },
  farm: { n: '버섯밭', act: '거두기', d: '햇빛 없이 자라고 추위에도 얼지 않습니다. 반나절마다 굴버섯 4개를 거둡니다.', need: { clay: 4, fiber: 4, herb: 1 } },
  incense: { n: '향로', act: '살펴보기', d: '굴 안으로 스며든 독안개를 말끔히 걷어 냅니다.', need: { clay: 4, herb: 3, rope: 1 } },
  prop: { n: '버팀목', act: '살펴보기', d: '둘레의 여덟 칸까지 천장을 받칩니다.', need: { wood: 4 } },
};
const GATE = { n: '막이문', d: '낮은 자리의 굴에 물이 들지 않게 막고, 독안개도 거의 막습니다.', need: { plank: 6, clay: 4, rope: 2 } };
Object.assign(ITEMS, { cavecap: { n: '굴버섯', w: .3, food: 10, m: [c(.09, .13, .42, 9, 0xeadfc8, 0, .21, 0), s(.3, 0xc98a5a, 0, .42, 0, 1, .62, 1), s(.06, 0xf6e6cf, .14, .56, .1), s(.05, 0xf6e6cf, -.12, .58, .04), c(.05, .07, .26, 8, 0xeadfc8, .3, .13, .08), s(.17, 0xb87a4c, .3, .27, .08, 1, .62, 1)] },
  cavesoup: { n: '버섯탕', w: .4, food: 42, warm: 30, heal: 8, m: [c(.36, .26, .24, 16, 0x7a5236, 0, .12, 0), c(.31, .31, .03, 16, 0xe8c58a, 0, .24, 0), s(.1, 0xc98a5a, .1, .27, .06, 1, .5, 1), s(.08, 0xb87a4c, -.12, .27, -.04, 1, .5, 1), s(.04, 0x6fae4f, .02, .28, -.13)] } });
RECIPES.push({ id: 'cavesoup', st: 'fire', need: { cavecap: 3, herb: 1 }, d: '굴에서 거둔 버섯으로 끓입니다. 몸이 따뜻해집니다.' }); FOODS.push('cavecap');
BUILDS.cave = { n: '동굴집', r: 2.2, need: { stone: 10, wood: 6, rope: 1 }, lv: ['build', 2], d: '땅을 파고 들어가는 집입니다. 추위와 화산을 막아 주고 생물이 들어오지 못합니다. 높은 땅에 내면 물과 독안개도 닿지 않습니다.',
  m: [...[[-1.45, .55, -.3, 1.05], [1.45, .55, -.3, 1.05], [0, 1.75, -.75, 1.25], [-.95, 1.45, -.5, .95], [.95, 1.45, -.5, .95], [-.8, .6, -1.35, 1.15], [.85, .6, -1.35, 1.15]].map(([x, y, z, q], i) => rk(q, [0x5f5a58, 0x6c6663, 0x57524f][i % 3], 0x8a9a6a, x, y, z, 1, .95, .95)), b(1.45, 1.75, .3, 0x140d0c, 0, .85, .32), ...[-.8, .8].map(x => b(.24, 1.9, .3, 0x7a5236, x, .92, .55)), b(2, .26, .36, 0x9c7049, 0, 1.92, .55), c(.11, .07, .2, 8, 0xffb04a, 1.12, 1.35, .62), rk(.24, 0x6c6663, 0x8a9a6a, -1.25, .1, .95), rk(.18, 0x57524f, 0x7f8f62, 1.3, .08, 1)] };
FRAIL.cave = 0;

// ---- 칸과 자리
const caveCell = (b, x, z) => b.cells.find(q => q.x === x && q.z === z), caveKey = (x, z) => x + ',' + z;
const caveXZ = (b, q) => ({ x: b.x + q.x * CU, z: b.z + q.z * CU }), caveAt = (b, x, z) => [Math.round((x - b.x) / CU), Math.round((z - b.z) / CU)];
const caveHere = () => pl.under && caveCell(pl.under, ...caveAt(pl.under, pl.x, pl.z)) || null;
const caveFront = b => ({ x: b.x + Math.sin(b.ry) * 2.9, z: b.z + Math.cos(b.ry) * 2.9 });
const caveBeds = b => b.cells.filter(q => q.t === 'bed').length * 2, caveHas = (b, t) => b.cells.some(q => q.t === t && !q.fall);
const caveSolid = (b, x, z) => z <= 0 && z >= -11 && Math.abs(x) <= 6 && !caveCell(b, x, z); // 팔 수 있는 바위
const caveNext = (b, q) => [[1, 0], [-1, 0], [0, -1], [0, 1]].map(([i, j]) => ({ x: q.x + i, z: q.z + j, i, j }));
// 천장이 약한 칸: 세 쪽 넘게 트였는데 둘레에 버팀목이 없다
const caveWeak = (b, q) => !q.fall && !(q.x === 0 && q.z === 0) && caveNext(b, q).filter(o => caveCell(b, o.x, o.z)).length > 2 && !b.cells.some(o => o.t === 'prop' && !o.fall && Math.abs(o.x - q.x) < 2 && Math.abs(o.z - q.z) < 2);
const caveWeakAt = (x, z) => { const q = pl.under && caveCell(pl.under, ...caveAt(pl.under, x, z)); return !!q && caveWeak(pl.under, q); };
const caveRefund = b => { const o = {}; for (const q of b.cells) if (q.t) for (const [k, n] of Object.entries(DENS[q.t].need)) o[k] = (o[k] || 0) + Math.floor(n / 2); if (b.gate) for (const [k, n] of Object.entries(GATE.need)) o[k] = (o[k] || 0) + Math.floor(n / 2); return o; };
// 바위 속에 든 것. 섬마다 다르고 깊을수록 귀하다. 자리로 정해지므로 저장하지 않는다
function caveOre(b, x, z) {
  const L = landAt(b.x), d = Math.abs(x) + Math.abs(z), r = hash(b.id * 3.7 + x * 1.3 + 40, z * 2.1 + b.id);
  if (d > 1 && r > .93) return 'cap'; if (r < .15) return 'clay'; if (r < .27) return 'flint';
  if (d > 2 && L === 1 && r < .38) return 'amber'; if (d > 3 && L === 2 && r < .38) return 'salt'; if (d > 3 && L > 2 && r < .4) return 'iron'; if (d > 5 && L > 3 && r < .54) return 'ember'; return 'stone';
}
const ORE_OUT = { stone: { stone: 2 }, clay: { clay: 3 }, flint: { flint: 2, stone: 1 }, amber: { amber: 1, stone: 1 }, salt: { salt: 1, stone: 1 }, iron: { iron: 2, stone: 1 }, ember: { ember: 2, stone: 1 }, cap: { cavecap: 3 } }, ORE_N = { stone: '바위', clay: '찰흙층', flint: '부싯돌층', amber: '호박 광맥', salt: '소금수정 광맥', iron: '쇳돌 광맥', ember: '불돌 광맥', cap: '버섯 굴' };
const digHits = (x, z) => 3 + Math.floor((Math.abs(x) + Math.abs(z)) / 4);

// ---- 누를 수 있는 것들. 같은 자리는 늘 같은 물건을 돌려준다
const cvEnts = new WeakMap();
function cvEnt(b, type, x, z) { let m = cvEnts.get(b); if (!m) cvEnts.set(b, m = new Map()); const k = type + caveKey(x, z); if (!m.has(k)) m.set(k, { kind: 'cv', b, type, cx: x, cz: z, x: b.x + x * CU, z: b.z + z * CU + (type === 'out' ? 1.1 : type === 'cell' ? -.55 : 0), r: type === 'dig' ? 2.25 : type === 'out' ? 1.2 : 1.75 }); return m.get(k); }
const caveAlive = e => pl.under === e.b && S.blds.includes(e.b) && (e.type === 'dig' ? caveSolid(e.b, e.cx, e.cz) : e.type === 'out' || !!caveCell(e.b, e.cx, e.cz));
function caveLabel(e) { const q = caveCell(e.b, e.cx, e.cz); if (e.type === 'out') return ['나가기', '바깥']; if (e.type === 'dig') return ['파기', ORE_N[caveOre(e.b, e.cx, e.cz)]]; if (q?.fall) return ['치우기', '무너진 돌']; if (!q?.t) return ['꾸미기', '빈 칸']; return q.t === 'farm' && S.t - q.at < MUSH ? ['살펴보기', DENS.farm.n] : [DENS[q.t].act, DENS[q.t].n]; }
function caveNear() {
  const b = pl.under, q = caveHere(); if (!q) return null; if (q.x === 0 && q.z === 0 && pl.z > b.z + .35) return cvEnt(b, 'out', 0, 0); if (q.fall) return cvEnt(b, 'cell', q.x, q.z);
  let best, bd = .55; const fx = Math.sin(pl.dir), fz = Math.cos(pl.dir); for (const o of caveNext(b, q)) if (caveSolid(b, o.x, o.z)) { const v = fx * o.i + fz * o.j, near = o.i ? CU / 2 - (pl.x - b.x - q.x * CU) * o.i : CU / 2 - (pl.z - b.z - q.z * CU) * o.j; if (v > bd && near < 1.05 && !(q.t && q.t !== 'prop' && o.j === -1)) { bd = v; best = o; } }
  return best ? cvEnt(b, 'dig', best.x, best.z) : cvEnt(b, 'cell', q.x, q.z);
}
function cavePick(px, py) {
  const b = pl.under, hit = y => { ray.setFromCamera({ x: px / innerWidth * 2 - 1, y: 1 - py / innerHeight * 2 }, cam); const o = ray.ray.origin, d = ray.ray.direction, t = (y - o.y) / d.y; return t > 0 ? { x: o.x + d.x * t, z: o.z + d.z * t } : null; }, lo = hit(CAVE_Y), hi = hit(CAVE_Y + 1); if (!lo) return;
  const q = caveCell(b, ...caveAt(b, lo.x, lo.z)); if (q && q.x === 0 && q.z === 0 && lo.z > b.z + .7 || lo.z > b.z + 1.5 && Math.abs(lo.x - b.x) < 1.8 && lo.z < b.z + 4) return cvEnt(b, 'out', 0, 0);
  for (const p of [hi, lo]) { const [x, z] = caveAt(b, p.x, p.z); if (caveSolid(b, x, z) && caveNext(b, { x, z }).some(o => caveCell(b, o.x, o.z)) && !(q && p === hi && lo.z - b.z > q.z * CU - 1)) return cvEnt(b, 'dig', x, z); }
  if (q && (q.t || q.fall) && Math.hypot(lo.x - b.x - q.x * CU, lo.z - b.z - q.z * CU + .5) < 1.25) return cvEnt(b, 'cell', q.x, q.z);
}
function caveUse(e) {
  const { b, cx, cz } = e, q = caveCell(b, cx, cz); if (e.type === 'out') return caveOut();
  if (e.type === 'dig') { if (b.cells.length >= CAVE_MAX) return pop(`굴 하나는 ${CAVE_MAX}칸까지 팝니다`, 1); if (!(S.dur.pick > 0)) return pop(`${ITEMS.pick.n}이(가) 필요합니다`, 1); pl.act = { type: 'dig', e, t: .3, n: null }; return hold(); }
  if (q.fall) { pl.act = { type: 'dig', e, t: .4, n: null }; return hold(); } if (!q.t) return sheet('cave', b);
  if (q.t === 'hearth') return sheet('craft', 'fire'); if (q.t === 'work') return sheet('craft', 'bench'); if (q.t === 'store') return sheet('bag'); if (q.t === 'bed') { const h = hour(); return h > 5 && h < 18 ? pop('저녁 6시부터 잘 수 있습니다', 1) : sleep(); }
  if (q.t === 'farm') { const left = MUSH - (S.t - q.at); if (left > 0) return pop(`버섯이 자라는 중입니다. ${left > 60 ? Math.ceil(left / 60) + '분' : Math.ceil(left) + '초'} 남았습니다`); if (give('cavecap', 4 + Math.floor(lv('gather') / 4))) { q.at = S.t; xp('gather', 6); sfx('pick'); caveMake(b); } return; }
  sheet('cave', b);
}
// 한 번 휘두를 때마다 바위가 깎이고, 다 깎이면 한 칸이 열린다
function digStep(a, dt) {
  const { e } = a; if (!caveAlive(e)) { pl.act = null; return hold(); } if (a.t < .28 && !a.s) { a.s = 1; pl.swing = .28; } if (a.t > 0) return; a.t = Math.max(.36, .56 - lv('gather') * .02); a.s = 0;
  const { b, cx, cz } = e, q = caveCell(b, cx, cz), clear = q?.fall; if (S.sta < 4) { pop('기력이 부족합니다', 1); pl.act = null; return hold(); } S.sta -= 4; e.hit = (e.hit || 0) + 1; e.shake = .2; sfx('mine'); if (!clear) wear('pick');
  const ore = clear ? 'stone' : caveOre(b, cx, cz), w = { x: lerp(pl.x, e.x, .55), z: lerp(pl.z, e.z, .55) }; burst(w.x, CAVE_Y + 1, w.z, { amber: 0xffb84a, salt: 0x8fe6f5, iron: 0xb98a6a, ember: 0xff7a3a, cap: 0xc98a5a, clay: 0xc07a55 }[ore] || 0x9a8f86, 6);
  if (e.hit >= (clear ? 2 : digHits(cx, cz))) {
    e.hit = 0; pl.act = null; let full = 0; for (const [k, n] of Object.entries(ORE_OUT[ore])) if (weight() + ITEMS[k].w * n > cap() && !storeNear()) full = 1; else give(k, n + (Math.random() < lv('gather') * .05 ? 1 : 0)); if (full) toast('가방이 무거워 캔 것을 두고 갑니다. 굴에 저장고를 두면 바로 들어갑니다');
    if (clear) delete q.fall; else { const o = { x: cx, z: cz }; b.cells.push(o); quest('dig', '*', 1); xp('gather', 4); if (caveWeak(b, caveHere() || o) && !S.seen.weak) { S.seen.weak = 1; toast('넓게 트인 칸은 지진 때 천장이 무너집니다. 가까이에 버팀목을 세우세요'); } } sfx('chop'); caveMake(b); save(); }
  else if (!clear && !(S.dur.pick > 0)) pl.act = null; hold();
}

// ---- 드나들기
function caveIn(b) {
  if (ride) dismount(); if (floodIn(b)) return pop('입구가 물에 잠겨 있습니다', 1); pl.goal = pl.act = null; endFish(); if (HOME.fixing) HOME.close(); sfx('build');
  fade(() => { if (!S.blds.includes(b)) return; Object.assign(pl, { under: b, lv: CAVE_LV, x: b.x, z: b.z + .3, dir: 3.14, fy: null, room: null, nav: null, climb: null, perch: null }); pl.goal = null; camAt.set(pl.x, CAVE_Y + 1, pl.z); caveMake(b); dirty = true;
    if (!S.seen.den) { S.seen.den = 1; tale('땅속의 첫 칸', `벽 앞에서 행동 단추를 누르거나 벽을 누르면 곡괭이로 한 칸씩 팝니다. 빛깔이 도는 벽에는 광맥이 있고, 깊을수록 귀한 것이 나옵니다. 판 칸은 왼쪽 아래 '굴 꾸미기'로 화덕, 잠자리, 버섯밭으로 바꿉니다. 넓게 트인 곳에는 버팀목(brace)을 세워야 지진에 무너지지 않습니다.`); } });
}
function caveOut(now) {
  const b = pl.under; if (!b) return; const go = () => { if (pl.under !== b) return; const d = caveFront(b); Object.assign(pl, { under: null, lv: 0, x: d.x, z: d.z, dir: b.ry, fy: null, goal: null, act: null, nav: null }); camAt.set(pl.x, Math.max(0, height(pl.x, pl.z)) + 1, pl.z); nodeAt = null; caveShow(null); const p = lead(); if (p) Object.assign(mateOf(p), besidePlayer(), { stuck: 0 }); hold(); dirty = true; };
  if (now) return go(); sfx('build'); fade(go);
}

// ---- 재해: 낮은 자리의 굴에는 물과 독안개가 스며든다
const caveDry = b => !!b.gate, floodIn = b => !b.gate && tide > 0 && rel(b.x, b.z) < -.35, caveLow = b => height(b.x, b.z) < 3.5;
const caveFog = b => hits(b.x, 1) && fogNow().v > .15 && height(b.x, b.z) < miasma.top && !clearAt(b.x, b.z) && !caveHas(b, 'incense');
const caveSlow = () => floodIn(pl.under) ? .55 : 1;
function caveWarm() { const b = pl.under, hot = caveHas(b, 'hearth'); return floodIn(b) ? -4 : hot ? 6 : iced() ? -.3 * (S.gear.quilt ? .5 : 1) * (S.gear.pouch ? .4 : 1) : .8; }
const caveNap = () => { const b = pl.under; return floodIn(b) ? '굴에 물이 차 있습니다' : caveFog(b) && !b.gate ? '독안개가 스며들어 잘 수 없습니다' : iced() && !caveHas(b, 'hearth') ? '화덕이 있어야 추위 속에서 잘 수 있습니다' : ['warn', 'on'].includes(quakeNow().ph) && hits(b.x, 3) ? '땅이 흔들려 잘 수 없습니다' : S.fall > S.t && S.fall - S.t < 60 ? '하늘이 불타올라 잘 수 없습니다' : ''; };
let seepT = 0;
function caveStep(dt) {
  // 지진: 버팀목이 없는 칸이 무너진다. 떠나 있던 동안의 지진도 shockHit이 부를 때 함께 센다
  if (!S.seen.dig && S.q >= 6 && !sail && playing && S.t > 60) { S.seen.dig = 1; dirty = true; tale('땅을 파고 살 수 있습니다', '이제 언덕이나 들에 굴 입구를 내고, 곡괭이로 한 칸씩 파며 들어가는 동굴집(cave home)을 만들 수 있습니다. 건축의 집 갈래에 있습니다. 굴은 추위와 화산, 사나운 생물을 막아 줍니다. 물과 독안개가 스며들지 않게 높은 땅에 내세요.'); }
  const b = pl.under; if (!b) return; if (!S.blds.includes(b)) return caveOut(1); pl.lv = CAVE_LV; pl.room = null;
  if (floodIn(b)) { if (seepT <= 0) { seepT = 12; toast('굴에 물이 들어찹니다! 어서 밖으로 나가세요'); sfx('roar'); } S.sta = Math.max(0, S.sta - dt * 26); if (S.sta <= 0) S.hp -= dt * 4; for (const q of b.cells) if (q.t === 'farm') q.at = S.t; }
  else if (caveFog(b)) { S.tox = clamp((S.tox || 0) + dt * (3.4 + 5.5 * fogNow().v * (b.gate ? .15 : .8) * (S.gear.mask ? .3 : 1)), 0, 100); if (b.gate) S.tox = Math.min(S.tox, 40); inFog = 1; if (seepT <= 0) { seepT = 25; toast(b.gate ? '문틈으로 독안개가 조금 스밉니다. 향로를 두면 막을 수 있습니다' : '독안개가 굴로 가라앉습니다. 향로나 막이문이 필요합니다'); } } seepT -= dt;
  const n = b.cells.filter(q => q.t === 'farm' && S.t - q.at >= MUSH).length; if (n !== b.ripe) { b.ripe = n; caveMake(b); }
}
function caveShock(live) { // 흔들릴 때마다 약한 칸이 하나씩 무너진다
  for (const b of S.blds) if (b.k === 'cave' && landAt(b.x) === (doomOn ? landAt(pl.x) : 3)) { const weak = b.cells.filter(q => caveWeak(b, q)); if (!weak.length) continue; const here = pl.under === b ? caveHere() : null, q = weak.includes(here) && live ? here : weak[Math.floor(hash(S.t, b.id) * weak.length)]; q.fall = 1; if (pl.under === b) { const w = caveXZ(b, q); burst(w.x, CAVE_Y + 2, w.z, 0x9a8f86, 18); caveMake(b); if (q === here) { hurt(22); toast('천장이 무너졌습니다! 버팀목을 세우세요'); } else toast('굴 한쪽의 천장이 무너졌습니다'); } }
}

// ---- 다른 파일의 함수에 끼워 넣기
{ const n0 = nearest; nearest = () => pl.under ? caveNear() : n0(); const l0 = label; label = e => e.kind === 'cv' ? caveLabel(e) : l0(e);
  const u0 = use; use = e => { if (e?.kind !== 'cv') { if (!pl.under) u0(e); return; } if (!alive(e) || pl.act?.e === e) return; const q = caveHere(), side = e.type !== 'dig' || q && Math.abs(q.x - e.cx) + Math.abs(q.z - e.cz) === 1; if (dist(e, pl) > e.r || !side) { pl.goal = { type: 'use', e, t: 0 }; return; } pl.goal = null; pl.dir = Math.atan2(e.x - pl.x, e.z - pl.z); caveUse(e); };
  const p0 = pick; pick = (x, y) => pl.under ? cavePick(x, y) : p0(x, y);
  const g0 = groundAt; groundAt = (px, py) => { if (!pl.under) return g0(px, py); ray.setFromCamera({ x: px / innerWidth * 2 - 1, y: 1 - py / innerHeight * 2 }, cam); const o = ray.ray.origin, d = ray.ray.direction, t = (CAVE_Y - o.y) / d.y; return t > 0 ? { x: o.x + d.x * t, z: o.z + d.z * t } : undefined; };
  const s0 = push; push = (e, r) => e === pl && pl.under ? caveWalls() : s0(e, r);
  const b0 = startBuild; startBuild = (k, o) => { if (pl.under) { sheet(null); return pop('굴 밖에서 지을 수 있습니다', 1); } b0(k, o); };
  const r0 = revive; revive = () => { caveOut(1); r0(); }; const d0 = load; load = d => { pl.under = null; caveShow(null); d0(d); };
  const m0 = petButton; petButton = () => pl.under ? pop('동료는 굴 밖에서 기다립니다') : m0();
  const c0 = perilStep; perilStep = dt => { c0(dt); caveStep(dt); }; const h0 = shockHit; shockHit = (k, live) => { h0(k, live); caveShock(live); };
  const q0 = lowBed; lowBed = () => pl.under ? !pl.under.gate && height(pl.under.x, pl.under.z) < SURGE + .2 && landAt(pl.x) === 2 : q0();
  const st = HOME.steer, hs = HOME.step, pc = HOME.places, ha = HOME.has, wa = HOME.warm, nh = HOME.nearHome, at = HOME.at, dn = HOME.done;
  HOME.steer = (g, o) => pl.under ? caveSteer(g, o) : st(g, o); HOME.step = () => { if (!pl.under) hs(); }; HOME.nearHome = () => pl.under ? null : nh(); HOME.at = (x, z) => pl.under ? {} : at(x, z);
  const KIND = { fire: 'hearth', bench: 'work', store: 'store' }; HOME.places = k => pl.under ? caveHas(pl.under, KIND[k]) ? [{ x: pl.x, z: pl.z }] : [] : pc(k);
  HOME.has = k => ha(k) || KIND[k] && S.blds.some(b => b.k === 'cave' && caveHas(b, KIND[k])); HOME.warm = () => pl.under ? caveHas(pl.under, 'hearth') : wa(); HOME.done = k => dn(k) || KIND[k] && HOME.has(k) || k === 'hut' && S.blds.some(b => b.k === 'cave' && caveHas(b, 'bed')); }
// 벽에 막히기: 한 걸음을 축마다 나누어, 열린 칸 안에만 머물게 한다
function caveWalls() {
  const b = pl.under, R = .42, H = CU / 2, open = (x, z) => !!caveCell(b, x, z); let [cx, cz] = caveAt(b, pl.ox ?? b.x, pl.oz ?? b.z); if (!open(cx, cz)) { cx = cz = 0; pl.x = b.x; pl.z = b.z; return; }
  let x = pl.x - b.x - cx * CU, z = pl.z - b.z - cz * CU; if (!open(cx + 1, cz)) x = Math.min(x, H - R); if (!open(cx - 1, cz)) x = Math.max(x, R - H); if (!open(cx, cz + 1)) z = Math.min(z, H - R); if (!open(cx, cz - 1)) z = Math.max(z, R - H);
  const nx = Math.abs(x) > H ? Math.sign(x) : 0, nz = Math.abs(z) > H ? Math.sign(z) : 0; if (nx && nz && !open(cx + nx, cz + nz)) z = Math.sign(z) * (H - R);
  for (const i of [-1, 1]) for (const j of [-1, 1]) { const ax = cx + (nx || 0), az = cz + (nx ? 0 : nz), lx = x - nx * CU, lz = z - (nx ? 0 : nz) * CU; if (open(ax + i, az + j)) continue; const dx = lx - i * H, dz = lz - j * H, d = Math.hypot(dx, dz); if (d < R && d > .001 && open(ax + i, az) && open(ax, az + j)) { x += dx / d * (R - d); z += dz / d * (R - d); } else { if (!open(ax + i, az) && lx * i > H - R) x = nx * CU + i * (H - R); if (!open(ax, az + j) && lz * j > H - R) z = (nx ? 0 : nz) * CU + j * (H - R); } }
  pl.x = b.x + cx * CU + x; pl.z = b.z + cz * CU + z;
}
// 칸을 따라 걷는 길
function caveSteer(g, o) {
  const b = pl.under, q = caveHere(); if (!q) return null; const e = g.e; let [tx, tz] = e ? [e.cx, e.cz] : caveAt(b, o.x, o.z); if (e?.type === 'dig' || !caveCell(b, tx, tz)) { const l = caveNext(b, { x: tx, z: tz }).filter(n => caveCell(b, n.x, n.z)); if (!l.length) return { end: 1 }; const m = l.sort((p, r) => Math.abs(p.x - q.x) + Math.abs(p.z - q.z) - Math.abs(r.x - q.x) - Math.abs(r.z - q.z))[0]; if (!e) return { end: 1 }; tx = m.x; tz = m.z; }
  if (q.x === tx && q.z === tz) return e ? null : null; const from = new Map([[caveKey(tx, tz), null]]), l = [{ x: tx, z: tz }]; for (const c0 of l) { if (c0.x === q.x && c0.z === q.z) break; for (const n of caveNext(b, c0)) if (caveCell(b, n.x, n.z) && !from.has(caveKey(n.x, n.z))) { from.set(caveKey(n.x, n.z), c0); l.push(n); } }
  let n = from.get(caveKey(q.x, q.z)); if (!n) return { end: 1 }; let d = 0; const w = caveXZ(b, n); for (let k = n; k; k = from.get(caveKey(k.x, k.z))) d += CU; return { x: w.x, z: w.z, d: d + dist(w, pl) };
}

// ---- 꾸미기 창
function caveView(b) {
  const q = caveHere(), home = q && q.x === 0 && q.z === 0, low = caveLow(b), weak = b.cells.filter(o => caveWeak(b, o)).length; let h = `<p><b>${b.cells.length}칸</b>을 팠습니다. ${b.gate ? '막이문을 달았습니다.' : low ? '낮은 자리라 물과 독안개가 들 수 있습니다.' : '높은 자리라 물과 독안개가 닿지 않습니다.'}${weak ? ` <b>천장이 약한 칸이 ${weak}곳 있습니다.</b>` : ''}</p>`;
  if (!q) return h; if (home) { h += b.gate ? '' : `<div class="cards">${card('b_cave', GATE.n, GATE.d, GATE.need, 'cv:gate', can(GATE.need) ? '' : '재료 부족', '달기')}</div>`; return h + `<p class="mute">입구 칸은 비워 둡니다. 다른 칸에 서서 방을 꾸미세요.</p>${b.gate ? '<button data-a="cv:ungate">막이문을 떼고 재료 절반 돌려받기</button>' : ''}${denList(b, q)}<button data-a="cv:raze">굴을 메우고 재료 절반 돌려받기</button>`; }
  if (q.fall) return h + '<p>무너진 돌부터 치워 주세요.</p>'; if (q.t) return h + `<div class="detail">${img(denPic(q.t))}<p><b>${DENS[q.t].n}</b> (지금 선 칸)<br>${DENS[q.t].d}</p></div><button data-a="cv:clear">허물고 재료 절반 돌려받기</button>${denList(b, q)}<h3>다른 방으로 다시 짓기</h3><p class="mute">지금 방을 허물고 그 자리에 바로 짓습니다. 허문 재료의 절반을 돌려받습니다.</p><div class="cards">${denCards(q.t)}</div>`;
  return h + `<p class="mute">지금 서 있는 칸에 놓습니다.</p><div class="cards">${denCards()}</div>${denList(b, q)}`;
}
const denCards = was => Object.keys(DENS).filter(t => t !== was).map(t => ({ t, w: can(DENS[t].need) ? '' : '재료 부족' })).sort((p, r) => !!p.w - !!r.w).map(({ t, w }) => card(denPic(t), DENS[t].n, DENS[t].d, DENS[t].need, (was ? 'cv:swap-' : 'cv:') + t, w, was ? '다시 짓기' : '놓기')).join('');
// 굴에 놓은 방을 모두 보여 준다. 저장고처럼 누르면 바로 쓰이는 방도 여기서 허물거나 옮긴다
const denPlace = q => `안쪽으로 ${-q.z}칸${q.x ? `, ${q.x < 0 ? '왼쪽' : '오른쪽'} ${Math.abs(q.x)}칸` : ''}`;
function denList(b, here) {
  const l = b.cells.filter(q => q.t && q !== here), room = here && !here.fall && !(here.x === 0 && here.z === 0); if (!l.length) return '';
  return `<h3>굴에 놓은 방</h3>${room ? '<p class="mute">옮기기를 누르면 재료 없이 지금 선 칸으로 가져옵니다. 지금 칸에 방이 있으면 서로 자리를 바꿉니다.</p>' : ''}${l.map(q => `<div class="den">${img(denPic(q.t))}<span><b>${DENS[q.t].n}</b><small>${denPlace(q)}${q.fall ? ', 무너진 돌에 묻힘' : ''}</small></span>${room && !q.fall ? `<button data-a="cv:move-${q.x}-${-q.z}">옮기기</button>` : ''}<button data-a="cv:clear-${q.x}-${-q.z}">허물기</button></div>`).join('')}`;
}
function denClear(q) { HOME.giveAll(Object.fromEntries(Object.entries(DENS[q.t].need).map(([i, n]) => [i, Math.floor(n / 2)]).filter(([, n]) => n))); delete q.t; delete q.at; while (S.folk.length > homes()) S.folk.pop(); syncFolk(); }
const denPic = t => ({ hearth: 'b_fire', bed: 'b_hut', work: 'b_bench', store: 'b_store', farm: 'cavecap', incense: 'b_censer', prop: 'wood' })[t];
$('sbody').addEventListener('click', e => {
  const t = e.target.closest('[data-a^="cv:"]'); if (!t) return; e.stopImmediatePropagation(); const b = pl.under, k = t.dataset.a.slice(3), q = caveHere(); if (!b || !q) return sheet(null);
  const [act, ox, oz] = k.match(/^(clear|move)-(-?\d+)-(\d+)$/)?.slice(1) || [], o = act && caveCell(b, +ox, -oz); if (act && !o?.t) return sheet('cave', b);
  if (act === 'move') { if (q === o || q.fall || o.fall || q.x === 0 && q.z === 0) return; const was = { t: q.t, at: q.at }; Object.assign(q, { t: o.t, at: o.at }); Object.assign(o, was); for (const c of [q, o]) { if (!c.t) delete c.t; if (c.at == null || c.t !== 'farm') delete c.at; } sfx('build'); caveMake(b); sheet('cave', b, 1); dirty = true; return save(); }
  if (k === 'raze' || k === 'clear' || k === 'ungate' || act || k.startsWith('swap-')) { if (!t.dataset.sure) { t.dataset.sure = 1; t.textContent = k === 'raze' ? '한 번 더 누르면 메웁니다' : k === 'ungate' ? '한 번 더 누르면 뗍니다' : k.startsWith('swap-') ? '한 번 더 누르면 다시 짓습니다' : '한 번 더 누르면 허뭅니다'; return; }
    if (k === 'ungate') { delete b.gate; HOME.giveAll(Object.fromEntries(Object.entries(GATE.need).map(([i, n]) => [i, Math.floor(n / 2)]))); sfx('build'); caveMake(b); sheet('cave', b, 1); dirty = true; return save(); }
    if (act) { denClear(o); sfx('chop'); caveMake(b); sheet('cave', b, 1); dirty = true; return save(); }
    if (k.startsWith('swap-')) { const n = k.slice(5); if (!DENS[n] || !can(DENS[n].need) || !q.t) return; pay(DENS[n].need); denClear(q); q.t = n; if (n === 'farm') q.at = S.t; xp('build', 8); quest('build', n, 1); sfx('build'); caveMake(b); sheet(null); dirty = true; return save(); } if (k === 'raze') { sheet(null); caveOut(1); return demolish(b); } denClear(q); }
  else if (k === 'gate') { if (!can(GATE.need)) return; pay(GATE.need); b.gate = 1; } else { if (q.t || !can(DENS[k].need)) return; pay(DENS[k].need); q.t = k; if (k === 'farm') q.at = S.t; xp('build', 8); quest('build', k, 1); }
  sfx('build'); caveMake(b); sheet(null); dirty = true; save();
}, true);
{ const go = () => { if (pl.under && playing && !paused && !pl.act) sheet('cave', pl.under); }; $('homeb').addEventListener('click', e => { if (pl.under) { e.stopImmediatePropagation(); go(); } }, true); addEventListener('keydown', e => { if (e.code === 'KeyN' && pl.under && !e.repeat && !e.target.matches('input,textarea')) go(); }); }

// ---- 저장
function tidyCave(o) { for (const b of o.blds) if (b.k === 'cave') { const seen = new Set(); b.cells = [{ x: 0, z: 0 }, ...(Array.isArray(b.cells) ? b.cells : [])].filter(q => q && Number.isInteger(q.x) && Number.isInteger(q.z) && q.z <= 0 && q.z >= -11 && Math.abs(q.x) <= 6 && !seen.has(caveKey(q.x, q.z)) && seen.add(caveKey(q.x, q.z))).slice(0, CAVE_MAX).map(q => ({ x: q.x, z: q.z, ...(DENS[q.t] && (q.x || q.z) ? { t: q.t } : {}), ...(q.t === 'farm' ? { at: Number.isFinite(q.at) ? Math.min(q.at, o.t) : o.t } : {}), ...(q.fall ? { fall: 1 } : {}) })); if (b.gate) b.gate = 1; else delete b.gate; if (!isFinite(b.ry)) b.ry = 0; } return o; }
{ const p0 = parseSave; parseSave = t => { const o = p0(t); return o && tidyCave(o); }; const c0 = confirmBuild; confirmBuild = () => { const n = S.blds.length, was = ghost?.k; c0(); const b = S.blds[S.blds.length - 1]; if (was === 'cave' && S.blds.length > n) { b.cells = [{ x: 0, z: 0 }]; b.ry = Math.atan2(Math.sin(b.ry), Math.cos(b.ry)); save(); } }; }

// ---- 그리기
const cavePart = {}, CROCK = [[0x4a3e3a, 0x8a7664], [0x554640, 0x94806c], [0x5f4f45, 0x7f6e5e]], CVEIN = { clay: [0x8a4a34, 0xd08a62], flint: [0x2c3440, 0x6f8090], amber: [0xb8641a, 0xffc45a], salt: [0x3c8fa0, 0xb6f4ff], iron: [0x6a4634, 0xd49a72], ember: [0xb8321a, 0xffb03f], cap: [0x7a5236, 0xd9a070] };
const gp = (k, make) => cavePart[k] || (cavePart[k] = merge(make())), put_ = (g, x, y, z, ry = 0, v = 1) => ({ k: 'g', g, p: [x, y, z], r: [0, ry, 0], s: [v, v, v] });
const FLOORC = { hearth: 0x86705a, bed: 0x8a745e, store: 0x7d6852, work: 0x75675a, farm: 0x566344 };
const caveFloor = (t, v) => gp(`f${FLOORC[t] || 0}${v}`, () => [b(CU, .4, CU, FLOORC[t] || [0x6e5d4c, 0x75634f, 0x695848][v], 0, -.2, 0), ...[0, 1, 2, 3].map(i => rk(.12 + hash(i, v) * .14, 0x5b4c40, 0x7a6857, (hash(i, v + 3) - .5) * 2.6, .02, (hash(i, v + 7) - .5) * 2.6, 1, .4, 1))]);
// 벽: 화면 앞쪽(+z)은 낮게, 나머지는 높게. ore가 있으면 광맥이 비친다
const caveWall = (dir, v, ore) => gp(`w${dir}${v}${ore}`, () => { const low = dir === 's', o = []; for (let i = 0; i < 4; i++) { const t = (i / 3 - .5) * CU, k = CROCK[(i + v) % 3]; o.push(rk(low ? .5 : .95 + hash(i, v) * .25, ...k, t, low ? .2 : 1.05, low ? .42 : .38, .9, low ? .6 : 1.2, .9)); if (!low) o.push(rk(.8, 0x3a302f, 0x5a4b43, t, 1.45, .95, 1.1, .9, 1.1)); }
  if (ore) for (let i = 0; i < 5; i++) o.push(rk(low ? .17 : .2 + hash(i, v + 2) * .15, ...CVEIN[ore], (hash(i, v + 5) - .5) * 2.1, low ? .35 + hash(i, 4) * .2 : .5 + hash(i, v + 9) * 1.4, low ? .12 : -.38 + hash(i, 6) * .15, .8, 1.25, .7)); return o; });
const DEN_M = {
  hearth: () => [...[0, 1, 2, 3, 4, 5, 6].map(i => rk(.3, 0x5b5552, 0x8a837c, Math.cos(i * .9) * .72, .16, Math.sin(i * .9) * .72 - .1, 1, .8, 1)), log_(-.2, .2, .1, .4), log_(.2, .24, -.2, 1.9), c(0, .34, 1, 7, 0xff8a3c, 0, .65, -.1), c(0, .2, .65, 7, 0xffe27a, 0, .5, .04)],
  bed: () => [b(1.35, .26, 2.1, 0x7a5236, 0, .15, -.1), b(1.24, .2, 1.95, 0xe6d9bd, 0, .36, -.08), b(1.28, .14, 1.25, 0x2f8f8d, 0, .46, .28), b(.8, .18, .42, 0xfff6e6, 0, .52, -.8), b(.5, .5, .5, 0x966a46, 1.05, .25, -.85), s(.11, 0xffd98a, 1.05, .6, -.85)],
  work: () => [{ k: 'g', g: geoOf('bench'), p: [0, 0, -.35], s: [.8, .8, .8] }], store: () => [...[[-.8, -.7], [.1, -.8], [-.75, .15]].flatMap(([x, z]) => [b(.82, .72, .82, 0x966a46, x, .36, z), b(.88, .08, .88, 0x5f3b26, x, .74, z)]), b(.6, .5, .6, 0xa67a52, -.4, 1.03, -.75), c(.34, .3, .8, 12, 0x8a5f3e, .95, .4, -.5), c(.36, .36, .07, 12, 0x3d4f5c, .95, .55, -.5)],
  farm: () => [b(2.3, .2, 1.05, 0x5f3b26, 0, .1, -.7), b(2.16, .16, .9, 0x3f3428, 0, .17, -.7), b(2.3, .2, .8, 0x5f3b26, 0, .1, .55), b(2.16, .16, .66, 0x3f3428, 0, .17, .55)], incense: () => [{ k: 'g', g: geoOf('censer'), p: [0, 0, -.5], s: [.75, .75, .75] }],
  prop: () => [...[-1.15, 1.15].map(x => b(.24, 2.15, .24, 0x7a5236, x, 1.07, -.5)), b(2.8, .24, .28, 0x9c7049, 0, 2.2, -.5), ...[-1, 1].map(q => ({ ...b(.14, .8, .16, 0x8f6440, q * .85, 1.85, -.5), r: [0, 0, q * -.75] }))],
}; function log_(x, y, z, ry) { return { ...c(.09, .1, 1, 7, 0x6a4630, x, y, z), r: [1.57, 0, ry] }; }
const mushGeo = v => gp('m' + v, () => [...Array(9)].flatMap((_, i) => { const x = -.9 + (i % 5) * .45, z = i < 5 ? -.7 + (hash(i, 1) - .5) * .3 : .55 + (hash(i, 2) - .5) * .2, h = (.14 + hash(i, 3) * .2) * v; return [c(.035, .05, h, 6, 0xf0e6d0, x, .24 + h / 2, z), s(.15 * v, [0xc98a5a, 0xb87a4c, 0xe0b07a][i % 3], x, .25 + h, z, 1, .6, 1)]; }));
const rubble = () => gp('rub', () => [...Array(9)].map((_, i) => rk(.34 + hash(i, 8) * .3, ...CROCK[i % 3], (hash(i, 1) - .5) * 2.1, .2, (hash(i, 2) - .5) * 2.1, 1.1, .8, 1)));
let caveMesh = null, caveOf = null;
function caveShow(b) { if (caveMesh) { scene.remove(caveMesh); caveMesh.geometry.dispose(); caveMesh = null; } caveOf = b; }
function caveMake(b) {
  if (pl.under !== b) return; caveShow(b); const P = [], W = Math.PI / 2;
  for (const q of b.cells) { const x = q.x * CU, z = q.z * CU, v = Math.floor(hash(q.x + 9, q.z) * 3); P.push(put_(caveFloor(q.t, v), x, 0, z));
    for (const o of caveNext(b, q)) { if (caveCell(b, o.x, o.z) || q.x === 0 && q.z === 0 && o.j === 1) continue; const dir = o.j === 1 ? 's' : o.j ? 'n' : 'e', ore = caveSolid(b, o.x, o.z) ? caveOre(b, o.x, o.z) : 'stone'; P.push(put_(caveWall(dir, Math.floor(hash(o.x, o.z + 5) * 3), ore === 'stone' ? '' : ore), x + o.i * CU / 2, 0, z + o.j * CU / 2, o.j === -1 ? Math.PI : o.i > 0 ? W : o.i < 0 ? -W : 0)); }
    if (q.fall) P.push(put_(rubble(), x, 0, z)); else if (q.t) { P.push(put_(gp('d' + q.t, DEN_M[q.t]), x, 0, z)); if (q.t === 'farm') P.push(put_(mushGeo(S.t - q.at >= MUSH ? 1 : .45), x, 0, z)); }
    if (q.z % 2 === 0 && !q.t && !caveCell(b, q.x + 1, q.z) && !caveCell(b, q.x - 1, q.z) && !q.fall) P.push(put_(gp('arch', () => [...[-1.22, 1.22].map(x => b_(.2, 2, .2, 0x7a5236, x, 1, 0)), b_(2.7, .2, .22, 0x8f6440, 0, 2.02, 0)]), x, 0, z - 1.2)); }
  P.push(put_(gp('door' + (b.gate || 0), () => [...[-1.05, 1.05].map(x => b_(.24, 1, .3, 0x7a5236, x, .5, 0)), b_(2, .06, .9, 0xcfe0d0, 0, .01, .1), ...(b.gate ? [b_(1.8, .55, .16, 0x966a46, 0, .28, .3), b_(1.9, .1, .2, 0x3d4f5c, 0, .42, .3)] : [])]), 0, 0, 1.4));
  const m = caveMesh = new THREE.Mesh(merge(P), MAT_IN); m.castShadow = m.receiveShadow = true; m.position.set(b.x, CAVE_Y, b.z); scene.add(m);
}
const caveDark = new THREE.Color(0x120d12).convertSRGBToLinear(), caveSky = new THREE.Color(0xa9a0c8).convertSRGBToLinear(), caveSun = new THREE.Color(0x9fb4ff).convertSRGBToLinear(), caveWater = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2b6f86, transparent: true, opacity: .55, depthWrite: false })); caveWater.visible = false; scene.add(caveWater);
let wasUnder = false;
// draw()가 다 정한 뒤, 그리기 바로 앞에 부른다. 굴 안이면 하늘과 날씨를 걷고 어두운 땅속 빛으로 바꾼다
function caveDraw(dt) {
  const b = pl.under; if (!b) { if (wasUnder) { wasUnder = false; sky.visible = true; caveWater.visible = false; lamps.forEach(l => { l.color.setHex(0xff9a48); l.distance = 15; }); } return; } wasUnder = true; if (caveOf !== b) caveMake(b);
  sky.visible = false; for (const o of [rain, snowFall, ashFall, mist, motes, footM]) o.visible = false; scene.background.copy(caveDark); scene.fog.color.copy(caveDark); scene.fog.near = 40; scene.fog.far = 90; FX.snow.value = 0; FX.rim.value.setRGB(.02, .02, .03); renderer.toneMappingExposure = EXPO0;
  sun.intensity = .5; sun.color.copy(caveSun); hemi.color.copy(caveSky); hemi.intensity = .5; sun.target.position.y = CAVE_Y; sun.position.set(sun.target.position.x - 8, CAVE_Y + 34, sun.target.position.z + 14);
  const L = [{ x: pl.x, z: pl.z + .4, y: 2.4, c: 0xffc890, i: 1.1 }, ...b.cells.filter(q => !q.fall && (q.t === 'hearth' || q.t === 'farm' || q.t === 'bed' || q.t === 'incense')).map(q => ({ ...caveXZ(b, q), y: 1.6, c: { hearth: 0xff9a48, farm: 0x8fd0ff, bed: 0xffcf8a, incense: 0xb4ff9a }[q.t], i: { hearth: 2.8, farm: 1.3, bed: 1.1, incense: 1 }[q.t] })).sort((p, q) => dist(p, pl) - p.i * 2 - dist(q, pl) + q.i * 2)];
  lamps.forEach((l, i) => { const o = L[i]; l.intensity = o ? o.i * (1 + Math.sin(clock * 11 + i * 2) * .05) : 0; if (o) { l.color.setHex(o.c); l.distance = 13; l.position.set(o.x, CAVE_Y + o.y, o.z); } });
  marker.position.y = CAVE_Y + .1; const e = pl.goal?.e || target; if (e?.kind === 'cv' && !paused) { marker.visible = true; marker.position.set(e.type === 'dig' ? lerp(pl.x, e.x, .45) : e.x, CAVE_Y + .1, e.type === 'dig' ? lerp(pl.z, e.z, .45) : e.z); marker.scale.set(.6, 1, .6); marker.material.color.setHex(0xffd36b); }
  caveWater.visible = floodIn(b); if (caveWater.visible) caveWater.position.set(pl.x, CAVE_Y + .7 + Math.sin(clock * 1.4) * .05, pl.z); for (const [, m] of mates) m.mesh.visible = false;
}
// 작은 지도: 판 칸과 광맥 대신 굴의 생김새만 보인다
function caveMap() {
  const c = $('map'), g = c.getContext('2d'), W = c.width, k = W / 30, b = pl.under, at = (x, z) => [W / 2 + (x - pl.x) * k, W / 2 + (z - pl.z) * k]; g.fillStyle = '#1c1418'; g.fillRect(0, 0, W, W);
  for (const q of b.cells) { const w = caveXZ(b, q), [x, y] = at(w.x, w.z); g.fillStyle = q.fall ? '#8a4a3a' : caveWeak(b, q) ? '#a8863a' : { hearth: '#e08a4a', bed: '#4f9a96', farm: '#7f9a5a', store: '#a07a54', work: '#8f8a80', incense: '#8fb06a', prop: '#9c7049' }[q.t] || '#6e5d4c'; g.fillRect(x - CU * k / 2 + 1, y - CU * k / 2 + 1, CU * k - 2, CU * k - 2); }
  const [dx, dy] = at(b.x, b.z + 1.5); g.fillStyle = '#f6f8f1'; g.fillRect(dx - 12, dy - 3, 24, 6); g.save(); g.translate(W / 2, W / 2); g.rotate(Math.PI - pl.dir); g.fillStyle = '#f0663f'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.stroke(); g.fill(); g.restore();
}
