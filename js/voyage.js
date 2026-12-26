// 배 몰기와 새로운 땅의 목표. forge.js 다음, map.js 앞에 읽는다
ARMS.push('glaive');
RECIPES.push(
  { id: 'glaive', st: 'bench', need: { amber: 6, bluewood: 3, leather: 2, rope: 2 }, lv: ['hunt', 5], d: '호박석으로 벼린 가장 강한 창입니다. 급소도 잘 찌릅니다.' },
  { id: 'quilt', st: 'bench', need: { cotton: 12, leather: 2, rope: 2 }, d: '가죽옷 위에 덧입습니다. 추위에 더 강해지고 받는 피해가 15% 더 줄어듭니다.' },
  { id: 'charm', st: 'bench', need: { amber: 3, rope: 1, shell: 3 }, d: '기력이 40% 빨리 돌아옵니다.' },
  { id: 'melonsoup', st: 'fire', need: { melon: 2, herb: 1 }, d: '배부르고 따뜻하며 체력도 회복됩니다.' });
const EAST_QUEST = { land: () => S.seen.east, camp: () => S.blds.some(b => landAt(b.x) === 1 && BUILDS[b.k].sleep) };
QUESTS.push(
  { x: '물마루배 만들기', t: 'build', k: 'boat', c: 1, h: '바닷가에서 건축 단추를 누르고 배를 고르세요.' },
  { x: '새로운 땅에 닿기', t: 'land', c: 1, h: '배를 타고 북동쪽(지도의 오른쪽 위)으로 나아가세요. 해돋이땅이 있습니다.' },
  { x: '새 땅에 움막 짓기', t: 'camp', c: 1, h: '이엉움막이나 널집을 지으면 새 땅에서도 자고 다시 일어날 수 있습니다.' },
  { x: '호박석 캐기', t: 'get', k: 'amber', c: 6, h: '층층고원의 주황빛 호박바위를 곡괭이로 캐세요.' },
  { x: '돛등이 쓰러뜨리기', t: 'kill', k: 'sail', c: 1, h: '금물결벌에 삽니다. 먼저 건드리지 않으면 덤비지 않습니다.' },
  { x: '호박날창 만들기', t: 'make', k: 'glaive', c: 1, h: '작업대에서 호박석과 푸른등나무로 만드세요.' });
Object.assign(GRIP, { glaive: [.72, .35] });

const navigable = (x, z) => rel(x, z) < DRAFT;
// 배를 띄울 만한 가장 가까운 자리
function launchSpot() { for (let r = 3; r <= 13; r += 1) for (let i = 0; i < 16; i++) { const a = pl.dir + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .3927, x = Math.round((pl.x + Math.sin(a) * r) * 2) / 2, z = Math.round((pl.z + Math.cos(a) * r) * 2) / 2; if (!siteWhy('boat', x, z)) return { x, z }; } return waterSpot(); }
// 배에서 내려설 수 있는 가장 가까운 뭍
function shoreSpot() { if (!sail) return; for (const dry of [.1, -.5]) for (let r = 2; r <= 7.5; r += .5) for (let i = 0; i < 16; i++) { const a = sail.ry + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .3927, x = sail.x + Math.sin(a) * r, z = sail.z + Math.cos(a) * r; if (rel(x, z) > dry && !nearNodes(x, z, 1.8).some(n => NODES[n.k].col)) return { x, z }; } }
function board(b) {
  if (ride) dismount(); endFish(); pl.goal = pl.act = null; S.moor = { x: b.x, z: b.z, ry: b.ry }; sail = b; sailV = 0; pl.x = b.x; pl.z = b.z; pl.dir = b.ry; pl.mv = 0; openEast(); if (S.lit2 || S.seen.flat) openFlat(); if (S.lit3 || S.seen.rift) openRift(); if (S.lit4 || S.seen.ember) openAsh(); if (S.lit5 || S.seen.hub) openHub(); sfx('craft'); hold(); dirty = true;
  if (!S.seen.sail) { S.seen.sail = 1; toast(touch ? '화면을 끌면 그쪽으로 배가 나아갑니다. 새로운 땅은 북동쪽(오른쪽 위)에 있습니다' : 'WASD나 클릭으로 배를 몹니다. 새로운 땅은 북동쪽(오른쪽 위)에 있습니다', 1); }
}
function land() {
  const deck = tide > 0 && S.blds.find(o => o.k === 'stilt' && dist(o, sail) < 8), at = deck || shoreSpot(); if (!at) return pop(tide > 0 && landAt(sail.x) === 2 ? '물이 깊습니다. 언덕이나 기둥집, 둑 가까이 대세요' : '뭍에 더 가까이 대세요', 1); const b = sail; sail = null; sailV = 0; pl.goal = null; pl.dir = Math.atan2(at.x - b.x, at.z - b.z); pl.x = at.x; pl.z = at.z; burst(at.x, .2, at.z, 0xffffff, 10); sfx('cast');
  S.moor = { x: b.x, z: b.z, ry: b.ry }; const p = lead(); if (p) Object.assign(mateOf(p), besidePlayer(), { stuck: 0 });
  if (landAt(at.x) === 5) { S.land6 = { x: at.x, z: at.z }; if (!S.seen.hub) { S.seen.hub = 1; toast('가운데 섬, 한별섬에 닿았습니다', 1); sfx('quest'); } } else if (landAt(at.x) === 4) { S.land5 = { x: at.x, z: at.z }; if (!S.seen.ember) { S.seen.ember = 1; toast('다섯 번째 땅, 불숨섬에 닿았습니다', 1); sfx('quest'); } } else if (landAt(at.x) === 3) { S.land4 = { x: at.x, z: at.z }; if (!S.seen.rift) { S.seen.rift = 1; toast('네 번째 땅, 금간뫼에 닿았습니다', 1); sfx('quest'); } } else if (landAt(at.x) === 2) { if (!deck) S.land3 = { x: at.x, z: at.z }; if (!S.seen.flat) { S.seen.flat = 1; toast('세 번째 땅, 썰물벌에 닿았습니다', 1); sfx('quest'); } } else if (at.x > MID) { S.land = { x: at.x, z: at.z }; if (!S.seen.east) { S.seen.east = 1; toast('새로운 땅, 해돋이땅에 닿았습니다', 1); sfx('quest'); } } if (deck) climbUp(deck); dirty = true; save();
}
let fogT = 0, wake = 0;
// 바다의 경계를 넘으면 그 섬의 좌표로 옮긴다. 화면에서는 이어져 보인다
const LAMPS = ['', '', '해돋이등대', '썰물등대', '금빛등대', '불숨등대'];
function hop(x, z) {
  const p = ringOf(x, z, landAt(pl.x)), L = cellOf(p.x, p.z), q = toLand(p.x, p.z), dx = q.x - x, dz = q.z - z; if (L === landAt(pl.x) && !dx) return false;
  [null, openEast, openFlat, openRift, openAsh, openHub][L]?.(); for (const o of [pl, sail, camAt, pl.goal?.type === 'go' ? pl.goal : null, ride, lead() && mates.get(lead())]) if (o && o !== pl && Math.hypot(o.x - pl.x, o.z - pl.z) < 60) { o.x += dx; o.z += dz; }
  pl.x += dx; pl.z += dz; if (pl.ox != null) { pl.ox += dx; pl.oz += dz; } cam.position.x += dx; cam.position.z += dz; nodeAt = null; return true;
}
// 이웃 섬의 땅은 지금 바다의 좌표에 맞추어 둥근 자리에 놓고, 다른 섬의 풀과 건물은 감춘다
let ringAt = -1;
function ringDraw() {
  const L = landAt(camAt.x); water.material.uniforms.off.value.set(RP[L].x - LAND_X[L], RP[L].z); water.material.uniforms.es.value = L === 5 && hubOpen ? SIZE / LAND_S[5] : 1; if (L === 5 && hubOpen) { const u = water.material.uniforms; u.tE.value = hubDepth; u.ex.value = HUB.x / SIZE; u.east.value = 1; }
  lands.forEach((m, i) => { m.position.set(LAND_X[L] + (i === L ? 0 : RP[i].x - RP[L].x), 0, i === L ? 0 : RP[i].z - RP[L].z); }); for (const t of turf) t.m.visible = landAt(t.x) === L; for (const [b, g] of bMesh) if (landAt(b.x) !== L) { g.visible = false; g.away = 1; } else if (g.away) { g.visible = true; g.away = 0; } ringAt = L;
}
function sailStep(m, dt) {
  const b = sail, g = pl.goal; fogT -= dt; if (!m && g) { const d = dist(g, b); if (d < 1.6) pl.goal = null; else m = { x: (g.x - b.x) / d, z: (g.z - b.z) / d }; }
  let push = 0; if (m) { const l = Math.min(1, Math.hypot(m.x, m.z)), q = Math.atan2(m.x, m.z) - b.ry, a = Math.atan2(Math.sin(q), Math.cos(q)); b.ry += clamp(a, -2 * dt, 2 * dt); push = l * Math.max(0, Math.cos(a)); }
  sailV = lerp(sailV, push * 13, Math.min(1, dt * (push ? .9 : 1.6)));
  hop(b.x, b.z); const sx = Math.sin(b.ry), sz = Math.cos(b.ry), x = b.x + sx * sailV * dt, z = b.z + sz * sailV * dt, p0 = ringOf(b.x, b.z), p = { x: p0.x + x - b.x, z: p0.z + z - b.z }, o = ownerOf(p.x, p.z), far = Math.hypot(p.x, p.z), shut = !OPENED[o]() && OPENED[ownerOf(p0.x, p0.z)]();
  if (shut || far > RIM_R && far > Math.hypot(p0.x, p0.z)) { sailV = 0; pl.goal = null; if (fogT <= 0) { fogT = 6; toast(shut ? `짙은 안개에 막혔습니다. ${LAMPS[o]}를 밝히면 ${o === 5 ? '가운데 바다가' : '이쪽 뱃길이'} 열립니다` : '짙은 안개에 막혀 더 나아갈 수 없습니다'); } }
  else if (navigable(x, z) && navigable(x + sx * 1.8, z + sz * 1.8)) { b.x = x; b.z = z; } else { sailV = 0; if (g && rel(g.x, g.z) > -.6 && shoreSpot()) return land(); if (g && Math.abs(Math.sin(Math.atan2(g.x - b.x, g.z - b.z) - b.ry)) < .1) pl.goal = null; }
  pl.x = b.x; pl.z = b.z; pl.dir = b.ry; if ((wake -= dt) < 0 && sailV > 3) { wake = .09; burst(b.x - sx * 2.6, seaAt(b.x, b.z) + .05, b.z - sz * 2.6, 0xe6fbf6, 1); }
}
// ---- 배를 댄 자리: 걸어서 올라탈 수 있는 물가인지 잔잔한 바다의 높이로 따진다
const stands = (x, z) => height(x, z) > -.7 && !isPool(x, z);
// 그 자리가 외딴 바위가 아니라 섬의 땅과 이어져 있는가
function mainland(x, z) {
  const seen = new Set(), todo = [[Math.round(x / 2), Math.round(z / 2)]]; let n = 0; while (todo.length && n < 160) { const [a, b] = todo.pop(), k = a * 4096 + b; if (seen.has(k)) continue; seen.add(k); if (!stands(a * 2, b * 2) && n) continue; n++; todo.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } return n >= 160;
}
function boardable(x, z) {
  if (!(height(x, z) < DRAFT) || isLake(x, z) || isPool(x, z)) return false; const R = BUILDS.boat.r + 1; for (let r = 1.5; r <= R; r += .5) for (let i = 0; i < 16; i++) { const u = x + Math.sin(i * .3927) * r, w = z + Math.cos(i * .3927) * r; if (height(u, w) > -.5 && !nearNodes(u, w, 1.8).some(n => NODES[n.k].col) && mainland(u, w)) return true; } return false;
}
// 가장 가까운 배 댈 자리. 뱃머리 쪽 물이 트인 곳만 고른다
function moorSpot(p) {
  const L = landAt(p.x); for (let r = 0; r < 260; r += r < 12 ? 1 : 2) { const m = r ? Math.min(96, Math.max(12, Math.round(r * 2))) : 1; for (let i = 0; i < m; i++) { const a = i / m * 6.283, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, h = height(x, z); if (landAt(x) !== L || h > DRAFT - .1 || h < -2.4 || !boardable(x, z)) continue; const o = [...Array(12).keys()].find(k => height(x + Math.sin(k * .5236) * 5, z + Math.cos(k * .5236) * 5) < h - .2 && height(x + Math.sin(k * .5236) * 2, z + Math.cos(k * .5236) * 2) < DRAFT); if (o !== undefined) return { x, z, ry: o * .5236 }; } }
}
const calmSea = () => !doomOn && !iced() && Math.abs(tide) < .02;
// 홍수에 떠밀렸거나 탈 수 없는 곳에 놓인 배는, 물이 잔잔해지면 마지막으로 댄 자리나 가까운 물가로 돌아온다
let moorT = 0, moorOk = '';
function moorStep(dt) {
  if ((moorT -= dt) > 0) return; moorT = 1; const b = mine(); if (!b || sail || !calmSea()) return; const key = b.x + ',' + b.z; if (key === moorOk) return;
  if (!boardable(b.x, b.z)) { const m = S.moor, ok = m && landAt(m.x) === landAt(b.x) && boardable(m.x, m.z), w = ok ? m : moorSpot(m && landAt(m.x) === landAt(b.x) ? m : b); if (!w) { moorOk = key; return; } Object.assign(b, { x: w.x, z: w.z, ry: w.ry || 0 }); if (landAt(pl.x) === landAt(b.x)) toast(`떠내려간 배를 물가에 다시 대었습니다. 배는 ${wayTo(b)}에 있습니다`, 1); dirty = true; }
  S.moor = { x: b.x, z: b.z, ry: b.ry }; moorOk = b.x + ',' + b.z;
}
const wayTo = b => { const d = Math.round(dist(b, pl)); return d < 8 ? '바로 곁' : `${['남', '남동', '동', '북동', '북', '북서', '서', '남서'][Math.round(Math.atan2(b.x - pl.x, b.z - pl.z) / .7854 + 8) % 8]}쪽 ${d}걸음 거리`; };
// 배가 다른 섬에 있거나 멀리 있을 때, 지금 있는 섬의 가장 가까운 물가로 부른다
const callWhy = () => sail ? '배에 타고 있습니다' : doomOn ? '바다가 거칠어 부를 수 없습니다' : iced() ? '배가 얼음에 갇혀 있습니다' : !calmSea() ? '바다가 잔잔해지면 부를 수 있습니다' : landAt(mine().x) === landAt(pl.x) && dist(mine(), pl) < 12 ? '배가 곁에 있습니다' : '';
function callBoat() {
  const b = mine(); if (!b || callWhy()) return; const w = moorSpot(pl); if (!w) return pop('배를 댈 물가가 없습니다', 1); Object.assign(b, w); S.moor = { ...w }; moorOk = ''; sheet(null); toast(`배가 물가로 왔습니다. ${wayTo(b)}에 있습니다`, 1); sfx('craft'); dirty = true; save();
}
// 배 위와 김서린 샘에서 달라지는 것
function landStep(dt) { if (!sail && isPool(pl.x, pl.z) && height(pl.x, pl.z) < .1) { S.warm = Math.min(100, S.warm + dt * 9); S.hp = Math.min(100, S.hp + dt * 2); if (!S.seen.spring) { S.seen.spring = 1; toast('따뜻한 샘물이 몸을 녹이고 상처를 아물게 합니다', 1); } } }
const steam = [];
function boatDraw(dt) {
  sailZoom = lerp(sailZoom, sail && playing ? 1 : 0, Math.min(1, dt * 1.5)); const b = mine(), m = b && bMesh.get(b); if (m) { const v = b === sail ? sailV / 13 : 0; m.position.set(b.x, seaAt(b.x, b.z) + Math.sin(clock * 1.3) * .07, b.z); m.rotation.set(Math.sin(clock * 1.1) * .025 - v * .04, b.ry, Math.sin(clock * .9 + 1) * .04, 'YXZ'); }
  const p = lead(), e = p && mates.get(p); if (e && sail) { e.mesh.visible = false; Object.assign(e, { x: pl.x, z: pl.z, stuck: 0 }); }
  if (sail && playing) { const g = pl.mesh, s0 = Math.sin(b.ry), c0 = Math.cos(b.ry); pose(g, clock, 0); g.position.set(b.x - s0 * 1.75, seaAt(b.x, b.z) + .7 + Math.sin(clock * 1.3) * .07, b.z - c0 * 1.75); g.rotation.set(0, b.ry, 0); g.arms[1].rotation.x = -.7; g.arms[0].rotation.x = -.35; }
  if (eastOpen && !steam.length) for (let i = 0; i < 9; i++) { const q = glow(0xffffff, 3, .16); q.material.blending = THREE.NormalBlending; q.off = i / 9; scene.add(q); steam.push(q); }
  for (const [i, q] of steam.entries()) { const t = (clock * (still ? .02 : .09) + q.off) % 1, a = i * 2.4; q.visible = landAt(pl.x) === 1; q.position.set(EAST.x + POOL.x + Math.cos(a) * (1 + i * .45), t * 4.5, POOL.z + Math.sin(a) * (1 + i * .45)); q.scale.setScalar(2 + t * 3); q.material.opacity = Math.sin(t * 3.14) * .2; }
}
// 쓰러진 뒤 깨어날 곳: 같은 땅의 집이나 모닥불, 새 땅에서는 배를 댄 곳. 바다에서 쓰러지면 배는 떠난 곳으로 돌아간다
function wakeSpot() {
  if (sail) { Object.assign(sail, S.moor || {}); pl.x = sail.x; sail = null; sailV = 0; } const e = landAt(pl.x), here = S.blds.filter(b => landAt(b.x) === e && !drowned(b)), h = here.filter(b => BUILDS[b.k].sleep).pop() || here.find(b => b.k === 'fire'); return h?.k === 'home' ? HOME.front(h) : h ? { x: h.x, z: h.z + 3 } : [spawn, S.land, tide > .5 ? { x: FLAT.x + KNOLLS[0][0], z: KNOLLS[0][1] } : S.land3, S.land4, S.land5, S.land6 || HUB_SHORE][e] || spawn;
}
function tidySea(o) { for (const k of ['moor', 'land', 'land6']) if (!(Number.isFinite(o[k]?.x) && Number.isFinite(o[k]?.z))) delete o[k]; let seen = 0; o.blds = o.blds.filter(b => b.k !== 'boat' || !seen++); return o; }
