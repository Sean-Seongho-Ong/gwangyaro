// 해돋이땅의 독안개: 아이템, 건물, 채집물, 우두머리. east.js 다음, home.js와 game.js 앞에 읽는다
const DETOX = 70; // 해독즙 한 번에 씻기는 독기
Object.assign(ITEMS, {
  mistcap: { n: '안개버섯', w: .5, m: [c(.09, .13, .8, 9, 0xe6dcf0, 0, -.2, 0), s(.44, 0x8a63b8, 0, .22, 0, 1, .62, 1), ...[[.2, .4, .2], [-.22, .42, .1], [.04, .47, -.1], [-.05, .36, .36]].map(p => s(.075, 0xcdf06a, ...p)), c(.05, .07, .45, 8, 0xe6dcf0, .38, -.38, .1), s(.2, 0x9d78c8, .38, -.14, .1, 1, .62, 1)] },
  shard: { n: '별조각', w: 1, m: [rk(.42, 0x3a3f7a, 0x8fa4ff, 0, 0, 0, .8, 1.45, .8), rk(.22, 0x565cb0, 0xd6deff, .34, -.3, .16, .9, 1.3, .9), s(.09, 0xfff3b0, -.12, .3, .3), s(.06, 0xfff3b0, .2, .05, .34)] },
  mask: { n: '숨가리개', gear: 1, m: [L([0xf3e6cf, 0xfffaf0, 0xf3e6cf], [[0, -.4, 0, .3, .2], [0, -.15, .06, .56, .32], [0, .2, .06, .6, .34], [0, .42, 0, .42, .2]], { seg: 16 }), b(1.24, .1, .5, 0x2f8f8d, 0, .06, .08), c(.17, .17, .1, 12, 0x6fae4f, 0, -.02, .4, 1.57), c(.03, .03, .8, 5, COL.rope, .72, .22, -.2, 1.2, 0, .3), c(.03, .03, .8, 5, COL.rope, -.72, .22, -.2, 1.2, 0, -.3)] },
  antidote: { n: '해독즙', w: .5, heal: 15, cure: DETOX, m: [L([0xb5563b, 0xc97b55, 0xc97b55], [[0, -.5, 0, .3, .3], [0, -.2, 0, .46, .46], [0, .15, 0, .36, .36], [0, .34, 0, .17, .17], [0, .5, 0, .2, .2], [0, .52, 0, .01, .01]], { seg: 14 }), c(.13, .15, .18, 9, 0x9c7049, 0, .56, 0), c(.47, .47, .1, 14, 0xcdf06a, 0, -.16, 0)] },
});
Object.assign(NODES, { mistcap: { n: '안개버섯', verb: '따기', hp: 1, out: [['mistcap', 1, 1]], back: 700 } });
Object.assign(NODE_M, { mistcap: { m: [[0, 0, .34, .19], [.25, .1, .22, .12], [-.2, .16, .26, .14]].flatMap(([x, z, h, r]) => [c(r * .24, r * .34, h, 8, 0xe6dcf0, x, h / 2, z), s(r, 0x8a63b8, x, h, z, 1, .66, 1), ...[0, 1, 2].map(i => s(r * .18, 0xcdf06a, x + Math.cos(i * 2.1) * r * .6, h + r * .42, z + Math.sin(i * 2.1) * r * .6))]) } });
// 안개버섯은 번호가 바뀌지 않게 맨 뒤에 더한다. 안개가 낄 때만 돋는다(peril.js)
{ const first = scatter; scatter = () => {
  const out = first(), r = rng(31177), near = out.filter(n => n.x > MID && NODES[n.k].col);
  for (let gz = -96; gz < 96; gz += 7) for (let gx = -96; gx < 96; gx += 7) {
    const x = EAST.x + gx + r() * 5, z = gz + r() * 5, roll = r(), h = height(x, z), p = { glow: .5, gold: .12 }[biome(x, z, h)], sc = .9 + r() * .4, ry = r() * 6.28;
    if (h < .9 || h > 3 || !(roll < p) || near.some(n => Math.hypot(n.x - x, n.z - z) < 1.5)) continue; out.push({ id: out.length, kind: 'node', k: 'mistcap', x, z, y: h, sc, ry, hp: 0, back: 0 });
  }
  return out;
}; }

BUILDS.censer = { n: '향로', r: .9, need: { clay: 6, stone: 4, herb: 3, branch: 2 }, light: 1, clear: 9, d: '약초를 태운 연기가 둘레 아홉 걸음의 독안개를 걷어 냅니다. 해돋이땅의 찰흙과 약초로 만듭니다.',
  m: [...[...Array(9)].map((_, i) => rk(.2, i % 2 ? 0x8a918e : 0x747c7b, 0, Math.cos(i * .698) * .62, .08, Math.sin(i * .698) * .62, 1.1, .8, 1.1)), c(.44, .56, .2, 14, 0x7d7f78, 0, .16, 0), L([0xa9623f, 0xc27a56, 0xd08c68], [[0, .2, 0, .3, .3], [0, .45, 0, .15, .15], [0, .8, 0, .14, .14], [0, 1, 0, .3, .3], [0, 1.25, 0, .54, .54], [0, 1.5, 0, .57, .57], [0, 1.58, 0, .5, .5], [0, 1.54, 0, .42, .42]], { seg: 18 }), c(.43, .43, .06, 14, 0x3a201a, 0, 1.5, 0), ...[[0, 0], [.18, .1], [-.15, .14], [.03, -.2]].map(([x, z]) => s(.12, 0xff8a3c, x, 1.53, z, 1, .6, 1)), ...[0, 1, 2].map(i => rk(.09, 0x4f7d3c, 0x8cc27a, Math.cos(i * 2.1 + .5) * .27, 1.56, Math.sin(i * 2.1 + .5) * .27)), c(.56, .56, .05, 18, 0x2f8f8d, 0, 1.36, 0)] };
// 두 번째 등대는 첫 등대와 같은 뼈대에 빛깔만 바꾼다
{ const swap = { [0xd2553a]: 0xe09a2a, [0x2f7f7a]: 0x33486a }, dye = v => Array.isArray(v) ? v.map(dye) : swap[v] ?? v;
  BUILDS.light2 = { n: '해돋이등대', r: 2.6, need: { brick: 16, plank: 12, rope: 6, shard: 1 }, light: 1, d: '별조각을 품은 옛 등대입니다. 해돋이땅에 다시 세우고 불을 밝히면 독안개가 드물고 옅어집니다.', m: BUILDS.light.m.map(q => ({ ...q, c: dye(q.c), ...(q.path ? { path: q.path.map(p => p.length > 5 ? [...p.slice(0, 5), dye(p[5])] : p) } : {}) })) }; }

// 푸른등 숲의 주인. 안개가 처음 다녀간 뒤에 나타난다
BEASTS.gloom = { n: '늪그늘', hp: 900, spd: 3.7, dmg: 25, ai: 'hunt', see: 13, rad: 2, size: 1.75, count: 1, boss: 1, drop: { meat: 6, hide: 5, bone: 4, mistcap: 3, shard: 1 }, xp: 150 };
EASTERN.add('gloom'); EAST_REGION.gloom = ['glow'];
const GLOOMC = [0x2b2440, 0x57497a, 0xc3cf9a], GLOOML = [0x2b2440, 0x3f3560, 0x6d5f92];
