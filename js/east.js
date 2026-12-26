// 바다 건너 두 번째 섬 '해돋이땅': 지형, 자원, 생물. world.js와 houses.js 다음, game.js 앞에 읽는다
// 첫 섬의 땅과 채집물 번호(id)는 저장 기록에 쓰이므로 그대로 두고, 동쪽(x > MID)에만 덧붙인다
const MESA = { x: 24, z: -26 }, POOL = { x: -20, z: -22 };
const mesaAt = (u, z) => smooth(36, 14, Math.hypot(u - MESA.x, (z - MESA.z) * 1.15) + (fbm(u * .07 + 3, z * .07) - .5) * 20);
function eastHeight(u, z) {
  const d = Math.hypot(u * .96, z) / 88 + (fbm(u * .024 + 70, z * .024 + 31) - .5) * .46;
  let h = lerp(-6, 1.6, smooth(1.12, .84, d)) + smooth(.86, .5, d) * (.9 + fbm(u * .05 + 20, z * .05) * 1.9);
  const m = mesaAt(u, z) * 3, k = Math.floor(m); h += (k + smooth(.45, .95, m - k)) * 2.3; // 층층이 깎인 고원
  return lerp(h, -.3, smooth(10, 5.5, Math.hypot(u - POOL.x, z - POOL.z) + (fbm(u * .2, z * .2) - .5) * 5));
}
function eastBiome(u, z, h) {
  const pool = Math.hypot(u - POOL.x, z - POOL.z); if (h < -.1) return pool < 14 ? 'spring' : 'sea'; if (pool < 13) return 'spring';
  if (h < 1.55) return 'redshore'; if (mesaAt(u, z) > .3) return 'mesa'; return fbm(u * .034 + 90, z * .034 + 17) > .51 ? 'glow' : 'gold';
}
{ const h0 = height, b0 = biome, l0 = isLake;
  height = (x, z) => x < MID ? h0(x, z) : eastHeight(x - EAST.x, z);
  biome = (x, z, h = height(x, z)) => x < MID ? b0(x, z, h) : eastBiome(x - EAST.x, z, h); }
let isPool = (x, z) => x > MID && Math.hypot(x - EAST.x - POOL.x, z - POOL.z) < 13;
Object.assign(BIOMES, { redshore: '붉은모래 해변', gold: '금물결벌', glow: '푸른등 숲', mesa: '층층고원', spring: '김서린 샘' });
Object.assign(GROUND, { redshore: 0xdf9c74, gold: 0xb3964c, glow: 0x4c7a78, mesa: 0xba6844, spring: 0xd9c4a4 });

// ---- 자원
const LOGS = (c1, c2) => [c(.32, .32, 1.4, 8, c1, 0, 0, 0, 0, .5, 1.57), c(.26, .26, 1.42, 8, c2, 0, 0, 0, 0, .5, 1.57)];
Object.assign(ITEMS, {
  bluewood: { n: '푸른등나무', w: 2, m: LOGS(0x2c3f5c, 0x8fc9d6) },
  amber: { n: '호박석', w: 1, m: [rk(.55, 0xf09a2a, 0xffd070, 0, 0, 0, .85, 1.15, .8), rk(.28, 0xe07f1c, 0xffc050, .45, -.25, .2)] },
  cotton: { n: '솜방울', w: .5, m: [s(.36, 0xfffaf0, 0, .2, 0), s(.27, 0xf6eee0, -.3, .02, .1), s(.27, 0xfffaf0, .3, .04, .08), c(.03, .05, .6, 5, 0x7a5236, 0, -.38, 0)] },
  melon: { n: '물박', w: 1, food: 16, m: [L([0x2f8f8d, 0x57b59a, 0xbfe3b0], [[0, 0, -.62, .02, .02], [0, 0, -.45, .34, .32], [0, 0, 0, .5, .46], [0, 0, .45, .34, .32], [0, 0, .62, .02, .02]], { pat: { n: 5, c: 0x1f6f72 }, r: [0, .9, 0], p: [0, 0, 0] }), c(.03, .04, .3, 5, 0x5f8f3c, .45, .22, .35, .6)] },
  melonsoup: { n: '물박죽', w: 1, food: 55, heal: 20, warm: 30, m: [c(.6, .4, .5, 9, 0x2f8f8d, 0, -.1, 0, .35), c(.5, .5, .06, 9, 0xf3d48f, 0, .14, .09, .35), s(.1, 0xbfe3b0, .15, .22, .1), s(.09, 0x5aa553, -.15, .2, .15)] },
  quilt: { n: '솜누비옷', gear: 1, m: [b(.86, .95, .46, 0xf3e6cf, 0, 0, 0), b(.38, .4, .42, 0xf3e6cf, .58, .28, 0), b(.38, .4, .42, 0xf3e6cf, -.58, .28, 0), ...[-.25, 0, .25].map(y => b(.88, .035, .48, 0xc98a5a, 0, y, 0)), b(.12, .95, .48, 0x2f8f8d, 0, 0, 0)] },
  charm: { n: '호박목걸이', gear: 1, m: [...[...Array(12)].map((_, i) => s(.07, i % 2 ? COL.bone : 0x2f8f8d, Math.cos(i * .5236) * .5, .2 + Math.sin(i * .5236) * .5, 0)), rk(.26, 0xf09a2a, 0xffd070, 0, -.42, .05, .8, 1.15, .7)] },
  glaive: { n: '호박날창', tool: 1, dur: 190, dmg: 42, range: 3.3, sta: 9, tip: 1.45, crit: .14, m: [L([0x24344c, 0x3b5575, 0x7fb3c4], [[0, -1.25, 0, .01, .01], [0, -1.1, 0, .055, .055], [0, 0, 0, .05, .05], [0, .95, 0, .06, .06], [0, 1.1, 0, .04, .04]], { seg: 8 }), L([0xc86a12, 0xf5a634, 0xffe09a], [[-.04, .95, 0, .05, .05], [.05, 1.15, 0, .16, .06], [.16, 1.45, 0, .13, .045], [.12, 1.78, 0, .06, .03], [-.02, 2.02, 0, .004, .004]], { seg: 10 }), c(.09, .09, .12, 8, 0x2f8f8d, 0, .9, 0), c(.075, .075, .22, 8, COL.rope, 0, .72, 0)] },
});
Object.assign(NODES, {
  lampwood: { n: '푸른등나무', verb: '베기', hp: 6, tool: 'axe', alt: { branch: 1 }, out: [['bluewood', 1, 1], ['branch', .4, 1]], col: .5, back: 300 },
  dawnpine: { n: '노을솔', verb: '베기', hp: 5, tool: 'axe', alt: { branch: 1 }, out: [['wood', 1, 1], ['branch', .4, 1]], col: .5, back: 260 },
  amber: { n: '호박바위', verb: '캐기', hp: 6, tool: 'pick', out: [['amber', .55, 1], ['stone', .5, 1]], col: 1, back: 360 },
  cotton: { n: '솜방울풀', verb: '따기', hp: 2, out: [['cotton', 1, 2]], back: 170 },
  melon: { n: '물박덩굴', verb: '따기', hp: 2, out: [['melon', 1, 1]], back: 190 },
});
const REDBARK = [0x7a3d28, 0x9c5236, 0xc27a50], BLUEBARK = [0x223049, 0x33486a, 0x567a96];
Object.assign(NODE_M, {
  lampwood: { m: [L(BLUEBARK, [[0, -.1, 0, .4, .4], [-.03, .4, 0, .2, .2], [.1, 1.4, 0, .15, .15], [-.1, 2.5, .05, .12, .12], [.1, 3.7, 0, .06, .06], [.1, 4, 0, .01, .01]]), L(BLUEBARK, [[0, 1.9, 0, .08, .08], [.5, 2.3, .15, .06, .06], [1.05, 2.35, .3, .02, .02]], { seg: 7 }), L(BLUEBARK, [[-.05, 2.3, 0, .08, .08], [-.5, 2.8, -.2, .05, .05], [-1, 2.85, -.35, .02, .02]], { seg: 7 }),
    ...[[1.02, 2.02, .3], [-.98, 2.5, -.33], [.55, 1.98, .16], [-.55, 2.42, -.2]].map(([x, y, z], i) => s(i < 2 ? .13 : .1, i % 2 ? 0xa9f4ff : 0xfff0b0, x, y, z, .85, 1.25, .85))], leaf: () => foliage([[.9, 2.7, .3, .75, .3, 16, .46], [-.85, 3.15, -.3, .8, .32, 17, .46], [.1, 4, 0, 1.05, .42, 26, .5], [-.1, 3.4, .6, .7, .3, 12, .44]], 0x1d3f63, 0x6cc4c9, 21) },
  // 붉은 줄기 위에 구름처럼 층진 잎을 얹은 소나무
  dawnpine: { m: [L(REDBARK, [[0, -.1, 0, .38, .38], [.05, .4, 0, .2, .2], [.3, 1.3, .05, .16, .16], [.12, 2.3, -.05, .13, .13], [.34, 3.2, 0, .08, .08], [.36, 3.5, 0, .01, .01]]), L(REDBARK, [[.24, 1.5, 0, .08, .08], [.7, 1.85, .1, .06, .06], [1.15, 1.95, .15, .02, .02]], { seg: 7 }), L(REDBARK, [[.16, 2.1, 0, .08, .08], [-.4, 2.4, -.1, .05, .05], [-.9, 2.5, -.2, .02, .02]], { seg: 7 })],
    leaf: () => foliage([[1.1, 2.15, .15, .72, .22, 15, .42], [-.85, 2.72, -.2, .8, .24, 17, .42], [.35, 3.6, 0, .95, .3, 24, .46]], 0x4d5a24, 0xd9b04a, 33) },
  amber: { m: [rk(1, 0x8a5540, 0xb87a58, 0, .4, 0, 1.12, .8, 1), ...[[.3, .95, .3, .3], [-.4, .9, .28, .24], [.02, 1.15, -.2, .34], [.72, .5, .05, .2], [-.72, .42, -.12, .22]].map(([x, y, z, q], i) => rk(q, i % 2 ? 0xe8871c : 0xf5a634, 0xffdd8a, x, y, z, .8, 1.25, .8))] },
  cotton: { film: bladeSet(8, .7, .24, 0x6f7f3c, 0xc9b765, .04), m: [[0, .9, 0], [.24, .72, .1], [-.2, .76, .14], [.05, .66, -.22]].flatMap(p => [c(.014, .02, p[1], 5, 0x8a7a45, p[0], p[1] / 2, p[2]), s(.13, 0xfffaf0, ...p), s(.09, 0xf4ead8, p[0] + .09, p[1] - .04, p[2] + .04), s(.09, 0xfffaf0, p[0] - .08, p[1] - .03, p[2] - .05)]) },
  melon: { film: [0, 1, 2, 3, 4].flatMap(i => frond(i * 1.26, .7, .06, .2, 0x2f6f55, 0x8fc37a)), m: [[.3, .22, .2, .3], [-.32, .18, .12, .24], [.02, .17, -.36, .22]].map(([x, y, z, q], i) => L([0x2f8f8d, 0x57b59a, 0xbfe3b0], [[0, 0, -q * 1.25, .01, .01], [0, 0, -q * .9, q * .7, q * .66], [0, 0, 0, q, q * .92], [0, 0, q * .9, q * .7, q * .66], [0, 0, q * 1.25, .01, .01]], { seg: 11, pat: { n: 4, c: 0x1f6f72 }, p: [x, y, z], r: [0, i * 1.3, 0] })) },
});
NODE_AO.lampwood = NODE_AO.dawnpine = .8; NODE_AO.amber = .7;
const TREES = ['tree', 'palm', 'lampwood', 'dawnpine'];
let LATE = 1e9; // 이 번호부터는 나중에 더한 채집물이라, 옛 저장의 건물 자리와 겹치면 비켜 준다
Object.assign(DECOR, { lumi: [[0, .3, 0, .13], [.2, .18, .1, .09], [-.14, .14, .15, .07]].flatMap(([x, y, z, q]) => [c(q * .22, q * .32, y, 7, 0xd6eef0, x, y / 2, z), s(q, 0x6fe6ea, x, y, z, 1, .62, 1)]), cairn: [rk(.24, 0xa85a3c, 0xd08a60, 0, .08, 0, 1.2, .6, 1), rk(.15, 0xc97b55, 0, .28, .06, .12), rk(.12, 0x8f4630, 0, -.2, .05, .16)] });
{ const first = scatter; scatter = () => {
  const out = first(), r = rng(90210), table = { redshore: [['palm', .1], ['twig', .15], ['shell', .13], ['pebble', .12], ['melon', .07]], gold: [['cotton', .2], ['reed', .12], ['melon', .07], ['twig', .08], ['pebble', .07], ['rock', .04], ['lampwood', .04]],
    glow: [['lampwood', .5], ['herb', .1], ['twig', .1], ['melon', .05]], mesa: [['amber', .25], ['pebble', .15], ['vein', .06]], spring: [['clay', .16], ['reed', .14], ['herb', .12]] };
  for (let gz = -100; gz < 100; gz += 3.6) for (let gx = -100; gx < 100; gx += 3.6) {
    const x = EAST.x + gx + r() * 2.8, z = gz + r() * 2.8, roll = r(), h = height(x, z), t = table[biome(x, z, h)], sc = .85 + r() * .4, ry = r() * 6.28; if (!t || h < .35) continue;
    let a = 0; for (const [k, p] of t) if (roll < (a += p)) { out.push({ id: out.length, kind: 'node', k, x, z, y: h, sc, ry, hp: NODES[k].hp, back: 0 }); break; }
  }
  // 통나무를 얻는 노을솔. 옛 저장의 번호가 바뀌지 않게 맨 뒤에 따로 더한다
  LATE = out.length; const r2 = rng(60613), share = { redshore: .2, gold: .17, mesa: .12, glow: .07 }, big = out.filter(n => n.x > MID && NODES[n.k].col);
  for (let gz = -100; gz < 100; gz += 4.4) for (let gx = -100; gx < 100; gx += 4.4) {
    const x = EAST.x + gx + r2() * 3.4, z = gz + r2() * 3.4, roll = r2(), h = height(x, z), sc = .85 + r2() * .4, ry = r2() * 6.28; if (h < .5 || !(roll < share[biome(x, z, h)]) || big.some(n => Math.hypot(n.x - x, n.z - z) < 2.2)) continue;
    out.push({ id: out.length, kind: 'node', k: 'dawnpine', x, z, y: h, sc, ry, hp: NODES.dawnpine.hp, back: 0 });
  }
  return out;
}; }

// ---- 생물
Object.assign(BEASTS, {
  fluff: { n: '솜꼬리', hp: 18, spd: 5.2, dmg: 0, ai: 'flee', see: 6, rad: .4, size: 1, count: 9, drop: { cotton: 2, meat: 1 }, xp: 7 },
  sail: { n: '돛등이', hp: 150, spd: 3.1, dmg: 19, ai: 'fight', see: 0, rad: 1.2, size: 1.1, count: 7, drop: { meat: 4, hide: 3, bone: 3 }, xp: 32 },
  dart: { n: '모래송곳', hp: 78, spd: 5.4, dmg: 13, ai: 'hunt', see: 11, rad: .8, size: 1.05, count: 9, drop: { meat: 2, hide: 2, bone: 2 }, xp: 26 },
});
const EASTERN = new Set(['fluff', 'sail', 'dart']), EAST_REGION = { fluff: ['gold', 'glow'], sail: ['gold', 'redshore'], dart: ['mesa', 'glow'] };
const FLUFF = [0xc98f5a, 0xe9bd84, 0xfff1d8], SAILC = [0x3d4a66, 0x7a8aa0, 0xe6d9bd], DARTC = [0xa8623a, 0xd99a5c, 0xf8e3bd];
Object.assign(BEAST_M, {
  fluff: () => ({ body: [L(FLUFF, [[0, .5, -.42, .06, .06], [0, .52, -.25, .22, .23], [0, .5, .05, .25, .25], [0, .56, .3, .16, .18], [0, .6, .4, .04, .04]])],
    head: { p: [0, .62, .34], m: [L(FLUFF, [[0, -.04, -.08, .1, .1], [0, .1, .06, .165, .16], [0, .08, .22, .11, .1], [0, .05, .33, .03, .03]]), ...[-1, 1].flatMap(q => [...eye(q * .125, .14, .15, .042), ...plume2(q * .08, .22, 0, .34, .07, 0xc98f5a, 0xffe3bd, -2.1, q * .5, 0)])] },
    tail: { p: [0, .58, -.4], m: [s(.2, 0xfffaf0, 0, .1, -.16), s(.17, 0xf4ead8, .1, .2, -.26), s(.17, 0xfffaf0, -.1, .22, -.24), s(.15, 0xfffaf0, 0, .33, -.3)] }, legs: [[-.13, .2], [.13, .2], [-.14, -.22], [.14, -.22]].map(p => limb(p[0], .42, p[1], .06, .38, FLUFF, 0x7a5236)) }),
  sail: () => ({ body: [L(SAILC, [[0, .95, -1.35, .16, .16], [0, .98, -.9, .5, .44], [0, .98, 0, .68, .56], [0, 1.02, .8, .52, .46], [0, 1.08, 1.25, .26, .26]], { seg: 16, pat: { n: 6, c: 0x2c3650 } }),
    F(0xe0672f, 0xffd27a, [...Array(15)].map((_, i) => { const t = i / 14, z = -1.15 + t * 2.2, h = Math.sin(t * 3.14) ** .65 * 1.75; return [0, 1.35 + Math.sin(t * 3.1) * .12, z, 0, 1.4 + h + (i % 2 ? .1 : 0), z - .12]; })), ...[...Array(8)].map((_, i) => { const t = (i + .5) / 8, h = Math.sin(t * 3.14) ** .65 * 1.75; return c(.02, .045, h, 5, 0x7a3a2a, 0, 1.4 + h / 2, -1.15 + t * 2.2, -.06); })],
    head: { p: [0, 1.05, 1.15], m: [L(SAILC, [[0, -.02, -.15, .3, .3], [0, .06, .25, .34, .3], [0, .02, .7, .25, .2], [0, -.06, 1.05, .15, .12], [0, -.08, 1.18, .02, .02]], { seg: 14, pat: { n: 3, c: 0x2c3650 } }), ...[-1, 1].flatMap(q => [...eye(q * .27, .2, .42, .06, 0xffc23f), c(0, .05, .2, 5, 0xfaf3e0, q * .14, -.16, .88), L([0xe0672f, 0xf2a04a, 0xffd27a], [[q * .2, .26, .1, .06, .06], [q * .34, .46, -.1, .04, .04], [q * .4, .62, -.34, .005, .005]], { seg: 7 })])] },
    tail: { p: [0, .95, -1.2], m: [L(SAILC, [[0, 0, .15, .34, .32], [0, -.05, -.5, .2, .2], [0, -.08, -1.2, .1, .1], [0, 0, -1.8, .01, .01]].reverse(), { pat: { n: 5, c: 0x2c3650 } })] }, legs: [[-.55, .7], [.55, .7], [-.56, -.75], [.56, -.75]].map(p => limb(p[0], .85, p[1], .2, .8, [0x4c5a76, 0x66768e, 0x7a8aa0], 0x2c3650)) }),
  dart: () => ({ body: [L(DARTC, [[0, 1.15, -.8, .08, .08], [0, 1.16, -.45, .26, .28], [0, 1.14, .05, .32, .34], [0, 1.24, .5, .24, .27], [0, 1.4, .75, .12, .14]], { pat: { spot: 1, n: 9, c: 0x6e3a26 } }), ...[-1, 1].map(q => L(DARTC, [[q * .22, 1.2, .5, .07, .07], [q * .32, 1, .62, .05, .05], [q * .3, .92, .85, .035, .035], [q * .28, .84, .98, .005, .005]], { seg: 7 })), ...[-.5, -.2, .1, .4].map((z, i) => c(0, .07, .3, 5, 0x5f3b26, 0, 1.52 - Math.abs(i - 1.5) * .04, z, -.7))],
    head: { p: [0, 1.35, .65], m: [L(DARTC, [[0, -.08, -.05, .15, .17], [0, .2, .14, .12, .13], [0, .4, .3, .17, .17], [0, .4, .62, .15, .12], [0, .34, .95, .08, .06], [0, .32, 1.05, .01, .01]], { pat: { spot: 1, n: 8, c: 0x6e3a26 } }), L([0x4a2f26, 0x5f3b26, 0x7a5236], [[0, .5, .42, .08, .08], [0, .68, .3, .06, .06], [0, .95, .02, .03, .03], [0, 1.08, -.18, .004, .004]], { seg: 8 }), L([0xfaf3e0, 0xfaf3e0, 0xe9dcc0], [[0, .42, .78, .05, .05], [0, .56, .98, .035, .035], [0, .74, 1.12, .004, .004]], { seg: 7 }), ...[-1, 1].flatMap(q => eye(q * .145, .46, .5, .048, 0x9ff0de))] },
    tail: { p: [0, 1.18, -.6], m: [L(DARTC, [[0, 0, .1, .18, .18], [0, .03, -.5, .1, .1], [0, .12, -1.15, .04, .04], [0, .16, -1.4, .005, .005]].reverse(), { pat: { n: 6, c: 0x6e3a26 } })] }, legs: [limb(-.19, 1.05, 0, .14, .98, DARTC, 0x4a2f26), limb(.19, 1.05, 0, .14, .98, DARTC, 0x4a2f26)] }),
});

// ---- 배
// 물에 잠기는 깊이보다 얕은 곳으로는 들어가지 못한다
const DRAFT = -.7;
BUILDS.boat = { n: '물마루배', r: 2.2, need: { plank: 16, wood: 8, rope: 8, leather: 3 }, water: 1, d: '바다를 건너는 배입니다. 등대에 불을 밝힌 뒤 바닷가에 띄울 수 있고, 한가운데 섬을 둥글게 두른 새로운 땅들로 갈 수 있습니다.',
  m: [L([0x5f3b26, 0x9a6238, 0x7a4a2e], [[0, .5, -2.7, .03, .06], [0, .22, -2.2, .55, .42], [0, .1, -1, .98, .6], [0, .1, .6, 1, .6], [0, .24, 1.9, .62, .5], [0, .62, 2.7, .16, .28], [0, 1, 3.05, .03, .05]], { seg: 16 }), ...[-.56, -.28, 0, .28, .56].map((x, i) => b(.26, .08, 4 - Math.abs(x) * 1.6, i % 2 ? 0xc99655 : COL.pale, x, .66, -.15)),
    ...[-1, 1].map(q => L([COL.dark, COL.dark, COL.dark], [[q * .1, .86, -2.55, .05, .05], [q * .62, .74, -2.05, .06, .06], [q * 1, .72, -.8, .06, .06], [q * 1, .72, .7, .06, .06], [q * .62, .84, 1.9, .06, .06], [q * .06, 1.16, 2.95, .04, .04]], { seg: 7 })),
    c(.07, .11, 4.3, 8, COL.dark, 0, 2.75, .5), { ...c(.05, .05, 3, 6, COL.wood, 0, 4.45, .5, 0, 0, 1.57) }, { ...c(.05, .05, 2.6, 6, COL.wood, 0, 1.75, .56, 0, 0, 1.57) },
    ...[0, 1, 2, 3, 4, 5].flatMap(i => { const y = q => 1.75 + q * .45, z = q => .6 + Math.sin(q / 6 * 3.14) * .55, w = q => 1.22 + q * .035, k = i === 2 || i === 3 ? 0xf0663f : 0xf6ead0; return [F(k, k, [[-w(i), y(i), z(i), -w(i + 1), y(i + 1), z(i + 1)], [w(i), y(i), z(i), w(i + 1), y(i + 1), z(i + 1)]]), F(k, k, [[w(i), y(i), z(i) - .02, w(i + 1), y(i + 1), z(i + 1) - .02], [-w(i), y(i), z(i) - .02, -w(i + 1), y(i + 1), z(i + 1) - .02]])]; }),
    b(1.5, .1, .4, COL.wood, 0, .92, -1.55), b(.08, .9, .5, COL.dark, 0, .4, -2.75), c(.035, .035, 1.1, 6, COL.wood, 0, 1.05, -2.3, 1.2), c(.03, .03, .5, 5, COL.dark, 0, 1.35, 2.75), s(.15, 0xffe27a, 0, 1.65, 2.75), c(.18, .18, .05, 7, COL.dark, 0, 1.82, 2.75), c(.3, .34, .5, 9, COL.straw, .5, .95, -.75)] };
let sail = null, sailZoom = 0, sailV = 0, eastOpen = false, eastDepth = null;
const mine = () => S.blds.find(b => b.k === 'boat');
// 두 번째 섬의 땅과 물깊이, 풀은 배가 생겼을 때 한 번만 만든다
function openEast() {
  if (eastOpen) return; eastOpen = true; scene.add(makeGround(EAST.x, eastCol)); const u = water.material.uniforms; u.tE.value = eastDepth = depthTex(EAST.x); u.east.value = 1;
  growLawn(EAST.x, 131, (b, q, patchy, put, r) => {
    if (b === 'gold') { if (q < .85 * smooth(.15, .5, patchy) + .15) put('tuft', .9 + r() * .95); else if (q > .985) put('poppy', .8 + r() * .5); }
    else if (b === 'glow') { if (q < .3) put('tuft', .7 + r() * .5); else if (q > .955) put('lumi', .8 + r() * .9); else if (q > .93) put('fern', .8 + r() * .7); } else if (b === 'mesa' && q < .06) put('cairn', .7 + r() * .9); else if ((b === 'spring' || b === 'redshore') && q < .08) put('tuft', .6 + r() * .5);
  });
}
// 기록을 불러올 때: 바다 위였다면 배에 태우고, 배가 없으면 뭍으로 옮긴다
function seaLoad() {
  sail = null; sailV = 0; if (mine() || S.x > MID) openEast(); if (S.x > GAPX || S.seen.flat || S.lit2 && mine()) openFlat(); if (S.x > GAPR || S.seen.rift || S.lit3 && mine()) openRift(); if (landAt(S.x) === 4 || S.seen.ember || S.lit4 && mine()) openAsh(); if (landAt(S.x) === 5 || S.seen.hub || S.lit5 && mine()) openHub(); if (height(S.x, S.z) > -.8 || frozenSea(S.x, S.z)) return;
  if (mine()) { sail = mine(); sail.x = pl.x; sail.z = pl.z; } else { const at = [spawn, S.land, S.land3, S.land4, S.land5, S.land6 || HUB_SHORE][landAt(S.x)] || spawn; pl.x = S.x = at.x; pl.z = S.z = at.z; }
}
