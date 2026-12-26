// 거대 공룡: 땅이 하나로 이어진 뒤에만 나타난다. 밤울음이(사냥꾼), 바위메(걷는 바위산), 노을목이 무리. join.js 다음, map.js 앞에 읽는다
// 자리는 언제나 둥근 자리(e.X, e.Z)로 셈하고, 주인공 가까이에서는 주인공의 섬 좌표로 바꾸어 놓는다
// 저장하는 것은 다시 나타나는 시각(S.giantBack)과 한 번 본 이야기(S.seen)뿐이다
Object.assign(BEASTS, {
  dusk: { n: '밤울음이', hp: 2400, spd: 6.1, dmg: 36, ai: 'hunt', see: 24, rad: 2.1, size: 2, count: 0, drop: { meat: 10, hide: 8, bone: 6, nightfang: 3 }, xp: 320, boss: 1, giant: 1 },
  titan: { n: '바위메', hp: 5200, spd: 1.5, dmg: 34, ai: 'fight', see: 0, rad: 3.6, size: 2.9, count: 0, drop: { stone: 14, hide: 8, bone: 8, starore: 10 }, xp: 420, boss: 1, giant: 1 },
  sunneck: { n: '노을목이', hp: 1300, spd: 3.4, dmg: 32, ai: 'fight', see: 0, rad: 2.6, size: 2.35, count: 0, drop: { meat: 14, hide: 10, bone: 8 }, xp: 150, giant: 1 },
  calf: { n: '어린 노을목이', hp: 520, spd: 4.4, dmg: 16, ai: 'fight', see: 0, rad: 1.8, size: 1.5, count: 0, drop: { meat: 7, hide: 5, bone: 4 }, xp: 70, giant: 1 },
});
const DUSKC = [0x15161f, 0x34303f, 0x8a5a4e], TITANC = [0x4a4640, 0x787064, 0xb0a48c], SUNC = [0x8f4a3f, 0xd98a5c, 0xf8e3bd];
Object.assign(BEAST_M, {
  // 앞으로 숙인 긴 몸, 등을 따라 선 붉은 깃, 빛나는 목
  dusk: () => ({ body: [L(DUSKC, [[0, 1.66, -1.5, .14, .16], [0, 1.7, -1, .42, .46], [0, 1.62, -.2, .56, .62], [0, 1.66, .55, .6, .64], [0, 1.82, 1.1, .4, .44], [0, 1.9, 1.35, .24, .26]], { seg: 18, pat: { n: 9, c: 0x5a2f35 } }), ...[...Array(9)].map((_, i) => rk(.17 - Math.abs(i - 5) * .014, 0x7c2230, 0xe0523c, 0, 2.2 + Math.sin(i / 8 * 3.1) * .12, -1.1 + i * .27, .35, 1.7, 1)), ...[-1, 1].flatMap(q => [L(DUSKC, [[q * .42, 1.5, .95, .15, .15], [q * .66, 1.05, 1.15, .11, .11], [q * .58, .72, 1.55, .08, .08], [q * .54, .6, 1.72, .05, .05]], { seg: 8 }), ...[-.1, 0, .1].map(d => c(0, .035, .34, 5, 0xe8dcc4, q * .54 + d, .5, 1.86, 1.9))])],
    head: { p: [0, 1.88, 1.15], m: [L(DUSKC, [[0, -.06, -.15, .26, .3], [0, .12, .25, .3, .33], [0, .2, .7, .37, .34], [0, .14, 1.25, .28, .23], [0, .06, 1.75, .17, .14], [0, .04, 1.86, .02, .02]], { seg: 16, pat: { n: 7, c: 0x5a2f35 } }), L([0x5c3a38, 0x8a5a4e, 0xd6a184], [[0, -.16, .1, .2, .12], [0, -.24, .7, .27, .1], [0, -.24, 1.25, .2, .08], [0, -.22, 1.62, .1, .04], [0, -.21, 1.7, .01, .01]], { seg: 12 }), ...[...Array(12)].map((_, i) => c(.045, 0, i < 2 ? .42 : .2, 5, 0xfff2d8, (i % 2 ? 1 : -1) * (.29 - Math.floor(i / 2) * .032), i < 2 ? -.1 : -.03, .72 + Math.floor(i / 2) * .19)), ...[-1, 1].flatMap(q => [...eye(q * .33, .33, .72, .07, 0xffc04a), rk(.13, 0x7c2230, 0xe0523c, q * .22, .52, .5, .5, 1.5, 1.3)]), s(.16, 0xff8a4a, 0, -.2, .02, 1, .8, 1)] },
    tail: { p: [0, 1.68, -1.3], m: [L(DUSKC, [[0, 0, .2, .32, .36], [0, .06, -.8, .2, .23], [0, .16, -1.8, .1, .11], [0, .2, -2.6, .02, .02]].reverse(), { pat: { n: 8, c: 0x5a2f35 } }), ...[0, 1, 2, 3].map(i => rk(.12 - i * .018, 0x7c2230, 0xe0523c, 0, .3 + i * .02, -.2 - i * .42, .35, 1.5, 1))] }, legs: [limb(-.4, 1.55, -.15, .3, 1.46, DUSKC, 0x0f0f16), limb(.4, 1.55, -.15, .3, 1.46, DUSKC, 0x0f0f16)] }),
  // 등에 바위와 솔숲을 지고 다니는 산
  titan: () => ({ body: [L(TITANC, [[0, 1.2, -1.75, .25, .25], [0, 1.28, -1.2, .95, .78], [0, 1.36, -.2, 1.34, 1], [0, 1.36, .7, 1.2, .94], [0, 1.24, 1.35, .7, .62], [0, 1.18, 1.65, .3, .3]], { seg: 20, pat: { spot: 1, n: 8, c: 0x5c564c } }),
      ...[[0, 2.45, -.1, 1], [-.75, 2.12, .35, .72], [.75, 2.12, .3, .74], [-.7, 2.05, -.7, .7], [.68, 2.08, -.75, .68], [0, 2.2, .85, .62], [0, 2.1, -1.2, .55]].map(([x, y, z, r], i) => rk(r, i % 2 ? 0x4c5358 : 0x5a6166, i % 2 ? 0x8b9698 : 0xa0aaa8, x, y, z, 1.05, 1.05, 1)), rk(.62, 0x5a6166, 0xb5bdb6, .1, 3.2, -.2, .9, 1.25, .9), rk(.34, 0x6a7276, 0xe9efee, .12, 3.86, -.2, .8, 1.1, .8),
      ...[[-.95, 2.66, .1], [.95, 2.7, -.2], [-.45, 2.72, .75], [.5, 2.78, .6], [-.62, 2.7, -.95], [.45, 2.85, -.95], [-.7, 3.05, -.35]].flatMap(([x, y, z], i) => [c(.03, .04, .3, 5, 0x5a4030, x, y, z), c(.01, .2, .42, 6, i % 2 ? 0x3c6b4c : 0x2f5a48, x, y + .28, z), c(.01, .15, .34, 6, i % 2 ? 0x5f9462 : 0x4a8058, x, y + .5, z)]),
      ...[[.62, 2.62, .55, .17], [-.35, 3.05, .3, .16], [.42, 3.3, .3, .15], [-1.2, 2.2, -.2, .17], [1.25, 2.2, .1, .17], [0, 2.75, -.95, .16]].map(([x, y, z, r], i) => rk(r, i % 2 ? 0x5f7fe8 : 0x8f6fe0, 0xe9f0ff, x, y, z, .75, 1.4, .75))],
    head: { p: [0, 1.2, 1.5], m: [L(TITANC, [[0, .04, -.3, .5, .5], [0, .02, .2, .46, .44], [0, -.08, .7, .4, .36], [0, -.2, 1.1, .32, .22], [0, -.24, 1.24, .05, .05]], { seg: 14 }), rk(.34, 0x5a6166, 0xa0aaa8, 0, .36, .3, 1.2, .7, 1.1), ...[-1, 1].flatMap(q => [...eye(q * .37, .12, .72, .055), L([0x8d8470, 0xc4baa0, 0xeee6d2], [[q * .3, -.22, .75, .1, .1], [q * .52, -.34, 1.1, .08, .08], [q * .56, -.18, 1.5, .03, .03], [q * .55, -.1, 1.6, .005, .005]], { seg: 7 })])] },
    tail: { p: [0, 1.15, -1.6], m: [L(TITANC, [[0, .05, .2, .48, .46], [0, -.1, -.6, .28, .28], [0, -.3, -1.3, .14, .14], [0, -.34, -1.6, .03, .03]].reverse()), rk(.24, 0x5a6166, 0xa0aaa8, 0, .22, -.35), rk(.17, 0x5a6166, 0xa0aaa8, 0, .02, -.85)] }, legs: [[-.82, .9], [.82, .9], [-.85, -.95], [.85, -.95]].map(p => limb(p[0], 1.05, p[1], .4, .96, TITANC, 0x35312b)) }),
  // 노을빛 긴 목과 부챗살 볏
  sunneck: () => ({ body: [L(SUNC, [[0, 1.62, -1.35, .2, .2], [0, 1.68, -.85, .58, .58], [0, 1.64, 0, .74, .74], [0, 1.78, .72, .56, .6], [0, 2.02, 1.12, .32, .38]], { seg: 20, pat: { n: 8, c: 0xb8603f } })],
    head: { p: [0, 1.95, 1], m: [L(SUNC, [[0, -.05, -.2, .31, .38], [0, .5, .3, .25, .27], [0, 1.3, .62, .18, .2], [0, 2.1, .7, .14, .15], [0, 2.75, .82, .13, .14], [0, 2.98, .98, .14, .14]], { seg: 14, pat: { n: 13, c: 0xb8603f } }), L(SUNC, [[0, 2.96, .8, .1, .1], [0, 3.04, 1.02, .2, .19], [0, 2.98, 1.34, .15, .12], [0, 2.92, 1.58, .1, .07], [0, 2.91, 1.64, .01, .01]], { seg: 13 }), F(0xb23a48, 0xffc46a, [...Array(8)].map((_, i) => { const t = i / 7, y = 2.95 - t * 2.1, z = .72 - Math.sin(t * 1.5) * .12 - t * .12; return [0, y, z, 0, y + .16, z - .42 * Math.sin(.5 + t * 2.4)]; })), ...[-1, 1].flatMap(q => eye(q * .175, 3.1, 1.12, .045))] },
    tail: { p: [0, 1.66, -1.2], m: [L(SUNC, [[0, 0, .2, .42, .42], [0, -.05, -.6, .25, .25], [0, -.12, -1.6, .11, .11], [0, -.1, -2.4, .02, .02]].reverse(), { pat: { n: 8, c: 0xb8603f } })] }, legs: [[-.48, .72], [.48, .72], [-.5, -.8], [.5, -.8]].map(p => limb(p[0], 1.5, p[1], .23, 1.42, SUNC, 0x5e332c)) }),
});
BEAST_M.calf = BEAST_M.sunneck;
PETS.calf = { food: 'melon', need: 8, seat: .1, ride: 9.4, bag: 170, make: { fiber: 2, berry: 1 }, d: '가장 큰 탈것입니다. 함께 다니면 가방이 170 늘어납니다.' }; LONG.calf = 5.2;
PETS.tower.d = '함께 다니면 가방이 120 늘어나는 듬직한 탈것입니다.';

// ---- 얻는 것과 만드는 것
Object.assign(ITEMS, {
  nightfang: { n: '밤송곳니', w: 1, m: [L([0x4a2a30, 0xe8dcc4, 0xfffaf0], [[-.3, -.6, 0, .2, .2], [-.12, -.2, 0, .24, .24], [.1, .25, 0, .15, .15], [.34, .66, 0, .02, .02]], { seg: 9 }), c(.24, .24, .14, 9, 0x7c2230, -.3, -.58, 0, 0, 0, -.35)] },
  starore: { n: '별쇳돌', w: 1, m: [rk(.5, 0x4c5358, 0x8b9698, 0, -.05, 0, 1.1, .85, 1), ...[[.2, .3, .25, .22], [-.28, .22, .2, .18], [.02, .38, -.2, .2]].map(([x, y, z, r], i) => rk(r, i % 2 ? 0x5f7fe8 : 0x8f6fe0, 0xe9f0ff, x, y, z, .75, 1.35, .75))] },
  nightspear: { n: '송곳니창', tool: 1, dur: 320, dmg: 74, range: 3.5, cd: .62, sta: 9, tip: 1.5, crit: .16, m: [L([0x1c1a26, 0x34303f, 0x5c5068], [[0, -1.25, 0, .02, .02], [0, -1.15, 0, .06, .06], [0, 0, 0, .05, .05], [0, .9, 0, .06, .06], [0, 1.05, 0, .04, .04]], { seg: 8 }), L([0x7c2230, 0xe8dcc4, 0xfffaf0], [[0, .9, 0, .12, .07], [0, 1.15, 0, .13, .06], [.04, 1.5, 0, .07, .04], [.1, 1.8, 0, .005, .005]], { seg: 9 }), ...[-1, 1].map(q => rk(.13, 0x5f7fe8, 0xe9f0ff, q * .13, .92, 0, .8, 1.2, .6)), c(.08, .08, .2, 8, COL.rope, 0, .72, 0)] },
  starmail: { n: '별쇠갑옷', gear: 1, m: [b(.8, .85, .46, 0x5c6b86, 0, 0, 0), b(.7, .3, .5, 0x8fa0bd, 0, .2, .02), b(.6, .24, .5, 0x7486a5, 0, -.12, .02), rk(.17, 0x5f7fe8, 0xe9f0ff, 0, .2, .3, .8, 1.2, .5), ...[-1, 1].flatMap(q => [s(.26, 0x8fa0bd, q * .5, .34, 0, 1, .7, 1), b(.2, .34, .36, 0x5c6b86, q * .54, .08, 0)]), b(.82, .1, .48, 0x7a5236, 0, -.36, 0)] },
});
RECIPES.push({ id: 'nightspear', st: 'bench', need: { nightfang: 2, starore: 3, bluewood: 2, rope: 1 }, lv: ['hunt', 7], d: '가장 강한 무기입니다. 밤울음이의 송곳니와 바위메의 별쇳돌로 만듭니다.' }, { id: 'starmail', st: 'bench', need: { starore: 6, ingot: 3, leather: 3 }, lv: ['craft', 6], d: '받는 피해가 절반으로 줄어듭니다. 가죽옷 대신 이 값이 쓰입니다.' });
ARMS.push('nightspear'); Object.assign(GRIP, { nightspear: [.72, .36] });

// ---- 세 거인의 자리
const giants = []; for (const k of ['dusk', 'titan', 'sunneck', 'sunneck', 'calf']) { const e = { kind: 'beast', k, giant: 1, no: giants.length, mesh: makeBeast(k), x: HUB.x, z: 0, hx: HUB.x, hz: 0, X: 0, Z: 0, gy: null, ph: 0, hp: BEASTS[k].hp, st: 'idle', t: 1, dir: 0, mv: 0, mad: 0, dead: 0, hurt: 0, gone: 1e12 }; e.mesh.visible = false; scene.add(e.mesh); giants.push(e); beasts.push(e); }
const hunter = giants[0], titan = giants[1], necks = giants.slice(2);
// 바위메는 늘 같은 고리를 돈다. 섬에 닿지 않는 바다 밑의 길이라 큰 지도에 그려 둔다
const TRAIL_R = a => 212 + Math.sin(a * 5 + 1) * 9, TRAIL_W = .0071, trailAt = a => ({ X: Math.cos(a) * TRAIL_R(a), Z: Math.sin(a) * TRAIL_R(a) }), herdAt = a => ({ X: Math.cos(a) * (236 + Math.sin(a * 3) * 16), Z: Math.sin(a) * (236 + Math.sin(a * 3) * 16) });
let den0 = null; const denAt = () => den0 = den0 || (() => { let b = { X: 0, Z: 260 }, m = -1; for (let a = 0; a < 6.28; a += .03) for (let r = 230; r < 390; r += 6) { const X = Math.cos(a) * r, Z = Math.sin(a) * r, h = Math.min(bedAt(X, Z), bedAt(X + 5, Z), bedAt(X - 5, Z), bedAt(X, Z + 5), bedAt(X, Z - 5)), far = Math.min(...RP.slice(0, 5).map(p => Math.hypot(p.x - X, p.z - Z)), ...SITES.map(s => Math.hypot(s.x - X, s.z - Z) + 90)); const v = far > 112 ? h : h - 9; if (v > m) { m = v; b = { X, Z }; } } return b; })();
const gHeight = (X, Z) => { const p = toLand(X, Z); return height(p.x, p.z); };
function settle(e) { // 둥근 자리를 섬 좌표로 옮긴다. 가까우면 주인공과 같은 섬의 좌표를 쓴다
  const L = landAt(pl.x), P = ringOf(pl.x, pl.z, L); e.far = Math.hypot(e.X - P.x, e.Z - P.z); let x = e.X - RP[L].x + LAND_X[L], z = e.Z - RP[L].z; if (e.far > 90 || landAt(x) !== L) ({ x, z } = toLand(e.X, e.Z));
  if (e.ax != null) { e.ax += x - e.x; e.az += z - e.z; } e.x = e.hx = x; e.z = e.hz = z;
}
const setAt = (e, X, Z) => { e.X = X; e.Z = Z; e.ax = null; settle(e); };
const nightNo = () => Math.floor((S.t / DAY * 24 - 6) / 24), awakeNo = () => doomOn && doomLv(S.t - S.fall) >= 2 ? 1e6 + Math.floor((S.t - S.fall) / 200) : isNight() ? nightNo() : null;
// 밤울음이는 하룻밤 걸러 한 번 나선다. 별돌의 마지막 날에는 낮에도 나선다
const prowls = () => { const n = awakeNo(); return n != null && (doomOn || n % 2 === 0) && hunter.quit !== n; };
function seat(e) { // 처음 자리
  const d = BEASTS[e.k]; Object.assign(e, { hp: d.hp, dead: 0, st: 'idle', t: 1, mad: 0, hurt: 0, on: 0, gone: 0, gy: null, ax: null, foot: 0, chip: 0, mode: 'den', rams: 0, block: 0, sniff: 0, mv: 0 }); let p;
  if (e.k === 'dusk') p = denAt(); else if (e.k === 'titan') { e.a = S.t * TRAIL_W; p = trailAt(e.a); } else { p = herdAt(-S.t * .0042 + 3); const a = e.no * 2.1; p = { X: p.X + Math.cos(a) * 7, Z: p.Z + Math.sin(a) * 7 }; }
  setAt(e, p.X, p.Z); e.mesh.rotation.z = 0;
}
{ const p0 = place; place = e => { if (!e.giant) return p0(e); if (S && riseK === 1 && !(S.giantBack?.[e.no] > S.t)) seat(e); else { e.gone = 1e12; e.mesh.visible = false; } };
  const v0 = vanish; vanish = e => { if (!e.giant) return v0(e); (S.giantBack = S.giantBack || {})[e.no] = Math.round(S.t + DAY * (BEASTS[e.k].boss ? 3 : 1.5)); e.gone = 1e12; e.mesh.visible = false; dirty = true; };
  const b0 = beastStep; beastStep = (e, dt) => { if (!e.giant) b0(e, dt); };
  const h0 = hitBeast; hitBeast = (e, dmg, w) => { if (!e.giant || e.dead) return h0(e, dmg, w); const was = e.hp, nap = e.k === 'dusk' && e.mode === 'den' && !(e.mad > 0); h0(e, nap ? dmg * 2 : dmg, w); if (nap) { e.mode = 'hunt'; floatAt(e, '잠든 틈을 노렸습니다', 'good'); }
    if (e.k === 'titan') { e.chip += was - Math.max(0, e.hp); if (e.chip >= 240) { e.chip -= 240; give('starore'); burst(e.x, e.gy + 3, e.z, 0xb9c8ff, 12); if (!S.seen.chip) { S.seen.chip = 1; toast('등에서 별쇳돌이 떨어졌습니다. 때릴수록 더 떨어집니다', 1); } } }
    if (e.dead) { if (e.k === 'dusk') toast('밤울음이를 쓰러뜨렸습니다! 손질해서 밤송곳니를 얻으세요', 1); if (e.k === 'titan') toast('바위메가 무너졌습니다! 손질해서 별쇳돌을 얻으세요', 1); } }; }

// ---- 움직임
const hunterNear = () => riseK === 1 && !hunter.gone && !hunter.dead && hunter.mode === 'hunt' && hunter.far < 110;
const wayName = (X, Z) => { const P = ringOf(pl.x, pl.z), a = Math.atan2(X - P.x, P.z - Z); return ['북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽'][(Math.round(a / .7854) + 8) % 8]; };
const warded = (x, z) => S.blds.some(b => b.k === 'brazier' && Math.hypot(b.x - x, b.z - z) < 9);
const bldGap = (b, x, z) => b.k === 'home' ? HOME.gap(b, x, z) : Math.hypot(b.x - x, b.z - z) - BUILDS[b.k].r;
function stride(e, X, Z, sp, dt) { // 그쪽으로 걷는다. 다 왔으면 참
  const u = X - e.X, w = Z - e.Z, d = Math.hypot(u, w); if (d < .4) return true; e.dir = Math.atan2(u, w); const m = Math.min(d, sp * dt); e.X += u / d * m; e.Z += w / d * m; e.sp = sp; return d - m < .5;
}
function swat(e, big, dmg, ar, wt, fwd) { e.big = big; e.st = 'wind'; e.t = e.wt = wt; e.ar = ar; e.pow = dmg; e.ax = e.x + Math.sin(e.dir) * fwd; e.az = e.z + Math.cos(e.dir) * fwd; }
const shielded = () => pl.lv > 0 || !!pl.perch || pl.under || !!sail;
function land3(e) { // 내리찍거나 문 자리
  const d = BEASTS[e.k]; e.st = 'rest'; e.t = d.boss ? 1.1 : .9; thud(e, 1.5); burst(e.ax, height(e.ax, e.az) + .3, e.az, 0xd9c9a4, 12);
  if (e.ram) { const b = e.ram; e.ram = null; if (S.blds.includes(b)) crush(b, 12, 1); return; }
  if (!shielded() && playing && !(pl.room && e.k === 'titan') && Math.hypot(pl.x - e.ax, pl.z - e.az) < e.ar + .3) { const h = S.hp; hurt(e.pow, e); if (h > 0 && S.hp <= 0 && e.k === 'dusk') { e.quit = awakeNo(); e.mode = 'home'; } }
}
function crush(b, n, hit) { // 건물이 상한다. 버팀목을 대면 덜 상하고, 멀리 있을 때는 무너지지 않는다
  if (!frail(b) || broken(b)) return; b.dm = Math.min(dist(b, pl) < 60 ? 100 : 90, (b.dm || 0) + n * frail(b) * (b.br ? .4 : 1)); if (hit) { burst(b.x, height(b.x, b.z) + 1.2, b.z, 0xcbb79a, 10); sfx('chop'); } hurtDraw(b); dirty = true; if (broken(b)) toast(`${BUILDS[b.k].n}이(가) 무너졌습니다. 널빤지로 다시 세울 수 있습니다`);
}
function hunterStep(e, dt) {
  const d = BEASTS.dusk, D = denAt(), up = prowls(), hiding = !!pl.under; e.sp = 0;
  if (e.mode === 'den') { const back = Math.hypot(D.X - e.X, D.Z - e.Z) > 2; if (back) stride(e, D.X, D.Z, 5, dt); else { e.hp = Math.min(d.hp, e.hp + dt * 4); if (e.far < 7 && !shielded() && pl.mv > .5) { e.mode = 'hunt'; e.mad = 14; } }
    if (up && !(e.mad > 0)) { e.mode = 'hunt'; Object.assign(e, { rams: 0, block: 0, sniff: 0, near: 0 }); howl(); if (!S.seen.dusk) { S.seen.dusk = 1; dirty = true; tale('밤울음이가 깨어났습니다', '바다등뼈의 굴에서 가장 큰 사냥꾼이 일어났습니다. 냄새를 따라 하룻밤 걸러 한 번씩 찾아와 사람을 물고 집을 들이받습니다. 불돌화로 둘레에는 다가오지 못하고, 굴속에는 들어오지 못합니다. 버팀목을 댄 집은 훨씬 오래 견딥니다. 동이 트거나 크게 다치면 물러납니다. 맞서 이기면 밤송곳니를 얻습니다.'); } else toast(`${wayName(e.X, e.Z)}에서 밤울음이의 울음이 들립니다`); } e.on = 0; return; }
  const P = ringOf(pl.x, pl.z), v = d.spd;
  if (e.mode === 'home') { e.on = 0; if (stride(e, D.X, D.Z, e.hp < d.hp * .3 ? 6.4 : 4.6, dt)) e.mode = 'den'; return; }
  const leave = t => { e.quit = awakeNo() ?? nightNo(); e.mode = 'home'; e.on = 0; if (e.far < 80) toast(t, 1); };
  if (e.hp < d.hp * .28) return leave('밤울음이가 상처를 입고 물러납니다'); if (!up && !(e.mad > 0)) return leave('날이 밝자 밤울음이가 물러납니다');
  e.on = e.far < 45 ? 1 : 0; if (e.far < 60 && !e.near) { e.near = 1; howl(); toast(`밤울음이가 ${wayName(e.X, e.Z)}에서 다가옵니다!`); }
  if (e.far > 200 && !(e.mad > 0)) { stride(e, P.x, P.z, 6.4, dt); return; }
  if (e.far > 90) { stride(e, P.x, P.z, v, dt); return; }
  // 막아선 건물이나 숨은 집을 들이받는다
  const b = S.blds.reduce((m, q) => { if (!frail(q) || broken(q) || Math.abs(q.x - e.x) > 30 || warded(q.x, q.z)) return m; const g = bldGap(q, e.x, e.z), want = pl.room?.b === q || pl.perch === q ? -20 : 0; return g < (want ? 30 : 5) && (!m || g + want < m.g) ? { q, g: g + want, r: g } : m; }, null), cut = pl.room || pl.perch || e.far > 11;
  if (b && cut && !hiding && e.rams < 8) { const B = ringOf(b.q.x, b.q.z, landAt(b.q.x)); e.dir = Math.atan2(b.q.x - e.x, b.q.z - e.z); if (b.r < d.rad + .9) { e.rams++; e.ram = b.q; e.big = 0; e.st = 'wind'; e.t = e.wt = 1.2; e.ar = 1.8; e.ax = lerp(e.x, b.q.x, .6); e.az = lerp(e.z, b.q.z, .6); } else if (!warded(e.x + Math.sin(e.dir) * 2, e.z + Math.cos(e.dir) * 2)) stride(e, B.x, B.z, v * .8, dt); return; }
  if (e.rams >= 8 && (pl.room || pl.perch)) return leave('밤울음이가 지쳐 돌아갑니다');
  if (hiding || shielded()) { if (e.far > 7) stride(e, P.x, P.z, v * .7, dt); else if ((e.sniff += dt) > 16) { const c = pl.under; if (c && c.gate && doomOn && !warded(c.x, c.z)) { c.gate = 0; dirty = true; sfx('chop'); quakeT = .4; quakeK = 1; leave('밤울음이가 막이문을 부수고 돌아갑니다. 물이 들기 전에 다시 달아 주세요'); } else leave('밤울음이가 냄새를 놓치고 돌아갑니다'); } return; }
  const a = Math.atan2(P.x - e.X, P.z - e.Z), nx = e.x + Math.sin(a) * 1.5, nz = e.z + Math.cos(a) * 1.5; if (warded(nx, nz) || warded(pl.x, pl.z) && e.far < 9) { // 불돌화로 앞에서는 멈칫거린다
    e.dir = a; e.block += dt; if (warded(e.x, e.z)) { e.X -= Math.sin(a) * dt * 3; e.Z -= Math.cos(a) * dt * 3; e.sp = 2; } if (!S.seen.ward) { S.seen.ward = 1; toast('밤울음이가 불돌화로를 꺼려 다가오지 못합니다', 1); } if (e.block > 22) leave('밤울음이가 불빛을 피해 돌아갑니다'); return; }
  if (e.far < d.rad + 2.2) { e.dir = a; const big = Math.random() < .35; swat(e, big, big ? 46 : d.dmg, big ? 5.4 : 2.9, big ? 1.25 : .85, big ? 0 : d.rad + 1.2); } else stride(e, P.x, P.z, e.far < 24 ? v : 4.8, dt);
}
function trudge(e, dt) { e.a += TRAIL_W * dt; const p = trailAt(e.a); stride(e, p.X, p.Z, Math.max(BEASTS.titan.spd, Math.min(4, Math.hypot(p.X - e.X, p.Z - e.Z))), dt); }
function titanStep(e, dt) {
  const d = BEASTS.titan; e.sp = 0; if (e.mad > 0 && e.far < 11) { if (!shielded()) { const P = ringOf(pl.x, pl.z); e.dir = Math.atan2(P.x - e.X, P.z - e.Z); swat(e, 1, 42, 5.8, 1.5, 1.6); } return; }
  if (!(e.mad > 0)) e.hp = Math.min(d.hp, e.hp + dt * 5); trudge(e, dt);
  for (const b of S.blds) if (frail(b) && Math.abs(b.x - e.x) < 20 && bldGap(b, e.x, e.z) < 3) crush(b, 55 * dt);
  if (e.far < 15 && !shielded() && (e.foot -= dt) <= 0) { e.foot = 2.6; const q = Math.sin(e.ph) > 0 ? 1 : -1, d0 = e.dir; swat(e, 0, d.dmg, 2.5, 1, 0); e.ax = e.x + Math.sin(d0) * 4 + Math.cos(d0) * q * 2.2; e.az = e.z + Math.cos(d0) * 4 - Math.sin(d0) * q * 2.2; e.walk = 1; }
}
function neckStep(e, dt) {
  const d = BEASTS[e.k]; e.sp = 0; if (e.mad > 0 && e.far < 16 && !shielded()) { const P = ringOf(pl.x, pl.z); e.dir = Math.atan2(P.x - e.X, P.z - e.Z); if (e.far < d.rad + 2) swat(e, 1, d.dmg, d.rad + 1.6, 1.2, 1.4); else stride(e, P.x, P.z, d.spd, dt); return; }
  if (!(e.mad > 0)) e.hp = Math.min(d.hp, e.hp + dt * 4); const c = herdAt(-S.t * .0042 + 3), a = e.no * 2.1 + S.t * .004, X = c.X + Math.cos(a) * 7, Z = c.Z + Math.sin(a) * 7, g = Math.hypot(X - e.X, Z - e.Z); if (g > 40) return setAt(e, X, Z); if (g > 5) e.go = 1; if (e.go && (e.far < 4 && e.k === 'calf' && g < 14 || stride(e, X, Z, g > 12 ? d.spd : 1.7, dt))) e.go = 0;
}
let gFor = null, fruitT = 20, lastB = 0;
function giantStep(dt) {
  if (gFor !== S) { gFor = S; stale = 0; for (const e of giants) { e.quit = null; place(e); } lastB = S.blds.length; fruitT = 20; }
  if (riseK !== 1) return; for (const e of giants) {
    if (e.gone) { if (!(S.giantBack?.[e.no] > S.t)) place(e); continue; } settle(e); e.mesh.visible = e.far < 62; if (e.dead) { e.mesh.rotation.z = lerp(e.mesh.rotation.z, 1.35, dt * 4); drawBeast(e, dt); if ((e.t -= dt) < 0) vanish(e); continue; }
    if (e.k === 'calf' && tameStep(e, dt, e.far)) continue; e.t -= dt; e.hurt -= dt; e.mad = Math.max(0, e.mad - dt); e.sp = 0;
    if (e.st === 'wind') { if (e.walk) trudge(e, dt); if (e.t <= 0) { land3(e); if (e.walk) { e.walk = 0; e.st = 'idle'; } } } else if (e.st === 'rest') { if (e.t <= 0) e.st = 'idle'; } else (e.k === 'dusk' ? hunterStep : e.k === 'titan' ? titanStep : neckStep)(e, dt);
    settle(e); e.mv = lerp(e.mv, e.sp ? clamp(e.sp / 4, .5, 1.1) : 0, dt * 5); const s0 = Math.sin(e.ph); e.ph += dt * e.mv * (e.k === 'titan' ? 2.6 : e.k === 'dusk' ? 5.4 : 3.2); if (e.mv > .3 && Math.sin(e.ph) * s0 < 0) thud(e, e.k === 'titan' ? 1 : e.k === 'dusk' ? .6 : .4);
    if (e.far < 62) drawBeast(e, dt); else e.gy = null; // 섬의 생물은 beastStep이 그리지만 거인은 여기서 그려야 보인다
    if (e.far < 40 && !S.seen['g_' + e.k] && e.k !== 'dusk' && e.k !== 'calf' && !pl.under) { S.seen['g_' + e.k] = 1; dirty = true; e.k === 'titan' ? tale('바위메, 걷는 산', '등에 바위와 솔숲을 진 산이 걷고 있습니다. 늘 같은 길로 돌며, 발밑에 있는 것은 무엇이든 밟고 지나갑니다. 지나는 길은 큰 지도에 점선으로 나옵니다. 그 길에는 집을 짓지 마세요. 발이 떨어질 자리의 붉은 원을 피해 때리면 등에서 별쇳돌이 떨어집니다.') : tale('노을목이 무리', '산호숲 위로 긴 목들이 지나갑니다. 순한 생물이라 건드리지 않으면 덤비지 않고, 곁에 있으면 높은 가지의 열매를 떨어뜨려 줍니다. 어린 노을목이에게 물박을 던져 주면 길들일 수도 있습니다.'); }
  }
  if ((fruitT -= dt) < 0) { fruitT = 3; const e = necks.find(e => !e.gone && !e.dead && !(e.mad > 0) && e.far < 10); if (e && !pl.under) { fruitT = 34; const k = Math.random() < .4 ? 'melon' : 'berry'; floatAt(e, '열매를 떨어뜨렸습니다', 'good'); quest('fruit', k, 1); for (let i = 0; i < 2; i++) if (weight() + 1 <= cap()) give(k); } }
  if (S.blds.length > lastB) { const b = S.blds[S.blds.length - 1], p = ringOf(b.x, b.z, landAt(b.x)), a = Math.atan2(p.z, p.x); if (frail(b) && Math.abs(Math.hypot(p.x, p.z) - TRAIL_R(a)) < 9) toast('바위메가 지나는 길목입니다. 밟히면 무너집니다'); } lastB = S.blds.length;
}
// 별돌의 사흘 동안에는 굴 안의 공기가 탁해진다. 넓게 팔수록 오래 버티고, 밖에 나가면 빨리 맑아진다
let stale = 0, staleT = 0; const airOf = b => 100 + 8 * b.cells.length;
function airStep(dt) {
  if (!doomOn || !pl.under) { stale = doomOn ? Math.max(0, stale - dt * 6) : 0; return; } const m = airOf(pl.under), was = stale; stale = Math.min(m, stale + dt); const cut = m - 25; if (was < cut && stale >= cut) toast('굴 안의 공기가 탁해집니다. 25초 안에 밖으로 나가 숨을 돌리세요');
  if (stale >= m) { S.hp -= dt * 2.2; S.sta = Math.max(0, S.sta - dt * 26); if ((staleT -= dt) < 0) { staleT = 9; toast('숨이 막힙니다! 밖으로 나가 숨을 돌리세요'); sfx('hurt'); } if (S.hp <= 0) die(); } else staleT = 0;
}
function howl() { note(150, 1.5, 'sawtooth', .13, 2.3); note(98, 1.7, 'triangle', .2, 2.1, .12); note(330, 1.2, 'sine', .07, .5, 1.3); }
// 발소리와 흔들림: 가까울수록 크다
let quakeT = 0, quakeK = 0, giantZoom = 0; // 거인이 가까우면 화면이 조금 멀어진다
 function thud(e, k) { if (e.far > 55 || pl.under && e.far > 25) return; const v = k * smooth(55, 6, e.far); note(58, .3, 'sine', .34 * v, .5); note(110, .12, 'triangle', .12 * v, .4); if (v > quakeK * quakeT) { quakeT = .32; quakeK = v; } }

{ const p0 = perilStep; perilStep = dt => { p0(dt); giantStep(dt); if (playing) airStep(dt); };
  const d0 = perilDraw; perilDraw = (dt, title) => { d0(dt, title); const near = !title && riseK === 1 && !pl.under && giants.some(e => !e.gone && e.far < (e.k === 'dusk' && e.mode === 'den' ? 14 : e.k === 'calf' ? 0 : 22)); giantZoom = lerp(giantZoom, near ? 1 : 0, Math.min(1, dt * 1.2)); if (quakeT > 0) { quakeT -= dt; const k = title || paused ? 0 : quakeT * 3 * quakeK * (still ? .06 : .34); shakeX += Math.sin(clock * 43) * k * .5; shakeY += Math.sin(clock * 57) * k; } };
  const b0 = drawBeast; drawBeast = (e, dt) => { const d = BEASTS[e.k]; if (!d.giant) return b0(e, dt); const g = e.mesh, y = e.giant ? gHeight(e.X, e.Z) : groundY(e.x, e.z); e.gy = e.gy == null || Math.abs(e.gy - y) > 6 ? y : lerp(e.gy, y, Math.min(1, dt * 3)); if (!e.giant) e.ph = (e.ph || 0) + dt * 4.6 * e.mv;
    if (!e.dead) { const a = e.dir - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * (e.k === 'titan' ? 1.5 : 3.5)); const m = Math.min(1, e.mv) * (e.k === 'titan' ? .3 : .5), nap = e.k === 'dusk' && e.mode === 'den' && !e.sp; g.legs.forEach((l, i) => l.rotation.x = nap ? -1.35 : Math.sin(e.ph + (g.legs.length > 2 ? [0, 3.14, 3.14, 0][i] : i * 3.14)) * m); g.body.position.y = Math.abs(Math.sin(e.ph)) * .05 * e.mv + Math.sin(clock * 1.1) * .015; g.head.position.y = BEAST_HEAD[e.k] + g.body.position.y; g.head.rotation.x = (nap ? .35 : 0) + (e.st === 'wind' && e.k !== 'titan' ? -.3 * (1 - e.t / e.wt) : e.st === 'rest' && e.t > .6 ? .28 : Math.sin(clock * .8 + (e.no || 0)) * .05); g.tail.rotation.y = Math.sin(clock * 1.1 + (e.no || 0)) * .2; if (nap) e.gyN = 1; else e.gyN = 0; }
    const v = d.size * (e.hurt > 0 ? 1.03 : 1); g.scale.setScalar(v); g.position.set(e.x, e.gy + (e.dead ? .5 : 0) - (e.gyN ? d.size * .95 : 0), e.z); }; }
const BEAST_HEAD = Object.fromEntries(['dusk', 'titan', 'sunneck', 'calf'].map(k => [k, giants.find(e => e.k === k).mesh.head.position.y]));

// ---- 지도
function giantMini(g, W, at) { if (riseK !== 1 || pl.under) return; for (const e of giants) { if (e.gone || e.dead || e.far > 150 || e.k === 'calf' || !(S.seen['g_' + e.k] || e.k === 'dusk' && S.seen.dusk)) continue; const P = ringOf(pl.x, pl.z), [q, w] = at(pl.x + e.X - P.x, pl.z + e.Z - P.z), d = Math.hypot(q - W / 2, w - W / 2), m = Math.min(1, W * .43 / (d || 1)); g.fillStyle = GCOL[e.k]; g.strokeStyle = '#fffaf0'; g.lineWidth = 2; g.beginPath(); g.arc(W / 2 + (q - W / 2) * m, W / 2 + (w - W / 2) * m, 7, 0, 7); g.fill(); g.stroke(); } }
const GCOL = { dusk: '#8f1d2c', titan: '#5f6a70', sunneck: '#e08a4a' };
function giantBig(g, on, word) {
  if (riseK !== 1) return; if (S.seen.g_titan || S.seen.dusk || S.seen.oneland) { g.save(); g.setLineDash([3, 9]); g.lineCap = 'round'; g.lineWidth = Math.max(3, big.k * 2); g.strokeStyle = '#4c5358cc'; g.beginPath(); for (let i = 0; i <= 120; i++) { const p = trailAt(i / 120 * 6.2832); g[i ? 'lineTo' : 'moveTo'](...on(p.X, p.Z)); } g.stroke(); g.restore(); }
  for (const e of giants) { if (e.gone || e.dead || e.no > 2 || e.k === 'dusk' && !S.seen.dusk) continue; const [a, b] = on(e.X, e.Z); g.beginPath(); g.arc(a, b, 8, 0, 7); g.fillStyle = GCOL[e.k]; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fffaf0'; g.stroke(); word(BEASTS[e.k].n, a, b - 14, 15, e.k === 'dusk' ? '#ffc3b5' : '#fffaf0'); }
}
// 별돌의 사흘 안내에 밤울음이와 굴의 공기를 더한다
{ const t0 = doomTip; doomTip = () => pl.under && stale > airOf(pl.under) - 25 ? '공기가 탁합니다. 밖에서 숨을 돌리세요.' : !pl.under && hunterNear() && hunter.far < 50 ? '밤울음이가 옵니다! 불돌화로 곁이나 굴로 가세요.' : t0(); }
// ---- 저장
{ const p0 = parseSave; parseSave = t => { const o = p0(t); if (o) { if (o.gear?.plate) { delete o.gear.plate; o.gear.starmail = 1; } /* 한 판 전에는 물고기와 이름표가 겹쳤다 */ const g = o.giantBack, r = {}; if (g && typeof g === 'object') for (let i = 0; i < 5; i++) if (Number.isFinite(g[i]) && g[i] > 0) r[i] = g[i]; if (Object.keys(r).length) o.giantBack = r; else delete o.giantBack; } return o; }; }
QUESTS.push({ x: '별쇳돌 얻기', t: 'get', k: 'starore', c: 3, h: '큰 지도의 점선을 따라 도는 바위메를 때리면 떨어집니다. 붉은 원을 피하세요.' }, { x: '밤울음이 쓰러뜨리기', t: 'kill', k: 'dusk', c: 1, h: '하룻밤 걸러 찾아옵니다. 낮에 바다등뼈의 굴에서 잠든 틈을 노려도 됩니다.' }, { x: '송곳니창 만들기', t: 'make', k: 'nightspear', c: 1, h: '작업대에서 밤송곳니와 별쇳돌로 만듭니다.' });
