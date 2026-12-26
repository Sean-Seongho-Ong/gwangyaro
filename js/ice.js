// 빙하시대: 다섯 번째 등대를 밝힌 사흘 뒤부터 나흘 동안 하나로 이어진 땅(join.js)이 얼어붙는다. volcano.js 다음, map.js 앞에 읽는다
// 저장하는 것은 시작 시각(S.frost)뿐이고, 지금 얼마나 얼었는지는 게임 시각만으로 정해진다
const ICE_WAIT = DAY * 3, ICE_LEN = DAY * 4, ICE_RAMP = 45, icy = { t: -1, s: null, v: 0, ph: 'calm', left: 0 };
// ph: calm 아직, warn 하루 전부터, on 빙하시대, thaw 녹는 중, past 지나감. v: 언 정도 0~1
function iceNow() {
  if (icy.t === S.t && icy.s === S) return icy; icy.t = S.t; icy.s = S; icy.v = 0; icy.ph = 'calm'; icy.left = 0; if (!(S.frost >= 0)) return icy; const s = S.t - S.frost;
  if (s < 0) { if (s > -DAY) icy.ph = 'warn'; icy.left = -s; } else if (s < ICE_LEN) { icy.ph = 'on'; icy.v = smooth(0, ICE_RAMP, s); icy.left = ICE_LEN - s; } else if (s < ICE_LEN + ICE_RAMP) { icy.ph = 'thaw'; icy.left = ICE_LEN + ICE_RAMP - s; icy.v = smooth(ICE_RAMP, 0, s - ICE_LEN); } else icy.ph = 'past'; return icy;
}
const iced = () => !!S && iceNow().v > .6, frozenSea = (x, z) => iced() && !isPool(x, z), chilly = () => iced();
// 독안개와 홍수의 한 차례가 빙하시대와 겹치면 쉰다
const icedOver = (t0, p) => S.frost >= 0 && t0 + p.warn + p.on + p.after > S.frost - 20 && t0 < S.frost + ICE_LEN + ICE_RAMP;
// 밭과 통발은 불돌화로 곁에서만 자란다
const frozenBld = b => dryTrap(b) || (b.k === 'farm' || b.k === 'trap') && chilly(b.x) && !S.blds.some(o => o.k === 'brazier' && !broken(o) && dist(o, b) < 9);
// 온기가 변하는 빠르기. 낮에도 춥고, 모닥불만으로는 천천히 데워진다
function warmRate(fire, night, mods) { const hot = S.blds.some(b => b.k === 'brazier' && dist(b, pl) < 9 && !broken(b)); if (!pl.room && chilly(pl.x)) mods = Math.max(mods, .22); if (!iced()) return fire ? 7 : night ? -.62 * mods : 2; if (lead() && PETS[lead().k].hot && (ride || dist(mateOf(lead()), pl) < 7)) mods *= .6;
  return fire ? hot ? 6.5 : 2 : (night ? -1.5 : -.95) * mods; }
{ const g0 = groundY; groundY = (x, z) => frozenSea(x, z) ? Math.max(g0(x, z), 0) : g0(x, z); const f0 = floorLim; floorLim = (x, z) => iced() ? -99 : f0(x, z); const d0 = deepNear; deepNear = b => iced() ? undefined : d0(b); const b0 = board; board = b => iced() ? pop('배가 얼음에 갇혔습니다. 언 바다를 걸어서 건널 수 있습니다', 1) : b0(b); }
const SOFT = new Set(['bush', 'melon', 'herb']), dormant = n => SOFT.has(n.k) && chilly(n.x); // 얼어 있는 동안 다시 돋지 않는 풀
const onIce = () => !sail && !(pl.lv > 0) && !pl.perch && height(pl.x, pl.z) < -.3 && frozenSea(pl.x, pl.z), iceHole = (x, z) => frozenSea(x, z) && height(x, z) < -.9;
Object.assign(ITEMS, { smelt: { n: '얼음빙어', w: .5, food: 9, fish: 1, m: [...fishParts(0xb9dcec, 0xf4fbff)] } }); FISH.smelt = { sea: 1, lake: 1, ice: 1, pull: .9, len: 5, w: 22 };
let iFor = null, iPh = null, preyT = 50, iceFrom = null, edgeT = 0;
function iceStep(dt) {
  if (iFor !== S) { iFor = S; iPh = null; iceFrom = null; preyT = 50; }
  if (S.lit5 && !(S.frost >= 0)) { S.frost = Math.max(S.lit5 + ICE_WAIT, S.t + DAY); icy.t = -1; dirty = true; }
  const f = iceNow(); if (f.ph === 'warn' && !S.seen.snow && !sail) { S.seen.snow = 1; dirty = true;
    tale('첫눈이 내립니다', '하늘의 별돌이 앞세운 먼지가 해를 가립니다. 하루 뒤면 온 땅이 얼어붙는 빙하시대(ice age)가 나흘 동안 이어집니다. 어디서든 버틸 수 있지만 낮에도 몸이 식습니다. 집에 불돌화로를 세우거나 굴에 화덕을 놓고, 솜누비옷과 불돌주머니를 챙기고, 먹을거리를 쌓아 두세요.'); }
  if (f.ph !== iPh) { if (iPh !== null) { if (f.ph === 'on') { S.seen.ice = 1; toast('빙하시대가 시작되었습니다. 집이나 굴에서 나흘을 버티세요'); sfx('roar'); } else if (f.ph === 'thaw' && !doomOn) { toast('얼음에 금이 갑니다. 서둘러 뭍으로 오르세요'); sfx('roar'); } else if (f.ph === 'past' && !S.thawed) { S.thawed = 1; if (!doomOn) tale('얼음이 물러갑니다', '나흘의 추위를 견뎌 냈습니다. 소금못이 다시 녹고 밭에 싹이 돋습니다. 하지만 별돌은 손에 잡힐 듯 커진 채 하늘에 떠 있습니다. 마을을 튼튼히 하고 먹을거리를 채워 두세요.'); } } else if (f.ph === 'past') S.thawed = 1; if (f.ph === 'on') S.seen.ice = 1; iPh = f.ph; dirty = true; }
  if (sail && iced()) { sailV = 0; sail = null; pl.goal = null; S.moor = null; toast('배가 얼음에 갇혔습니다. 얼음 위를 걸어서 갈 수 있습니다'); dirty = true; }
  // 언 바다 끝에는 눈보라가 친다
  if (S.lit5 && !S.seen.rise) { S.seen.rise = 1; dirty = true; tale('가운데 바다가 열립니다', '다섯 등대의 빛이 둥글게 이어지자, 그 한가운데에서 가장 큰 섬 한별섬이 안개를 벗고 떠올랐습니다. 그리고 바다가 물러나기 시작합니다. 사흘에 걸쳐 바다 밑이 솟아올라 여섯 섬이 하나의 땅으로 이어지고, 그 뒤에 빙하시대(ice age)가 옵니다. 머물 곳을 정해 집이나 굴을 마련하세요.'); }
  if (iced() && !pl.under) { const p = ringOf(pl.x, pl.z), d = Math.hypot(p.x, p.z); if (d > RIM_R) { pl.x -= p.x * (1 - RIM_R / d); pl.z -= p.z * (1 - RIM_R / d); pl.goal = null; if (edgeT <= 0) { edgeT = 6; toast('눈보라에 막혀 더 나아갈 수 없습니다'); } } edgeT -= dt; if (height(pl.x, pl.z) < -.3) hop(pl.x, pl.z);
    if (!onIce() && !sail) { const L = landAt(pl.x); if (iceFrom !== null && L !== iceFrom && height(pl.x, pl.z) > .3) { if (!S.seen.icewalk) { S.seen.icewalk = 1; dirty = true; } reached(L); } if (height(pl.x, pl.z) > .3) iceFrom = L; } else if (!S.seen.onice) { S.seen.onice = 1; toast('바다가 단단히 얼었습니다. 걸어서 다른 섬까지 갈 수 있습니다', 1); }
    prowl(dt); }
  else if (!sail && !pl.perch && !(pl.lv > 0) && !(tide > 0) && height(pl.x, pl.z) < -1.2 && !isPool(pl.x, pl.z)) { const p = shoreNear(pl.x, pl.z); if (p) { pl.x = p.x; pl.z = p.z; pl.goal = pl.act = null; endFish(); S.warm = Math.min(S.warm, 25); toast('얼음이 꺼져 가까운 뭍까지 헤엄쳐 나왔습니다. 어서 몸을 녹이세요'); dirty = true; } }
}
// 걸어서 닿은 섬도 배로 닿은 것과 같게 적는다
function reached(L) { const k = [null, 'land', 'land3', 'land4', 'land5', 'land6'][L]; if (k && !S[k]) S[k] = { x: pl.x, z: pl.z }; const n = [null, 'east', 'flat', 'rift', 'ember', 'hub'][L]; if (n && !S.seen[n]) { S.seen[n] = 1; if (L === 5) { toast('가운데 섬, 한별섬에 닿았습니다', 1); sfx('quest'); } } [null, openEast, openFlat, openRift, openAsh, openHub][L]?.(); }
function shoreNear(x, z) { const p = ringOf(x, z); for (let r = 1; r < 300; r += r < 12 ? 1 : 3) for (let i = 0; i < 24; i++) { const a = i * .2618, { x: u, z: w } = toLand(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r); if (height(u, w) > .4 && !nearNodes(u, w, 1.8).some(n => NODES[n.k].col)) return { x: u, z: w }; } }
// 굶주린 맹수가 마을로 내려온다. 불빛은 겁내지 않지만 파수꾼과 집 안은 피한다
function prowl(dt) {
  if ((preyT -= dt) > 0) return; preyT = 50 + Math.random() * 30; const h = S.blds.filter(b => (BUILDS[b.k].sleep || b.k === 'fire' || b.k === 'brazier') && landAt(b.x) === landAt(pl.x) && dist(b, pl) < 40)[0]; if (!h) return;
  const pack = beasts.filter(e => BEASTS[e.k].ai === 'hunt' && !BEASTS[e.k].boss && !e.dead && !e.gone && !e.on && landAt(e.x) === landAt(h.x) && dist(e, pl) > 24).sort((a, b) => dist(a, h) - dist(b, h)).slice(0, isNight() ? 4 : 3), a = Math.random() * 6.28; let n = 0;
  for (const e of pack) for (let i = 0; i < 12; i++) { const q = a + n * .25 + i * .5, x = h.x + Math.sin(q) * 25, z = h.z + Math.cos(q) * 25; if (height(x, z) > .8 && Math.hypot(x - pl.x, z - pl.z) > 21) { Object.assign(e, { x, z, hx: h.x + Math.sin(q) * 9, hz: h.z + Math.cos(q) * 9, prowl: S.t + 70, st: 'walk', t: 2 }); n++; break; } }
  if (n) toast('굶주린 맹수가 마을 가까이 내려왔습니다'); }
const prowling = e => e.prowl > S.t && iced();
{ const p0 = perilStep; perilStep = dt => { p0(dt); iceStep(dt); }; const l0 = load; load = d => { icy.t = -1; l0(d); }; }

// ---- 목표
Object.assign(EAST_QUEST, { ice: () => !!S.seen.ice, icewalk: () => !!S.seen.icewalk, hub: () => !!S.seen.hub, hubcamp: () => { return S.blds.some(b => b.k === 'cave' && caveHas(b, 'hearth') && caveHas(b, 'bed')) || S.blds.some(b => (b.k === 'home' || BUILDS[b.k].sleep) && !broken(b) && S.blds.some(o => o.k === 'brazier' && !broken(o) && dist(o, b) < 14)); }, thaw: () => !!S.thawed });
QUESTS.push(
  { x: '불돌주머니 만들기', t: 'make', k: 'pouch', c: 1, h: '작업대에서 불돌과 가죽으로 만듭니다. 곧 닥칠 추위를 막아 줍니다.' },
  { x: '가운데 한별섬에 닿기', t: 'hub', c: 1, h: '다섯 섬 한가운데의 제일 큰 섬입니다. 배로 건너거나, 바다가 물러난 뒤 걸어서 가세요.' },
  { x: '겨울을 날 보금자리 마련하기', t: 'hubcamp', c: 1, h: '집 곁에 불돌화로를 세우거나, 굴에 화덕과 잠자리를 놓으세요. 어느 땅이든 좋습니다.' },
  { x: '얼음빙어 낚기', t: 'get', k: 'smelt', c: 3, h: '얼어붙은 거울호수, 별못, 소금못 위에서 낚시를 누르세요. 녹은 뒤에는 밤에 낚입니다.' },
  { x: '빙하시대 견디기', t: 'thaw', c: 1, h: '나흘 동안 이어집니다. 집과 굴, 불돌화로 곁에서 온기를 지키고 맹수에 대비하세요.' });

// ---- 저장
function tidyIce(o) { for (const k of ['frost']) if (!(Number.isFinite(o[k]) && o[k] >= 0)) delete o[k]; if (!o.lit5 && !(o.frost < o.t) && !o.seen?.rise) delete o.frost; return o; }
{ const p0 = parseSave; parseSave = t => { const o = p0(t); return o && tidyIce(o); }; }

// ---- 그리기: 눈, 얼음, 옅은 해. 눈 덮인 색은 재질이 함께 쓰는 FX.snow가 정한다
const snowFall = (() => { const n = 520, g = new THREE.BufferGeometry(), r = rng(77); g.setAttribute('position', new THREE.Float32BufferAttribute([...Array(n * 3)].map(() => r()), 3)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, at: { value: new THREE.Vector3() }, amt: { value: 0 }, wind: { value: 0 }, px: { value: 1 }, lit: { value: 1 } },
  vertexShader: 'uniform float time,amt,px,wind;uniform vec3 at;varying float a;void main(){vec3 p=position;float s=.7+fract(position.x*37.)*.6;p.x=fract(p.x+time*(.02+wind*.2)*s+sin(time*.5+position.z*30.)*.01-at.x/36.);p.y=fract(p.y-time*(.1+wind*.12)*s);p.z=fract(p.z+time*wind*.05-at.z/36.);vec3 w=at+vec3((p.x-.5)*36.,p.y*17.-1.,(p.z-.5)*36.);a=step(fract(position.z*7.),amt)*smoothstep(0.,.1,p.y)*smoothstep(1.,.85,p.y);vec4 v=viewMatrix*vec4(w,1.);gl_PointSize=px*150.*s/-v.z;gl_Position=projectionMatrix*v;}',
  fragmentShader: 'uniform float lit;varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5||a<.01)discard;gl_FragColor=vec4(vec3(.93,.97,1.)*lit,a*.85*smoothstep(.5,.2,d));}' })); m.frustumCulled = false; m.visible = false; m.renderOrder = 4; scene.add(m); return m; })();
const holeM = new THREE.Mesh(new THREE.CircleGeometry(.62, 22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0c3346 })), holeR = new THREE.Mesh(new THREE.RingGeometry(.58, .82, 22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff })); footM = new THREE.Mesh(new THREE.CircleGeometry(.62, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1b3d55, transparent: true, opacity: .3, depthWrite: false })); footM.visible = holeM.visible = holeR.visible = false; scene.add(holeM, holeR, footM);
const iceC = new THREE.Color(0xbfd3e2).convertSRGBToLinear(), iceL = new THREE.Color(), hemC = new THREE.Color(0xc4dcff).convertSRGBToLinear(); let whiten = -1;
function iceDraw(dt, title) {
  const f = title ? null : iceNow(), v = f ? f.v : 0, warm = 0, want = v * (1 - warm * .92); whiten = whiten < 0 || Math.abs(want - whiten) > .6 && dt > .3 ? want : lerp(whiten, want, Math.min(1, dt * 1.6)); FX.snow.value = whiten;
  const u = water.material.uniforms; u.ice.value = v; u.hot.value[0].set(EAST.x + POOL.x, POOL.z, 11); landAt(camAt.x) === 5 ? u.hot.value[1].set(HUB.x + SPRING6.x, SPRING6.z, 9) : u.hot.value[1].set(FIRE.x + SPA.x, SPA.z, 10); const l = clamp(sun.intensity / 1.75, .16, 1), k = whiten;
  if (k > .01) { iceL.copy(iceC).multiplyScalar(l); scene.fog.color.lerp(iceL, k * .7); scene.background.lerp(iceL, k * .7); hemi.color.lerp(hemC, k * .5); sun.intensity *= 1 - k * .3; }
  const fall = f ? Math.max(v * (1 - warm) * (.45 + weather().r * .55), f.ph === 'warn' ? smooth(DAY, DAY * .8, f.left) * .3 : 0) : 0; snowFall.visible = fall > .02; if (snowFall.visible) { const w = snowFall.material.uniforms; w.time.value = still ? 0 : clock % 4000; w.at.value.copy(camAt); w.amt.value = fall; w.wind.value = v * weather().r; w.px.value = renderer.getPixelRatio() * innerHeight / 800; w.lit.value = .45 + l * .6; }
  if (v > .3) rain.visible = false; const h = !!fish && iceHole(fish.x, fish.z); holeM.visible = holeR.visible = h; footM.visible = !title && onIce(); if (footM.visible) footM.position.set(pl.x + .15, .025, pl.z); if (h) { holeM.position.set(fish.x, .03, fish.z); holeR.position.set(fish.x, .04, fish.z); }
}
const spell = s => { const h = Math.ceil(s / DAY * 24), d = Math.floor(h / 24); return d ? `${d}일${h % 24 ? ` ${h % 24}시간` : ''}` : `${h}시간`; };
function iceHud() {
  if (doomOn) return; const f = iceNow(); if (!$('peril').hidden && document.body.classList.contains('peril') || f.ph === 'calm' || f.ph === 'past') return; const s = S.t - S.frost, low = S.warm < 45 && chilly(pl.x), show = f.ph === 'warn' ? f.left < DAY * .25 : f.ph === 'thaw' || s < 60 || low || onIce() || f.left < DAY * .25; if (!show) return;
  document.body.classList.add('peril'); $('peril').hidden = false; $('peril').className = 'ice'; text('periln', f.ph === 'warn' ? `${spell(f.left)} 뒤 빙하시대` : f.ph === 'thaw' ? '얼음이 녹고 있습니다' : `빙하시대 ${spell(f.left)} 남음`);
  text('perilh', f.ph === 'warn' ? '불돌화로와 먹을거리를 준비하세요.' : f.ph === 'thaw' || f.left < 60 ? onIce() ? '얼음이 꺼지기 전에 뭍으로 가세요.' : '바다에 나가지 마세요.' : low ? '몸이 식고 있습니다. 불 곁이나 집 안으로 가세요.' : onIce() ? '얼음 위에서도 온기가 줄어듭니다.' : '낮에도 온기가 줄어듭니다.'); $('perilb').style.width = (f.ph === 'on' ? f.left / ICE_LEN : f.ph === 'warn' ? f.left / DAY : f.left / ICE_RAMP) * 100 + '%';
}
{ const h0 = perilHud; perilHud = () => { h0(); iceHud(); }; const d0 = perilDraw; perilDraw = (dt, title) => { d0(dt, title); iceDraw(dt, title); }; }
