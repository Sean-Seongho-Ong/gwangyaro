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
// 그림책풍 색: 고른 색을 조금 더 밝고 맑게 옮긴다
const tmpC = new THREE.Color(), tmpH = {}, lin = h => { tmpC.setHex(h).getHSL(tmpH); return tmpC.setHSL(tmpH.h, Math.min(1, tmpH.s * (tmpH.s < .12 ? 1 : 1.1)), tmpH.l * .9 + .075).convertSRGBToLinear().toArray(); };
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
// 모서리마다 둘레 면의 법선을 고르게 섞는다: 먹선이 모서리에서 끊기지 않게 하고(inkN), 바위는 면도 둥글린다
const roundV = new THREE.Vector3(), roundM = new THREE.Matrix3();
function roundN(g, soft) {
  const p = g.attributes.position, n = g.attributes.normal, M = new Map(), o = new Float32Array(p.count * 3), key = i => Math.round(p.getX(i) * 2e3) * 73856093 ^ Math.round(p.getY(i) * 2e3) * 19349663 ^ Math.round(p.getZ(i) * 2e3) * 83492791, ks = new Array(p.count);
  for (let i = 0; i < p.count; i++) { const k = ks[i] = key(i); let a = M.get(k); if (!a) M.set(k, a = [0, 0, 0]); a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); }
  for (let i = 0; i < p.count; i++) { const a = M.get(ks[i]), l = Math.hypot(...a) || 1; for (let j = 0; j < 3; j++) o[i * 3 + j] = a[j] / l; if (soft) { const x = n.getX(i) * .45 + a[0] / l, y = n.getY(i) * .45 + a[1] / l, z = n.getZ(i) * .45 + a[2] / l, r = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / r, y / r, z / r); } }
  g.setAttribute('inkN', new THREE.BufferAttribute(o, 3));
}
function merge(parts, ao = 0) {
  const P = [], C = [], N = [], K = [];
  for (const q of parts) {
    let g = shape(q); if (g.index) g = g.toNonIndexed(); if (q.k === 'c' && q.a[3] <= 6) g.computeVertexNormals(); if ('bcr'.includes(q.k)) roundN(g, q.k === 'r');
    const n = g.attributes.position.count, own = g.attributes.color, base = own ? null : lin(q.c), top = q.top && lin(q.top);
    if (q.p) { const m4 = new THREE.Matrix4().compose(new THREE.Vector3(...q.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(q.r || [0, 0, 0]), q.o || 'XYZ')), new THREE.Vector3(...(q.s || [1, 1, 1]))); g.applyMatrix4(m4); if (g.attributes.inkN) g.attributes.inkN.applyNormalMatrix(roundM.getNormalMatrix(m4)); }
    const p = g.attributes.position, m = g.attributes.normal, kn = g.attributes.inkN || m, tint = .94 + hash(P.length * .013, 3) * .12;
    for (let i = 0; i < n; i++) {
      const y = p.getY(i); P.push(p.getX(i), y, p.getZ(i)); N.push(m.getX(i), m.getY(i), m.getZ(i)); K.push(kn.getX(i), kn.getY(i), kn.getZ(i));
      let c = own ? [own.getX(i), own.getY(i), own.getZ(i)] : base; if (top) c = mix3(c, top, smooth(.35, .75, m.getY(i) + (noise(p.getX(i) * 4, p.getZ(i) * 4) - .5) * .7));
      const f = (own ? 1 : tint) * (ao ? .5 + .5 * smooth(-.1, ao, y) : 1); C.push(c[0] * f, c[1] * f, c[2] * f);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('inkN', new THREE.Float32BufferAttribute(K, 3)); return g;
}
// 모든 재질이 함께 쓰는 값: 시간, 가장자리 빛, 주인공 위치(앞을 가리는 잎을 걷어 낸다)
const FX = { time: { value: 0 }, rim: { value: new THREE.Color(.3, .4, .4) }, hero: { value: new THREE.Vector3(0, 0, -30) }, wind: { value: 1 }, snow: { value: 0 } };
const RIM = 'float rimF = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.); outgoingLight += rim * rimF * (.35 + diffuseColor.rgb);\n';
function patch(m, { sway = 0, soft = 0, veil = 0, dry = 0, land = 0, bend = 0 } = {}) {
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
    if (!soft) sh.fragmentShader = sh.fragmentShader.replace('gl_FragColor = vec4( outgoingLight', (bend ? RIM.replace('* rimF *', '* rimF * smoothstep(-.12, .1, dot(normalize(vViewPosition), normal)) *') : RIM) + 'gl_FragColor = vec4( outgoingLight');
  };
  m.customProgramCacheKey = () => `k${sway}${soft}${veil}${dry}${bend}`; return m;
}
// 빛은 세 단계(그늘, 중간, 밝은 곳)로 또렷하게 나눈다
const toonRamp = a => { const d = new Uint8Array(64); for (let i = 0; i < 64; i++) { const t = i / 63; d[i] = 255 * (lerp(.12, .62, smooth(a - .03, a + .03, t)) + .38 * smooth(.66, .72, t)); } const t = new THREE.DataTexture(d, 64, 1, THREE.LuminanceFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
const RAMP = toonRamp(.52), RAMP_SOFT = toonRamp(.44);
const phong = ({ specular, shininess, ...o } = {}) => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: RAMP, ...o });
// 화면 색: 밝은 곳을 부드럽게 눌러 주고 맑기와 대비를 조금 올린다(모든 재질이 함께 쓰는 마지막 단계)
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 color ) { color = 1. - exp(-color * toneMappingExposure * 1.25); color = max(vec3(0.), mix(vec3(dot(color, vec3(.3, .59, .11))), color, 1.14)); return mix(color, color * color * (3. - 2. * color), .25); }');
// 먹선: 겉면을 바깥으로 조금 부풀린 뒷면을 어둡게 그려 가장자리만 보이게 한다
const inkU = { inkL: { value: 1 }, inkW: { value: .0026 } };
const inkMat = (o = {}, def = {}) => new THREE.ShaderMaterial({ side: THREE.BackSide, vertexColors: true, fog: true, defines: def, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...inkU, hero: FX.hero, time: FX.time, wind: FX.wind }, ...o,
  vertexShader: `uniform float inkW, time, wind; varying vec3 vP;
    #ifdef OWN_N
    attribute vec3 inkN;
    #endif
    #include <common>
    #include <color_pars_vertex>
    #include <fog_pars_vertex>
    #include <skinning_pars_vertex>
    void main() {
      #include <color_vertex>
      #ifdef OWN_N
      vec3 objectNormal = inkN;
      #else
      vec3 objectNormal = normal;
      #endif
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      vec3 transformed = position;
      #include <skinning_vertex>
      #ifdef USE_INSTANCING
      #ifdef SWAY
      vec3 wp = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz + position * .3; float sw = max(0., position.y) * SWAY * wind;
      transformed.x += (sin(time * 1.7 + wp.x * .35 + wp.z * .2) + sin(time * 3.9 + wp.x * 1.3) * .3) * sw; transformed.z += cos(time * 1.3 + wp.z * .4) * sw * .6;
      #endif
      transformed = (instanceMatrix * vec4(transformed, 1.)).xyz; objectNormal = mat3(instanceMatrix) * objectNormal;
      #endif
      vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); vec3 n = normalize(normalMatrix * objectNormal); vP = mvPosition.xyz;
      mvPosition.xyz += n * inkW * clamp(-mvPosition.z, 4., 34.) * (.55 + 5. / (5. + max(-mvPosition.z, 0.))); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: `uniform float inkL; uniform vec3 hero; varying vec3 vP;
    #include <common>
    #include <color_pars_fragment>
    #include <fog_pars_fragment>
    void main() {
      #ifdef VEIL
      float vz = -vP.z, hz = -hero.z; if (vz < hz - 1.2 && distance(vP.xy * hz / vz, hero.xy) < 2.5) discard;
      #endif
      gl_FragColor = vec4(vColor.rgb * vec3(.22, .14, .19) * inkL, 1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      #include <fog_fragment>
    }` });
const INK = inkMat({}, { OWN_N: 1 }), INK_TRUNK = inkMat({}, { OWN_N: 1, VEIL: 1 }), INK_LEAF = inkMat({}, { VEIL: 1, SWAY: '.02' }), INK_SKIN = inkMat({ skinning: true });
const inks = [INK, INK_TRUNK, INK_LEAF, INK_SKIN];
// 먹선을 자식으로 달아 준다
function inked(m, mat = INK) { const k = new THREE.Mesh(m.geometry, mat); k.isInk = true; k.raycast = () => { }; m.add(k); m.ink = k; return m; }
const MAT = patch(phong()), MAT_IN = patch(phong(), { dry: 1 }), TRUNK = patch(phong(), { veil: 1 });
const canvasTex = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; };
const leafTex = canvasTex(128, (g, n) => { const r = rng(9); g.fillStyle = '#ececec'; g.beginPath(); g.arc(n / 2, n / 2, 20, 0, 7); g.fill(); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 40, v = 214 + i * 1.5; g.save(); g.translate(n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d); g.rotate(a + (r() - .5)); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(0, 0, 18, 10.5, 0, 0, 7); g.fill(); g.restore(); } });
const LEAF = patch(phong({ map: leafTex, alphaTest: .5, side: THREE.DoubleSide, gradientMap: RAMP_SOFT }), { sway: .02, soft: 1, veil: 1 }), LEAF_D = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex, alphaTest: .5 });
const BLADE = patch(phong({ side: THREE.DoubleSide, specular: 0 }), { sway: .22, soft: 1 }), FROND = patch(phong({ side: THREE.DoubleSide }), { sway: .02, veil: 1 });
// 잎 뭉치: 둥근 덩어리를 겹쳐 속을 채우고, 가장자리에 잎 그림판을 흩는다. 빛은 뭉치 전체가 둥글게 받는다
function foliage(blobs, lo, hi, seed = 5) {
  const P = [], C = [], N = [], U = [], KP = [], KN = [], KC = [], r = rng(seed), A = lin(lo), B = lin(hi), ys = blobs.map(b => b[1]), y0 = Math.min(...ys) - .5, y1 = Math.max(...ys) + .6, v = new THREE.Vector3(), e = new THREE.Euler(), m = new THREE.Matrix4();
  const tone = (py, h, j) => mix3(A, B, clamp(clamp((py - y0) / (y1 - y0), 0, 1) * .78 + (h + 1) * .13 + j, 0, 1)), ico = new THREE.IcosahedronGeometry(1, 1), ip = ico.attributes.position;
  for (const [x, y, z, rx, ry, n, size] of blobs) {
    const clumps = [[0, 0, 0, 1]]; for (let i = 0, k = Math.round(4 + rx * 5); i < k; i++) { const a = i * 2.4 + r() * .6, h = lerp(-.45, .95, (i + .5) / k), w = Math.sqrt(1 - h * h), d = .68; clumps.push([Math.cos(a) * w * d, h * d, Math.sin(a) * w * d, .4 + r() * .17]); }
    for (const [cx, cy, cz, k] of clumps) { const j = (r() - .5) * .12; for (let i = 0; i < ip.count; i++) {
      const a = ip.getX(i), b = ip.getY(i), c = ip.getZ(i), w = k * (k === 1 ? .86 : 1) * (.94 + hash(a * 3 + cx, c * 3 + b + cz) * .12), px = x + (cx + a * w) * rx, py = y + (cy + b * w) * ry, pz = z + (cz + c * w) * rx; let u = a * .6 + cx, q = b * .6 + cy + .25, t = c * .6 + cz; const l = Math.hypot(u, q, t) || 1;
      P.push(px, py, pz); N.push(u / l, q / l, t / l); C.push(...tone(py, q / l, j)); U.push(.5, .5); KP.push(px, py, pz); KN.push(a, b, c); KC.push(...tone(py, q / l, j)); } }
    for (let i = 0; i < n * .8; i++) {
      const u = r() * 2 - .8, a = r() * 6.28, h = clamp(u, -.75, 1), w = Math.sqrt(1 - h * h), k = .86 + r() * .2, px = x + Math.cos(a) * w * rx * k, py = y + h * ry * k, pz = z + Math.sin(a) * w * rx * k, no = [Math.cos(a) * w, h * .8 + .45, Math.sin(a) * w], c = tone(py, h, (r() - .5) * .16), sz = size * .82;
      m.makeRotationFromEuler(e.set(-1.2 + r() * .9, a + r(), r() * 6.28, 'YXZ'));
      for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { v.set(s * sz, t * sz, 0).applyMatrix4(m); P.push(px + v.x, py + v.y, pz + v.z); N.push(...no); C.push(...c); U.push((s + 1) / 2, (t + 1) / 2); }
    }
  }
  const make = l => { const g = new THREE.BufferGeometry(); for (const [k, d, n] of l) g.setAttribute(k, new THREE.Float32BufferAttribute(d, n)); return g; };
  const g = make([['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]); g.core = make([['position', KP, 3], ['normal', KN, 3], ['color', KC, 3]]); return g;
}
const mesh = (parts, shadow = true) => { const m = new THREE.Mesh(merge(parts), MAT); m.castShadow = shadow; m.receiveShadow = true; return inked(m); };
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
    const v = .9 + fbm(x * .07, z * .07) * .26; c = c.map(t => t / n * v); c = mix3(c, rock, smooth(.9, .74, nm.getY(o)) * .8); if (red && y > 3.4) c = mix3(c, band, smooth(.35, .8, Math.sin(y * 4.2 + fbm(x * .1, z * .1) * 3)) * .55); c = mix3(c, wet, smooth(.75, .15, y) * smooth(-1, .1, y) * .55); groundCol.set(c, o * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(groundCol, 3));
  // 물감을 얹은 듯한 넓은 얼룩 두 겹
  const tex = canvasTex(512, (q, n) => { q.fillStyle = '#e2e2e2'; q.fillRect(0, 0, n, n); const r = rng(31); const dab = (cnt, a0, a1, col) => { for (let i = 0; i < cnt; i++) { q.fillStyle = col; const x = r() * n, y = r() * n, a = a0 + r() * a1, t = r() * 3, w = [...Array(9)].map((_, k) => a * (.78 + hash(i, k + a0) * .4)); for (const dx of [0, -n, n]) for (const dy of [0, -n, n]) { q.beginPath(); for (let k = 0; k <= 9; k++) { const A = k / 9 * 6.283 + t, B = (k - .5) / 9 * 6.283 + t, u = w[k % 9], m = (u + w[(k + 8) % 9]) / 1.75; k ? q.quadraticCurveTo(x + dx + Math.cos(B) * m, y + dy + Math.sin(B) * m * .8, x + dx + Math.cos(A) * u, y + dy + Math.sin(A) * u * .8) : q.moveTo(x + dx + Math.cos(A) * u, y + dy + Math.sin(A) * u * .8); } q.fill(); } } }; dab(26, 26, 46, '#d6d6d6'); dab(30, 18, 40, '#eeeeee'); dab(70, 3, 7, '#d6d6d6'); dab(60, 2, 5, '#ffffff'); });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(15 * SIZE / 230, 15 * SIZE / 230);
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

// ---- 생물 모델. 앞은 +z. models.js에 빚어 둔 겉면을 뼈대로 움직인다(만드는 법: tests/sculpt)
const eye = (x, y, z, r, iris = 0x15211f) => [s(r, iris, x, y, z), s(r * .36, 0xffffff, x * 1.06, y + r * .5, z + r * .62)];
const limb = (x, y, z, k, h, c, foot) => ({ p: [x, y, z], m: [L(c, [[0, .12, 0, k * .5, k * .6], [0, -.02, 0, k, k * 1.3], [0, -h * .42, k * .55, k * .72, k * .8], [0, -h * .66, -k * .15, k * .46, k * .46], [0, -h * .93, 0, k * .46, k * .5], [0, -h - .02, k * .1, k * .3, k * .3]], { seg: 10 }), L([foot, foot, foot], [[0, -h, -k * .75, .01, .01], [0, -h + k * .16, -k * .2, k * .62, k * .3], [0, -h + k * .1, k * .7, k * .72, k * .22], [0, -h, k * 1.35, .02, .01]], { seg: 8 })] });
const plume = (x, y, z, len, w, c1, c2, rx, ry, rz) => ({ ...F(c1, c2, [[0, 0, 0, 0, 0, 0], [0, .02, len * .3, w, 0, len * .35], [0, .03, len * .7, w * .9, 0, len * .8], [0, 0, len, 0, 0, len * 1.02]]), p: [x, y, z], r: [rx, ry, rz], o: 'YXZ' });
const plume2 = (...a) => { const q = plume(...a); return [q, { ...q, pts: q.pts.map(p => [p[0], p[1], p[2], -p[3], p[4], p[5]]) }]; };
const modelGeo = {};
// 담아 둔 글자를 지오메트리로 푼다: 자리, 면, 법선, 색, 뼈 두 개와 무게
function unpack(k) {
  if (modelGeo[k]) return modelGeo[k]; const m = MODELS[k], s = atob(m.d), n = m.n, t = m.t, u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); const q = new Uint16Array(u.buffer, 0, n * 3), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), J = new Uint8Array(n * 4), W = new Float32Array(n * 4), at = n * 6 + t * 2, sg = new Int8Array(u.buffer);
  for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) { P[i * 3 + a] = m.lo[a] + q[a * n + i] / 65535 * (m.hi[a] - m.lo[a]); N[i * 3 + a] = sg[at + a * n + i] / 127; const c = u[at + (3 + a) * n + i]; C[i * 3 + a] = m.reg ? c : (c / 255) ** 2; } J[i * 4] = u[at + 6 * n + i]; J[i * 4 + 1] = u[at + 7 * n + i]; W[i * 4 + 1] = u[at + 8 * n + i] / 255; W[i * 4] = 1 - W[i * 4 + 1]; }
  const g = new THREE.BufferGeometry(), set = (a, d, c) => g.setAttribute(a, new THREE.BufferAttribute(d, c)); set('position', P, 3); set('normal', N, 3); set('color', C, 3); set('skinIndex', J, 4); set('skinWeight', W, 4); g.setIndex(new THREE.BufferAttribute(new Uint16Array(u.buffer.slice(n * 6, n * 6 + t * 2)), 1));
  g.computeBoundingSphere(); g.boundingSphere.radius *= 1.15; g.meta = m; return modelGeo[k] = g;
}
const BEAST_SKIN = patch(phong({ skinning: true, side: THREE.DoubleSide }), {});
function makeBeast(k) {
  const geo = unpack(k), M = geo.meta, g = new THREE.Group(), B = [], bone = (i, up, x, y, z) => { const o = B[i] = new THREE.Bone(); o.position.set(x, y, z); up.add(o); return o; };
  g.body = bone(0, g, 0, 0, 0); g.head = bone(1, g, 0, ...M.hd); g.hy = M.hd[0]; const T = M.tl || [0, 0], T2 = M.t2 || T; g.tail = bone(2, g, 0, ...T); g.tail2 = bone(3, g.tail, 0, T2[0] - T[0], T2[1] - T[1]); g.ty = T[0];
  g.legs = []; g.shin = []; M.lg.forEach(([x, y, z, ky, kz], i) => { g.legs[i] = bone(4 + i * 2, g, x, y, z); g.shin[i] = bone(5 + i * 2, g.legs[i], 0, ky - y, kz - z); });
  g.updateMatrixWorld(true); const m = g.skin = new THREE.SkinnedMesh(geo, BEAST_SKIN); m.castShadow = m.receiveShadow = true; g.add(m); const sk = new THREE.Skeleton(B); m.bind(sk, new THREE.Matrix4()); const ink = m.ink = new THREE.SkinnedMesh(geo, INK_SKIN); ink.isInk = true; g.add(ink); ink.bind(sk, new THREE.Matrix4());
  g.scale.setScalar(BEASTS[k].size); return g;
}
// 걸음: 다리를 내딛는 동안 무릎을 굽힌다. 네발짐승은 대각선 다리가 함께 움직인다
const lureAt = (o, g) => { const p = g.skin.geometry.meta.lure; o.position.set(p[0], p[1] - g.head.position.y, p[2] - g.head.position.z); }; // 이마의 등불 자리
function treadLegs(g, p, w) { const n = g.legs.length; g.legs.forEach((l, i) => { const a = p + (n > 4 ? (i % 2 + (i > 2)) * 3.14 + i * .3 : n > 2 ? [0, 3.14, 3.14, 0][i] : i * 3.14); l.rotation.x = Math.sin(a) * w; g.shin[i].rotation.x = Math.max(0, -Math.cos(a)) * w * 1.25; }); }
function bobBody(g, y) { g.body.position.y = y; g.head.position.y = g.hy + y; g.tail.position.y = g.ty + y; }
// 걷기·숨쉬기 자세
function pose(g, t, move) {
  if (g.arms) return poseHuman(g, t, move); // 사람은 human.js
  treadLegs(g, t * 9, .65 * move); bobBody(g, Math.abs(Math.sin(t * 9)) * .06 * move + Math.sin(t * 2) * .012);
  g.tail.rotation.y = Math.sin(t * 2.2) * .22 + Math.sin(t * 9) * .1 * move; g.tail2.rotation.y = Math.sin(t * 2.2 - .8) * .26 + Math.sin(t * 9 - .8) * .14 * move; g.head.rotation.x = Math.sin(t * 1.7) * .05 + Math.sin(t * 18) * .02 * move;
}
