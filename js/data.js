// 광야로 게임 데이터: 아이템, 제작법, 건물, 생물, 물고기, 목표
// 모델 부품: b=상자 [w,h,d] / c=원기둥 [위r,아래r,h,각] / s=둥근돌 [r]
//           {색, 위치 p, 회전 r, 배율 s}
const b = (w, h, d, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => ({ k: 'b', a: [w, h, d], c, p: [x, y, z], r: [rx, ry, rz] });
const c = (rt, rb, h, n, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => ({ k: 'c', a: [rt, rb, h, n], c: col, p: [x, y, z], r: [rx, ry, rz] });
const s = (r, col, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => ({ k: 's', a: [r], c: col, p: [x, y, z], r: [0, 0, 0], s: [sx, sy, sz] });

const COL = { wood: 0x9a6238, dark: 0x5f3b26, pale: 0xd9ab6b, stone: 0x8d9aa0, stone2: 0x6e7c84, leaf: 0x3f9a5b, straw: 0xe2bd62, rope: 0xd8c08a,
  hide: 0xb87a4b, bone: 0xf1ead6, meat: 0xd9534f, cooked: 0x8c4a2a, clay: 0xc97b55, brick: 0xc05a3e, obs: 0x2c2540, glow: 0x66f0dc, coral: 0xff6b4a };

const fishParts = (body, fin) => [s(.42, body, 0, 0, 0, 1.5, .8, .45), c(0, .34, .5, 4, fin, -.75, 0, 0, 0, 0, -1.57), c(0, .2, .35, 3, fin, 0, .38, 0), s(.06, 0x15252b, .42, .1, .18)];

// w: 무게, food: 포만감, heal: 체력, cat: 분류
const ITEMS = {
  branch: { n: '나뭇가지', w: 1, m: [c(.08, .1, 1.5, 5, COL.wood, 0, 0, 0, 0, 0, 1), c(.04, .06, .6, 5, COL.wood, .3, .35, 0, 0, 0, -.3)] },
  wood: { n: '통나무', w: 2, m: [c(.32, .32, 1.4, 8, COL.dark, 0, 0, 0, 0, .5, 1.57), c(.26, .26, 1.42, 8, COL.pale, 0, 0, 0, 0, .5, 1.57)] },
  stone: { n: '돌', w: 1, m: [s(.55, COL.stone, 0, 0, 0, 1.1, .8, 1)] },
  flint: { n: '흑요석', w: 1, m: [s(.4, COL.obs, 0, 0, 0, .8, 1.4, .7), s(.25, 0x4b3f70, .35, -.25, .1, 1, 1.2, 1)] },
  fiber: { n: '풀섬유', w: 1, m: [-.3, -.15, 0, .15, .3].map(a => c(.02, .07, 1.3, 4, a % .3 ? 0x7cbf5a : 0x5aa553, a, 0, 0, 0, 0, -a * 1.5)) },
  berry: { n: '물때열매', w: 1, food: 9, m: [s(.3, 0x4f6fe0, -.25, 0, 0), s(.3, 0x6a56d8, .25, .05, 0), s(.28, 0x4f6fe0, 0, -.3, .2), b(.5, .06, .25, COL.leaf, .1, .4, 0, 0, 0, .4)] },
  herb: { n: '약초', w: 1, m: [c(.03, .05, .9, 4, 0x4f9a55, 0, -.2, 0), s(.2, 0xf5f0ff, 0, .35, 0, 1.2, .6, 1.2), s(.1, 0xffcf4d, 0, .43, .05), b(.4, .05, .2, COL.leaf, .2, -.1, 0, 0, 0, .5)] },
  clay: { n: '찰흙', w: 1, m: [s(.5, COL.clay, 0, 0, 0, 1.2, .7, 1), s(.25, 0xb56843, .3, .3, 0)] },
  shell: { n: '조개', w: 1, m: [c(.12, .6, .25, 9, 0xf4c7b5, 0, 0, 0, 1.1, 0, 0), c(.05, .3, .3, 9, 0xff9c86, 0, .05, .05, 1.1, 0, 0)] },
  meat: { n: '생고기', w: 1, food: 6, sick: 1, m: [s(.5, COL.meat, 0, 0, 0, 1.2, .7, .9), c(.09, .09, 1, 6, COL.bone, .5, .2, 0, 0, 0, -1), s(.2, 0xf6b5a6, -.2, .22, .2)] },
  hide: { n: '생가죽', w: 1, m: [b(1.1, .1, .8, COL.hide, 0, 0, 0, .7, .3, 0), b(.35, .1, .3, COL.hide, .6, .2, .1, .7, .3, 0)] },
  bone: { n: '뼈', w: 1, m: [c(.1, .1, 1, 6, COL.bone, 0, 0, 0, 0, 0, .9), s(.18, COL.bone, -.4, .36, 0), s(.18, COL.bone, .4, -.36, 0)] },
  feather: { n: '칼깃', w: 1, m: [b(.28, 1.3, .05, 0x1f9e9a, 0, .1, 0, 0, 0, .5), b(.05, 1.6, .08, 0xf4f0e2, 0, 0, .02, 0, 0, .5)] },
  silver: { n: '은빛줄치', w: 1, food: 6, fish: 1, m: fishParts(0xbfd9e2, 0x6aa9c0) },
  flat: { n: '달무늬가자미', w: 1, food: 7, fish: 1, m: fishParts(0xd9c391, 0x9d7f52) },
  moss: { n: '이끼붕어', w: 1, food: 6, fish: 1, m: fishParts(0x7fae5c, 0x4d7a45) },
  lamp: { n: '호롱메기', w: 1, food: 8, fish: 1, m: [...fishParts(0x4a4a78, 0x33335a), s(.14, 0xffe27a, .8, .4, 0)] },
  plate: { n: '갑주고기', w: 2, food: 10, fish: 1, m: [...fishParts(0x8a5e52, 0xd98d5f), b(.5, .5, .5, 0x6b463f, .3, .05, 0, 0, 0, .3)] },
  plank: { n: '널빤지', w: 1, m: [b(1.5, .12, .35, COL.pale, 0, .15, 0, .3, .4, .2), b(1.5, .12, .35, 0xc99655, 0, -.12, .1, .3, .2, .2)] },
  rope: { n: '밧줄', w: 1, m: [c(.5, .5, .16, 10, COL.rope, 0, -.12, 0, .5), c(.46, .46, .16, 10, 0xc2a76c, 0, .03, .08, .5), c(.42, .42, .16, 10, COL.rope, 0, .18, .16, .5)] },
  leather: { n: '무두가죽', w: 1, m: [c(.22, .22, 1.2, 8, 0x8f5230, 0, 0, 0, 0, .4, 1.57), b(1.1, .06, .6, 0xa9653c, 0, -.2, .3, .3, .4, 0)] },
  brick: { n: '벽돌', w: 1, m: [b(.8, .32, .4, COL.brick, -.1, -.2, 0, 0, .4), b(.8, .32, .4, 0xd47253, .1, .15, 0, 0, .1)] },
  arrow: { n: '화살', w: .2, m: [c(.04, .04, 1.6, 5, COL.pale, 0, 0, 0, 0, 0, -.8), c(0, .12, .3, 4, COL.obs, .6, .58, 0, 0, 0, -.8), b(.3, .3, .03, 0x1f9e9a, -.55, -.5, 0, 0, 0, -.8)] },
  bait: { n: '미끼', w: .2, m: [s(.35, 0xe08a6a, 0, 0, 0, 1, .8, 1), s(.2, 0xb95a48, .3, .15, .1)] },
  grilled: { n: '구운 고기', w: 1, food: 30, heal: 6, m: [s(.5, COL.cooked, 0, 0, 0, 1.2, .7, .9), c(.09, .09, 1, 6, COL.bone, .5, .2, 0, 0, 0, -1), b(.5, .05, .06, 0x4a2415, -.1, .32, .2)] },
  grillfish: { n: '생선구이', w: 1, food: 24, heal: 10, m: [...fishParts(0xc98a4a, 0x8c5a2c), c(.03, .03, 2, 4, COL.pale, 0, 0, 0, 0, 0, 1.57)] },
  stew: { n: '섬 해물탕', w: 1, food: 48, heal: 25, warm: 40, m: [c(.6, .4, .5, 9, COL.clay, 0, -.1, 0, .35), c(.5, .5, .06, 9, 0xe8974e, 0, .14, .09, .35), s(.12, 0xffe9c9, .15, .22, .1), s(.12, 0x5aa553, -.15, .2, .15)] },
  salve: { n: '약초 연고', w: .5, heal: 45, m: [c(.4, .45, .45, 8, 0xf4c7b5, 0, 0, 0), c(.33, .33, .08, 8, 0x74c28a, 0, .24, 0)] },
  tide: { n: '물때석', w: 1, m: [s(.5, 0x2bb8b0, 0, 0, 0, .8, 1.4, .8), s(.25, COL.glow, .3, -.3, .2, 1, 1.5, 1)] },
  // 장비 (dur: 내구도)
  axe: { n: '돌도끼', tool: 1, dur: 60, dmg: 8, range: 2.3, m: [c(.06, .07, 1.6, 6, COL.wood, 0, 0, 0), b(.6, .4, .16, COL.stone, .2, .6, 0), b(.2, .22, .22, COL.rope, 0, .6, 0)] },
  pick: { n: '돌곡괭이', tool: 1, dur: 60, m: [c(.06, .07, 1.6, 6, COL.wood, 0, 0, 0), c(0, .14, .7, 4, COL.stone, .38, .62, 0, 0, 0, -1.75), c(0, .14, .7, 4, COL.stone, -.38, .62, 0, 0, 0, 1.75), b(.2, .22, .22, COL.rope, 0, .65, 0)] },
  spear: { n: '돌창', tool: 1, dur: 70, dmg: 13, range: 2.9, m: [c(.05, .05, 2.2, 6, COL.wood, 0, 0, 0), c(0, .13, .45, 4, COL.stone, 0, 1.25, 0), b(.14, .16, .14, COL.rope, 0, 1, 0)] },
  spear2: { n: '흑요석창', tool: 1, dur: 110, dmg: 24, range: 3.2, m: [c(.05, .06, 2.4, 6, COL.dark, 0, 0, 0), c(0, .18, .7, 4, COL.obs, 0, 1.4, 0), b(.16, .2, .16, COL.coral, 0, 1.05, 0), b(.3, .3, .03, 0x1f9e9a, .1, .8, 0)] },
  bow: { n: '깃활', tool: 1, dur: 90, dmg: 18, range: 13, m: [c(.05, .06, .9, 5, COL.wood, .1, .42, 0, 0, 0, .45), c(.06, .05, .9, 5, COL.wood, .1, -.42, 0, 0, 0, -.45), b(.025, 1.6, .025, COL.bone, -.1, 0, 0), b(.14, .3, .12, COL.coral, .27, 0, 0)] },
  rod: { n: '낚싯대', tool: 1, dur: 40, m: [c(.02, .07, 2.4, 6, 0xb5894b, 0, .2, 0, 0, 0, -.2), b(.015, 1.4, .015, COL.bone, .24, .68, 0), s(.09, COL.coral, .24, 0, 0), b(.12, .3, .12, COL.dark, -.2, -.75, 0, 0, 0, -.2)] },
  torch: { n: '횃불', tool: 1, dur: 240, m: [c(.06, .08, 1.2, 6, COL.wood, 0, 0, 0), s(.2, 0xff8a3c, 0, .75, 0, 1, 1.4, 1), s(.12, 0xffe27a, 0, .8, .1, 1, 1.4, 1)] },
  armor: { n: '가죽옷', gear: 1, m: [b(.8, .9, .4, 0x8f5230, 0, 0, 0), b(.35, .35, .38, 0xa9653c, .55, .3, 0), b(.35, .35, .38, 0xa9653c, -.55, .3, 0), b(.84, .12, .44, COL.rope, 0, -.2, 0)] },
  basket: { n: '등짐바구니', gear: 1, m: [c(.55, .42, .9, 9, 0xd0a354, 0, 0, 0), c(.58, .58, .1, 9, 0x9c7132, 0, .45, 0), b(.1, .8, .1, COL.hide, .25, 0, .5), b(.1, .8, .1, COL.hide, -.25, 0, .5)] },
};

// 무기 고르기 창에 나오는 순서
const ARMS = ['', 'axe', 'spear', 'spear2', 'bow'];
const SKILLS = { gather: '채집', craft: '제작', hunt: '사냥', fish: '낚시', build: '건축' };
const STATIONS = { fire: '모닥불', bench: '작업대', rack: '건조대', kiln: '가마' };

// st: 필요 시설, lv: [숙련, 레벨]
const RECIPES = [
  { id: 'axe', need: { branch: 3, stone: 2 }, d: '나무를 베어 통나무를 얻습니다.' },
  { id: 'spear', need: { branch: 3, stone: 2 }, d: '사냥의 기본 무기입니다.' },
  { id: 'pick', need: { branch: 3, stone: 3 }, d: '바위에서 돌과 흑요석을 캡니다.' },
  { id: 'rope', need: { fiber: 3 }, d: '낚싯대와 건물에 두루 쓰입니다.' },
  { id: 'torch', need: { branch: 2, fiber: 2 }, d: '밤에 자동으로 켜져 길을 밝히고 몸을 덥힙니다.' },
  { id: 'rod', need: { branch: 4, rope: 1 }, d: '바다나 호수 앞에서 낚시할 수 있습니다.' },
  { id: 'bait', n: 3, need: { shell: 1, berry: 1 }, d: '입질이 빨라지고 희귀한 물고기가 잘 뭅니다.' },
  { id: 'salve', need: { herb: 2, fiber: 1 }, d: '바르면 체력을 크게 회복합니다.' },
  { id: 'grilled', st: 'fire', need: { meat: 1 }, d: '든든한 한 끼입니다.' },
  { id: 'grillfish', st: 'fire', need: { '@fish': 1 }, d: '물고기 아무거나 한 마리를 굽습니다.' },
  { id: 'stew', st: 'fire', need: { '@fish': 1, shell: 2, herb: 1 }, lv: ['fish', 2], d: '배부르고 따뜻하며 체력도 회복됩니다.' },
  { id: 'plank', n: 2, st: 'bench', need: { wood: 1 }, d: '집을 짓는 기본 자재입니다.' },
  { id: 'arrow', n: 8, st: 'bench', need: { branch: 2, flint: 1, feather: 1 }, d: '깃활에 쓰는 화살입니다.' },
  { id: 'bow', st: 'bench', need: { wood: 1, rope: 2, feather: 2 }, lv: ['hunt', 2], d: '멀리서 사냥할 수 있습니다. 화살이 필요합니다.' },
  { id: 'spear2', st: 'bench', need: { wood: 2, flint: 4, leather: 1 }, lv: ['hunt', 3], d: '큰 생물도 상대할 만한 창입니다.' },
  { id: 'leather', st: 'rack', need: { hide: 2 }, d: '생가죽을 말려 질긴 가죽으로 만듭니다.' },
  { id: 'armor', st: 'bench', need: { leather: 4, rope: 2 }, lv: ['craft', 3], d: '받는 피해가 35% 줄고 추위에 강해집니다.' },
  { id: 'basket', st: 'bench', need: { fiber: 8, rope: 2, leather: 1 }, d: '가방 용량이 50 늘어납니다.' },
  { id: 'brick', n: 2, st: 'kiln', need: { clay: 2, branch: 1 }, d: '튼튼한 건물에 쓰는 자재입니다.' },
];

// r: 차지하는 반경, home: 주민 수용
const roof = (w, h, d, y, col) => [c(.05, w * .72, h, 4, col, 0, y, 0, 0, .785, 0)];
const BUILDS = {
  fire: { n: '모닥불', r: .9, need: { branch: 4, stone: 4 }, light: 1, d: '요리하고 몸을 녹입니다. 맹수가 꺼립니다.',
    m: [...[0, 1, 2, 3, 4, 5, 6].map(i => s(.2, i % 2 ? COL.stone : COL.stone2, Math.cos(i * .9) * .62, .1, Math.sin(i * .9) * .62)), c(.08, .1, 1.1, 5, COL.dark, 0, .3, 0, .9, 0, .5), c(.08, .1, 1.1, 5, COL.wood, 0, .3, 0, -.9, .6, -.4), c(.08, .1, 1.1, 5, COL.dark, 0, .3, 0, .2, 1.4, .9)] },
  bench: { n: '작업대', r: 1.3, need: { wood: 6, stone: 4, rope: 2 }, d: '널빤지와 고급 장비를 만듭니다.',
    m: [b(2.2, .18, 1.1, COL.pale, 0, 1, 0), ...[[-.9, -.4], [.9, -.4], [-.9, .4], [.9, .4]].map(p => b(.18, 1, .18, COL.dark, p[0], .5, p[1])), b(1.9, .1, .8, COL.wood, 0, .35, 0), c(.05, .05, .8, 5, COL.wood, .4, 1.15, .1, 1.57, .6), b(.3, .2, .25, COL.stone, .62, 1.18, .4), s(.22, COL.stone2, -.6, 1.2, 0), b(.5, .25, .4, COL.hide, -.5, .52, 0)] },
  store: { n: '창고', r: 1.7, need: { wood: 6, branch: 6, rope: 2 }, d: '물건을 보관합니다. 근처에서는 창고 재료로도 제작합니다.',
    m: [b(2.6, 1.5, 2, COL.wood, 0, .95, 0), b(2.8, .2, 2.2, COL.dark, 0, .15, 0), b(.9, 1.1, .1, COL.dark, 0, .8, 1.02), b(3, .16, 1.5, 0xe07a55, 0, 2, .62, .5), b(3, .16, 1.5, 0xcf6644, 0, 2, -.62, -.5), c(.35, .4, .8, 8, COL.pale, 1.65, .4, .6), b(.6, .5, .6, COL.straw, -1.6, .3, .7)] },
  hut: { n: '이엉움막', r: 1.8, need: { wood: 5, branch: 8, fiber: 10 }, home: 1, sleep: 1, d: '잠을 자고 체력을 회복합니다. 주민 1명이 삽니다.',
    m: [c(1.6, 1.7, 1, 9, 0xb98a55, 0, .5, 0), c(.12, 2.15, 1.7, 9, COL.straw, 0, 1.8, 0), c(.1, 1.45, 1.1, 9, 0xf0d284, 0, 2.2, 0), b(.9, 1.1, .3, COL.dark, 0, .55, 1.6), b(1.15, .16, .4, COL.wood, 0, 1.15, 1.66), s(.13, COL.coral, .8, 1, 1.5)] },
  rack: { n: '건조대', r: 1.2, need: { wood: 3, branch: 4, rope: 2 }, d: '생가죽을 무두가죽으로 말립니다.',
    m: [c(.08, .1, 1.9, 5, COL.wood, -1, .95, 0), c(.08, .1, 1.9, 5, COL.wood, 1, .95, 0), c(.06, .06, 2.4, 5, COL.dark, 0, 1.75, 0, 0, 0, 1.57), b(.7, .95, .06, COL.hide, -.45, 1.25, 0), b(.6, .8, .06, 0xa9653c, .4, 1.32, 0)] },
  farm: { n: '열매밭', r: 1.6, need: { branch: 6, fiber: 4, berry: 4 }, flat: 1, d: '심은 열매가 반나절마다 자랍니다.',
    m: [b(2.6, .16, 2.6, 0x7a4c32, 0, .08, 0), ...[-.8, 0, .8].map(z => b(2.3, .14, .4, 0x5f3825, 0, .2, z)), ...[-1.35, 1.35].flatMap(x => [b(.12, .3, 2.8, COL.wood, x, .15, 0), b(2.8, .3, .12, COL.wood, 0, .15, x)])] },
  kiln: { n: '가마', r: 1.4, need: { stone: 14, clay: 8 }, light: 1, d: '찰흙으로 벽돌을 굽습니다.',
    m: [c(.7, 1.2, 1.5, 9, COL.clay, 0, .75, 0), c(.3, .6, .7, 9, 0xb56843, 0, 1.75, 0), c(1.3, 1.35, .25, 9, COL.stone2, 0, .12, 0), b(.7, .6, .4, 0x3a201a, 0, .5, .95), b(.5, .35, .42, 0xff9a45, 0, .42, .97)] },
  trap: { n: '통발', r: 1.1, need: { branch: 6, rope: 2 }, water: 1, d: '얕은 물에 두면 물고기가 저절로 들어옵니다.',
    m: [c(.5, .5, 1.6, 8, 0xc99a50, 0, .1, 0, 0, 0, 1.57), c(.54, .54, .1, 8, COL.dark, -.5, .1, 0, 0, 0, 1.57), c(.54, .54, .1, 8, COL.dark, .5, .1, 0, 0, 0, 1.57), c(.06, .06, 2, 5, COL.wood, .9, .6, .4), s(.18, COL.coral, .9, 1.6, .4)] },
  fence: { n: '울타리', r: .75, need: { branch: 3 }, flat: 0, d: '마을 경계를 두릅니다.',
    m: [...[-.8, 0, .8].map((x, i) => c(.06, .11, 1.15 + i % 2 * .15, 5, COL.wood, x, .55, 0)), b(2, .1, .08, COL.pale, 0, .75, .06), b(2, .1, .08, COL.pale, 0, .4, .06)] },
  lamp: { n: '등불대', r: .5, need: { wood: 1, rope: 1, shell: 2 }, light: 1, d: '밤길을 밝히고 맹수를 쫓습니다.',
    m: [c(.08, .12, 2.1, 6, COL.dark, 0, 1.05, 0), b(.7, .08, .08, COL.dark, .25, 2, 0), c(.2, .26, .4, 7, 0xffd98a, .5, 1.7, 0), c(.05, .3, .2, 7, COL.coral, .5, 1.98, 0)] },
  house: { n: '널집', r: 2.4, need: { plank: 14, wood: 6, brick: 6, rope: 3 }, home: 2, sleep: 1, lv: ['build', 3], d: '아늑한 집입니다. 주민 2명이 삽니다.',
    m: [b(3.6, .35, 3, COL.stone2, 0, .17, 0), b(3.2, 1.8, 2.6, 0xf0dcb4, 0, 1.2, 0), ...[-1.6, 1.6].flatMap(x => [-1.3, 1.3].map(z => b(.2, 1.9, .2, COL.dark, x, 1.2, z))), b(3.9, .2, 2.1, 0x2f8f8d, 0, 2.6, .85, .62), b(3.9, .2, 2.1, 0x27797c, 0, 2.6, -.85, -.62), b(3.95, .2, .3, COL.dark, 0, 3.2, 0), b(.8, 1.35, .12, COL.dark, -.7, 1, 1.32), b(.8, .65, .12, 0xffe2a0, .75, 1.4, 1.32), b(.5, 1.2, .5, COL.brick, 1.1, 3.1, -.6)] },
  light: { n: '물때등대', r: 2.6, need: { brick: 24, plank: 16, rope: 8, tide: 1 }, pop: 4, lv: ['build', 4], light: 1, d: '불을 밝히면 섬이 다시 가라앉지 않습니다. 주민 4명이 필요합니다.',
    m: [c(2.2, 2.6, .8, 10, COL.stone2, 0, .4, 0), c(1.25, 1.9, 5.5, 10, 0xf6eee0, 0, 3.4, 0), c(1.55, 1.7, 1.1, 10, COL.coral, 0, 2.8, 0), c(1.3, 1.42, 1, 10, COL.coral, 0, 4.9, 0), c(1.8, 1.6, .3, 10, COL.dark, 0, 6.3, 0), c(.9, .9, 1.2, 8, 0xbff8ee, 0, 7, 0), c(.1, 1.4, 1, 10, 0x2f8f8d, 0, 8.1, 0), b(.9, 1.5, .4, COL.dark, 0, 1.4, 1.95)] },
};

// 채집 대상: hp 타격수, tool 도구, out [아이템,확률,수]
const NODES = {
  tree: { n: '갈퀴나무', verb: '베기', hp: 5, tool: 'axe', alt: { branch: 1 }, out: [['wood', 1, 1], ['branch', .4, 1]], col: .55, back: 260 },
  palm: { n: '돛잎야자', verb: '베기', hp: 4, tool: 'axe', alt: { fiber: 1 }, out: [['wood', 1, 1], ['fiber', .6, 1]], col: .4, back: 240 },
  rock: { n: '이끼바위', verb: '캐기', hp: 5, tool: 'pick', out: [['stone', 1, 1], ['flint', .12, 1]], col: 1, back: 260 },
  vein: { n: '흑요석 바위', verb: '캐기', hp: 5, tool: 'pick', out: [['flint', .75, 1], ['stone', .5, 1]], col: 1, back: 320 },
  twig: { n: '떨어진 가지', verb: '줍기', hp: 1, out: [['branch', 1, 2]], back: 110 },
  pebble: { n: '돌무더기', verb: '줍기', hp: 1, out: [['stone', 1, 2]], back: 120 },
  bush: { n: '물때열매 덤불', verb: '따기', hp: 2, out: [['berry', 1, 2]], back: 150 },
  reed: { n: '실갈대', verb: '뜯기', hp: 2, out: [['fiber', 1, 2]], back: 110 },
  herb: { n: '별꽃약초', verb: '캐기', hp: 1, out: [['herb', 1, 1]], back: 170 },
  clay: { n: '찰흙더미', verb: '파기', hp: 3, out: [['clay', 1, 2]], back: 150 },
  shell: { n: '조개밭', verb: '줍기', hp: 1, out: [['shell', 1, 1]], back: 120 },
};

const BEASTS = {
  crab: { n: '등짐게', hp: 14, spd: 1.6, dmg: 4, ai: 'fight', see: 0, rad: .5, size: 1, count: 9, drop: { shell: 1, meat: 1 }, xp: 5 },
  neck: { n: '초롱목이', hp: 30, spd: 5.6, dmg: 0, ai: 'flee', see: 6.5, rad: .7, size: 1, count: 12, drop: { meat: 2, hide: 1, bone: 1 }, xp: 10 },
  slate: { n: '돌등이', hp: 95, spd: 2.9, dmg: 15, ai: 'fight', see: 0, rad: 1.3, size: 1.15, count: 7, drop: { meat: 4, hide: 3, bone: 2, stone: 2 }, xp: 24 },
  quill: { n: '칼깃이', hp: 46, spd: 5, dmg: 9, ai: 'hunt', see: 11, rad: .8, size: 1, count: 10, drop: { meat: 2, feather: 3, hide: 1 }, xp: 18 },
  swell: { n: '큰너울', hp: 380, spd: 4, dmg: 24, ai: 'hunt', see: 15, rad: 2.2, size: 2, count: 1, boss: 1, drop: { meat: 8, hide: 5, bone: 5, tide: 1 }, xp: 120 },
};

// pull: 힘, len: 거리, w: 출현 가중치
const FISH = {
  silver: { sea: 1, pull: 1, len: 7, w: 10 }, flat: { sea: 1, night: 1, pull: 1.25, len: 9, w: 7 },
  moss: { lake: 1, pull: 1, len: 7, w: 10 }, lamp: { lake: 1, night: 1, pull: 1.4, len: 10, w: 7 },
  plate: { sea: 1, lake: 1, pull: 1.75, len: 13, w: 2, rare: 1 },
};

const ROLES = { gather: ['채집꾼', { berry: 2, fiber: 1 }], wood: ['나무꾼', { wood: 1, branch: 2 }], mine: ['석공', { stone: 2, clay: 1 }], fish: ['낚시꾼', { silver: 1, shell: 1 }], guard: ['파수꾼', {}] };
const SETTLERS = ['다온', '미르', '보람', '하람', '솔비', '가온', '이든', '누리', '새론', '한별'];
const BARKS = ['오늘 바다는 잔잔하네요.', '등대가 다시 켜지는 날이 올까요?', '밤에는 칼깃이를 조심하세요.', '초롱목이는 살금살금 다가가야 해요.', '호수에는 밤에만 나오는 메기가 있답니다.', '북쪽 잿벌에서 큰 울음소리가 들렸어요.', '창고가 그득하니 마음이 놓여요.'];

// t: 종류, k: 대상, c: 수량
const QUESTS = [
  { x: '나뭇가지 줍기', t: 'get', k: 'branch', c: 6, h: '해변과 풀밭에 떨어진 가지를 누르세요.' },
  { x: '돌 줍기', t: 'get', k: 'stone', c: 4, h: '작은 돌무더기를 찾으세요.' },
  { x: '돌도끼 만들기', t: 'make', k: 'axe', c: 1, h: '오른쪽 제작 단추를 누르세요.' },
  { x: '나무 베기', t: 'get', k: 'wood', c: 4, h: '도끼가 있으면 통나무가 나옵니다.' },
  { x: '모닥불 짓기', t: 'build', k: 'fire', c: 1, h: '건축 단추에서 고르세요. 밤이 오면 추워집니다.' },
  { x: '돌창 만들기', t: 'make', k: 'spear', c: 1, h: '맨손 사냥은 위험합니다.' },
  { x: '생물 사냥하기', t: 'kill', k: '*', c: 1, h: '해변의 등짐게나 풀밭의 초롱목이가 쉽습니다.' },
  { x: '고기 굽기', t: 'make', k: 'grilled', c: 1, h: '쓰러진 생물을 손질한 뒤 모닥불 곁에서 제작하세요.' },
  { x: '낚싯대 만들기', t: 'make', k: 'rod', c: 1, h: '실갈대로 밧줄을 먼저 꼬세요.' },
  { x: '물고기 낚기', t: 'fish', k: '*', c: 2, h: '물가에 서면 낚시 단추가 나타납니다.' },
  { x: '작업대 짓기', t: 'build', k: 'bench', c: 1, h: '널빤지와 고급 장비가 열립니다.' },
  { x: '이엉움막 짓기', t: 'build', k: 'hut', c: 1, h: '집이 생기면 표류민이 찾아옵니다.' },
  { x: '창고 짓기', t: 'build', k: 'store', c: 1, h: '주민이 모은 물건이 창고에 쌓입니다.' },
  { x: '주민 맞이하기', t: 'pop', c: 1, h: '빈집이 있으면 잠시 뒤 찾아옵니다.' },
  { x: '가마 짓기', t: 'build', k: 'kiln', c: 1, h: '찰흙은 호숫가에서 납니다.' },
  { x: '널집 짓기', t: 'build', k: 'house', c: 1, h: '널빤지와 벽돌이 필요합니다.' },
  { x: '주민 4명 모으기', t: 'pop', c: 4, h: '움막과 널집을 더 지으세요.' },
  { x: '큰너울 쓰러뜨리기', t: 'kill', k: 'swell', c: 1, h: '북쪽 잿벌의 주인입니다. 흑요석창, 가죽옷, 연고를 준비하세요.' },
  { x: '물때등대 세우기', t: 'build', k: 'light', c: 1, h: '물때석과 벽돌로 등대를 세우세요.' },
];

// ---- 뿔바람이: 언덕과 풀밭을 달리는 겁 많은 생물. 모델은 불릴 때 만들므로 world.js의 도구를 쓴다
BEASTS.horn = { n: '뿔바람이', hp: 40, spd: 7.2, dmg: 0, ai: 'flee', see: 7, rad: .6, size: 1, count: 7, drop: { meat: 2, hide: 2, bone: 1 }, xp: 14 };
const HORN_C = [0xe8826a, 0xf3d3b4, 0xfff4e2], HORN_LEG = [0xe39a7f, 0xf0cdb0, 0xfff0dc], HORN_SPINE = q => [[q * .06, .7, .34, .036, .036], [q * .15, .98, .24, .032, .032], [q * .25, 1.27, .02, .024, .024], [q * .3, 1.44, -.32, .006, .006]];
const HORN_M = () => ({
  body: [L(HORN_C, [[0, 1.22, -.86, .05, .05], [0, 1.24, -.62, .2, .24], [0, 1.2, -.12, .25, .29], [0, 1.22, .34, .26, .33], [0, 1.36, .64, .16, .2], [0, 1.44, .78, .05, .06]], { seg: 14, pat: { n: 5, c: 0x1f8f8a } })],
  head: { p: [0, 1.34, .6], m: [L(HORN_C, [[0, -.14, -.1, .16, .2], [0, .2, .12, .105, .13], [0, .5, .24, .09, .105], [0, .64, .36, .12, .125], [0, .6, .58, .085, .08], [0, .55, .76, .05, .045], [0, .54, .82, .01, .01]], { pat: { n: 4, c: 0x1f8f8a } }), s(.035, 0x7a3b34, 0, .57, .8, 1.1, .8, .8), ...[-1, 1].flatMap(q => [...eye(q * .1, .68, .44, .045), L([0x14676b, 0x1f8f8a, 0x7fd8c6], HORN_SPINE(q), { seg: 8 }), L(HORN_C, [[q * .08, .68, .28, .03, .03], [q * .2, .72, .2, .05, .02], [q * .3, .7, .1, .005, .005]], { seg: 6 })])] },
  tail: { p: [0, 1.26, -.76], m: [L(HORN_C, [[0, 0, .1, .11, .12], [0, .04, -.25, .06, .06], [0, .16, -.6, .035, .035], [0, .34, -.86, .01, .01]].reverse()), F(0xe8826a, 0x7fd8c6, [[0, .12, -.5, 0, .2, -.52], [0, .2, -.68, 0, .46, -.76], [0, .3, -.82, 0, .56, -1.05], [0, .34, -.88, 0, .4, -1.14]])] },
  legs: [[-.16, .42], [.16, .42], [-.17, -.55], [.17, -.55]].map(p => limb(p[0], 1.12, p[1], .1, 1.04, HORN_LEG, 0x14676b)) });
// 바람을 받는 반투명한 돛 모양 뿔
let sailGeo, sailMat;
function hornSail() {
  sailGeo = sailGeo || merge([-1, 1].flatMap(q => { const a = HORN_SPINE(q), z = [[.06, .64, .2], [.13, .7, -.08], [.23, .86, -.42], [.34, 1.18, -.74]]; return [F(0xff9d86, 0x8ff0dc, a.map((p, i) => [p[0], p[1], p[2], q * z[i][0], z[i][1], z[i][2]]))]; }));
  sailMat = sailMat || patch(phong({ side: THREE.DoubleSide, transparent: true, opacity: .62, depthWrite: false, shininess: 60 })); return new THREE.Mesh(sailGeo, sailMat);
}
