// 길들이기, 동료, 우리, 타기. game.js 다음, ui.js 앞에 읽는다(ui.js가 게임을 시작한다)
// food: 좋아하는 먹이, need: 먹이 횟수, back: 등 높이, seat: 앉는 앞뒤 자리, ride: 탔을 때 빠르기(걷기는 6.2), weak: 이 체력 비율 아래로 지쳐야 먹이를 받는다
const PETS = {
  neck: { food: 'berry', need: 3, back: 1.76, seat: -.12, ride: 8.4, make: { berry: 1 }, d: '이따금 열매와 풀을 찾아오고 밤에는 등불로 길을 밝힙니다.' },
  slate: { food: 'berry', need: 5, seat: .1, ride: 7, bag: 60, make: { stone: 1 }, d: '느리지만 함께 다니면 가방이 60 늘어나고, 덤비는 맹수를 묵직하게 들이받습니다.' },
  quill: { food: 'meat', need: 3, weak: .45, make: { feather: 1 }, d: '내가 맞서는 생물을 함께 공격합니다.' },
  horn: { food: 'berry', need: 4, back: 1.47, seat: -.14, ride: 10.5, make: { fiber: 1 }, d: '첫 섬에서 가장 빠른 탈것입니다.' },
  sail: { food: 'berry', need: 5, back: 1.42, seat: 1, ride: 8, bag: 40, make: { hide: 1 }, d: '돛 앞에 앉습니다. 가방이 40 늘어나고, 덤비는 맹수를 들이받습니다.' },
  dart: { food: 'meat', need: 4, weak: .45, seat: -.1, ride: 10, make: { bone: 1 }, d: '날쌘 사냥꾼입니다. 내가 맞서는 생물을 함께 공격합니다.' },
  snap: { food: 'meat', need: 4, weak: .45, seat: -.05, ride: 7.6, swim: 1, make: { meat: 1 }, d: '타고 헤엄치면 기력이 줄지 않고 빠릅니다. 덤비는 맹수를 뭅니다.' },
  ramhorn: { food: 'berry', need: 5, seat: -.1, ride: 9.2, bag: 30, make: { stone: 1 }, d: '가방이 30 늘어나고, 덤비는 맹수를 뿔로 들이받습니다.' },
  crack: { food: 'meat', need: 4, weak: .45, seat: -.1, ride: 11, make: { feather: 1 }, d: '빠르고 사나운 탈것입니다. 내가 맞서는 생물을 함께 공격합니다.' },
  slag: { food: 'berry', need: 6, seat: .1, ride: 7.4, bag: 40, hot: 1, make: { stone: 1 }, d: '몸이 뜨거워 곁에 있으면 추위가 덜합니다. 가방이 40 늘어납니다.' },
  wisp: { food: 'meat', need: 5, weak: .4, seat: -.1, ride: 11.4, hot: 1, make: { feather: 1 }, d: '꼬리 불씨가 밤길을 밝히고 추위를 덜어 줍니다. 함께 공격합니다.' },
  tower: { food: 'berry', need: 8, seat: .1, ride: 8.8, bag: 120, make: { fiber: 2 }, d: '가장 큰 탈것입니다. 함께 다니면 가방이 120 늘어납니다.' },
  gale: { food: 'berry', need: 5, seat: -.1, ride: 13, make: { feather: 1 }, d: '여섯 섬에서 가장 빠른 탈것입니다.' },
  fang: { food: 'meat', need: 6, weak: .35, seat: -.1, ride: 10.8, make: { meat: 1 }, d: '가장 강한 탈것입니다. 내가 맞서는 생물을 함께 공격합니다.' },
};
const PET_NAMES = ['두루', '보리', '마루', '여울', '단비', '토리', '모래', '노을', '구름', '달래', '새벽', '버들', '이슬', '온달', '산들', '윤슬'];
// 함께 싸우는 동료: 달려드는 빠르기, 공격 간격(초), 피해와 레벨마다 늘어나는 피해. hunt면 내가 노리는 생물에게도 덤빈다
const FIGHT = { quill: { v: 8, cd: 1.3, d: 6, up: 1, hunt: 1 }, slate: { v: 5, cd: 2.8, d: 17, up: 2 }, sail: { v: 5, cd: 2.7, d: 17, up: 2 }, dart: { v: 8.5, cd: 1.4, d: 8, up: 1.1, hunt: 1 }, snap: { v: 6.5, cd: 2, d: 13, up: 1.5 }, ramhorn: { v: 7, cd: 2.4, d: 18, up: 2 }, crack: { v: 9, cd: 1.3, d: 9, up: 1.2, hunt: 1 }, slag: { v: 5, cd: 2.8, d: 21, up: 2.2 }, wisp: { v: 9, cd: 1.4, d: 10, up: 1.3, hunt: 1 }, fang: { v: 8, cd: 1.9, d: 20, up: 2.2, hunt: 1 } };
// 등 높이를 따로 적지 않은 생물은 앉는 자리의 몸 높이를 모델에서 잰다
function backOf(k) { const q = PETS[k]; if (q.back) return q.back; const p = makeBeast(k).body.geometry.attributes.position; let y = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < .14 && Math.abs(p.getZ(i) - q.seat) < .14) y = Math.max(y, p.getY(i)); return q.back = y; }
const ga = n => n + ((n.charCodeAt(n.length - 1) - 44032) % 28 ? '이' : '가');
const TOSS = 8, CALM = 8, PEN_ROOM = 1, PET_LV = 10;

ITEMS.saddle = { n: '안장', gear: 1, m: [c(.42, .42, .8, 10, 0x8f5230, 0, .1, 0, 1.57), s(.3, 0xa9653c, 0, .5, .36, 1.1, .7, .4), s(.34, 0xa9653c, 0, .5, -.38, 1.2, .8, .4), b(.1, .8, .34, COL.hide, .45, -.25, 0), b(.1, .8, .34, COL.hide, -.45, -.25, 0), c(.14, .14, .06, 9, COL.rope, .47, -.68, 0, 0, 0, 1.57), c(.14, .14, .06, 9, COL.rope, -.47, -.68, 0, 0, 0, 1.57)] };
RECIPES.push({ id: 'saddle', st: 'bench', need: { leather: 2, rope: 2 }, d: '길들인 큰 동료의 등에 탈 수 있습니다. 칼깃이만 너무 작아 태우지 못합니다.' });
// 가장 큰 돌등이(길이 7.2)도 몸째로 들어가는 크기. 앞쪽(+z)이 드나드는 문이다
BUILDS.pen = { n: '우리', r: 3.8, need: { wood: 6, branch: 8, fiber: 6, rope: 3 }, flat: 1, d: '길들인 동료 한 마리가 쉽니다. 쉬는 동료는 작은 재료를 창고에 보탭니다. 돌보기는 마을 창에서 합니다.',
  m: [...[-2.46, -1.475, -.49, .49, 1.475, 2.46].flatMap(x => [-3.55, -2.53, -1.52, -.5, .5, 1.52, 2.53, 3.55].map(q => b(.99, .3, 1.02, 0xb98f55, x, -.08, q))), ...[-4.1, -2.05, 0, 2.05, 4.1].flatMap(q => [-3, 3].map(x => c(.1, .14, 1.9 + (q % 4 ? .14 : 0), 6, COL.dark, x, .4, q))), ...[-1, 1].map(x => c(.1, .14, 1.9, 6, COL.dark, x, .4, -4.15)),
    ...[.5, .98].flatMap(y => [...[-3.07, 3.07].flatMap(x => [-2.05, 2.05].map((q, i) => b(.09, .12, 4.2, COL.pale, x, y, q, (i ? 1 : -1) * .012))), b(3.1, .12, .09, COL.pale, -1.5, y, -4.2, 0, 0, .02), b(3.1, .12, .09, COL.pale, 1.5, y, -4.2, 0, 0, -.02)]),
    ...[-1, 1].flatMap(d => [c(.13, .17, 2.5, 7, COL.wood, d * 1.95, .7, 4.12), b(1.05, .12, .09, COL.pale, d * 2.48, .5, 4.12), b(1.05, .12, .09, COL.pale, d * 2.48, .98, 4.12), b(.5, .34, .05, d < 0 ? COL.coral : 0x1f9e9a, d * 2.24, 1.7, 4.12)]),
    b(.62, .36, 1.7, COL.wood, 2.5, .24, 1.5), b(.42, .06, 1.5, 0x4fb3bd, 2.5, .42, 1.5), s(.62, COL.straw, -2.35, .12, -3.35, .9, .6, 1), s(.42, 0xf0d284, -2.3, .4, -3.3, .9, .6, 1), s(.12, 0x4f6fe0, 2.2, .12, 2.7), s(.1, 0x6a56d8, 2.4, .1, 2.9)] };
const STORY = QUESTS.findIndex(q => q.k === 'light') + 1; // 여기까지 마치면 등대에 불을 밝힐 차례
QUESTS.push({ x: '생물 길들이기', t: 'pet', k: '*', c: 1, h: '초롱목이에게 천천히 다가가 물때열매를 던져 주세요.' }, { x: '우리 짓기', t: 'build', k: 'pen', c: 1, h: '우리 하나에 동료 한 마리가 쉴 수 있습니다.' }, { x: '안장 만들기', t: 'make', k: 'saddle', c: 1, h: '작업대에서 만들면 동료의 등에 탈 수 있습니다.' });
const questShown = () => !S.lit && S.q >= STORY ? null : questNow();

// ---- 저장 값 다듬기: 옛 기록에는 없고, 붙여 넣은 코드는 틀릴 수 있다
function tidyPets(o) {
  const num = (v, a, z) => Number.isFinite(v) ? clamp(v, a, z) : a, raw = Array.isArray(o.pets) ? o.pets : [], ok = p => p && typeof p === 'object' && Object.prototype.hasOwnProperty.call(PETS, p.k), lead = raw[o.pet];
  const list = raw.filter(ok).slice(0, 60); o.pets = list.map(p => ({ k: p.k, n: (typeof p.n === 'string' && p.n.trim() || BEASTS[p.k].n).slice(0, 12), lv: Math.floor(num(p.lv, 1, PET_LV)), x: num(p.x, 0, 1e4) })); o.pet = list.indexOf(lead);
  if (!o.gear || typeof o.gear !== 'object') o.gear = {}; if (o.gear.saddle) o.gear.saddle = 1; else delete o.gear.saddle; return o;
}

// ---- 자리와 능력
const lead = () => S.pets[S.pet], penCount = () => S.blds.filter(o => o.k === 'pen').length, petRoom = () => 1 + penCount() * PEN_ROOM, resting = () => S.pets.length - (lead() ? 1 : 0);
function petCap() { return PETS[lead()?.k]?.bag || 0; }
function petXp(p, n) { if (p.lv >= PET_LV) return; p.x += n; const need = 20 + p.lv * 20; if (p.x >= need) { p.x -= need; p.lv++; toast(`${p.n}이(가) ${p.lv}레벨이 되었습니다`, 1); sfx('level'); dirty = true; } }
function petWork() { let i = 0; S.pets.forEach((p, n) => { if (n === S.pet || i++ >= penCount() * PEN_ROOM) return; petXp(p, 2); if (Math.random() < .45 + p.lv * .05) for (const [k, c] of Object.entries(PETS[p.k].make)) if ((S.stock[k] || 0) < 99) S.stock[k] = (S.stock[k] || 0) + c; }); }

// ---- 야생에서 길들이기
let tossT = 0; const tossed = [];
const petFood = e => S.inv[PETS[e.k].food] > 0, weary = e => !PETS[e.k].weak || e.weary > 0;
// 던질 수 있는 가장 가까운 생물. any면 아직 지치지 않은 칼깃이도 고른다
function tameTarget(any) { let best, bd = TOSS; for (const e of beasts) { if (!PETS[e.k] || e.dead || e.gone || e.run || !petFood(e) || !(any || weary(e))) continue; const d = dist(e, pl); if (d < bd) { bd = d; best = e; } } return best; }
function feed() {
  if (!playing || paused || ghost || fish || pl.roll > 0) return; const e = tameTarget() || tameTarget(1); if (!e) return pop('먹이를 줄 생물이 가까이 없습니다', 1);
  if (!weary(e)) return pop('먼저 힘을 빼야 합니다', 1); if (tossT > 0 || tossed.some(t => t.e === e)) return;
  if (S.pets.length >= petRoom()) return toast(penCount() ? '빈 우리가 없습니다. 우리를 하나 더 지어 주세요' : '동료를 더 데려오려면 먼저 우리를 지어 주세요');
  const k = PETS[e.k].food; S.inv[k]--; if (!S.inv[k]) delete S.inv[k]; pl.goal = pl.act = null; pl.dir = Math.atan2(e.x - pl.x, e.z - pl.z); pl.swing = .3; hold();
  Object.assign(e, { calm: CALM, mad: 0, on: 0, hurt: 0, st: 'idle', t: 1 }); const m = mesh(ITEMS[k].m); m.scale.setScalar(.45); scene.add(m); tossed.push({ e, m, t: 0, x: pl.x, z: pl.z }); tossT = 1.4; sfx('swing'); dirty = true;
}
function tossStep(dt) {
  tossT -= dt; for (let i = tossed.length; i--;) {
    const q = tossed[i], e = q.e; q.t += dt / .45; const t = Math.min(1, q.t); q.m.position.set(lerp(q.x, e.x, t * .85), lerp(height(q.x, q.z) + 1.4, height(e.x, e.z) + .4, t) + Math.sin(t * 3.14) * 1.5, lerp(q.z, e.z, t * .85)); q.m.rotation.x += dt * 9; if (q.t < 1) continue;
    scene.remove(q.m); q.m.geometry.dispose(); tossed.splice(i, 1); if (e.dead || e.gone) continue;
    e.trust = (e.trust || 0) + 1; e.trustT = 60; e.calm = CALM; sfx('eat'); burst(e.x, height(e.x, e.z) + 1.2, e.z, 0xffd36b, 5); if (e.trust >= PETS[e.k].need) befriend(e); else floatAt(e, '신뢰 +1', 'good');
  }
}
// 진정했거나 지친 생물은 여기서 움직임을 대신한다. true면 beastStep을 멈춘다
function tameStep(e, dt, far) {
  const q = PETS[e.k]; if (!q) return; const d = BEASTS[e.k];
  if (e.hurt > 0 && !e.struck) { e.struck = 1; e.calm = 0; e.trust = Math.max(0, (e.trust || 0) - 1); } else if (!(e.hurt > 0)) e.struck = 0;
  if (e.trust > 0 && (e.trustT -= dt) <= 0) e.trust = 0;
  if (q.weak && !e.tired && e.hp < d.hp * q.weak) { e.tired = 1; e.weary = 14; floatAt(e, '지쳤습니다'); if (S.inv[q.food] > 0) { if (pl.goal?.e === e) pl.goal = null; if (!S.seen.weary) { S.seen.weary = 1; toast(`${ga(d.n)} 지쳤습니다. 지금 고기를 던지면 길들일 수 있습니다`, 1); } } }
  if (!(e.calm > 0) && !(e.weary > 0)) { if (e.tired) { e.tired = 0; if (e.hp < d.hp * .6) e.hp = Math.round(d.hp * .6); } e.run = d.ai === 'flee' && (far < d.see * (pl.mv > .1 ? 1 : .55) || e.mad > 8); return; }
  e.calm = Math.max(0, (e.calm || 0) - dt); if (e.weary > 0) e.weary = Math.max(e.calm, e.weary - dt); Object.assign(e, { run: 0, on: 0, mad: 0, st: 'idle', t: 1 }); e.hurt -= dt; e.mv = lerp(e.mv, 0, dt * 8); if (e.calm > 0) e.dir = Math.atan2(pl.x - e.x, pl.z - e.z); drawBeast(e, dt); return true;
}
function befriend(e) {
  if (S.pets.length >= petRoom()) { e.trust = PETS[e.k].need - 1; return; } const used = S.pets.map(p => p.n), free = PET_NAMES.filter(n => !used.includes(n)), n = free.length ? free[Math.floor(Math.random() * free.length)] : `${PET_NAMES[used.length % PET_NAMES.length]} ${used.length + 1}`;
  const p = { k: e.k, n, lv: 1, x: 0 }; S.pets.push(p); const goes = !lead(); if (goes) S.pet = S.pets.length - 1; const { x, z, dir } = e; vanish(e); Object.assign(e, { trust: 0, calm: 0, weary: 0, tired: 0 }); if (pl.goal?.e === e) pl.goal = null;
  Object.assign(mateOf(p), goes ? { x, z, dir } : {}); burst(x, height(x, z) + 1.4, z, 0xffd36b, 16); toast(`${ga(BEASTS[p.k].n)} 마음을 열었습니다. 이름은 ${n}입니다${goes ? '' : '. 우리에서 기다립니다'}`, 1); quest('pet', p.k, 1); xp('hunt', 8); sfx('quest'); save(); dirty = true;
}

// ---- 동료의 몸과 움직임
const mates = new Map(); let mateS = null, ride = null, stirT = 0;
function mateOf(p) {
  let e = mates.get(p); if (e) return e; const g = makeBeast(p.k); e = { kind: 'mate', p, k: p.k, mesh: g, hx: Math.random() * 6, dir: pl.dir, mv: 0, wait: Math.random() * 3, cd: 0, st: 'idle', t: 0, hurt: 0, find: 25, stuck: 0 }; scene.add(g); mates.set(p, e);
  if (p.k === 'horn') g.head.add(hornSail()); if (p.k === 'neck' || p.k === 'wisp') { e.halo = glow(p.k === 'wisp' ? 0xff9a4a : 0xffe08a, 1.5, .9); p.k === 'wisp' ? e.halo.position.set(0, .36, -1.36) : e.halo.position.set(0, 1.84, .62); (p.k === 'wisp' ? g.tail : g.head).add(e.halo); glows.add(e.halo); }
  const q = PETS[p.k]; if (q.ride) { e.saddle = mesh(ITEMS.saddle.m); e.saddle.scale.set(.62, .55, .8); e.saddle.position.set(0, backOf(p.k) - .1, q.seat); e.saddle.visible = false; g.body.add(e.saddle); }
  Object.assign(e, lead() === p ? besidePlayer() : penSpot(p, 2)); return e;
}
function dropMate(p) { const e = mates.get(p); if (!e) return; if (ride === e) dismount(); scene.remove(e.mesh); if (e.halo) { glows.delete(e.halo); e.halo.material.dispose(); } e.saddle?.geometry.dispose(); mates.delete(p); }
function besidePlayer() { for (const a of [3.14, 2.4, -2.4, 1.6, -1.6, .8, -.8, 0]) { const x = pl.x + Math.sin(pl.dir + a) * 2.6, z = pl.z + Math.cos(pl.dir + a) * 2.6; if (height(x, z) > -.4 && !nearNodes(x, z, 1.6).some(n => NODES[n.k].col)) return { x, z }; } return { x: pl.x, z: pl.z }; }
function ownPen(p) { return S.blds.filter(o => o.k === 'pen')[S.pets.filter((_, n) => n !== S.pet).indexOf(p)]; }
function penOf(p) { const o = ownPen(p) || S.blds.find(o => o.k !== 'pen') || spawn; return o.k === 'home' ? HOME.front(o) : o; }
// 우리 안에서는 몸이 울타리를 넘지 않는 만큼만 움직인다. 집이 없으면 마을을 서성인다
const LONG = { neck: 2.35, slate: 3.7, quill: 2.45, horn: 1.9, sail: 3.6, dart: 2.3, snap: 3.4, ramhorn: 2.6, crack: 2.5, slag: 2.6, wisp: 2.4, tower: 4.2, gale: 2.3, fang: 3.3 };
function penSpot(p, r) {
  const o = penOf(p), own = ownPen(p); if (own) { const k = own.big ? 1 : .6, w = Math.max(0, 2.85 * k - LONG[p.k]), l = Math.max(0, 3.95 * k - LONG[p.k]), x = (Math.random() * 2 - 1) * w, z = (Math.random() * 2 - 1) * l, c = Math.cos(own.ry), n = Math.sin(own.ry); return { x: own.x + x * c + z * n, z: own.z - x * n + z * c }; }
  for (let i = 0; i < 8; i++) { const a = Math.random() * 6.28, q = r * (.3 + Math.random() * .7), x = o.x + Math.cos(a) * q, z = o.z + Math.sin(a) * q; if (height(x, z) > .3) return { x, z }; } return { x: o.x, z: o.z };
}
// 우리는 넓어서 바닥과 울타리를 땅의 높낮이에 맞춰 휜다
function penGeo(b) {
  const g = geoOf('pen').clone(), P = g.attributes.position, k = b.big ? 1 : .6, c = Math.cos(b.ry), n = Math.sin(b.ry), h = height(b.x, b.z);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) * k, z = P.getZ(i) * k; P.setXYZ(i, x, P.getY(i) * k + height(b.x + x * c + z * n, b.z - x * n + z * c) - h, z); } return g;
}
// 예전에 지은 작은 우리를 넓힌다. 자리가 좁으면 가까운 빈 땅으로 옮기고, 그래도 없으면 그대로 둔다
function growPens() {
  let left = 0; for (const o of S.blds) { if (o.k !== 'pen' || o.big) continue; let at = null; for (let r = 0; r <= 7 && !at; r += .5) for (let a = 0; a < 6.28 && !at; a += r ? .4 : 7) { const x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r; if (!siteWhy('pen', x, z, o)) at = { x, z }; }
    if (!at) { left++; continue; } Object.assign(o, at, { big: 1 }); scene.remove(bMesh.get(o)); addMesh(o); clearSite(o); }
  if (left) toast('자리가 좁아 넓히지 못한 우리가 있습니다. 허물고 넓은 곳에 다시 지어 주세요', 1);
}
function goTo(e, x, z, sp, dt) {
  const a = Math.atan2(x - e.x, z - e.z), ox = e.x, oz = e.z; for (const o of [0, .9, -.9]) { const nx = e.x + Math.sin(a + o) * sp * dt, nz = e.z + Math.cos(a + o) * sp * dt; if (height(nx, nz) > floorLim(nx, nz) + .05) { e.x = nx; e.z = nz; break; } }
  push(e, Math.min(.5, BEASTS[e.k].rad * .6)); e.dir = a; e.moved = 1; const d0 = Math.hypot(x - ox, z - oz), d1 = Math.hypot(x - e.x, z - e.z); e.stuck = d0 - d1 < sp * dt * .25 ? e.stuck + dt : Math.max(0, e.stuck - dt * 2);
}
const spared = o => (o.trust > 0 || o.calm > 0 || o.weary > 0) && pl.goal?.e !== o; // 길들이는 중인 생물은 건드리지 않는다
function petFoe(e) {
  let best, bd = 12; for (const o of beasts) { if (o.dead || o.gone || dist(o, pl) > 11 || spared(o)) continue; if (!(o.on || o.st === 'wind' || FIGHT[e.k].hunt && (o.mad > 8 || pl.goal?.type === 'hit' && pl.goal.e === o))) continue; const d = dist(o, e); if (d < bd) { bd = d; best = o; } } return best;
}
function leadStep(e, dt) {
  const p = e.p, far = dist(e, pl), near = BEASTS[e.k].rad + 1.7; e.cd -= dt; e.moved = 0; petXp(p, dt * .08);
  if (far > 20 || e.stuck > 1.2 && far > near + 1) { Object.assign(e, besidePlayer(), { stuck: 0 }); burst(e.x, height(e.x, e.z) + .4, e.z, 0xe7dcc0, 6); return; }
  if (p.k === 'neck' && (e.find -= dt) <= 0) { e.find = 55 - p.lv * 2; const k = ['berry', 'fiber', 'herb'][Math.floor(Math.random() * 3)]; if (weight() + 1 <= cap()) { floatAt(e, `${p.n}이(가) 찾았습니다`); give(k); petXp(p, 3); } }
  const fi = FIGHT[p.k], foe = fi && petFoe(e);
  if (foe) { const r = BEASTS[foe.k].rad + BEASTS[e.k].rad + .5; if (dist(foe, e) > r) goTo(e, foe.x, foe.z, fi.v, dt); else { e.dir = Math.atan2(foe.x - e.x, foe.z - e.z); if (e.cd <= 0) { e.cd = fi.cd; e.st = 'rest'; e.t = .9; hitBeast(foe, fi.d + p.lv * fi.up); petXp(p, 1.5); } } return; }
  if (far > near + (e.trail ? 0 : .9)) { e.trail = 1; goTo(e, pl.x, pl.z, clamp((far - near) * 2.4, 2, 13), dt); } else { e.trail = 0; e.stuck = 0; if (far < .9) { const a = far > .05 ? Math.atan2(e.x - pl.x, e.z - pl.z) : pl.dir + 1.6; e.x += Math.sin(a) * dt * 2; e.z += Math.cos(a) * dt * 2; } }
}
function restStep(e, dt) {
  e.moved = 0; const own = ownPen(e.p), o = penOf(e.p), far = Math.hypot(o.x - e.x, o.z - e.z); if (far > 12 || e.stuck > 2) { Object.assign(e, penSpot(e.p, 2), { stuck: 0, to: null }); } if (dist(e, pl) > 55) return;
  if (own && far < 5) { // 우리 안: 큰 몸은 문 쪽을 보고 서 있고, 작은 몸은 천천히 돌아다닌다
    if (!e.to) { e.to = penSpot(e.p); e.wait = 0; } const x = e.to.x - e.x, z = e.to.z - e.z, d = Math.hypot(x, z); if (d > .08) { if (d > .3) e.dir = LONG[e.k] > 2.85 ? own.ry : Math.atan2(x, z); const v = Math.min(d, 1.1 * dt); e.x += x / d * v; e.z += z / d * v; e.moved = 1; return; }
    if (LONG[e.k] > 2.85 || !own.big) e.dir = own.ry; if ((e.wait -= dt) > 0) return; e.to = penSpot(e.p); e.wait = 4 + Math.random() * 6; if (own.big && LONG[e.k] < 2.85) e.dir += Math.random() * 2 - 1; return;
  }
  if (own) { goTo(e, own.x, own.z, 2.6, dt); e.to = null; return; }
  if ((e.wait -= dt) > 0) return; if (!e.to || Math.hypot(e.to.x - e.x, e.to.z - e.z) < .5 || e.wait < -6) { e.to = penSpot(e.p, 5); e.wait = 2 + Math.random() * 5; } else goTo(e, e.to.x, e.to.z, 1.3, dt);
}
function petStep(dt) {
  if (mateS !== S) { for (const p of [...mates.keys()]) dropMate(p); for (const q of tossed) scene.remove(q.m); tossed.length = 0; tossT = 0; mateS = S; for (const e of beasts) e.trust = e.calm = e.weary = e.tired = e.run = 0; growPens(); }
  for (const e of beasts) if ((e.dead || e.gone) && (e.trust || e.weary || e.tired)) e.trust = e.calm = e.weary = e.tired = 0;
  tossStep(dt); if (ride && (pl.act || fish || ghost || pl.roll > 0 || pl.cd > 0 || ride.p !== lead())) dismount();
  for (const p of S.pets) { const e = mateOf(p); if (e === ride) { petXp(p, dt * (pl.mv > .5 ? .2 : .05)); continue; } if (p === lead()) { if (sail) continue; leadStep(e, dt); } else restStep(e, dt); const seen = e.mesh.visible = dist(e, pl) < 42; if (e.t > 0 && (e.t -= dt) <= 0) e.st = 'idle'; e.mv = lerp(e.mv, e.moved ? 1 : 0, Math.min(1, dt * 8)); if (seen) { drawBeast(e, dt); if (e.saddle) e.saddle.visible = !!S.gear.saddle; } }
  // 처음 만났을 때 한 번만 알려 준다
  if ((stirT -= dt) <= 0) { stirT = .5; if (!S.seen.tame && tameTarget()) { S.seen.tame = 1; toast(touch ? '먹이 단추를 누르면 먹이를 던져 길들일 수 있습니다' : 'H 키를 누르면 먹이를 던져 길들일 수 있습니다', 1); } }
}
function petLamp(L) { const p = lead(), e = (p?.k === 'neck' || p?.k === 'wisp') && mates.get(p); if (e && dist(e, pl) < 25) L.unshift({ x: e.x + Math.sin(e.dir) * 1.3, z: e.z + Math.cos(e.dir) * 1.3, y: 3.1 }); }

// ---- 타기
const canRide = () => !!(!pl.lv && !pl.climb && S.gear.saddle && PETS[lead()?.k]?.ride);
function rideSpeed(base, dt) { const g = pl.goal, sp = (PETS[ride.k].swim && awash(pl) ? 6.2 : base) / 6.2 * PETS[ride.k].ride * (1 + (ride.p.lv - 1) * .008); return g?.type === 'go' && !stick ? Math.min(sp, Math.max(3, dist(g, pl) / dt)) : sp; }
function rideToggle() {
  if (!playing || paused || ghost || fish) return; if (sail) return land(); if (ride) { dismount(); sfx('pick'); return; } const p = lead(); if (!p) return pop('함께 다니는 동료가 없습니다', 1);
  if (!PETS[p.k].ride) return pop(`${BEASTS[p.k].n}는 작아서 탈 수 없습니다`, 1); if (!S.gear.saddle) return pop('안장이 필요합니다', 1); if (pl.cd > 0 || pl.roll > 0) return pop('잠시 뒤에 타 주세요', 1);
  const e = mateOf(p); pl.act = null; ride = e; e.st = 'idle'; e.stuck = 0; if (e.saddle) e.saddle.visible = true; if (!S.seen.ride) { S.seen.ride = 1; toast('줍거나 싸우거나 낚시하면 저절로 내립니다'); } sfx('craft'); hold(); dirty = true;
}
function dismount() { const e = ride; if (!e) return; ride = null; const a = pl.dir + 1.57, x = pl.x + Math.sin(a) * 1.5, z = pl.z + Math.cos(a) * 1.5; if (height(x, z) > -.6) { e.x = x; e.z = z; } else { e.x = pl.x; e.z = pl.z; } e.dir = pl.dir; pl.mesh.legs.forEach(l => { l.rotation.z = 0; }); dirty = true; }
// draw()에서 주인공 자세를 잡은 뒤 부른다
function rideDraw() {
  if (!playing || ride.p !== lead()) return dismount(); const e = ride, g = pl.mesh, m = e.mesh, q = PETS[e.k], ry = g.rotation.y, sz = BEASTS[e.k].size; e.x = pl.x; e.z = pl.z; e.dir = pl.dir; m.visible = true; m.position.copy(g.position); m.rotation.set(0, ry, 0); m.scale.setScalar(BEASTS[e.k].size); pose(m, clock * 1.25, pl.mv * .95);
  g.position.x += Math.sin(ry) * q.seat * sz; g.position.z += Math.cos(ry) * q.seat * sz; g.position.y += (backOf(e.k) + m.body.position.y) * sz - .5; g.rotation.x = 0; g.body.position.y = .8; g.body.rotation.x = .1;
  g.legs.forEach((l, i) => { l.rotation.x = -.95; l.rotation.z = i ? .62 : -.62; l.position.y = .82; g.shin[i].rotation.x = .85; g.foot[i].rotation.x = -.15; }); g.body.rotation.y = 0; g.chest.rotation.set(.04, 0, 0); g.arms.forEach((a, i) => { if (pl.torch.visible && !i) return; bendArm(g, i, -.45 + Math.sin(clock * 11) * .06 * pl.mv, -.75); a.rotation.z = i ? -.12 : .12; });
}

// ---- 화면: 신뢰 막대, 단추, 마을 창
const petMode = () => sail ? (shoreSpot() ? 'land' : '') : ride ? 'off' : tameTarget() ? 'feed' : canRide() && !ghost && !fish && !pl.act ? 'on' : '';
function petButton() { ({ land, off: rideToggle, on: rideToggle, feed })[petMode()]?.(); }
addEventListener('keydown', e => { if (e.repeat || e.target.matches('input,textarea') || e.ctrlKey || e.metaKey || e.altKey || !playing || paused) return; if (e.code === 'KeyH') feed(); else if (e.code === 'KeyX') rideToggle(); });
function petHud() {
  if (!S || !playing) { $('trust').hidden = true; return; } const m = petMode(), B = $('petb'); if (B.dataset.m !== m) { B.dataset.m = m; B.hidden = !m; B.innerHTML = { feed: '먹이<br>주기', on: '타기', off: '내리기', land: '배에서<br>내리기' }[m] || ''; } B.classList.toggle('wait', m === 'feed' && tossT > 0);
  let e = null; for (const o of beasts) if (PETS[o.k] && !o.dead && !o.gone && (o.trust > 0 || o.calm > 0) && dist(o, pl) < 16 && (!e || dist(o, pl) < dist(e, pl))) e = o; if (!e && m === 'feed') e = tameTarget(); $('trust').hidden = !e; if (!e) return;
  const [x, y, ok] = scr(e.x, height(e.x, e.z) + (e.k === 'tower' || e.k === 'calf' ? 7 : e.k === 'neck' ? 3.7 : 3), e.z), need = PETS[e.k].need, n = e.trust || 0; if (!ok || x < 0 || x > innerWidth || y < 0 || y > innerHeight) { $('trust').hidden = true; return; } const t = `${BEASTS[e.k].n} 신뢰 ${n}/${need}`; if ($('trust').dataset.t !== t) { $('trust').dataset.t = t; $('trust').firstElementChild.textContent = t; $('trust').querySelector('i').style.width = n / need * 100 + '%'; }
  $('trust').style.transform = `translate(${clamp(x, 64, innerWidth - 64)}px,${Math.max(y, 40)}px) translate(-50%,-100%)`;
}
function petCard(p, n, out) { const on = n === S.pet, room = resting() < penCount() * PEN_ROOM; return `<div class="folk"><div class="pet">${img('p_' + p.k)}<span><b>${esc(p.n)}</b> ${BEASTS[p.k].n} ${p.lv}레벨<br>${on ? '함께 다니는 중입니다.' : out ? '빈 우리가 없어 마을을 서성입니다.' : '우리에서 쉬고 있습니다.'} ${PETS[p.k].d}${PETS[p.k].ride ? ` 타면 걷기보다 ${(PETS[p.k].ride / 6.2).toFixed(1)}배 빠릅니다.` : ''}</span></div><div>${on ? `<button data-a="pet:rest:${n}" ${room ? '' : 'disabled'}>${room ? '우리에서 쉬기' : penCount() ? '우리가 가득 참' : '쉴 우리가 없음'}</button>` : `<button data-a="pet:take:${n}">함께 가기</button>`}<button data-a="pet:free:${n}">놓아주기</button></div></div>`; }
function petPanel() {
  let i = 0;
  return `<h3>동료 <small>${S.pets.length} / ${petRoom()}</small></h3>${S.pets.map((p, n) => petCard(p, n, n !== S.pet && i++ >= penCount() * PEN_ROOM)).join('') || '<p>아직 동료가 없습니다. 초롱목이나 뿔바람이처럼 순한 생물은 물때열매를, 칼깃이처럼 사나운 생물은 지치게 한 뒤 생고기를 던져 주면 마음을 엽니다. 섬마다 다른 탈것이 삽니다.</p>'}
    <p class="mute">우리가 없으면 동료를 한 마리만 둘 수 있습니다. 우리 하나에 한 마리씩 쉽니다.${S.pets.some(p => PETS[p.k].ride) && !S.gear.saddle ? ' 작업대에서 안장을 만들면 등에 탈 수 있습니다.' : ''}</p>`;
}
function petClick(b, a, n) {
  const p = S.pets[n]; if (!p) return; if (a === 'free' && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = '한 번 더 누르면 놓아줍니다'; return true; } if (ride) dismount();
  if (a === 'take') { S.pet = n; Object.assign(mateOf(p), besidePlayer(), { stuck: 0 }); } else if (a === 'rest') { if (resting() >= penCount() * PEN_ROOM) return; S.pet = -1; const e = mateOf(p); if (dist(e, penOf(p)) > 14) Object.assign(e, penSpot(p, 3)); e.to = null; }
  else if (a === 'free') { const l = lead(); dropMate(p); S.pets.splice(n, 1); S.pet = S.pets.indexOf(l); toast(`${p.n}이(가) 들판으로 돌아갔습니다`); } save();
}
// 동료 그림: 아이템 그림을 찍는 화면을 빌려 쓴다
function petShot(k, sc, cm, r, out) {
  const g = makeBeast(k); if (k === 'horn') g.head.add(hornSail()); g.rotation.y = .75; sc.add(g); g.updateMatrixWorld(true); const q = new THREE.Box3().setFromObject(g).getBoundingSphere(new THREE.Sphere()), d = q.radius * 3.9; cm.position.set(q.center.x, q.center.y + d * .22, q.center.z + d); cm.lookAt(q.center); r.render(sc, cm); out['p_' + k] = r.domElement.toDataURL(); sc.remove(g);
}
