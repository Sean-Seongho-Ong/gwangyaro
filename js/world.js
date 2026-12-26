// 지형, 물, 채집물, 생물 모델
const R = 92, SIZE = 230;
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const lerp = (a, z, t) => a + (z - a) * t, clamp = (v, a, z) => Math.max(a, Math.min(z, v));
const smooth = (a, z, v) => { v = clamp((v - a) / (z - a), 0, 1); return v * v * (3 - 2 * v); };
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 9, y * 2.1) * .3 + noise(x * 4.3, y * 4.3 + 5) * .15;
const EAST = { x: 300, z: 0 }, MID = 150; // 바다 건너 두 번째 섬의 한가운데, 두 섬을 가르는 선
const LAKE = { x: -24, z: 14 }, HILL = { x: 42, z: -8 }, ASH = { x: -8, z: -60 };
function height(x, z) {
  const d = Math.hypot(x, z) / R + (fbm(x * .025 + 7, z * .025) - .5) * .42;
  let h = lerp(-6, 1.6, smooth(1.12, .84, d)) + smooth(.88, .5, d) * (1 + fbm(x * .05, z * .05) * 2.4);
  h += smooth(26, 6, Math.hypot(x - HILL.x, z - HILL.z)) * (5 + fbm(x * .12, z * .12) * 4);
  h = lerp(h, -2.6, smooth(17, 8, Math.hypot((x - LAKE.x) * .85, z - LAKE.z) + (fbm(x * .1, z * .1) - .5) * 7));
  return h;
}
const isLake = (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z) < 26 || x > 1350 && Math.hypot(x - 2000, z) < 40; // 거울호수와 한별섬의 별못
function biome(x, z, h = height(x, z)) {
  if (h < -.1) return isLake(x, z) ? 'lake' : 'sea';
  if (z < -38 + (fbm(x * .06, 3) - .5) * 16) return 'ash';
  if (h < 1.55) return isLake(x, z) ? 'shore' : 'beach';
  if (h > 6.2) return 'hill';
  return fbm(x * .035 + 40, z * .035 + 11) > .52 ? 'wood' : 'field';
}
const BIOMES = { sea: '얕은 바다', lake: '거울호수', shore: '거울호수 기슭', beach: '조가비 해변', field: '바람풀밭', wood: '갈퀴숲', hill: '흑요석 언덕', ash: '잿벌' };
const GROUND = { sea: 0xd8c492, lake: 0x7f7a52, shore: 0xa89660, beach: 0xecd3a0, field: 0x86ad52, wood: 0x55834a, hill: 0x8f9176, ash: 0x5f5862 };

// ---- 부품을 하나의 지오메트리로 합치기
// 색은 선형 공간으로 바꿔 담는다. 부품 종류: b 상자, c 원기둥, s 공, r 울퉁불퉁한 바위, l 척추를 따라 이은 매끈한 몸, f 얇은 막(지느러미, 잎, 깃)
const tmpC = new THREE.Color(), lin = h => tmpC.setHex(h).convertSRGBToLinear().toArray();
const mix3 = (a, z, t) => [lerp(a[0], z[0], t), lerp(a[1], z[1], t), lerp(a[2], z[2], t)];
const spline = (p, t) => { const n = p.length - 1, i = Math.min(n - 1, Math.floor(t * n)), u = t * n - i, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)]; return b.slice(0, 5).map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u)); };
function loft(q) {
  const P = [], C = [], I = [], seg = q.seg || 12, n = (q.path.length - 1) * (q.sub || 4), [bk, sd, bl] = (q.c.length ? q.c : [q.c, q.c, q.c]).map(lin), pc = q.pat && lin(q.pat.c);
  for (let i = 0; i <= n; i++) {
    const t = i / n, [x, y, z, rx, ry] = spline(q.path, t), e = spline(q.path, Math.min(1, t + .01)), o = spline(q.path, Math.max(0, t - .01)); let ty = e[1] - o[1], tz = e[2] - o[2]; const l = Math.hypot(ty, tz) || 1; ty /= l; tz /= l;
    const k = Math.min(q.path.length - 1, Math.round(t * (q.path.length - 1))), own = q.path[k][5] !== undefined && lin(q.path[k][5]);
    for (let j = 0; j < seg; j++) {
      const a = j / seg * 6.2832, ca = Math.cos(a), sa = Math.sin(a), R = Math.max(.001, rx), Q = Math.max(.001, ry); P.push(x + ca * R, y + tz * sa * Q, z - ty * sa * Q);
      let c = own || mix3(mix3(bl, sd, smooth(-.75, -.1, sa)), bk, smooth(.15, .85, sa)); if (pc && !own && sa > -.1) { const v = q.pat.spot ? noise(t * q.pat.n, ca * 2.5 + 9) - .62 : Math.sin(t * q.pat.n * 6.28 + ca * ca * 1.5) - .45; c = mix3(c, pc, smooth(0, .22, v) * smooth(-.1, .5, sa) * .85); }
      C.push(...c);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; I.push(a, b, a + seg, b, b + seg, a + seg); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
// 막: pts = [밑 x,y,z, 끝 x,y,z]의 줄. 안쪽 색에서 끝 색으로 번진다
function film(q) {
  const P = [], C = [], a = lin(q.c), z = lin(q.c2 ?? q.c), push = (...v) => v.forEach(([p, c]) => { P.push(...p); C.push(...c); });
  for (let i = 0; i < q.pts.length - 1; i++) { const u = q.pts[i], v = q.pts[i + 1], A = [u.slice(0, 3), a], B = [v.slice(0, 3), a], D = [u.slice(3), z], E = [v.slice(3), z]; push(A, B, E, A, E, D, B, A, E, E, A, D); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
function shape(q) {
  if (q.k === 'g') return q.g.clone(); // 이미 합친 모델을 다시 끼워 넣는다
  if (q.k === 'l') return loft(q); if (q.k === 'f') return film(q);
  if (q.k === 'b') return new THREE.BoxGeometry(...q.a);
  if (q.k === 'c') { const [t, b, h, n] = q.a; return new THREE.CylinderGeometry(t, b, h, n > 6 ? n + 5 : n); }
  if (q.k === 'r') { const g = new THREE.IcosahedronGeometry(q.a[0], 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + (noise(x * 2.3 / q.a[0] + q.p[0] * 5 + 7, z * 2.3 / q.a[0] + y * 1.9 / q.a[0] + 3) - .5) * .5; p.setXYZ(i, x * f, Math.round(y * f / q.a[0] * 3.2) / 3.2 * q.a[0] * .35 + y * f * .65, z * f); } g.computeVertexNormals(); return g; }
  return new THREE.SphereGeometry(q.a[0], q.a[0] > .25 ? 18 : q.a[0] < .11 ? 7 : 10, q.a[0] > .25 ? 13 : q.a[0] < .11 ? 5 : 7);
}
function merge(parts, ao = 0) {
  const P = [], C = [], N = [];
  for (const q of parts) {
    let g = shape(q); if (g.index) g = g.toNonIndexed(); if (q.k === 'c' && q.a[3] <= 6) g.computeVertexNormals();
    const n = g.attributes.position.count, own = g.attributes.color, base = own ? null : lin(q.c), top = q.top && lin(q.top);
    if (q.p) g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...q.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(q.r || [0, 0, 0]), q.o || 'XYZ')), new THREE.Vector3(...(q.s || [1, 1, 1]))));
    const p = g.attributes.position, m = g.attributes.normal, tint = .94 + hash(P.length * .013, 3) * .12;
    for (let i = 0; i < n; i++) {
      const y = p.getY(i); P.push(p.getX(i), y, p.getZ(i)); N.push(m.getX(i), m.getY(i), m.getZ(i));
      let c = own ? [own.getX(i), own.getY(i), own.getZ(i)] : base; if (top) c = mix3(c, top, smooth(.35, .75, m.getY(i) + (noise(p.getX(i) * 4, p.getZ(i) * 4) - .5) * .7));
      const f = (own ? 1 : tint) * (ao ? .5 + .5 * smooth(-.1, ao, y) : 1); C.push(c[0] * f, c[1] * f, c[2] * f);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}
// 모든 재질이 함께 쓰는 값: 시간, 가장자리 빛, 주인공 위치(앞을 가리는 잎을 걷어 낸다)
const FX = { time: { value: 0 }, rim: { value: new THREE.Color(.3, .4, .4) }, hero: { value: new THREE.Vector3(0, 0, -30) }, wind: { value: 1 }, snow: { value: 0 } };
const RIM = 'float rimF = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.); outgoingLight += rim * rimF * (.35 + diffuseColor.rgb);\n';
function patch(m, { sway = 0, soft = 0, veil = 0, dry = 0, land = 0 } = {}) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, FX); sh.vertexShader = 'uniform float time, wind;\n' + sh.vertexShader; sh.fragmentShader = 'uniform vec3 rim, hero; uniform float snow;\n' + sh.fragmentShader;
    // 눈: 위를 보는 면에 쌓인다. 주인공 몸에는 쌓이지 않는다
    if (!dry) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (snow > .003) { float upN = dot(normalize(vNormal), viewMatrix[1].xyz), lum = dot(diffuseColor.rgb, vec3(.3, .6, .1)); float sn = snow * ${soft ? '.68' : land ? 'smoothstep(.3, .66, upN)' : 'smoothstep(.3, .75, upN) * step(1.25, distance(-vViewPosition, hero))'}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.70, .79, .90) * (.86 + lum * .5), sn * .93); }`);
    if (sway) sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec3 wp = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz + position * .3; float sw = max(0., position.y) * ${sway.toFixed(3)} * wind;
      transformed.x += (sin(time * 1.7 + wp.x * .35 + wp.z * .2) + sin(time * 3.9 + wp.x * 1.3) * .3) * sw; transformed.z += cos(time * 1.3 + wp.z * .4) * sw * .6;
      #endif`);
    if (soft) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;');
    if (veil) sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
      { float vz = vViewPosition.z, hz = -hero.z; if (vz < hz - 1.2) { float r = distance(-vViewPosition.xy * hz / vz, hero.xy); if (r < 1.5 || (r < 2.5 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.) < 1.)) discard; } }`);
    if (!soft) sh.fragmentShader = sh.fragmentShader.replace('gl_FragColor = vec4( outgoingLight', RIM + 'gl_FragColor = vec4( outgoingLight');
  };
  m.customProgramCacheKey = () => `k${sway}${soft}${veil}${dry}`; return m;
}
const phong = o => new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x0a0d0c, shininess: 18, ...o });
const MAT = patch(phong()), MAT_IN = patch(phong(), { dry: 1 }), TRUNK = patch(phong(), { veil: 1 });
const canvasTex = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; };
const leafTex = canvasTex(128, (g, n) => { const r = rng(9); for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 44, v = 175 + i * 1.7; g.save(); g.translate(n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d); g.rotate(a + (r() - .5) * 1.4); g.fillStyle = `rgb(${v},${v},${v * .97})`; g.beginPath(); g.moveTo(-13, 0); g.quadraticCurveTo(0, -9, 15, 0); g.quadraticCurveTo(0, 9, -13, 0); g.fill(); g.restore(); } });
const LEAF = patch(phong({ map: leafTex, alphaTest: .5, side: THREE.DoubleSide }), { sway: .02, soft: 1, veil: 1 }), LEAF_D = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex, alphaTest: .5 });
const BLADE = patch(phong({ side: THREE.DoubleSide, specular: 0 }), { sway: .22, soft: 1 }), FROND = patch(phong({ side: THREE.DoubleSide }), { sway: .02, veil: 1 });
// 잎 뭉치: 공 둘레에 잎 그림판을 흩고, 빛은 둥글게 받게 한다
function foliage(blobs, lo, hi, seed = 5) {
  const P = [], C = [], N = [], U = [], r = rng(seed), A = lin(lo), B = lin(hi), ys = blobs.map(b => b[1]), y0 = Math.min(...ys) - .5, y1 = Math.max(...ys) + .6, v = new THREE.Vector3(), e = new THREE.Euler(), m = new THREE.Matrix4();
  for (const [x, y, z, rx, ry, n, size] of blobs) for (let i = 0; i < n; i++) {
    const u = r() * 2 - .8, a = r() * 6.28, h = clamp(u, -.75, 1), w = Math.sqrt(1 - h * h), k = .62 + r() * .4, px = x + Math.cos(a) * w * rx * k, py = y + h * ry * k, pz = z + Math.sin(a) * w * rx * k, no = [Math.cos(a) * w, h * .8 + .45, Math.sin(a) * w], sh = clamp((py - y0) / (y1 - y0), 0, 1) * .75 + (h + 1) * .12;
    m.makeRotationFromEuler(e.set(-1.2 + r() * .9, a + r(), r() * 6.28, 'YXZ')); const c = mix3(A, B, clamp(sh + (r() - .5) * .16, 0, 1));
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { v.set(s * size, t * size, 0).applyMatrix4(m); P.push(px + v.x, py + v.y, pz + v.z); N.push(...no); C.push(...c); U.push((s + 1) / 2, (t + 1) / 2); }
  }
  const g = new THREE.BufferGeometry(); for (const [k, d, n] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, n)); return g;
}
const mesh = (parts, shadow = true) => { const m = new THREE.Mesh(merge(parts), MAT); m.castShadow = shadow; m.receiveShadow = true; return m; };
const L = (c, path, o = {}) => ({ k: 'l', c, path, ...o }), F = (c, c2, pts) => ({ k: 'f', c, c2, pts }), rk = (r, c, top, x, y, z, sx = 1, sy = 1, sz = 1) => ({ k: 'r', a: [r], c, top, p: [x, y, z], s: [sx, sy, sz] });

// ---- 지형: 생태 색을 이웃과 섞어 경계를 부드럽게 하고, 결 무늬와 구름 그림자를 입힌다
const GN = 200, GS = SIZE / GN, westCol = new Float32Array((GN + 1) ** 2 * 3), eastCol = new Float32Array((GN + 1) ** 2 * 3);
function groundAtCol(x, z) { const L = landAt(x), groundCol = [westCol, eastCol, flatCol, riftCol, ashCol, hubCol][L], n = LAND_N[L], w = LAND_S[L], i = clamp(Math.round((x - LAND_X[L] + w / 2) / w * n), 0, n), j = clamp(Math.round((z + w / 2) / w * n), 0, n), k = (j * (n + 1) + i) * 3; return [groundCol[k], groundCol[k + 1], groundCol[k + 2]]; }
const lands = []; // 섬마다의 땅. 이웃 섬은 둥근 자리에 맞추어 멀리 보인다(voyage.js)
function makeGround(ox = 0, groundCol = westCol) {
  const SIZE = LAND_S[landAt(ox)], GN = LAND_N[landAt(ox)], hub = landAt(ox) === 5;
  const g = new THREE.PlaneGeometry(SIZE, SIZE, GN, GN).rotateX(-Math.PI / 2), p = g.attributes.position, W = GN + 1, raw = new Float32Array(W * W * 3), red = ox === EAST.x, rock = lin(red ? 0x8f4630 : ox === FIRE.x ? 0x4a3834 : hub ? 0x74728c : 0x8b8578), band = lin(0xe0a070), wet = lin(red ? 0xa8664a : ox === RIFT.x ? 0x6f6a68 : ox === FIRE.x ? 0x3a363a : hub ? 0xa89c8c : ox ? 0x8a7a66 : 0xb89a68);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + ox, z = p.getZ(i), y = height(x, z); p.setY(i, y); raw.set(lin(GROUND[biome(x, z, y)]), i * 3); }
  g.computeVertexNormals(); const nm = g.attributes.normal;
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const o = j * W + i, x = p.getX(o) + ox, z = p.getZ(o), y = p.getY(o); let c = [0, 0, 0], n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = clamp(j + b, 0, GN) * W + clamp(i + a, 0, GN), w = a || b ? 1 : 2; for (let k = 0; k < 3; k++) c[k] += raw[q * 3 + k] * w; n += w; }
    const v = .8 + fbm(x * .07, z * .07) * .42; c = c.map(t => t / n * v); c = mix3(c, rock, smooth(.9, .74, nm.getY(o)) * .8); if (red && y > 3.4) c = mix3(c, band, smooth(.35, .8, Math.sin(y * 4.2 + fbm(x * .1, z * .1) * 3)) * .55); c = mix3(c, wet, smooth(.75, .15, y) * smooth(-1, .1, y) * .55); groundCol.set(c, o * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(groundCol, 3));
  const tex = canvasTex(256, (q, n) => { q.fillStyle = '#e9e9e4'; q.fillRect(0, 0, n, n); const r = rng(31); for (let i = 0; i < 2600; i++) { const v = 205 + r() * 50; q.fillStyle = `rgba(${v},${v},${v * .97},.5)`; const x = r() * n, y = r() * n, a = 1 + r() * 5; for (const dx of [0, -n, n]) for (const dy of [0, -n, n]) { q.beginPath(); q.ellipse(x + dx, y + dy, a, a * .55, r() * 3, 0, 7); q.fill(); } } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(34 * SIZE / 230, 34 * SIZE / 230);
  const mt = patch(phong({ map: tex, specular: 0 }), { land: 1 }), base = mt.onBeforeCompile; mt.onBeforeCompile = sh => { base(sh); sh.fragmentShader = 'uniform float time;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n vec2 cu = vUv * .035 + time * .0011; float cl = sin(cu.x * 6.3 + sin(cu.y * 5.1) * 1.6) * sin(cu.y * 7.7 + sin(cu.x * 4.3) * 1.4); diffuseColor.rgb *= 1. - .2 * smoothstep(.1, .55, cl);'); }; mt.customProgramCacheKey = () => 'ground';
  const m = new THREE.Mesh(g, mt); m.position.x = ox; m.receiveShadow = true; return lands[landAt(ox)] = m;
}

// ---- 물: 깊이에 따라 색이 달라지고 물가에 거품이 인다
// 섬 하나의 물깊이를 그림으로 담는다
function depthTex(ox = 0) {
  const SIZE = LAND_S[landAt(ox)], N = 256, d = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const h = height(ox + (i + .5) / N * SIZE - SIZE / 2, (j + .5) / N * SIZE - SIZE / 2), k = (j * N + i) * 4;
    d[k] = clamp(-h / 6 * 255, 0, 255); d[k + 1] = clamp(h / 6 * 255, 0, 255); d[k + 3] = 255; // 빨강은 물깊이, 초록은 땅 높이
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function makeWater() {
  const t = depthTex(), m = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, uniforms: { tH: { value: t }, tE: { value: t }, east: { value: 0 }, ex: { value: EAST.x / SIZE }, es: { value: 1 }, off: { value: new THREE.Vector2(RP[0].x, RP[0].z) }, lvl: { value: 0 }, one: { value: 0 }, tO: { value: t }, dry: { value: [...Array(6)].map(() => new THREE.Vector3()) }, ice: { value: 0 }, hot: { value: [new THREE.Vector3(), new THREE.Vector3()] }, time: { value: 0 }, lit: { value: new THREE.Color(1, 1, 1) }, fogC: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 w;varying float vz;void main(){w=(modelMatrix*vec4(position,1.)).xyz;vec4 p=viewMatrix*vec4(w,1.);vz=-p.z;gl_Position=projectionMatrix*p;}',
    fragmentShader: `uniform sampler2D tH,tE,tO;uniform float time,east,ex,es,lvl,one;uniform vec2 off;uniform float ice;uniform vec3 hot[2];uniform vec3 dry[6];uniform vec3 lit,fogC;varying vec3 w;varying float vz;
      vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(12.71,31.17)),dot(p,vec2(26.95,18.33))))*4375.85);}
      float crack(vec2 p){vec2 n=floor(p),f=p-n,m=vec2(0.);float a=8.,b=8.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(float(i),float(j)),r=g+h2(n+g)-f;float q=dot(r,r);if(q<a){a=q;m=r;}}for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(float(i),float(j)),r=g+h2(n+g)-f,k=r-m;if(dot(k,k)>1e-4)b=min(b,dot(.5*(m+r),normalize(k)));}return b;}
      float web(vec2 p,float t){vec2 i=p;float c=1.;for(int n=0;n<3;n++){float k=t*(1.-3.5/float(n+1));i=p+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));c+=1./length(vec2(p.x/(sin(i.x+k)/.006),p.y/(cos(i.y+k)/.006)));}c/=3.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}
      void main(){for(int i=0;i<6;i++)if(distance(w.xz,dry[i].xy)<dry[i].z)discard;vec2 u=w.xz/${SIZE}.+.5;float d=(u.x<0.||u.x>1.||u.y<0.||u.y>1.)?1.:texture2D(tH,u).r;vec2 ue=(u-.5-vec2(ex,0.))*es+.5;if(east>.5&&ue.x>0.&&ue.x<1.&&ue.y>0.&&ue.y<1.){vec2 t=texture2D(tE,ue).rg;d=clamp(t.r-t.g+lvl,0.,1.);}vec2 v=w.xz+off;if(one>.5){vec2 uo=v/960.+.5;d=1.;if(uo.x>0.&&uo.x<1.&&uo.y>0.&&uo.y<1.){vec2 t=texture2D(tO,uo).rg;d=clamp(t.r-t.g+lvl,0.,1.);}}vec2 q=mod(v*.55,6.2832)-250.;
      float cau=min(web(q,time*.55),1.);float swell=sin(v.x*.32+time*.7+sin(v.y*.21))*sin(v.y*.38-time*.5);
      vec3 c=mix(vec3(.16,.60,.54),vec3(.035,.32,.40),smoothstep(.02,.35,d));c=mix(c,vec3(.012,.13,.24),smoothstep(.35,1.,d));
      c+=vec3(.55,.75,.62)*cau*mix(.34,.045,smoothstep(.03,.5,d));c*=1.+swell*.09;
      float e=d*46.+sin(v.x*.8+v.y*.6)*.35+sin(v.x*2.3-v.y*1.7+time*.6)*.22;float wave=fract(time*.11+sin(v.x*.05+v.y*.04)*.3);
      float f=smoothstep(1.25,.75,e)*.95+smoothstep(.55,.0,abs(e-1.6-(1.-wave)*3.2))*wave*(1.-wave)*2.6;f*=.72+.45*cau;
      c=mix(c,vec3(.86,.95,.92),clamp(f,0.,.95));
      float ik=0.;if(ice>.003){ik=smoothstep(d-.02,d+.3,ice*1.4-.1);for(int i=0;i<2;i++)ik*=smoothstep(hot[i].z-1.,hot[i].z+1.,distance(w.xz,hot[i].xy));vec2 g=v*.16;float w1=sin(g.x*3.1+sin(g.y*2.3)*1.7)*sin(g.y*2.7+sin(g.x*1.9)*1.9),cr=1.-smoothstep(.015,.05,crack(v*.17+vec2(sin(v.y*.9),sin(v.x*.8))*.035)),cs=1.-smoothstep(.02,.07,crack(v*.55+7.));vec3 ic=mix(vec3(.40,.62,.74),vec3(.72,.83,.90),smoothstep(-.5,.7,w1));ic=mix(ic,vec3(.90,.96,1.),max(cr*.8,cs*.22));c=mix(c,ic*.92,ik);f=mix(f,1.,ik);}
      gl_FragColor=vec4(mix(c*lit,fogC,smoothstep(55.,125.,vz)),ik>.5?1.:clamp(mix(.5,.97,smoothstep(0.,.42,d))+f*.4,0.,1.));
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      }` }));
  m.position.y = -.02; return m;
}

// ---- 채집물 모델. leaf: 잎 재질로 따로 그리는 부분
const bark = [0x5a3d2c, 0x74513a, 0x8f6a4b];
const frond = (a, len, y, up, c, c2) => { const pts = [], n = 7, sa = Math.sin(a), ca = Math.cos(a), out = []; for (const side of [-1, 1]) { pts.length = 0; for (let i = 0; i <= n; i++) { const t = i / n, r = t * len, h = y + up * Math.sin(t * 2.2) - t * t * 1.25, w = Math.sin(Math.min(1, t * 1.15 + .12) * 3.05) * .36, px = sa * r, pz = ca * r; pts.push([px, h, pz, px + ca * w * side + sa * .14, h - .16, pz - sa * w * side + ca * .14]); } out.push(F(c, c2, pts.map(p => p.slice()))); } return out; };
const bladeSet = (n, h, sp, c, c2, w = .035) => [...Array(n)].map((_, i) => { const a = i * 2.4, r = sp * Math.sqrt(i / n), x = Math.cos(a) * r, z = Math.sin(a) * r, hh = h * (.7 + (i * .37 % 1) * .5), l = .28 * h, dx = Math.cos(a) * l, dz = Math.sin(a) * l, wx = Math.sin(a) * w, wz = -Math.cos(a) * w; return F(c, c2, [[x - wx, 0, z - wz, x + dx * .4 - wx * .7, hh * .6, z + dz * .4 - wz * .7], [x + wx, 0, z + wz, x + dx, hh, z + dz]]); });
const petals = (x, y, z, r, c, n = 5) => [...Array(n)].map((_, i) => ({ ...s(r, c, x + Math.cos(i * 6.283 / n) * r, y, z + Math.sin(i * 6.283 / n) * r, 1, .35, 1) }));
const NODE_M = {
  tree: { m: [L(bark, [[0, -.1, 0, .42, .42], [.02, .35, 0, .22, .22], [.08, 1.2, .05, .17, .17], [-.02, 2.1, -.04, .15, .15], [.06, 3.2, 0, .07, .07], [.06, 3.5, 0, .01, .01]]), L(bark, [[.05, 1.3, 0, .09, .09], [.35, 1.75, .25, .07, .07], [.85, 2.2, .5, .02, .02]], { seg: 7 }), L(bark, [[0, 1.6, 0, .08, .08], [-.4, 2.1, -.2, .06, .06], [-.85, 2.5, -.35, .02, .02]], { seg: 7 })],
    leaf: () => foliage([[.8, 2.35, .5, .95, .5, 20, .5], [-.85, 2.65, -.3, 1, .5, 22, .52], [.1, 2.9, -.75, .85, .45, 16, .5], [.05, 3.65, .05, 1.15, .62, 30, .55], [-.2, 4.25, 0, .6, .4, 12, .42]], 0x17503c, 0x8fbc4c) },
  palm: { m: [L([0x8a6a48, 0xa8835a, 0xbf9a6c], [[0, -.1, 0, .26, .26], [.02, .3, 0, .17, .17], [.12, 1.2, 0, .13, .13], [.34, 2.2, 0, .11, .11], [.65, 3.2, 0, .1, .1], [.68, 3.35, 0, .02, .02]], { pat: { n: 13, c: 0x6d4f35 } }), s(.15, 0xd9643e, .52, 3.08, .16), s(.14, 0xc65434, .8, 3.05, .13), s(.13, 0xd9643e, .66, 3.05, -.2)],
    film: [0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap(i => frond(i * .698 + .2, 1.75 + i % 3 * .16, 3.25, .5 + i % 2 * .3, i % 2 ? 0x2f7a4c : 0x3f8f52, 0x9fce66).map(q => ({ ...q, p: [.66, 0, 0] }))) },
  rock: { m: [rk(1, 0x7f8886, 0x7d9b52, 0, .42, 0, 1.15, .85, 1), rk(.52, 0x737d7d, 0x88a35a, .95, .2, .45), rk(.3, 0x8b9391, 0, -.8, .12, .6)] },
  vein: { m: [rk(1, 0x5d5866, 0x7a7484, 0, .4, 0, 1.12, .8, 1), ...[[.35, .95, .35, .5, .3], [-.35, 1, .3, .62, -.25], [.05, 1.15, -.25, .75, .08], [.7, .6, -.1, .4, .6], [-.7, .55, -.1, .36, -.6]].map(([x, y, z, h, t], i) => ({ ...c(0, .17, h * 1.5, 5, i % 2 ? 0x2a2440 : 0x40345f, x, y, z, .15, i, -t) }))] },
  twig: { m: [L(bark, [[-.6, .07, -.2, .02, .02], [-.2, .1, -.05, .06, .06], [.25, .09, .1, .06, .06], [.65, .13, .3, .02, .02]], { seg: 7 }), { ...L(bark, [[0, .1, -.6, .02, .02], [0, .15, -.1, .05, .05], [0, .12, .5, .02, .02]], { seg: 7 }), p: [.1, 0, .1], r: [0, .5, 0] }, { ...L([0x9a7350, 0xb08a62, 0xc9a67a], [[0, .12, -.45, .02, .02], [0, .2, 0, .045, .045], [0, .16, .42, .02, .02]], { seg: 7 }), p: [-.1, 0, 0], r: [0, -.6, 0] }, F(0x5e8f45, 0xa5c763, [[.4, .13, .15, .55, .3, .05], [.5, .13, .22, .7, .27, .25]])] },
  pebble: { m: [rk(.27, 0x99a19d, 0, 0, .12, 0, 1.15, .7, 1), rk(.2, 0x7b8584, 0, .38, .09, .12), rk(.17, 0xb4b7ac, 0, -.12, .08, .34), rk(.1, 0x8f9793, 0, .2, .05, .4)] },
  bush: { m: [...[[.25, .82, .45], [-.32, .72, .5], [.62, .55, .4], [0, .48, .72], [-.62, .5, .3], [.1, 1, .05], [-.35, .9, -.15], [.45, .85, -.2]].flatMap(p => [s(.095, 0x4356c4, ...p), s(.075, 0x6470dd, p[0] + .11, p[1] - .07, p[2] + .05)])], leaf: () => foliage([[0, .5, 0, .72, .52, 24, .34], [.45, .36, .2, .45, .34, 9, .28], [-.42, .36, .1, .45, .34, 9, .28]], 0x1f5f45, 0x7fb657) },
  reed: { film: bladeSet(13, 1.35, .34, 0x5f8f3c, 0xd2d27a, .045), m: [[.1, 1.3, .1], [-.18, 1.15, -.05], [.05, 1.05, -.2]].map(p => L([0x8a5a36, 0x9a683e, 0xb07c4c], [[p[0], p[1] - .16, p[2], .01, .01], [p[0], p[1] - .08, p[2], .045, .045], [p[0], p[1] + .1, p[2], .045, .045], [p[0], p[1] + .2, p[2], .005, .005]], { seg: 7 })) },
  herb: { film: bladeSet(8, .42, .26, 0x3b7d4c, 0x8cc27a, .06), m: [[0, .55, 0], [.26, .45, .16], [-.22, .48, .14]].flatMap(p => [c(.012, .02, p[1], 5, 0x4f8a50, p[0], p[1] / 2, p[2]), ...petals(...p, .075, 0xf4effc), s(.05, 0xf2c14a, p[0], p[1] + .03, p[2])]) },
  clay: { m: [rk(.62, 0xb8704f, 0xcf8c68, 0, .05, 0, 1.4, .55, 1.15), rk(.34, 0xa9623f, 0xc78262, .58, .08, .32, 1, .6, 1), rk(.24, 0xc78262, 0, -.45, .12, .38)] },
  shell: { m: [[0, .07, 0, .24, 0, 0xf6d3c2, 0xf0a48e], [.38, .06, .22, .17, 1.8, 0xf2ab95, 0xfff0e2], [-.24, .06, .34, .19, 3.6, 0xfaf1e4, 0xe9c9b0]].flatMap(([x, y, z, r, a, c1, c2]) => [0, 1, 2, 3, 4, 5, 6].map(i => { const t = a + (i - 3) * .3; return L([i % 2 ? c1 : c2, c1, c1], [[0, 0, 0, .012, .012], [0, r * .32, r * .5, r * .12, r * .1], [0, r * .22, r * .95, r * .15, r * .08], [0, r * .05, r * 1.05, .004, .004]], { seg: 6, sub: 2, p: [x, y - .04, z], r: [0, t, 0] }); })) },
};
const NODE_AO = { tree: .8, palm: .6, rock: .7, vein: .7, bush: .5 };
const DECOR = { fern: [0, 1, 2, 3, 4, 5].flatMap(i => frond(i * 1.05, .62, .08, .34, 0x2f6f45, 0x7fb95e).map(q => ({ ...q, pts: q.pts.map(p => [p[0], Math.max(0, p[1] * .6 + .1), p[2], lerp(p[0], p[3], .5), Math.max(0, p[4] * .6 + .1), lerp(p[2], p[5], .5)]) }))),
  flower: [[0, .4, 0, 0xffffff], [.16, .3, .1, 0xffd9c9], [-.12, .33, .13, 0xffffff]].flatMap(([x, y, z, k]) => [c(.01, .014, y, 5, 0x5f9a4a, x, y / 2, z), ...petals(x, y, z, .05, k), s(.035, 0xf2b93b, x, y + .02, z)]),
  poppy: [[0, .42, 0], [.18, .32, .08]].flatMap(([x, y, z]) => [c(.01, .014, y, 5, 0x5f9a4a, x, y / 2, z), ...petals(x, y, z, .07, 0xf0613f, 4), s(.04, 0x3a2b3a, x, y + .02, z)]),
  shroom: [[0, .22, 0, .13], [.18, .14, .08, .09]].flatMap(([x, y, z, r]) => [c(r * .3, r * .4, y, 8, 0xefe4cf, x, y / 2, z), s(r, 0xc65a41, x, y, z, 1, .6, 1), s(r * .2, 0xfaf1e4, x + r * .4, y + r * .45, z + r * .3)]),
  spike: [rk(.34, 0x3f3946, 0x5b5262, 0, .15, 0, 1.2, .7, 1), { ...c(0, .26, 1.5, 6, 0x4a4252, 0, .65, 0, .12, 0, .1) }, { ...c(0, .17, .95, 6, 0x5a5062, .33, .4, .12, .1, 0, -.35) }, s(.05, 0xff7a3c, .05, .28, .27)] };

function scatter() {
  const r = rng(4242), out = [], grid = new Set();
  const table = { beach: [['palm', .16], ['twig', .16], ['shell', .17], ['pebble', .12]], shore: [['reed', .3], ['clay', .3], ['pebble', .05]], field: [['bush', .13], ['twig', .11], ['reed', .16], ['pebble', .09], ['herb', .06], ['tree', .08], ['rock', .05]],
    wood: [['tree', .55], ['twig', .12], ['herb', .06], ['bush', .06], ['rock', .03]], hill: [['vein', .26], ['rock', .26], ['pebble', .14], ['herb', .04]], ash: [['vein', .08], ['rock', .1], ['twig', .06], ['pebble', .06]] };
  for (let gz = -100; gz < 100; gz += 3.6) for (let gx = -100; gx < 100; gx += 3.6) {
    const x = gx + r() * 2.8, z = gz + r() * 2.8, roll = r(), h = height(x, z), t = table[biome(x, z, h)], sc = .85 + r() * .4, ry = r() * 6.28;
    if (!t || h < .35 || Math.hypot(x - ASH.x, z - ASH.z) < 10) continue;
    let a = 0; for (const [k, p] of t) if (roll < (a += p)) { out.push({ id: out.length, kind: 'node', k, x, z, y: h, sc, ry, hp: NODES[k].hp, back: 0 }); break; }
  }
  return out;
}

// ---- 생물 모델. 앞은 +z. 몸은 꼬리에서 코 쪽으로 잇는다
const eye = (x, y, z, r, iris = 0x15211f) => [s(r, iris, x, y, z), s(r * .36, 0xffffff, x * 1.06, y + r * .5, z + r * .62)];
const limb = (x, y, z, k, h, c, foot) => ({ p: [x, y, z], m: [L(c, [[0, .12, 0, k * .5, k * .6], [0, -.02, 0, k, k * 1.3], [0, -h * .42, k * .55, k * .72, k * .8], [0, -h * .66, -k * .15, k * .46, k * .46], [0, -h * .93, 0, k * .46, k * .5], [0, -h - .02, k * .1, k * .3, k * .3]], { seg: 10 }), L([foot, foot, foot], [[0, -h, -k * .75, .01, .01], [0, -h + k * .16, -k * .2, k * .62, k * .3], [0, -h + k * .1, k * .7, k * .72, k * .22], [0, -h, k * 1.35, .02, .01]], { seg: 8 })] });
const plume = (x, y, z, len, w, c1, c2, rx, ry, rz) => ({ ...F(c1, c2, [[0, 0, 0, 0, 0, 0], [0, .02, len * .3, w, 0, len * .35], [0, .03, len * .7, w * .9, 0, len * .8], [0, 0, len, 0, 0, len * 1.02]]), p: [x, y, z], r: [rx, ry, rz], o: 'YXZ' });
const plume2 = (...a) => { const q = plume(...a); return [q, { ...q, pts: q.pts.map(p => [p[0], p[1], p[2], -p[3], p[4], p[5]]) }]; };
const BEAST_M = {
  crab: () => ({ body: [L([0xd9624a, 0xe27a5d, 0xf6cdb0], [[0, .34, -.35, .02, .02], [0, .4, -.2, .42, .2], [0, .4, .1, .5, .22], [0, .38, .4, .3, .13], [0, .37, .5, .02, .02]]), L([0xb9805a, 0xe6c290, 0xf8e7c4], [[0, .5, .2, .06, .1], [0, .68, .02, .44, .36], [0, .92, -.2, .4, .34], [0, 1.12, -.42, .26, .24], [0, 1.2, -.62, .14, .14], [0, 1.22, -.78, .01, .01]], { pat: { n: 4, c: 0x9a5a40 } }), ...[-.17, .17].flatMap(x => [c(.02, .03, .22, 6, 0xd9624a, x, .58, .42), ...eye(x, .72, .43, .07)])],
    head: { p: [0, .4, .4], m: [-1, 1].flatMap(q => [L([0xd9624a, 0xe27a5d, 0xf6cdb0], [[q * .42, 0, -.1, .06, .06], [q * .62, .04, .1, .08, .08], [q * .5, .03, .3, .15, .13], [q * .42, .02, .52, .12, .09], [q * .34, 0, .7, .01, .01]]), L([0xc24f3a, 0xd9624a, 0xf0a88c], [[q * .36, .02, .28, .02, .02], [q * .3, .05, .42, .06, .06], [q * .27, .02, .62, .01, .01]], { seg: 7 })]) },
    legs: [-1, 1].flatMap(q => [-.25, 0, .22].map(z => ({ p: [q * .42, .36, z], m: [L([0xc24f3a, 0xd9624a, 0xe98f72], [[0, 0, 0, .06, .06], [q * .2, .1, .02, .05, .05], [q * .32, -.12, .04, .04, .04], [q * .34, -.36, .05, .008, .008]], { seg: 7 })] }))) }),
  neck: () => ({ body: [L([0x4f9c8b, 0x8fc9a8, 0xf5ecd0], [[0, 1.4, -.95, .1, .1], [0, 1.38, -.6, .36, .38], [0, 1.32, -.1, .46, .48], [0, 1.36, .4, .4, .44], [0, 1.55, .72, .24, .28], [0, 1.68, .85, .08, .1]], { pat: { spot: 1, n: 9, c: 0xd9efc0 } }), ...[-.7, -.45, -.2, .05, .3, .52].map((z, i) => F(0x2f7f7a, 0x7fe0c8, [[0, 1.68 + (i === 5 ? .06 : 0), z - .1, 0, 1.72, z - .2], [0, 1.72, z, 0, 1.96 - Math.abs(i - 2.5) * .035, z - .12], [0, 1.68, z + .12, 0, 1.7, z + .1]]))],
    head: { p: [0, 1.6, .65], m: [L([0x4f9c8b, 0x8fc9a8, 0xf5ecd0], [[0, -.25, -.12, .24, .26], [0, .15, .1, .17, .19], [0, .7, .28, .115, .125], [0, 1.15, .4, .12, .13], [0, 1.32, .55, .155, .15], [0, 1.27, .8, .125, .1], [0, 1.2, 1.02, .085, .06], [0, 1.18, 1.1, .01, .01]], { pat: { spot: 1, n: 11, c: 0xd9efc0 } }), ...[-1, 1].flatMap(q => [...eye(q * .135, 1.36, .66, .055), ...plume2(q * .1, 1.42, .5, .42, .09, 0x4f9c8b, 0xc6ecc8, -2.6, q * .9, 0)]), L([0x2f7f7a, 0x2f7f7a, 0x4f9c8b], [[0, 1.38, .5, .04, .04], [0, 1.68, .4, .025, .025], [0, 1.86, .56, .012, .012]], { seg: 6 }), s(.105, 0xffe9a0, 0, 1.84, .62)] },
    tail: { p: [0, 1.4, -.8], m: [L([0x4f9c8b, 0x8fc9a8, 0xf5ecd0], [[0, -.02, .1, .2, .2], [0, .02, -.3, .13, .13], [0, .1, -.8, .07, .07], [0, .22, -1.2, .02, .02]].reverse()), ...plume2(0, .18, -1.05, .5, .13, 0x2f7f7a, 0x7fe0c8, .2, 3.14, 0)] }, legs: [[-.27, .42], [.27, .42], [-.29, -.5], [.29, -.5]].map(p => limb(p[0], 1.12, p[1], .14, 1.02, [0x6fb397, 0x7fbf9f, 0xa8d8b4], 0x2f6b66)) }),
  slate: () => ({ body: [L([0x8a6549, 0xb08660, 0xe3c79c], [[0, 1.15, -1.6, .2, .2], [0, 1.2, -1.2, .75, .7], [0, 1.3, -.4, 1.12, .92], [0, 1.3, .5, 1.08, .88], [0, 1.25, 1.2, .72, .64], [0, 1.2, 1.6, .3, .3]], { seg: 18, pat: { spot: 1, n: 7, c: 0x72523c } }), ...[[0, 2.12, .75, .5], [-.55, 1.98, .3, .52], [.55, 1.98, .3, .52], [0, 2.26, .05, .58], [-.6, 1.95, -.45, .5], [.6, 1.95, -.45, .5], [0, 2.18, -.7, .52], [-.35, 1.85, -1.1, .38], [.35, 1.85, -1.1, .38]].map((p, i) => rk(p[3], i % 2 ? 0x66737a : 0x7c888c, i % 3 ? 0x8d989a : 0x86a052, p[0], p[1], p[2], 1, .55, .95)), ...[-1, 1].flatMap(q => [-.7, -.1, .5].map(z => ({ ...c(0, .13, .42, 6, 0xe9dcc0, q * 1.12, 1.35, z, 0, 0, -q * 1.35) })))],
    head: { p: [0, 1.2, 1.5], m: [L([0x9a7354, 0xbd9470, 0xe9d2aa], [[0, .02, -.25, .5, .48], [0, .08, .15, .52, .46], [0, 0, .6, .42, .34], [0, -.12, 1, .3, .2], [0, -.16, 1.15, .05, .05]], { seg: 14 }), L([0x55626a, 0x74838b, 0x9aa5a8], [[-.0, .2, .82, .2, .1], [0, .06, 1.12, .62, .1], [0, -.12, 1.42, .74, .06], [0, -.22, 1.55, .5, .02]], { seg: 14 }), ...[-1, 1].flatMap(q => [L([0xcfc0a0, 0xe9dcc0, 0xfaf3e0], [[q * .42, .22, .4, .11, .11], [q * .72, .3, .62, .09, .09], [q * .86, .42, .95, .055, .055], [q * .84, .62, 1.2, .005, .005]], { seg: 8 }), ...eye(q * .43, .2, .56, .075)])] },
    tail: { p: [0, 1.1, -1.5], m: [L([0x8a6549, 0xb08660, 0xe3c79c], [[0, .05, .2, .42, .4], [0, -.02, -.4, .24, .24], [0, -.05, -1, .13, .13], [0, 0, -1.2, .06, .06]].reverse()), rk(.36, 0x66737a, 0x8d989a, 0, 0, -1.28)] }, legs: [[-.68, .8], [.68, .8], [-.7, -.8], [.7, -.8]].map(p => limb(p[0], 1, p[1], .3, .92, [0x8a6549, 0x9a7354, 0xb08660], 0x5a4636)) }),
  quill: () => ({ body: [L([0xa83a2e, 0xdd6245, 0xffe6c8], [[0, 1.32, -.85, .08, .08], [0, 1.32, -.5, .27, .3], [0, 1.3, 0, .35, .38], [0, 1.4, .45, .27, .3], [0, 1.6, .72, .15, .17]], { pat: { n: 5, c: 0x7a2630 } }), ...[-.55, -.3, -.05, .2, .42].flatMap((z, i) => plume2(0, 1.62 - Math.abs(i - 2) * .03, z, .5, .1, 0x0f5560, 0x35b3a6, -2.6, 0, 0)), ...[-1, 1].flatMap(q => [0, 1, 2, 3].flatMap(i => plume2(q * .27, 1.45 - i * .09, .32 - i * .08, .62 - i * .07, .11, i % 2 ? 0x0f5560 : 0x1b7d80, 0x6fd6c0, .35 + i * .12, 3.14 - q * (.35 + i * .1), 0)))],
    head: { p: [0, 1.5, .6], m: [L([0xa83a2e, 0xdd6245, 0xffe6c8], [[0, -.08, -.05, .19, .2], [0, .25, .14, .13, .14], [0, .5, .26, .15, .16], [0, .56, .5, .165, .15], [0, .5, .78, .1, .085], [0, .46, .9, .05, .04]]), L([0x2b2430, 0x3a303e, 0x4a3c4a], [[0, .5, .72, .08, .06], [0, .49, .95, .06, .055], [0, .42, 1.12, .012, .012]], { seg: 8 }), L([0xe8c8a8, 0xe8c8a8, 0xffe6c8], [[0, .4, .55, .1, .04], [0, .38, .85, .055, .025], [0, .39, .98, .005, .005]], { seg: 8 }), ...[-1, 0, 1].flatMap(q => plume2(q * .07, .66, .36, .62 - Math.abs(q) * .12, .1, 0x0f5560, 0x6fe0cc, -2.45, q * .35, 0)), ...[-1, 1].flatMap(q => eye(q * .145, .6, .56, .052, 0xffd23f)), ...[-1, 1].map(q => s(.026, 0x15211f, q * .185, .605, .585))] },
    tail: { p: [0, 1.35, -.65], m: [L([0xa83a2e, 0xdd6245, 0xffe6c8], [[0, 0, .1, .2, .2], [0, .04, -.4, .1, .1], [0, .12, -.95, .04, .04]].reverse()), ...[-3, -2, -1, 0, 1, 2, 3].flatMap(i => plume2(0, .1, -.55, 1.25 - Math.abs(i) * .1, .13, i % 2 ? 0x0f5560 : 0x1b7d80, 0x6fe0cc, -.22, 3.14 + i * .17, 0))] }, legs: [limb(-.2, 1.2, 0, .15, 1.12, [0xc24f3a, 0xdd6245, 0xf0a07c], 0x2b2430), limb(.2, 1.2, 0, .15, 1.12, [0xc24f3a, 0xdd6245, 0xf0a07c], 0x2b2430)] }),
  swell: () => ({ body: [L([0x1c2448, 0x3a4a80, 0xa5d6d8], [[0, 1.6, -1.3, .16, .16], [0, 1.6, -.8, .5, .52], [0, 1.55, 0, .68, .72], [0, 1.65, .7, .55, .58], [0, 1.85, 1.15, .34, .36]], { seg: 18, pat: { n: 7, c: 0x2bb8b0 } }), F(0x14566e, 0x86fff0, [...Array(13)].map((_, i) => { const t = i / 12, z = -1.15 + t * 2.1, h = Math.sin(t * 3.14) ** .7 * (1.25 + (i % 2 ? .22 : 0)); return [0, 2 + Math.sin(t * 3.1) * .24, z, 0, 2.05 + Math.sin(t * 3.1) * .24 + h, z - .35]; })), ...[-1, 1].map(q => L([0x1c2448, 0x3a4a80, 0xa5d6d8], [[q * .42, 1.6, .75, .12, .12], [q * .58, 1.3, .92, .09, .09], [q * .52, 1.12, 1.2, .05, .05], [q * .48, 1.02, 1.32, .005, .005]], { seg: 8 }))],
    head: { p: [0, 1.8, 1], m: [L([0x1c2448, 0x3a4a80, 0xa5d6d8], [[0, -.1, -.15, .36, .38], [0, .25, .2, .3, .32], [0, .52, .55, .36, .34], [0, .56, .95, .34, .26], [0, .46, 1.4, .24, .17], [0, .4, 1.75, .14, .1], [0, .38, 1.85, .02, .02]], { seg: 16, pat: { n: 4, c: 0x2bb8b0 } }), L([0x8fc7cf, 0x8fc7cf, 0xd9f2ec], [[0, .3, .55, .26, .1], [0, .2, 1.05, .22, .08], [0, .17, 1.5, .14, .055], [0, .2, 1.68, .01, .01]]), ...[-1, 1].flatMap(q => [...[.95, 1.12, 1.29, 1.46, 1.6].map((z, i) => c(.035, 0, .16, 5, 0xfaf3e0, q * (.25 - i * .025), .33, z)), ...plume2(q * .2, .82, .6, .85, .13, 0x14566e, 0x86fff0, -2.7, q * .5, 0), ...eye(q * .31, .7, .92, .07, 0xffd23f)])] },
    tail: { p: [0, 1.6, -1.1], m: [L([0x1c2448, 0x3a4a80, 0xa5d6d8], [[0, 0, .2, .42, .42], [0, -.05, -.6, .26, .26], [0, .02, -1.5, .12, .12], [0, .2, -2.3, .02, .02]].reverse(), { pat: { n: 5, c: 0x2bb8b0 } }), F(0x14566e, 0x86fff0, [[0, .08, -1.2, 0, .1, -1.35], [0, .1, -1.6, 0, .7, -1.95], [0, .16, -2, 0, .8, -2.5], [0, .2, -2.3, 0, .3, -2.7]])] }, legs: [limb(-.42, 1.45, -.1, .27, 1.34, [0x1c2448, 0x2c3866, 0x3a4a80], 0x141a34), limb(.42, 1.45, -.1, .27, 1.34, [0x1c2448, 0x2c3866, 0x3a4a80], 0x141a34)] }),
};
const geoCache = {};
function makeBeast(k) {
  const d = geoCache[k] || (geoCache[k] = (o => ({ body: merge(o.body), head: o.head && [merge(o.head.m), o.head.p], tail: o.tail && [merge(o.tail.m), o.tail.p], legs: o.legs.map(l => [merge(l.m), l.p]) }))(BEAST_M[k]()));
  const g = new THREE.Group(), add = (geo, p) => { const m = new THREE.Mesh(geo, MAT); m.castShadow = m.receiveShadow = true; if (p) m.position.set(...p); g.add(m); return m; };
  g.body = add(d.body); g.head = d.head && add(...d.head); g.tail = d.tail && add(...d.tail); g.legs = d.legs.map(l => add(...l));
  g.scale.setScalar(BEASTS[k].size); return g;
}
function makeHuman(shirt, hair, pants = 0x3d4f5c, trim = 0xf0e2c4) {
  const g = new THREE.Group(), skin = 0xe9b48f, dk = 0x4f3626, low = new THREE.Color(shirt).multiplyScalar(.72).getHex(), add = (m, x, y, z) => { const o = mesh(m); o.position.set(x, y, z); g.add(o); return o; };
  g.body = add([L([low, shirt, shirt], [[0, -.2, 0, .27, .22], [0, -.05, 0, .235, .175], [0, .08, 0, .19, .145], [0, .3, 0, .225, .155], [0, .5, 0, .24, .145], [0, .6, 0, .16, .11], [0, .66, 0, .08, .08], [0, .76, 0, .07, .075, skin]], { seg: 16 }), L([dk, dk, dk], [[0, .02, 0, .222, .172], [0, .05, 0, .225, .175], [0, .09, 0, .215, .168], [0, .12, 0, .2, .155]], { seg: 16, sub: 2 }), b(.07, .07, .03, 0xe2b553, 0, .07, .17), L([trim, trim, trim], [[0, -.215, 0, .272, .222], [0, -.19, 0, .28, .23], [0, -.165, 0, .268, .215]], { seg: 16, sub: 2 }), b(.13, .14, .08, 0x7a5236, .2, .0, .08, 0, .5), b(.05, .5, .02, dk, 0, .33, .158, -.05, 0, .55)], 0, .8, 0);
  g.head = add([L([skin, skin, skin], [[0, .01, 0, .08, .09], [0, .08, .03, .165, .17], [0, .2, .02, .21, .215], [0, .33, 0, .195, .205], [0, .42, -.01, .1, .11], [0, .45, -.01, .01, .01]], { seg: 16 }), L([hair, hair, hair], [[0, .1, -.14, .13, .1], [0, .2, -.07, .222, .19], [0, .32, -.03, .23, .235], [0, .43, -.02, .15, .17], [0, .49, -.02, .01, .01]], { seg: 14 }), ...[-.13, -.05, .04, .12].map((x, i) => L([hair, hair, hair], [[x * .7, .44, .06, .05, .04], [x, .4, .17, .065, .045], [x * 1.25, .31 - i % 2 * .03, .215, .01, .01]], { seg: 7 })), ...[-1, 1].flatMap(q => [s(.04, skin, q * .21, .19, .01, .6, 1, .9), s(.034, 0x1d2422, q * .082, .2, .212, .85, 1.25, .5), s(.011, 0xffffff, q * .082 + .012, .222, .228), b(.07, .014, .02, hair, q * .082, .268, .215, 0, 0, -q * .12)]), s(.022, 0xd99a78, 0, .15, .232)], 0, 1.5, 0);
  g.legs = [-.115, .115].map(x => add([L([pants, pants, pants], [[0, .06, 0, .1, .11], [0, -.05, 0, .115, .125], [0, -.35, .015, .085, .095], [0, -.52, 0, .08, .085]]), L([dk, dk, dk], [[0, -.42, 0, .095, .1], [0, -.5, 0, .1, .105], [0, -.66, 0, .078, .09], [0, -.76, .01, .085, .1], [0, -.8, .01, .02, .02]]), L([dk, dk, 0x33241a], [[0, -.77, -.06, .06, .03], [0, -.74, .06, .085, .06], [0, -.76, .17, .07, .035], [0, -.77, .22, .01, .01]], { seg: 10 })], x, .82, 0));
  g.arms = [-1, 1].map(q => add([L([shirt, shirt, shirt], [[0, .03, 0, .05, .06], [0, -.04, 0, .085, .09], [0, -.2, 0, .078, .082], [0, -.29, .01, .085, .09]]), L([skin, skin, skin], [[0, -.26, .01, .055, .058], [0, -.4, .02, .05, .052], [0, -.52, .04, .042, .046], [0, -.59, .05, .055, .06], [0, -.66, .06, .02, .02]], { seg: 10 }), L([dk, dk, dk], [[0, -.42, .02, .058, .06], [0, -.5, .035, .054, .058]], { seg: 10 })], q * .265, 1.36, 0));
  g.hand = new THREE.Group(); g.hand.position.set(0, -.58, .06); g.hand.rotation.x = 1.35; g.arms[1].add(g.hand);
  return g;
}
// 걷기·숨쉬기 자세
function pose(g, t, move) {
  g.legs.forEach((l, i) => l.rotation.x = Math.sin(t * 9 + (g.legs.length > 2 ? [0, 3.14, 3.14, 0][i] : i * 3.14)) * .65 * move);
  g.body.position.y = (g.arms ? .8 : 0) + Math.abs(Math.sin(t * 9)) * .06 * move + Math.sin(t * 2) * .012;
  if (g.tail) g.tail.rotation.y = Math.sin(t * 2.2) * .22;
  if (g.arms) g.arms.forEach((a, i) => { a.rotation.x = -Math.sin(t * 9 + i * 3.14) * .6 * move; a.rotation.z = (i ? 1 : -1) * .1; });
  else if (g.head) g.head.rotation.x = Math.sin(t * 1.7) * .05;
}
