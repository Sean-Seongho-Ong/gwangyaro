// 재해 일정표와 독안개. voyage.js 다음, map.js 앞에 읽는다
// 재해는 날씨처럼 게임 시각(S.t)만으로 정해진다. 저장하는 것은 첫 재해가 시작되는 시각뿐이다
const PERILS = { poison: { n: '독안개', every: DAY * 2, warn: 60, on: 190, after: 40 } };
const CALM_NOW = { ph: 'calm', v: 0, left: 0, i: -1 };
// ph: calm 평온, warn 예고, on 본번, after 뒤처리. v: 세기 0~1, left: 이 단계가 끝날 때까지
function perilAt(k, t, start, skip) {
  const p = PERILS[k]; if (!(start >= 0) || t < start) return CALM_NOW; const i = Math.floor((t - start) / p.every), s = t - start - i * p.every; if (skip?.(i)) return CALM_NOW;
  if (s < p.warn) return { ph: 'warn', v: 0, left: p.warn - s, i }; const o = s - p.warn; if (o < p.on) return { ph: 'on', v: smooth(0, 22, o), left: p.on - o, i };
  return o < p.on + p.after ? { ph: 'after', v: smooth(p.after, 0, o - p.on), left: p.on + p.after - o, i } : { ...CALM_NOW, i };
}

// ---- 독안개: 낮은 땅부터 차오른다. 해돋이등대를 밝히면 두 번에 한 번만 온다
const miasma = { t: -1, ph: 'calm', v: 0, left: 0, top: 0, i: -1 };
function fogNow() {
  if (miasma.t === S.t && miasma.s === S) return miasma; const a = S.miasma, q = doomOn ? doomAt('poison') : perilAt('poison', S.t, a, i => S.lit2 && (i % 2 || a + i * PERILS.poison.every < S.lit2) || quietAt(a + i * PERILS.poison.every, PERILS.poison)), from = doomOn ? S.t : a + q.i * PERILS.poison.every;
  Object.assign(miasma, q, { t: S.t, s: S }); if (miasma.wetI !== q.i) { miasma.wetI = q.i; miasma.wet = !doomOn && q.i >= 0 && rainTime(Math.max(0, from - 240), from) > 0; } // 비가 온 뒤에는 더 짙다
  miasma.top = q.v > 0 ? lerp(.3, doomOn ? doomFog(q) : miasma.wet ? 3.8 : 3.3, q.v) : 0; return miasma;
}
const clearers = () => S.blds.filter(b => BUILDS[b.k].clear || b.k === 'light2' && S.lit2);
const clearAt = (x, z, l = clearers()) => isPool(x, z) || l.some(b => Math.hypot(b.x - x, b.z - z) < (BUILDS[b.k].clear || 20));
const foggy = (x, z) => hits(x, 1) && fogNow().v > .15 && height(x, z) < miasma.top && !clearAt(x, z) && (doomOn || !onBed(x, z));
const breathing = () => !sail && !(pl.lv > 0) && !pl.climb && foggy(pl.x, pl.z); // 이층부터는 닿지 않는다
let phWas = null, phFor = null, capT = 0, toxWas = 0, inFog = 0, pending = null;
function perilStep(dt) {
  if (phFor !== S) { phFor = S; phWas = null; toxWas = S.tox || 0; }
  if (S.seen.east && !(S.miasma >= 0) && !sail) { S.miasma = S.t + DAY * (S.oldEast ? 2 : 1); const d = S.oldEast ? '이틀' : '하루'; delete S.oldEast;
    tale('숲이 숨을 들이쉽니다', `푸른등 숲이 백 년 묵은 숨을 내쉬려 합니다. ${d} 뒤부터 이따금 낮은 땅에 독안개가 차오릅니다. 솜방울과 약초로 숨가리개(mask)를 만들고, 마을에는 향로(censer)를 세워 두세요. 층층고원처럼 높은 곳에는 안개가 닿지 않습니다.`); dirty = true; }
  const f = fogNow(), here = hits(pl.x, 1); if (f.ph !== phWas) { if (phWas !== null && here && !doomOn) { if (f.ph === 'warn') { toast('풀 끝이 보랏빛으로 물듭니다. 곧 독안개가 차오릅니다'); sfx('roar'); } else if (f.ph === 'on') toast(f.wet ? '비를 머금은 짙은 독안개가 차오릅니다' : '독안개가 낮은 땅부터 차오릅니다'); else if (f.ph === 'after') toast('독안개가 걷히기 시작합니다', 1); } phWas = f.ph; capT = 0; dirty = true; }
  // 안개버섯은 안개가 끼는 동안에만 돋는다
  if ((capT -= dt) < 0) { capT = 1; if (f.ph === 'after' || f.i > 0 || f.i === 0 && f.ph === 'calm') S.seen.mist = 1; const up = f.v > .4; for (const n of caps) { const want = up && !(n.back > S.t); if (want !== n.hp > 0) { n.hp = want ? 1 : 0; if (want) { n.back = 0; n.grow = .05; } drawNode(n); } } if (S.seen.mist && gloom().asleep) { const e = gloom(); e.asleep = 0; if (!(S.gloomBack > S.t)) { place(e); } } }
  let tox = S.tox || 0; inFog = here && breathing() ? 1 : 0;
  if (inFog) { tox += dt * 5.5 * f.v * (f.wet ? 1.2 : 1) * (S.gear.mask ? .3 : 1) * (pl.room ? .4 : 1) * (S.lit2 ? .6 : 1); if (!S.seen.tox) { S.seen.tox = 1; toast('독기가 몸에 쌓입니다. 높은 곳이나 향로 곁으로 피하세요'); } } else tox -= dt * (isPool(pl.x, pl.z) ? 16 : 3.4);
  S.tox = clamp(tox, 0, 100); if (S.tox >= 60 && toxWas < 60) toast('숨이 가쁩니다. 독기가 가득 차면 체력이 깎입니다'); if (S.tox >= 100) S.hp -= dt * 3; toxWas = S.tox;
}
const caps = nodes.filter(n => n.k === 'mistcap'), gloom = () => beasts.find(e => e.k === 'gloom');
// 늪그늘은 마을에서 먼 숲에 자리 잡고, 쓰러지면 사흘 뒤에 돌아온다
{ const p0 = place; place = e => {
  if (e.k !== 'gloom') return p0(e); let best, m = -1e9; for (let i = 0; i < 260; i++) { const x = EAST.x + (Math.random() - .5) * 170, z = (Math.random() - .5) * 170; if (biome(x, z) !== 'glow' || height(x, z) < .9) continue; let near = 60; for (const b of S?.blds || []) if (landAt(b.x) === 1) near = Math.min(near, Math.hypot(b.x - x, b.z - z)); near = Math.min(near, Math.hypot(x - pl.x, z - pl.z)); if (near > m) { m = near; best = [x, z]; } if (m >= 60) break; }
  best = best || [EAST.x, 0]; Object.assign(e, { x: best[0], z: best[1], hx: best[0], hz: best[1], hp: BEASTS.gloom.hp, dead: 0, st: 'idle', t: 1, dir: 0, mv: 0, mad: 0, gone: 0, hurt: 0, on: 0 }); e.mesh.rotation.z = 0;
  const wait = !S?.seen.mist ? 1e12 : S.gloomBack > S.t ? S.gloomBack : 0; e.asleep = !S?.seen.mist; e.gone = wait; e.mesh.visible = !wait; };
  const v0 = vanish; vanish = e => { v0(e); if (e.k === 'gloom') e.gone = S.gloomBack; }; }
// 예고와 본번에는 솜꼬리가 높은 곳으로 달아난다
{ const s0 = beastStep; beastStep = (e, dt) => { if (e.k === 'fluff' && !e.dead && !e.gone && !(e.mad > 0) && fogNow().ph !== 'calm' && height(e.x, e.z) < 4.6 && dist(e, pl) < 60) { let b = 0, h = height(e.x, e.z); for (let i = 0; i < 8; i++) { const a = i * .785, q = height(e.x + Math.sin(a) * 6, e.z + Math.cos(a) * 6); if (q > h) { h = q; b = a; } } e.hx = e.x + Math.sin(b) * 9; e.hz = e.z + Math.cos(b) * 9; if (e.st === 'walk') { e.dir = b; e.x += Math.sin(b) * dt * 1.6; e.z += Math.cos(b) * dt * 1.6; } } s0(e, dt); }; }

// ---- 목표와 등대
const shardHeld = () => S.inv.shard || S.stock.shard || S.blds.some(b => b.k === 'light2');
Object.assign(EAST_QUEST, { shard: () => !!shardHeld(), lit2: () => !!S.lit2 });
QUESTS.push(
  { x: '숨가리개 만들기', t: 'make', k: 'mask', c: 1, h: '금물결벌의 솜방울과 약초, 밧줄로 만듭니다. 작업대는 필요 없습니다.' },
  { x: '향로 세우기', t: 'build', k: 'censer', c: 1, h: '김서린 샘 둘레의 찰흙과 약초로 세웁니다. 둘레의 독안개를 걷어 냅니다.' },
  { x: '안개버섯 따기', t: 'get', k: 'mistcap', c: 3, h: '독안개가 낀 동안에만 푸른등 숲에 돋습니다. 숨가리개를 쓰고 들어가세요.' },
  { x: '늪그늘에게서 별조각 얻기', t: 'shard', c: 1, h: '푸른등 숲의 주인입니다. 큰 지도에 자리가 나옵니다. 해독즙을 챙기세요.' },
  { x: '해돋이등대 세우기', t: 'build', k: 'light2', c: 1, h: '별조각과 벽돌, 널빤지로 해돋이땅에 세우세요.' },
  { x: '해돋이등대에 불 밝히기', t: 'lit2', c: 1, h: '등대 곁에서 불 밝히기를 누르세요.' });
RECIPES.push(
  { id: 'mask', need: { cotton: 5, herb: 2, rope: 1 }, d: '독기가 쌓이는 빠르기를 3분의 1로 줄입니다.' },
  { id: 'antidote', st: 'fire', need: { mistcap: 1, herb: 1 }, d: '쌓인 독기를 크게 씻어 내고 체력도 조금 회복합니다.' });
function lightUp2() { S.lit2 = Math.max(1, S.t); sfx('quest'); fade(() => { S.t += ((21 - hour() + 24) % 24) / 24 * DAY; S.lit2 = S.t; S.warm = 100; S.tox = 0; miasma.t = -1; save(); tale('해돋이등대가 빛납니다', '별조각이 깨어나자 숲이 깊은 숨을 거두었습니다. 독안개는 이제 드물게, 옅게 찾아옵니다. 북쪽 하늘에 못 보던 별 하나가 어제보다 조금 더 밝고, 그 아래 바다를 막던 안개가 걷혔습니다. 배를 타고 북쪽으로 더 갈 수 있습니다.'); }); }
// 이야기 창: 읽는 동안 게임을 멈춘다
function tale(h, p) { if (!$('tale').hidden || !$('end').hidden) { pending = [h, p]; return; } $('taleh').textContent = h; $('talep').textContent = p; $('tale').hidden = false; paused = true; stick = null; pl.goal = null; }
$('talex').onclick = () => { $('tale').hidden = true; paused = !!open_; if (pending) { const q = pending; pending = null; tale(...q); } };

// ---- 저장: 옛 기록은 이틀 뒤부터 안개가 온다
function tidyPeril(o) { for (const k of ['miasma', 'lit2', 'gloomBack']) if (!(Number.isFinite(o[k]) && o[k] >= 0)) delete o[k]; o.tox = Number.isFinite(o.tox) ? clamp(o.tox, 0, 100) : 0; if (o.seen?.east && !(o.miasma >= 0)) o.oldEast = 1; let n = 0; o.blds = o.blds.filter(b => b.k !== 'light2' || landAt(b.x) === 1 && !n++); if (!n) delete o.lit2; return o; }
{ const p0 = parseSave; parseSave = t => { const o = p0(t); return o && tidyPeril(o); }; const r0 = revive; revive = () => { S.tox = 0; r0(); }; }

// ---- 그리기: 카메라 둘레의 칸마다 안개 덩이 하나. 한 번에 그린다
const MISTN = 13, mist = (() => {
  const n = MISTN * MISTN, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('o', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('k', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2)); g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, amt: { value: 0 }, lit: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: 'attribute vec4 o;attribute vec2 k;uniform float time;varying vec2 u;varying vec2 q;void main(){u=position.xy;q=k;vec3 p=o.xyz;p.x+=sin(time*.23+k.y*40.)*.9;p.z+=cos(time*.19+k.y*70.)*.8;p.y+=sin(time*.31+k.y*20.)*.25;vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*o.w*vec2(1.,.72);v.z+=1.6;gl_Position=projectionMatrix*v;}',
    fragmentShader: 'uniform float time,amt;uniform vec3 lit;varying vec2 u;varying vec2 q;void main(){float r=length(u),w=sin(u.x*3.1+q.y*30.+time*.2)*sin(u.y*3.7+q.y*50.);float a=smoothstep(1.,.05,r)*(.8+.2*w)*q.x*amt;if(a<.01)discard;vec3 c=mix(vec3(.42,.6,.05),vec3(.33,.22,.42),step(.8,fract(q.y*7.3)));gl_FragColor=vec4(c*lit,a*.5);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' }));
  m.frustumCulled = false; m.renderOrder = 3; m.visible = false; scene.add(m); return m; })();
let mistT = 0, haze = 0; const mistCol = new THREE.Color(0x7f9a3a).convertSRGBToLinear();
function mistFill() {
  const O = mist.geometry.attributes.o, K = mist.geometry.attributes.k, C = 4.3, i0 = Math.round(camAt.x / C), j0 = Math.round((camAt.z - 6) / C), h0 = (MISTN - 1) / 2, l = clearers(), top = fogNow().top; let n = 0;
  for (let j = -h0; j <= h0; j++) for (let i = -h0; i <= h0; i++) { const a = i0 + i, b = j0 + j; if (lite && (a + b) % 2) continue; const s = hash(a, b), x = (a + s - .5) * C, z = (b + hash(b, a) - .5) * C, h = height(x, z); if (!hits(x, 1) || h < -.6 || h > top || !doomOn && onBed(x, z)) continue;
    let k = smooth(top, top - .9, h); if (isPool(x, z)) k = 0; for (const o of l) { const r = BUILDS[o.k].clear || 20; k *= smooth(r + .5, r + 4, Math.hypot(o.x - x, o.z - z)); } if (k < .03) continue; O.setXYZW(n, x, Math.max(Math.max(0, h) + 1.1, tide > .3 ? tide + 2.9 : 0), z, (4.2 + s * 1.6) * (lite ? 1.25 : 1)); K.setXY(n++, k, s); }
  mist.geometry.instanceCount = n; O.needsUpdate = K.needsUpdate = true;
}
const smoke = [], ground0 = { warn: new THREE.Color(0xb79ad6).convertSRGBToLinear() };
function perilDraw(dt, title) {
  const f = title ? CALM_NOW : fogNow(), on = f.v > 0 && hits(camAt.x, 1); mist.visible = on; if (on) { if ((mistT -= dt) < 0) { mistT = .25; mistFill(); } const u = mist.material.uniforms; u.time.value = still ? 0 : clock % 1000; u.amt.value = f.v * (S.lit2 ? .7 : 1) * (f.wet ? 1.1 : 1); const l = clamp(.3 + sun.intensity * .55, .3, 1.15); u.lit.value.setRGB(l, l, l * 1.02); }
  haze = lerp(haze, on ? .3 + inFog * .35 : 0, Math.min(1, dt * 1.5)); if (haze > .01) { scene.fog.color.lerp(mistCol, haze); scene.background.lerp(mistCol, haze); hemi.color.lerp(mistCol, haze * .35); }
  if (!title && f.ph === 'warn' && hits(camAt.x, 1)) hemi.color.lerp(ground0.warn, .45 * smooth(0, 12, PERILS.poison.warn - f.left)); // 예고: 땅이 보랏빛으로 물든다
  // 향로 연기
  const c0 = title ? null : S.blds.filter(b => b.k === 'censer' && dist(b, pl) < 34).slice(0, 3); while (smoke.length < 12 && c0?.length) { const q = glow(0xf2f4e4, 1, .3); q.material.blending = THREE.NormalBlending; scene.add(q); smoke.push(q); }
  smoke.forEach((q, i) => { const b = c0?.[Math.floor(i / 4)]; q.visible = !!b; if (!b) return; const t = (clock * (still ? .03 : .22) + i % 4 / 4 + i * .07) % 1; q.position.set(b.x + Math.sin(t * 5 + i) * .25 * t + t * .5, height(b.x, b.z) + 1.6 + t * 3, b.z); q.scale.setScalar(.7 + t * 2); q.material.opacity = Math.sin(t * 3.14) * .34; });
  const m2 = !title && S.lit2 && S.blds.find(b => b.k === 'light2'); beam2.visible = !!m2; if (m2) { beam2.position.set(m2.x, height(m2.x, m2.z) + 7, m2.z); beam2.rotation.set(0, clock * .45 + 2, 0); }
  veil.visible = !!S.gear.mask && !title;
}
const beam2 = beam.clone(); beam2.visible = false; scene.add(beam2);
// 숨가리개는 얼굴에 쓴다
const veil = (() => { const m = mesh([L([0xf3e6cf, 0xfffaf0, 0xf3e6cf], [[0, .03, .05, .1, .1], [0, .08, .1, .175, .155], [0, .16, .1, .19, .165], [0, .19, .06, .17, .16]], { seg: 14 }), L([0x2f8f8d, 0x2f8f8d, 0x2f8f8d], [[0, .15, 0, .2, .21], [0, .165, 0, .225, .235], [0, .18, 0, .215, .225]], { seg: 14, sub: 2 }), c(.045, .045, .03, 10, 0x6fae4f, 0, .1, .262, 1.57)]); m.scale.set(.84, .62, .92); m.position.y = .058; m.visible = false; pl.mesh.head.add(m); return m; })();
// 지도에 겹칠 낮은 땅: 안개가 오면 잠기는 곳
let lowImg = null, lowTop = -1; function lowMap() { const top = fogNow().wet ? 3.8 : 3.3; if (lowTop === top) return lowImg; lowTop = top; const N = 96, c = document.createElement('canvas'), g = c.getContext('2d'), d = g.createImageData(N, N); c.width = c.height = N; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = EAST.x + ((i + .5) / N - .5) * SIZE, z = ((j + .5) / N - .5) * SIZE, h = height(x, z), k = (j * N + i) * 4; if (h > -.1 && h < top && !isPool(x, z)) { d.data[k] = 150; d.data[k + 1] = 190; d.data[k + 2] = 30; d.data[k + 3] = 125; } } g.putImageData(d, 0, 0); return lowImg = c; }
// 화면: 독기 막대와 재해 알림
function perilHud() {
  const f = fogNow(), here = landAt(pl.x) === 1 && !sail, show = here && f.ph !== 'calm', tox = S.tox || 0; $('toxrow').hidden = !(tox > .5 || inFog); $('tox').style.width = tox + '%'; $('toxrow').className = tox > 60 ? 'low' : ''; $('stench').style.opacity = clamp(tox / 100, 0, 1) * .9;
  document.body.classList.toggle('peril', show); $('peril').hidden = !show; if (!show) return; const p = PERILS.poison, s = Math.ceil(f.left), left = s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`;
  text('periln', f.ph === 'warn' ? `${left} 뒤 독안개` : f.ph === 'on' ? `독안개 ${left} 남음` : '독안개가 걷힙니다'); text('perilh', f.ph === 'after' ? '조금만 더 기다리세요.' : inFog ? '높은 곳이나 향로 곁으로 피하세요.' : f.ph === 'on' ? '지금 자리는 안전합니다.' : '높은 곳이나 향로 곁이 안전합니다.'); $('perilb').style.width = f.left / p[f.ph] * 100 + '%';
}
