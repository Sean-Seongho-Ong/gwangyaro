// 네 번째 섬 '금간뫼': 지형, 땅이 갈라지는 줄, 자원, 생물, 건물. flat.js 다음, home.js와 game.js 앞에 읽는다
// 땅 모양, 갈라지는 줄, 채집물 번호는 저장 기록에 쓰이므로 바꾸지 않는다
const RIFT = { x: 900, z: 0 }, GAPR = 750; LAND_X.push(RIFT.x);
{ const l0 = landAt; landAt = x => x < GAPR ? l0(x) : 3; }
const CRAGS = [[2, -40, 30, 8.6], [-48, -34, 19, 5], [52, 36, 17, 4.6]];
const cragAt = (u, z) => { const w = (fbm(u * .08 + 51, z * .08 + 8) - .5) * 14; let m = 0; for (const [a, b, r, t] of CRAGS) m = Math.max(m, smooth(r, r * .2, Math.hypot(u - a, z - b) + w) * t); return m; };
function riftHeight(u, z) {
  const d = Math.hypot(u * 1.02, z) / 88 + (fbm(u * .026 + 210, z * .026 + 44) - .5) * .4;
  let h = lerp(-6, 1.6, smooth(1.12, .84, d)) + smooth(.86, .5, d) * (.5 + fbm(u * .04 + 77, z * .04 + 12) * 1.5); const m = cragAt(u, z), k = Math.floor(m / 1.7); h += m * .35 + (k + smooth(.55, .95, m / 1.7 - k)) * 1.1;
  return h + (m > .6 ? (fbm(u * .3, z * .3) - .5) * 1.4 * smooth(.6, 3, m) : 0);
}
function riftBiome(u, z, h) {
  if (h < -.1) return 'sea'; if (h < 1.45) return 'pebbles'; if (cragAt(u, z) > .7) return 'crag'; return fbm(u * .034 + 61, z * .034 + 29) > .53 ? 'highpine' : 'heath';
}
{ const h0 = height, b0 = biome;
  height = (x, z) => x < GAPR ? h0(x, z) : riftHeight(x - RIFT.x, z);
  biome = (x, z, h = height(x, z)) => x < GAPR ? b0(x, z, h) : riftBiome(x - RIFT.x, z, h); }
Object.assign(BIOMES, { pebbles: '자갈해변', crag: '금간 바위산', heath: '보라덤불벌', highpine: '바람솔숲' });
Object.assign(GROUND, { pebbles: 0xaaa69c, crag: 0x7c8088, heath: 0x8f7a92, highpine: 0x6f8f74 });

// ---- 땅이 갈라지는 줄. 늘 같은 자리라서 지도에 나온다
const FAULTS = [
  [[-80, 9], [-66, 5], [-55, 13], [-43, 8], [-32, 14], [-20, 7], [-9, 11], [2, 5], [13, 13], [24, 9], [35, 3], [47, 9], [58, 2], [70, 6], [82, 2]],
  [[2, 5], [8, 16], [3, 27], [10, 38], [4, 50], [9, 62], [5, 78]], [[35, 3], [40, -9], [35, -20], [44, -31], [41, -44], [49, -56], [46, -72]]];
const FAULT_W = 1.9; let gape = 0; // 지금 벌어진 정도 0~1. 지진 일정(quake.js)이 정한다
// 가장 가까운 금까지의 거리와, 그 금에서 멀어지는 쪽
function faultNear(x, z) {
  const u = x - RIFT.x; let m = 1e9, a = 0, b = 1; for (const l of FAULTS) for (let i = 0; i < l.length - 1; i++) { const [x0, z0] = l[i], [x1, z1] = l[i + 1], dx = x1 - x0, dz = z1 - z0, t = clamp(((u - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz), 0, 1), p = u - x0 - dx * t, q = z - z0 - dz * t, d = Math.hypot(p, q); if (d < m) { m = d; if (d > .01) { a = p / d; b = q / d; } else { const n = Math.hypot(dx, dz); a = -dz / n; b = dx / n; } } }
  return { d: m, a, b };
}
const faultDist = (x, z) => x < GAPR ? 1e9 : faultNear(x, z).d;
const inRift = (x, z, w = 0) => gape > .2 && x > GAPR && height(x, z) > -.2 && faultNear(x, z).d < FAULT_W * gape + w;

// ---- 건물 손상. dm 100이면 무너져서 고칠 때까지 쓰지 못한다
const bldOf = b => b.kind === 'room' ? b.b : b, broken = b => (bldOf(b).dm || 0) >= 100;
{ const d0 = drowned; drowned = b => broken(b) || d0(b); }

// ---- 자원
Object.assign(ITEMS, {
  iron: { n: '쇳돌', w: 2, m: [rk(.52, 0x6a4a40, 0xa8604a, 0, 0, 0, 1.1, .85, 1), rk(.2, 0xb9c0c6, 0xe8eef0, .25, .28, .22), rk(.16, 0xb9c0c6, 0xe8eef0, -.3, .2, .25), rk(.13, 0xc9763f, 0xe8a05a, .02, .1, .5)] },
  ingot: { n: '쇠붙이', w: 1, m: [[0, -.2, 0], [.1, .08, .05]].map(([x, y, z], i) => ({ ...b(1.05, .26, .46, i ? 0xaeb8be : 0x8a959c, x, y, z), r: [0, i * .5 - .2, 0] })) },
  maul: { n: '쇠메', tool: 1, dur: 240, dmg: 56, range: 2.7, cd: .95, sta: 14, sw: .42, stun: 1, tip: 1.1, m: [L([0x5a3d2c, 0x7a5236, 0x9a6238], [[0, -1, 0, .02, .02], [0, -.95, 0, .08, .08], [0, -.4, 0, .06, .06], [0, .6, 0, .065, .065], [0, 1.02, 0, .03, .03]], { seg: 8 }), b(1.15, .5, .5, 0x8a959c, 0, .78, 0), ...[-.6, .6].map(x => b(.1, .6, .6, 0xc6ced2, x, .78, 0)), b(.2, .56, .56, 0xb8743a, 0, .78, 0), ...[-.5, -.35].map(y => c(.085, .085, .1, 8, 0xf0663f, 0, y, 0))] },
});
ITEMS.cone = { n: '솔씨', w: .5, food: 9, m: [L([0x7a4a2e, 0x9c6a42, 0xc79a66], [[0, -.5, 0, .02, .02], [0, -.35, 0, .3, .3], [0, 0, 0, .36, .36], [0, .35, 0, .2, .2], [0, .5, 0, .02, .02]], { seg: 12, pat: { n: 6, c: 0x5a3422 } }), c(.03, .03, .25, 5, 0x5a3d2c, 0, .58, 0)] };
Object.assign(NODES, {
  windpine: { n: '바람솔', verb: '베기', hp: 6, tool: 'axe', alt: { cone: 1 }, out: [['wood', 1, 1], ['cone', .35, 1], ['branch', .3, 1]], col: .5, back: 280 },
  slab: { n: '금간바위', verb: '캐기', hp: 6, tool: 'pick', out: [['stone', 1, 1], ['flint', .25, 1], ['amber', .08, 1]], col: 1, back: 280 },
  iron: { n: '쇳돌', verb: '캐기', hp: 3, tool: 'pick', out: [['iron', 1, 1]], back: 600 },
});
const PINEC = [0x3f3a3a, 0x5c5350, 0x7d706a];
Object.assign(NODE_M, {
  windpine: { m: [L(PINEC, [[0, -.1, 0, .36, .36], [0, .4, 0, .2, .2], [.1, 1.6, 0, .15, .15], [.3, 2.9, 0, .1, .1], [.55, 4.1, 0, .03, .03]], { seg: 9 })],
    leaf: () => foliage([[.55, 1.55, 0, .95, .22, 18, .46], [.6, 2.3, 0, .82, .22, 16, .44], [.7, 3, 0, .66, .22, 13, .4], [.75, 3.65, 0, .46, .2, 9, .36], [.72, 4.25, 0, .22, .2, 5, .3]], 0x1d3f42, 0x86b39a, 63) },
  slab: { m: [rk(1, 0x6c717b, 0xa09bb0, -.12, .5, 0, .95, 1, .95), rk(.72, 0x7a7f88, 0xb0acc0, .72, .32, .3, .9, .9, .9), rk(.3, 0x868b94, 0, -.75, .15, .7), { ...b(.09, 1.1, .5, 0x3a2f35, .42, .5, .25), r: [0, .4, .16] }] },
  iron: { m: [rk(.5, 0x6a4a40, 0xa8604a, 0, .2, 0, 1.2, .8, 1), rk(.3, 0x7a5548, 0xb87058, .5, .1, .2), ...[[.2, .5, .2, .17], [-.25, .45, .12, .14], [.02, .38, .42, .12], [.55, .3, .3, .1]].map(([x, y, z, r]) => rk(r, 0xb9c0c6, 0xf0f5f6, x, y, z, .9, 1.2, .9))] },
});
TREES.push('windpine'); NODE_AO.windpine = .8; NODE_AO.slab = .7; NODE_AO.iron = .5;
Object.assign(DECOR, { heather: [...bladeSet(9, .4, .26, 0x5f6a4a, 0xb68acb, .035), ...bladeSet(5, .28, .34, 0x6f5a72, 0xe0b8e6, .045)], pebble2: [s(.1, 0xc9c7c0, 0, .03, 0, 1.4, .6, 1.2), s(.08, 0x8d9096, .22, .02, .1, 1.2, .6, 1), s(.07, 0xb5a79c, -.16, .02, .14, 1.3, .6, 1)] });
{ const first = scatter; scatter = () => {
  const out = first(), r = rng(84031), solid = [], table = { pebbles: [['pebble', .2], ['twig', .12], ['shell', .1], ['clay', .06], ['reed', .05]], heath: [['herb', .1], ['bush', .08], ['twig', .08], ['pebble', .07], ['cotton', .05], ['slab', .035], ['windpine', .04], ['reed', .06]], highpine: [['windpine', .4], ['twig', .1], ['bush', .06], ['herb', .06]], crag: [['slab', .2], ['pebble', .12], ['vein', .07], ['windpine', .05], ['amber', .03]] };
  for (let gz = -100; gz < 100; gz += 3.9) for (let gx = -100; gx < 100; gx += 3.9) {
    const x = RIFT.x + gx + r() * 3, z = gz + r() * 3, roll = r(), h = height(x, z), t = table[biome(x, z, h)], sc = .85 + r() * .4, ry = r() * 6.28; if (!t || h < .4) continue; const near = faultDist(x, z);
    let a = 0; for (const [k, p] of t) if (roll < (a += p)) { if (near < (NODES[k].col ? 4 : 2.6)) break; const n = { id: out.length, kind: 'node', k, x, z, y: h, sc, ry, hp: NODES[k].hp, back: 0 }; out.push(n); if (NODES[k].col) solid.push(n); break; }
  }
  // 쇳돌은 갈라지는 줄의 가장자리에 있고, 땅이 벌어진 동안에만 드러난다(quake.js)
  const q = rng(9907); for (const l of FAULTS) for (let i = 0; i < l.length - 1; i++) for (let t = .12; t < 1; t += .38) { const [x0, z0] = l[i], [x1, z1] = l[i + 1], n = Math.hypot(x1 - x0, z1 - z0), side = q() < .5 ? -1 : 1, x = RIFT.x + lerp(x0, x1, t) - (z1 - z0) / n * side * 2.75, z = lerp(z0, z1, t) + (x1 - x0) / n * side * 2.75, sc = .85 + q() * .3, ry = q() * 6.28, h = height(x, z); if (h < .5 || faultDist(x, z) < 2.3 || q() > .8) continue; out.push({ id: out.length, kind: 'node', k: 'iron', x, z, y: h, sc, ry, hp: 0, back: 0 }); }
  return out;
}; }

// ---- 생물
Object.assign(BEAST_LAND, { ramhorn: 3, crack: 3, mount: 3 });
Object.assign(BEASTS, {
  ramhorn: { n: '돌뿔이', hp: 170, spd: 4.2, dmg: 22, ai: 'fight', see: 0, rad: 1.1, size: 1.15, count: 7, drop: { meat: 4, hide: 3, bone: 3 }, xp: 38 },
  crack: { n: '벼랑발톱', hp: 130, spd: 5.6, dmg: 19, ai: 'hunt', see: 11, rad: .85, size: 1.1, count: 8, drop: { meat: 2, hide: 2, feather: 2, bone: 2 }, xp: 40 },
  mount: { n: '흔들뫼', hp: 1700, spd: 3.2, dmg: 32, ai: 'hunt', see: 14, rad: 2.4, size: 1.9, count: 1, boss: 1, drop: { meat: 8, hide: 6, bone: 6, iron: 3, shard: 1 }, xp: 240 },
});
Object.assign(EAST_REGION, { ramhorn: ['heath', 'crag'], crack: ['highpine', 'crag'], mount: ['heath'] });
const RAMC = [0x5a4a5c, 0x8a7480, 0xd9c8b8], CLAWC = [0x2f4a52, 0x5a8286, 0xe6d8b4], MOUNTC = [0x4c4550, 0x77707c, 0xb8a894];
Object.assign(BEAST_M, {
  ramhorn: () => ({ body: [L(RAMC, [[0, 1.08, -1.1, .12, .14], [0, 1.12, -.7, .46, .46], [0, 1.1, 0, .56, .52], [0, 1.16, .55, .46, .46], [0, 1.24, .9, .24, .26]], { seg: 16, pat: { spot: 1, n: 8, c: 0x3f3444 } }), ...[-.6, -.2, .2, .6].map(z => rk(.17, 0x8d8a92, 0xb6b0c0, 0, 1.64 - Math.abs(z) * .1, z, 1, .8, 1))],
    head: { p: [0, 1.28, .85], m: [L(RAMC, [[0, 0, -.1, .22, .24], [0, .2, .2, .28, .27], [0, .16, .5, .22, .2], [0, .05, .75, .13, .1], [0, .04, .84, .02, .02]], { seg: 13 }), rk(.31, 0x9a8f86, 0xd2c6b4, 0, .46, .22, 1, .8, 1), ...[-1, 1].flatMap(q => [...eye(q * .225, .22, .42, .05, 0xffc23f), L([0xc9b48c, 0xe6d6b0, 0xf4ead2], [[q * .2, .42, .1, .1, .1], [q * .5, .5, -.05, .085, .085], [q * .66, .26, .05, .07, .07], [q * .56, .06, .3, .045, .045], [q * .44, .1, .46, .01, .01]], { seg: 8 })])] },
    tail: { p: [0, 1.1, -1], m: [L(RAMC, [[0, 0, .1, .2, .2], [0, -.08, -.45, .11, .11], [0, -.2, -.95, .02, .02]].reverse())] }, legs: [[-.36, .55], [.36, .55], [-.38, -.6], [.38, -.6]].map(p => limb(p[0], 1, p[1], .15, .95, RAMC, 0x3a3038)) }),
  crack: () => ({ body: [L(CLAWC, [[0, 1.1, -.8, .08, .08], [0, 1.12, -.45, .26, .27], [0, 1.1, .05, .33, .34], [0, 1.2, .5, .24, .26], [0, 1.36, .75, .12, .14]], { pat: { n: 7, c: 0x1f343a } }), ...[-1, 1].flatMap(q => [L(CLAWC, [[q * .24, 1.16, .5, .08, .08], [q * .4, .95, .66, .06, .06], [q * .36, .8, .95, .04, .04]], { seg: 7 }), ...[-.06, .06].map(d => c(0, .035, .3, 5, 0xf0e6cc, q * .36 + d, .72, 1.05, 2.3))]), ...[...Array(5)].flatMap((_, i) => plume2(.03, 1.42 - i * .015, .3 - i * .22, .34, .07, 0xe0672f, 0xffd27a, -2.5, .25, 0))],
    head: { p: [0, 1.32, .65], m: [L(CLAWC, [[0, -.08, -.05, .15, .17], [0, .2, .12, .13, .14], [0, .38, .3, .18, .18], [0, .37, .64, .15, .12], [0, .31, .94, .07, .06], [0, .29, 1.02, .01, .01]], { pat: { n: 4, c: 0x1f343a } }), ...plume2(.05, .5, .2, .42, .08, 0xe0672f, 0xffd27a, -2.4, .3, 0), ...[-1, 1].flatMap(q => eye(q * .15, .44, .5, .05, 0xffe27a))] },
    tail: { p: [0, 1.14, -.6], m: [L(CLAWC, [[0, 0, .1, .18, .18], [0, .04, -.5, .1, .1], [0, .14, -1.15, .04, .04], [0, .18, -1.4, .005, .005]].reverse(), { pat: { n: 6, c: 0x1f343a } }), ...plume2(.03, .16, -1.1, .5, .1, 0xe0672f, 0xffd27a, 2.9, .2, 0)] }, legs: [limb(-.2, 1.02, 0, .15, .96, CLAWC, 0x20262a), limb(.2, 1.02, 0, .15, .96, CLAWC, 0x20262a)] }),
  mount: () => ({ body: [L(MOUNTC, [[0, 1.05, -1.6, .2, .2], [0, 1.1, -1.15, .82, .66], [0, 1.15, -.2, 1.18, .86], [0, 1.12, .7, 1, .76], [0, 1.08, 1.25, .5, .44]], { seg: 20 }), ...[[0, 2.1, .1, .8, 1.5], [-.72, 1.8, .35, .56, 1.3], [.74, 1.78, .25, .56, 1.25], [-.6, 1.75, -.65, .52, 1.2], [.6, 1.78, -.7, .54, 1.3], [0, 1.95, -.95, .58, 1.3], [0, 1.85, .95, .46, 1.1], [-1.02, 1.4, -.15, .36, 1], [1.02, 1.4, -.2, .36, 1]].map(([x, y, z, r, t], i) => rk(r, i % 2 ? 0x5f636c : 0x747882, i % 3 ? 0xa89cb8 : 0x8f7a92, x, y, z, .9, t, .9)), ...[[.3, 2.5, .5], [-.35, 2.35, -.35], [.4, 2.2, -.5]].map(([x, y, z]) => rk(.15, 0x7f9cff, 0xdfe8ff, x, y, z, .7, 1.7, .7))],
    head: { p: [0, 1.05, 1.15], m: [L(MOUNTC, [[0, 0, -.2, .46, .42], [0, .08, .25, .5, .4], [0, 0, .7, .4, .28], [0, -.08, 1, .22, .14], [0, -.1, 1.1, .03, .03]], { seg: 16 }), rk(.36, 0x5f636c, 0xa89cb8, 0, .42, .15, 1.2, .8, 1), rk(.2, 0x747882, 0xa89cb8, 0, .25, .72, 1, 1.4, 1), ...[-1, 1].flatMap(q => [...eye(q * .4, .16, .48, .08, 0x9fb6ff), rk(.17, 0x747882, 0x9aa0a6, q * .42, .36, .34)])] },
    tail: { p: [0, 1.05, -1.4], m: [L(MOUNTC, [[0, 0, .2, .46, .4], [0, -.05, -.6, .28, .26], [0, -.05, -1.3, .18, .18], [0, 0, -1.6, .02, .02]].reverse()), rk(.42, 0x5f636c, 0xa89cb8, 0, .02, -1.6, 1.1, .9, 1.1), ...[-.4, -.85].map(z => rk(.2, 0x747882, 0xa89cb8, 0, .25, z))] }, legs: [[-.86, .75], [.86, .75], [-.88, -.8], [.88, -.8]].map(p => limb(p[0], .95, p[1], .3, .9, MOUNTC, 0x35303a)) }),
});

// ---- 건물
{ const swap = { [0xd2553a]: 0x7a6aa8, [0x2f7f7a]: 0x4c5560 }, dye = v => Array.isArray(v) ? v.map(dye) : swap[v] ?? v;
  BUILDS.light4 = { n: '금빛등대', r: 2.6, need: { brick: 14, plank: 12, rope: 6, ingot: 4, shard: 1 }, light: 1, d: '쇠붙이로 금을 이어 붙인 등대입니다. 금간뫼에 세우고 불을 밝히면 지진이 드물고 약해집니다.', m: [...BUILDS.light.m.map(q => ({ ...q, c: dye(q.c), ...(q.path ? { path: q.path.map(p => p.length > 5 ? [...p.slice(0, 5), dye(p[5])] : p) } : {}) })), ...[[.3, 1.2, .5], [.62, 1.9, -.6], [.35, 2.7, .55], [.6, 3.4, -.5], [.4, 4.1, .4]].map(([a, y, r]) => { const R = 1.86 - y * .11; return { ...b(.09, .95, .09, 0xf2b93b, Math.sin(a) * R, y, Math.cos(a) * R), r: [0, a, r] }; })] }; }
// 흔들릴 때 상하는 정도. 0이면 상하지 않는다
const FRAIL = { fence: 0, levee: 0, farm: 0, trap: 0, boat: 0, fire: 0, lamp: .5, pen: .5, hut: .7, stilt: 1.25, light: .8, light2: .8, light3: .8, light4: .4, censer: .5 };
const frail = b => FRAIL[b.k] ?? 1, floorsOf = b => b.k === 'home' ? HOME.topOf(b) + 1 : 1;
const riftCol = new Float32Array((GN + 1) ** 2 * 3); let riftOpen = false, riftDepth = null, riftMesh = null;
function openRift() {
  if (riftOpen) return; riftOpen = true; scene.add(makeGround(RIFT.x, riftCol)); riftDepth = depthTex(RIFT.x); riftMesh = makeRift(); scene.add(riftMesh);
  growLawn(RIFT.x, 317, (b, q, patchy, put, r, x, z) => { if (faultDist(x, z) < 2.3) return;
    if (b === 'heath') { if (q < .5 * smooth(.2, .6, patchy) + .06) put('heather', .8 + r() * .8); else if (q > .86) put('tuft', .6 + r() * .6); }
    else if (b === 'highpine') { if (q < .3) put('tuft', .7 + r() * .6); else if (q > .96) put('fern', .8 + r() * .6); } else if (b === 'crag' && q < .06) put('spike', .5 + r() * .6); else if (b === 'pebbles' && q < .25) put('pebble2', .7 + r() * .9);
  });
}
// 갈라진 틈: 땅을 따라 까는 띠. 벌어진 만큼만 그리고, 북쪽 벽을 밝게 해 깊어 보이게 한다
function makeRift() {
  const P = [], N = [], I = [], W = 3.1, X = 8, U = []; for (const l of FAULTS) { const pts = []; let run = 0; for (let i = 0; i < l.length - 1; i++) { const n = Math.ceil(Math.hypot(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]) / .8); for (let k = 0; k < n; k++) pts.push([lerp(l[i][0], l[i + 1][0], k / n), lerp(l[i][1], l[i + 1][1], k / n)]); } pts.push(l[l.length - 1]);
    pts.forEach((p, i) => { const a = pts[Math.max(0, i - 2)], z = pts[Math.min(pts.length - 1, i + 2)], dx = z[0] - a[0], dz = z[1] - a[1], n = Math.hypot(dx, dz) || 1, base = P.length / 3; run += .8; const end = Math.min(1, i / 7, (pts.length - 1 - i) / 7); for (let j = 0; j <= X; j++) { const s = (j / X * 2 - 1) * W, x = RIFT.x + p[0] - dz / n * s, q = p[1] + dx / n * s; P.push(x, height(x, q) + .07, q); U.push(s, run); N.push(dx / n, l === FAULTS[0] ? end : Math.max(.55, end)); } if (i) for (let j = 0; j < X; j++) { const c = base + j, d = c - X - 1; I.push(d, c, d + 1, d + 1, c, c + 1); } }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('k', new THREE.Float32BufferAttribute(N, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { gape: { value: 0 }, lit: { value: new THREE.Color(1, 1, 1) }, fogC: { value: new THREE.Color() } },
    vertexShader: 'attribute vec2 k;varying vec2 u;varying vec2 q;varying float vz,y;void main(){u=uv;q=k;y=position.y;vec4 v=viewMatrix*vec4(position,1.);vz=-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader: `uniform float gape;uniform vec3 lit,fogC;varying vec2 u;varying vec2 q;varying float vz,y;float h(float n){return fract(sin(n*91.7)*4375.5);}float n1(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}
      void main(){if(y<-.05)discard;float sd=sign(u.x),j=(n1(u.y*1.3+sd*37.)-.5)*.55+(n1(u.y*3.7+sd*11.)-.5)*.22,w=(${FAULT_W.toFixed(2)}*gape+.09+j*(.12+gape*.75))*q.y,a=abs(u.x);if(a>w+.42)discard;
      vec3 rim=vec3(.16,.105,.075),c;float al=1.;if(a>w){c=rim;al=smoothstep(w+.42,w,a)*(.45+gape*.5);}
      else{float up=u.x*q.x,t=clamp((w+up)/(2.*w+.01),0.,1.);c=mix(vec3(.10,.062,.045),vec3(.008,.006,.01),smoothstep(0.,.42+.1*n1(u.y*2.),t));c*=.75+.5*n1(u.y*5.+t*6.);al=mix(.7,1.,smoothstep(0.,.2,gape));}
      gl_FragColor=vec4(mix(c*lit*1.4,fogC,smoothstep(48.,105.,vz)),al);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = 1; return m;
}
