// 다섯 번째 섬 '불숨섬': 지형, 용암이 흐르는 골짜기, 자원, 생물, 건물. rift.js 다음, home.js와 game.js 앞에 읽는다
// 땅 모양, 골짜기 자리, 채집물 번호는 저장 기록에 쓰이므로 바꾸지 않는다
const FIRE = { x: 1200, z: 0 }, GAPE = 1050; LAND_X.push(FIRE.x);
{ const l0 = landAt; landAt = x => x < GAPE ? l0(x) : 4; }
const VENT = { x: 4, z: -30, r: 6.4 }, SPA = { x: -44, z: 38 };
// 용암은 늘 이 세 골짜기로만 흐른다. 분화구에서 바다까지
const FLOWS = [
  [[4, -23], [7, -12], [1, 0], [6, 12], [-1, 24], [4, 36], [0, 48], [4, 62], [1, 78], [3, 96]],
  [[-2, -27], [-14, -20], [-25, -24], [-37, -16], [-49, -20], [-61, -12], [-75, -16], [-95, -12]],
  [[11, -27], [23, -18], [30, -6], [42, 1], [50, 13], [62, 16], [74, 27], [94, 33]]];
const FLOW_W = 1.9;
{ let k = 0; for (const l of FLOWS) { let run = 0; l.run = l.map((p, i) => i ? run += Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0); l.i = k++; } }
// 가장 가까운 골짜기까지의 거리, 벗어나는 쪽, 어느 골짜기의 몇 걸음째인지
function flowNear(x, z) {
  const u = x - FIRE.x; let m = 1e9, a = 0, b = 1, run = 0, i = 0, ry = 0; for (const l of FLOWS) for (let j = 0; j < l.length - 1; j++) { const [x0, z0] = l[j], dx = l[j + 1][0] - x0, dz = l[j + 1][1] - z0, n = Math.hypot(dx, dz), t = clamp(((u - x0) * dx + (z - z0) * dz) / (n * n), 0, 1), p = u - x0 - dx * t, q = z - z0 - dz * t, d = Math.hypot(p, q); if (d < m) { m = d; i = l.i; run = l.run[j] + n * t; ry = Math.atan2(dx, dz); if (d > .01) { a = p / d; b = q / d; } else { a = -dz / n; b = dx / n; } } }
  return { d: m, a, b, run, i, ry };
}
const flowDist = (x, z) => x < GAPE ? 1e9 : flowNear(x, z).d, ventDist = (x, z) => Math.hypot(x - FIRE.x - VENT.x, z - VENT.z);
function emberHeight(u, z) {
  const d = Math.hypot(u, z * 1.02) / 90 + (fbm(u * .027 + 310, z * .027 + 91) - .5) * .4, v = Math.hypot(u - VENT.x, z - VENT.z), w = v + (fbm(u * .09 + 12, z * .09 + 70) - .5) * 7;
  let h = lerp(-6, 1.7, smooth(1.12, .85, d)) + smooth(.88, .5, d) * (.5 + fbm(u * .045 + 17, z * .045 + 33) * 1.4); const c = smooth(40, 8, w); h += c * (3 + c * 10); if (c > .05) h += (fbm(u * .22, z * .22) - .5) * 1.5 * smooth(.05, .4, c);
  h -= smooth(11, 5.5, v) * 4.2; const f = flowNear(u + FIRE.x, z).d; if (v > 6) h -= smooth(3.6, 1.4, f) * .75 * smooth(.6, 1.5, h);
  return lerp(h, -.3, smooth(9, 5, Math.hypot(u - SPA.x, z - SPA.z) + (fbm(u * .2, z * .2) - .5) * 4));
}
function emberBiome(u, z, h) {
  const p = Math.hypot(u - SPA.x, z - SPA.z); if (h < -.1) return p < 12 ? 'spring' : 'sea'; const v = Math.hypot(u - VENT.x, z - VENT.z); if (v < VENT.r + 1.5 || flowNear(u + FIRE.x, z).d < 2.7 && h > .2) return 'lavabed'; if (p < 20 + (fbm(u * .1 + 5, z * .1) - .5) * 14) return 'oasis'; if (h < 1.4) return 'blacksand'; if (v < 36) return 'cone';
  return fbm(u * .036 + 81, z * .036 + 14) > .53 ? 'charwood' : 'cinder';
}
{ const h0 = height, b0 = biome, p0 = isPool;
  height = (x, z) => x < GAPE ? h0(x, z) : emberHeight(x - FIRE.x, z);
  biome = (x, z, h = height(x, z)) => x < GAPE ? b0(x, z, h) : emberBiome(x - FIRE.x, z, h);
  isPool = (x, z) => p0(x, z) || x > GAPE && Math.hypot(x - FIRE.x - SPA.x, z - SPA.z) < 11; }
Object.assign(BIOMES, { blacksand: '검은모래해변', cinder: '잿빛들', charwood: '숯나무숲', cone: '불숨산', lavabed: '용암 골짜기', oasis: '더운숲' });
Object.assign(GROUND, { blacksand: 0x6a6468, cinder: 0x8a746a, charwood: 0x6d5c55, cone: 0x6a4c44, lavabed: 0x353035, oasis: 0x6a9f58 });

// ---- 자원
const HEATC = [0x8a2a14, 0xe8551f, 0xffc04a];
Object.assign(ITEMS, {
  ember: { n: '불돌', w: 1, m: [rk(.5, 0xd8451c, 0xffb03f, 0, 0, 0, 1.05, .9, 1), rk(.26, 0x3a2f33, 0x5b4a4a, .36, -.18, .2), rk(.22, 0x3a2f33, 0x5b4a4a, -.36, -.2, .16), s(.1, 0xfff0b0, .1, .22, .38)] },
  pouch: { n: '불돌주머니', gear: 1, m: [L([0x7a4a2e, 0xa9653c, 0xc98a55], [[0, -.5, 0, .3, .26], [0, -.3, 0, .5, .42], [0, .1, 0, .46, .4], [0, .34, 0, .2, .18], [0, .52, 0, .3, .26]], { seg: 16 }), c(.23, .23, .09, 14, COL.rope, 0, .33, 0), rk(.2, 0xd8451c, 0xffb03f, 0, -.12, .4), s(.07, 0xfff0b0, .04, -.05, .57)] },
});
Object.assign(NODES, {
  charwood: { n: '숯나무', verb: '베기', hp: 5, tool: 'axe', alt: { branch: 1 }, out: [['wood', 1, 1], ['branch', .5, 1]], col: .5, back: 280 },
  basalt: { n: '검은바위', verb: '캐기', hp: 6, tool: 'pick', out: [['stone', 1, 1], ['flint', .4, 1]], col: 1, back: 280 },
  ember: { n: '불돌', verb: '캐기', hp: 3, tool: 'pick', out: [['ember', 1, 1]], back: 600 },
  glass: { n: '식은 흑요석', verb: '캐기', hp: 2, tool: 'pick', out: [['flint', 1, 2]], back: 600 },
});
const CHARC = [0x1f1b1e, 0x37302f, 0x5a4a44];
Object.assign(NODE_M, {
  charwood: { m: [L(CHARC, [[0, -.1, 0, .36, .36], [0, .4, 0, .23, .23], [-.08, 1.6, .05, .17, .17], [.12, 2.7, 0, .1, .1], [.04, 3.7, -.08, .02, .02]], { seg: 8 }), ...[[1.5, 1, .9, .5], [2, -1, .8, -.3], [2.5, .6, .7, -.8], [2.9, -.5, .5, .7]].map(([y, x, d, z]) => L(CHARC, [[0, y - .15, 0, .08, .08], [x * .5, y + .15, z * .5, .055, .055], [x * d, y + .7, z * d, .012, .012]], { seg: 6, sub: 2 })), ...[[.5, .2], [1.2, .17], [1.9, .13]].map(([y, r], i) => rk(.07, 0xe8551f, 0xffb03f, Math.sin(i * 2) * r, y, Math.cos(i * 2) * r, .7, 1.7, .7))] },
  basalt: { m: [[-.45, .1, .34, 1.1], [.12, -.2, .36, 1.55], [.55, .25, .32, .9], [-.1, .5, .33, .75], [-.55, -.42, .3, .7], [.6, -.4, .28, 1.15]].map(([x, z, r, h], i) => ({ ...c(r * .96, r, h, 6, i % 2 ? 0x57525a : 0x49444c, x, h / 2 - .1, z, 0, i * .3) })).concat([[-.45, .1, .33, 1], [.12, -.2, .35, 1.45], [.55, .25, .31, .8]].map(([x, z, r, h]) => c(r * .9, r * .94, .05, 6, 0x857b80, x, h + .02, z))) },
  ember: { m: [rk(.36, 0xd8451c, 0xffb03f, 0, .2, 0, 1.1, .95, 1), rk(.2, 0xf07a2a, 0xffd070, .4, .12, .16), rk(.3, 0x2f282c, 0x5b4a4a, -.36, .1, .2, 1.1, .7, 1), rk(.22, 0x2f282c, 0x5b4a4a, .22, .08, -.34, 1.2, .7, 1), s(.07, 0xfff0b0, .1, .44, .24)] },
  glass: { m: [[0, .3, 0, .3, 1.5, .1], [.3, .2, .12, .22, 1.3, -.4], [-.28, .18, .1, .2, 1.4, .45]].map(([x, y, z, r, t, a]) => ({ ...rk(r, 0x17141f, 0x6f6a8f, x, y, z, .75, t, .75), r: [0, 0, a] })) },
});
TREES.push('charwood'); NODE_AO.charwood = .8; NODE_AO.basalt = .6; NODE_AO.ember = .3;
Object.assign(DECOR, { cindergrass: [...bladeSet(8, .34, .26, 0x5a3f3a, 0xd08a5a, .035)], cinderrock: [rk(.16, 0x3f393f, 0x6f6468, 0, .05, 0, 1.2, .7, 1), rk(.1, 0x3f393f, 0x6f6468, .22, .03, .1)] });
{ const first = scatter; scatter = () => {
  const out = first(), r = rng(120517), table = { blacksand: [['pebble', .16], ['twig', .12], ['shell', .1], ['clay', .06], ['basalt', .03]], cinder: [['pebble', .13], ['basalt', .06], ['charwood', .05], ['twig', .06], ['reed', .05], ['herb', .04], ['bush', .03]], charwood: [['charwood', .34], ['twig', .14], ['basalt', .04], ['bush', .03]], cone: [['basalt', .17], ['pebble', .1], ['vein', .05]], oasis: [['palm', .2], ['bush', .14], ['herb', .12], ['reed', .1], ['melon', .08], ['cotton', .05]] };
  for (let gz = -100; gz < 100; gz += 3.9) for (let gx = -100; gx < 100; gx += 3.9) {
    const x = FIRE.x + gx + r() * 3, z = gz + r() * 3, roll = r(), h = height(x, z), t = table[biome(x, z, h)], sc = .85 + r() * .4, ry = r() * 6.28; if (!t || h < .4) continue; const near = flowDist(x, z);
    let a = 0; for (const [k, p] of t) if (roll < (a += p)) { if (near < (NODES[k].col ? 4.4 : 3.2) || ventDist(x, z) < 13) break; out.push({ id: out.length, kind: 'node', k, x, z, y: h, sc, ry, hp: NODES[k].hp, back: 0 }); break; }
  }
  // 불돌과 흑요석은 골짜기 안에 있고, 용암이 식은 동안에만 드러난다(volcano.js)
  const q = rng(5521); for (const l of FLOWS) for (let i = 1; i < l.length - 1; i++) for (let t = .1; t < 1; t += .2) { const [x0, z0] = l[i], [x1, z1] = l[i + 1], n = Math.hypot(x1 - x0, z1 - z0), o = (q() - .5) * 2.4, x = FIRE.x + lerp(x0, x1, t) - (z1 - z0) / n * o, z = lerp(z0, z1, t) + (x1 - x0) / n * o, k = q() < .55 ? 'ember' : 'glass', sc = .85 + q() * .3, ry = q() * 6.28, h = height(x, z); if (h < .3 || q() > .85) continue; out.push({ id: out.length, kind: 'node', k, x, z, y: h + .06, sc, ry, hp: 0, back: 0, run: l.run[i] + n * t, flow: l.i }); }
  // 홍수가 지나간 썰물벌의 갯벌에 남는 소금수정(flood.js). 채집물 번호가 바뀌지 않게 맨 뒤에 더한다
  const p = rng(8821), big = out.filter(n => landAt(n.x) === 2 && n.k !== 'drift' && n.k !== 'salt'); for (let gz = -96; gz < 96; gz += 8) for (let gx = -96; gx < 96; gx += 8) { const x = FLAT.x + gx + p() * 7, z = gz + p() * 7, roll = p(), sc = .8 + p() * .3, ry = p() * 6.28, h = height(x, z); if (h < .55 || h > 1.42 || roll > .8 || big.some(n => Math.hypot(n.x - x, n.z - z) < (NODES[n.k].col ? 3 : 1.2))) continue; out.push({ id: out.length, kind: 'node', k: 'salt', dry: 1, x, z, y: h, sc, ry, hp: 0, back: 0 }); }
  return out;
}; }

// ---- 생물
Object.assign(BEAST_LAND, { slag: 4, wisp: 4, crest: 4 });
Object.assign(BEASTS, {
  slag: { n: '잿등이', hp: 230, spd: 3, dmg: 24, ai: 'fight', see: 0, rad: 1.2, size: 1.15, count: 7, drop: { meat: 4, hide: 3, bone: 2, stone: 2 }, xp: 44 },
  wisp: { n: '불씨꼬리', hp: 150, spd: 5.8, dmg: 21, ai: 'hunt', see: 11, rad: .8, size: 1.1, count: 8, drop: { meat: 2, hide: 2, feather: 2, bone: 1 }, xp: 46 },
  crest: { n: '불벼슬', hp: 2000, spd: 4.2, dmg: 32, ai: 'hunt', see: 15, rad: 2.2, size: 1.8, count: 1, boss: 1, drop: { meat: 9, hide: 7, bone: 6, ember: 3, shard: 1 }, xp: 300 },
});
Object.assign(EAST_REGION, { slag: ['cinder', 'cone'], wisp: ['charwood', 'cinder'], crest: ['cinder'] });
const SLAGC = [0x2f2a2f, 0x5a4a48, 0xb89a80], WISPC = [0x2a2024, 0x7a3a2a, 0xe8b070], CRESTC = [0x241c22, 0x4f3238, 0xc98a5a];
const seam = (x, y, z, r, sx = 1, sy = 1, sz = 1) => rk(r, 0xf0601f, 0xffc04a, x, y, z, sx, sy, sz);
Object.assign(BEAST_M, {
  slag: () => ({ body: [L(SLAGC, [[0, .7, -1.05, .14, .12], [0, .74, -.75, .58, .38], [0, .78, 0, .78, .48], [0, .74, .65, .58, .38], [0, .72, .92, .24, .2]], { seg: 16 }), seam(0, 1.08, -.05, .6, 1.12, .62, 1.3), ...[[0, 1.42, 0, .42], [-.46, 1.24, .32, .32], [.46, 1.24, .32, .32], [-.46, 1.24, -.4, .32], [.46, 1.24, -.4, .32], [0, 1.28, .62, .29], [0, 1.26, -.72, .29], [-.68, 1, -.03, .26], [.68, 1, -.03, .26]].map(([x, y, z, r], i) => rk(r, i % 2 ? 0x3f393f : 0x4a434a, 0x857a7c, x, y, z, 1, .7, 1))],
    head: { p: [0, .72, .85], m: [L(SLAGC, [[0, 0, -.1, .2, .19], [0, .06, .2, .24, .22], [0, .04, .5, .19, .16], [0, -.02, .7, .05, .05]], { seg: 13 }), rk(.17, 0x3f393f, 0x857a7c, 0, .24, .2, 1.1, .7, 1), ...[-1, 1].flatMap(q => eye(q * .19, .11, .4, .05, 0xffa63f))] },
    tail: { p: [0, .7, -.95], m: [L(SLAGC, [[0, 0, .1, .2, .17], [0, -.05, -.45, .12, .1], [0, -.1, -.85, .02, .02]].reverse()), rk(.15, 0x3f393f, 0x857a7c, 0, .07, -.4)] }, legs: [[-.55, .55], [.55, .55], [-.56, -.55], [.56, -.55]].map(p => limb(p[0], .66, p[1], .19, .6, SLAGC, 0x231f24)) }),
  wisp: () => ({ body: [L(WISPC, [[0, 1, -.8, .08, .08], [0, 1.02, -.45, .23, .24], [0, 1, .05, .29, .3], [0, 1.1, .5, .21, .23], [0, 1.26, .74, .11, .13]], { pat: { n: 8, c: 0x1c1519 } }), ...[-1, 1].flatMap(q => [L(WISPC, [[q * .22, 1.06, .5, .07, .07], [q * .36, .86, .68, .05, .05], [q * .32, .74, .94, .03, .03]], { seg: 7 })])],
    head: { p: [0, 1.22, .64], m: [L(WISPC, [[0, -.08, -.05, .13, .15], [0, .16, .12, .11, .12], [0, .32, .3, .16, .15], [0, .3, .62, .12, .1], [0, .24, .94, .05, .04], [0, .23, 1, .01, .01]]), ...[-1, 1].flatMap(q => [...eye(q * .13, .37, .5, .045, 0xffe27a), L([0x7a3a2a, 0xe8551f, 0xffc04a], [[q * .1, .44, .3, .05, .05], [q * .16, .6, .1, .035, .035], [q * .2, .68, -.12, .005, .005]], { seg: 6 })])] },
    tail: { p: [0, 1.04, -.6], m: [L(WISPC, [[0, 0, .1, .16, .16], [0, .06, -.5, .09, .09], [0, .22, -1.1, .05, .05], [0, .34, -1.35, .02, .02]].reverse()), ...[0, 1, 2].flatMap(i => plume2(.02, .24 + i * .05, -1.05 - i * .1, .6 - i * .1, .13, 0xe8451c, 0xffd060, 2.3 + i * .35, .3, 0)), seam(0, .36, -1.36, .13, 1, 1.4, 1)] }, legs: [limb(-.18, .94, 0, .13, .88, WISPC, 0x1c1519), limb(.18, .94, 0, .13, .88, WISPC, 0x1c1519)] }),
  crest: () => ({ body: [L(CRESTC, [[0, 1.75, -1.35, .16, .18], [0, 1.78, -.85, .5, .56], [0, 1.74, 0, .66, .74], [0, 1.9, .7, .52, .58], [0, 2.15, 1.05, .32, .36]], { seg: 18, pat: { n: 6, c: 0x17121a } }), ...[-.8, -.35, .1, .5].flatMap((z, i) => [-1, 1].map(q => seam(q * (.5 + (i % 3) * .06), 1.95 - (i % 2) * .22, z, .15, .5, .8, 1.5))), ...[...Array(7)].map((_, i) => ({ ...c(0, .13, .5 - Math.abs(i - 3) * .05, 6, i % 2 ? 0x3a2a30 : 0x59383a, 0, 2.5 - Math.abs(i - 3.4) * .06, .7 - i * .3), r: [-.45, 0, 0] })), ...[-1, 1].flatMap(q => [L(CRESTC, [[q * .42, 1.8, .85, .12, .12], [q * .6, 1.5, 1.05, .08, .08], [q * .52, 1.36, 1.35, .05, .05]], { seg: 7 }), c(0, .045, .3, 5, 0xf0e6cc, q * .52, 1.3, 1.5, 2.2)])],
    head: { p: [0, 2.15, .95], m: [L(CRESTC, [[0, -.05, -.1, .32, .36], [0, .2, .2, .36, .38], [0, .24, .6, .38, .34], [0, .16, 1.05, .28, .24], [0, .1, 1.35, .16, .14], [0, .08, 1.42, .02, .02]], { seg: 16 }), L([0x3a2a30, 0x6f4a44, 0xc98a5a], [[0, -.12, .1, .2, .12], [0, -.18, .6, .27, .1], [0, -.16, 1.1, .18, .07], [0, -.14, 1.28, .02, .02]], { seg: 12 }), ...[...Array(8)].map((_, i) => c(.045, 0, .15, 5, 0xfff2d6, (i % 2 ? 1 : -1) * (.3 - Math.floor(i / 2) * .045), 0, .62 + Math.floor(i / 2) * .2)), ...[-.14, 0, .14].flatMap((x, i) => [0, 1, 2, 3].flatMap(j => plume2(Math.abs(x) + .01, .5 - j * .02, .5 - j * .2, .95 - j * .1 - Math.abs(x) * 1.6, .17, 0xb8220f, 0xff8a2a, -2.3 - j * .14, .12 + Math.abs(x), 0))), ...[-1, 1].flatMap(q => eye(q * .34, .34, .62, .075, 0xffd23f))] },
    tail: { p: [0, 1.75, -1.1], m: [L(CRESTC, [[0, 0, .2, .4, .44], [0, .02, -.7, .25, .28], [0, .12, -1.6, .12, .13], [0, .2, -2.2, .02, .02]].reverse(), { pat: { n: 6, c: 0x17121a } }), ...[-.3, -.8, -1.3].map(z => seam(0, .3 - z * -.08, z, .13, .6, .8, 1.6))] }, legs: [limb(-.42, 1.62, -.05, .3, 1.52, CRESTC, 0x1c1519), limb(.42, 1.62, -.05, .3, 1.52, CRESTC, 0x1c1519)] }),
});

// ---- 건물
{ const swap = { [0xd2553a]: 0x2f2a33, [0x2f7f7a]: 0xd8451c }, dye = v => Array.isArray(v) ? v.map(dye) : swap[v] ?? v;
  BUILDS.light5 = { n: '불숨등대', r: 2.6, need: { brick: 16, plank: 12, rope: 6, ingot: 3, ember: 4, shard: 1 }, light: 1, d: '불돌로 타오르는 마지막 등대입니다. 불숨섬에 세우고 불을 밝히면 화산이 드물고 약하게 터집니다.', m: [...BUILDS.light.m.map(q => ({ ...q, c: dye(q.c), ...(q.path ? { path: q.path.map(p => p.length > 5 ? [...p.slice(0, 5), dye(p[5])] : p) } : {}) })), ...[...Array(9)].map((_, i) => seam(Math.cos(i * .698) * 2.05, .5, Math.sin(i * .698) * 2.05, .2, 1, 1.3, 1))] }; }
BUILDS.dam = { n: '용암둑', r: 2.5, need: { stone: 14, clay: 4 }, d: '불숨섬의 용암 골짜기를 막습니다. 둑 아래쪽으로는 용암이 내려오지 못합니다. 터질 때마다 상하니 고쳐 가며 쓰세요.', m: [...[-2, -1.2, -.4, .4, 1.2, 2].flatMap((x, i) => [rk(.72, 0x5f5a60, 0x9a9090, x, .15, .3, 1, .9, 1), rk(.66, 0x6d666c, 0xa59a98, x + .2, .2, -.35, 1, .9, 1), rk(.55, 0x777076, 0xb3a8a4, x, .85 - Math.abs(x) * .1, 0, 1.1, .85, 1)]), ...[-1.6, -.5, .6, 1.6].map(x => rk(.42, 0x857c80, 0xc0b4ae, x, 1.3 - Math.abs(x) * .14, 0, 1.1, .7, 1)), b(4.6, .16, .2, 0x8a5a38, 0, 1.05, .62), b(4.6, .16, .2, 0x8a5a38, 0, .5, .95)] };
BUILDS.brazier = { n: '불돌화로', r: 1, need: { stone: 8, clay: 4, ember: 2 }, light: 1, d: '꺼지지 않는 불돌(heat stone)을 담은 화로입니다. 비와 물에도 꺼지지 않고 모닥불보다 넓게 데웁니다. 요리도 할 수 있습니다.', m: [c(.62, .8, .3, 12, 0x57525a, 0, .15, 0), c(.34, .42, .5, 10, 0x6d666c, 0, .5, 0), L([0x5f5a60, 0x857c80, 0xa59a98], [[0, .7, 0, .4, .4], [0, .85, 0, .72, .72], [0, 1.08, 0, .84, .84], [0, 1.12, 0, .7, .7], [0, .98, 0, .3, .3]], { seg: 18 }), ...[[0, 0, .36], [.36, .1, .27], [-.34, .14, .26], [.05, -.38, .27], [.1, .4, .24]].map(([x, z, r]) => rk(r, 0xe0501c, 0xffc04a, x, 1.14, z)), ...[0, 2.09, 4.19].map(a => rk(.15, 0x857c80, 0xc0b4ae, Math.cos(a) * .82, 1.12, Math.sin(a) * .82))] };
Object.assign(FRAIL, { light5: .5, dam: .5, brazier: .2 });
const damWhy = (x, z) => { const f = flowNear(x, z); return landAt(x) !== 4 || f.d > 1.7 ? '용암 골짜기 한가운데에 쌓으세요' : height(x, z) < .3 ? '물가에서는 쌓을 수 없습니다' : ventDist(x, z) < 13 ? '분화구에 너무 가깝습니다' : S.blds.some(b => b.k !== 'home' ? Math.hypot(b.x - x, b.z - z) < (BUILDS[b.k].r + 2.5) * .8 : HOME.gap(b, x, z) < 2) ? '다른 건물과 겹칩니다' : ''; };
const flowWhy = (x, z, r) => landAt(x) === 4 && (flowDist(x, z) < 2.4 + r * .75 || ventDist(x, z) < 11 + r) ? '용암이 흐르는 골짜기입니다' : '';
const ashCol = new Float32Array((GN + 1) ** 2 * 3); let ashOpen = false, ashDepth = null, lavaMesh = null;
function openAsh() {
  if (ashOpen) return; ashOpen = true; scene.add(makeGround(FIRE.x, ashCol)); ashDepth = depthTex(FIRE.x); lavaMesh = makeLava(); scene.add(lavaMesh);
  growLawn(FIRE.x, 409, (b, q, patchy, put, r, x, z) => { if (flowDist(x, z) < 3 || ventDist(x, z) < 11) return;
    if (b === 'oasis') { if (q < .5) put('tuft', .8 + r() * .7); else if (q > .95) put('fern', .8 + r() * .7); }
    else if (b === 'cinder') { if (q < .3 * smooth(.25, .6, patchy) + .03) put('cindergrass', .7 + r() * .8); else if (q > .95) put('cinderrock', .7 + r()); } else if (b === 'charwood') { if (q < .1) put('cindergrass', .6 + r() * .6); else if (q > .985) put('spike', .5 + r() * .5); } else if (b === 'cone' && q < .06) put(q < .02 ? 'spike' : 'cinderrock', .7 + r()); else if (b === 'blacksand' && q < .1) put('pebble2', .7 + r() * .8);
  });
}
// 용암: 골짜기를 따라 까는 띠. head까지만 차고, cool이 오르면 검은 껍질이 덮인다. 네 번째 줄은 분화구의 용암못
function makeLava() {
  const P = [], U = [], N = [], I = [], W = 2.5, X = 6;
  for (const l of FLOWS) { const pts = []; l.forEach((p, i) => { if (!i) return; const a = l[i - 1], n = Math.ceil((l.run[i] - l.run[i - 1]) / .8); for (let k = 0; k < n; k++) pts.push([lerp(a[0], p[0], k / n), lerp(a[1], p[1], k / n), lerp(l.run[i - 1], l.run[i], k / n)]); });
    pts.forEach((p, i) => { const a = pts[Math.max(0, i - 2)], z = pts[Math.min(pts.length - 1, i + 2)], dx = z[0] - a[0], dz = z[1] - a[1], n = Math.hypot(dx, dz) || 1, base = P.length / 3, mid = height(FIRE.x + p[0], p[1]); for (let j = 0; j <= X; j++) { const s = (j / X * 2 - 1) * W, x = FIRE.x + p[0] - dz / n * s, q = p[1] + dx / n * s; P.push(x, Math.max(height(x, q) + .08, mid + .2), q); U.push(s, p[2]); N.push(l.i, mid); } if (i) for (let j = 0; j < X; j++) { const c = base + j, d = c - X - 1; I.push(d, c, d + 1, d + 1, c, c + 1); } }); }
  const base = P.length / 3, y = height(FIRE.x + VENT.x, VENT.z) + 1.2; P.push(FIRE.x + VENT.x, y, VENT.z); U.push(0, 0); N.push(3, 9); for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.2832; P.push(FIRE.x + VENT.x + Math.cos(a) * 8.5, y, VENT.z + Math.sin(a) * 8.5); U.push(Math.cos(a) * 8.5, Math.sin(a) * 8.5); N.push(3, 9); if (i) I.push(base, base + i + 1, base + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('k', new THREE.Float32BufferAttribute(N, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { time: { value: 0 }, head: { value: new THREE.Vector3() }, cool: { value: 0 }, fade: { value: 1 }, lit: { value: new THREE.Color(1, 1, 1) }, fogC: { value: new THREE.Color() } },
    vertexShader: 'attribute vec2 k;varying vec2 u;varying vec2 q;varying float vz;void main(){u=uv;q=k;vec4 v=viewMatrix*vec4(position,1.);vz=-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader: `uniform float time,cool,fade;uniform vec3 head,lit,fogC;varying vec2 u;varying vec2 q;varying float vz;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){bool lake=q.x>2.5;float hd=q.x<.5?head.x:q.x<1.5?head.y:head.z,co=lake?0.:cool,ed=0.,al=1.;vec2 p=u;
      if(!lake){float w=${FLOW_W.toFixed(2)}+(n(vec2(u.y*.8,q.x*9.))-.5)*.9;hd-=(1.-abs(u.x)/2.5)*-1.2+1.2;if(u.y>hd||q.y<-1.)discard;float a=abs(u.x);if(a>w)discard;ed=smoothstep(w-.5,w,a);al=smoothstep(0.,.25,w-a)*smoothstep(-1.,0.,q.y);p.y-=time*1.1*(1.-co);ed=max(ed,smoothstep(1.6,0.,hd-u.y)*.8);}else p+=vec2(sin(time*.1),time*.12);
      float c1=n(p*vec2(1.3,.8)),c2=n(p*2.6+7.),r=abs(c1*.65+c2*.35-.5)*2.,crust=smoothstep(.12,.5,r+co*.55-(1.-co)*.06);
      vec3 hot=mix(vec3(.62,.07,.008),vec3(1.05,.34,.03),smoothstep(.34,.0,r)),dark=mix(vec3(.05,.035,.04),vec3(.14,.11,.12),c2)*lit;hot=mix(hot,vec3(.5,.06,.01),co*.7);
      vec3 col=mix(hot,dark,clamp(crust*(.55+.45*co)+ed*.5+smoothstep(.75,1.,co)*.35,0.,1.));gl_FragColor=vec4(mix(col*1.3,fogC,smoothstep(48.,105.,vz)*.8),al*(lake?1.:fade));
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = 1; return m;
}
