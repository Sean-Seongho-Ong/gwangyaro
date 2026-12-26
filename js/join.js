// 하나의 땅: 다섯 등대를 밝힌 뒤 사흘 동안 바다가 빠지고 여섯 섬이 이어진다. 땅 모양은 bed.js. cave.js 다음, map.js 앞에 읽는다
// 저장 기록에 새로 남기는 것은 한 번 본 이야기(S.seen)뿐이다. 솟은 정도는 S.frost에서 셈한다
const RISE_LEN = ICE_WAIT, riseOf = d => d && d.frost >= 0 ? Math.floor(clamp((d.t - (d.frost - RISE_LEN)) / (RISE_LEN * .97), 0, 1) * 80) / 80 : 0, oneLand = () => riseK === 1;
{ const g0 = growLawn; growLawn = (...a) => flat0(() => g0(...a)); }
function setRise(k) {
  if (k === riseK) return; const was = joined; riseK = k; joined = k > 0; bedDirty = true; nodeAt = null; ringSeen = ''; bigLand = null; icy.t = -1;
  if (joined && !was) { openEast(); openFlat(); openRift(); openAsh(); openHub(); bedGrid(); ring0 = null; } if (!joined) clearBed();
}
// 솟는 동안과 그 뒤로는 썰물벌의 홍수가 오지 않는다. 별돌이 떨어진 뒤의 홍수는 star.js가 정한다
{ const c0 = calmTide; calmTide = i => { const p = PERILS.flood, at = S.deluge + i * p.every; return S.frost >= 0 && at + p.warn + p.on + p.after > S.frost - RISE_LEN || c0(i); }; }

// ---- 이웃한 좌표의 생물을 지금 좌표로 옮겨 온다. 그래서 경계를 넘어도 쫓고 쫓긴다
function herd() {
  const L = landAt(pl.x), P = ringOf(pl.x, pl.z, L); for (const e of beasts) { if (e.gone || e.dead || e.giant) continue; const M = landAt(e.x), p = ringOf(e.x, e.z, M); let N = -1; if (M !== L && Math.hypot(p.x - P.x, p.z - P.z) < 52) N = L; else if (Math.hypot(p.x - P.x, p.z - P.z) > 62) { const c = cellOf(p.x, p.z); if (c !== M) N = c; } if (N < 0) continue;
    const x = p.x - RP[N].x + LAND_X[N], z = p.z - RP[N].z; if (landAt(x) !== N) continue; const dx = x - e.x, dz = z - e.z; e.x = x; e.z = z; e.hx += dx; e.hz += dz; if (e.ax != null) { e.ax += dx; e.az += dz; } }
}
{ const h0 = hop; hop = (x, z) => { const r = h0(x, z); if (r && joined) { herd(); ringSeen = ''; } return r; }; }
// 솟은 땅에 사는 생물. 섬에서 건너온 무리다
const BEDLIFE = { slate: 4, neck: 5, horn: 3, ramhorn: 3, gale: 4, crab: 5, dart: 3, crack: 3, fang: 3 };
for (const k in BEDLIFE) for (let i = 0; i < BEDLIFE[k]; i++) { const e = { kind: 'beast', k, bed: 1, mesh: makeBeast(k), x: HUB.x, z: 0, hx: HUB.x, hz: 0, hp: BEASTS[k].hp, st: 'idle', t: 1, dir: 0, mv: 0, mad: 0, dead: 0, hurt: 0, gone: 1e12 }; if (k === 'horn') e.mesh.head.add(hornSail()); e.mesh.visible = false; scene.add(e.mesh); beasts.push(e); }
function bedSpot(far = 40, room = 20) { for (let i = 0; i < 400; i++) { const a = Math.random() * 6.283, r = 60 + Math.sqrt(Math.random()) * 350, X = Math.cos(a) * r, Z = Math.sin(a) * r, h = bedAt(X, Z); if (h < .55 || h > 4 || SITES.some(s => Math.hypot(X - s.x, Z - s.z) < 12)) continue; const p = toLand(X, Z); if (onBed(p.x, p.z) && ringDist(p, pl) > far && !S.blds.some(b => ringDist(b, p) < room)) return p; } }
{ const p0 = place; place = e => { if (!e.bed) return p0(e); const p = S && riseK === 1 ? bedSpot() : null; Object.assign(e, { hp: BEASTS[e.k].hp, dead: 0, st: 'idle', t: Math.random() * 3, dir: Math.random() * 6.28, mv: 0, mad: 0, hurt: 0, on: 0, gone: p ? 0 : S && riseK === 1 ? S.t + 20 : 1e12 }); if (p) { e.x = e.hx = p.x; e.z = e.hz = p.z; } e.mesh.visible = !!p; e.mesh.rotation.z = 0; }; }

// ---- 매 순간
const bedNodes = nodes.filter(n => n.bed); let jFor = null, jT = 0, herdT = 0, jWas = 0, lastWarn = 0;
function bedTick() { const up = riseK === 1; for (const n of bedNodes) { const want = up && !(n.back > S.t); if (want !== n.hp > 0) { if (want) n.y = height(n.x, n.z); n.hp = want ? S.nodes[n.id]?.[0] || NODES[n.k].hp : 0; if (want) { n.back = 0; n.grow = 1; } nodeAt = null; } } if (up) for (const e of beasts) if (e.bed && e.gone === 1e12) place(e); }
const SITE_TALE = {
  oldlight: ['가라앉은 등대', '따개비가 뒤덮은 돌탑입니다. 문틀에 새긴 글이 남아 있습니다. "백 년 전, 우리도 다섯 불을 밝혔다. 바다가 물러나고 땅이 하나가 되었을 때 별돌이 떨어졌다. 깊이 판 굴과 높은 산등성이에 든 이들이 아침을 보았다." 탑 밑의 돌상자에서 쇠붙이를 찾았습니다.', { iron: 4, ember: 2 }],
  whale: ['바다짐승의 뼈', '집보다 큰 뼈가 마른 바닥에 누워 있습니다. 갈빗대 사이로 바람이 지나갑니다. 단단한 뼈는 쓸모가 많겠습니다.', { bone: 3 }],
  hulk: ['난파선', '오래전 이 바다를 건너던 배입니다. 선창에 마른 밧줄과 솜이 남아 있습니다.', { rope: 2, cotton: 4 }] };
function joinStep(dt) {
  if (jFor !== S) { jFor = S; jWas = riseOf(S); jT = 0; }
  setRise(riseOf(S)); if (!joined) return; if ((jT -= dt) < 0) { jT = 1; bedTick(); }
  if ((herdT -= dt) < 0) { herdT = .5; herd(); }
  if (sail && riseK > .5) { sail = null; sailV = 0; const p = shoreNear(pl.x, pl.z); if (p) { pl.x = p.x; pl.z = p.z; } S.moor = null; pl.goal = null; toast('바다가 얕아져 배가 바닥에 닿았습니다. 이제 걸어서 갈 수 있습니다'); dirty = true; }
  if (!sail && !pl.under && !pl.climb) { hop(pl.x, pl.z); const L = landAt(pl.x); if (!onBed(pl.x, pl.z) && height(pl.x, pl.z) > .5) reached(L); }
  // 물이 빠지는 사이 깊은 곳에 서 있게 되지는 않지만, 못 한가운데라면 뭍으로 옮긴다
  if (jWas < .5 && riseK >= .5) toast('물 밑의 산등성이가 드러났습니다. 섬과 섬 사이가 이어지기 시작합니다'); 
  if (riseK === 1 && !S.seen.oneland && !doomOn && !pl.under && !sail) { S.seen.oneland = 1; dirty = true; sfx('quest'); tale('여섯 섬이 하나의 땅이 되었습니다', '다섯 등대의 빛에 이끌려 별돌이 가까워지자, 바다가 물러나고 바다 밑이 솟아올랐습니다. 이제 배 없이 걸어서 어디로든 갈 수 있습니다. 새 땅에는 마른 산호숲과 소금벌, 쇳돌이 묻힌 바다등뼈가 있고, 가라앉아 있던 옛 등대도 드러났습니다. 큰 지도에서 찾아보세요. 산등성이는 뒷날 물과 독을 피할 자리가 되고, 낮은 바닥은 가장 먼저 잠깁니다. 땅이 이어지자 거대한 생물들도 걸어 나왔습니다. 밤에 우는 소리가 들리면 조심하세요.'); }
  jWas = riseK;
  if (riseK === 1) for (const n of bedNodes) { if (n.id > bedNodes[0].id + SITES.length) break; const t = SITE_TALE[n.k]; if (!t || n.L !== landAt(pl.x) || dist(n, pl) > 7) continue; const s = SITES[n.id - bedNodes[0].id], key = 'site' + (n.id - bedNodes[0].id); if (!s || S.seen[key] || doomOn) continue; S.seen[key] = 1; const first = !SITES.some((o, i) => o.k === n.k && S.seen['site' + i] && i !== n.id - bedNodes[0].id); for (const [k, c] of Object.entries(t[2])) give(k, c); if (first) tale(s.n, t[1]); else toast(`${s.n}에 닿았습니다`, 1); sfx('quest'); dirty = true; break; }
}
{ const p0 = perilStep; perilStep = dt => { joinStep(dt); p0(dt); }; const l0 = load; load = d => { riseK = 0; joined = false; setRise(riseOf(d)); if (!joined) clearBed(); l0(d); bedTick(); refreshNodes(pl.x, pl.z); };
  const b0 = board; board = b => riseK > .5 ? pop('바다가 물러나 배를 띄울 수 없습니다. 걸어서 갈 수 있습니다', 1) : b0(b); const m0 = moorStep; moorStep = dt => { if (riseK <= .5) m0(dt); };
  const s0 = siteWhy; siteWhy = (k, x, z, self) => { if (joined) { if (k === 'boat' && riseK > .4) return '바다가 물러나 배를 띄울 수 없습니다'; if (onBed(x, z)) { if (riseK < 1) return '땅이 아직 솟고 있습니다'; const p = ringOf(x, z), L = landAt(x), r = k === 'home' || k === 'cave' ? 12 : BUILDS[k].r + 2; for (let i = 0; i < 8; i++) if (cellOf(p.x + Math.cos(i * .785) * r, p.z + Math.sin(i * .785) * r) !== L) return '땅의 이음매라 지을 수 없습니다. 몇 걸음 옮겨 주세요'; } } return s0(k, x, z, self); }; }
// 통발은 물이 빠지면 쉰다
const dryTrap = b => b.k === 'trap' && joined && height(b.x, b.z) > -.2;

// ---- 그리기: 솟은 땅은 가까운 조각만 만들어 둔다
const seabed = new THREE.Group(); seabed.visible = false; scene.add(seabed);
const BCH = 48, BCN = 16, chunksB = new Map(); let bedDirty = false, bedMat = null, bitGeo = null, chunkQ = [], ringSeen = '';
function clearBed() { for (const c of chunksB.values()) { seabed.remove(c.g); c.m.geometry.dispose(); for (const o of c.bits) o.dispose(); } chunksB.clear(); seabed.visible = false; }
const joinY = (X, Z) => { const p = toLand(X, Z), h = height0(p.x, p.z); return [joinH(h, p.x, p.z), h, p]; };
function chunkY(c) { // 높이와 빛 받는 방향만 다시 셈한다
  const W = BCN + 1, V = BCN + 3, H = new Float32Array(V * V), P = c.m.geometry.attributes.position, N = c.m.geometry.attributes.normal; let any = false;
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const o = j * V + i; H[o] = c.w[o] > 0 ? Math.max(c.h[o], lerp(c.h[o], lerp(-7, c.b[o], riseK), c.w[o])) : c.h[o]; }
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const o = (j + 1) * V + i + 1, q = j * W + i, y = H[o], up = y > c.h[o] + .03; any = any || up; const by = up || [-V - 1, -V, 1 - V, -1, 1, V - 1, V, V + 1].some(k => H[o + k] > c.h[o + k] + .03); P.setY(q, up ? y : c.h[o] - (by ? .12 : 1.5)); const a = (H[o - 1] - H[o + 1]) / (2 * BC), b = (H[o - V] - H[o + V]) / (2 * BC), l = Math.hypot(a, 1, b); N.setXYZ(q, a / l, 1 / l, b / l); }
  P.needsUpdate = N.needsUpdate = true; c.k = riseK; c.m.visible = any; if (riseK === 1 && !c.bits.length && any) chunkBits(c);
}
function makeChunk(ci, cj) {
  const W = BCN + 1, V = BCN + 3, x0 = ci * BCH, z0 = cj * BCH, c = { ci, cj, bits: [], h: new Float32Array(V * V), b: new Float32Array(V * V), w: new Float32Array(V * V), k: -1 }, P = new Float32Array(W * W * 3), C = new Float32Array(W * W * 3), U = new Float32Array(W * W * 2), idx = [];
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const X = x0 + (i - 1) * BC, Z = z0 + (j - 1) * BC, p = toLand(X, Z), o = j * V + i, h = c.h[o] = height0(p.x, p.z); c.b[o] = bedAt(X, Z); c.w[o] = h >= .35 ? 0 : smooth(.35, -.7, h) * bedMask(p.x, p.z, landAt(p.x)); }
  const rock = lin(0x5d666c), wet = lin(0x7a735f); for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const q = j * W + i, o = (j + 1) * V + i + 1, X = x0 + i * BC, Z = z0 + j * BC, w = c.w[o], b = w > 0 ? Math.max(c.h[o], lerp(c.h[o], c.b[o], w)) : c.h[o]; P[q * 3] = X; P[q * 3 + 2] = Z; U[q * 2] = X / 230; U[q * 2 + 1] = -Z / 230;
    const s = (c.b[o - 1] - c.b[o + 1]) ** 2 + (c.b[o - V] - c.b[o + V]) ** 2; let col = lin(GROUND[bedBiome(X, Z, b)]); if (w < .95) { const p = toLand(X, Z); col = mix3(lin(GROUND[biome0(p.x, p.z, .9)] ?? 0xb8a988), col, smooth(.25, .95, w)); } const v = .8 + fbm(X * .07, Z * .07) * .42; col = col.map(t => t * v); col = mix3(col, rock, smooth(2, 7, s) * .7); col = mix3(col, wet, smooth(.8, .1, b) * .5); C.set(col, q * 3); }
  for (let j = 0; j < BCN; j++) for (let i = 0; i < BCN; i++) { const a = j * W + i; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(W * W * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(V3(x0 + BCH / 2, 0, z0 + BCH / 2), BCH * .78);
  c.g = new THREE.Group(); c.m = new THREE.Mesh(g, bedMat = bedMat || lands[0].material); c.m.receiveShadow = true; c.g.add(c.m); chunkY(c); seabed.add(c.g); return c;
}
const BITS = { coralwood: ['coralbit', .5], saltpan: ['crust', .3], seabed: ['kelp', .3], reefridge: ['crust', .05] };
function chunkBits(c) {
  bitGeo = bitGeo || Object.fromEntries(['coralbit', 'crust', 'kelp'].map(k => { const g = merge(DECOR[k]); g.boundingSphere = new THREE.Sphere(V3(BCH / 2, 2, BCH / 2), BCH * .8); return [k, g]; })); const r = rng(9001 + c.ci * 97 + c.cj * 1013), l = { coralbit: [], crust: [], kelp: [] };
  for (let i = 0; i < (lite ? 90 : touch ? 190 : 260); i++) { const a = r() * BCH, b = r() * BCH, q = r(), s = .7 + r() * .7, t = r() * 6.28, X = c.ci * BCH + a, Z = c.cj * BCH + b, [y, h] = joinY(X, Z); if (y < .4 || y < h + .3) continue; const m = BITS[bedBiome(X, Z, y)]; if (m && q < m[1]) l[m[0]].push([a, y, b, s, t]); }
  for (const k in l) if (l[k].length) { const m = new THREE.InstancedMesh(bitGeo[k], k === 'kelp' ? BLADE_N : MAT, l[k].length); l[k].forEach(([x, y, z, s, t], i) => m.setMatrixAt(i, mat4.compose(V3(x, y - .04, z), qt.setFromEuler(eul.set(0, t, 0)), V3(s, s, s)))); m.position.set(c.ci * BCH, 0, c.cj * BCH); m.frustumCulled = true; m.receiveShadow = true; c.g.add(m); c.bits.push(m); }
}
// 물깊이 그림: 이어진 바다 전체를 한 장에 담는다. 섬의 높이는 처음 한 번만 나누어 셈한다
let ring0 = null, ringRow = 0, ringTex = null; const RW = BN;
function ringFill() {
  if (!ring0) { ring0 = { h: new Float32Array(RW * RW), w: new Float32Array(RW * RW) }; ringRow = 0; }
  if (ringRow < RW) { for (let n = 0; n < 9 && ringRow < RW; n++, ringRow++) for (let i = 0; i < RW; i++) { const p = toLand((i + .5 - RW / 2) * BC, (ringRow + .5 - RW / 2) * BC), h = height0(p.x, p.z), o = ringRow * RW + i; ring0.h[o] = h; ring0.w[o] = h >= .35 ? 0 : smooth(.35, -.7, h) * bedMask(p.x, p.z, landAt(p.x)); } if (ringRow < RW) return; }
  else if (!bedDirty) return; bedDirty = false; bigLand = null;
  if (!ringTex) { ringTex = new THREE.DataTexture(new Uint8Array(RW * RW * 4), RW, RW, THREE.RGBAFormat); ringTex.magFilter = ringTex.minFilter = THREE.LinearFilter; } const d = ringTex.image.data; for (let o = 0; o < RW * RW; o++) { const h = ringH(o); d[o * 4] = clamp(-h / 6 * 255, 0, 255); d[o * 4 + 1] = clamp(h / 6 * 255, 0, 255); d[o * 4 + 3] = 255; } ringTex.needsUpdate = true; water.material.uniforms.tO.value = ringTex;
}
const ringH = o => { const h = ring0.h[o], w = ring0.w[o]; if (!(w > 0)) return h; const g = bedGrid(), i = o % RW, j = (o - i) / RW, q = j * (BN + 1) + i; return Math.max(h, lerp(h, lerp(-7, (g[q] + g[q + 1] + g[q + BN + 1] + g[q + BN + 2]) / 4, riseK), w)); };
// 지도에 겹칠 솟은 땅
let bigLand = null; function landMap() {
  if (bigLand || !ring0 || ringRow < RW) return bigLand; const c = document.createElement('canvas'), g = c.getContext('2d'), d = g.createImageData(RW, RW), col = {}, sand = new THREE.Color(); c.width = c.height = RW; const hs = new Float32Array(RW * RW); for (let o = 0; o < RW * RW; o++) hs[o] = ringH(o);
  for (let o = 0; o < RW * RW; o++) { const h = hs[o], w = ring0.w[o]; if (!(w > 0) || h <= ring0.h[o] + .03 || h < -3) continue; const i = o % RW, X = (i + .5 - RW / 2) * BC, Z = ((o - i) / RW + .5 - RW / 2) * BC, b = bedBiome(X, Z, h); sand.setHex(h < 0 ? h < -1 ? 0x3f8f9a : 0x86c4c0 : GROUND[b]); const s = h < 0 ? 1 : .94 + clamp((h - (hs[o + RW + 1] ?? h)) * -.12, -.22, .2), k = o * 4; d.data[k] = sand.r * 255 * s; d.data[k + 1] = sand.g * 255 * s; d.data[k + 2] = sand.b * 255 * s; d.data[k + 3] = 255 * Math.min(1, w * 1.6) * (h < 0 ? smooth(-3, -1, h) : 1); }
  g.putImageData(d, 0, 0); return bigLand = c;
}
{ const r0 = ringDraw; ringDraw = () => {
  water.material.uniforms.one.value = joined && ringTex && ringRow >= RW ? 1 : 0; seabed.visible = joined && !pl.under; if (!joined) return r0();
  ringFill(); const L = landAt(camAt.x), P = ringOf(camAt.x, camAt.z, L), ox = LAND_X[L] - RP[L].x, oz = -RP[L].z; seabed.position.set(ox, 0, oz);
  // 가까운 땅 조각을 한 번에 하나씩 만든다
  const ci = Math.floor(P.x / BCH), cj = Math.floor(P.z / BCH); let best = null, m = 1e9, made = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = ci + i, b = cj + j, c = chunksB.get(a + ',' + b); if (c && c.k === riseK) continue; const d = Math.hypot((a + .5) * BCH - P.x, (b + .5) * BCH - P.z - -14); if (d < m && Math.hypot(a * BCH, b * BCH) < 560) { m = d; best = [a, b, c]; } }
  while (best && (made++ < 1 || chunksB.size < 9 && made < 9)) { const [a, b, c] = best; if (c) chunkY(c); else chunksB.set(a + ',' + b, makeChunk(a, b)); if (chunksB.size >= 9) break; best = null; m = 1e9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (!chunksB.has(ci + i + ',' + (cj + j))) { best = [ci + i, cj + j]; } }
  if (chunksB.size > 36) for (const [k, c] of chunksB) if (Math.max(Math.abs(c.ci - ci), Math.abs(c.cj - cj)) > 3) { seabed.remove(c.g); c.m.geometry.dispose(); for (const o of c.bits) o.dispose(); chunksB.delete(k); }
  // 이웃 섬의 땅과 풀, 건물을 이어지는 자리에 놓는다
  const key = L + ',' + Math.round(camAt.x / 14) + ',' + Math.round(camAt.z / 14) + ',' + bMesh.size; if (key === ringSeen) return; ringSeen = key; r0();
  for (const t of turf) { const M = landAt(t.x), dx = M === L ? 0 : LAND_X[L] + RP[M].x - RP[L].x - LAND_X[M], dz = M === L ? 0 : RP[M].z - RP[L].z; t.m.position.set(t.x + dx, 0, t.z + dz); t.m.visible = Math.hypot(t.x + dx - camAt.x, t.z + dz - camAt.z) < 105; }
  for (const [b, g] of bMesh) { const M = landAt(b.x); if (b.k === 'boat') continue; const dx = M === L ? 0 : LAND_X[L] + RP[M].x - RP[L].x - LAND_X[M], dz = M === L ? 0 : RP[M].z - RP[L].z; if (g.jx !== undefined || dx || dz) { g.position.x += dx - (g.jx || 0); g.position.z += dz - (g.jz || 0); g.jx = dx; g.jz = dz; if (M !== L) { g.visible = Math.hypot(b.x + dx - camAt.x, b.z + dz - camAt.z) < 95; g.away = 1; } } }
}; }

// ---- 화면 안내
function joinHud() {
  if (doomOn || !joined || riseK === 1 || !$('peril').hidden && document.body.classList.contains('peril')) return; const s = S.frost - S.t; document.body.classList.add('peril'); $('peril').hidden = false; $('peril').className = 'sea'; text('periln', '바다가 물러나는 중'); text('perilh', riseK < .5 ? '물 밑의 땅이 솟아오르고 있습니다.' : '산등성이를 따라 다른 섬으로 걸어갈 수 있습니다.'); $('perilb').style.width = riseK * 100 + '%';
}
{ const h0 = perilHud; perilHud = () => { h0(); joinHud(); }; }
