// 게임 규칙과 화면 진행
const DAY = 480, SAVE_KEY = 'gwangyaro.save.v1';
const $ = id => document.getElementById(id);
const touch = matchMedia('(pointer:coarse)').matches, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const dist = (a, o) => Math.hypot(a.x - o.x, a.z - o.z);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- 화면 준비
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true });
let ratio = Math.min(devicePixelRatio || 1, touch ? 1.75 : 2);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9fdcdc); scene.fog = new THREE.Fog(0x9fdcdc, 48, 105);
const cam = new THREE.PerspectiveCamera(36, 1, 1, 240);
const hemi = new THREE.HemisphereLight(0xffffff, 0xa98fb4, .7), sun = new THREE.DirectionalLight(0xffffff, .8);
renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 1.2;
sun.castShadow = true; sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 110 });
scene.add(hemi, sun, sun.target);
const lamps = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xff9a48, 0, 15, 1.6); scene.add(l); return l; });
const water = makeWater(); scene.add(makeGround(), water);
const BLADE_N = patch(phong({ side: THREE.DoubleSide }), { sway: .07 });
const glowTex = canvasTex(64, (g, n) => { const q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); });
const glow = (col, size, op = .8) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); s.op = op; return s; };
const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { lo: { value: new THREE.Color() }, hi: { value: new THREE.Color() }, sunC: { value: new THREE.Color() } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 lo,hi,sunC;varying vec3 d;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(lo,hi,smoothstep(0.,.42,y));float s=max(0.,dot(v,normalize(vec3(.42,.16,-1.))));c+=sunC*(pow(s,9.)*.35+pow(s,500.)*2.5);vec2 q=vec2(atan(v.x,-v.z)*3.2,v.y*13.);float k=n(q)*.55+n(q*2.3)*.3+n(q*5.1)*.15;c=mix(c,mix(vec3(1.),sunC,.35)*(.55+lo*.5),smoothstep(.5,.72,k)*smoothstep(.05,.16,y)*smoothstep(.6,.25,y)*.8);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' })); scene.add(sky);
function resize() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---- 채집물 (종류마다 InstancedMesh 하나)
const nodes = scatter(), nodeMesh = {}, cells = new Map(), cellKey = (x, z) => Math.floor(x / 5) + ',' + Math.floor(z / 5);
const mat4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eul = new THREE.Euler();
for (const k in NODES) {
  const list = nodes.filter(n => n.k === k), M = NODE_M[k], parts = [[M.m && merge(M.m, NODE_AO[k]), TREES.includes(k) ? TRUNK : MAT], [M.film && merge(M.film), k === 'palm' ? FROND : BLADE_N], [M.leaf && M.leaf(), LEAF]].filter(p => p[0]);
  nodeMesh[k] = parts.map(([g, mt]) => { const m = new THREE.InstancedMesh(g, mt, list.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; if (mt === LEAF) m.customDepthMaterial = LEAF_D; scene.add(m); return m; }); // 먹선은 같은 자리 값을 함께 쓴다
  parts.forEach(([g, mt], i) => { if (mt === BLADE_N || mt === FROND) return; const m = new THREE.InstancedMesh(mt === LEAF ? g.core : g, mt === LEAF ? INK_LEAF : mt === TRUNK ? INK_TRUNK : INK, 0); m.instanceMatrix = nodeMesh[k][i].instanceMatrix; m.frustumCulled = false; m.isInk = true; scene.add(m); nodeMesh[k].push(m); }); list.forEach(n => { n.i = -1; });
}
for (const n of nodes) { n.L = landAt(n.x); const k = cellKey(n.x, n.z); cells.has(k) ? cells.get(k).push(n) : cells.set(k, [n]); }
// 가까운 채집물만 올려 그린다. 멀어지면 자리를 내준다
const VIEW = 40; let nodeAt = null, nodeZoom = 0, nodeCull = true; const nodeEye = new THREE.PerspectiveCamera(), nodeFr = new THREE.Frustum(), nodeBall = new THREE.Sphere();
const camZoom = () => zoom * (cam.aspect < .8 ? 1.18 : 1) * (1 + .3 * sailZoom) * (1 + .4 * giantZoom);
function refreshNodes(x, z) {
  // 화면 밖의 채집물은 자리만 비워 둔다(cut). 4만큼 움직이거나 화면을 당기고 밀면 다시 고른다
  const cull = nodeCull && playing; if (cull) { nodeZoom = camZoom() * (1 + cam.aspect); const zf = camZoom(); nodeEye.position.set(x, camAt.y + 21 * zf, z + 18.5 * zf); nodeEye.lookAt(x, camAt.y, z - .5); nodeEye.updateMatrixWorld(); nodeEye.matrixWorldInverse.copy(nodeEye.matrixWorld).invert(); nodeFr.setFromProjectionMatrix(mat4.multiplyMatrices(cam.projectionMatrix, nodeEye.matrixWorldInverse)); }
  nodeAt = { x, z }; const used = {}, L = landAt(x), P = joined && !pl.under ? ringOf(x, z, L) : null; for (const k in nodeMesh) used[k] = 0; for (const n of nodes) n.i = -1;
  for (const n of nodes) if (n.hp > 0) { let dx = n.x - x, dz = n.z - z; n.ox = n.oz = 0; if (P && n.L !== L) { const p = ringOf(n.x, n.z, n.L); dx = p.x - P.x; dz = p.z - P.z; n.ox = x + dx - n.x; n.oz = z + dz - n.z; } if (Math.abs(dx) < VIEW && dz < 22 && -dz < VIEW + 14) { nodeBall.center.set(n.x + n.ox, n.y + 2.5, n.z + n.oz); nodeBall.radius = 9.5; if (n.cut = cull && !nodeFr.intersectsSphere(nodeBall)) continue; n.i = used[n.k]++; drawNode(n); } }
  for (const k in nodeMesh) for (const m of nodeMesh[k]) { m.count = used[k]; m.instanceMatrix.needsUpdate = true; }
}
function drawNode(n, shake = 0) {
  if (n.i < 0) { if (n.hp > 0 && !n.cut) nodeAt = null; return; }
  const v = n.hp > 0 ? n.sc * (n.grow ?? 1) : 0;
  mat4.compose(V3(n.x + (n.ox || 0), n.y - .05, n.z + (n.oz || 0)), qt.setFromEuler(eul.set(shake, n.ry, shake * .6)), V3(v, v, v));
  for (const m of nodeMesh[n.k]) if (!m.isInk) { m.setMatrixAt(n.i, mat4); m.instanceMatrix.needsUpdate = true; }
}
function nearNodes(x, z, r) { const out = []; for (let i = Math.floor((x - r) / 5); i <= (x + r) / 5; i++) for (let j = Math.floor((z - r) / 5); j <= (z + r) / 5; j++) for (const n of cells.get(i + ',' + j) || []) if (n.hp > 0 && Math.hypot(n.x - x, n.z - z) < r) out.push(n); return out; }
const lawn = [], turf = []; let lite = false;
// ---- 풀밭과 장식: 구역(20m)마다 묶어 보이는 곳만 그린다
function growLawn(ox, seed, rule, span = 184) {
  const r = rng(seed), CH = 20, chunks = new Map(), tuft = merge(bladeSet(9, .42, .3, 0xffffff, 0xffffff, .03)), P = tuft.attributes.position, N = tuft.attributes.normal, C = tuft.attributes.color, geo = Object.fromEntries(Object.keys(DECOR).map(k => [k, merge(DECOR[k])]));
  for (let i = 0; i < P.count; i++) { N.setXYZ(i, 0, 1, 0); const v = .62 + P.getY(i) * 1.7; C.setXYZ(i, v * 1.04, v, v * .72); } geo.tuft = tuft; for (const k in geo) geo[k].boundingSphere = new THREE.Sphere(V3(0, 2, 0), 18);
  const put = (k, x, z, h, sc) => { const cx = Math.floor(x / CH), cz = Math.floor(z / CH), id = `${k},${cx},${cz}`; if (!chunks.has(id)) chunks.set(id, { k, x: (cx + .5) * CH, z: (cz + .5) * CH, l: [] }); chunks.get(id).l.push([x, h, z, sc, r() * 6.28]); };
  for (let i = 0; i < (touch ? 17000 : 30000) * (span / 184) ** 2; i++) { const x = (r() - .5) * span + ox, z = (r() - .5) * span, h = height(x, z); if (h < .9) continue; const b = biome(x, z, h), q = r(), patchy = noise(x * .16, z * .16);
    rule(b, q, patchy, (k, sc) => put(k, x, z, h, sc), r, x, z); }
  const col = new THREE.Color(); for (const { k, x: cx, z: cz, l } of chunks.values()) { const m = new THREE.InstancedMesh(geo[k], k === 'tuft' ? BLADE : k === 'fern' ? BLADE_N : MAT, l.length); m.position.set(cx, 0, cz); m.frustumCulled = true; /* InstancedMesh는 기본이 false다 */ m.receiveShadow = true; m.castShadow = k === 'spike'; l.forEach(([x, h, z, v, a], i) => { m.setMatrixAt(i, mat4.compose(V3(x - cx, h - .03, z - cz), qt.setFromEuler(eul.set(0, a, 0)), V3(v, v, v))); if (k === 'tuft') { const g = groundAtCol(x, z); m.setColorAt(i, col.setRGB(g[0] * 1.12, g[1] * 1.12, g[2])); } }); if (k === 'tuft') { m.full = l.length; if (lite) m.count = Math.ceil(m.full * .4); lawn.push(m); } turf.push({ m, l, x: cx, z: cz }); scene.add(m); }
}
growLawn(0, 77, (b, q, patchy, put, r, x, z) => {
  if (b === 'field') { if (q < .75 * smooth(.2, .55, patchy) + .12) put('tuft', .75 + r() * .75); else if (q > .975) put(noise(x * .07, z * .07 + 50) > .5 ? 'flower' : 'poppy', .8 + r() * .5); }
  else if (b === 'wood') { if (q < .3) put('tuft', .7 + r() * .5); else if (q > .955) put('fern', .8 + r() * .7); else if (q > .945) put('shroom', .8 + r() * .6); } else if (b === 'ash' && q < .022) put('spike', .7 + r() * .7); else if ((b === 'hill' || b === 'shore') && q < .13) put('tuft', .6 + r() * .5);
});
// 그래픽 품질: 가볍게 하면 그림자와 풀을 줄이고 해상도를 낮춘다
const ratio0 = ratio;
function setLite(v, keep) { lite = v; ratio = v ? 1 : ratio0; sun.castShadow = !v; for (const m of inks) m.visible = !v; for (const m of lawn) m.count = v ? Math.ceil(m.full * .4) : m.full; resize(); if (keep) try { localStorage.setItem('gwangyaro.gfx', v ? 'lite' : 'full'); } catch { } }
let gfxSet = null; try { gfxSet = localStorage.getItem('gwangyaro.gfx'); } catch { } if (gfxSet === 'lite') setLite(true);
// 떠다니는 꽃가루, 밤에는 반딧불
const motes = (() => { const n = 70, g = new THREE.BufferGeometry(), r = rng(5); g.setAttribute('position', new THREE.Float32BufferAttribute([...Array(n * 3)].map(() => r()), 3)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: FX.time, at: { value: V3(0, 0, 0) }, col: { value: new THREE.Color() }, px: { value: 1 } }, vertexShader: 'uniform float time,px;uniform vec3 at;varying float a;void main(){vec3 p=position*vec3(34.,5.,30.)+vec3(sin(time*.5+position.x*40.)*1.4+time*.35,sin(time*.7+position.z*30.)*.6,cos(time*.4+position.y*50.)*1.2);p.xz=mod(p.xz-at.xz,vec2(34.,30.))+at.xz-vec2(17.,17.);p.y+=at.y+.4;a=.35+.65*pow(.5+.5*sin(time*1.8+position.x*90.),2.);vec4 v=viewMatrix*vec4(p,1.);gl_PointSize=px*110./-v.z;gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform vec3 col;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(col,smoothstep(.5,0.,d)*a);\n#include <encodings_fragment>\n}' })); m.frustumCulled = false; scene.add(m); return m; })();

// ---- 상태
let S, playing = false, paused = false, clock = 0;
const spawn = (() => { let z = 100; while (height(4, z) < .8) z -= .5; return { x: 4, z: z - 2 }; })();
const fresh = () => ({ v: 1, x: spawn.x, z: spawn.z, hp: 100, food: 80, sta: 100, warm: 100, t: 40, inv: { berry: 3 }, stock: {}, dur: {}, gear: {}, up: {}, weapon: '', sk: Object.fromEntries(Object.keys(SKILLS).map(k => [k, { l: 1, x: 0 }])),
  blds: [], folk: [], nodes: {}, q: 0, qc: 0, lit: 0, pets: [], pet: -1, bossBack: 0, prod: 0, come: 0, bid: 1, seen: {}, savedAt: 0 });
const hour = () => (6 + S.t / DAY * 24) % 24, isNight = () => { const h = hour(); return h >= 19.5 || h < 5; }, dayNo = () => Math.floor((S.t / DAY * 24 + 6) / 24) + 1;
const lv = k => S.sk[k].l;
function xp(k, n) { const s = S.sk[k]; s.x += n; const need = 20 + s.l * 22; if (s.x >= need && s.l < 10) { s.x -= need; s.l++; toast(`${SKILLS[k]} 숙련(skill)이 ${s.l}레벨이 되었습니다`, 1); sfx('level'); } }

// ---- 소지품
const fishIds = Object.keys(ITEMS).filter(k => ITEMS[k].fish);
const storeNear = () => HOME.places('store').some(b => dist(b, pl) < 22);
const cap = () => 60 + (S.gear.basket ? 50 : 0) + petCap(), weight = () => Object.entries(S.inv).reduce((a, [k, n]) => a + ITEMS[k].w * n, 0);
function has(id) { const one = k => (S.inv[k] || 0) + (storeNear() ? S.stock[k] || 0 : 0); return id === '@fish' ? fishIds.reduce((a, k) => a + one(k), 0) : one(id); }
function pay(need) { for (let [id, n] of Object.entries(need)) for (const k of id === '@fish' ? fishIds : [id]) for (const bag of [S.inv, S.stock]) {
  if (bag === S.stock && !storeNear()) continue; const d = Math.min(n, bag[k] || 0); if (d) { bag[k] -= d; n -= d; if (!bag[k]) delete bag[k]; } } }
const can = need => Object.entries(need).every(([k, n]) => has(k) >= n);
const itemName = k => k === '@fish' ? '물고기' : ITEMS[k].n;
function give(id, n = 1, quiet) {
  if (weight() + ITEMS[id].w * n > cap()) { if (storeNear()) { S.stock[id] = (S.stock[id] || 0) + n; pop(`+${n} ${ITEMS[id].n} (창고)`); quest('get', id, n); return true; } pop('가방이 가득 찼습니다', 1); return false; }
  S.inv[id] = (S.inv[id] || 0) + n; if (!quiet) pop(`+${n} ${ITEMS[id].n}`); quest('get', id, n); dirty = true; return true;
}
function eat(id) {
  const it = ITEMS[id]; if (!S.inv[id] || !(it.food || it.heal)) return; if (it.food && S.food > 97 && !(it.heal && S.hp < 100)) return pop('배가 부릅니다');
  S.inv[id]--; if (!S.inv[id]) delete S.inv[id];
  S.food = Math.min(100, S.food + (it.food || 0)); S.hp = Math.min(100, S.hp + (it.heal || 0)); S.warm = Math.min(100, S.warm + (it.warm || 0));
  if (it.cure) S.tox = Math.max(0, (S.tox || 0) - it.cure); if (it.sick) { S.hp = Math.max(1, S.hp - 6); pop('날고기라 배가 아픕니다', 1); } else pop(it.food ? `포만감 +${it.food}` : `체력 +${it.heal}`); sfx('eat'); dirty = true;
}
function quickEat() { const best = ['grilled', 'grillfish', 'melonsoup', 'stew', 'melon', 'berry'].find(k => S.inv[k]); best ? eat(best) : pop('먹을 것이 없습니다', 1); }
function wear(id, n = 1) { S.dur[id] -= n; if (S.dur[id] <= 0) { delete S.dur[id]; toast(`${ITEMS[id].n}이(가) 부서졌습니다. 다시 만들어 주세요`); if (S.weapon === id) S.weapon = weapons()[0] || ''; hold(); } dirty = true; }
const weapons = () => ['nightspear', 'maul', 'glaive', 'tidespear', 'spear2', 'club', 'spear', 'blade', 'bow', 'axe', ''].filter(k => !k || S.dur[k] > 0); // 센 것부터
function equip(k) { if (k && !(S.dur[k] > 0)) return; S.weapon = k; pop(k ? `${ITEMS[k].n}을(를) 들었습니다` : '맨손입니다'); if (k === 'bow' && !(S.inv.arrow > 0)) toast('화살이 없습니다. 작업대에서 화살을 만들어 주세요'); sfx('pick'); hold(); dirty = true; }
function nextWeapon() { const w = ARMS.filter(k => !k || S.dur[k] > 0); equip(w[(w.indexOf(S.weapon) + 1) % w.length]); }
const stationNear = k => HOME.places(k).some(b => dist(b, pl) < 7) || k === 'fire' && HOME.places('brazier').some(b => dist(b, pl) < 7);
function craftBlock(r) {
  if (r.lv && lv(r.lv[0]) < r.lv[1]) return `${SKILLS[r.lv[0]]} ${r.lv[1]}레벨 필요`;
  if (r.st && !stationNear(r.st)) return `${STATIONS[r.st]} 근처 필요`;
  const it = ITEMS[r.id]; if (it.gear && S.gear[r.id]) return '이미 착용 중'; if (it.tool && S.dur[r.id] > it.dur * .6) return '아직 튼튼함';
  if (!can(r.need)) return '재료 부족'; return '';
}
function craft(r) {
  if (craftBlock(r)) return; pay(r.need); const it = ITEMS[r.id], n = r.n || 1;
  if (it.gear) S.gear[r.id] = 1; else if (it.tool) { S.dur[r.id] = maxDur(r.id); if (it.dmg && it.dmg > (ITEMS[S.weapon]?.dmg || 0)) S.weapon = r.id; hold(); } else give(r.id, n, 1);
  if (it.gear || it.tool) pop(`${it.n} 완성`); else pop(`+${n} ${it.n}`);
  quest('make', r.id, 1); xp('craft', 5 + (r.st ? 3 : 0)); sfx('craft'); dirty = true;
}

// ---- 목표
const pop4 = () => S.folk.length;
function questNow() { const q = QUESTS[S.q]; if (!q || S.q > 18 && !S.lit) return null; let n = S.qc; if (q.t === 'up') n = upBest(); if (q.t === 'build') n = HOME.done(q.k) ? 1 : 0; if (q.t === 'pop') n = pop4(); if (EAST_QUEST[q.t]) n = EAST_QUEST[q.t](q) ? 1 : 0; if (q.t === 'pet') n = Math.max(n, S.pets.length); if (q.t === 'make' && (S.dur[q.k] > 0 || S.gear[q.k])) n = 1; return { ...q, n: Math.min(n, q.c) }; }
function quest(t, k, n) { const q = QUESTS[S.q]; if (q && q.t === t && (q.k === '*' || q.k === k)) S.qc += n; dirty = true; }
function questStep() { const q = questNow(); if (q && q.n >= q.c) { S.q++; S.qc = 0; const nx = QUESTS[S.q]; if (nx?.t === 'get') S.qc = S.inv[nx.k] || 0; toast(`목표 달성: ${q.x}`, 1); sfx('quest'); dirty = true; } }

// ---- 주인공
const pl = { x: 0, z: 0, lv: 0, climb: null, dir: 0, mv: 0, vx: 0, vz: 0, goal: null, act: null, swing: 0, roll: 0, hurt: 0, cd: 0, mesh: makeHuman(0x1f9e9a, 0x4a2c22, undefined, undefined, { hero: 1, fine: touch ? 1 : 2 }) };
pl.back = mesh(ITEMS.basket.m); pl.back.position.set(0, .14, -.38); pl.back.scale.set(.56, .6, .46); pl.back.visible = false; pl.mesh.chest.add(pl.back);
pl.torch = mesh(ITEMS.torch.m); pl.torch.scale.setScalar(.65); pl.torch.position.set(0, -.27, .25); pl.torch.rotation.x = 1.35; pl.torch.visible = false; pl.mesh.fore[0].add(pl.torch); // 횃불은 왼손에 든다
scene.add(pl.mesh);
const held = {}; let heldNow;
function show(id) { if (heldNow === id) return; heldNow = id; for (const k in held) held[k].visible = false; if (!id) return; if (!held[id]) { held[id] = mesh(ITEMS[id].m); held[id].scale.setScalar(.72); held[id].position.y = id === 'spear' || id === 'spear2' ? .35 : id === 'bow' ? 0 : .4; pl.mesh.hand.add(held[id]); } held[id].visible = true; }
function hold() { pl.back.visible = !!S.gear.basket; const a = pl.act; show(fish ? 'rod' : a?.type === 'dig' ? 'pick' : a?.type === 'gather' && NODES[a.n.k].tool && S.dur[NODES[a.n.k].tool] > 0 ? NODES[a.n.k].tool : S.weapon); pl.torch.visible = isNight() && S.dur.torch > 0 && !fish; }

// ---- 생물
const beasts = [];
const REGION = { crab: ['beach'], neck: ['field'], slate: ['field', 'shore', 'wood'], quill: ['wood', 'ash'], swell: ['ash'], horn: ['hill', 'field'], ...EAST_REGION };
function place(e) {
  const roam = BEAST_LAND[e.k] === 5 ? 270 : 180;
  for (let i = 0; i < 500; i++) { const x = e.k === 'swell' ? ASH.x : (Math.random() - .5) * roam + landX(e.k), z = e.k === 'swell' ? ASH.z : (Math.random() - .5) * roam;
    if ((e.k === 'swell' || REGION[e.k].includes(biome(x, z))) && (!S || Math.hypot(x - pl.x, z - pl.z) > 26) && Math.hypot(x - spawn.x, z - spawn.z) > (e.k === 'crab' || e.k === 'neck' ? 6 : 34) && !(S && S.blds.some(b => Math.hypot(b.x - x, b.z - z) < 16))) { e.x = e.hx = x; e.z = e.hz = z; break; } }
  Object.assign(e, { hp: BEASTS[e.k].hp, dead: 0, st: 'idle', t: Math.random() * 3, dir: Math.random() * 6.28, mv: 0, mad: 0, gone: 0, hurt: 0 }); e.mesh.visible = true; e.mesh.rotation.z = 0;
}
for (const k in BEASTS) for (let i = 0; i < BEASTS[k].count; i++) { const e = { kind: 'beast', k, mesh: makeBeast(k) }; scene.add(e.mesh); beasts.push(e); if (k === 'neck') { e.halo = glow(0xffe08a, 1.3, .8); lureAt(e.halo, e.mesh); e.mesh.head.add(e.halo); } }
for (const e of beasts) if (e.k === 'horn') e.mesh.head.add(hornSail());
setTimeout(() => { for (const e of beasts) if (e.halo) glows.add(e.halo); });
const ringGeo = new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), discGeo = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
const warn = [0, 1, 2, 3].map(() => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xff4a35, transparent: true, opacity: .85, depthTest: false }), f = new THREE.Mesh(discGeo, m.clone()); f.material.opacity = .35; g.add(new THREE.Mesh(ringGeo, m), f); g.f = f; g.visible = false; g.renderOrder = 5; scene.add(g); return g; });
const marker = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthTest: false })); marker.visible = false; scene.add(marker);

function hitBeast(e, dmg, w) {
  const cr = w != null && critRoll(w); if (e.dead) return; dmg = Math.round(dmg * (cr ? CRIT : 1) * (.9 + Math.random() * .2)); if (PETS[e.k]?.weak && e.hp > BEASTS[e.k].hp * PETS[e.k].weak && S.inv.meat > 0) dmg = Math.min(dmg, Math.ceil(e.hp - BEASTS[e.k].hp * PETS[e.k].weak * .6)); /* 고기를 지녔으면 길들일 틈을 남긴다 */ e.hp -= dmg; e.hurt = .2; e.mad = 14; floatAt(e, cr ? `급소 ${dmg}` : dmg, cr ? 'crit' : 'dmg'); sfx('hit'); burst(e.x, height(e.x, e.z) + 1, e.z, 0xffe3c2);
  for (const o of beasts) if (o.k === e.k && o !== e && dist(o, e) < 9 && BEASTS[e.k].ai !== 'flee') o.mad = 10;
  if (e.hp <= 0) { e.dead = 1; e.t = 100; e.st = 'dead'; xp('hunt', BEASTS[e.k].xp); quest('kill', e.k, 1); if (e.k === 'gloom') { S.gloomBack = S.t + DAY * 3; toast('늪그늘을 쓰러뜨렸습니다! 손질해서 별조각을 얻으세요', 1); } if (e.k === 'crest') { S.crestBack = S.t + DAY * 3; toast('불벼슬을 쓰러뜨렸습니다! 손질해서 별조각을 얻으세요', 1); } if (e.k === 'mount') { S.mountBack = S.t + DAY * 3; toast('흔들뫼를 쓰러뜨렸습니다! 손질해서 별조각을 얻으세요', 1); } if (e.k === 'maw') { S.mawBack = S.t + DAY * 3; toast('밀물아귀를 쓰러뜨렸습니다! 손질해서 별조각을 얻으세요', 1); } if (e.k === 'swell') { S.bossBack = S.t + DAY * 2; toast('큰너울을 쓰러뜨렸습니다! 손질해서 물때석을 얻으세요', 1); } if (pl.goal?.e === e) pl.goal = { type: 'use', e }; }
  if (w != null) struck(e, w, cr);
}
function attack(auto) {
  if (pl.cd > 0 && !auto) pl.next = clock + .5; if (pl.cd > 0 || fish || sail || pl.roll > 0 || pl.climb) return; pl.next = 0; if (pl.lv > 0 || pl.perch) { pl.goal = null; return pop(pl.under ? '굴 안은 안전합니다' : pl.perch ? '싸우려면 아래로 내려가세요' : '싸우려면 1층으로 내려가세요', 1); } if (awash(pl)) { pl.goal = null; return pop('헤엄치는 동안에는 싸울 수 없습니다', 1); } const w = S.weapon, it = ITEMS[w] || { dmg: 4, range: 2 }, cost = it.sta || 8;
  let e = pl.goal?.type === 'hit' ? pl.goal.e : null; if (!e) e = beasts.filter(o => !o.dead && !o.gone && dist(o, pl) < 14).sort((a, o) => dist(a, pl) - dist(o, pl))[0];
  if (w === 'bow' && !(S.inv.arrow > 0)) { pl.goal = null; return pop('화살이 없습니다. 무기를 바꾸거나 화살을 만드세요', 1); }
  const reach = it.range + (e ? BEASTS[e.k].rad : 0);
  if (e && dist(e, pl) > reach) { if (!auto) pl.goal = { type: 'hit', e }; return; }
  if (S.sta < cost) return pop('기력이 부족합니다', 1);
  S.sta -= cost; pl.cd = it.cd || .55; pl.swing = it.sw || .3; side ^= 1; pl.act = null; if (e) pl.dir = Math.atan2(e.x - pl.x, e.z - pl.z); hold(); sfx(w === 'bow' ? 'bow' : 'swing');
  const dmg = armPow(w) * (1 + lv('hunt') * .07);
  if (w === 'bow') { S.inv.arrow--; if (!S.inv.arrow) delete S.inv.arrow; if (e) shots.push({ e, dmg, w, x: pl.x, y: height(pl.x, pl.z) + 1.3, z: pl.z }); wear(w); }
  else if (e) { hitBeast(e, dmg, w); if (w) wear(w); }
}
function hurt(n, from) {
  if (from && (pl.lv > 0 || pl.perch)) return; // 위층에는 생물이 닿지 못한다
  if (pl.roll > 0 || pl.hurt > 0 || !playing) return; HOME.close(); n = Math.round(n * (S.gear.starmail ? .5 : S.gear.armor ? .65 : 1) * (S.gear.quilt ? .85 : 1)); S.hp -= n; if (from?.k === 'gloom') S.tox = Math.min(100, (S.tox || 0) + (S.gear.mask ? 9 : 18)); pl.hurt = .5; floatAt(pl, '-' + n, 'bad'); sfx('hurt'); $('red').classList.remove('on'); void $('red').offsetWidth; $('red').classList.add('on'); pl.act = null; endFish(); if (S.hp <= 0) die();
}
function die() {
  S.hp = 0; playing = false; const lost = []; for (const k in S.inv) { const n = Math.floor(S.inv[k] * .3); if (n) { S.inv[k] -= n; lost.push(`${ITEMS[k].n} ${n}`); } }
  sheet(null); $('dead').hidden = false; $('lost').textContent = lost.length ? `잃어버린 물건: ${lost.join(', ')}` : '잃어버린 물건은 없습니다.';
}
function revive() { const at = wakeSpot(); pl.lv = 0; pl.climb = null; pl.x = at.x; pl.z = at.z; Object.assign(S, { hp: 60, food: Math.max(45, S.food), warm: 100, sta: 100 }); pl.goal = pl.act = null; for (const e of beasts) { e.mad = 0; if (!e.dead) { e.x = e.hx; e.z = e.hz; e.st = 'idle'; } } $('dead').hidden = true; playing = true; save(); }
const guarded = (x, z) => S.folk.some(f => f.role === 'guard') && S.blds.some(b => Math.hypot(b.x - x, b.z - z) < 20);
const litAt = (x, z) => S.blds.some(b => BUILDS[b.k].light && Math.hypot(b.x - x, b.z - z) < 8);
function beastStep(e, dt) {
  const d = BEASTS[e.k];
  if (e.gone) { if (S.t > e.gone) place(e); return; }
  const far = dist(e, pl); e.mesh.visible = far < 42; if (e.dead) { e.mesh.rotation.z = lerp(e.mesh.rotation.z, 1.45, dt * 7); if ((e.t -= dt) < 0) vanish(e); return drawBeast(e, dt); } if (far > 60) return;
  if (tameStep(e, dt, far)) return;
  e.t -= dt; e.hurt -= dt; e.mad = Math.max(0, e.mad - dt); let sp = 0;
  const sneak = pl.mv > .1 ? 1 : .55, see = d.see * (prowling(e) ? 1.5 : 1) * sneak * (d.ai === 'hunt' && isNight() ? 1.35 : 1), safe = pl.lv > 0 || !!pl.perch || awash(pl) || d.ai === 'hunt' && !d.boss && !e.mad && (pl.room || !prowling(e) && litAt(pl.x, pl.z) || guarded(pl.x, pl.z));
  if (e.st === 'wind') { if (e.t <= 0) { e.st = 'rest'; e.t = d.boss ? 1.1 : .9; e.mv = 0; sfx('swing'); if (Math.hypot(pl.x - e.ax, pl.z - e.az) < e.ar + .3) hurt(d.boss && e.big ? d.dmg * 1.4 : d.dmg, e); if (d.boss) burst(e.ax, height(e.ax, e.az) + .3, e.az, 0x5fe0d2, 14); } }
  else if (e.st === 'rest') { if (e.t <= 0) e.st = 'idle'; }
  else if (d.ai === 'flee' && (far < see || e.mad > 8)) { e.dir = Math.atan2(e.x - pl.x, e.z - pl.z) + Math.sin(clock * 3 + e.hx) * .5; sp = d.spd; e.st = 'idle'; e.t = 1; }
  else if (d.ai !== 'flee' && playing && !safe && far < 26 && (e.mad > 0 || far < see) && Math.hypot(e.x - e.hx, e.z - e.hz) < 34) {
    e.dir = Math.atan2(pl.x - e.x, pl.z - e.z); if (!e.on) { e.on = 1; floatAt(e, '!', 'bad'); if (d.boss) sfx('roar'); }
    if (far < d.rad + 1.5) { e.big = d.boss && Math.random() < .4; e.st = 'wind'; e.t = d.boss ? (e.big ? 1.15 : .8) : e.k === 'slate' ? .9 : .6; e.wt = e.t; e.ar = d.boss ? (e.big ? 5 : 2.8) : d.rad + .75; const f = e.big ? 0 : d.rad + .7; e.ax = e.x + Math.sin(e.dir) * f; e.az = e.z + Math.cos(e.dir) * f; } else sp = d.spd;
  } else { e.on = 0; const home = Math.hypot(e.x - e.hx, e.z - e.hz) > 14; if (e.t <= 0) { e.st = e.st === 'walk' ? 'idle' : 'walk'; e.t = 1.5 + Math.random() * 3.5; e.dir = home ? Math.atan2(e.hx - e.x, e.hz - e.z) : Math.random() * 6.28; if (d.boss && e.hp < d.hp) e.hp = Math.min(d.hp, e.hp + 40); } if (e.st === 'walk') sp = d.spd * .28; if (safe && far < 12) { e.dir = Math.atan2(e.x - pl.x, e.z - pl.z); sp = d.spd * .5; } }
  if (sp) { const nx = e.x + Math.sin(e.dir) * sp * dt, nz = e.z + Math.cos(e.dir) * sp * dt; if (height(nx, nz) > (e.k === 'crab' ? -.2 : .15) && (tide <= 0 || rel(nx, nz) > .1 || rel(e.x, e.z) < .1)) { e.x = nx; e.z = nz; } else { e.dir += 1.8; } push(e, d.rad * .7); }
  e.mv = lerp(e.mv, sp ? clamp(sp / 4, .45, 1.1) : 0, dt * 8); drawBeast(e, dt);
}
function vanish(e) { e.gone = e.k === 'swell' ? S.bossBack : S.t + 130; e.mesh.visible = false; }
function drawBeast(e, dt) { const g = e.mesh, y = Math.max(groundY(e.x, e.z), tide > 0 ? seaAt(e.x, e.z) - .75 * BEASTS[e.k].size : -9); let a = e.dir - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); if (!e.dead) { g.rotation.y += a * Math.min(1, dt * 9); pose(g, clock + e.hx, e.mv); } const lunge = e.st === 'wind' ? -.35 * (1 - e.t / e.wt) : e.st === 'rest' && e.t > .6 ? .5 : 0; g.position.set(e.x + Math.sin(g.rotation.y) * lunge, y + (e.dead ? .35 : 0), e.z + Math.cos(g.rotation.y) * lunge); const v = BEASTS[e.k].size * (e.hurt > 0 ? 1.1 : 1); g.scale.set(v, e.st === 'wind' ? v * .92 : v, v); }
// 가는 길에 막히면 목적지에 가까운 쪽으로 비켜 돈다
function skirt(nx, nz, v) { const o = pl.goal.e || pl.goal, k = (o.z - pl.z) * nx - (o.x - pl.x) * nz < 0 ? -v : v; pl.x -= nz * k; pl.z += nx * k; }
function push(e, r) {
  for (const n of nearNodes(e.x, e.z, 3)) { const q = NODES[n.k].col; if (!q) continue; const m = q * n.sc + r, dx = e.x - n.x, dz = e.z - n.z, d = Math.hypot(dx, dz) || .01; if (d < m) { e.x = n.x + dx / d * m; e.z = n.z + dz / d * m; if (e === pl && pl.goal) skirt(dx / d, dz / d, .05); } }
  for (const o of S.blds) { const q = BUILDS[o.k]; if (q.flat || q.water) continue; if (o.k === 'home') { HOME.push(o, e, r); continue; } const m = q.r * .82 + r, dx = e.x - o.x, dz = e.z - o.z, d = Math.hypot(dx, dz) || .01; if (d < m) { e.x = o.x + dx / d * m; e.z = o.z + dz / d * m; if (e === pl && pl.goal) skirt(dx / d, dz / d, .06); } }
}
const shots = [], shotMesh = [0, 1, 2].map(() => { const m = mesh([c(.04, .04, 1.1, 5, COL.pale, 0, 0, 0, 1.57), c(0, .1, .25, 4, COL.obs, 0, 0, .6, 1.57)]); m.visible = false; scene.add(m); return m; });

// ---- 상호작용
function label(e) {
  if (e.kind === 'room') return HOME.label(e); if (e.kind === 'node') { const d = NODES[e.k]; return [d.verb, d.n]; } if (e.kind === 'beast') return ['손질', BEASTS[e.k].n]; if (e.kind === 'folk') return ['대화', S.folk[e.i].n]; if (e.kind === 'mate') return ['살펴보기', e.p.n];
  const d = BUILDS[e.k], v = { cave: '들어가기', boat: '배 타기', fire: '요리', bench: '제작', rack: '제작', kiln: '제작', store: '열기', hut: '잠자기', house: '잠자기', farm: e.grow >= 240 ? '수확' : '살펴보기', trap: e.grow >= 100 ? '거두기' : '살펴보기', light: S.lit ? '살펴보기' : '불 밝히기', light2: S.lit2 ? '살펴보기' : '불 밝히기', light3: S.lit3 ? '살펴보기' : '불 밝히기', light4: S.lit4 ? '살펴보기' : '불 밝히기', light5: S.lit5 ? '살펴보기' : '불 밝히기', brazier: '요리', stilt: pl.perch !== e ? '올라가기' : isNight() ? '잠자기' : '살펴보기' }[e.k] || '살펴보기'; return [v, d.n];
}
const reachOf = e => e.kind === 'cv' ? e.r : e.kind === 'room' ? HOME.reach(e) : pl.lv > 0 ? -9 : e.kind === 'node' ? (NODES[e.k].col || .3) * e.sc + 1.35 : e.kind === 'beast' ? BEASTS[e.k].rad + 1.3 : e.kind === 'folk' ? 2.2 : e.kind === 'mate' ? BEASTS[e.k].rad + 5 : BUILDS[e.k].r + 1.5;
const alive = e => e && (e.kind === 'cv' ? caveAlive(e) : e.kind === 'node' ? e.hp > 0 : e.kind === 'beast' ? e.dead && !e.gone : e.kind === 'folk' ? true : e.kind === 'mate' ? mates.get(e.p) === e : e.kind === 'room' ? S.blds.includes(e.b) && (e.door || e.b.cells.includes(e.q)) : S.blds.includes(e));
// 누른 자리가 건물이나 바위, 나무에 막혀 있으면, 거기에 붙었을 때 도착한 것으로 본다
const against = g => !pl.under && (S.blds.some(o => { const q = BUILDS[o.k], m = q.r * .82 + .35; return !q.flat && !q.water && o.k !== 'home' && dist(o, g) < m + .25 && dist(o, pl) < m + .25; }) || nearNodes(g.x, g.z, 2).some(n => { const q = NODES[n.k].col, m = q * n.sc + .35; return q && dist(n, g) < m + .25 && dist(n, pl) < m + .25; }));
function nearest() { if (sail) return; if (pl.perch) return pl.perch; if (pl.room) { const e = HOME.near(); if (e && dist(e, pl) <= reachOf(e)) return e; } let best, bd = 1.1; const see = e => { const d = dist(e, pl) - reachOf(e); if (d < bd - (e.kind === 'beast' ? -.8 : 0)) { bd = d; best = e; } }; if (!awash(pl)) for (const n of nearNodes(pl.x, pl.z, 4)) see(n); for (const e of beasts) if (e.dead && !e.gone) see(e); for (const b of S.blds) if (b.k !== 'fence' && b.k !== 'lamp' && b.k !== 'home' && b.k !== 'levee') see(b); for (const f of folk) see(f); return best || HOME.near(); }
function use(e) {
  if (!alive(e)) return; if (pl.act && (pl.act.n || pl.act.e) === e) return; if (pl.perch && e !== pl.perch) climbDown(); if (dist(e, pl) > reachOf(e) || e.kind === 'room' && !HOME.inside(e)) { pl.goal = { type: 'use', e, t: 0 }; return; } pl.goal = null; pl.dir = Math.atan2(e.x - pl.x, e.z - pl.z);
  if (e.kind === 'node') { const d = NODES[e.k]; if (awash(pl) || awash(e)) return pop('물에 잠겨 있습니다', 1); if (d.tool && !(S.dur[d.tool] > 0) && !d.alt) return pop(`${ITEMS[d.tool].n}이(가) 필요합니다`, 1); pl.act = { type: 'gather', n: e, t: .22 }; }
  else if (e.kind === 'beast') pl.act = { type: 'butcher', e, t: .6 };
  else if (e.kind === 'folk') { const f = S.folk[e.i]; e.say = 4; e.txt = BARKS[Math.floor(Math.random() * BARKS.length)]; e.wait = 4; e.dir = Math.atan2(pl.x - e.x, pl.z - e.z); sfx('talk'); }
  else if (e.kind === 'mate') { const o = e.p !== lead() && ownPen(e.p); return o ? sheet('bld', o) : sheet('pet', e.p); }
  else if (e.kind === 'room') HOME.use(e); else useBuild(e); hold();
}
function useBuild(b) {
  if (b.k === 'cave') return caveIn(b); if (b.k === 'boat') return board(b); if (b.k === 'stilt' && pl.perch !== b) return climbUp(b); if (broken(b)) { if (mendable() === b) return mend(); return sheet('bld', b); } if (drowned(b)) return pop('물에 잠겨 쓸 수 없습니다', 1); if (STATIONS[b.k]) return sheet('craft', b.k); if (b.k === 'store') return sheet('bag');
  if (BUILDS[b.k].sleep) { const h = hour(); if (h > 5 && h < 18) return sheet('bld', b); return sleep(); }
  if (b.k === 'farm' && b.grow >= 240) { if (give('berry', 6 + Math.floor(lv('gather') / 2))) { b.grow = 0; give('herb', 1); xp('gather', 6); cropDraw(b); } return; }
  if (b.k === 'trap' && b.grow >= 100) { const k = isLake(b.x, b.z) ? 'moss' : 'silver', n = Math.min(4, Math.floor(b.grow / 100)); if (give(k, n)) { b.grow = 0; xp('fish', 4 * n); } return; }
  if (b.k === 'light' && !S.lit) return lightUp(); if (b.k === 'light2' && !S.lit2) return lightUp2(); if (b.k === 'light3' && !S.lit3) return lightUp3(); if (b.k === 'light4' && !S.lit4) return lightUp4(); if (b.k === 'light5' && !S.lit5) return lightUp5(); sheet('bld', b);
}
function sleep() { if (beasts.some(e => e.on && !e.dead)) return pop('위험이 가까워 잘 수 없습니다', 1); const no = noNap(); if (no) return pop(no, 1); fade(() => { const h = hour(), full = (h < 6 ? 6 - h : 30 - h) / 24 * DAY, skip = napCap(full); S.t += skip; S.hp = 100; S.sta = 100; S.warm = 100; S.food = Math.max(20, S.food - 22); for (const b of S.blds) if (b.grow != null && !frozenBld(b)) b.grow += skip + (b.k === 'farm' ? rainTime(S.t - skip, S.t) * .5 : 0); S.prod += Math.min(skip, 100); toast(skip < full ? wokeBy() : `${dayNo()}일째 아침이 밝았습니다`); save(); }); }
function lightUp() { if (pop4() < 4) return pop('주민 4명이 함께해야 합니다', 1); S.lit = 1; sfx('quest'); fade(() => { S.t += ((21 - hour() + 24) % 24) / 24 * DAY; S.warm = 100; $('end').hidden = false; save(); }); }
function gatherHit(a) {
  const n = a.n, d = NODES[n.k]; if (n.hp <= 0) return pl.act = null; const armed = !d.tool || S.dur[d.tool] > 0; if (S.sta < 4) { pop('기력이 부족합니다', 1); return pl.act = null; } S.sta -= 4;
  n.shake = .25; sfx(d.tool === 'pick' ? 'mine' : d.tool ? 'chop' : 'pick'); burst(n.x, n.y + .8, n.z, d.tool ? (TREES.includes(n.k) ? 0xd9ab6b : 0xb2bbbc) : 0xa6d466, 5);
  let ok = true; for (const [k, p, c] of armed ? d.out : Object.entries(d.alt).map(([k, c]) => [k, 1, c])) if (ok && Math.random() < p) ok = give(k, c + (Math.random() < lv('gather') * .05 ? 1 : 0));
  if (!ok) return pl.act = null; n.hp--; if (d.tool && armed) wear(d.tool); xp('gather', d.tool ? 2 : 1.5);
  if (n.hp <= 0) { n.back = S.t + d.back; pl.act = null; } S.nodes[n.id] = [n.hp, n.back]; if (!n.hp) drawNode(n); hold();
}

// ---- 낚시
let fish = null; const bob = mesh([s(.16, COL.coral, 0, 0, 0), s(.1, 0xffffff, 0, .12, 0)]); bob.visible = false; scene.add(bob);
const lineGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3)), line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xffffff })); line.visible = line.frustumCulled = false; scene.add(line);
function waterSpot() { if (pl.lv > 0) return; for (const a of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.14]) for (const r of [4.5, 3]) { const x = pl.x + Math.sin(pl.dir + a) * r, z = pl.z + Math.cos(pl.dir + a) * r; if (rel(x, z) < -.35 || iceHole(x, z)) return { x, z }; } }
function cast() {
  if (fish) return; if (sail) return pop('배에서 내린 뒤 낚시할 수 있습니다', 1); if (!(S.dur.rod > 0)) return pop('낚싯대를 먼저 만드세요', 1); const w = waterSpot(); if (!w) return pop('물가로 가까이 가세요', 1);
  pl.goal = pl.act = null; pl.dir = Math.atan2(w.x - pl.x, w.z - pl.z); const bait = S.inv.bait > 0; if (bait) { S.inv.bait--; if (!S.inv.bait) delete S.inv.bait; }
  const lake = isLake(w.x, w.z), pool = Object.entries(FISH).filter(([, f]) => (lake ? f.lake : f.sea) && (!f.night || isNight()) && (!f.flood || tide > 1 && landAt(w.x) === 2) && (!f.ice || iced() || S.thawed && isNight())).map(([k, f]) => [k, f.rare ? f.w * (bait ? 2.5 : 1) + lv('fish') * .4 : f.w]);
  let r = Math.random() * pool.reduce((a, p) => a + p[1], 0), k; for (const p of pool) if ((r -= p[1]) <= 0) { k = p[0]; break; } k = k || pool[0][0];
  fish = { ...w, k, f: FISH[k], ph: 'wait', t: (bait ? 1 : 2) + Math.random() * (bait ? 1.5 : 3), ten: 25, d: FISH[k].len, surge: 0, st: 1.2 }; bob.position.set(w.x, seaAt(w.x, w.z), w.z); bob.visible = line.visible = true; sfx('cast'); hold(); dirty = true;
}
function endFish() { if (!fish) return; fish = null; bob.visible = line.visible = false; $('reel').hidden = true; hold(); dirty = true; }
function fishTap() { if (!fish) return cast(); if (fish.ph === 'bite') { fish.ph = 'reel'; fish.t = 0; } else if (fish.ph === 'wait') { pop('줄을 거두었습니다'); endFish(); } }
function fishStep(dt) {
  const f = fish; f.t -= dt; bob.position.y = seaAt(f.x, f.z) + Math.sin(clock * 3) * .06 - (f.ph === 'bite' ? .22 : 0);
  if (f.ph === 'wait' && f.t <= 0) { f.ph = 'bite'; f.t = 1.6; sfx('bite'); floatAt(f, '입질!', 'good'); burst(f.x, .2, f.z, 0xffffff, 10); dirty = true; }
  else if (f.ph === 'bite' && f.t <= 0) { pop('물고기가 달아났습니다', 1); return endFish(); }
  else if (f.ph === 'reel') {
    if ((f.st -= dt) <= 0) { f.surge = !f.surge; f.st = f.surge ? .7 + Math.random() * .7 : 1 + Math.random() * 1.4; if (f.surge) burst(bob.position.x, .2, bob.position.z, 0xffffff, 8); }
    const ease = 1 - lv('fish') * .035; if (holding()) { f.ten += (f.surge ? 95 * f.f.pull : 26) * ease * dt; f.d -= (f.surge ? .5 : 2.7) * dt; } else { f.ten -= 62 * dt; f.d += (f.surge ? 1.5 * f.f.pull : .35) * dt; } f.ten = Math.max(0, f.ten);
    const q = clamp(f.d / f.f.len, .15, 1.4); bob.position.x = lerp(pl.x, f.x, q) + Math.sin(clock * 9) * (f.surge ? .3 : .06); bob.position.z = lerp(pl.z, f.z, q); $('reel').hidden = false; $('ten').style.width = Math.min(100, f.ten) + '%'; $('far').style.width = clamp(100 - f.d / f.f.len * 100, 0, 100) + '%'; $('reel').className = f.ten > 72 ? 'hot' : f.surge ? 'surge' : ''; $('reelmsg').textContent = f.surge ? '날뛰는 중! 손을 떼세요' : '누르고 있으면 당겨집니다';
    if (f.ten >= 100) { pop('줄이 끊어졌습니다', 1); sfx('hurt'); wear('rod', 3); return endFish(); } if (f.d > f.f.len + 7) { pop('물고기가 달아났습니다', 1); return endFish(); }
    if (f.d <= 0) { if (give(f.k)) { toast(`${ITEMS[f.k].n}을(를) 낚았습니다${S.seen[f.k] ? '' : '. 처음 잡은 물고기입니다!'}`, 1); S.seen[f.k] = 1; quest('fish', f.k, 1); xp('fish', 10 * f.f.pull); } sfx('quest'); wear('rod'); return endFish(); }
  }
  const p = lineGeo.attributes.position, a = pl.dir; p.setXYZ(0, pl.x + Math.sin(a) * 1.3 + Math.cos(a) * .4, (pl.fy ?? height(pl.x, pl.z)) + 2.3, pl.z + Math.cos(a) * 1.3 - Math.sin(a) * .4); p.setXYZ(1, bob.position.x, bob.position.y + .15, bob.position.z); p.needsUpdate = true;
}

// ---- 건축
let ghost = null; const bGeo = {}, bMesh = new Map(), flameGeo = merge([c(0, .3, .9, 6, 0xff8a3c, 0, .45, 0), c(0, .18, .6, 6, 0xffe27a, 0, .35, .1)]), flameMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const geoOf = k => bGeo[k] || (bGeo[k] = merge(BUILDS[k].m, k === 'home' ? 0 : .5)), glows = new Set();
const cropGeo = merge([-.8, 0, .8].flatMap(z => [-.8, -.1, .6].flatMap(x => [s(.24, 0x3f8f55, x, .42, z), s(.1, 0x5562e0, x + .1, .6, z + .14), s(.09, 0x5562e0, x - .14, .52, z + .16)])));
const beam = (() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(4.5, .5, 60, 12, 1, true).translate(0, 30, 0).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.visible = false; scene.add(m); return m; })();
function addMesh(b) {
  if (b.k === 'home') { const g = new THREE.Group(); g.position.set(b.x, 0, b.z); g.rotation.y = b.ry; b.kind = 'bld'; scene.add(g); bMesh.set(b, g); HOME.stand(b, g); return g; }
  const g = new THREE.Group(), m = new THREE.Mesh(b.k === 'pen' ? penGeo(b) : b.k === 'levee' ? leveeGeo(b, geoOf('levee')) : geoOf(b.k), MAT); m.castShadow = m.receiveShadow = true; g.add(inked(m)); g.position.set(b.x, BUILDS[b.k].water ? 0 : height(b.x, b.z), b.z); g.rotation.y = b.ry;
  if (b.k === 'fire' || b.k === 'kiln') { g.flame = new THREE.Mesh(flameGeo, flameMat); if (b.k === 'kiln') { g.flame.position.set(0, .3, 1.05); g.flame.scale.setScalar(.6); } g.add(g.flame); }
  if (b.k === 'fire' || b.k === 'kiln' || b.k === 'lamp') { const w = glow(0xffa04a, b.k === 'fire' ? 5 : 2.6, .55); w.position.set(b.k === 'lamp' ? .5 : 0, b.k === 'lamp' ? 1.7 : .8, b.k === 'kiln' ? 1.2 : 0); g.add(w); glows.add(w); }
  if (b.k === 'farm') { g.crop = new THREE.Mesh(cropGeo, MAT); g.crop.castShadow = true; g.add(g.crop); } b.kind = 'bld'; scene.add(g); bMesh.set(b, g); cropDraw(b); return g;
}
function cropDraw(b) { const g = bMesh.get(b); if (g?.crop) g.crop.scale.setScalar(1), g.crop.scale.y = clamp((b.grow || 0) / 240, .12, 1); }
function buildBlock(k) { const d = BUILDS[k]; if (d.lv && lv(d.lv[0]) < d.lv[1]) return `${SKILLS[d.lv[0]]} ${d.lv[1]}레벨 필요`; if (d.pop && pop4() < d.pop) return `주민 ${d.pop}명 필요`; if (k === 'boat' && !S.lit) return '등대에 불을 밝혀야 합니다'; if ((k === 'light' || k === 'boat') && S.blds.some(b => b.k === k)) return k === 'boat' ? '이미 배가 있습니다' : '이미 세웠습니다'; if (k === 'light2') { if (S.blds.some(b => b.k === k)) return '이미 세웠습니다'; if (landAt(pl.x) !== 1) return '해돋이땅에서 세웁니다'; } if (k === 'light3') { if (S.blds.some(b => b.k === k)) return '이미 세웠습니다'; if (landAt(pl.x) !== 2) return '썰물벌에서 세웁니다'; } if (k === 'light5') { if (S.blds.some(b => b.k === k)) return '이미 세웠습니다'; if (landAt(pl.x) !== 4) return '불숨섬에서 세웁니다'; } if (k === 'dam' && landAt(pl.x) !== 4) return '불숨섬에서만 쌓습니다'; if (k === 'light4') { if (S.blds.some(b => b.k === k)) return '이미 세웠습니다'; if (landAt(pl.x) !== 3) return '금간뫼에서 세웁니다'; } if (k === 'levee' && landAt(pl.x) !== 2) return '썰물벌에서만 쌓습니다'; return can(d.need) ? '' : '재료 부족'; }
function startBuild(k, opt) { if (!opt && buildBlock(k)) return; HOME.close(); if (sail) { sheet(null); return pop('배에서 내린 뒤 지을 수 있습니다', 1); } climbDown(); cancelBuild(); sheet(null); armsTray(false); pl.goal = pl.act = null; const m = new THREE.Mesh(geoOf(k), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .65 })); scene.add(m); const r = BUILDS[k].r + 2; ghost = { k, m, x: pl.x + Math.sin(pl.dir) * r, z: pl.z + Math.cos(pl.dir) * r, ry: lastRy, ...opt }; if (opt) { ghostStep(); } else if (BUILDS[k].water) { const w = k === 'boat' ? launchSpot() : waterSpot(); if (w) { ghost.x = w.x; ghost.z = w.z; } } else for (let i = 0; i < 40 && ghostWhy(); i++) { const a = pl.dir + i * .8, q = r + Math.floor(i / 8) * 1.6; ghost.x = pl.x + Math.sin(a) * q; ghost.z = pl.z + Math.cos(a) * q; } $('place').hidden = false; $('placename').textContent = opt ? `${BUILDS[opt.from.k].n} 허물고 이음집으로` : BUILDS[k].n; document.body.classList.add('building'); BUILDS[k].water || opt ? ghostStep() : moveGhost(ghost.x, ghost.z); }
// 자리는 누르거나 끌 때만 바뀌고, 방향은 45도씩 돈다. 짓기는 '짓기' 단추나 Enter, E로만 한다
let lastRy = 0; const TURN = Math.PI / 4;
const foot = (() => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ transparent: true, opacity: .95, depthTest: false }), tip = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, 0, 0, .8], 3)), m); m.side = THREE.DoubleSide; g.ring = new THREE.Mesh(ringGeo, m); g.tip = tip; g.mt = m; g.add(g.ring, tip); g.traverse(o => { o.renderOrder = 6; }); g.visible = false; scene.add(g); return g; })();
function moveGhost(x, z) { if (!ghost) return; ghost.x = Math.round(x * 2) / 2; ghost.z = Math.round(z * 2) / 2; ghostStep(); }
function turnGhost(q) { if (!ghost) return; lastRy = ghost.ry = Math.round(ghost.ry / TURN + q) * TURN; ghostStep(); sfx('pick'); }
function onGhost(px, py) { if (!ghost) return false; const g = groundAt(px, py), v = V3(ghost.x, height(ghost.x, ghost.z) + .8, ghost.z).project(cam), r = BUILDS[ghost.k].r; return !!g && Math.hypot(g.x - ghost.x, g.z - ghost.z) < r + .4 || Math.hypot((v.x + 1) / 2 * innerWidth - px, (1 - v.y) / 2 * innerHeight - py) < 34 + r * 8; }
const roomOf = b => b.k === 'pen' && !b.big ? 2.4 : BUILDS[b.k].r;
function ghostWhy() { return Math.hypot(ghost.x - pl.x, ghost.z - pl.z) > 14 ? '너무 멉니다' : siteWhy(ghost.k, ghost.x, ghost.z, ghost.from); }
// 그 자리에 지을 수 없는 까닭. self는 자리를 다시 볼 때 빼놓을 건물
function siteWhy(k, x, z, self) {
  if (k === 'home' && flowWhy(x, z, 1.5)) return flowWhy(x, z, 1.5);
  if (k === 'home') return tide > 0 && rel(x, z) < .1 ? '물에 잠긴 자리입니다' : HOME.siteWhy(x, z, ghost?.ry || 0, self); if (k === 'levee') return leveeWhy(x, z); if (k === 'dam') return damWhy(x, z); { const no = flowWhy(x, z, BUILDS[k].r); if (no) return no; }
  const d = BUILDS[k], h = height(x, z) - (k === 'boat' ? seaAt(x, z) : 0); if (k === 'boat') { if (isLake(x, z) || isPool(x, z)) return '바다에 띄워 주세요'; if (h > DRAFT - .1) return h > 0 ? '바닷물 위에 띄워 주세요' : '조금 더 깊은 물에 띄워 주세요'; if (h < -3.5) return '물가에서 너무 멉니다'; } else if (d.water) { if (h > -.25 || h < -3.5) return '얕은 물에 놓으세요'; } else { if (h < .45) return '마른 땅에 놓으세요'; if (tide > 0 && rel(x, z) < .1) return '물에 잠긴 자리입니다'; for (let a = 0; a < 6; a++) if (Math.abs(height(x + Math.cos(a) * d.r, z + Math.sin(a) * d.r) - h) > 1.1) return '땅이 가파릅니다'; }
  if (S.blds.some(b => b !== self && (b.k === 'levee' ? Math.abs(Math.hypot(b.x - x, b.z - z) - BERM_R) < 1.1 + d.r * .85 : b.k === 'home' ? HOME.gap(b, x, z) < d.r * .82 + .15 : Math.hypot(b.x - x, b.z - z) < (roomOf(b) + d.r) * .9))) return '다른 건물과 겹칩니다'; if (nearNodes(x, z, d.r + 1).some(n => NODES[n.k].col && Math.hypot(n.x - x, n.z - z) < d.r + NODES[n.k].col * .7)) return '나무나 바위가 막고 있습니다'; return '';
}
function clearSite(b) { if (b.k === 'home') return HOME.clearSite(b); if (b.k === 'levee') { for (const n of nearNodes(b.x, b.z, 8.8)) if (dist(n, b) > 5.7) { n.hp = 0; n.back = S.t + 1e9; S.nodes[n.id] = [0, n.back]; drawNode(n); } return; } for (const n of nearNodes(b.x, b.z, BUILDS[b.k].r + .3)) { n.hp = 0; n.back = S.t + 1e9; S.nodes[n.id] = [0, n.back]; drawNode(n); } }
function ghostStep() { const g = ghost; if (g.k === 'dam') g.ry = flowNear(g.x, g.z).ry; const why = ghostWhy(); g.m.position.set(g.x, BUILDS[g.k].water ? seaAt(g.x, g.z) : height(g.x, g.z), g.z); g.m.rotation.y = g.ry; g.m.material.emissive.setHex(why ? 0x991a10 : 0x0a4a3c); $('placemsg').textContent = why || (g.k === 'cave' && height(g.x, g.z) < 3.5 ? '낮은 자리라 홍수와 독안개가 들 수 있습니다. 더 높은 곳이면 안전합니다.' : '') || (faultDist(g.x, g.z) < BUILDS[g.k].r + 2.4 && frail(g) ? '땅이 갈라지는 줄 곁입니다. 지진 때 크게 상합니다.' : '') || '땅을 누르면 그 자리로 옮기고, 끌어서 맞출 수 있습니다. 화살표가 앞쪽입니다.'; $('ok').disabled = !!why;
  const r = BUILDS[g.k].r; foot.visible = true; foot.position.set(g.x, Math.max(seaAt(g.x, g.z), height(g.x, g.z)) + .12, g.z); foot.rotation.y = g.ry; foot.ring.scale.set(r, 1, r); foot.tip.position.z = r + .15; foot.mt.color.setHex(why ? 0xff4a35 : 0xffffff); }
function confirmBuild() { const g = ghost; if (!g || ghostWhy()) return; const d = BUILDS[g.k], cost = g.need || d.need; if (!can(cost)) return cancelBuild(); pay(cost); const b = { id: S.bid++, k: g.k, x: g.x, z: g.z, ry: g.ry }; if (g.k === 'farm' || g.k === 'trap') b.grow = 0; if (g.k === 'pen') b.big = 1; if (g.k === 'boat') openEast(); if (g.k === 'home') HOME.found(b, g); S.blds.push(b); addMesh(b).scale.setScalar(.01); clearSite(b);
  xp('build', 8 + Object.values(d.need).reduce((a, n) => a + n, 0) * .7); quest('build', g.k, 1); sfx('build'); burst(b.x, height(b.x, b.z) + .5, b.z, 0xd9ab6b, 16); const again = g.k === 'fence' && can(d.need), { ry } = g; cancelBuild(); push(pl, .35); if (again) { startBuild('fence'); ghost.x = b.x + Math.cos(ry) * 1.7; ghost.z = b.z - Math.sin(ry) * 1.7; ghost.ry = ry; ghostStep(); } save(); }
function cancelBuild() { if (ghost) { scene.remove(ghost.m); ghost.m.material.dispose(); } foot.visible = false; ghost = null; $('place').hidden = true; document.body.classList.remove('building'); }
function demolish(b) { if (b.k === 'cave') HOME.giveAll(caveRefund(b)); if (b.k === 'home') HOME.giveAll(HOME.refund(b)); S.blds = S.blds.filter(o => o !== b); scene.remove(bMesh.get(b)); bMesh.delete(b); if (b.k === 'home') HOME.mow(); else for (const [k, n] of Object.entries(BUILDS[b.k].need)) { const h = Math.floor(n / 2); if (h) give(k, h, 1); } if (b.k === 'light') S.lit = 0; if (b.k === 'light2') delete S.lit2; if (b.k === 'light3') delete S.lit3; if (b.k === 'light4') delete S.lit4; if (b.k === 'light5') delete S.lit5; if (pl.perch === b) pl.perch = null; while (S.folk.length > homes()) { S.folk.pop(); syncFolk(); } sfx('chop'); sheet(null); save(); }

// ---- 주민
const folk = [], SHIRTS = [0xff9c86, 0x6a7fd6, 0xe2b84a, 0x7fae5c, 0xb06ab0, 0x5aa8c9], HAIRS = [0x3a2b2b, 0x7a4a30, 0xc98a4a, 0x2a2a44];
const homes = () => S.blds.reduce((a, b) => a + (b.k === 'home' ? HOME.beds(b) : b.k === 'cave' ? caveBeds(b) : BUILDS[b.k].home || 0), 0);
function syncFolk() { while (folk.length > S.folk.length) scene.remove(folk.pop().mesh); while (folk.length < S.folk.length) { const i = folk.length, h0 = S.blds.filter(b => BUILDS[b.k].home || b.k === 'home')[i % 3] || S.blds[0] || spawn, h = h0.k === 'home' ? HOME.front(h0) : h0, m = makeHuman(SHIRTS[i % 6], HAIRS[i % 4], 0x6b5a4a, undefined, { style: (i + 1) % 3 }); m.scale.setScalar(.94); scene.add(m); folk.push({ kind: 'folk', i, x: h.x + 2.5, z: h.z + 2.5, dir: 0, mv: 0, wait: 1, mesh: m }); } }
function folkStep(dt) {
  if (S.folk.length < homes() && S.folk.length < SETTLERS.length) { S.come += dt; if (S.come > 35) { S.come = 0; const n = SETTLERS[S.folk.length]; S.folk.push({ n, role: ['gather', 'wood', 'fish', 'mine', 'guard'][S.folk.length % 5] }); syncFolk(); toast(`표류민 ${n} 님이 마을에 정착했습니다`, 1); sfx('quest'); dirty = true; } } else S.come = 0;
  S.prod += dt; if (S.prod > 50 && (S.folk.length || S.pets.length)) { S.prod -= 50; work(); } else if (!S.folk.length && !S.pets.length) S.prod = 0;
  for (const f of folk) { f.wait -= dt; f.say = (f.say || 0) - dt; let sp = 0; if (f.wait <= 0) { if (!f.to || Math.hypot(f.to.x - f.x, f.to.z - f.z) < .6 || f.wait < -7) { const near = S.blds.filter(b => landAt(b.x) === landAt(f.x) && b.k !== 'levee'), b0 = near[Math.floor(Math.random() * near.length)] || spawn, b = b0.k === 'home' ? HOME.front(b0) : b0, a = Math.random() * 6.28, r = (BUILDS[b.k]?.r || 1) + 1.6; f.to = { x: b.x + Math.cos(a) * r, z: b.z + Math.sin(a) * r }; f.wait = Math.random() * 4; if (height(f.to.x, f.to.z) < .3 || tide > 0 && rel(f.to.x, f.to.z) < -.6 && rel(f.x, f.z) > -.6) f.to = null; } else { f.dir = Math.atan2(f.to.x - f.x, f.to.z - f.z); sp = 2; f.x += Math.sin(f.dir) * sp * dt; f.z += Math.cos(f.dir) * sp * dt; push(f, .3); } }
    f.mv = lerp(f.mv, sp ? .7 : 0, dt * 8); f.mesh.position.set(f.x, Math.max(HOME.floorY(f.x, f.z), tide > 0 ? seaAt(f.x, f.z) - 1 : -9), f.z); f.mesh.rotation.y = f.dir; f.mesh.visible = dist(f, pl) < 55; pose(f.mesh, clock + f.i, f.mv); }
}
const FOODS = ['berry', 'melon', 'silver', 'moss', 'flat', 'meat', 'lamp', 'grillfish', 'grilled'];
function work() {
  if (!HOME.has('store')) return; petWork(); let hungry = 0; for (const f of S.folk) { const food = FOODS.find(k => S.stock[k] > 0); f.eat = (f.eat || 0) + 1; if (f.eat >= 3) { if (food) { S.stock[food]--; if (!S.stock[food]) delete S.stock[food]; f.eat = 0; f.sad = 0; } else { f.sad = 1; } } if (f.sad) hungry++; const out = { ...ROLES[f.role][1] }; if (f.sad) for (const k in out) out[k] = Math.floor(out[k] / 2); for (const k in out) if (out[k] && (S.stock[k] || 0) < 99) S.stock[k] = (S.stock[k] || 0) + out[k]; }
  if (hungry) toast(`주민 ${hungry}명이 배고파합니다. 창고에 먹을 것을 넣어 주세요`); dirty = true;
}
const villageName = () => { const n = S.blds.length; return S.lit ? '등대 마을' : n > 16 ? '물때 마을' : n > 8 ? '작은 마을' : n > 3 ? '정착지' : n ? '야영지' : '빈터'; };

// ---- 효과
const bits = [...Array(46)].map(() => { const m = new THREE.Mesh(new THREE.TetrahedronGeometry(.13), new THREE.MeshBasicMaterial()); m.visible = false; m.t = 0; scene.add(m); return m; }); let bi = 0;
function burst(x, y, z, col, n = 7) { while (n--) { const m = bits[bi = (bi + 1) % bits.length]; m.material.color.setHex(col); m.position.set(x, y, z); m.v = V3((Math.random() - .5) * 5, 2 + Math.random() * 3.5, (Math.random() - .5) * 5); m.t = .6; m.visible = true; } }
let ac, master, mute = false; try { mute = localStorage.getItem('gwangyaro.mute') === '1'; } catch { }
function audio() { if (ac) return ac.state === 'suspended' && ac.resume(); try { ac = new (window.AudioContext || webkitAudioContext)(); master = ac.createGain(); master.gain.value = mute ? 0 : .5; master.connect(ac.destination); } catch { } }
function note(f, t = .2, type = 'triangle', v = .2, slide = 1, at = 0) { if (!ac || mute) return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(f * slide, s + t); g.gain.setValueAtTime(.0001, s); g.gain.linearRampToValueAtTime(v, s + .01); g.gain.exponentialRampToValueAtTime(.0001, s + t); o.connect(g).connect(master); o.start(s); o.stop(s + t + .05); }
function sfx(k) { ({ chop: () => note(170, .12, 'square', .12, .5), mine: () => { note(900, .08, 'square', .07, .7); note(210, .1, 'triangle', .15, .6); }, pick: () => note(520, .1, 'sine', .15, 1.5), hit: () => note(150, .15, 'sawtooth', .16, .4), swing: () => note(420, .1, 'sine', .07, .5), bow: () => note(700, .15, 'triangle', .12, .3), hurt: () => note(220, .3, 'sawtooth', .16, .5), eat: () => { note(330, .08, 'sine', .15); note(440, .1, 'sine', .15, 1, .1); }, craft: () => { note(520, .1, 'triangle', .15); note(780, .18, 'triangle', .15, 1, .1); }, build: () => [0, .1, .2].forEach((a, i) => note(180 + i * 60, .12, 'square', .1, .7, a)), quest: () => [523, 659, 784, 1046].forEach((f, i) => note(f, .3, 'triangle', .14, 1, i * .09)), level: () => [440, 660, 880].forEach((f, i) => note(f, .22, 'sine', .15, 1, i * .08)), cast: () => note(900, .4, 'sine', .08, .3), bite: () => { note(700, .1, 'square', .09); note(900, .12, 'square', .09, 1, .12); }, talk: () => [300, 360, 330].forEach((f, i) => note(f, .07, 'triangle', .12, 1.1, i * .08)), roar: () => { note(110, 1.1, 'sawtooth', .22, .45); note(74, 1.2, 'square', .12, .6); } }[k] || (() => { }))(); }

// ---- 입력
const keys = {}; let stick = null, pinch = 0, zoom = 1, pressed = false; const ptr = new Map();
const holding = () => pressed || keys.KeyE || keys.Space;
const ray = new THREE.Raycaster();
function groundAt(px, py) { ray.setFromCamera({ x: px / innerWidth * 2 - 1, y: 1 - py / innerHeight * 2 }, cam); const o = ray.ray.origin, d = ray.ray.direction; for (let t = 5; t < 140; t += .4) { const x = o.x + d.x * t, z = o.z + d.z * t; if (o.y + d.y * t <= Math.max(seaAt(x, z), pl.room ? HOME.floorY(x, z, pl.lv) : height(x, z))) return { x, z }; } }
// 생물의 키: 그림에서 한 번만 잰다
const tallOf = e => e.mesh.userData.tall ??= (() => { const b = new THREE.Box3().setFromObject(e.mesh); return clamp(b.max.y - Math.max(b.min.y, e.mesh.position.y), .8, 7); })();
const bldTall = b => { const g = geoOf(b.k); if (!g.boundingBox) g.computeBoundingBox(); return clamp(g.boundingBox.max.y, .6, 9); };
// 누른 자리에서 고를 것을 찾는다. 화면에 보이는 크기(밑동에서 꼭대기까지, 폭은 r)에 손가락 여유를 더하고, 그 안에서 중심에 가장 가까운 것을 고른다
function pick(px, py) {
  let best, bs = 1; const v = new THREE.Vector3(), W = innerWidth, H = innerHeight, pad = touch ? 30 : 16, F = cam.projectionMatrix.elements[5] * H / 2, on = (x, y, z) => { v.set(x, y, z); const far = v.distanceTo(cam.position); v.project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, F / far]; };
  const see = (e, y0, y1, r, w = 1, room = pad) => { const g = height(e.x, e.z), [ax, ay, k] = on(e.x, g + y0, e.z), [bx, by] = on(e.x, g + y1, e.z), dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1), q = Math.hypot(ax + dx * t - px, ay + dy * t - py) / (r * k + room); if (q < 1 && q * w < bs) { bs = q * w; best = e; } };
  for (const e of beasts) if (!e.gone && dist(e, pl) < 32) { const b = BEASTS[e.k]; e.dead ? see(e, .1, .7, b.rad * 1.15, .55, pad + 14) : see(e, tallOf(e) * .15, tallOf(e) * .8, b.rad * .9, e.on ? .7 : .85, pad); }
  for (const f of folk) see(f, .4, 1.8, .4, .9);
  for (const b of S.blds) if (b.k === 'home') { if (dist(b, pl) < 40) for (const e of HOME.ents(b)) if (e.q.t !== 'porch' && (e.q.f || 0) === (pl.room?.b === b ? pl.lv : 0)) pl.room?.b === b ? see(e, HOME.yOf(e) - height(e.x, e.z) + (e.stair ? .6 : .9), HOME.yOf(e) - height(e.x, e.z) + (e.stair ? .6 : .9), 0, 1, 42) : see(e, .4, 2.6, 1.5, .9); } else if (b.k !== 'fence' && b.k !== 'levee' && dist(b, pl) < 34) { const h = bldTall(b); see(b, h * .1, h * .85, BUILDS[b.k].r * .9, b.k === 'pen' ? 1.2 : .8, pad + (BUILDS[b.k].r < 1.3 ? 12 : 4)); }
  for (const [p, e] of mates) if (e !== ride && e.mesh.visible) p === lead() ? see(e, tallOf(e) * .2, tallOf(e) * .75, BEASTS[e.k].rad * .7, 1.9, 0) : see(e, tallOf(e) * .15, tallOf(e) * .8, BEASTS[e.k].rad * .9, .8);
  for (const n of nearNodes(pl.x, pl.z, 26)) { const c = NODES[n.k].col, t = TREES.includes(n.k); see(n, .15, (t ? 2.6 : c ? 1.1 : .35) * n.sc, (t ? .5 : c || .2) * n.sc, 1, pad - 4); }
  // 이름표를 눌러도 그 대상을 고른다. 바로 그 자리에 다른 것이 있으면 그것이 먼저다
  if (bs > .4 && target && !$('hint').hidden && alive(target)) { const q = $('hint').getBoundingClientRect(); if (px > q.left - 10 && px < q.right + 10 && py > q.top - 10 && py < q.bottom + 10) return target; }
  if (!best) { let bd = touch ? 34 : 28; for (const b of S.blds) if (b.k === 'fence' && dist(b, pl) < 32) { const [x, y] = on(b.x, height(b.x, b.z) + .55, b.z), d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; best = b; } } else if (b.k === 'levee' && dist(b, pl) < 24) for (let a = 0; a < 20; a++) { const [x, y] = on(b.x + Math.cos(a * .314) * BERM_R, BERM, b.z + Math.sin(a * .314) * BERM_R), d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; best = b; } } }
  return best; // 울타리와 둑은 다른 것이 없을 때만 고른다
}
function tap(px, py, mouse) {
  if (!playing || paused) return; if (HOME.fixing) return HOME.tap(px, py); const g = groundAt(px, py); if (ghost) { if (g) moveGhost(g.x, g.z); return; } if (fish) return fish.ph === 'bite' ? fishTap() : 0;
  if (sail) { if (g) pl.goal = { type: 'go', x: g.x, z: g.z, t: 0 }; return; }
  let e = pick(px, py); if (pl.act && e && (pl.act.n || pl.act.e) === e) return; pl.act = null; if (e?.kind === 'room') { e = HOME.tapped(e); if (!e) return; } if (e) { if (e.kind === 'beast' && !e.dead) { pl.goal = { type: 'hit', e }; } else use(e); } else if (g) pl.goal = { type: 'go', x: g.x, z: g.z, t: 0, ...HOME.at(g.x, g.z) };
}
const cv = $('view');
cv.addEventListener('pointerdown', e => { audio(); cv.setPointerCapture?.(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }); if (onGhost(e.clientX, e.clientY)) { const g = groundAt(e.clientX, e.clientY); if (g) ptr.get(e.pointerId).carry = { x: ghost.x - g.x, z: ghost.z - g.z }; } if (ptr.size === 2) { stick = null; const [a, o] = [...ptr.values()]; pinch = Math.hypot(a.x - o.x, a.y - o.y); } if (fish) { pressed = true; if (fish.ph === 'bite') fishTap(); ptr.get(e.pointerId).used = 1; } });
cv.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY; if (p.carry && ghost && ptr.size === 1) { if (p.used || Math.hypot(p.x - p.x0, p.y - p.y0) > 8) { p.used = 1; const g = groundAt(p.x, p.y); if (g) moveGhost(g.x + p.carry.x, g.z + p.carry.z); } return; } if (ptr.size === 2) { const [a, o] = [...ptr.values()], d = Math.hypot(a.x - o.x, a.y - o.y); zoom = clamp(zoom * pinch / d, .6, 1.5); pinch = d; p.used = 1; return; } if (e.pointerType !== 'mouse' && !fish && (stick || Math.hypot(p.x - p.x0, p.y - p.y0) > 14)) { stick = p; p.used = 1; } });
const up = e => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); pressed = false; if (p === stick) stick = null; if (p && !p.used && !(p.carry && ghost) && e.type === 'pointerup') tap(e.clientX, e.clientY, e.pointerType === 'mouse'); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); zoom = clamp(zoom * (1 + Math.sign(e.deltaY) * .08), .6, 1.5); }, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
function doAct() { if (HOME.fixing) return HOME.addRoom(); if (ghost) return confirmBuild(); if (sail) return land(); if (fish) return fishTap(); const e = nearest(); if (e) use(e); else if (waterSpot() && S.dur.rod > 0) cast(); }
const ROLL = .5; // 구르는 시간(초)
function roll() { if (pl.roll > 0 || pl.climb || fish || sail || !playing) return; if (S.sta < 22) return pop('기력이 부족합니다', 1); S.sta -= 22; pl.roll = ROLL; burst(pl.x, Math.max(0, height(pl.x, pl.z)) + .15, pl.z, 0xd9c9a0, 6); pl.act = pl.goal = null; const m = wish(); if (m) pl.dir = Math.atan2(m.x, m.z); sfx('swing'); }
addEventListener('keydown', e => { if (e.target.matches('input,textarea') || e.ctrlKey || e.metaKey) return; if (keys[e.code]) return; keys[e.code] = 1; audio(); if (e.code === 'Escape') { if (big.on) openMap(false); else if (HOME.fixing) HOME.close(); else if (ghost) cancelBuild(); else sheet(null); return; } if (!playing) return; if (e.code === 'KeyM') return openMap(); if (big.on) { ({ Equal: () => bigZoom(1.4), NumpadAdd: () => bigZoom(1.4), Minus: () => bigZoom(1 / 1.4), NumpadSubtract: () => bigZoom(1 / 1.4) }[e.code] || (() => { }))(); return; } const m = { KeyI: 'bag', KeyC: 'craft', KeyB: 'build', KeyV: 'town' }[e.code]; if (m) return toggle(m); if (paused) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (HOME.fixing && e.code !== 'KeyE' && e.code !== 'KeyN') return; ({ KeyE: doAct, KeyN: () => { const b = HOME.nearHome(); HOME.fixing ? HOME.close() : b && HOME.open(b); }, KeyF: attack, Space: () => fish ? fishTap() : roll(), KeyQ: quickEat, KeyT: nextWeapon, ...Object.fromEntries(ARMS.map((k, i) => ['Digit' + (i + 1), () => S.dur[k] > 0 || !k ? equip(k) : pop(`${ITEMS[k].n}이(가) 없습니다`, 1)])), KeyG: fishTap, KeyR: () => turnGhost(e.shiftKey ? -1 : 1), Enter: () => { if (ghost) confirmBuild(); } }[e.code] || (() => { }))(); });
addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; ptr.clear(); stick = null; pressed = false; });
function wish() { if (HOME.fixing) return null; let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), z = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0); if (stick) { x = (stick.x - stick.x0) / 46; z = (stick.y - stick.y0) / 46; } const l = Math.hypot(x, z); return l < .15 ? null : { x: x / Math.max(1, l), z: z / Math.max(1, l) }; }

// ---- 매 순간
function step1(dt) {
  dt = tempo(dt); clock += dt; S.t += dt; const night = isNight(); pl.cd -= dt; pl.hurt -= dt; pl.swing -= dt;
  if (pl.next && pl.cd <= 0) { if (pl.next > clock) attack(); pl.next = 0; }
  let m = wish(), sp = 6.2 * (weight() > cap() ? .6 : 1) * (pl.under ? caveSlow() : awash(pl) ? S.gear.vest ? .7 : .48 : rel(pl.x, pl.z) < -.1 ? .6 : 1);
  if (ride) sp = rideSpeed(sp, dt);
  if (m && fish && fish.ph !== 'reel') endFish(); if (fish) m = null; if (m) { pl.goal = null; if (pl.act) { pl.act = null; hold(); } }
  if (pl.climb) { HOME.climbStep(dt); m = null; } else if (sail) { sailStep(m, dt); m = null; } else if (pl.roll > 0) { pl.roll -= dt; m = { x: Math.sin(pl.dir), z: Math.cos(pl.dir) }; sp = 13.5 * (.45 + .55 * pl.roll / ROLL); }
  else if (!m && pl.goal && !pl.act && !fish) { const g = pl.goal, o = g.e || g; if (g.type === 'hit' && (g.e.dead || g.e.gone)) { pl.goal = null; } else if (g.type === 'use' && !alive(g.e)) pl.goal = null; else { const nav = HOME.steer(g, o), d0 = dist(o, pl), d = nav?.d ?? d0, stop = g.type === 'go' ? .25 : g.e?.kind === 'cv' ? reachOf(g.e) - .1 : g.e?.kind === 'room' && !HOME.inside(g.e) || pl.lv > 0 && g.e.kind !== 'room' ? -1 : g.type === 'use' ? reachOf(g.e) - .1 : (ITEMS[S.weapon]?.range || 2) + BEASTS[g.e.k].rad - .3; if (nav?.end) { pl.goal = null; if (ride) pop('내려서 들어가세요', 1); } else if ((g.type === 'go' ? d : d0) <= stop && !(g.type === 'go' && nav) || g.type === 'go' && against(g)) { if (g.type === 'go') pl.goal = null; else if (g.type === 'use') use(g.e); else attack(1); } else { const to = nav || (g.e?.kind === 'room' ? { x: o.sx ?? o.x, z: o.sz ?? o.z } : o), l = Math.max(.01, dist(to, pl)), f = nav || pl.room ? Math.min(1, l / (sp * dt || 1)) : 1; m = { x: (to.x - pl.x) / l * f, z: (to.z - pl.z) / l * f }; g.t = (g.t || 0) + dt; if (g.bd === undefined || d < g.bd - .15) { g.bd = d; g.t = 0; } if (g.t > .9 && g.type !== 'hit') pl.goal = null; } } }
  if (m && pl.perch) climbDown(); const ox = pl.ox = pl.x, oz = pl.oz = pl.z; if (m) { const v = sp * dt, lim = floorLim(pl.x, pl.z), h0 = height(ox, oz); const go = (dx, dz) => { if (pl.under) { pl.x += dx; pl.z += dz; return 1; } const h = height(pl.x + dx, pl.z + dz); if ((h > lim || h > h0 && h0 < lim) && (!gape || pl.roll > 0 || pl.lv > 0 || !inRift(pl.x + dx, pl.z + dz, .3) || inRift(ox, oz, .3)) && (pl.roll > 0 || pl.lv > 0 || !molten(pl.x + dx, pl.z + dz, .3) || molten(ox, oz, .3))) { pl.x += dx; pl.z += dz; return 1; } }; go(m.x * v, m.z * v) || go(m.x * v, 0) || go(0, m.z * v); pl.dir = Math.atan2(m.x, m.z); push(pl, .35); if (!pl.under && height(pl.x, pl.z) < Math.min(lim - .1, h0)) { pl.x = ox; pl.z = oz; } }
  const went = pl.climb ? 1 : m ? Math.hypot(pl.x - ox, pl.z - oz) / (sp * dt || 1) : 0; pl.mv = lerp(pl.mv, clamp(went * 2 - .3, 0, 1), Math.min(1, dt * 12)); // 막혀서 나아가지 못하면 걷는 동작도 멈춘다
  if (pl.act) { const a = pl.act; a.t -= dt; if (a.type === 'gather') { if (a.t < .28 && !a.s) { a.s = 1; pl.swing = .28; } if (a.t <= 0) { a.t = Math.max(.38, .58 - lv('gather') * .02); a.s = 0; gatherHit(a); } } else if (a.type === 'dig') digStep(a, dt); else if (a.t <= 0) { pl.act = null; const e = a.e; if (alive(e)) { for (const [k, n] of Object.entries(BEASTS[e.k].drop)) give(k, n + (Math.random() < lv('hunt') * .05 ? 1 : 0)); sfx('craft'); vanish(e); } } }
  // 생존 수치
  const fire = HOME.warm() || S.blds.some(b => (b.k === 'fire' || b.k === 'kiln') && dist(b, pl) < 6 && !drowned(b) || b.k === 'brazier' && dist(b, pl) < 9 && !broken(b)), torch = night && S.dur.torch > 0; if (torch) { S.dur.torch -= dt; if (S.dur.torch <= 0) { delete S.dur.torch; toast('횃불이 꺼졌습니다'); heldNow = ''; } }
  S.food = Math.max(0, S.food - dt * .17); S.sta = Math.min(100, S.sta + dt * (pl.act ? 5 : m ? 11 : 20) * (S.gear.charm ? 1.4 : 1) * (S.food > 15 ? 1 : .5)); S.warm = clamp(S.warm + dt * (pl.under ? caveWarm() : warmRate(fire, night, (pl.room ? .4 : 1) * (torch ? .5 : 1) * (S.gear.armor ? .5 : 1) * (S.gear.quilt ? .5 : 1) * (S.gear.pouch ? .4 : 1))), 0, 100); weatherStep(dt, fire || !!pl.room || !!pl.under); perilStep(dt);
  if (S.food <= 0) S.hp -= dt * .8; if (S.warm <= 0) S.hp -= dt * 1.2; if (S.food > 35 && S.warm > 10 && S.hp > 0) S.hp = Math.min(100, S.hp + dt * .55); if (S.hp <= 0) return die();
  if (night && !S.seen.night) { S.seen.night = 1; toast('밤이 되었습니다. 불 곁에서 몸을 녹이고 칼깃이를 조심하세요'); } if (S.food < 20 && !S.seen.hungry) { S.seen.hungry = 1; toast('배가 고픕니다. 먹기 단추를 누르세요'); }
  landStep(dt); for (const e of beasts) if (e.dead || e.gone || Math.abs(e.x - pl.x) < MID) beastStep(e, dt); /* 바다 건너 생물은 쉬게 둔다 */ if (!playing) return; if (fish) fishStep(dt); folkStep(dt); questStep();
  petStep(dt); HOME.step();
  for (let i = shots.length; i--;) { const q = shots[i], tx = q.e.x - q.x, tz = q.e.z - q.z, d = Math.hypot(tx, tz); q.a = Math.atan2(tx, tz); const v = 30 * dt; if (d < v + .6) { hitBeast(q.e, q.dmg, q.w); shots.splice(i, 1); } else { q.x += tx / d * v; q.z += tz / d * v; } }
  for (const n of nodes) { if (n.hp <= 0 && n.back && S.t > n.back && !dormant(n)) { n.hp = NODES[n.k].hp; n.grow = .05; n.back = 0; delete S.nodes[n.id]; } if (n.grow < 1) { n.grow = Math.min(1, n.grow + dt * .8); drawNode(n); } if (n.shake > 0) { n.shake -= dt; drawNode(n, n.shake > 0 ? Math.sin(n.shake * 50) * n.shake * .35 : 0); } }
  for (const b of S.blds) { if (b.grow != null && !(b.k === 'farm' && drowned(b)) && !frozenBld(b)) { const o = b.grow; b.grow += dt * (b.k === 'farm' ? cropRate() : 1); if (Math.floor(o / 20) !== Math.floor(b.grow / 20)) cropDraw(b); } const g = bMesh.get(b); if (g && g.scale.x < 1) g.scale.setScalar(Math.min(1, g.scale.x + dt * 3.2)); } S.x = pl.x; S.z = pl.z; if (pl.under) { const d = caveFront(pl.under); S.x = d.x; S.z = d.z; }
}
// 시각별 하늘: [시, 하늘색, 햇빛색, 햇빛, 주변광색, 주변광]
const SKY = [[0, 0x24407a, 0xa9c4ff, .5, 0x7f9ae8, .52], [4.6, 0x24407a, 0xa9c4ff, .5, 0x7f9ae8, .52], [6, 0xffc3a6, 0xffc48f, 1.05, 0xead8f4, .56], [8, 0xbfeaf0, 0xfff0cf, 1.28, 0xc4d4ff, .58], [16, 0xbfeaf0, 0xfff0cf, 1.28, 0xc4d4ff, .58], [18.4, 0xffb08c, 0xffa869, 1.16, 0xe6cdf0, .55], [20, 0x3a4c8c, 0xb4beff, .54, 0x8f9ce8, .52], [24, 0x24407a, 0xa9c4ff, .5, 0x7f9ae8, .52]];
// 구르기: 몸을 웅크리고, 몸 한가운데를 축으로 바라보는 쪽을 향해 한 바퀴 구른다
function rollPose(g) {
  g.rotation.order = 'YXZ'; g.rotation.x = 0; g.scale.setScalar(1); g.head.rotation.x = 0; g.hand.visible = !(pl.roll > 0); if (!(pl.roll > 0)) return;
  const p = clamp(1 - pl.roll / ROLL, 0, 1), tuck = smooth(0, .22, p) * smooth(1, .74, p), a = smooth(.04, .94, p) * 6.2832, c = .95, v = 1 - .12 * tuck, lift = lerp(c, .52, tuck), y = g.rotation.y = pl.dir;
  g.scale.setScalar(v); g.rotation.x = a; g.position.x -= Math.sin(y) * Math.sin(a) * c * v; g.position.z -= Math.cos(y) * Math.sin(a) * c * v; g.position.y += lift - Math.cos(a) * c * v;
  g.legs.forEach((l, i) => { l.rotation.x = -2.1 * tuck - i * .1 * tuck; g.shin[i].rotation.x = 2.25 * tuck; g.foot[i].rotation.x = .4 * tuck; }); g.arms.forEach((l, i) => { bendArm(g, i, -1.1 * tuck, -.95 * tuck); l.rotation.z = (i ? -1 : 1) * .1 * tuck; }); g.head.rotation.set(.5 * tuck, 0, 0); g.chest.rotation.set(.42 * tuck, 0, 0); g.body.rotation.set(.3 * tuck, 0, 0);
}
const cA = new THREE.Color(), camAt = V3(0, 0, 0); let titleA = 0;

function draw(dt) {
  const onTitle = !$('title').hidden, h = onTitle ? 17.6 : hour(); let i = 0; while (SKY[i + 1][0] < h) i++; const a = SKY[i], z = SKY[i + 1], k = (h - a[0]) / (z[0] - a[0]), mix = (t, n) => t.setHex(a[n]).lerp(cA.setHex(z[n]), k).convertSRGBToLinear();
  mix(scene.background, 1); scene.fog.color.copy(scene.background); mix(sun.color, 2); sun.intensity = lerp(a[3], z[3], k); mix(hemi.color, 4); hemi.intensity = lerp(a[5], z[5], k); weatherDraw(dt, onTitle); perilDraw(dt, onTitle); const U = water.material.uniforms; U.time.value = clock; U.fogC.value.copy(scene.background); U.lit.value.copy(sun.color).multiplyScalar(sun.intensity * .5).add(cA.copy(hemi.color).multiplyScalar(hemi.intensity * .5));
  if (!nodeAt || Math.hypot(camAt.x - nodeAt.x, camAt.z - nodeAt.z) > 4 || playing && Math.abs(camZoom() * (1 + cam.aspect) / nodeZoom - 1) > .06) refreshNodes(camAt.x, camAt.z);
  inkU.inkL.value = clamp(.25 + sun.intensity * .6, .3, 1); FX.time.value = clock; FX.rim.value.copy(sun.color).multiplyScalar(sun.intensity * .16).add(cA.copy(hemi.color).multiplyScalar(.06)); sky.position.copy(cam.position); sky.material.uniforms.lo.value.copy(scene.background); sky.material.uniforms.hi.value.copy(hemi.color).multiply(cA.setRGB(.16, .36, .55)).multiplyScalar(clamp(sun.intensity * .9, .12, 1.1)); sky.material.uniforms.sunC.value.copy(sun.color).multiplyScalar(sun.intensity * .6);
  HOME.draw(); const sy = seaAt(pl.x, pl.z), y1 = pl.under ? CAVE_Y : pl.climb ? pl.climb.y : pl.perch ? height(pl.perch.x, pl.perch.z) + DECK : Math.max(HOME.floorY(pl.x, pl.z, pl.lv), tide > 0 ? sy - 1.05 : frozenSea(pl.x, pl.z) ? 0 : -9), y = pl.fy = pl.fy == null || Math.abs(pl.fy - y1) > 3 ? y1 : lerp(pl.fy, y1, Math.min(1, dt * 16)), look = HOME.focus(), g = pl.mesh, night = isNight(); g.position.set(pl.x, pl.under ? y : Math.max(y, Math.min(0, sy) - .6), pl.z); let da = pl.dir - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(da), Math.cos(da)) * Math.min(1, dt * 14); pose(g, clock, pl.mv); rollPose(g); g.visible = !(pl.hurt > 0 && Math.sin(clock * 50) > .3) && !(HOME.fixing?.b === pl.room?.b && HOME.fixing?.f < pl.lv);
  if (pl.swing > 0) { const q = pl.swing / .3; bendArm(g, 1, -2.2 * q - .3, -.35 - .6 * q); } else if (fish) bendArm(g, 1, -.3, -.6); if (pl.act?.type === 'butcher') kneel(g); else if (pl.torch.visible && !(pl.roll > 0)) bendArm(g, 0, -.5, -1); if (pl.act?.type !== 'butcher' && !(pl.roll > 0)) g.body.rotation.x = 0; armsDraw();
  if (ride) rideDraw(); boatDraw(dt); water.position.x = camAt.x; water.position.z = camAt.z;
  if (playing) { camAt.lerp(cA.v = look ? V3(look.x, Math.max(0, height(look.x, look.z - 3)) + 1 + look.y, look.z) : V3(pl.x, (pl.under ? y : Math.max(0, sy, y)) + 1, pl.z + (ghost && BUILDS[ghost.k].water ? 7 : 0)), Math.min(1, dt * 7)); const zf = camZoom(); cam.position.set(camAt.x, camAt.y + 21 * zf, camAt.z + 18.5 * zf); cam.lookAt(camAt.x, camAt.y, camAt.z - .5); if (shakeX || shakeY) { cam.position.x += shakeX; cam.position.y += shakeY; } }
  else if (!$('title').hidden) { titleA += dt * (still ? 0 : .02); camAt.set(pl.x, 1, pl.z); cam.position.set(pl.x + Math.sin(titleA) * 5 - 5, 4.6, pl.z + 15); cam.lookAt(pl.x + (cam.aspect > 1 ? -2 : 0), cam.aspect > 1 ? 5.2 : 4.4, pl.z - 10); }
  const zs = 24; sun.target.position.set(Math.round(camAt.x), 0, Math.round(camAt.z)); sun.position.set(sun.target.position.x - 20, 42, sun.target.position.z + zs - 6);
  const L = S.blds.filter(b => BUILDS[b.k].light).map(b => ({ x: b.x, z: b.z, y: b.k === 'home' ? 1.9 + (pl.room?.b === b ? pl.lv * 2.1 : 0) : b.k === 'lamp' ? 1.9 : b.k === 'light' || b.k === 'light2' || b.k === 'light3' || b.k === 'light4' || b.k === 'light5' ? 7 : b.k === 'stilt' ? 4 : b.k === 'censer' ? 1.9 : 1.1, d: dist(b, pl) })).filter(o => o.d < 40).sort((p, q) => p.d - q.d); if (night && S.dur.torch > 0) L.unshift({ x: pl.x + .4, z: pl.z + .3, y: 2.2 });
  if (night) petLamp(L);
  const dark = clamp((.95 - sun.intensity) * 2.3, 0, 1); lamps.forEach((l, i) => { const o = L[i]; l.intensity = o ? (.3 + dark * 2.6) * (1 + Math.sin(clock * 11 + i * 2) * .06) : 0; if (o) l.position.set(o.x, Math.max(0, height(o.x, o.z)) + o.y, o.z); });
  for (const [b, m] of bMesh) if (m.flame) { const v = b.k === 'kiln' ? .6 : 1; m.flame.visible = !drowned(b); m.flame.scale.set(v * (1 + Math.sin(clock * 9 + b.id) * .1), v * (1.05 + Math.sin(clock * 13 + b.id) * .18), v); }
  const lh = S.lit && S.blds.find(b => b.k === 'light'); beam.visible = !!lh; if (lh) { beam.position.set(lh.x, height(lh.x, lh.z) + 7, lh.z); beam.rotation.set(0, clock * .5, 0); beam.material.opacity = .04 + dark * .16; }
  let wi = 0; for (const e of beasts) if (e.st === 'wind' && !e.dead && !e.gone && wi < 4) { const w = warn[wi++]; w.visible = true; w.position.set(e.ax, height(e.ax, e.az) + .12, e.az); w.scale.set(e.ar, 1, e.ar); w.f.scale.setScalar(clamp(1 - e.t / e.wt, .01, 1)); } while (wi < 4) warn[wi++].visible = false;
  const go = pl.goal || (playing && !paused && target && !sail && (target.kind === 'bld' || target.kind === 'beast') ? { type: 'near', e: target } : null), mt = go ? go.e || go : null; marker.visible = !!mt && playing; if (mt) { const r = go.type === 'go' ? .45 + Math.sin(clock * 6) * .08 : go.type === 'hit' ? BEASTS[mt.k].rad + .4 : mt.kind === 'bld' && mt.k !== 'home' ? BUILDS[mt.k].r + .2 : mt.kind === 'beast' || mt.kind === 'mate' ? BEASTS[mt.k].rad + .3 : .9; marker.position.set(mt.x, Math.max(seaAt(mt.x, mt.z), groundY(mt.x, mt.z)) + .1, mt.z); marker.scale.set(r, 1, r); marker.material.color.setHex(go.type === 'hit' ? 0xff5f45 : go.type === 'near' ? 0xffd36b : 0xffffff); }
  shotMesh.forEach((m, i) => { const q = shots[i]; m.visible = !!q; if (q) { m.position.set(q.x, q.y, q.z); m.rotation.y = q.a || 0; } }); for (const m of bits) if (m.t > 0) { m.t -= dt; m.v.y -= 13 * dt; m.position.addScaledVector(m.v, dt); m.rotation.x += dt * 9; if (m.t <= 0) m.visible = false; }
  motes.material.uniforms.at.value.set(camAt.x, Math.max(0, height(camAt.x, camAt.z)), camAt.z); motes.material.uniforms.px.value = renderer.getPixelRatio() * innerHeight / 800; motes.material.uniforms.col.value.setRGB(...(dark > .3 ? [.75, .95, .35] : [.5, .45, .3])); for (const o of glows) o.material.opacity = o.op * (.25 + dark * .75) * (.92 + Math.sin(clock * 7 + o.id) * .08);
  caveDraw(dt); cam.updateMatrixWorld(); FX.hero.value.set(pl.x, (pl.under ? y : Math.max(0, sy - .9, y)) + .9, pl.z).applyMatrix4(cam.matrixWorldInverse); if (!playing) FX.hero.value.z = 1e3;
  renderer.render(scene, cam);
}

// ---- 저장
const dump = () => JSON.stringify({ ...S, savedAt: Date.now(), blds: S.blds.map(({ id, k, x, z, ry, grow, big, cells, ed, roof, dm, br, gate }) => ({ id, k, gate, dm: dm && +dm.toFixed(1), br, x: +x.toFixed(2), z: +z.toFixed(2), ry: +ry.toFixed(4), grow, big, cells, ed, roof })) });
let saveBad = false;
function save() { if (!S || !S.started) return; try { localStorage.setItem(SAVE_KEY, dump()); saveBad = false; } catch { if (!saveBad) toast('이 브라우저에는 저장할 수 없습니다. 설정에서 저장 코드를 복사해 두세요'); saveBad = true; } cloudSave(); }
function parseSave(t) { try { const d = JSON.parse(t); if (d && d.v === 1 && Array.isArray(d.blds) && Array.isArray(d.folk) && isFinite(d.x) && isFinite(d.z) && d.blds.every(b => BUILDS[b.k] && isFinite(b.x) && isFinite(b.z))) { const f = fresh(), o = { ...f, ...d, sk: { ...f.sk, ...d.sk } }; for (const bag of [o.inv, o.stock]) for (const k in bag) if (!ITEMS[k] || !(bag[k] > 0)) delete bag[k]; o.folk = o.folk.filter(p => ROLES[p.role]).map(p => ({ ...p, n: String(p.n).slice(0, 12) })); if (!(Number.isFinite(o.flag?.x) && Number.isFinite(o.flag?.z))) delete o.flag; return HOME.tidy(tidySea(tidyArms(tidyPets(o)))); } } catch { } return null; }
const readLocal = () => { try { return parseSave(localStorage.getItem(SAVE_KEY)); } catch { return null; } };
function load(d) {
  endFish(); cancelBuild(); for (const m of bMesh.values()) scene.remove(m); bMesh.clear(); while (folk.length) scene.remove(folk.pop().mesh); shots.length = 0;
  S = d || fresh(); pl.x = S.x; pl.z = S.z; pl.goal = pl.act = null; pl.roll = 0; for (const n of nodes) { const o = S.nodes[n.id]; n.hp = o ? o[0] : NODES[n.k].hp; n.back = o ? o[1] : 0; n.grow = 1; n.shake = 0; if (!o && n.id >= LATE && S.blds.some(b => b.k === 'home' ? HOME.gap(b, n.x, n.z) < .8 : Math.hypot(b.x - n.x, b.z - n.z) < roomOf(b) + .6)) { n.hp = 0; n.back = S.t + 1e9; S.nodes[n.id] = [0, n.back]; } drawNode(n); }
  seaLoad(); S.blds.forEach(addMesh); syncFolk(); for (const e of beasts) { place(e); drawBeast(e, .1); } const boss = beasts.find(e => e.k === 'swell'); if (S.bossBack > S.t) { boss.gone = S.bossBack; boss.mesh.visible = false; } heldNow = undefined; hold(); dirty = true;
}
// 처음 화면에 생물을 세워 둔다
function titleCast() { [['neck', -3.2, -3.5, .5], ['slate', 5.5, -4.5, -.5], ['crab', 3, 3, .3], ['neck', -7, -7, 1]].forEach(([k, x, z, d], i) => { const e = beasts.filter(o => o.k === k)[i === 3 ? 1 : 0]; Object.assign(e, { x: pl.x + x, z: pl.z + z, dir: d, dead: 0, gone: 0 }); e.mesh.visible = true; e.mesh.rotation.set(0, d, 0); drawBeast(e, .1); }); }
function begin(d) { HOME.close(); pl.room = pl.nav = pl.climb = null; pl.lv = 0; load(d); S.started = 1; playing = true; paused = false; $('title').hidden = true; $('hud').hidden = false; camAt.set(pl.x, 1, pl.z); save(); if (!d) toast('파도에 떠밀려 낯선 섬에 닿았습니다. 왼쪽 위 목표를 따라가 보세요'); }
// 클라우드 저장(claude.ai 링크에서만): 본인만 볼 수 있는 칸에 둔다
let cloud = null, cloudT = 0, cloudBusy = false;
async function cloudInit() { try { if (!window.claude?.use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; const ref = db.doc(`data/users/${id}/save`), snap = await ref.get(); if (snap.metadata?.fromCache && !snap.exists) return; const d = snap.exists && parseSave(snap.data().body); cloud = ref; if (d && !playing) offer(d); } catch (e) { console.warn('cloud save off', e); } }
async function cloudSave() { if (!cloud || cloudBusy || Date.now() - cloudT < 45000) return; cloudBusy = true; cloudT = Date.now(); try { await cloud.set({ body: dump(), at: Date.now() }); } catch (e) { console.warn(e); } cloudBusy = false; }

// ---- 시작
let last = 0, saveT = 0, slow = 0, frames = 0; load(null); titleCast();
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; if (window.__hold) return; const dt = Math.min(.05, Math.max(0, raw)); if (raw > .5) { draw(.016); return; }
  if (playing && !paused) { for (let left = Math.min(.2, Math.max(0, raw)); left > .001 && playing && !paused; left -= .05) step1(Math.min(.05, left)); if ((saveT += dt) > 15) { saveT = 0; save(); } } else { clock += dt; pl.mv = lerp(pl.mv, 0, Math.min(1, dt * 12)); if (!$('title').hidden) for (const e of beasts) if (dist(e, pl) < 20) drawBeast(e, dt); } draw(dt); hud(dt);
  if (raw > .03) slow++; if (++frames === 90) { if (slow > 50 && ratio > 1) { ratio = Math.max(1, ratio * .75); resize(); } else if (slow > 50 && !lite && !gfxSet && playing) { setLite(true); toast('부드럽게 움직이도록 그래픽을 가볍게 낮추었습니다. 설정에서 바꿀 수 있습니다'); } slow = frames = 0; }
}
