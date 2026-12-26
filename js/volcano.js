// 불숨섬의 화산: 일정, 세 골짜기의 용암, 화산재, 떨어지는 불돌, 용암둑, 우두머리, 목표. quake.js 다음, map.js 앞에 읽는다
PERILS.volcano = { n: '화산', every: DAY * 2.25, warn: 80, on: 165, after: 150 };
const blow = { t: -1, s: null, ph: 'calm', v: 0, left: 0, i: -1, head: [0, 0, 0], cool: 0 };
const calmBlow = i => !!S.lit5 && (i % 2 === 1 || S.fume + i * PERILS.volcano.every < S.lit5) || doomOver(S.fume + i * PERILS.volcano.every, PERILS.volcano), blowWeak = () => doomOn ? doomAsh(blow) : S.lit5 ? .55 : 1;
const damAt = i => { let m = 1e9; for (const b of S.blds) if (b.k === 'dam' && !broken(b)) { const f = flowNear(b.x, b.z); if (f.i === i) m = Math.min(m, f.run); } return m; };
function blowNow() {
  if (blow.t === S.t && blow.s === S) return blow; const p = PERILS.volcano, q = doomOn ? doomAt('volcano') : perilAt('volcano', S.t, S.fume, calmBlow); Object.assign(blow, q, { t: S.t, s: S, cool: 0, head: [0, 0, 0] }); if (q.ph !== 'on' && q.ph !== 'after') return blow;
  const s = (doomOn ? DOOM_LEN.volcano[q.ph === 'on' ? 1 : 2] : p[q.ph]) - q.left; blow.cool = q.ph === 'after' ? smooth(0, 34, s) : 0; if (doomOn && q.lv < 2) return blow; blow.head = FLOWS.map((l, i) => Math.min(q.ph === 'after' ? 1e3 : Math.max(0, s - 8 - i * 7) * 1.05, l.run[l.run.length - 1], damAt(i) - 2.4)); return blow;
}
// 뜨거운 용암 위인가. 껍질이 굳으면 걸어서 건널 수 있다
function molten(x, z, w = 0) {
  if (landAt(x) !== 4) return false; if (ventDist(x, z) < VENT.r + w) return true; if (blow.ph !== 'on' && !(blow.ph === 'after' && blow.cool < .7) || height(x, z) < -.2) return false;
  const f = flowNear(x, z); return f.d < FLOW_W + w && f.run < blow.head[f.i] - .3;
}
const hots = nodes.filter(n => n.k === 'ember' || n.k === 'glass'), crestOf = () => beasts.find(e => e.k === 'crest'), here4 = () => landAt(pl.x) === 4 && !sail;
// 지붕 밑: 방 안이거나 기둥집 위, 또는 움막과 널집의 처마 밑
const roofed = () => !!pl.under || !!pl.room && !broken(pl.room) || !!pl.perch || S.blds.some(b => (b.k === 'hut' || b.k === 'house' || b.k === 'stilt') && !broken(b) && dist(b, pl) < BUILDS[b.k].r + 1.3);
const ashy = () => !pl.under && hits(pl.x, 4) && !sail && blowNow().ph === 'on' && blow.v > .15 && !clearAt(pl.x, pl.z) && (doomOn || !onBed(pl.x, pl.z));
let bPh = null, bFor = null, bTick = 0, bombT = 0, burnT = 0;
// 터질 때마다 용암을 막은 둑이 상한다. 떠나 있던 동안의 불돌 피해도 여기서 센다
function spewStep() {
  if (!(S.fume >= 0)) return; const p = PERILS.volcano, n = Math.floor((S.t - S.fume - p.warn - 90) / p.every); if (!(n > (S.spew ?? -1))) return; const from = Math.max((S.spew ?? -1) + 1, n - 5); S.spew = n;
  for (let i = from; i <= n; i++) { if (calmBlow(i)) continue; const live = i === n && here4() && blowNow().ph === 'on'; S.seen.blow = 1; for (const b of S.blds) { if (landAt(b.x) !== 4 || broken(b)) continue; const d = b.k === 'dam' ? 24 * blowWeak() : live ? 0 : 9 * frail(b) * blowWeak() * (b.br ? .3 : 1); if (d) b.dm = Math.min(live ? 100 : 90, (b.dm || 0) + d); if (broken(b)) toast('용암둑이 무너졌습니다. 돌로 다시 쌓을 수 있습니다'); } } dirty = true;
}
function bombStep(dt) {
  if (blowNow().ph !== 'on' || blow.v < .5 || !hits(pl.x, 4) || sail || !doomOn && onBed(pl.x, pl.z) || doomOn && blow.lv < 1 || (bombT -= dt) > 0) return; bombT = (doomOn ? Math.max(.55, byLv([2, 1.8, 1.15], blow.lv) - extra(blow.lv) * .12) : S.lit5 ? 1.7 : .95) + Math.random() * .5; const near = Math.random() < .3, a = Math.random() * 6.28, d = near ? Math.random() * 1.6 : 3 + Math.random() * 10, x = pl.x + Math.cos(a) * d, z = pl.z + Math.sin(a) * d;
  if (height(x, z) > .3 && !molten(x, z)) dropRock(x, z, 1);
}
function volcanoStep(dt) {
  if (bFor !== S) { bFor = S; bPh = null; }
  if (S.seen.ember && !(S.fume >= 0) && !sail) { S.fume = S.t + DAY * .75; S.spew = -1; dirty = true;
    tale('산이 붉은 숨을 쉽니다', '불숨섬은 섬 전체가 하나의 화산(volcano)입니다. 한나절 뒤부터 이따금 산이 터져 재가 하늘을 덮고, 불붙은 돌이 떨어지고, 용암이 세 골짜기를 따라 바다로 흐릅니다. 골짜기에는 집을 짓지 말고, 용암둑(lava dam)을 쌓아 막으세요. 재가 날리면 숨가리개를 쓰고, 돌은 지붕 밑에서 피하세요. 용암이 식는 동안 골짜기에서 불돌(heat stone)을 캘 수 있습니다.'); }
  const f = blowNow(), here = landAt(pl.x) === 4; spewStep(); bombStep(dt);
  if (f.ph !== bPh) { if (bPh !== null && here && !doomOn) { if (f.ph === 'warn') { toast('산꼭대기 연기가 검어집니다. 곧 화산이 터집니다'); sfx('roar'); } else if (f.ph === 'on') { toast('화산이 터졌습니다! 골짜기에서 벗어나 지붕 밑으로 피하세요'); sfx('roar'); } else if (f.ph === 'after') toast('분화가 멎었습니다. 식어 가는 골짜기에 불돌이 드러납니다', 1); else if (bPh === 'after') toast('불돌이 재에 묻혔습니다'); } bPh = f.ph; bTick = 0; dirty = true; }
  if ((bTick -= dt) < 0) { bTick = 1; const up = f.ph === 'after' && f.cool > .72; for (const n of hots) show_(n, up && n.run < f.head[n.flow] && !(n.back > S.t)); }
  if (ashy()) { S.tox = Math.min(100, (S.tox || 0) + dt * (3.4 + 1.6 * f.v * (S.gear.mask ? .3 : 1) * (pl.room ? .25 : roofed() ? .6 : 1) * blowWeak())); inFog = 1; if (S.tox >= 100) S.hp -= dt * 3; if (!S.seen.ash) { S.seen.ash = 1; toast('재를 마셔 독기가 쌓입니다. 숨가리개를 쓰거나 집 안으로 피하세요'); } }
  // 용암에 닿으면 데고 가장자리로 밀려난다
  if (here && !sail && !pl.perch && !(pl.roll > 0) && !pl.climb && !(pl.lv > 0) && molten(pl.x, pl.z)) { if (ventDist(pl.x, pl.z) < VENT.r) { const a = Math.atan2(pl.x - FIRE.x - VENT.x, pl.z - VENT.z), r = VENT.r + .8; pl.x = FIRE.x + VENT.x + Math.sin(a) * r; pl.z = VENT.z + Math.cos(a) * r; } else { const q = flowNear(pl.x, pl.z), w = FLOW_W + .6 - q.d; pl.x += q.a * w; pl.z += q.b * w; } pl.goal = pl.act = null; hurt(17); if (burnT <= 0) { burnT = 8; toast('용암은 구르기로 뛰어넘거나, 껍질이 굳은 뒤에 건너세요'); } } burnT -= dt;
}
{ const p0 = perilStep; perilStep = dt => { p0(dt); volcanoStep(dt); };
  const l0 = load; load = d => { l0(d); blow.t = -1; blowNow(); };
  const n0 = napCap; napCap = skip => { skip = n0(skip); if (!(S.fume >= 0) || landAt(pl.x) !== 4) return skip; const e = PERILS.volcano.every, i = Math.max(0, Math.ceil((S.t - S.fume) / e)); for (const k of [i, i + 1]) { const at = S.fume + k * e - S.t; if (!calmBlow(k) && at >= 0 && at < skip) return Math.max(1, at + 1); } return skip; }; }

// ---- 생물
{ const p0 = place; place = e => {
  if (e.k !== 'crest') return p0(e); let best, m = -1e9; for (let i = 0; i < 260; i++) { const x = FIRE.x + (Math.random() - .5) * 160, z = (Math.random() - .5) * 160; if (biome(x, z) !== 'cinder' || flowDist(x, z) < 6) continue; let near = 55; for (const b of S?.blds || []) near = Math.min(near, Math.hypot(b.x - x, b.z - z)); near = Math.min(near, Math.hypot(x - pl.x, z - pl.z)); if (near > m) { m = near; best = [x, z]; } if (m >= 55) break; }
  best = best || [FIRE.x + 40, 40]; Object.assign(e, { x: best[0], z: best[1], hx: best[0], hz: best[1], hp: BEASTS.crest.hp, dead: 0, st: 'idle', t: 1, dir: 0, mv: 0, mad: 0, gone: 0, hurt: 0, on: 0 }); e.mesh.rotation.z = 0; const wait = !S?.seen.blow ? 1e12 : S.crestBack > S.t ? S.crestBack : 0; e.asleep = !S?.seen.blow; e.gone = wait; e.mesh.visible = !wait; };
  const v0 = vanish; vanish = e => { v0(e); if (e.k === 'crest') e.gone = S.crestBack; };
  // 예고가 오면 산에서 먼 쪽으로 달아난다. 용암에는 들어가지 않는다
  const s0 = beastStep; beastStep = (e, dt) => { if (landAt(e.x) !== 4) return s0(e, dt); if (e.asleep && S.seen.blow) { e.asleep = 0; if (!(S.crestBack > S.t)) place(e); } else if (blowNow().ph === 'warn' && !e.dead && !e.gone && !(e.mad > 0) && e.k !== 'crest' && dist(e, pl) < 60 && ventDist(e.x, e.z) < 60) { const a = Math.atan2(e.x - FIRE.x - VENT.x, e.z - VENT.z), x = e.x + Math.sin(a) * 3 * dt, z = e.z + Math.cos(a) * 3 * dt; if (height(x, z) > .8) { e.x = e.hx = x; e.z = e.hz = z; e.dir = a; if (e.st === 'idle') { e.st = 'walk'; e.t = 1; } } }
    const x = e.x, z = e.z; s0(e, dt); if (!e.dead && !e.gone && landAt(e.x) === 4 && molten(e.x, e.z, .5) && !molten(x, z, .5)) { e.x = x; e.z = z; } }; }

// ---- 목표와 등대
const shard5 = () => S.inv.shard || S.stock.shard || S.blds.some(b => b.k === 'light5');
Object.assign(EAST_QUEST, { ember: () => !!S.seen.ember, shard5: () => !!shard5(), lit5: () => !!S.lit5 });
QUESTS.push(
  { x: '다섯 번째 땅 불숨섬에 닿기', t: 'ember', c: 1, h: '금간뫼에서 배를 타고 남쪽(지도의 아래쪽)으로 나아가세요.' },
  { x: '용암둑 쌓기', t: 'build', k: 'dam', c: 1, h: '용암 골짜기 한가운데에 돌과 찰흙으로 쌓습니다. 아래쪽 땅이 안전해집니다.' },
  { x: '불돌 캐기', t: 'get', k: 'ember', c: 6, h: '화산이 멎고 용암이 식는 동안 골짜기에 드러납니다. 둑으로 막지 않은 골짜기에서 찾으세요.' },
  { x: '불돌화로 세우기', t: 'build', k: 'brazier', c: 1, h: '비와 물에도 꺼지지 않는 화로입니다.' },
  { x: '불벼슬에게서 별조각 얻기', t: 'shard5', c: 1, h: '화산이 한 번 터진 뒤 잿빛들에 나타납니다. 큰 지도에 자리가 나옵니다.' },
  { x: '불숨등대 세우기', t: 'build', k: 'light5', c: 1, h: '불돌과 쇠붙이, 별조각, 벽돌, 널빤지로 불숨섬에 세우세요.' },
  { x: '불숨등대에 불 밝히기', t: 'lit5', c: 1, h: '등대 곁에서 불 밝히기를 누르세요.' });
RECIPES.push({ id: 'pouch', st: 'bench', need: { ember: 2, leather: 2, rope: 1 }, d: '품에 지니는 불돌입니다. 추위로 온기가 줄어드는 빠르기를 절반 아래로 낮춥니다.' });
function lightUp5() { S.lit5 = Math.max(1, S.t); sfx('quest'); fade(() => { S.t += ((21 - hour() + 24) % 24) / 24 * DAY; S.lit5 = S.t; S.warm = 100; S.tox = 0; blow.t = -1; save(); tale('다섯 등대가 모두 빛납니다', '첫 섬에서 불숨섬까지 다섯 불빛이 바다 위에 둥근 고리로 이어졌습니다. 그 한가운데에서 가장 큰 섬, 한별섬이 안개를 벗고 떠오릅니다. 그리고 바다가 물러나기 시작합니다. 사흘에 걸쳐 바다 밑이 솟아 여섯 섬이 하나의 땅으로 이어지고, 그 뒤 온 땅이 얼어붙는 빙하시대(ice age)가 옵니다. 머물 곳을 골라 집이나 굴을 마련하고, 불돌과 먹을거리를 넉넉히 챙기세요.'); S.seen.rise = 1; }); }

// ---- 저장
function tidyBlow(o) { for (const k of ['fume', 'lit5', 'crestBack']) if (!(Number.isFinite(o[k]) && o[k] >= 0)) delete o[k]; if (!Number.isInteger(o.spew)) delete o.spew; if (!(Number.isFinite(o.land5?.x) && Number.isFinite(o.land5?.z))) delete o.land5; let n = 0; o.blds = o.blds.filter(b => (b.k !== 'light5' || landAt(b.x) === 4 && !n++) && (b.k !== 'dam' || landAt(b.x) === 4)); if (!n) delete o.lit5; return o; }
{ const p0 = parseSave; parseSave = t => { const o = p0(t); return o && tidyBlow(o); }; }

// ---- 그리기: 날리는 재, 분화구 연기, 붉은 하늘
const ashFall = (() => { const n = 420, g = new THREE.BufferGeometry(), r = rng(61); g.setAttribute('position', new THREE.Float32BufferAttribute([...Array(n * 3)].map(() => r()), 3)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, at: { value: new THREE.Vector3() }, amt: { value: 0 }, px: { value: 1 } },
  vertexShader: 'uniform float time,amt,px;uniform vec3 at;varying float a;varying float e;void main(){vec3 p=position;float s=.7+fract(position.x*37.)*.6;p.x=fract(p.x+time*.035*s-at.x/36.);p.y=fract(p.y-time*.075*s);p.z=fract(p.z+sin(time*.4+position.x*20.)*.012-at.z/36.);vec3 w=at+vec3((p.x-.5)*36.,p.y*17.-1.,(p.z-.5)*36.);e=step(.86,fract(position.y*53.));a=amt*smoothstep(0.,.1,p.y)*smoothstep(1.,.85,p.y);vec4 v=viewMatrix*vec4(w,1.);gl_PointSize=px*(e>.5?150.:230.)*s/-v.z;gl_Position=projectionMatrix*v;}',
  fragmentShader: 'varying float a;varying float e;void main(){float d=length(gl_PointCoord-.5);if(d>.5||a<.01)discard;gl_FragColor=vec4(mix(vec3(.17,.15,.16),vec3(1.,.42,.08),e),a*(e>.5?.95:.62)*smoothstep(.5,.25,d));}' })); m.frustumCulled = false; m.visible = false; m.renderOrder = 4; scene.add(m); return m; })();
const fumes = []; let gloomy = 0; const ashC = new THREE.Color(0x8d6a5c).convertSRGBToLinear(), redC = new THREE.Color(0xff9a6a).convertSRGBToLinear();
const beam5 = beam.clone(); beam5.visible = false; scene.add(beam5);
function volcanoDraw(dt, title) {
  const L = landAt(camAt.x), on = L === 4 && !title, all = on || doomOn && !title, u = water.material.uniforms, f = title ? CALM_NOW : blowNow(); if (L === 4 && ashOpen) { u.tE.value = ashDepth; u.ex.value = FIRE.x / SIZE; u.east.value = 1; }
  const erupt = all && f.ph === 'on' ? f.v * blowWeak() : 0; gloomy = lerp(gloomy, all ? Math.max(erupt, f.ph === 'warn' ? .3 : f.ph === 'after' ? f.v * .4 : 0) : 0, Math.min(1, dt * 1.2)); if (gloomy > .01) { scene.fog.color.lerp(ashC, gloomy * .55); scene.background.lerp(ashC, gloomy * .55); hemi.color.lerp(redC, gloomy * .45); sun.intensity *= 1 - gloomy * .5; }
  ashFall.visible = gloomy > .05; if (ashFall.visible) { const w = ashFall.material.uniforms; w.time.value = still ? 0 : clock % 4000; w.at.value.copy(camAt); w.amt.value = gloomy; w.px.value = renderer.getPixelRatio() * innerHeight / 800; }
  if (lavaMesh) { lavaMesh.visible = on; if (on) { const w = lavaMesh.material.uniforms; w.time.value = still ? 0 : clock % 4000; w.head.value.set(...f.head); w.cool.value = f.cool; w.fade.value = f.ph === 'after' ? smooth(0, 14, f.left) : 1; w.lit.value.copy(u.lit.value); w.fogC.value.copy(scene.background); } }
  while (on && fumes.length < 9) { const q = glow(0xffffff, 1, .3); q.material.blending = THREE.NormalBlending; q.renderOrder = 3; scene.add(q); fumes.push(q); } const dark = f.ph === 'warn' || f.ph === 'on', y0 = height(FIRE.x + VENT.x, VENT.z) + 2; fumes.forEach((q, i) => { q.visible = on; if (!on) return; const t = (clock * (still ? .02 : dark ? .16 : .09) + i / 9) % 1; q.position.set(FIRE.x + VENT.x + Math.sin(i * 2.4 + t * 2) * (1 + t * 2.5) + t * 4, y0 + t * (dark ? 13 : 9), VENT.z + Math.cos(i * 1.7) * 1.5); q.scale.setScalar((dark ? 6 : 3.5) + t * (dark ? 9 : 6)); q.material.color.setHex(dark ? 0x3a3034 : 0xb8aeb0); q.material.opacity = Math.sin(t * 3.14) * (dark ? .62 : .28); });
  if (on) for (const b of S.blds) if ((b.dm || b.br || bMesh.get(b)?.wasHurt) && dist(b, camAt) < 60) { hurtDraw(b); const g = bMesh.get(b); if (g) g.wasHurt = b.dm > 0; }
  if (on && f.ph === 'on' && f.i !== undefined) { const k = playing && !paused ? smooth(7, 0, PERILS.volcano.on - f.left) * (still ? .1 : .8) : 0; if (k > .01) { shakeX += Math.sin(clock * 43) * .22 * k; shakeY += Math.sin(clock * 57 + 2) * .2 * k; } }
  const m = !title && S.lit5 && S.blds.find(b => b.k === 'light5'); beam5.visible = !!m; if (m) { beam5.position.set(m.x, height(m.x, m.z) + 7, m.z); beam5.rotation.set(0, clock * .4 + 3, 0); }
}
function drawFlows(g, at, w) { const f = blowNow(), hot = f.ph === 'on' || f.ph === 'after' && f.cool < .7; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; for (const l of FLOWS) for (const pass of [0, 1]) { if (pass && !(hot && f.head[l.i] > 1)) continue; g.strokeStyle = pass ? '#ff6a2a' : f.ph === 'warn' ? '#c2452a' : '#2f282dcc'; g.beginPath(); for (let i = 0; i < l.length; i++) { let [u, z] = l[i]; const h = f.head[l.i]; if (pass && l.run[i] > h) { if (!i) break; const t = (h - l.run[i - 1]) / (l.run[i] - l.run[i - 1]); u = lerp(l[i - 1][0], u, t); z = lerp(l[i - 1][1], z, t); g.lineTo(...at(FIRE.x + u, z)); break; } if (height(FIRE.x + u, z) < -1.5) break; g[i ? 'lineTo' : 'moveTo'](...at(FIRE.x + u, z)); } g.stroke(); } const [a, b] = at(FIRE.x + VENT.x, VENT.z); g.beginPath(); g.arc(a, b, w * 1.5, 0, 7); g.fillStyle = '#ff6a2a'; g.fill(); }
function volcanoHud() {
  if (landAt(pl.x) !== 4) return; const f = blowNow(), show = f.ph !== 'calm'; document.body.classList.toggle('peril', show); $('peril').hidden = !show; $('peril').className = 'ember'; if (!show) return; const s = Math.ceil(f.left), left = s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`, q = flowNear(pl.x, pl.z), low = q.d < 4 && q.run < damAt(q.i);
  text('periln', f.ph === 'warn' ? `${left} 뒤 화산` : f.ph === 'on' ? `화산 ${left} 남음` : `불돌이 묻히기까지 ${left}`);
  text('perilh', f.ph === 'after' ? f.cool < .72 ? '용암이 굳고 있습니다. 조금만 기다리세요.' : '식은 골짜기에서 불돌을 캐세요.' : low ? '용암이 흐르는 골짜기입니다. 옆으로 비키세요.' : f.ph === 'warn' ? '골짜기에서 떨어져 지붕 밑으로 가세요.' : pl.room ? '집 안은 안전합니다.' : roofed() ? '돌은 막아 주지만 재는 조금씩 들어옵니다.' : '돌이 떨어지는 붉은 원을 피하세요.'); $('perilb').style.width = f.left / PERILS.volcano[f.ph] * 100 + '%';
}
{ const h0 = perilHud; perilHud = () => { h0(); volcanoHud(); }; const d0 = perilDraw; perilDraw = (dt, title) => { d0(dt, title); volcanoDraw(dt, title); }; }
