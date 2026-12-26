// 사람 모델(주인공, 주민). 도형을 붙이지 않고, 몸 전체를 하나의 부피로 정의한 뒤 그 겉면을 이어진 그물로 뽑아 뼈대로 움직인다.
// 그래서 어깨나 무릎을 굽혀도 틈이 생기지 않는다. 앞은 +z, 발바닥은 y=0
const HB = { hip: [.1, .82], arm: [.2, 1.365], up: .28, knee: .44, tilt: .62 }; // 관절 자리, 위팔 길이, 무릎까지 길이, 본뜰 때 팔을 벌린 각도
const BONE_AT = Object.fromEntries(['body', 'chest', 'head', 'eyes', 'tail', 'armL', 'armR', 'armHL', 'armHR', 'foreL', 'foreR', 'foreHL', 'foreHR', 'legL', 'legR', 'legHL', 'legHR', 'shinL', 'shinR', 'shinHL', 'shinHR', 'footL', 'footR'].map((k, i) => [k, i])); // H가 붙은 것은 관절 각도의 절반만 도는 도우미 뼈: 크게 굽혀도 살이 꺼지지 않는다

// ---- 부피의 재료: 점에서 겉면까지의 거리(안쪽은 음수)
const HU = (() => {
  const sm = (a, b, k) => { const h = k - Math.abs(a - b); return Math.min(a, b) - (h > 0 ? h * h / (4 * k) : 0); }, sx = (a, b, k) => -sm(-a, -b, k); // 부드럽게 합치기, 부드럽게 깎기
  const cone = (a, b, r0, r1, sz = 1) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = dx * dx + dy * dy + dz * dz; return (x, y, z) => { const u = x - a[0], v = y - a[1], w = z - a[2], t = clamp((u * dx + v * dy + w * dz) / l, 0, 1); return Math.hypot(u - dx * t, v - dy * t, (w - dz * t) / sz) - r0 - (r1 - r0) * t; }; };
  const ball = (c, r) => { const m = Math.min(...r); return (x, y, z) => { const u = (x - c[0]) / r[0], v = (y - c[1]) / r[1], w = (z - c[2]) / r[2], l = Math.hypot(u, v, w); return l < .01 ? -m : l * (l - 1) / Math.hypot(u / r[0], v / r[1], w / r[2]); }; };
  // 높이마다 굵기를 정한 통: [y, 폭, 두께, 앞뒤 치우침]
  const tube = P => (x, y, z) => { let i = 0; const n = P.length - 1; while (i < n - 1 && y > P[i + 1][0]) i++; const a = P[i], b = P[i + 1], t = smooth(a[0], b[0], y), rx = lerp(a[1], b[1], t), rz = lerp(a[2], b[2], t), c = lerp(a[3] || 0, b[3] || 0, t), u = x / rx, w = (z - c) / rz, l = Math.hypot(u, w), d = l < .01 ? -Math.min(rx, rz) : l * (l - 1) / Math.hypot(u / rx, w / rz); return sx(d, Math.max(y - P[n][0], P[0][0] - y), .02); };
  const box = (c, h, r, a = 0) => { const s = Math.sin(a), o = Math.cos(a); return (x, y, z) => { const u = x - c[0], w = z - c[2], p = Math.abs(u * o - w * s) - h[0] + r, q = Math.abs(y - c[1]) - h[1] + r, v = Math.abs(u * s + w * o) - h[2] + r; return Math.hypot(Math.max(p, 0), Math.max(q, 0), Math.max(v, 0)) + Math.min(0, Math.max(p, q, v)) - r; }; };
  const join = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = sm(d, f[i](x, y, z), k); return d; };
  const both = f => (x, y, z) => f(Math.abs(x), y, z); // 좌우 대칭
  return { sm, sx, cone, ball, tube, box, join, both };
})();

// 겉면 뽑기(surface nets): 부피의 경계가 지나는 칸마다 점 하나를 두고 이웃한 점을 잇는다. 먼 덩어리는 통째로 건너뛴다
function skinOf(f, lo, hi, h) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / h / 4) * 4), [nx, ny, nz] = n, sy = nx + 1, sz = sy * (ny + 1), V = new Float32Array(sz * (nz + 1)).fill(9), id = new Int32Array(V.length).fill(-1), P = [], I = [], blocks = [];
  for (let k = 0; k < nz; k += 4) for (let j = 0; j < ny; j += 4) for (let i = 0; i < nx; i += 4) { const d = f(lo[0] + (i + 2) * h, lo[1] + (j + 2) * h, lo[2] + (k + 2) * h); if (Math.abs(d) < h * 5.5) { blocks.push(i, j, k); for (let c = k; c <= k + 4; c++) for (let b = j; b <= j + 4; b++) for (let a = i; a <= i + 4; a++) { const q = a + b * sy + c * sz; if (V[q] === 9) V[q] = f(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h); } } }
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], O = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1];
  for (let m = 0; m < blocks.length; m += 3) for (let c = 0; c < 4; c++) for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) {
    const i = blocks[m] + a, j = blocks[m + 1] + b, k = blocks[m + 2] + c, q = i + j * sy + k * sz; let x = 0, y = 0, z = 0, w = 0;
    for (const [s, e] of E) { const u = V[q + O[s]], v = V[q + O[e]]; if (u < 0 === v < 0) continue; const t = u / (u - v); x += lerp(s & 1, e & 1, t); y += lerp(s >> 1 & 1, e >> 1 & 1, t); z += lerp(s >> 2, e >> 2, t); w++; }
    if (w) { id[q] = P.length / 3; P.push(lo[0] + (i + x / w) * h, lo[1] + (j + y / w) * h, lo[2] + (k + z / w) * h); }
  }
  const face = (q, e, s, t) => { const v = V[q] < 0; if (v === V[q + e] < 0) return; const a = id[q], b = id[q - s], c = id[q - s - t], d = id[q - t]; if (a < 0 || b < 0 || c < 0 || d < 0) return; v ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let q = sz; q < id.length; q++) if (id[q] >= 0) { face(q, 1, sy, sz); face(q, sy, sz, 1); face(q, sz, 1, sy); }
  return { P, I };
}

// ---- 몸의 생김새. 겹겹이(살, 옷, 가죽, 머리카락) 따로 뽑아 색의 경계가 또렷하다
const HUMAN_C = { skin: 0xe8b08a, dk: 0x54382a, dk2: 0x35241b, sole: 0x2a1d17, brass: 0xe2b553, band: 0xd8c39a, scarf: 0xf0603f, scarf2: 0xc9452c };
const humanGeo = {};
function humanShape(hero, style, fine) {
  const key = hero + ',' + style + ',' + fine; if (humanGeo[key]) return humanGeo[key];
  const { sm, sx, cone, ball, tube, box, join, both } = HU, sA = Math.sin(HB.tilt), cA = Math.cos(HB.tilt), at = (t, u = 0, z = 0) => [HB.arm[0] + sA * t + cA * u, HB.arm[1] - cA * t + sA * u, z]; // 팔을 따라 t만큼, 바깥쪽으로 u만큼
  const along = (x, y) => (Math.abs(x) - HB.arm[0]) * sA - (y - HB.arm[1]) * cA;
  const trunk = tube([[.6, .228, .198], [.7, .214, .182], [.84, .19, .155], [.95, .16, .126], [1.07, .17, .13, .004], [1.21, .188, .136, .006], [1.32, .172, .118, -.004], [1.41, .115, .092, -.012], [1.47, .07, .07, -.01]]);
  const fold = (x, y, z) => Math.sin(y * 52 + Math.abs(x) * 26 + z * 9) * .0032 * smooth(.16, .02, Math.abs(y - 1.03)) + Math.sin(Math.atan2(z, x) * 9 + y * 5) * .007 * smooth(.86, .62, y); // 허리 주름, 옷자락 주름
  const sleeve = both(join(.05, cone([.08, 1.37, -.01], at(0), .075, .076), cone(at(0), at(.2), .076, .07)));
  const top0 = (x, y, z) => sm(trunk(x, y, z), sx(sleeve(x, y, z), along(x, y) - .185, .012), .055), vee = ball([0, 1.49, .1], [.062, .13, .09]);
  const top = (x, y, z) => { const t = along(x, y), d = top0(x, y, z) + (y < 1.12 || t < 0 ? fold(x, y, z) : Math.sin(t * 75 + z * 14) * .0028 * smooth(0, .06, t)); return sx(d, -vee(x, y, z), .015); };
  const cuffs = both((x, y, z) => { const t = along(x, y); return sx(sleeve(x, y, z) - .007, Math.abs(t - .176) - .017, .012); }), hem = (x, y, z) => sx(trunk(x, y, z) + fold(x, y, z) - .008, Math.abs(y - .615) - .02, .012); // 소맷단, 옷단
  const pants = both((x, y, z) => { const d = join(.05, cone([.072, .84, -.012], [.096, .72, -.004], .088, .087), cone([.096, .72, -.004], [.106, .42, .006], .086, .074), cone([.106, .42, .006], [.107, .28, -.006], .076, .07))(x, y, z); return d + Math.sin(y * 70 + z * 20 + x * 12) * .0036 * smooth(.62, .4, y); });
  const foot = both(join(.045, cone([.107, .34, -.008], [.108, .12, -.012], .074, .056), cone([.108, .075, -.03], [.112, .062, .13], .062, .058, 1.1), ball([.112, .055, .13], [.064, .06, .085])));
  const boots = (x, y, z) => { const cuff = Math.max(both(cone([.107, .42, -.004], [.107, .3, -.008], .09, .081))(x, y, z), Math.abs(y - .345) - .038); return sx(sm(sx(foot(x, y, z), y - .37, .01), cuff, .012), .012 - y, .012); };
  const sole = (x, y, z) => sx(foot(x, y, z) - .011, Math.abs(y - .02) - .017, .012);
  const armS = both(join(.03, cone(at(.08), at(.27), .056, .047), cone(at(.25), at(.33), .046, .047), cone(at(.33), at(.52), .047, .031))), neck = join(.06, cone([0, 1.36, -.015], [0, 1.6, .005], .07, .062), ball([0, 1.37, .0], [.13, .06, .085]));
  const skin = (x, y, z) => Math.min(armS(x, y, z), neck(x, y, z));
  // 손: 자루를 쥔 주먹. 손가락 네 개가 안쪽으로 말리고 엄지가 덮는다
  const fing = [-.034, -.0115, .0115, .034].map((z, i) => { const r = i === 0 ? .0105 : .0125, k = i === 0 ? .92 : 1; return join(.006, cone(at(.575 * 1, .024, z), at(.575 + .034 * k, .008, z), r + .001, r), cone(at(.575 + .034 * k, .008, z), at(.575 + .028 * k, -.026, z), r, r), cone(at(.575 + .028 * k, -.026, z), at(.578, -.032, z), r, r * .92)); });
  const hand = both(join(.012, join(.022, cone(at(.5), at(.545), .032, .034), (x, y, z) => ball(at(.56, .006), [.036, .042, .046])(x, y, z)), join(.004, ...fing), join(.01, cone(at(.535, -.012, .034), at(.568, -.03, .046), .0165, .014), cone(at(.568, -.03, .046), at(.592, -.034, .02), .014, .0115))));
  const wrap = both((x, y, z) => { const t = along(x, y); return sx(armS(x, y, z) - .0085 - Math.abs(Math.sin(t * 88 + z * 9)) * .0035, Math.abs(t - .425) - .052, .008); });
  const belt = (x, y, z) => sx(trunk(x, y, z) - .014, Math.abs(y - .925 - z * .06) - .026, .012), pouch = join(.01, box([.155, .87, .075], [.045, .05, .032], .018, -.95), box([.158, .9, .08], [.05, .022, .036], .014, -.95)), pouch2 = box([-.15, .875, -.085], [.06, .045, .034], .018, -2.1);
  const strap = (x, y, z) => { const s = ((x - .035) * .857 + (y - 1.18) * .515); return sx(sx(top0(x, y, z) - .012, Math.abs(s) - .021, .01), Math.max(.93 - y, Math.abs(x) - .2), .01); };
  const buckle = box([0, .927, .15], [.03, .024, .013], .008), metal = hero ? join(.004, buckle, box([.077, 1.11, .148], [.016, .016, .01], .006)) : buckle;
  // 얼굴: 이마, 볼, 턱, 코, 귀가 이어진 한 면
  const socket = both(ball([.07, 1.724, .212], [.05, .038, .042]));
  const face0 = join(.045, ball([0, 1.768, -.01], [.172, .176, .184]), ball([0, 1.665, .045], [.128, .108, .122]), both(ball([.066, 1.662, .1], [.058, .05, .056])), ball([0, 1.592, .098], [.05, .038, .042]));
  const face = (x, y, z) => { let d = sx(face0(x, y, z), -socket(x, y, z), .035); d = sm(d, cone([0, 1.728, .168], [0, 1.681, .196], .011, .0165)(x, y, z), .02); d = sm(d, both(ball([.176, 1.71, -.008], [.018, .042, .028]))(x, y, z), .015); return sm(d, neck(x, y, z), .03); };
  const cap = ball([0, 1.782, -.022], [.19, .19, .2]), brow = ball([0, 1.665, .175], [.163, .148, .14]), hair = [], lock = (a, b, c, r) => { const [p, q, s] = [a, b, c]; hair.push(cone(p, q, r, r * .8), cone(q, s, r * .8, .006)); };
  // 앞머리, 옆머리, 정수리, 뒷머리 가닥
  for (const [x, x2, y, r] of [[-.12, -.158, 1.765, .036], [-.07, -.112, 1.752, .038], [-.015, -.052, 1.772, .036], [.035, .02, 1.79, .032], [.075, .1, 1.768, .036], [.12, .156, 1.758, .036]]) lock([x * .6 + .02, 1.94, .06], [x, 1.88, .15], [x2, y, .19 - Math.abs(x2) * .42], r);
  for (const q of [-1, 1]) { lock([q * .16, 1.85, .03], [q * .186, 1.77, .055], [q * .176, 1.66, .07], .032); lock([q * .16, 1.84, -.05], [q * .195, 1.75, -.05], [q * .19, 1.62, -.03], .04); }
  if (style === 0) { for (const [x, y, z, a, b, c, r] of [[.02, 1.93, -.06, .04, 1.93, -.235, .04], [-.06, 1.91, -.06, -.12, 1.885, -.205, .042]]) lock([x, y, z], [lerp(x, a, .55), y + .012, lerp(z, c, .55)], [a, b, c], r); for (let i = 0; i < 7; i++) { const a = (i - 3) * .42, s = Math.sin(a), c = Math.cos(a); lock([s * .13, 1.8, -.03 - c * .14], [s * .175, 1.68, -.03 - c * .175], [s * .185, 1.565 + i % 2 * .025, -.045 - c * .2], .046); } }
  if (style === 1) { for (let i = 0; i < 7; i++) { const a = (i - 3) * .42, s = Math.sin(a), c = Math.cos(a); lock([s * .14, 1.8, -.03 - c * .15], [s * .175, 1.62, -.03 - c * .16], [s * .15, 1.42 + i % 2 * .03, -.05 - c * .15], .05); } }
  if (style === 2) { for (const s of [-.1, 0, .1]) lock([s, 1.8, -.16], [s * .8, 1.72, -.2], [s * .3, 1.7, -.235], .05); lock([0, 1.86, -.2], [.01, 1.74, -.31], [.02, 1.45, -.27], .058); hair.push(ball([0, 1.84, -.235], [.045, .045, .045])); }
  const mane = join(.016, ...hair), locks = (x, y, z) => sm(sx(cap(x, y, z), -brow(x, y, z), .03), mane(x, y, z), .022);
  // 목도리: 두 겹으로 감고 한쪽 끝을 등으로 늘어뜨린다
  const ring = (cy, R, r, tilt) => (x, y, z) => { const d = Math.hypot(x, (z + .008) * 1.08) - R; return Math.hypot(d, (y - cy - z * tilt) * .82) - r - Math.sin(Math.atan2(z, x) * 5 + y * 30) * .004; };
  const wrapS = join(.014, ring(1.435, .118, .044, -.22), ring(1.49, .098, .038, -.1), ball([.075, 1.44, -.12], [.05, .045, .04])), tail = join(.02, cone([.08, 1.44, -.14], [.1, 1.24, -.215], .036, .05, .5), cone([.1, 1.24, -.215], [.11, 1.0, -.25], .05, .06, .36));
  const tailE = (x, y, z) => sx(tail(x, y, z) + Math.sin(x * 90) * .003, .985 - y, .01);
  const lod = fine === 2 ? .0215 : fine ? .025 : touch ? .035 : .031, h = lod, h2 = lod * .74, h3 = Math.min(.016, lod * .52), L = [];
  // [부피, 상자 아래, 상자 위, 칸 크기, 색 고르기, 움직임]
  L.push([top, [-.4, .56, -.24], [.4, 1.5, .24], h, (x, y, z) => y < .92 ? 'shirt2' : 'shirt', 'top'], [cuffs, [-.42, 1.1, -.12], [.42, 1.36, .12], h * .8, () => 'trim', 'arm'], [hem, [-.26, .57, -.22], [.26, .67, .22], h * .8, () => 'trim', 'top']);
  L.push([pants, [-.24, .24, -.15], [.24, .93, .15], h, () => 'pants', 'leg'], [boots, [-.24, 0, -.13], [.24, .4, .25], h * .86, (x, y) => y > .3 ? 'dk' : 'boot', 'leg'], [sole, [-.24, -.02, -.13], [.24, .06, .26], h * .7, () => 'sole', 'leg']);
  L.push([armS, [-.56, .88, -.09], [.56, 1.4, .09], h * .8, () => 'skin', 'arm'], [hand, [-.6, .8, -.08], [.6, 1.0, .08], h3, () => 'skin', 'arm'], [wrap, [-.56, .92, -.09], [.56, 1.14, .09], h * .7, () => 'band', 'arm']);
  L.push([face, [-.24, 1.38, -.24], [.24, 2, .26], h2, (x, y, z) => Math.hypot(Math.abs(x) - .088, (y - 1.663) * 1.3) < .036 && z > .08 ? 'blush' : 'skin', 'head'], [locks, [-.3, 1.36, -.42], [.3, 2.05, .26], h2 * 1.05, (x, y, z) => style === 2 && Math.hypot(x, y - 1.84, z + .235) < .05 ? 'trim' : 'hair', 'hair']);
  L.push([belt, [-.24, .85, -.2], [.24, 1, .2], h * .72, () => 'dk', 'top'], [metal, [-.05, .88, .1], [.1, 1.14, .18], h3, () => 'brass', 'top'], [pouch, [.06, .78, 0], [.26, .96, .16], h * .72, (x, y) => y > .885 ? 'dk' : 'bag', 'top']);
  if (hero) L.push([strap, [-.36, .9, -.2], [.36, 1.48, .2], h * .72, () => 'dk', 'top'], [pouch2, [-.26, .8, -.2], [-.04, .95, 0], h * .72, () => 'bag', 'top'], [wrapS, [-.2, 1.36, -.21], [.2, 1.56, .19], h * .8, (x, y) => 'scarf', 'neck'], [tailE, [0, .95, -.3], [.22, 1.5, -.08], h * .8, (x, y) => y < 1.02 ? 'trim' : y < 1.045 ? 'scarf2' : 'scarf', 'tail']);
  const pos = [], nor = [], idx = [], reg = [], si = [], sw = [], shade = [];
  // 뼈 무게: 관절마다 [몸쪽, 절반 뼈, 끝쪽]으로 매끄럽게 나눈다
  const chain = (w, u, a, m, b, v) => { w[a] = (w[a] || 0) + v * Math.max(0, 1 - 2 * u); w[m] = (w[m] || 0) + v * (1 - Math.abs(2 * u - 1)); w[b] = (w[b] || 0) + v * Math.max(0, 2 * u - 1); };
  const weigh = (x, y, z, kind) => {
    const w = {}, q = x < 0 ? 'L' : 'R', add = (k, v) => { if (v > .001) w[BONE_AT[k]] = (w[BONE_AT[k]] || 0) + v; };
    if (kind === 'eyes') add('eyes', 1); else if (kind === 'hair') { const u = style === 1 ? smooth(1.62, 1.45, y) * .6 : 0; add('chest', u); add('head', 1 - u); } else if (kind === 'head') { const u = smooth(1.46, 1.58, y); add('chest', 1 - u); add('head', u); } else if (kind === 'neck') { const u = smooth(1.42, 1.56, y) * .45; add('chest', 1 - u); add('head', u); } else if (kind === 'tail') { const u = smooth(1.4, 1.2, y); add('chest', 1 - u); add('tail', u); }
    else if (kind === 'leg') { const f = smooth(.15, .07, y), k = smooth(.47, .29, y), u = smooth(.88, .7, y); if (f + k < .001) chain(w, u, BONE_AT.body, BONE_AT['legH' + q], BONE_AT['leg' + q], 1); else { chain(w, k, BONE_AT['leg' + q], BONE_AT['shinH' + q], BONE_AT['shin' + q], 1 - f); add('foot' + q, f); } }
    else {
      const t = along(x, y); let a = kind === 'arm' ? 1 : y > 1.1 ? smooth(-.004, .085, trunk(x, y, z)) * smooth(.09, .17, Math.abs(x)) : 0; const c = smooth(.9, 1.12, y);
      if (kind === 'arm') { const e = smooth(HB.up - .055, HB.up + .055, t), s = smooth(-.09, .09, t); if (e > 0) chain(w, e, BONE_AT['arm' + q], BONE_AT['foreH' + q], BONE_AT['fore' + q], 1); else chain(w, .5 + .5 * s, BONE_AT.chest, BONE_AT['armH' + q], BONE_AT['arm' + q], 1); }
      else if (a > 0) chain(w, a, BONE_AT.chest, BONE_AT['armH' + q], BONE_AT['arm' + q], 1); else { const g = smooth(.86, .66, y) * .86, s = smooth(-.07, .07, x); add('chest', c); add('body', (1 - c) * (1 - g)); add('legR', (1 - c) * g * s); add('legL', (1 - c) * g * (1 - s)); }
    }
    const o = Object.entries(w).filter(e => e[1] > .001).sort((a, b) => b[1] - a[1]).slice(0, 4), n = o.reduce((s, e) => s + e[1], 0); for (let i = 0; i < 4; i++) { si.push(o[i] ? +o[i][0] : 0); sw.push(o[i] ? o[i][1] / n : 0); }
  };
  L.forEach(([f, lo, hi, cell, paint, kind], me) => {
    const { P, I } = skinOf(f, lo, hi, cell), base = pos.length / 3, kin = L.filter((l, i) => i !== me && !(kind === 'arm' && i > 10) && [0, 1, 2].every(k => l[1][k] < hi[k] + .08 && l[2][k] > lo[k] - .08)); const deep = [], near = [];
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2], e = cell * .4; let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(a, b, c) || 1; near.length = 0; for (const [g, u, v] of kin) if (x > u[0] - .08 && x < v[0] + .08 && y > u[1] - .08 && y < v[1] + .08 && z > u[2] - .08 && z < v[2] + .08) near.push(g); a /= l; b /= l; c /= l;
      // 다른 겹이 가까이 있으면 그늘을 넣는다(턱 밑, 겨드랑이, 옷자락 밑)
      let ao = 1; for (const s of [.03, .075]) { let d = f(x + a * s, y + b * s, z + c * s); for (const g of near) d = Math.min(d, g(x + a * s, y + b * s, z + c * s)); ao -= clamp((s - d) / s, 0, 1) * .27; }
      pos.push(x, y, z); nor.push(a, b, c); shade.push(ao * (.9 + .1 * smooth(-.6, .5, b))); reg.push(paint(x, y, z)); weigh(x, y, z, kind); let d = 9; for (const g of near) d = Math.min(d, g(x, y, z)); deep.push(d < -.016);
    }
    for (let i = 0; i < I.length; i += 3) if (!(deep[I[i]] && deep[I[i + 1]] && deep[I[i + 2]])) idx.push(I[i] + base, I[i + 1] + base, I[i + 2] + base); // 다른 겹 속에 묻힌 면은 버린다
  });
  // 눈, 눈썹, 입: 얼굴 면 위에 얹는 작은 조각
  const put = (g, col, kind, m) => { if (m) g.applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal, base = pos.length / 3; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)]; pos.push(...v); nor.push(n.getX(i), n.getY(i), n.getZ(i)); shade.push(1); reg.push(typeof col === 'string' ? col : col(...v)); weigh(...v, kind); } for (const i of g.index.array) idx.push(i + base); };
  const front = (x, y, z0 = .3) => { let z = z0; for (let i = 0; i < 40; i++) { const d = face(x, y, z); if (d < .0004) break; z -= d * .8; } return z; }, arc = (pts, r, col, kind, out = 0) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, front(x, y) + out))), 10, r, 5), col, kind);
  for (const q of [-1, 1]) {
    const ex = q * .07, ey = 1.716, ez = front(ex, ey), eg = (rx, ry, rz, dx, dy, dz, col) => { const g = new THREE.SphereGeometry(1, fine ? 18 : 10, fine ? 12 : 7); put(g, col, 'eyes', new THREE.Matrix4().compose(new THREE.Vector3(ex + dx, ey + dy, ez + dz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, q * .3, 0)), new THREE.Vector3(rx, ry, rz))); };
    eg(.034, .034, .012, 0, 0, -.002, 'white'); eg(.0215, .0275, .0075, -q * .003, -.001, .0065, 'iris'); eg(.0115, .0155, .005, -q * .003, -.001, .0105, 'pupil'); eg(.0062, .0072, .003, .008, .011, .0145, 'glint');
    arc([[q * .035, 1.735], [q * .05, 1.75], [q * .073, 1.755], [q * .094, 1.746], [q * .108, 1.729]], .0052, 'lash', 'eyes', .006);
    arc([[q * .034, 1.785], [q * .066, 1.797], [q * .102, 1.786]], .0068, 'brow', 'head', .002);
  }
  arc([[-.03, 1.625], [-.012, 1.618], [.012, 1.618], [.031, 1.627]], .0038, 'mouth', 'head', .0005);
  return humanGeo[key] = { pos: new THREE.Float32BufferAttribute(pos, 3), nor: new THREE.Float32BufferAttribute(nor, 3), idx, reg, shade, si: new THREE.Uint16BufferAttribute(si, 4), sw: new THREE.Float32BufferAttribute(sw, 4) };
}
const HUMAN_M = patch(phong({ skinning: true, shininess: 10, specular: 0x060807 }), { bend: 1 });
// 두 팔: 어깨 각도와 팔꿈치 각도
const bendArm = (g, i, a, e) => { g.arms[i].rotation.x = a; g.fore[i].rotation.x = e; };
const dimHex = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
function makeHuman(shirt, hair, pants = 0x3d4f5c, trim = 0xf0e2c4, { hero = 0, style = 0, fine = 0, skin = HUMAN_C.skin } = {}) {
  const s = humanShape(hero, style, fine), geo = new THREE.BufferGeometry(), C = HUMAN_C, pal = { skin, blush: new THREE.Color(skin).lerp(new THREE.Color(0xe0705a), .28).getHex(), shirt, shirt2: dimHex(shirt, .86), trim, pants, dk: C.dk, boot: 0x6b4632, bag: 0x8a5c3a, sole: C.sole, band: C.band, brass: C.brass, hair, brow: dimHex(hair, .8), lash: 0x2a1a18, white: 0xf7f3ec, iris: 0x5a3a22, pupil: 0x140d0c, glint: 0xffffff, mouth: 0x9c4a3e, scarf: C.scarf, scarf2: C.scarf2 };
  for (const k in pal) pal[k] = lin(pal[k]); const col = new Float32Array(s.reg.length * 3); s.reg.forEach((r, i) => { for (let k = 0; k < 3; k++) col[i * 3 + k] = pal[r][k] * s.shade[i]; });
  geo.setAttribute('position', s.pos); geo.setAttribute('normal', s.nor); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('skinIndex', s.si); geo.setAttribute('skinWeight', s.sw); geo.setIndex(s.idx);
  const g = new THREE.Group(), B = [], bone = (k, up, x, y, z = 0) => { const o = B[BONE_AT[k]] = new THREE.Bone(); o.position.set(x, y, z); up.add(o); return o; };
  g.body = bone('body', g, 0, .8); g.chest = bone('chest', g.body, 0, .2); g.head = bone('head', g.chest, 0, .5); g.eyes = bone('eyes', g.head, 0, .216, .19); g.tail = undefined; g.scarf = bone('tail', g.chest, .08, .42, -.14);
  g.arms = []; g.fore = []; g.legs = []; g.shin = []; g.foot = []; const half = [];
  ['L', 'R'].forEach((n, i) => {
    const q = i ? 1 : -1, pair = (k, up, x, y) => { const a = bone(k + n, up, x, y); half.push([a, bone(k + 'H' + n, up, x, y)]); return a; };
    g.arms[i] = pair('arm', g.chest, q * HB.arm[0], HB.arm[1] - 1); g.fore[i] = pair('fore', g.arms[i], 0, -HB.up);
    g.legs[i] = pair('leg', g, q * HB.hip[0], HB.hip[1]); g.shin[i] = pair('shin', g.legs[i], 0, -HB.knee); g.foot[i] = bone('foot' + n, g.shin[i], 0, -.29);
  });
  // 팔을 벌린 자세로 본떴으므로 그 자세에서 뼈와 살을 묶는다
  g.sync = () => { for (const [a, h] of half) { h.position.copy(a.position); h.quaternion.set(0, 0, 0, 1).slerp(a.quaternion, .5); } };
  g.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * HB.tilt; }); g.updateMatrixWorld(true); for (const [a, h] of half) { h.position.copy(a.position); h.quaternion.copy(a.quaternion); } g.updateMatrixWorld(true);
  const m = g.skin = new THREE.SkinnedMesh(geo, HUMAN_M); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); m.bind(new THREE.Skeleton(B), new THREE.Matrix4());
  g.hand = new THREE.Group(); g.hand.position.set(0, -.3, .0); g.hand.rotation.x = 1.35; g.fore[1].add(g.hand); // 오른손에 쥔 것
  g.updateMatrixWorld = function (f) { this.sync(); THREE.Group.prototype.updateMatrixWorld.call(this, f); }; poseHuman(g, 0, 0); return g;
}
// 웅크려 앉아 손질하는 자세
function kneel(g) { g.body.position.y -= .27; g.body.rotation.x = .38; [0, 1].forEach(i => { g.legs[i].position.y -= .27; g.legs[i].rotation.x = i ? -.5 : -1.3; g.shin[i].rotation.x = i ? 1.95 : 1.4; g.foot[i].rotation.x = i ? .1 : -.1; bendArm(g, i, -.75 + Math.sin(clock * 9 + i * 2) * .1, -.45); }); }
// 걷기·달리기·숨쉬기. 뒤에 오는 코드가 필요한 관절만 덮어쓴다
function poseHuman(g, t, move) {
  const p = t * 9, s = Math.sin(p), up = Math.abs(Math.cos(p)) * .05 * move - .02 * move, br = Math.sin(t * 2);
  g.body.position.y = .8 + up; g.body.rotation.y = s * .13 * move; g.body.rotation.z = 0; g.chest.rotation.set(.1 * move + br * .008, -s * .26 * move, 0); g.head.rotation.y = s * .13 * move + Math.sin(t * .43) * .12 * (1 - move); g.head.rotation.z = Math.sin(t * .31) * .03;
  [0, 1].forEach(i => {
    const a = p + i * Math.PI, c = Math.cos(a), sn = Math.sin(a), q = i ? 1 : -1, sw = Math.max(0, -c); // sw: 발이 떠서 앞으로 나가는 동안
    g.legs[i].position.y = HB.hip[1] + up; g.legs[i].rotation.set((sn * .68 - .16 - sw * .22) * move, 0, 0); g.shin[i].rotation.x = (.2 + sw * 1.15) * move; g.foot[i].rotation.x = (sw * .35 - .06) * move;
    g.arms[i].rotation.set(-sn * .62 * move + br * .012, 0, q * (.14 - .02 * br)); g.fore[i].rotation.set(-.16 - .85 * move, 0, -q * .1 * (1 - move));
  });
  g.scarf.rotation.x = .06 + move * (.62 + Math.sin(t * 13) * .12) + br * .02; g.scarf.rotation.z = Math.sin(t * 7) * .08 * move;
  const b = (t + (g.id % 7) * .6) % 3.9; g.eyes.scale.y = b < .13 ? .12 : 1;
}
