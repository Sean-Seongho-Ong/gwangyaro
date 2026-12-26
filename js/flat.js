// 세 번째 섬 '썰물벌': 지형, 바다 높이, 자원, 생물, 건물. poison.js 다음, home.js와 game.js 앞에 읽는다
// 앞의 두 섬처럼 땅 모양과 채집물 번호는 저장 기록에 쓰이므로 바꾸지 않는다
const FLAT = { x: 600, z: 0 }, GAPX = 450; // 두 번째와 세 번째 섬을 가르는 선
let landAt = x => x < MID ? 0 : x < GAPX ? 1 : 2; const LAND_X = [0, EAST.x, FLAT.x];
const KNOLLS = [[28, -20, 19, 4.6], [-36, 16, 16, 4.2], [14, 42, 15, 4], [-14, -40, 16, 4.3], [58, 18, 13, 3.8]];
const CREEKS = [(u, z) => z - 2 - Math.sin(u * .062) * 13 - Math.sin(u * .15 + 1) * 3, (u, z) => u + 6 + Math.sin(z * .055 + 2) * 15 + Math.sin(z * .14) * 3];
function flatHeight(u, z) {
  const d = Math.hypot(u, z * 1.03) / 88 + (fbm(u * .024 + 130, z * .024 + 87) - .5) * .34;
  let h = lerp(-6, -1.5, smooth(1.26, 1.05, d)); h = lerp(h, 1.5, smooth(1.03, .86, d)) + smooth(.86, .55, d) * (.15 + fbm(u * .045 + 9, z * .045 + 60) * .95);
  const wob = (fbm(u * .09 + 4, z * .09 + 33) - .5) * 9; let up = 0; for (const [a, b, r, t] of KNOLLS) up = Math.max(up, smooth(r, r * .42, Math.hypot(u - a, z - b) + wob) * t); h += up;
  const c = Math.min(...CREEKS.map(f => Math.abs(f(u, z)))); return lerp(h, -.5, smooth(4.6, 1.9, c) * smooth(.5, .1, up) * smooth(1, .93, d));
}
function flatBiome(u, z, h) {
  if (h < -.1) return Math.hypot(u, z) < 74 ? 'creek' : 'sea'; if (h < 1.45) return 'mudflat'; if (h > 3.7) return 'knoll'; return fbm(u * .036 + 12, z * .036 + 71) > .5 ? 'reedbed' : 'redmarsh';
}
{ const h0 = height, b0 = biome;
  height = (x, z) => x < GAPX ? h0(x, z) : flatHeight(x - FLAT.x, z);
  biome = (x, z, h = height(x, z)) => x < GAPX ? b0(x, z, h) : flatBiome(x - FLAT.x, z, h); }
Object.assign(BIOMES, { mudflat: '물결갯벌', redmarsh: '붉은나문재밭', reedbed: '부들밭', knoll: '솟을언덕', creek: '갯골' });
Object.assign(GROUND, { mudflat: 0xa8927a, redmarsh: 0xa65f62, reedbed: 0x7f9a5e, knoll: 0x9db062, creek: 0x7f766a });

// ---- 바다 높이. 썰물벌에서만 오르내린다. 값은 재해 일정표(flood.js)가 정한다
let tide = 0, doomOn = false; const hits = (x, L) => doomOn || landAt(x) === L; // doomOn: 별돌이 떨어진 뒤, 네 재해가 모든 섬에 온다
const BERM = 3.75, BERM_R = 7.25;
let ringBy = null, ringN = -1, rings = [];
const levees = () => { if (!S) return []; if (ringBy !== S.blds || ringN !== S.blds.length) { ringBy = S.blds; ringN = S.blds.length; rings = S.blds.filter(b => b.k === 'levee'); } return rings; };
const tideFor = (x, z = 0) => tide ? doomOn ? tide : landAt(x) === 2 ? tide * smooth(148, 117, Math.hypot(x - FLAT.x, z)) : 0 : 0;
// 그 자리의 물 높이. 둑 안쪽에는 밀물이 들지 않는다
function seaAt(x, z) { if (!tide || !doomOn && (x < GAPX || x > 748)) return 0; if (tide > 0) for (const b of levees()) if (Math.hypot(b.x - x, b.z - z) < BERM_R) return 0; return tideFor(x, z); }
// 둑 위를 넘어 다닐 때의 발밑 높이
function groundY(x, z) { const h = height(x, z); for (const b of levees()) { const r = Math.hypot(b.x - x, b.z - z); if (r < 8.6 && r > 5.9) return Math.max(h, lerp(h, BERM, smooth(5.9, 6.9, r) * smooth(8.6, 7.6, r))); } return h; }
const rel = (x, z) => groundY(x, z) - seaAt(x, z); // 물 위로 나온 높이. 음수면 물속
const awash = e => tide > 0 && rel(e.x, e.z) < -.75; // 헤엄쳐야 하는 깊이
let drowned = b => tide > 0 && !b.perch && (doomOn || b.x > GAPX) && !((b.q?.f || 0) > 0) && rel(b.x, b.z) < (b.q ? -.75 : -.5);
let floorLim = (x, z) => Math.min(0, tideFor(x, z)) - .75;

// ---- 자원
Object.assign(ITEMS, {
  cattail: { n: '부들', w: .5, m: [-.3, 0, .28].flatMap((x, i) => [c(.025, .03, 1.5, 6, 0x7f9a4a, x, -.1, i * .1 - .1, 0, 0, -x * .5), c(.1, .1, .5, 9, 0x7a4526, x * 1.35, .5 + i % 2 * .12, i * .1 - .1, 0, 0, -x * .5), c(.02, .03, .2, 5, 0xd8c98a, x * 1.5, .84 + i % 2 * .12, i * .1 - .1, 0, 0, -x * .5)]) },
  salt: { n: '소금수정', w: 1, m: [[0, 0, 0, .3, 1.6], [.32, -.18, .1, .2, 1.3], [-.3, -.2, .06, .22, 1.35], [.05, -.3, .3, .16, 1.2]].map(([x, y, z, r, t]) => rk(r, 0xbfe6ea, 0xffffff, x, y, z, .75, t, .75)) },
  snapper: { n: '밀물돔', w: 3, food: 14, fish: 1, m: [...fishParts(0xe2705a, 0xffc9a0), b(.1, .34, .7, 0xb8483a, 0, .5, 0)] },
  vest: { n: '뜸조끼', gear: 1, m: [...[-.36, -.12, .12, .36].flatMap(x => [c(.13, .13, .95, 9, 0xb98a4e, x, 0, .2), c(.13, .13, .95, 9, 0xa67c42, x, 0, -.2)]), b(1.06, .1, .7, 0xf0663f, 0, .24, 0), b(1.06, .1, .7, 0xf0663f, 0, -.24, 0), ...[-.3, .3].map(x => b(.12, .12, .7, COL.rope, x, .52, 0))] },
});
FISH.snapper = { sea: 1, flood: 1, pull: 1.6, len: 12, w: 14 };
Object.assign(NODES, {
  mangrove: { n: '뿌리나무', verb: '베기', hp: 5, tool: 'axe', alt: { branch: 1 }, out: [['wood', 1, 1], ['branch', .5, 1]], col: .7, back: 260 },
  cattail: { n: '부들', verb: '베기', hp: 2, out: [['cattail', 1, 2]], back: 120 },
  salt: { n: '소금수정', verb: '떼기', hp: 2, out: [['salt', 1, 1]], back: 700 },
  drift: { n: '떠내려온 통나무', verb: '줍기', hp: 2, out: [['wood', 1, 2], ['branch', .4, 1], ['shell', .3, 1]], back: 1e9 },
});
const ROOTC = [0x5a4636, 0x7a6048, 0x9c8062];
Object.assign(NODE_M, {
  mangrove: { m: [L(ROOTC, [[0, 1, 0, .2, .2], [.05, 1.5, 0, .19, .19], [-.06, 2.3, .05, .15, .15], [.04, 3.1, 0, .07, .07], [.04, 3.3, 0, .01, .01]]), ...[...Array(6)].map((_, i) => { const a = i * 1.047 + .3, x = Math.cos(a), z = Math.sin(a), r = .85 + i % 2 * .25; return L(ROOTC, [[x * .06, 1.35, z * .06, .09, .09], [x * r * .55, 1.05, z * r * .55, .075, .075], [x * r * .92, .5, z * r * .92, .06, .06], [x * r, -.15, z * r, .05, .05]], { seg: 5, sub: 2 }); }), L(ROOTC, [[0, 1.9, 0, .08, .08], [.5, 2.35, .2, .05, .05], [.95, 2.5, .35, .02, .02]], { seg: 7 }), L(ROOTC, [[0, 2.1, 0, .08, .08], [-.5, 2.5, -.15, .05, .05], [-.95, 2.65, -.3, .02, .02]], { seg: 7 })],
    leaf: () => foliage([[1, 2.75, .35, .85, .38, 18, .46], [-1, 2.9, -.3, .85, .38, 18, .46], [0, 3.4, 0, 1.1, .45, 28, .5], [.1, 2.9, -.8, .7, .32, 13, .44]], 0x1f5a3e, 0xa9c65a, 47) },
  cattail: { film: bladeSet(12, 1.5, .34, 0x5f8a45, 0xc3d07a, .045), m: [[.1, 1.45, .1], [-.2, 1.25, -.05], [.05, 1.15, -.22], [-.08, 1.5, .18]].flatMap(([x, y, z]) => [c(.016, .02, y, 5, 0x7f9a4a, x, y / 2, z), c(.055, .055, .3, 8, 0x7a4526, x, y, z), c(.01, .014, .14, 5, 0xe0d29a, x, y + .21, z)]) },
  salt: { m: [rk(.5, 0x8f8170, 0xb3a48f, 0, 0, 0, 1.2, .4, 1.1), ...[[0, .34, 0, .2, 2], [.26, .24, .1, .15, 1.7], [-.25, .26, .05, .16, 1.8], [.06, .2, .3, .12, 1.5], [-.08, .2, -.28, .13, 1.6]].map(([x, y, z, r, t]) => rk(r, 0x9fd8e0, 0xffffff, x, y, z, .7, t, .7))] },
  drift: { m: [{ ...L([0x8a745c, 0xa8927a, 0xc4b097], [[0, .18, -1.2, .16, .16], [0, .2, -.4, .19, .18], [.04, .2, .5, .17, .17], [0, .17, 1.15, .13, .13], [0, .17, 1.17, .01, .01]], { seg: 9 }) }, L([0x8a745c, 0xa8927a, 0xc4b097], [[.05, .25, .3, .06, .06], [.32, .5, .5, .04, .04], [.45, .62, .7, .01, .01]], { seg: 6 }), s(.09, 0xf4d8c8, -.24, .06, -.3, 1, .6, 1), s(.07, 0xffffff, .26, .05, -.6, 1, .6, 1), ...[0, 1, 2].map(i => ({ ...b(.5, .02, .07, 0x3f7a5a, -.05 + i * .08, .37, -.5 + i * .12), r: [.2, i * .8, .3] }))] },
});
TREES.push('mangrove'); NODE_AO.mangrove = .8; NODE_AO.salt = .5;
Object.assign(DECOR, { samphire: [...bladeSet(8, .36, .24, 0xa83248, 0xf0937a, .035), ...bladeSet(5, .22, .3, 0xc0455a, 0xffb08a, .04)], ripple: [s(.1, 0xe8dccb, 0, .02, 0, 1.6, .6, 1.6), s(.08, 0xd3a58e, .22, .02, .1, 1, .5, 1)] });
// 채집물은 맨 뒤에 더한다. 소금수정은 물이 멀리 빠졌을 때, 통나무는 홍수가 지나간 뒤에만 나온다(flood.js)
{ const first = scatter; scatter = () => {
  const out = first(), r = rng(72019), solid = [], table = { mudflat: [['twig', .1], ['shell', .16], ['pebble', .1], ['mangrove', .13], ['clay', .05]], redmarsh: [['herb', .08], ['melon', .06], ['twig', .08], ['mangrove', .07], ['pebble', .06], ['cattail', .08]], reedbed: [['cattail', .36], ['reed', .12], ['mangrove', .1], ['clay', .06]], knoll: [['tree', .24], ['bush', .12], ['rock', .07], ['pebble', .08], ['herb', .06], ['vein', .03]] };
  for (let gz = -100; gz < 100; gz += 3.8) for (let gx = -100; gx < 100; gx += 3.8) {
    const x = FLAT.x + gx + r() * 3, z = gz + r() * 3, roll = r(), h = height(x, z), t = table[biome(x, z, h)], sc = .85 + r() * .4, ry = r() * 6.28; if (!t || h < .4) continue;
    let a = 0; for (const [k, p] of t) if (roll < (a += p)) { const n = { id: out.length, kind: 'node', k, x, z, y: h, sc, ry, hp: NODES[k].hp, back: 0 }; out.push(n); if (NODES[k].col) solid.push(n); break; }
  }
  for (const [k, lo, hi, step, p, seed] of [['salt', -2, -1, 5, .3, 5501], ['drift', 1.2, 2.9, 9, .4, 7703]]) { const q = rng(seed); for (let gz = -108; gz < 108; gz += step) for (let gx = -108; gx < 108; gx += step) {
    const x = FLAT.x + gx + q() * step * .8, z = gz + q() * step * .8, roll = q(), h = height(x, z), sc = .9 + q() * .35, ry = q() * 6.28; if (h < lo || h > hi || roll > p || solid.some(n => Math.hypot(n.x - x, n.z - z) < 2)) continue; out.push({ id: out.length, kind: 'node', k, x, z, y: h, sc, ry, hp: 0, back: 0 }); } }
  return out;
}; }

// ---- 생물
const BEAST_LAND = { crane: 2, snap: 2, maw: 2 }, landX = k => LAND_X[BEAST_LAND[k] ?? (EASTERN.has(k) ? 1 : 0)];
Object.assign(BEASTS, {
  crane: { n: '갯두루미', hp: 34, spd: 5.4, dmg: 0, ai: 'flee', see: 7, rad: .5, size: 1.15, count: 7, drop: { feather: 3, meat: 2 }, xp: 11 },
  snap: { n: '뻘물이', hp: 120, spd: 4.5, dmg: 17, ai: 'hunt', see: 9, rad: 1, size: 1.15, count: 8, drop: { meat: 3, hide: 3, bone: 2 }, xp: 34 },
  maw: { n: '밀물아귀', hp: 1200, spd: 3.6, dmg: 28, ai: 'hunt', see: 13, rad: 2.1, size: 1.8, count: 1, boss: 1, drop: { meat: 8, hide: 4, bone: 6, salt: 2, shard: 1 }, xp: 190 },
});
Object.assign(EAST_REGION, { crane: ['mudflat', 'reedbed', 'redmarsh'], snap: ['reedbed', 'mudflat'], maw: ['mudflat'] });
const CRANEC = [0x4a5a66, 0xdfe6e4, 0xffffff], SNAPC = [0x4a4634, 0x7d7350, 0xd6c79a], MAWC = [0x1f3a4a, 0x3f6f78, 0xd9c7a0];
Object.assign(BEAST_M, {
  crane: () => ({ body: [L(CRANEC, [[0, 1.32, -.55, .04, .04], [0, 1.34, -.35, .18, .16], [0, 1.32, 0, .26, .24], [0, 1.4, .3, .15, .16], [0, 1.52, .42, .08, .08]], { seg: 14 }), ...[-1, 1].map(q => L([0x2f3d4a, 0x6d7f8a, 0xa8b6ba], [[q * .2, 1.42, .25, .07, .12], [q * .28, 1.36, -.1, .06, .2], [q * .2, 1.26, -.6, .03, .1], [q * .12, 1.2, -.85, .01, .02]], { seg: 9 }))],
    head: { p: [0, 1.5, .38], m: [L(CRANEC, [[0, -.05, 0, .08, .08], [0, .22, .12, .055, .055], [0, .5, .08, .05, .05], [0, .72, .16, .1, .1], [0, .72, .3, .07, .07]], { seg: 10 }), L([0xe0872f, 0xf0a84a, 0xf0a84a], [[0, .72, .32, .05, .045], [0, .69, .6, .03, .025], [0, .66, .92, .004, .004]], { seg: 8 }), L([0xc93f38, 0xe25a45, 0xe25a45], [[0, .8, .2, .05, .04], [0, .86, .02, .04, .05], [0, .88, -.22, .005, .005]], { seg: 7 }), ...[-1, 1].flatMap(q => eye(q * .085, .75, .23, .03))] },
    tail: { p: [0, 1.32, -.5], m: [...plume2(.05, 0, 0, .5, .1, 0x2f3d4a, 0xdfe6e4, 2.9, .2, 0)] }, legs: [limb(-.12, 1.22, 0, .055, 1.16, [0x3a3f45, 0x565c60, 0x565c60], 0x2f3338), limb(.12, 1.22, 0, .055, 1.16, [0x3a3f45, 0x565c60, 0x565c60], 0x2f3338)] }),
  snap: () => ({ body: [L(SNAPC, [[0, .42, -1, .16, .13], [0, .44, -.6, .42, .28], [0, .46, 0, .54, .34], [0, .44, .55, .42, .28], [0, .42, .85, .24, .2]], { seg: 14, pat: { n: 5, c: 0x37402c } }), ...[-.7, -.35, 0, .35, .65].flatMap(z => [-1, 1].map(q => c(0, .08, .2, 5, 0x3a3a28, q * .17, .78 - Math.abs(z) * .12, z, -.5)))],
    head: { p: [0, .44, .75], m: [L(SNAPC, [[0, 0, -.1, .28, .2], [0, .05, .2, .34, .22], [0, .02, .6, .24, .13], [0, .01, 1.05, .2, .1], [0, 0, 1.2, .04, .03]], { seg: 13, pat: { n: 3, c: 0x37402c } }), L([0xb8a878, 0xd6c79a, 0xe8dcb8], [[0, -.12, 0, .24, .08], [0, -.12, .6, .2, .06], [0, -.1, 1.08, .15, .04], [0, -.1, 1.14, .01, .01]], { seg: 10 }), ...[-1, 1].flatMap(q => [s(.09, 0x7d7350, q * .2, .24, .22), ...eye(q * .22, .29, .27, .06, 0xffc23f), ...[.5, .72, .94].map(z => c(.028, 0, .13, 5, 0xfaf3e0, q * (.24 - z * .04), -.05, z))])] },
    tail: { p: [0, .42, -.9], m: [L(SNAPC, [[0, 0, .15, .24, .2], [0, -.03, -.5, .15, .17], [0, -.08, -1.2, .07, .12], [0, -.08, -1.7, .01, .02]].reverse(), { pat: { n: 6, c: 0x37402c } })] }, legs: [[-.46, .5], [.46, .5], [-.48, -.55], [.48, -.55]].map(p => limb(p[0], .4, p[1], .11, .36, SNAPC, 0x37402c)) }),
  maw: () => ({ body: [L(MAWC, [[0, .95, -1.5, .1, .16], [0, 1, -1, .46, .5], [0, 1.02, -.3, .86, .78], [0, 1, .45, .98, .82], [0, .98, .95, .8, .66]], { seg: 20, pat: { spot: 1, n: 6, c: 0x8fd6cf } }), F(0x2c5a68, 0x8fd6cf, [...Array(11)].map((_, i) => { const t = i / 10, z = -1.2 + t * 1.8; return [0, 1.5 + Math.sin(t * 3) * .28, z, 0, 1.75 + Math.sin(t * 3.14) * .75 + (i % 2 ? .14 : 0), z - .16]; })), ...[-1, 1].map(q => F(0x2c5a68, 0x8fd6cf, [...Array(7)].map((_, i) => { const t = i / 6; return [q * .85, .8 + t * .2, .5 - t * .5, q * (1.35 + Math.sin(t * 3) * .35), .55 + (i % 2 ? .1 : 0), .45 - t * .95]; })))],
    head: { p: [0, .95, .8], m: [L(MAWC, [[0, .1, -.2, .8, .6], [0, .22, .3, .92, .5], [0, .26, .75, .72, .28], [0, .22, 1, .3, .08]], { seg: 18, pat: { spot: 1, n: 5, c: 0x8fd6cf } }), L([0x8a7a5a, 0xc4b088, 0xe4d6b0], [[0, -.3, -.1, .72, .24], [0, -.38, .45, .92, .2], [0, -.3, .98, .72, .14], [0, -.24, 1.2, .3, .05]], { seg: 16 }), L([0x6e2436, 0x8f3044, 0x8f3044], [[0, -.12, .2, .66, .1], [0, -.12, .8, .62, .08], [0, -.14, .98, .3, .03]], { seg: 12 }), ...[...Array(9)].flatMap((_, i) => { const a = (i - 4) * .3, x = Math.sin(a) * .78, z = .28 + Math.cos(a) * .78; return [c(0, .06, .32 + i % 2 * .14, 5, 0xfaf3e0, x, -.12, z, .1), c(.055, 0, .26 + i % 2 * .1, 5, 0xfaf3e0, x * .86, .08, z - .06)]; }), ...[-1, 1].flatMap(q => [s(.17, 0x3f6f78, q * .56, .62, .28), ...eye(q * .62, .68, .38, .11, 0xffe27a)]), L([0x2c5a68, 0x3f6f78, 0x3f6f78], [[0, .62, .1, .07, .07], [0, 1.2, .25, .045, .045], [0, 1.5, .8, .035, .035], [0, 1.3, 1.25, .025, .025]], { seg: 7 }), s(.17, 0xfff3b0, 0, 1.2, 1.3), s(.08, 0xffffff, .05, 1.26, 1.4)] },
    tail: { p: [0, .98, -1.35], m: [L(MAWC, [[0, 0, .2, .4, .44], [0, 0, -.5, .2, .28], [0, .02, -1.05, .08, .16], [0, .02, -1.2, .01, .02]].reverse(), { pat: { spot: 1, n: 5, c: 0x8fd6cf } }), F(0x2c5a68, 0x8fd6cf, [[0, .12, -.95, 0, .75, -1.6], [0, .05, -1.1, 0, .4, -1.85], [0, 0, -1.15, 0, .02, -1.75], [0, -.05, -1.1, 0, -.4, -1.8], [0, -.12, -.95, 0, -.65, -1.5]])] },
    legs: [[-.72, .55], [.72, .55], [-.62, -.7], [.62, -.7]].map(p => limb(p[0], .8, p[1], .22, .74, MAWC, 0x1a2f3a)) }),
});

// ---- 건물
const bermRing = (() => { // 흙을 다져 쌓은 고리. y 0은 땅, 1은 마루
  const P = [], C = [], n = 52, prof = [[6.1, 0], [6.9, .94], [7.25, 1], [7.65, .94], [8.5, 0]], col = [0x7a6248, 0x8f7552, 0x8fa258, 0x8f7552, 0x6f5a44].map(lin), at = (i, j) => { const a = i / n * 6.2832, [r, y] = prof[j], q = r + (hash(i % n, j) - .5) * .22; return [[Math.cos(a) * q, y * 1.9, Math.sin(a) * q], col[j].map(v => v * (.86 + hash(j, i % n) * .24))]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const [a, ca] = at(i, j), [b, cb] = at(i + 1, j), [d, cd] = at(i, j + 1), [e, ce] = at(i + 1, j + 1); P.push(...a, ...d, ...b, ...b, ...d, ...e); C.push(...ca, ...cd, ...cb, ...cb, ...cd, ...ce); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return { k: 'g', g, c: 0 }; })();
Object.assign(BUILDS, {
  stilt: { n: '기둥집', r: 2.2, need: { wood: 10, plank: 6, cattail: 8, rope: 4 }, home: 1, sleep: 1, d: '높은 기둥 위에 얹은 집입니다. 올라가면 홍수가 와도 젖지 않고, 생물도 닿지 못합니다. 주민 1명이 삽니다.',
    m: [...[[-1.45, -1.45], [1.45, -1.45], [-1.45, 1.45], [1.45, 1.45], [0, -1.5], [-1.5, 0], [1.5, 0]].map(([x, z]) => L([0x5a4636, 0x7a6048, 0x9c8062], [[x * 1.12, -.6, z * 1.12, .16, .16], [x, 2.75, z, .12, .12]], { seg: 8, sub: 1 })), ...[-1, 1].flatMap(q => [L([0x6f4c33, 0x8a6342, 0x9c7049], [[q * 1.55, .5, -1.5, .06, .06], [q * 1.5, 2.3, 1.45, .06, .06]], { seg: 6, sub: 1 }), L([0x6f4c33, 0x8a6342, 0x9c7049], [[q * 1.55, .5, 1.5, .06, .06], [q * 1.5, 2.3, -1.45, .06, .06]], { seg: 6, sub: 1 })]),
      ...[...Array(11)].map((_, i) => b(3.7, .11, .34, i % 2 ? 0xb58550 : 0xa67644, 0, 2.8, -1.78 + i * .36)), b(2.7, 1.35, 1.9, 0xc9a468, 0, 3.52, -.75), ...[...Array(9)].map((_, i) => c(.05, .05, 1.36, 6, i % 2 ? 0x9c8042 : 0xb39a58, -1.3 + i * .325, 3.52, .21)), b(.75, 1.05, .08, 0x5f3b26, -.35, 3.4, .25), b(.5, .42, .08, 0xffdf9a, .75, 3.62, .25),
      ...[0, 1, 2, 3, 4].flatMap(i => [-1, 1].map(q => ({ ...b(3.3 - i * .04, .13, .5, i % 2 ? 0xc2a45a : 0xae8f49, 0, 4.22 + i * .2, -.75 + q * (1.15 - i * .25)), r: [q * .62, 0, 0] }))), c(.1, .1, 3.3, 8, 0x7a6048, 0, 5.2, -.75, 0, 0, 1.57),
      ...[-.38, .38].map(x => L([0x7a6048, 0x9c8062, 0x9c8062], [[1.05 + x, 0, 2.75, .05, .05], [1.05 + x, 3.3, 1.85, .05, .05]], { seg: 6, sub: 1 })), ...[...Array(8)].map((_, i) => c(.035, .035, .76, 6, 0xb58550, 1.05, .3 + i * .36, 2.67 - i * .098, 0, 0, 1.57)), ...[-1.75, .45].map(x => c(.05, .05, .75, 6, 0x7a6048, x, 3.2, 1.8)), b(2.25, .07, .07, 0x9c8062, -.65, 3.55, 1.8)] },
  levee: { n: '둑', r: 8.4, need: { clay: 14, stone: 12, cattail: 10, branch: 8 }, flat: 1, ring: 1, d: '흙을 다져 둥글게 쌓습니다. 둘레 일곱 걸음 안의 집과 밭은 홍수에 잠기지 않습니다. 이미 지은 집을 둘러 세울 수 있습니다.', m: [bermRing, ...[...Array(26)].map((_, i) => { const a = i / 26 * 6.2832; return c(.07, .09, 1.5, 6, i % 2 ? 0x7a6048 : 0x8f7552, Math.cos(a) * 7.95, 1, Math.sin(a) * 7.95, 0, i * 1.7, 0); })] },
});
{ const swap = { [0xd2553a]: 0x2f8f9a, [0x2f7f7a]: 0x7a3f56 }, dye = v => Array.isArray(v) ? v.map(dye) : swap[v] ?? v;
  BUILDS.light3 = { n: '썰물등대', r: 2.6, need: { brick: 14, plank: 14, rope: 6, salt: 4, shard: 1 }, light: 1, d: '소금수정 등피에 별조각을 담은 등대입니다. 썰물벌에 세우고 불을 밝히면 홍수가 드물고 얕아집니다.', m: BUILDS.light.m.map(q => ({ ...q, c: dye(q.c), ...(q.path ? { path: q.path.map(p => p.length > 5 ? [...p.slice(0, 5), dye(p[5])] : p) } : {}) })) }; }
const DECK = 2.86; // 기둥집 마루 높이
// 둑은 이미 지은 건물을 둘러 세운다. 고리 위에 걸리는 것만 막는다
function leveeWhy(x, z) {
  if (landAt(x) !== 2 && !(S.fall >= 0)) return '썰물벌에서만 쌓습니다'; const h = height(x, z); if (h < .45) return '마른 땅에 놓으세요'; if (h > 3.4) return '여기는 홍수가 닿지 않는 높은 땅입니다';
  for (let a = 0; a < 12; a++) if (height(x + Math.cos(a * .5236) * 7.25, z + Math.sin(a * .5236) * 7.25) < .2) return '갯골이나 바다에 걸립니다';
  for (const b of S.blds) { const d = Math.hypot(b.x - x, b.z - z); if (b.k === 'levee') { if (d < 15.6) return '다른 둑과 겹칩니다'; } else if (b.k === 'home') { for (let a = 0; a < 24; a++) if (HOME.gap(b, x + Math.cos(a * .2618) * 7.25, z + Math.sin(a * .2618) * 7.25) < 1.3) return '이음집에 걸립니다'; } else if (Math.abs(d - 7.25) < 1.2 + roomOf(b) * .8) return `${BUILDS[b.k].n}에 걸립니다`; } return '';
}
function leveeGeo(b, base) { const g = base.clone(), P = g.attributes.position, h0 = height(b.x, b.z); for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), h = height(b.x + x, b.z + z); P.setY(i, Math.max(h - h0 - .05, lerp(h, BERM, P.getY(i) / 1.9) - h0)); } g.computeVertexNormals(); return g; }

// ---- 땅과 물깊이, 풀은 처음 갈 때 한 번만 만든다
const flatCol = new Float32Array((GN + 1) ** 2 * 3); let flatOpen = false, flatDepth = null;
function openFlat() {
  if (flatOpen) return; flatOpen = true; scene.add(makeGround(FLAT.x, flatCol)); flatDepth = depthTex(FLAT.x);
  growLawn(FLAT.x, 211, (b, q, patchy, put, r) => {
    if (b === 'redmarsh') { if (q < .5 * smooth(.2, .6, patchy) + .05) put('samphire', .9 + r() * .9); else if (q > .9) put('tuft', .6 + r() * .5); }
    else if (b === 'reedbed') { if (q < .6) put('tuft', .9 + r() * .9); else if (q > .985) put('fern', .8 + r() * .6); } else if (b === 'knoll') { if (q < .5) put('tuft', .7 + r() * .6); else if (q > .97) put('flower', .8 + r() * .5); } else if (b === 'mudflat' && q < .08) put(q < .05 ? 'ripple' : 'samphire', .7 + r() * .8);
  });
}
