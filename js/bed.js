// 하나의 땅: 바다가 빠지며 솟아오르는 바다 밑. 땅 모양과 자원만 둔다(움직이는 규칙은 join.js). hub.js 다음, home.js와 game.js 앞에 읽는다
// 섬의 땅은 그대로 두고 물에 잠겨 있던 곳만 높아진다. 얼마나 솟았는지(riseK, 0~1)는 저장하지 않고 빙하시대가 오는 시각(S.frost)에서 셈한다
// 바다 밑의 모양과 채집물의 순서는 저장 기록에 쓰이므로 바꾸지 않는다
let riseK = 0, joined = false; // joined: 땅이 솟기 시작한 뒤. 섬의 좌표를 가르는 선이 조금 안쪽으로 온다
const BED_R = 432, BED_LOW = -6.6, BC = 3, BN = 320, CELL_X = 106;
const BRINE = [[54, 305, 36], [-18, 312, 30], [-90, 296, 38], [198, 308, 32], [126, 302, 34], [70, 214, 20], [-60, 208, 22], [178, 212, 19]].map(([a, r, q]) => ({ x: Math.cos(a * Math.PI / 180) * r, z: Math.sin(a * Math.PI / 180) * r, r: q }));
// 찾아갈 곳: 물에 잠겨 있던 옛것들
const SITES = [{ k: 'oldlight', n: '가라앉은 등대', x: -122, z: 196 }, { k: 'whale', n: '큰 바다짐승의 뼈', x: 214, z: 128 }, { k: 'whale', n: '뼈의 골짜기', x: -262, z: -20 }, { k: 'hulk', n: '난파선 무덤', x: 118, z: 236 }, { k: 'hulk', n: '부서진 배', x: 236, z: -62 }, { k: 'hulk', n: '잊힌 뱃길', x: -16, z: -232 }, { k: 'whale', n: '물결뼈', x: 140, z: -214 }];
const brineAt = (X, Z) => { let m = 9; for (const l of BRINE) m = Math.min(m, Math.hypot(X - l.x, Z - l.z) / l.r); return m; };
function bedRaw(X, Z) {
  const R = Math.hypot(X, Z), e = smooth(1.05, .93, R / BED_R + (fbm(X * .012 + 7, Z * .012 + 43) - .5) * .2); if (e <= 0) return BED_LOW;
  let near = smooth(134, 168, R); for (let i = 0; i < 5; i++) near = Math.min(near, smooth(88, 124, Math.hypot(X - RP[i].x, Z - RP[i].z)));
  const wob = fbm(X * .06 + 20, Z * .06 + 71) - .5; let h = .5 + fbm(X * .014 + 31, Z * .014 + 64) * 1.8 + wob * .8; h += smooth(.53, .68, fbm(X * .019 + 90, Z * .019 + 12) + wob * .08) * 4.4 * near;
  h = lerp(h, -2.5, smooth(1.02, .6, brineAt(X, Z) + wob * .7)); for (const s of SITES) h = lerp(h, 1.9, smooth(15, 8, Math.hypot(X - s.x, Z - s.z))); return lerp(BED_LOW, h, e);
}
let bedG = null;
function bedGrid() { if (!bedG) { bedG = new Float32Array((BN + 1) ** 2); for (let j = 0; j <= BN; j++) for (let i = 0; i <= BN; i++) bedG[j * (BN + 1) + i] = bedRaw((i - BN / 2) * BC, (j - BN / 2) * BC); } return bedG; }
function bedAt(X, Z) { const g = bedGrid(), u = X / BC + BN / 2, v = Z / BC + BN / 2; if (!(u >= 0 && v >= 0 && u < BN && v < BN)) return BED_LOW; const a = u | 0, b = v | 0, s = u - a, t = v - b, o = b * (BN + 1) + a; return lerp(lerp(g[o], g[o + 1], s), lerp(g[o + BN + 1], g[o + BN + 2], s), t); }
// 섬 안쪽의 못과 갯골은 그대로 둔다
const height0 = height, biome0 = biome, pool0 = isPool;
const bedMask = (x, z, L) => isLake(x, z) || pool0(x, z) ? 0 : L === 5 ? smooth(48, 74, Math.hypot(x - HUB.x, z)) : smooth(62, 80, Math.hypot(x - LAND_X[L], z));
function joinH(h, x, z) {
  if (h >= .35) return h; const L = landAt(x), w = smooth(.35, -.7, h) * bedMask(x, z, L); if (w <= 0) return h; const r = lerp(-7, bedAt(x - LAND_X[L] + RP[L].x, z + RP[L].z), riseK); return r > h ? lerp(h, r, w) : h;
}
height = (x, z) => { const h = height0(x, z); return riseK ? joinH(h, x, z) : h; };
const onBed = (x, z) => { if (!riseK) return false; const h = height0(x, z); return h < .35 && joinH(h, x, z) > h + .05; };
function bedBiome(X, Z, h) {
  if (h < -.1) return 'brine'; if (h > 4.2) return 'reefridge'; if (brineAt(X, Z) < 1.55) return 'saltpan'; const n = fbm(X * .02 + 200, Z * .02 + 140); return n > .54 ? 'coralwood' : n < .4 ? 'saltpan' : 'seabed';
}
biome = (x, z, h) => { if (!riseK) return biome0(x, z, h ?? height0(x, z)); const o = height0(x, z), n = h ?? joinH(o, x, z); if (o >= .35 || n <= o + .05) return biome0(x, z, o); const p = ringOf(x, z); return bedBiome(p.x, p.z, n); };
Object.assign(BIOMES, { seabed: '드러난 바닥', saltpan: '소금벌', coralwood: '마른 산호숲', reefridge: '바다등뼈', brine: '소금못' });
Object.assign(GROUND, { seabed: 0xa39a78, saltpan: 0xe6e1d6, coralwood: 0xb48d80, reefridge: 0x64707a, brine: 0x9fb3ad });
// 섬의 땅 그림과 물깊이 그림은 언제 만들어도 솟기 전의 모양으로 만든다
function flat0(f) { const k = riseK; riseK = 0; try { return f(); } finally { riseK = k; } }
{ const g0 = makeGround, d0 = depthTex; makeGround = (...a) => flat0(() => g0(...a)); depthTex = (...a) => flat0(() => d0(...a)); }

// ---- 자원
Object.assign(NODES, {
  coral: { n: '마른 산호', verb: '캐기', hp: 4, tool: 'pick', out: [['shell', .7, 1], ['clay', .5, 1], ['stone', .4, 1]], col: .6, back: 300 },
  deepvein: { n: '바다밑 광맥', verb: '캐기', hp: 6, tool: 'pick', out: [['iron', .6, 1], ['stone', .7, 1], ['ember', .2, 1]], col: 1, back: 500 },
  oldlight: { n: '가라앉은 등대', verb: '캐기', hp: 12, tool: 'pick', out: [['stone', 1, 1], ['iron', .5, 1]], col: 2.1, back: 1400 },
  whale: { n: '바다짐승의 뼈', verb: '떼기', hp: 10, out: [['bone', 1, 1], ['shell', .3, 1]], col: 1.2, back: 1400 },
  hulk: { n: '난파선', verb: '뜯기', hp: 10, tool: 'axe', out: [['plank', .8, 1], ['wood', .5, 1], ['rope', .25, 1]], col: 1.5, back: 1400 },
});
const CORALC = [0x9a5f5a, 0xd08d80, 0xf3d3c2], WRECKC = [0x4f4238, 0x7a6854, 0xa3917a];
Object.assign(NODE_M, {
  coral: { m: [rk(.6, 0x9b8478, 0xc9b3a4, 0, 0, 0, 1.2, .4, 1.1), ...[...Array(6)].map((_, i) => { const a = i * 1.047, x = Math.cos(a), z = Math.sin(a), h = 1.5 + i % 3 * .45; return L(CORALC, [[x * .1, 0, z * .1, .17, .17], [x * .35, h * .45, z * .35, .13, .13], [x * .6, h * .8, z * .6, .1, .1], [x * .68, h, z * .68, .12, .12], [x * .69, h + .09, z * .69, .02, .02]], { seg: 7 }); }), ...[0, 1, 2].map(i => { const a = i * 2.1 + .5, x = Math.cos(a), z = Math.sin(a); return L(CORALC, [[x * .3, .7, z * .3, .08, .08], [x * .75, 1.05, z * .5, .07, .07], [x * .95, 1.4, z * .6, .08, .08], [x * .95, 1.46, z * .6, .01, .01]], { seg: 6 }); })] },
  deepvein: { m: [rk(1, 0x4b5a63, 0x7f929a, 0, .4, 0, 1.15, .85, 1), rk(.5, 0x3f4d56, 0x6d8089, .9, .2, .4), ...[[.35, .95, .4, .2], [-.4, .85, .4, .17], [.05, 1.15, -.2, .23], [.75, .5, .2, .14]].map(([x, y, z, q], i) => rk(q, i % 2 ? 0xa8604a : 0x7a5548, i % 2 ? 0xe08a5c : 0xe8edf0, x, y, z, .8, 1.2, .8))] },
  oldlight: { m: [c(2, 2.3, 1, 14, 0x6f7d7c, 0, .4, 0), c(1.6, 1.85, 2.6, 14, 0xa9b0a6, 0, 2, 0), ...[0, 1, 2, 3, 4, 5, 6].map(i => rk(.42 + i % 3 * .12, 0x8d958d, 0xc3c7ba, Math.cos(i * .9) * 1.45, 3.3 + (i % 3) * .28, Math.sin(i * .9) * 1.45, 1, .8, 1)), b(.95, 1.7, .3, 0x2b3638, 0, 1.2, 1.7), ...[[2.6, .3, 1.4, .75], [-2.4, .25, 1.9, .6], [3.1, .2, -.6, .5], [-2.9, .3, -.9, .7]].map(([x, y, z, r]) => rk(r, 0x8d958d, 0xb9beb0, x, y, z, 1.2, .8, 1)), ...[0, 1, 2, 3, 4].map(i => rk(.3, CORALC[0], CORALC[2], Math.cos(i * 1.3 + .4) * 1.95, .9 + i * .35, Math.sin(i * 1.3 + .4) * 1.95, .8, 1.1, .8)), { ...c(.09, .09, 2.4, 6, 0x5a4a3c, 1.1, 4, .2), r: [.3, 0, -.7] }] },
  whale: { m: [...[-1, 1].flatMap(q => [0, 1, 2, 3, 4].map(i => { const z = -2.6 + i * 1.25, k = 1 - Math.abs(i - 2) * .13; return L([0xb9ab92, 0xe2d8c2, 0xfaf4e4], [[q * .2, .25, z, .13, .13], [q * 1.25 * k, .7, z + .1, .13, .13], [q * 1.5 * k, 1.9 * k, z + .2, .1, .1], [q * .95 * k, 2.9 * k, z + .3, .06, .06], [q * .8 * k, 3 * k, z + .3, .01, .01]], { seg: 7 }); })), L([0xb9ab92, 0xe2d8c2, 0xfaf4e4], [[0, .2, -4.4, .05, .05], [0, .25, -3, .24, .2], [0, .28, 0, .32, .26], [0, .3, 2.6, .3, .26], [0, .3, 3, .05, .05]], { seg: 9 }), L([0xb9ab92, 0xe2d8c2, 0xfaf4e4], [[0, .5, 2.7, .3, .3], [0, .75, 3.4, .85, .62], [0, .55, 4.6, .55, .35], [0, .35, 5.6, .2, .14], [0, .33, 5.7, .02, .02]], { seg: 12 }), ...[-1, 1].map(q => s(.2, 0x3a3630, q * .66, .95, 3.6))] },
  hulk: { m: [L(WRECKC, [[-.3, .3, -3, .1, .2], [-.3, .5, -2, .85, .6], [-.3, .55, 0, 1.3, .7], [-.3, .5, 1.8, .95, .62], [-.3, .75, 2.9, .12, .3]], { seg: 12 }), ...[-2, -1, 0, 1, 2].map(z => ({ ...b(.12, 1.7, .14, 0x6a5a48, .95 - Math.abs(z) * .16, 1.35, z * .85), r: [0, 0, -.22] })), { ...c(.09, .12, 3.6, 7, 0x7a6854, -.3, 2.4, .3), r: [.25, 0, .5] }, { ...b(1.7, .1, .16, 0x7a6854, -1.1, 3, .6), r: [0, .3, .5] }, ...[[1.7, .1, 1.3, .8], [-2.1, .1, -.6, 1.9], [1.6, .1, -1.6, 2.6]].map(([x, y, z, a]) => ({ ...b(1.5, .1, .28, 0x8a7862, x, y, z), r: [0, a, .06] }))] },
});
Object.assign(NODE_AO, { coral: .6, deepvein: .7, oldlight: .8, whale: .4, hulk: .7 });
// 땅에 흩어 놓는 작은 장식. 풀밭과 달리 가까운 땅 조각이 만들어질 때 함께 놓인다(join.js)
Object.assign(DECOR, { coralbit: [rk(.16, CORALC[0], CORALC[2], 0, .05, 0, 1.3, .8, 1), c(.03, .05, .42, 5, 0xd08d80, .1, .22, 0, .2, 0, -.3), c(.03, .045, .32, 5, 0xf3d3c2, -.09, .18, .05, -.2, 0, .3)], crust: [rk(.24, 0xd5d8d2, 0xffffff, 0, .02, 0, 1.3, .5, 1), rk(.12, 0xc9e2e6, 0xffffff, .26, .04, .12, .8, 1.2, .8), rk(.1, 0xd5d8d2, 0xffffff, -.22, .03, -.12, 1, .9, 1)], kelp: bladeSet(6, .5, .28, 0x4f5f33, 0xa8a45a, .06) });
{ const first = scatter; scatter = () => {
  const out = first(), r = rng(881203), was = joined, put = (k, x, z, y, sc, ry) => out.push({ id: out.length, kind: 'node', bed: 1, k, x, z, y, sc, ry, hp: 0, back: 0 }); joined = true;
  const table = { seabed: [['pebble', .08], ['shell', .09], ['drift', .06], ['rock', .05], ['coral', .05], ['clay', .06], ['twig', .06], ['reed', .04]], saltpan: [['salt', .1], ['pebble', .05], ['drift', .03], ['rock', .02]], coralwood: [['coral', .34], ['shell', .1], ['drift', .06], ['clay', .04], ['herb', .04]], reefridge: [['deepvein', .13], ['rock', .1], ['vein', .05], ['pebble', .05]] };
  for (const s of SITES) { const p = toLand(s.x, s.z); put(s.k, p.x, p.z, bedRaw(s.x, s.z), s.k === 'whale' ? 1.25 : 1.1, r() * 6.28); }
  for (let gz = -438; gz < 438; gz += 7.4) for (let gx = -438; gx < 438; gx += 7.4) {
    const X = gx + r() * 5.8, Z = gz + r() * 5.8, roll = r(), sc = .85 + r() * .4, ry = r() * 6.28, h = bedRaw(X, Z); if (h < .55) continue; const L = cellOf(X, Z), p = toLand(X, Z);
    if ([[4, 0], [-4, 0], [0, 4], [0, -4]].some(([a, b]) => cellOf(X + a, Z + b) !== L) || height0(p.x, p.z) > -1.4 || SITES.some(s => Math.hypot(X - s.x, Z - s.z) < 8)) continue;
    let a = 0; for (const [k, q] of table[bedBiome(X, Z, h)] || []) if (roll < (a += q)) { put(k, p.x, p.z, h, sc, ry); break; }
  }
  joined = was; return out;
}; }
