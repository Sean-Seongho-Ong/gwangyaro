// 여섯 번째 섬 '한별섬'과 둥근 바다. 다섯 섬이 이 섬을 둥글게 둘러싼다. ember.js 다음, home.js와 game.js 앞에 읽는다
// 저장 기록의 좌표는 섬마다 따로 두고(LAND_X), 바다와 큰 지도에서만 아래 표(RP)의 둥근 자리로 바꾸어 본다. 그래서 옛 기록도 그대로 쓴다
// 땅 모양과 채집물 번호는 저장 기록에 쓰이므로 바꾸지 않는다
const HUB = { x: 2000, z: 0 }, GAPS = 1350, HUBL = 5; LAND_X.push(HUB.x);
{ const l0 = landAt; landAt = x => x < GAPS ? l0(x) : 5; }
const LAND_S = [SIZE, SIZE, SIZE, SIZE, SIZE, 340], LAND_N = [GN, GN, GN, GN, GN, 240], LAND_W = [210, 210, 210, 210, 210, 320];

// ---- 둥근 자리: 첫 섬이 맨 아래, 거기서 시계 반대 방향으로 해돋이땅, 썰물벌, 금간뫼, 불숨섬. 한별섬이 한가운데
const RING_R = 330, CORE = 188, RIM_R = 470;
const RP = [90, 18, -54, -126, 162].map(a => ({ x: Math.cos(a * Math.PI / 180) * RING_R, z: Math.sin(a * Math.PI / 180) * RING_R })).concat({ x: 0, z: 0 });
const ringOf = (x, z, L = landAt(x)) => ({ x: x - LAND_X[L] + RP[L].x, z: z + RP[L].z });
// 그 바다가 어느 섬의 것인가
function ownerOf(X, Z) { if (Math.hypot(X, Z) < CORE) return 5; let b = 0, m = 1e9; for (let i = 0; i < 5; i++) { const d = Math.hypot(X - RP[i].x, Z - RP[i].z); if (d < m) { m = d; b = i; } } return b; }
// 섬 좌표는 좌우 148까지만 쓸 수 있어, 그 밖의 바다는 가운데 섬의 좌표로 다룬다
const cellOf = (X, Z) => { const o = ownerOf(X, Z); return o < 5 && Math.abs(X - RP[o].x) > (joined ? CELL_X : 148) ? 5 : o; }; // 땅이 이어진 뒤의 값은 bed.js
const toLand = (X, Z) => { const L = cellOf(X, Z); return { x: X - RP[L].x + LAND_X[L], z: Z - RP[L].z }; };
const ringDist = (a, b) => { const p = ringOf(a.x, a.z), q = ringOf(b.x, b.z); return Math.hypot(p.x - q.x, p.z - q.z); };
const OPENED = [() => 1, () => 1, () => S.lit2 || S.seen.flat, () => S.lit3 || S.seen.rift, () => S.lit4 || S.seen.ember, () => S.lit5 || S.seen.hub];

// ---- 땅: 가운데 별못을 끊어진 고리 언덕이 두르고, 바깥에 평평한 언덕이 흩어져 있다
const MOUNDS = [[-84, -46, 22, 4.7], [80, -52, 21, 4.4], [78, 58, 22, 4.8], [-38, 92, 20, 4.3], [-96, 34, 17, 3.9], [6, -96, 19, 4.4]], SPRING6 = { x: -66, z: 4 };
const rimAt = (u, z) => { const a = Math.atan2(z, u), r = Math.hypot(u, z) + (fbm(u * .07 + 5, z * .07 + 9) - .5) * 9; return smooth(16, 6, Math.abs(r - 45)) * smooth(.3, .62, Math.abs(Math.sin(a * 1.5 + .5))); };
function hubHeight(u, z) {
  const r = Math.hypot(u, z), d = r / 132 + (fbm(u * .02 + 410, z * .02 + 77) - .5) * .34, wob = (fbm(u * .09 + 14, z * .09 + 3) - .5) * 9;
  let h = lerp(-6, 1.7, smooth(1.12, .9, d)) + smooth(.9, .6, d) * (.45 + fbm(u * .04 + 21, z * .04 + 52) * 1.5), up = rimAt(u, z) * 4.4;
  for (const [a, b, q, t] of MOUNDS) up = Math.max(up, smooth(q, q * .45, Math.hypot(u - a, z - b) + wob) * t); h += up;
  h = lerp(h, -2.7, smooth(25, 14, r + wob * .6)); return lerp(h, -.3, smooth(8.5, 5, Math.hypot(u - SPRING6.x, z - SPRING6.z) + wob * .25));
}
function hubBiome(u, z, h) {
  const r = Math.hypot(u, z), p = Math.hypot(u - SPRING6.x, z - SPRING6.z); if (h < -.1) return p < 11 ? 'starspring' : r < 40 ? 'starlake' : 'sea'; if (p < 11) return 'starspring'; if (h < 1.5) return r < 40 ? 'lakeside' : 'paleshore';
  if (h > 4.9) return 'starrim'; if (r < 66) return 'starfield'; return fbm(u * .032 + 61, z * .032 + 24) > .51 ? 'skywood' : 'starmeadow';
}
{ const h0 = height, b0 = biome, p0 = isPool;
  height = (x, z) => x < GAPS ? h0(x, z) : hubHeight(x - HUB.x, z);
  biome = (x, z, h = height(x, z)) => x < GAPS ? b0(x, z, h) : hubBiome(x - HUB.x, z, h);
  isPool = (x, z) => p0(x, z) && x < GAPS || x > GAPS && Math.hypot(x - HUB.x - SPRING6.x, z - SPRING6.z) < 10; }
Object.assign(BIOMES, { paleshore: '은모래 해변', lakeside: '별못가', starlake: '별못', starspring: '별샘', starfield: '별돌밭', skywood: '하늘솔숲', starmeadow: '별꽃들', starrim: '별테 언덕' });
Object.assign(GROUND, { paleshore: 0xe6dcc8, lakeside: 0xa79c86, starlake: 0x6f8f98, starspring: 0xcfc2ae, starfield: 0x7d7a94, skywood: 0x4f8068, starmeadow: 0x8fae5e, starrim: 0x9a98ae });

// ---- 자원
Object.assign(NODES, {
  skypine: { n: '하늘솔', verb: '베기', hp: 6, tool: 'axe', alt: { branch: 1 }, out: [['wood', 1, 1], ['branch', .5, 1]], col: .55, back: 260 },
  starrock: { n: '별바위', verb: '캐기', hp: 6, tool: 'pick', out: [['stone', 1, 1], ['ember', .3, 1]], col: 1, back: 400 },
});
const SKYBARK = [0x3f4658, 0x5c6880, 0x8b98ac];
Object.assign(NODE_M, {
  skypine: { m: [L(SKYBARK, [[0, -.1, 0, .44, .44], [0, .4, 0, .24, .24], [.04, 1.8, 0, .18, .18], [0, 3.4, 0, .12, .12], [0, 4.9, 0, .02, .02]])], leaf: () => foliage([[0, 1.9, 0, 1.25, .28, 24, .46], [0, 2.75, 0, 1.02, .28, 20, .46], [0, 3.55, 0, .78, .28, 16, .44], [0, 4.35, 0, .5, .3, 11, .4], [0, 4.95, 0, .2, .25, 5, .34]], 0x1d4a55, 0x86c4a4, 71) },
  starrock: { m: [rk(1, 0x4b4a66, 0x7f7ea6, 0, .4, 0, 1.15, .85, 1), rk(.5, 0x3f3e58, 0x72719a, .9, .2, .4), ...[[.35, .95, .4, .2], [-.4, .85, .4, .16], [.05, 1.15, -.2, .22], [.75, .5, .2, .13], [-.75, .4, -.1, .15]].map(([x, y, z, q], i) => rk(q, i % 2 ? 0xd8451c : 0x7f9cff, i % 2 ? 0xffb03f : 0xe4ecff, x, y, z, .8, 1.3, .8))] },
});
TREES.push('skypine'); NODE_AO.skypine = .8; NODE_AO.starrock = .7;
Object.assign(DECOR, { starbloom: [[0, .36, 0, 0xdfe8ff], [.17, .27, .1, 0xffffff], [-.13, .3, .12, 0xb9ccff]].flatMap(([x, y, z, k]) => [c(.01, .014, y, 5, 0x5f9a6a, x, y / 2, z), ...petals(x, y, z, .06, k, 5), s(.035, 0xffe27a, x, y + .02, z)]), starbit: [rk(.17, 0x4b4a66, 0x8f8eb6, 0, .05, 0, 1.2, .7, 1), rk(.08, 0x7f9cff, 0xe4ecff, .16, .08, .1, .8, 1.3, .8)] });
{ const first = scatter; scatter = () => {
  const out = first(), r = rng(660013), table = { paleshore: [['palm', .1], ['twig', .14], ['shell', .14], ['pebble', .12], ['clay', .04]], lakeside: [['reed', .18], ['clay', .2], ['cattail', .18], ['herb', .1]], starfield: [['starrock', .12], ['vein', .07], ['pebble', .12], ['twig', .06], ['herb', .06]],
    skywood: [['skypine', .42], ['twig', .12], ['herb', .07], ['bush', .06], ['rock', .03]], starmeadow: [['bush', .11], ['cotton', .1], ['reed', .12], ['melon', .05], ['herb', .06], ['twig', .08], ['skypine', .07], ['rock', .04]], starrim: [['rock', .09], ['starrock', .06], ['vein', .05], ['herb', .05]], starspring: [['reed', .16], ['herb', .16]] };
  for (let gz = -152; gz < 152; gz += 4.4) for (let gx = -152; gx < 152; gx += 4.4) {
    const x = HUB.x + gx + r() * 3.4, z = gz + r() * 3.4, roll = r(), h = height(x, z), t = table[biome(x, z, h)], sc = .85 + r() * .4, ry = r() * 6.28; if (!t || h < .4) continue;
    let a = 0; for (const [k, p] of t) if (roll < (a += p)) { out.push({ id: out.length, kind: 'node', k, x, z, y: h, sc, ry, hp: NODES[k].hp, back: 0 }); break; }
  }
  return out;
}; }

// ---- 생물: 하늘을 가리는 구름목이, 가장 빠른 바람발이, 무리의 왕 별송곳니
Object.assign(BEAST_LAND, { tower: 5, gale: 5, fang: 5 });
Object.assign(BEASTS, {
  tower: { n: '구름목이', hp: 420, spd: 3, dmg: 30, ai: 'fight', see: 0, rad: 1.9, size: 1.3, count: 5, drop: { meat: 8, hide: 6, bone: 5 }, xp: 70 },
  gale: { n: '바람발이', hp: 90, spd: 7.2, dmg: 0, ai: 'flee', see: 6.8, rad: .7, size: 1.15, count: 8, drop: { meat: 2, feather: 3, hide: 1 }, xp: 24 },
  fang: { n: '별송곳니', hp: 300, spd: 5.7, dmg: 27, ai: 'hunt', see: 12, rad: 1.3, size: .98, count: 8, drop: { meat: 5, hide: 4, bone: 3 }, xp: 66 },
});
Object.assign(EAST_REGION, { tower: ['starmeadow', 'skywood'], gale: ['starmeadow', 'paleshore', 'starfield'], fang: ['skywood', 'starfield', 'starrim'] });
const TOWERC = [0x4a6f8f, 0x8fb3c4, 0xf0ead6], GALEC = [0x2f6f8a, 0x6fb9c4, 0xfff3dc], FANGC = [0x232443, 0x4c4f80, 0xc9c4dc];
// ---- 땅과 물깊이, 풀은 처음 갈 때 한 번만 만든다
const hubCol = new Float32Array((LAND_N[5] + 1) ** 2 * 3); let hubOpen = false, hubDepth = null;
const HUB_SHORE = (() => { let z = 165; while (hubHeight(4, z) < .9) z -= .5; return { x: HUB.x + 4, z: z - 2 }; })();
function openHub() {
  if (hubOpen) return; hubOpen = true; scene.add(makeGround(HUB.x, hubCol)); hubDepth = depthTex(HUB.x);
  growLawn(HUB.x, 613, (b, q, patchy, put, r) => {
    if (b === 'starmeadow') { if (q < .75 * smooth(.2, .55, patchy) + .1) put('tuft', .8 + r() * .8); else if (q > .955) put('starbloom', .9 + r() * .6); }
    else if (b === 'skywood') { if (q < .3) put('tuft', .7 + r() * .5); else if (q > .96) put('fern', .8 + r() * .7); } else if (b === 'starfield') { if (q < .07) put('starbit', .7 + r()); else if (q > .93) put('starbloom', .8 + r() * .4); else if (q > .8) put('tuft', .5 + r() * .5); } else if ((b === 'starrim' || b === 'lakeside') && q < .2) put('tuft', .6 + r() * .6);
  }, 290);
}
