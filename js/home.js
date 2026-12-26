// 이음집: 방을 하나씩 붙여 짓는 집. 모델과 규칙은 여기에 모으고, 다른 파일은 HOME의 함수만 부른다
// 저장 모양: { k:'home', x, z, ry, cells:[{x,z,t}], ed:{'h0,1':'door'}, roof }. 방 한 칸은 3x3이고 ed는 벽의 종류다
// 벽 이름: h는 (x,z-1)과 (x,z) 사이의 가로벽, v는 (x-1,z)와 (x,z) 사이의 세로벽
const ROOMS = {
  live: { n: '거실', act: '불 쬐기', d: '난로가 있어 집 안이 늘 따뜻합니다.', need: { plank: 6, wood: 3, stone: 6 } },
  bed: { n: '침실', act: '잠자기', d: '밤에 잠을 잡니다. 주민 2명이 삽니다.', need: { plank: 8, wood: 3, fiber: 6 } },
  cook: { n: '부엌', act: '요리', d: '모닥불처럼 요리합니다. 집 안도 따뜻해집니다.', need: { plank: 6, wood: 3, stone: 8 } },
  work: { n: '작업방', act: '제작', d: '작업대처럼 제작하고 무기를 벼립니다.', need: { plank: 8, wood: 3, rope: 2 } },
  store: { n: '저장방', act: '열기', d: '창고처럼 물건을 보관합니다.', need: { plank: 8, wood: 3, rope: 2 } },
  porch: { n: '마루', act: '쉬기', d: '벽이 없는 바깥 마루입니다. 위층에서는 난간을 두른 옥상 마루가 됩니다.', need: { plank: 5, wood: 2 } },
  stair: { n: '계단', act: '올라가기', d: '위층으로 오르는 계단입니다. 2층 자리가 함께 생깁니다.', need: { plank: 12, wood: 6 } },
};
// 이미 지은 건물을 방으로 바꿀 때: 되는 방, 더 드는 재료, 돌려받는 재료
const MERGE = { hut: { t: 'bed', need: { plank: 4 } }, house: { t: 'bed', need: {}, back: { plank: 4, brick: 3 } }, bench: { t: 'work', need: { plank: 4 } }, store: { t: 'store', need: { plank: 4 } } };
// 받침에 맞는 토씨: jo('창고','을','를')은 '창고를'
const jo = (w, a, z) => { const c = (w.charCodeAt(w.length - 1) - 0xac00) % 28; return w + (c && !(a === '으로' && c === 8) ? a : z); };
const HOME = (() => {
  const { wood, log, tiles, post, barrel, sack, pick, M } = TIMBER, U = 3, HT = 1.9, FY = .34, MAX = 8, ALL = 16, GAP = .5;
  // 층: 한 층 높이, 다락 벽 높이, 층마다 방에 더 드는 재료, 계단을 그 층까지 올리는 재료
  const ST = 2.1, KNEE = .75, TOP = 3, SV = 1.06, FNAME = ['1층', '2층', '3층', '다락방'], EXTRA = [{}, { plank: 2 }, { brick: 4 }, { bluewood: 3, amber: 1 }], LIFT = [0, ROOMS.stair.need, { brick: 10, plank: 8, wood: 4 }, { bluewood: 8, amber: 3, plank: 6 }];
  const F = q => q.f || 0, Y = f => f * ST, on = (b, f) => b.cells.filter(q => F(q) === f), topOf = b => Math.max(...b.cells.map(F)), stairOf = (b, f = 0) => b.cells.find(q => q.t === 'stair' && F(q) === f), rooms = (b, f) => b.cells.filter(q => q.t !== 'stair' && (f == null || F(q) === f)).length;
  const plus = (...a) => { const o = {}; for (const n of a) for (const k in n) o[k] = (o[k] || 0) + n[k]; return o; }, cost = (t, f = 0) => t === 'stair' ? LIFT[f || 1] : plus(ROOMS[t].need, EXTRA[f]);
  const PAL = { teal: ['청록 기와', [0x2f7f7a, 0x276c6b, 0x3a918a, 0x23605f]], clay: ['붉은 기와', [0xb8573d, 0xc4644a, 0xa84c36, 0xcf7558]], straw: ['이엉빛', [0xc9a152, 0xd6b064, 0xb98f45, 0xdcbb74]] };
  const FN = { cook: 'fire', work: 'bench', store: 'store' }, KINDS = ['wall', 'window', 'door', 'none'], WORD = { wall: '벽', window: '창', door: '문', none: '트기' };
  const homes_ = () => S.blds.filter(b => b.k === 'home');

  // ---- 자리 계산. 집 안 좌표(local)와 섬 좌표(world)를 오간다
  const toL = (b, x, z) => { const a = Math.cos(b.ry), s = Math.sin(b.ry), dx = x - b.x, dz = z - b.z; return [dx * a - dz * s, dx * s + dz * a]; };
  const toW = (b, x, z) => { const a = Math.cos(b.ry), s = Math.sin(b.ry); return { x: b.x + x * a + z * s, z: b.z - x * s + z * a }; };
  const has_ = (b, x, z, f = 0) => b.cells.find(q => q.x === x && q.z === z && F(q) === f), under = (b, lx, lz, f) => has_(b, Math.round(lx / U), Math.round(lz / U), f);
  const cellAt = (b, x, z, f) => under(b, ...toL(b, x, z), f);
  const gapC = (q, lx, lz) => Math.hypot(Math.max(0, Math.abs(lx - q.x * U) - U / 2), Math.max(0, Math.abs(lz - q.z * U) - U / 2));
  const gap = (b, x, z) => { const [lx, lz] = toL(b, x, z); let m = 1e9; for (const q of b.cells) if (!q.f) m = Math.min(m, gapC(q, lx, lz)); return m; };
  const spots = (b, q) => [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => { const w = toW(b, (q.x + i * .5) * U, (q.z + j * .5) * U); return height(w.x, w.z); });
  const baseY = b => Math.max(...on(b, 0).flatMap(q => spots(b, q))) - .14;
  const sides = q => [['h', q.x, q.z, 0, -1], ['h', q.x, q.z + 1, 0, 1], ['v', q.x, q.z, -1, 0], ['v', q.x + 1, q.z, 1, 0]].map(([k, x, z, nx, nz]) => ({ id: `${q.f || ''}${k}${x},${z}`, k, x, z, nx, nz }));
  // 계단방은 양쪽 벽에 계단이 붙으므로 두 끝으로만 드나든다. r이 1이면 z쪽으로 놓인 계단
  const shut_ = (q, e) => q?.t === 'stair' && (q.r ? e.nx !== 0 : e.nz !== 0);
  const next = (b, q) => sides(q).filter(e => !shut_(q, e)).map(e => has_(b, q.x + e.nx, q.z + e.nz, F(q))).filter((o, i, a) => o && !shut_(o, { nx: o.x - q.x, nz: o.z - q.z }));
  // 모든 벽: q는 한쪽 방, o는 맞은편 방(없으면 바깥)
  function edges(b, f = 0) {
    const out = new Map(); for (const q of on(b, f)) for (const e of sides(q)) { if (out.has(e.id)) continue; const o = has_(b, q.x + e.nx, q.z + e.nz, f), porch = q.t === 'porch', set = b.ed[e.id], side = shut_(q, e) || shut_(o, e); let kind;
      if (o) kind = side ? 'wall' : porch && o.t === 'porch' ? 'none' : set || 'door'; else kind = porch ? f ? 'rail' : 'none' : set && set !== 'none' && !(set === 'door' && (f || side)) ? set : 'window'; out.set(e.id, { ...e, f, q, o, kind, cx: (e.k === 'h' ? e.x : e.x - .5) * U, cz: (e.k === 'h' ? e.z - .5 : e.z) * U, fixed: porch && (!o || o.t === 'porch') || !!(o && side), nodoor: !o && (f > 0 || side) }); } return out;
  }
  // 바깥이나 계단에서 그 층의 모든 방에 갈 수 있는가
  // 바깥에서 문을 지나 모든 방에 갈 수 있는가
  function reach1(b, f) { const E = [...edges(b, f).values()].filter(e => e.kind === 'door' || e.kind === 'none'), seen = new Set(f ? [stairOf(b, f)] : E.filter(e => !e.o).map(e => e.q)); for (let n = -1; n !== seen.size;) { n = seen.size; for (const e of E) if (e.o && seen.has(e.q) !== seen.has(e.o)) seen.add(e.q).add(e.o); } return seen.size === on(b, f).length; }
  const reachable = b => { for (let f = topOf(b); f >= 0; f--) if (!reach1(b, f)) return false; return true; };
  const facing = (b, e) => -e.nx * Math.sin(b.ry) + e.nz * Math.cos(b.ry); // 벽 바깥쪽이 화면 앞(+)인지 뒤(-)인지
  function openUp(b) {
    for (let f = 1; f <= topOf(b); f++) if (!reach1(b, f)) for (const e of edges(b, f).values()) if (e.o && !e.fixed) b.ed[e.id] = 'door';
    if (reach1(b, 0)) return; for (const e of [...edges(b).values()].filter(e => !e.o && !e.fixed && !e.nodoor).sort((p, q) => facing(b, q) - facing(b, p))) { const was = b.ed[e.id]; b.ed[e.id] = 'door'; if (reach1(b, 0)) return; if (was) b.ed[e.id] = was; else delete b.ed[e.id]; } for (const e of edges(b).values()) if (e.o && !e.fixed) b.ed[e.id] = 'door'; const e = [...edges(b).values()].find(e => !e.o && !e.fixed && !e.nodoor); if (!reach1(b, 0) && e) b.ed[e.id] = 'door';
  }

  // ---- 모델
  const wallCache = {}, shared = {}, G = (g, x, y, z, ry = 0) => ({ k: 'g', g, p: [x, y, z], r: [0, ry, 0] });
  // 층마다 벽이 다르다: 통나무, 널빤지, 벽돌, 푸른등나무
  const BRICK = [0xb5644a, 0xa65840, 0xc27257, 0x9c5038], BLUE = [0x3d5a80, 0x4a6b8f, 0x35506f, 0x5a7fa0], PALE = [0xc49a6a, 0xb98d5e, 0xcfa878, 0xb58657];
  const row = (x, y, l, r, i, st) => !st ? log(x, y, 0, l, r, 'x', i) : st === 3 ? { ...log(x, y, 0, l, r, 'x', i), c: pick(BLUE, i) } : b(l, r * 1.7, st === 1 ? .17 : .24, pick(st === 1 ? PALE : BRICK, i), x, y, 0);
  function wall(kind, h, sd, st = 0) {
    if (kind === 'rail') return shared.rail || (shared.rail = merge([...[-1.4, -.7, 0, .7, 1.4].map(x => b(.1, .72, .1, 0x7a5236, x, FY + .36, 0)), b(U + .1, .1, .14, 0x9c7049, 0, FY + .74, 0), b(U, .06, .08, 0x8f6442, 0, FY + .4, 0)]));
    sd = ((sd % 4) + 4) % 4; const key = `${kind}|${h}|${sd}|${st}`; if (wallCache[key]) return wallCache[key]; const o = [], r = .12, n = Math.round(h / (r * 1.8));
    for (let i = 0; i < n; i++) { const y = FY + r + i * r * 1.8, g = kind === 'door' && y < FY + 1.5 ? GAP * 2 + .06 : kind === 'window' && y > FY + .62 && y < FY + 1.42 ? 1.05 : 0; if (!g) o.push(row(0, y, U + .24, r, i + sd * 9, st)); else { const l = (U + .24 - g) / 2; for (const q of [-1, 1]) o.push(row(q * (g + l) / 2, y, l, r, i + sd * 9 + q, st)); } }
    if (kind === 'door') { const t = Math.min(h, 1.62); for (const q of [-.56, .56]) o.push(b(.1, t, .32, 0x4a3325, q, FY + t / 2, 0)); if (h > 1.5) o.push(b(1.24, .12, .34, 0x4a3325, 0, FY + 1.64, 0)); const d = Math.min(1.5, h); o.push({ ...b(.9, d, .08, 0x966a46, .8, FY + d / 2, .42), r: [0, -1.15, 0] }); }
    if (kind === 'window' && h > 1.4) o.push(b(1.12, .1, .3, 0x4a3325, 0, FY + .62, 0), b(1.12, .1, .3, 0x4a3325, 0, FY + 1.44, 0), ...[-.54, .54].map(x => b(.1, .84, .3, 0x4a3325, x, FY + 1.03, 0)), b(.98, .74, .05, 0xffd98a, 0, FY + 1.03, 0), b(.05, .74, .1, 0x4a3325, 0, FY + 1.03, 0), b(.98, .05, .1, 0x4a3325, 0, FY + 1.03, 0));
    return wallCache[key] = merge(o);
  }
  const FLOOR = { live: 0xb98a5c, bed: 0xa9794e, cook: 0x9a8f80, work: 0x8f6a48, store: 0x83603f, porch: 0xc49a6a, stair: 0xa9794e };
  const floor = t => shared['f' + t] || (shared['f' + t] = merge([b(U, 1.7, U, 0x7d7f78, 0, -.58, 0), ...[...Array(8)].map((_, i) => b(U - .02, .07, U / 8 - .025, new THREE.Color(FLOOR[t]).offsetHSL(0, 0, (hash(i, t.length) - .5) * .07).getHex(), 0, FY - .03, -U / 2 + (i + .5) * U / 8)), ...(t === 'live' ? [c(1, 1, .03, 24, 0xc9452c, 0, FY + .02, .1), c(.76, .76, .04, 24, 0xf0c48a, 0, FY + .025, .1), c(.42, .42, .05, 24, 0x2f7f7a, 0, FY + .03, .1)] : t === 'bed' ? [b(1.5, .03, .9, 0x2f7f7a, 0, FY + .02, .35), b(1.3, .04, .7, 0xe6d3a8, 0, FY + .02, .35)] : [])]));
  // 위층 바닥. 계단방은 아래에서 올라오는 자리를 비우고 난간을 두른다(s: 비울 쪽)
  const slab = (t, s) => shared[`u${t}${s || 0}`] || (shared[`u${t}${s || 0}`] = merge([...[...Array(8)].flatMap((_, i) => { const v = -U / 2 + (i + .5) * U / 8; return s && v * s > .75 ? [] : [b(U - .02, .07, U / 8 - .025, new THREE.Color(FLOOR[t]).offsetHSL(0, 0, (hash(i, t.length) - .5) * .07).getHex(), 0, FY - .03, v), b(U, .16, U / 8, 0x6d4a30, 0, FY - .14, v)]; }), ...(s ? [b(2.1, .06, .07, 0x9c7049, -.35, FY + .62, s * .72), ...[-1.35, -.65, .05, .68].map(x => b(.07, .64, .07, 0x7a5236, x, FY + .3, s * .72))] : []), ...(t === 'bed' ? [b(1.5, .03, .9, 0x2f7f7a, 0, FY + .02, .35), b(1.3, .04, .7, 0xe6d3a8, 0, FY + .02, .35)] : t === 'live' ? [c(1, 1, .03, 24, 0xc9452c, 0, FY + .02, .1), c(.76, .76, .04, 24, 0xf0c48a, 0, FY + .025, .1), c(.42, .42, .05, 24, 0x2f7f7a, 0, FY + .03, .1)] : [])]));
  // 한 층을 오르는 계단. u(-1.2에서 1.2)로 오르며, 디딤판 사이가 트여 뒤가 보인다
  const flight = () => shared.flight || (shared.flight = merge([...[...Array(8)].flatMap((_, i) => [b(.34, .08, .62, i % 2 ? 0xdcb486 : 0xcfa472, -1.05 + i * .3, FY + (i + 1) * ST / 8 - .04, 0), b(.345, .02, .3, 0xc9452c, -1.05 + i * .3, FY + (i + 1) * ST / 8 + .005, 0)]), ...[-.3, .3].map(z => ({ ...b(3.05, .1, .07, 0x6d4a30, 0, FY + ST / 2 - .02, z), r: [0, 0, Math.atan2(ST, 2.35)] }))]));
  const lid = col => shared['l' + col] || (shared['l' + col] = merge([...Array(6)].flatMap((_, i) => [...Array(6)].map((_, j) => b(.48, .1, .48, pick(PAL[col][1], i * 7 + j), -1.25 + i * .5, FY - .02 + .02 * (hash(i, j) - .5), -1.25 + j * .5)))));
  // 계단방 안의 자리: u는 계단을 따라, v는 옆으로. 1층 계단은 화면 뒤쪽에 붙고 층마다 번갈아 놓인다
  // 화면 앞쪽으로 오르면 계단이 옆모서리만 보이므로, 늘 뒤로 멀어지며 오르게 뒤집는다(way)
  const way = (h, q) => facing(h, q.r ? { nx: 0, nz: 1 } : { nx: 1, nz: 0 }) > .01 ? -1 : 1, sg = (h, q, f) => (facing(h, q.r ? { nx: -1, nz: 0 } : { nx: 0, nz: 1 }) * way(h, q) > 0 ? -1 : 1) * (f % 2 ? -1 : 1), uv = (h, q, u, v) => { const k = way(h, q); return [q.x * U + (q.r ? -v : u) * k, q.z * U + (q.r ? u : v) * k]; }, turn = (h, q) => (q.r ? -Math.PI / 2 : 0) + (way(h, q) < 0 ? Math.PI : 0);
  // 가구는 벽에 붙는 한 줄(너비 2.5, 깊이 .95)로 만든다. 벽이 z=0, 방 안쪽이 +z
  const shift = (m, x, y, z) => m.map(q => ({ ...q, p: [(q.p?.[0] || 0) + x, (q.p?.[1] || 0) + y, (q.p?.[2] || 0) + z] }));
  const bunk = (x, y) => [b(2, .1, .86, 0x7a5236, x, y, .47), b(1.9, .14, .78, 0xf0e2c4, x, y + .11, .47), b(1.25, .1, .82, 0xd2553a, x + .32, y + .2, .47), b(.42, .13, .6, 0xffffff, x - .7, y + .22, .47)];
  const FIT = {
    live: () => [...[0, 1, 2, 3].flatMap(i => [rk(.3, i % 2 ? 0x8a918e : 0x747c7b, 0, -.2, .2 + i * .34, .32, .8, .75, .9), rk(.3, i % 2 ? 0x747c7b : 0x8a918e, 0, .8, .2 + i * .34, .32, .8, .75, .9)]), b(1.4, .16, .75, 0x5a3d2c, .3, 1.45, .38), b(.75, 1, .3, 0x2a1712, .3, .5, .18), s(.2, 0xff8a3c, .3, .24, .42, 1.3, 1, .7), s(.12, 0xffe27a, .3, .34, .48), log(.3, .1, .5, .7, .07, 'x', 1), b(.7, .3, .7, 0x7a5236, -.85, .17, .45), b(.66, .12, .66, 0x2f7f7a, -.85, .38, .45), c(.1, .07, .16, 10, 0xb5563b, .7, 1.6, .38), s(.13, 0x6fae4f, .7, 1.75, .38)],
    bed: () => [...bunk(-.2, .32), ...bunk(-.2, 1.12), ...[-1.2, .8].flatMap(x => [.08, .86].map(z => b(.09, 1.5, .09, 0x5a3d2c, x, .75, z))), ...[0, 1, 2, 3].map(i => b(.36, .05, .06, 0x5a3d2c, .5, .3 + i * .27, .95)), b(.05, 1.2, .06, 0x5a3d2c, .33, .65, .95), b(.05, 1.2, .06, 0x5a3d2c, .67, .65, .95), b(.42, .45, .45, 0x9c7049, 1.1, .23, .35), s(.1, 0xffd98a, 1.1, .56, .35)],
    cook: () => [b(1.2, .75, .8, 0x8a918e, -.5, .38, .45), b(.5, .4, .1, 0x2a1712, -.5, .32, .84), s(.16, 0xff8a3c, -.5, .27, .86, 1.3, .8, .5), c(.27, .2, .26, 12, 0x3d4f5c, -.55, .9, .45), b(.36, 1.7, .36, 0x747c7b, -.95, .85, .22), b(1, .72, .75, 0x9c7049, .7, .36, .42), b(1.04, .06, .8, 0xc49a6a, .7, .74, .42), s(.11, 0xe85a3c, .45, .86, .3), s(.11, 0xe2b553, .7, .86, .5), s(.11, 0x6fae4f, .95, .86, .32)],
    work: () => M.bench.slice(0, -1).filter(q => q.k !== 'l' || q.p || Math.abs(q.path[0][0]) <= 1.2).map(q => ({ ...q, p: q.p ? [q.p[0] * .85 - .1, q.p[1] * .85, q.p[2] * .75 + .46] : [-.1, 0, .46], s: (q.s || [1, 1, 1]).map((v, i) => v * [.85, .85, .75][i]) })),
    store: () => [...shift(barrel(0, 0), -.9, 0, .42), ...shift(barrel(0, 0), -.15, 0, .4), b(.7, .55, .65, 0xa67a52, .65, .28, .4), b(.5, .4, .5, 0x9c7049, .6, .75, .4), ...shift([].concat(sack(0, 0, .26)), 1.1, 0, .62)],
  };
  const fit = t => shared['i' + t] || (shared['i' + t] = merge(FIT[t]()));
  // 방마다 가구를 둘 벽: 문이 없는 벽 가운데 화면 뒤쪽을 먼저 고른다
  function layout(b, f = 0) { const E = edges(b, f), L = new Map(); for (const q of on(b, f)) { if (q.t === 'porch' || q.t === 'stair') continue; const w = sides(q).map(e => ({ ...e, kind: E.get(e.id).kind })).filter(e => e.kind === 'wall' || e.kind === 'window').sort((p, o) => facing(b, p) - facing(b, o))[0]; if (w) L.set(q, w); } return L; }
  function rects(C, wide) {
    const left = new Set(C), out = [], xs = C.map(q => q.x), zs = C.map(q => q.z); while (left.size) { let best; for (let x0 = Math.min(...xs); x0 <= Math.max(...xs); x0++) for (let z0 = Math.min(...zs); z0 <= Math.max(...zs); z0++) for (let w = 1; w <= MAX; w++) for (let d = 1; d <= MAX; d++) { if (Math.min(w, d) > wide) continue; let n = 0, ok = 1; for (let i = 0; i < w && ok; i++) for (let j = 0; j < d; j++) { const q = C.find(q => q.x === x0 + i && q.z === z0 + j); if (!q) { ok = 0; break; } if (left.has(q)) n++; } if (ok && n) { const v = n * 10 + w * d + (w >= d ? .5 : 0); if (!best || v > best.v) best = { v, x0, z0, w, d }; } } out.push(best); for (const q of [...left]) if (q.x >= best.x0 && q.x < best.x0 + best.w && q.z >= best.z0 && q.z < best.z0 + best.d) left.delete(q); } return out;
  }
  function roof(w, d, col) { const key = `r${w},${d},${col}`; if (shared[key]) return shared[key]; const len = w * U, dep = d * U, a = .62, sl = (dep / 2 + .42) / Math.cos(a), top = FY + HT + dep / 2 * Math.tan(a) + .12, q = [...tiles(len + .7, sl, top, .02, a, Math.round(len * 2), Math.round(sl * 2.8), PAL[col][1]), log(0, top + .06, 0, len + .8, .12, 'x', 2)], n = Math.ceil(dep / 2 * Math.tan(a) / .28); for (const e of [-1, 1]) for (let i = 0; i < n; i++) q.push(b(.14, .3, Math.max(.2, dep - i * .56 / Math.tan(a) - .25), pick(wood, i + e + 1), e * len / 2, FY + HT + .1 + i * .28, 0)); return shared[key] = merge(q); }
  const gableWin = d => shared['g' + d] || (shared['g' + d] = merge([-1, 1].flatMap(e => [b(.08, .62, .7, 0x4a3325, e * (d * U / 2 + .08), 0, 0), b(.1, .48, .56, 0xffd98a, e * (d * U / 2 + .09), 0, 0), b(.13, .48, .05, 0x4a3325, e * (d * U / 2 + .09), 0, 0)])));
  // lv가 없으면 지붕까지 덮은 겉모습, 있으면 그 층을 연 모습(위층은 걷고 앞벽을 낮춘다). only를 주면 그 방만 만든다
  function build(h, lv, only) {
    const o = [], y0 = baseY(h), W = Math.PI / 2, open = lv != null, top = open ? lv : topOf(h);
    for (let f = only ? lv : 0; f <= top; f++) {
      const y = Y(f), E = edges(h, f), cut = open && f === lv, bare = q => !has_(h, q.x, q.z, f + 1);
      for (const q of on(h, f)) { if (only && q !== only) continue; const st = q.t === 'stair';
        if (!f) o.push(G(floor(q.t), q.x * U, 0, q.z * U)); else if (cut || st || bare(q)) o.push(G(slab(q.t, st ? sg(h, q, f - 1) : 0), q.x * U, y, q.z * U, st ? turn(h, q) : 0));
        if (st && open) { if (f && cut) { const [x, z] = uv(h, q, 0, sg(h, q, f - 1) * SV); o.push(G(flight(), x, y - ST, z, turn(h, q))); } if (cut && has_(h, q.x, q.z, f + 1)) { const [x, z] = uv(h, q, 0, sg(h, q, f) * SV); o.push(G(flight(), x, y, z, turn(h, q))); } }
        if (open && !cut && bare(q) && !(f && q.t === 'porch')) o.push(G(lid(h.roof), q.x * U, y + ST, q.z * U));
        if (q.t === 'porch' && !f) for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { if (has_(h, q.x + i, q.z) || has_(h, q.x, q.z + j)) continue; const s = cut ? 1 : 0; o.push(G(shared['p' + s] || (shared['p' + s] = merge([].concat(post(0, 0, s ? .9 : HT + FY)))), (q.x + i * .45) * U, 0, (q.z + j * .45) * U)); } }
      if (cut) for (const [q, w] of layout(h, f)) if (!only || q === only) o.push(G(fit(q.t), (q.x + w.nx * .46) * U, y + FY, (q.z + w.nz * .46) * U, Math.atan2(-w.nx, -w.nz)));
      for (const e of E.values()) { if (e.kind === 'none' || only && e.q !== only && e.o !== only || !cut && e.o && e.q.t !== 'porch' && e.o.t !== 'porch') continue; const a = facing(h, e), full = f === TOP ? KNEE : HT, H = Math.min(full, !cut ? HT : e.o ? 1.05 : a > .3 ? .5 : a < -.3 ? HT : 1.25), kind = e.kind === 'window' && H < 1.4 ? 'wall' : e.kind; o.push(G(wall(kind, H, e.x * 7 + e.z * 13, f), e.cx, y, e.cz, e.k === 'h' ? e.nz < 0 && !e.o ? Math.PI : 0 : e.nx < 0 && !e.o ? -W : W));
        if (e.kind === 'door' && !e.o) { const w = toW(h, e.cx + e.nx * .7, e.cz + e.nz * .7), drop = clamp(y0 + FY - height(w.x, w.z), .2, 1.6), n = Math.max(1, Math.round(drop / .24)), ry = Math.atan2(e.nx, e.nz); for (let i = 1; i < n + 1; i++) o.push({ ...b(1.15, .9, .34, i % 2 ? 0x9c7049 : 0x855b3b, e.cx + e.nx * (.12 + i * .3), FY - i * drop / (n + 1) - .45, e.cz + e.nz * (.12 + i * .3)), r: [0, ry, 0] }); } }
      if (!open) for (const r of rects(on(h, f).filter(q => bare(q) && !(f && q.t === 'porch')), f === TOP ? 1 : 2)) { const x = (r.x0 + (r.w - 1) / 2) * U, z = (r.z0 + (r.d - 1) / 2) * U, yy = y - (f === TOP ? HT - KNEE : 0), along = r.w >= r.d; o.push(G(along ? roof(r.w, r.d, h.roof) : roof(r.d, r.w, h.roof), x, yy, z, along ? 0 : W)); if (f === TOP) o.push(G(gableWin(Math.max(r.w, r.d)), x, y + FY + .72, z, along ? 0 : W)); }
    }
    return merge(o);
  }
  const sample = t => ({ x: 0, z: 0, ry: 0, roof: 'teal', cells: [{ x: 0, z: 0, t }], ed: { 'h0,1': 'door' } });
  // 터가 물이나 비탈이어도 예시 모델은 평평한 땅으로 본다
  const sampleGeo = () => { const h = sample('live'), g = [G(floor('live'), 0, 0, 0), ...sides(h.cells[0]).map(e => G(wall(e.id === 'h0,1' ? 'door' : 'window', HT, 0), e.nx * U / 2, 0, e.nz * U / 2, e.k === 'h' ? 0 : Math.PI / 2)), G(roof(1, 1, 'teal'), 0, 0, 0)]; const m = merge(g), p = m.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -.3) p.setY(i, -.3); return m; };

  // ---- 화면에 세우기
  const FADE = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .42 }), info = new WeakMap(), of = b => info.get(b) || (info.set(b, {}), info.get(b));
  function stand(b, g) { const d = of(b); for (const m of [d.shut, ...Object.values(d.opens || {})]) if (m) { g.remove(m); m.geometry.dispose(); } info.set(b, { g }); g.position.y = baseY(b); of(b).shut = put(b); mow(); }
  function put(b, lv) { const d = of(b), m = new THREE.Mesh(build(b, lv), lv == null ? MAT : MAT_IN); m.castShadow = m.receiveShadow = true; d.g.add(inked(m)); return m; }
  const remake = b => { const g = bMesh.get(b); if (g) stand(b, g); pl.nav = null; };
  // 집터의 풀은 뉘어 둔다. 허물면 다시 자란다
  let mown = [];
  function mow() { const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), hs = homes_(), set = (t, i, v) => { const [x, h, z, w, a] = t.l[i]; t.m.setMatrixAt(i, m4.compose(new THREE.Vector3(x - t.x, h - .03, z - t.z), q4.setFromEuler(e4.set(0, a, 0)), new THREE.Vector3(w * v, w * v, w * v))); t.m.instanceMatrix.needsUpdate = true; }; for (const [t, i] of mown) set(t, i, 1); mown = []; for (const t of turf) for (const h of hs) { if (Math.hypot(t.x - h.x, t.z - h.z) > 60) continue; t.l.forEach((p, i) => { if (Math.abs(p[0] - h.x) < 26 && Math.abs(p[2] - h.z) < 26 && gap(h, p[0], p[2]) < .25) { set(t, i, 0); mown.push([t, i]); } }); } }
  const occluded = b => { for (let t = .8; t < 15; t += .6) { const x = pl.x, z = pl.z + t * .69; let f = -1; for (const q of b.cells) if (F(q) > f && gapC(q, ...toL(b, x, z)) === 0) f = F(q); if (f >= 0 && t * .78 < Y(f) + 3.6) return true; } return false; };
  // 열어 보일 층. 손보는 중이면 고른 층, 안에 있으면 내가 있는 층
  const shown = b => RM?.b === b ? RM.tab === 'roof' ? null : RM.f : pl.room?.b === b ? pl.lv : null;
  function draw() { for (const b of homes_()) { const d = of(b); if (!d.g) continue; const lv = shown(b), open = lv != null; d.opens ||= {}; if (open && !d.opens[lv]) d.opens[lv] = put(b, lv); for (const f in d.opens) d.opens[f].visible = open && +f === lv; d.shut.visible = !open; d.shut.material = !open && playing && !RM && dist(b, pl) < 34 && occluded(b) ? FADE : MAT; d.shut.ink.visible = d.shut.material === MAT; } if (RM) helpers(); }
  const homeY = b => of(b).g?.position.y ?? baseY(b), yOf = e => homeY(e.b) + FY + Y(e.door ? 0 : F(e.q));
  const floorY = (x, z, lv = 0) => { if (S) for (const b of S.blds) if (b.k === 'home' && Math.abs(b.x - x) < 28 && Math.abs(b.z - z) < 28 && cellAt(b, x, z, lv)) return homeY(b) + FY + Y(lv); return groundY(x, z); };

  // ---- 벽에 막히기와 길 찾기
  function solids(b, f = 0) {
    const d = of(b), key = (ride ? 'sr' : 's') + f; if (d[key]) return d[key]; const segs = [], boxes = [];
    for (const e of edges(b, f).values()) { if (e.kind === 'none') continue; for (const [p, q] of e.kind === 'door' && !ride ? [[-U / 2, -GAP], [GAP, U / 2]] : [[-U / 2, U / 2]]) segs.push(e.k === 'h' ? { h: 1, w: e.cz, a: e.cx + p, z: e.cx + q } : { h: 0, w: e.cx, a: e.cz + p, z: e.cz + q }); }
    const q0 = stairOf(b, f); if (q0) for (const s of [stairOf(b, f + 1) && sg(b, q0, f), f && sg(b, q0, f - 1)]) if (s) { const [x, z] = uv(b, q0, 0, s * .95); boxes.push(q0.r ? { x, z, w: .4, d: 1.35, nx: Math.sign(q0.x * U - x), nz: 0 } : { x, z, w: 1.35, d: .4, nx: 0, nz: Math.sign(q0.z * U - z) }); }
    for (const [q, w] of layout(b, f)) { const cx = (q.x + w.nx * .31) * U, cz = (q.z + w.nz * .31) * U; boxes.push({ x: cx, z: cz, w: w.nx ? .45 : 1.15, d: w.nx ? 1.15 : .45, nx: -w.nx, nz: -w.nz }); } return d[key] = { segs, boxes };
  }
  function blocked(S0, x, z, r) { for (const s of S0.segs) { const u = s.h ? x : z, v = s.h ? z : x; if (Math.hypot(Math.max(0, s.a - u, u - s.z), v - s.w) < r) return true; } for (const o of S0.boxes) if (Math.hypot(Math.max(0, Math.abs(x - o.x) - o.w), Math.max(0, Math.abs(z - o.z) - o.d)) < r) return true; return false; }
  const clear = (S0, a, z, r) => { const l = Math.hypot(z[0] - a[0], z[1] - a[1]), n = Math.ceil(l / .12); for (let i = 1; i <= n; i++) if (blocked(S0, a[0] + (z[0] - a[0]) * i / n, a[1] + (z[1] - a[1]) * i / n, r)) return false; return true; };
  function push(b, e, r) {
    if (Math.abs(e.x - b.x) > 30 || Math.abs(e.z - b.z) > 30) return; const f = e === pl ? pl.lv : 0; if (f && pl.room?.b !== b || gap(b, e.x, e.z) > r + .2) return; const S0 = solids(b, f); let [x, z] = toL(b, e.x, e.z); const x0 = x, z0 = z; if (e === pl) r = ride ? .5 : .28;
    // 빠르게 구르면 한 걸음에 벽을 넘을 수 있어, 앞서 있던 자리와 견주어 되돌린다
    const back = () => { if (e !== pl || pl.ox == null) return; const [ax, az] = toL(b, pl.ox, pl.oz); let hit = null; for (const s of S0.segs) { const v0 = s.h ? az : ax, v1 = s.h ? z : x, u0 = s.h ? ax : az, u1 = s.h ? x : z; if ((v0 - s.w) * (v1 - s.w) < 0) { const u = u0 + (u1 - u0) * (s.w - v0) / (v1 - v0); if (u > s.a - .05 && u < s.z + .05) { const v = s.w + Math.sign(v0 - s.w) * (r + .08); if (s.h) z = v; else x = v; hit = [ax, az]; } } } return hit; };
    back();
    for (let k = 0; k < 2; k++) {
      for (const o of S0.boxes) { const dx = x - o.x, dz = z - o.z, px = o.w + r - .05 - Math.abs(dx), pz = o.d + r - .05 - Math.abs(dz); if (px <= 0 || pz <= 0) continue; const into = o.nx ? o.w + r - .05 - dx * o.nx : o.d + r - .05 - dz * o.nz; if (o.nx) into < pz ? x += o.nx * into : z += Math.sign(dz || 1) * pz; else into < px ? z += o.nz * into : x += Math.sign(dx || 1) * px; } // 가구는 벽 쪽으로 밀지 않는다
      for (const s of S0.segs) { const u = s.h ? x : z, v = s.h ? z : x, n = clamp(u, s.a, s.z), du = u - n, dv = v - s.w, d = Math.hypot(du, dv), m = r + .08; if (d < m) { const nu = d > .001 ? n + du / d * m : u, nv = d > .001 ? s.w + dv / d * m : s.w + m; if (s.h) { x = nu; z = nv; } else { z = nu; x = nv; } } }
    }
    if (back()) { const was = back(); if (was) [x, z] = was; }
    if (x !== x0 || z !== z0) { const w = toW(b, x, z); e.x = w.x; e.z = w.z; }
  }
  // 집을 돌거나 문을 지나는 길. 반 칸(.5) 격자를 넓게 훑은 뒤 곧게 편다
  function route(b, from, to, f) {
    const S0 = solids(b, f), r = ride ? .5 : .34, C = on(b, 0), xs = C.map(q => q.x * U), zs = C.map(q => q.z * U), x0 = Math.min(...xs) - 4, z0 = Math.min(...zs) - 4, nx = Math.round((Math.max(...xs) + 4 - x0) * 2) + 1, nz = Math.round((Math.max(...zs) + 4 - z0) * 2) + 1, id = (i, j) => j * nx + i, P = k => [x0 + k % nx / 2, z0 + Math.floor(k / nx) / 2], bad = k => blocked(S0, ...P(k), r);
    const near = p => { let best = -1, bd = 1e9; const ci = clamp(Math.round((p[0] - x0) * 2), 0, nx - 1), cj = clamp(Math.round((p[1] - z0) * 2), 0, nz - 1); for (let i = Math.max(0, ci - 3); i <= Math.min(nx - 1, ci + 3); i++) for (let j = Math.max(0, cj - 3); j <= Math.min(nz - 1, cj + 3); j++) { const k = id(i, j), q = P(k), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd && !bad(k) && (d < .4 || clear(S0, p, q, .12))) { bd = d; best = k; } } return best; };
    const s0 = near(from), t0 = near(to); if (s0 < 0) return null; const prev = new Int32Array(nx * nz).fill(-1), cost = new Float32Array(nx * nz).fill(1e9), seen = new Uint8Array(nx * nz), tp = t0 < 0 ? to : P(t0); cost[s0] = 0; let heap = [[0, s0]], end = s0, ed = 1e9;
    while (heap.length) { let m = 0; for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[m][0]) m = i; const [, k] = heap[m]; heap[m] = heap[heap.length - 1]; heap.pop(); if (seen[k]) continue; seen[k] = 1; const p = P(k), d = Math.hypot(p[0] - tp[0], p[1] - tp[1]); if (d < ed) { ed = d; end = k; } if (k === t0) break; const i = k % nx, j = Math.floor(k / nx);
      for (let a = -1; a < 2; a++) for (let o = -1; o < 2; o++) { if (!a && !o || i + a < 0 || i + a >= nx || j + o < 0 || j + o >= nz) continue; const q = id(i + a, j + o); if (seen[q] || bad(q) || a && o && (bad(id(i + a, j)) || bad(id(i, j + o)))) continue; const v = cost[k] + (a && o ? .7072 : .5); if (v < cost[q] - 1e-4) { cost[q] = v; prev[q] = k; const w = P(q); heap.push([v + Math.hypot(w[0] - tp[0], w[1] - tp[1]), q]); } } }
    const path = []; for (let k = end; k >= 0; k = prev[k]) path.unshift(P(k)); const full = end === t0; if (full && clear(S0, P(end), to, .3)) path.push(to); const out = []; let at = from, i = 0; while (i < path.length) { let j = path.length - 1; while (j > i && !clear(S0, at, path[j], .33)) j--; out.push(at = path[j]); i = j + 1; } return { pts: out.map(p => toW(b, ...p)), full };
  }
  // 목표까지 곧장 갈 수 없으면 다음에 밟을 자리와 남은 거리를 알려 준다
  function steer(g, o) {
    const via = toStair(g), tx = via ? via.sx : o.sx ?? o.x, tz = via ? via.sz : o.sz ?? o.z; let n = pl.nav; if (via && pl.room?.q === via.q && Math.hypot(tx - pl.x, tz - pl.z) < .35) { climb(via); return { x: pl.x, z: pl.z, d: 99 }; } const direct = via ? { x: tx, z: tz, d: Math.hypot(tx - pl.x, tz - pl.z) + 9 } : null; if (n && (n.g !== g || Math.hypot(n.tx - tx, n.tz - tz) > .6 || clock > n.till || n.ride !== !!ride)) n = pl.nav = null;
    if (!n) { for (const b of homes_()) { if (Math.abs(b.x - pl.x) > 34 || Math.abs(b.z - pl.z) > 34 || pl.lv && pl.room?.b !== b) continue; const S0 = solids(b, pl.lv), a = toL(b, pl.x, pl.z), z = toL(b, tx, tz); if (clear(S0, a, z, .3)) continue; const R0 = route(b, a, z, pl.lv); if (R0?.pts.length) { n = pl.nav = { g, tx, tz, till: clock + 1.5, ride: !!ride, ...R0 }; break; } } if (!n) return direct; }
    while (n.pts.length && Math.hypot(n.pts[0].x - pl.x, n.pts[0].z - pl.z) < .12) n.pts.shift(); if (!n.pts.length) { pl.nav = null; return n.full ? direct : { end: 1 }; } let d = 0, q = pl; for (const p of n.pts) { d += Math.hypot(p.x - q.x, p.z - q.z); q = p; } return { x: n.pts[0].x, z: n.pts[0].z, d: via ? d + 9 : d };
  }
  // 목표가 다른 층이면 먼저 밟을 계단
  function toStair(g) { const e = g.e, room = e?.kind === 'room' && !e.door ? e : null, b = room ? room.b : g.lv ? g.b : null, want = room ? F(room.q) : g.lv || 0, here = pl.room?.b; if (pl.lv > 0 && (want < pl.lv || b !== here)) return ents(here).find(o => o.stair < 0 && F(o.q) === pl.lv); if (want > pl.lv) return ents(b).find(o => o.stair > 0 && F(o.q) === pl.lv); return null; }
  // ---- 계단 오르내리기: 정해진 길을 따라 걷는다
  function climb(e) {
    const { b, q, stair } = e, f = F(q), lo = stair > 0 ? f : f - 1, s = sg(b, q, lo), yy = n => homeY(b) + FY + Y(n), P = (u, v, y) => ({ ...toW(b, ...uv(b, q, u, v)), y }), pts = [P(-1.05, 0, yy(lo)), P(-1.1, s * SV, yy(lo)), P(1.05, s * SV, yy(lo + 1)), P(1.05, 0, yy(lo + 1))]; if (stair < 0) pts.reverse();
    pl.climb = { b, f: f + stair, pts, i: 0, y: yy(f) }; pl.act = pl.nav = null; pl.roll = 0; sfx('pick');
  }
  function climbStep(dt) {
    const c = pl.climb; if (!S.blds.includes(c.b)) { pl.climb = null; pl.lv = 0; return; } let go = 4 * dt; while (go > 0 && c.i < c.pts.length) { const p = c.pts[c.i], dx = p.x - pl.x, dz = p.z - pl.z, d = Math.hypot(dx, dz); if (d > .02) pl.dir = Math.atan2(dx, dz); const k = d <= go ? 1 : go / d; pl.x += dx * k; pl.z += dz * k; c.y += (p.y - c.y) * k; go -= d; if (k === 1) c.i++; }
    if (c.i === 2 && Math.abs(c.y - c.pts[2].y) < ST / 2 || c.i > 2) pl.lv = c.f; if (c.i >= c.pts.length) { pl.climb = pl.nav = null; pl.lv = c.f; pl.hx = pl.x; pl.hz = pl.z; if (pl.goal) delete pl.goal.bd; dirty = true; }
  }

  // ---- 방 쓰기
  function ents(b) { const d = of(b); if (d.ents) return d.ents; const L = new Map([0, 1, 2, 3].flatMap(f => [...layout(b, f)])); return d.ents = b.cells.flatMap(q => { if (q.t === 'stair') return [1, -1].filter(s => has_(b, q.x, q.z, F(q) + s)).map(s => { const g = sg(b, q, s > 0 ? F(q) : F(q) - 1), a = toW(b, ...uv(b, q, -s * 1.05, g * .7)), m = toW(b, ...uv(b, q, -s * 1.05, 0)); return { kind: 'room', stair: s, b, q, x: a.x, z: a.z, sx: m.x, sz: m.z }; }); const w = L.get(q), a = toW(b, (q.x + (w ? w.nx * .3 : 0)) * U, (q.z + (w ? w.nz * .3 : 0)) * U), m = toW(b, (q.x - (w ? w.nx * .06 : 0)) * U, (q.z - (w ? w.nz * .06 : 0)) * U); return { kind: 'room', b, q, x: a.x, z: a.z, sx: m.x, sz: m.z }; }); }
  // 바깥에서 들어가는 자리들
  function doors(b) { const d = of(b); if (d.doors) return d.doors; const E = [...edges(b).values()].filter(e => !e.o && (e.kind === 'door' || e.fixed)).sort((p, q) => (q.kind === 'door') - (p.kind === 'door') || facing(b, q) - facing(b, p)); return d.doors = E.map(e => { const w = toW(b, e.cx + e.nx * 1.1, e.cz + e.nz * 1.1); return { kind: 'room', door: 1, b, q: e.q, x: w.x, z: w.z }; }); }
  const front = b => doors(b)[0] || { x: b.x, z: b.z + 3 };
  const enter = e => { const q = ents(e.b).find(o => o.q === e.q); pl.goal = { type: 'go', x: q.sx, z: q.sz, t: 0 }; };
  function near() { if (pl.room) return ents(pl.room.b).filter(e => e.q === pl.room.q && e.q.t !== 'porch').sort((p, q) => dist(p, pl) - dist(q, pl))[0]; let best, bd = 2; for (const b of homes_()) if (dist(b, pl) < 34) for (const e of doors(b)) { const d = dist(e, pl); if (d < bd) { bd = d; best = e; } } return best; }
  const label = e => e.door ? ['들어가기', BUILDS.home.n] : e.stair ? [e.stair > 0 ? '올라가기' : '내려가기', FNAME[F(e.q) + e.stair]] : [ROOMS[e.q.t].act, ROOMS[e.q.t].n], reach = e => e.door ? 2 : 1.3, inside = e => e.door || pl.room?.q === e.q;
  function use(e) {
    if (e.door) return ride ? pop('내려서 들어가세요', 1) : enter(e); if (e.stair) { pl.goal = null; return climb(e); } const t = e.q.t; if (t === 'bed') { const h = hour(); return h > 5 && h < 18 ? pop('저녁 6시부터 잘 수 있습니다', 1) : sleep(); } if (t === 'store') return sheet('bag'); if (FN[t]) return sheet('craft', FN[t]); if (t === 'live') pop('난로 곁이 따뜻합니다');
  }
  function tapped(e) { if (pl.room?.b === e.b && !e.door) return e; if (ride) { pop('내려서 들어가세요', 1); return null; } enter(e); return null; }
  function step() {
    if (pl.lv > 0 && !pl.climb) { const b = pl.room?.b; if (!b || !S.blds.includes(b)) pl.lv = 0; else if (cellAt(b, pl.x, pl.z, pl.lv)) { pl.hx = pl.x; pl.hz = pl.z; } else if (pl.hx != null && cellAt(b, pl.hx, pl.hz, pl.lv)) { pl.x = pl.hx; pl.z = pl.hz; } else pl.lv = 0; }
    let r = null; for (const b of homes_()) { if (Math.abs(b.x - pl.x) > 28 || Math.abs(b.z - pl.z) > 28) continue; const q = cellAt(b, pl.x, pl.z, pl.lv); if (q) { r = pl.room?.q === q ? pl.room : { b, q }; break; } } if (r !== pl.room) { pl.room = r; dirty = true; if (r && !S.seen.home) { S.seen.home = 1; toast(touch ? '왼쪽 아래 단추로 방을 더 붙이고 벽을 바꿀 수 있습니다' : 'N 키나 왼쪽 아래 단추로 방을 더 붙이고 벽을 바꿀 수 있습니다', 1); } }
  }
  const warm = () => !!pl.room && !broken(pl.room.b) && !(pl.lv === 0 && awash(pl)) && pl.room.q.t !== 'porch' && pl.room.b.cells.some(q => q.t === 'live' || q.t === 'cook');
  // 방이 대신하는 건물까지 함께 찾는다
  const places = k => S.blds.flatMap(b => b.k === k ? [b] : b.k === 'home' ? ents(b).filter(e => FN[e.q.t] === k) : []).filter(b => !drowned(b));
  const has2 = k => S.blds.some(b => b.k === k || b.k === 'home' && b.cells.some(q => FN[q.t] === k)), done = k => has2(k) || homes_().some(b => k === 'hut' ? b.cells.some(q => q.t === 'bed') : k === 'house' && b.cells.length > 1);
  const beds = b => b.cells.filter(q => q.t === 'bed').length * 2;

  // ---- 터 보기
  function cellWhy(b, q, skip) {
    if (q.f) return ''; const all = [...on(b, 0).filter(o => o !== q), q].flatMap(o => spots(b, o)), hs = spots(b, q); if (Math.min(...hs) < .35) return '마른 땅에만 지을 수 있습니다'; if (Math.max(...all) - Math.min(...all) > 1.6) return '땅이 가파릅니다'; const mid = toW(b, q.x * U, q.z * U); if (flowWhy(mid.x, mid.z, 1.5)) return flowWhy(mid.x, mid.z, 1.5);
    for (const o of S.blds) { if (o === b || o === skip || dist(o, mid) > 34) continue; if (o.k === 'levee') { for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const w = toW(b, (q.x + i * .5) * U, (q.z + j * .5) * U); if (Math.abs(Math.hypot(w.x - o.x, w.z - o.z) - BERM_R) < 1.5) return '둑에 걸립니다'; } continue; } if (o.k === 'home') { for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const w = toW(b, (q.x + i * .5) * U, (q.z + j * .5) * U); if (gap(o, w.x, w.z) < .5) return '다른 집과 겹칩니다'; } } else if (gapC(q, ...toL(b, o.x, o.z)) < roomOf(o) * .82 + .15) return `${jo(BUILDS[o.k].n, '과', '와')} 겹칩니다`; }
    if (nearNodes(mid.x, mid.z, 5).some(n => NODES[n.k].col && gapC(q, ...toL(b, n.x, n.z)) < NODES[n.k].col * n.sc * .8 + .1)) return '나무나 바위가 막고 있습니다'; return '';
  }
  const siteWhy = (x, z, ry, skip) => { const b = { ...sample('live'), x, z, ry }; return cellWhy(b, b.cells[0], skip); };
  function clearSite(b) { for (const q of on(b, 0)) { const w = toW(b, q.x * U, q.z * U); for (const n of nodes) if (Math.abs(n.x - w.x) < 3 && Math.abs(n.z - w.z) < 3 && gapC(q, ...toL(b, n.x, n.z)) < .3) { n.hp = 0; n.back = S.t + 1e9; S.nodes[n.id] = [0, n.back]; drawNode(n); } } }
  // 방 하나(계단이면 위층 자리까지)를 붙인 집. by와 문으로 잇는다
  const attach = (b, q, by) => {
    if (q.t === 'stair') q = { ...q, r: by.x === q.x ? 1 : 0 }; const f = F(q), h = { ...b, cells: [...b.cells, q, ...(q.t === 'stair' ? [{ ...q, f: 1 }] : [])], ed: { ...b.ed } }, is = e => has_(b, q.x + e.nx, q.z + e.nz, f) === by; let door = 0;
    for (const e of sides(q).sort((p, o) => is(o) - is(p))) { const o = has_(b, q.x + e.nx, q.z + e.nz, f); if (!o || shut_(q, e) || shut_(o, e)) delete h.ed[e.id]; else if (q.t !== 'porch' || o.t !== 'porch') { h.ed[e.id] = door && !(h.ed[e.id] === 'door' && q.t === 'porch') ? 'wall' : 'door'; door = 1; } } openUp(h); return h;
  };
  const scrap = o => { S.blds = S.blds.filter(q => q !== o); scene.remove(bMesh.get(o)); bMesh.delete(o); };
  const giveAll = n => { for (const k in n) give(k, n[k], 1); }, half = n => Object.fromEntries(Object.entries(n).map(([k, v]) => [k, Math.floor(v / 2)]).filter(([, v]) => v));
  const worth = q => q.t === 'stair' ? F(q) ? LIFT[F(q)] : {} : cost(q.t, F(q)), refund = b => plus(...b.cells.map(q => half(worth(q))));
  // 새 집의 첫 방. 옛 건물을 바꾸는 중이면 그 건물이 방이 된다
  function found(b, g) { b.cells = [{ x: 0, z: 0, t: g.t || 'live' }]; b.ed = { 'h0,1': 'door' }; b.roof = 'teal'; if (g.from) { giveAll(MERGE[g.from.k].back || {}); scrap(g.from); } }
  function renew(o) { const m = MERGE[o.k]; if (!can(m.need)) return pop('재료가 부족합니다', 1); startBuild('home', { from: o, t: m.t, need: m.need, x: o.x, z: o.z, ry: o.ry }); }
  const joinable = o => homes_().filter(b => landAt(b.x) === landAt(o.x) && rooms(b) < ALL && dist(b, o) < 60).sort((p, q) => dist(p, o) - dist(q, o))[0];

  // ---- 손보기: 방 붙이기, 벽 바꾸기, 지붕, 방 허물기
  let RM = null; const aid = new THREE.Group(); let aidKey = '';
  function open(b, from) { if (ghost) cancelBuild(); sheet(null); armsTray(false); if (sail || fish) return; if (ride) dismount(); pl.goal = pl.act = null; RM = { b, tab: 'add', t: from ? MERGE[from.k].t : 'bed', from, f: pl.room?.b === b ? pl.lv : 0 }; document.body.classList.add('building'); $('fix').hidden = $('floors').hidden = false; panel(); }
  function close() { if (!RM) return; RM = null; aidKey = ''; wipe(); scene.remove(aid); $('fix').hidden = $('floors').hidden = true; document.body.classList.remove('building'); dirty = true; save(); }
  const wipe = () => { for (const m of [...aid.children]) { aid.remove(m); if (m.own) m.geometry.dispose(); m.material.dispose(); } };
  // 위층은 아래층 방 위에만 얹는다. 마루 위에는 얹지 않는다
  const freeCells = (b, f = 0) => { const out = new Map(); for (const q of on(b, f)) for (const e of sides(q)) { const x = q.x + e.nx, z = q.z + e.nz; if (shut_(q, e) || has_(b, x, z, f)) continue; if (f) { const d = has_(b, x, z, f - 1); if (!d || d.t === 'porch') continue; } out.set(x + ',' + z, { x, z, ...(f ? { f } : {}), by: q }); } return [...out.values()]; }, isFull = (b, f, t) => t !== 'stair' && (rooms(b) >= ALL || rooms(b, f) >= MAX);
  const padGeo = new THREE.PlaneGeometry(U - .25, U - .25).rotateX(-Math.PI / 2), wallBox = new THREE.BoxGeometry(U + .1, 1.7, .45);
  // 붙일 자리, 고른 벽과 방을 표시한다
  function helpers() {
    const { b, f } = RM, y = Y(f), key = [f, RM.up, RM.tab, RM.t, RM.at && RM.at.x + ',' + RM.at.z, RM.edge, RM.room && b.cells.indexOf(RM.room), b.cells.length, JSON.stringify(b.ed)].join('|'); if (!aid.parent) scene.add(aid); aid.position.set(b.x, of(b).g.position.y, b.z); aid.rotation.y = b.ry; if (key === aidKey) return; aidKey = key; wipe();
    const add = (g, m, x, y, z, ry = 0, own) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.own = own; o.renderOrder = 4; aid.add(o); }, flat = (col, op) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthTest: false });
    if (RM.tab === 'add' && !RM.up && !isFull(b, f, RM.t)) for (const q of freeCells(b, f)) { if (RM.at && q.x === RM.at.x && q.z === RM.at.z) continue; const ok = !cellWhy(b, q, RM.from); add(padGeo, flat(ok ? 0xffffff : 0x4a1c14, ok ? .5 : .28), q.x * U, y + FY + .1, q.z * U); }
    if (RM.tab === 'add' && RM.at) { const q = { x: RM.at.x, z: RM.at.z, t: RM.t, ...(f ? { f } : {}) }, h = attach(b, q, RM.at.by), g = build(h, f, has_(h, q.x, q.z, f)); add(g, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .72, emissive: RM.why ? 0x991a10 : 0x0a4a3c }), 0, .02, 0, 0, 1); }
    if (RM.tab === 'wall' && RM.edge) { const e = edges(b, f).get(RM.edge); if (e) add(wallBox, flat(0xff5a2a, .72), e.cx, y + FY + .85, e.cz, e.k === 'h' ? 0 : Math.PI / 2); }
    if (RM.tab === 'del' && RM.room) add(padGeo, flat(0xff4a35, .55), RM.room.x * U, y + FY + .12, RM.room.z * U);
  }
  function panel(msg) {
    if (!RM) return; const { b, tab } = RM, btn = (a, t, on, off, go) => `<button data-h="${a}" ${go ? 'class="go"' : ''} ${on != null ? `aria-pressed="${!!on}"` : ''} ${off ? 'disabled' : ''}>${t}</button>`; let body = '', say = msg || '';
    $('floors').innerHTML = [3, 2, 1, 0].map(n => `<button data-h="f:${n}" aria-pressed="${RM.up ? RM.up === n : RM.f === n && tab !== 'roof'}" ${n > Math.max(1, topOf(b) + 1) || RM.from && n > topOf(b) ? 'disabled' : ''}>${n > topOf(b) ? '+ ' : ''}${n === TOP ? '4층' : FNAME[n]}</button>`).join('');
    if (tab === 'add' && RM.up) { const need = LIFT[RM.up]; body = `<p>${say || (RM.up === TOP ? '계단을 4층까지 올립니다. 지붕 속 다락방이 생깁니다.' : `계단을 ${FNAME[RM.up]}까지 올립니다. 그다음 방을 얹을 수 있습니다.`)}</p>${needs(need)}<div>${btn('close', '끝내기')}${btn('add', can(need) ? `${RM.up + 1}층 올리기` : '재료 부족', null, !can(need), 1)}</div>`; }
    else if (tab === 'add') { const need = needNow(), full = isFull(b, RM.f, RM.t), poor = !can(need); say = say || (full ? rooms(b) >= ALL ? `한 집에는 방을 ${ALL}개까지 짓습니다.` : `한 층에는 방을 ${MAX}개까지 붙입니다.` : RM.at ? RM.why || ROOMS[RM.t].d : RM.from ? `${jo(BUILDS[RM.from.k].n, '을', '를')} ${jo(ROOMS[RM.t].n, '으로', '로')} 옮길 자리를 누르세요.` : freeCells(b, RM.f).length ? '방을 고르고 밝은 자리를 누르세요.' : '이 층에는 더 얹을 자리가 없습니다. 아래층에 방을 먼저 붙이세요.'); body = (RM.from ? '' : `<div class="pickrow">${Object.keys(ROOMS).filter(t => t !== 'stair' || !RM.f && !stairOf(b)).map(t => btn('t:' + t, ROOMS[t].n, RM.t === t)).join('')}</div>`) + `<p>${say}</p>${Object.keys(need).length ? needs(need) : ''}<div>${btn('close', RM.from ? '취소' : '끝내기')}${btn('add', poor ? '재료 부족' : RM.from ? '허물고 합치기' : `${ROOMS[RM.t].n} 붙이기`, null, full || poor || !RM.at || RM.why, 1)}</div>`; }
    if (tab === 'wall') { const e = RM.edge && edges(b, RM.f).get(RM.edge); body = `<div class="pickrow">${KINDS.map(k => btn('k:' + k, WORD[k], e && e.kind === k, !e || (e.o ? k === 'window' : k === 'none' || k === 'door' && e.nodoor))).join('')}</div><p>${say || (e ? e.o ? '방 사이의 벽입니다. 트면 두 방이 하나로 이어집니다.' : e.nodoor ? '바깥벽입니다. 이 자리에는 문을 낼 수 없습니다.' : '바깥벽입니다.' : '바꿀 벽을 누르세요.')}</p><div>${btn('close', '끝내기')}</div>`; }
    if (tab === 'roof') body = `<div class="pickrow">${Object.keys(PAL).map(k => btn('r:' + k, PAL[k][0], b.roof === k)).join('')}</div><p>지붕은 방 모양에 맞춰 저절로 이어집니다.</p><div>${btn('close', '끝내기')}</div>`;
    if (tab === 'del') { const q = RM.room, gone = q && q.t === 'bed' ? Math.max(0, S.folk.length - (homes() - 2)) : 0; body = `<p>${say || (q ? `${jo(ROOMS[q.t].n, '을', '를')} 허물고 재료 절반을 돌려받습니다.${gone ? ` 살 곳이 줄어 주민 ${gone}명이 떠납니다.` : ''}` : '허물 방을 누르세요.')}</p><div>${btn('close', '끝내기')}${btn('del', RM.sure ? '한 번 더 누르면 허뭅니다' : b.cells.length > 1 ? '이 방 허물기' : '집 허물기', null, !q, 1)}</div>`; }
    $('fix').innerHTML = (RM.from ? '<b>방으로 합치기</b>' : `<div class="tabs" role="group" aria-label="집 손보기">${[['add', '방 붙이기'], ['wall', '벽 바꾸기'], ['roof', '지붕'], ['del', '허물기']].map(([k, t]) => btn('tab:' + k, t, tab === k)).join('')}</div>`) + body;
  }
  const needNow = () => { const { from, t, f, up } = RM; return up ? LIFT[up] : from ? plus(MERGE[from.k].need, EXTRA[f]) : cost(t, f); };
  function press(a, x) {
    const { b } = RM; let msg = ''; if (a === 'close') return close(); if (a !== 'del') RM.sure = 0;
    if (a === 'f') { x = +x; RM.at = RM.edge = RM.room = null; RM.up = 0; if (RM.tab === 'roof') RM.tab = 'add'; if (x <= topOf(b)) { RM.f = x; if (RM.t === 'stair') RM.t = 'bed'; } else { RM.tab = 'add'; if (!stairOf(b)) { RM.f = 0; RM.t = 'stair'; msg = '2층을 올리려면 1층에 계단을 붙이세요. 밝은 자리를 누르세요.'; } else { RM.f = topOf(b); RM.up = x; } } sfx('pick'); } else if (a === 'tab') { RM.tab = x; RM.up = 0; RM.at = RM.edge = RM.room = null; } else if (a === 't') RM.t = x; else if (a === 'r') { b.roof = x; remake(b); sfx('pick'); }
    else if (a === 'add') return addRoom();
    else if (a === 'k') { const was = b.ed[RM.edge]; b.ed[RM.edge] = x; if (reachable(b)) { remake(b); sfx('build'); } else { if (was) b.ed[RM.edge] = was; else delete b.ed[RM.edge]; msg = '드나들 문이 하나는 있어야 합니다.'; } }
    else if (a === 'del') { const q = RM.room; if (b.cells.length < 2) { if (!RM.sure) { RM.sure = 1; return panel(); } close(); demolish(b); return; }
      const r = removal(b, q); if (r.why) return panel(r.why); if (!RM.sure) { RM.sure = 1; return panel(); } const { h, gone } = r, keep = new Set([0, 1, 2, 3].flatMap(f => [...edges(h, f).keys()])); for (const id in h.ed) if (!keep.has(id)) delete h.ed[id]; openUp(h); b.cells = h.cells; b.ed = h.ed; giveAll(plus(...gone.map(o => half(worth(o))))); RM.room = null; RM.sure = 0; RM.f = Math.min(RM.f, topOf(b)); evict(); remake(b); sfx('chop'); }
    save(); panel(msg);
  }
  // 방을 허문 뒤의 집. 위에 얹힌 방이 있거나 집이 나뉘면 why에 까닭을 적는다
  function removal(b, q) {
    const f = F(q), top = topOf(b); let gone = [q];
    if (q.t === 'stair') { if (top > 1 && f < top) return { why: '맨 위층 계단부터 허물어 주세요.' }; if (rooms(b, top)) return { why: `${top + 1}층 방을 먼저 허물어 주세요.` }; if (top === 1) gone = [stairOf(b, 0), stairOf(b, 1)]; }
    else if (has_(b, q.x, q.z, f + 1)) return { why: '위에 얹힌 방을 먼저 허물어 주세요.' };
    const h = { ...b, cells: b.cells.filter(o => !gone.includes(o)), ed: { ...b.ed } }; if (!rooms(h, 0)) return { why: '1층에 방이 하나는 있어야 합니다. 계단을 먼저 허물어 주세요.' };
    for (let n = 0; n <= topOf(h); n++) { const all = new Set([n ? stairOf(h, n) : on(h, 0)[0]]); for (const o of all) for (const w of next(h, o)) all.add(w); if (all.size < on(h, n).length) return { why: '이 방을 허물면 집이 둘로 나뉩니다.' }; } return { h, gone };
  }
  const evict = () => { while (S.folk.length > homes()) S.folk.pop(); syncFolk(); };
  function addRoom() {
    const { b, at, from, t, f, up } = RM, need = needNow(); if (up) return lift(); if (!at || cellWhy(b, at, from) || !can(need) || isFull(b, f, t)) return; pay(need); const h = attach(b, { x: at.x, z: at.z, t, ...(f ? { f } : {}) }, at.by); if (from) { giveAll(MERGE[from.k].back || {}); scrap(from); } b.cells = h.cells; b.ed = h.ed; clearSite(b); remake(b); if (!f && gap(b, pl.x, pl.z) < .3 && !pl.room) { const f = front(b); pl.x = f.x; pl.z = f.z; } for (const f of folk) if (cellAt(b, f.x, f.z)) { const w = front(b); f.x = w.x; f.z = w.z; f.to = null; }
    xp('build', 8 + Object.values(need).reduce((p, n) => p + n, 0) * .7); quest('build', t, 1); sfx('build'); const w = toW(b, at.x * U, at.z * U); burst(w.x, homeY(b) + Y(f) + .8, w.z, 0xd9ab6b, 16); RM.at = null; RM.why = ''; toast(from ? `${jo(BUILDS[from.k].n, '을', '를')} ${jo(ROOMS[t].n, '으로', '로')} 합쳤습니다` : t === 'stair' ? '계단이 생겼습니다. 이제 2층에 방을 얹을 수 있습니다' : `${jo(ROOMS[t].n, '을', '를')} 붙였습니다`, 1); if (t === 'stair') { RM.t = 'bed'; RM.f = 1; } if (from) { RM.from = null; RM.t = 'bed'; } dirty = true; save(); panel();
  }
  function lift() { const { b, up } = RM, need = LIFT[up], q = stairOf(b, up - 1); if (!q || !can(need)) return; pay(need); b.cells = [...b.cells, { ...q, f: up }]; openUp(b); remake(b); xp('build', 20); sfx('build'); const w = toW(b, q.x * U, q.z * U); burst(w.x, homeY(b) + Y(up) + .8, w.z, 0xd9ab6b, 16); RM.up = 0; RM.f = up; toast(`${up + 1}층이 생겼습니다. 아래층 방 위에 방을 얹어 보세요`, 1); dirty = true; save(); panel(); }
  function tap(px, py) {
    const { b, tab, f } = RM; if (RM.up || tab === 'roof') return; const y = homeY(b) + Y(f) + FY + (tab === 'wall' ? .55 : 0); ray.setFromCamera({ x: px / innerWidth * 2 - 1, y: 1 - py / innerHeight * 2 }, cam); const o = ray.ray.origin, d = ray.ray.direction, t = (y - o.y) / d.y; if (!(t > 0)) return; const [lx, lz] = toL(b, o.x + d.x * t, o.z + d.z * t), x = Math.round(lx / U), z = Math.round(lz / U); RM.sure = 0;
    if (tab === 'add') { const q = freeCells(b, f).find(q => q.x === x && q.z === z); if (!q || isFull(b, f, RM.t)) return; const mid = on(b, f).filter(c => Math.abs(c.x - x) + Math.abs(c.z - z) === 1 && !shut_(c, { nx: x - c.x, nz: z - c.z })).sort((p, r) => Math.hypot(p.x * U - lx, p.z * U - lz) - Math.hypot(r.x * U - lx, r.z * U - lz))[0]; RM.at = { ...q, by: mid }; RM.why = cellWhy(b, q, RM.from); sfx('pick'); }
    if (tab === 'wall') { let bd = 1.1; RM.edge = null; for (const e of edges(b, f).values()) { if (e.fixed) continue; const q = e.k === 'h' ? Math.hypot(Math.max(0, Math.abs(lx - e.cx) - U / 2 + .3), lz - e.cz) : Math.hypot(Math.max(0, Math.abs(lz - e.cz) - U / 2 + .3), lx - e.cx); if (q < bd) { bd = q; RM.edge = e.id; } } if (RM.edge) sfx('pick'); }
    if (tab === 'del') { RM.room = has_(b, x, z, f) || null; if (RM.room) sfx('pick'); } panel();
  }
  const focus = () => { if (!RM) return null; const xs = RM.b.cells.map(q => q.x), zs = RM.b.cells.map(q => q.z), w = toW(RM.b, (Math.min(...xs) + Math.max(...xs)) / 2 * U, (Math.min(...zs) + Math.max(...zs)) / 2 * U); const y = RM.tab === 'roof' ? Y(topOf(RM.b)) / 2 : Y(RM.f); return innerHeight > 480 ? { x: w.x, z: w.z + 4, y } : { x: w.x - 5.5, z: w.z, y }; }; // 손보기 창에 가리지 않게 비켜 본다
  const nearHome = () => pl.room?.b || homes_().find(b => dist(b, pl) < 34 && gap(b, pl.x, pl.z) < 3);
  // 저장을 읽을 때 모양이 어긋난 집을 바로잡는다
  function tidy(o) {
    for (const b of o.blds) if (b.k === 'home') {
      const seen = new Set(), id = q => `${q.x},${q.z},${F(q)}`; b.cells = (Array.isArray(b.cells) ? b.cells : []).filter(q => q && Number.isInteger(q.x) && Number.isInteger(q.z) && Math.abs(q.x) < 12 && Math.abs(q.z) < 12 && ROOMS[q.t] && [0, 1, 2, 3].includes(F(q)) && !seen.has(id(q)) && seen.add(id(q))).map(q => ({ x: q.x, z: q.z, t: q.t, ...(q.f ? { f: q.f } : {}), ...(q.t === 'stair' ? { r: q.r ? 1 : 0 } : {}) }));
      // 계단이 이어진 층까지만, 받쳐 주는 방이 있는 방만 남긴다
      const s = b.cells.find(q => q.t === 'stair' && !q.f); let top = 0; if (s) while (top < TOP && b.cells.some(q => q.t === 'stair' && F(q) === top + 1 && q.x === s.x && q.z === s.z)) top++; b.cells = b.cells.filter(q => q.t === 'stair' ? s && top && q.x === s.x && q.z === s.z && F(q) <= top && ((q.r = s.r), true) : F(q) <= top); for (let f = 1; f <= top; f++) b.cells = b.cells.filter(q => { if (F(q) !== f || q.t === 'stair') return true; const d = has_(b, q.x, q.z, f - 1); return d && d.t !== 'porch'; });
      if (!on(b, 0).some(q => q.t !== 'stair')) b.cells = [{ x: 0, z: 0, t: 'live' }]; const ed = {}; for (const k in b.ed || {}) if (KINDS.includes(b.ed[k])) ed[k] = b.ed[k]; b.ed = ed; if (!PAL[b.roof]) b.roof = 'teal'; if (!isFinite(b.ry)) b.ry = 0; openUp(b); } return o;
  }
  function init() { for (const k of ['fix', 'floors']) $(k).addEventListener('click', e => { const t = e.target.closest('[data-h]'); if (t && !t.disabled && RM) press(...t.dataset.h.split(':')); }); $('homeb').onclick = () => { const b = nearHome(); if (b && playing && !paused) open(b); }; }
  return { yOf, climb, climbStep, topOf, at: (x, z) => pl.room && cellAt(pl.room.b, x, z, pl.lv) ? { lv: pl.lv, b: pl.room.b } : { lv: 0 }, removal, sampleGeo, sample, build, stand, draw, floorY, push, steer, near, label, reach, inside, use, tapped, step, warm, places, has: has2, done, beds, siteWhy, clearSite, gap, front, ents, found, renew, joinable, open, close, tap, focus, nearHome, refund, giveAll, tidy, init, mow, reachable, edges, toW, addRoom, press, get fixing() { return RM; } };
})();
BUILDS.home = { n: '이음집', r: 2.1, need: { plank: 6, wood: 3, stone: 6 }, sleep: 1, light: 1, lv: ['build', 2], d: '거실 한 칸으로 시작해 방을 붙이고 4층까지 올리는 집입니다. 안으로 들어갈 수 있습니다.', m: [{ k: 'g', g: HOME.sampleGeo() }] };
