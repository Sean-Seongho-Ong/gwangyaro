// 새 무기, 벼리기(무기 강화), 날씨. game.js 다음, ui.js 앞에서 읽는다. 여기서는 정의만 하고 실행은 갈고리(hook)가 부른다
// ---- 무기 (cd: 쉬는 시간, sta: 기력, sw: 휘두르는 시간, crit: 급소 확률, stun: 비틀거리게 할 확률, tip: 빛나는 자리)
Object.assign(ITEMS.bow, { cd: .95, tip: .5 }); Object.assign(ITEMS.axe, { tip: .85 }); Object.assign(ITEMS.spear, { tip: 1.25 }); Object.assign(ITEMS.spear2, { tip: 1.35 });
const wrap = (y, r, col, n = 3, x = 0) => [...Array(n)].map((_, i) => c(r, r, .05, 8, i % 2 ? COL.rope : col, x, y + i * .055, 0));
const FEATHER_KNIFE = [
  L([0x0f5f66, 0x1f9e9a, 0x9ff0de], [[0, 0, 0, .05, .035], [-.03, .18, 0, .1, .03], [-.02, .5, 0, .105, .022], [.07, .82, 0, .07, .016], [.24, 1.08, 0, .004, .004]], { seg: 10 }),
  L([0xf4f0e2, 0xf4f0e2, 0xd9d0b8], [[0, -.02, 0, .03, .05], [-.01, .3, 0, .022, .038], [.03, .62, 0, .014, .028], [.12, .86, 0, .004, .006]], { seg: 7 }),
  L([0x5f3b26, 0x7a5236, 0x9a6238], [[.02, -.5, 0, .02, .02], [.01, -.44, 0, .062, .062], [0, -.25, 0, .045, .045], [0, -.04, 0, .058, .05], [0, .02, 0, .02, .02]], { seg: 8 }), ...wrap(-.32, .055, COL.coral)];
const tilt = (parts, x, y, rz) => parts.map(q => { const p = q.p || [0, 0, 0], co = Math.cos(rz), si = Math.sin(rz), r = q.r || [0, 0, 0]; return { ...q, p: [x + p[0] * co - p[1] * si, y + p[0] * si + p[1] * co, p[2]], r: [r[0], r[1], r[2] + rz] }; });
Object.assign(ITEMS, {
  club: { n: '뼈망치', tool: 1, dur: 95, dmg: 20, range: 2.5, cd: .95, sta: 14, sw: .42, stun: .9, tip: 1.1, m: [
    L([0x5f3b26, 0x7a5236, 0x9a6238], [[0, -.85, 0, .02, .02], [0, -.8, 0, .1, .1], [.01, -.6, 0, .06, .06], [-.01, .1, 0, .065, .065], [0, .85, 0, .075, .075], [0, 1.02, 0, .03, .03]], { seg: 8 }),
    { ...L([0xd8cba6, 0xf1ead6, 0xfffbef], [[0, 0, -.62, .02, .02], [0, .05, -.56, .2, .17], [0, 0, -.36, .17, .17], [0, 0, 0, .15, .16], [0, 0, .34, .2, .2], [0, .02, .58, .26, .22], [0, 0, .7, .03, .03]], { seg: 12, pat: { spot: 1, n: 7, c: 0xcbbb92 } }), p: [0, .74, 0], r: [0, Math.PI / 2, 0] },
    ...[[.52, .95, .1], [.42, .55, -.1], [.62, .73, .17]].map(p => c(0, .07, .26, 5, 0xe0d3ae, p[0] + .06, p[1], p[2], p[2] * 5, 0, -1 + (p[1] - .73) * 4)), ...wrap(.5, .09, COL.coral), ...wrap(-.5, .075, COL.hide, 4)] },
  blade: { n: '칼깃쌍칼', tool: 1, dur: 130, dmg: 11, range: 1.9, cd: .3, sta: 4, sw: .24, crit: .18, tip: .7, m: [...tilt(FEATHER_KNIFE, -.18, -.2, -.5), ...tilt(FEATHER_KNIFE, .18, -.2, .55).map(q => ({ ...q, p: [q.p[0], q.p[1], .12] }))] },
  tidespear: { n: '너울창', tool: 1, dur: 170, dmg: 34, range: 3.3, sta: 9, tip: 1.4, m: [
    L([0x2f3a44, 0x465661, 0x6b7d85], [[0, -1.25, 0, .01, .01], [0, -1.1, 0, .055, .055], [0, 0, 0, .05, .05], [0, .95, 0, .06, .06], [0, 1.1, 0, .04, .04]], { seg: 8 }),
    L([0x157f86, 0x2bb8b0, 0xa9fff0], [[0, .98, 0, .05, .05], [0, 1.16, 0, .17, .07], [.02, 1.45, 0, .12, .05], [-.01, 1.75, 0, .055, .03], [0, 2, 0, .004, .004]], { seg: 10 }),
    ...[-1, 1].map(q => L([0xf1ead6, 0xf1ead6, 0xd8cba6], [[q * .04, .98, 0, .05, .05], [q * .2, 1.06, 0, .05, .045], [q * .3, 1.24, 0, .038, .035], [q * .25, 1.46, 0, .004, .004]], { seg: 7 })), s(.075, COL.glow, 0, 1.2, .07), ...wrap(.78, .075, 0x2bb8b0, 4), ...wrap(-.2, .065, COL.hide, 5)] },
});
ARMS.push('club', 'blade', 'tidespear');
RECIPES.push(
  { id: 'club', st: 'bench', need: { wood: 1, bone: 4, rope: 2 }, d: '느리지만 묵직합니다. 덤벼들려는 생물을 비틀거리게 하고 밀어냅니다.' },
  { id: 'blade', st: 'bench', need: { feather: 4, bone: 2, leather: 1 }, lv: ['hunt', 2], d: '짧고 아주 빠릅니다. 기력을 적게 쓰고 급소를 잘 찌릅니다.' },
  { id: 'tidespear', st: 'bench', need: { tide: 1, wood: 2, flint: 4, bone: 4, leather: 2 }, lv: ['hunt', 5], d: '가장 강한 창입니다. 물때석은 등대에도 하나 필요하니 살펴 쓰세요.' });

// ---- 벼리기
const UP_MAX = 5, UP_NEED = [{ bone: 2, flint: 2 }, { bone: 3, flint: 3 }, { bone: 4, flint: 4, leather: 2 }, { bone: 6, flint: 6, leather: 3 }, { bone: 8, flint: 8, leather: 4, feather: 8 }];
QUESTS.push({ x: '무기를 +3까지 벼리기', t: 'up', c: 3, h: '작업대 곁에서 제작 창의 무기 벼리기를 누르세요.' });
const upOf = k => S.up[k] || 0, armName = k => ITEMS[k].n + (upOf(k) ? ` +${upOf(k)}` : '');
const armPow = (k, u = upOf(k)) => (ITEMS[k]?.dmg || 4) * (1 + u * .12), armDmg = (k, u) => Math.round(armPow(k, u));
const maxDur = (k, u = upOf(k)) => Math.round(ITEMS[k].dur * (1 + lv('craft') * .06) * (1 + u * .1));
function upBlock(k) { return !(S.dur[k] > 0) ? '무기 없음' : upOf(k) >= UP_MAX ? '최고 단계' : !stationNear('bench') ? '작업대 근처 필요' : can(UP_NEED[upOf(k)]) ? '' : '재료 부족'; }
function upgrade(k) {
  if (!ITEMS[k]?.dmg || upBlock(k)) return; pay(UP_NEED[upOf(k)]); const u = S.up[k] = upOf(k) + 1; S.dur[k] = maxDur(k);
  toast(`${armName(k)} 완성. 이제 공격력 ${armDmg(k)}입니다`, 1); note(880, .12, 'triangle', .14, .9); note(1320, .3, 'triangle', .12, 1, .12); xp('craft', 6 + u * 3); dirty = true;
}
const upBest = () => Math.max(0, ...Object.values(S.up));
function forgeView(pick) {
  const own = ARMS.filter(k => k && S.dur[k] > 0).sort((a, z) => (z === pick) - (a === pick)), lost = ARMS.filter(k => upOf(k) && !(S.dur[k] > 0));
  return `<p>뼈와 흑요석으로 날을 벼리면 공격력과 내구도가 오르고 새것처럼 고쳐집니다. 부서져도 단계는 남습니다.${stationNear('bench') ? '' : ' <b>작업대 곁에서 벼릴 수 있습니다.</b>'}</p>
    <div class="cards">${own.map(k => { const u = upOf(k), top = u >= UP_MAX, why = upBlock(k), st = (n, a, z) => `${n} ${a}${top ? '' : ` → <b>${z}</b>`}`; return `<article class="up${why ? ' off' : ''}">${img(k)}<div><b>${armName(k)}</b><p>${st('공격력', armDmg(k), armDmg(k, u + 1))}<br>${st('최대 내구도', maxDur(k), maxDur(k, u + 1))}</p>${top ? '' : needs(UP_NEED[u])}</div><button class="go" data-a="up:${k}" ${why ? 'disabled' : ''}>${why || `+${u + 1} 벼리기`}</button></article>`; }).join('') || '<p>아직 무기가 없습니다. 제작 창에서 먼저 만들어 주세요.</p>'}</div>
    ${lost.length ? `<p class="mute">다시 만들면 이어지는 무기: ${lost.map(armName).join(', ')}</p>` : ''}<button data-a="forge:back">제작 창으로</button>`;
}
const forgeLink = st => (!st || st === 'bench') && stationNear('bench') ? '<button class="go wide" data-a="forge">무기 벼리기</button>' : '';
// 저장 기록 다듬기: 없는 무기, 벗어난 단계, 사라진 장비를 걸러 낸다
function tidyArms(o) {
  const up = {}, d = o.up && typeof o.up === 'object' ? o.up : {}; for (const k of ARMS) if (k && +d[k] >= 1) up[k] = Math.min(UP_MAX, Math.floor(+d[k])); o.up = up;
  if (!o.dur || typeof o.dur !== 'object') o.dur = {}; for (const k in o.dur) if (!ITEMS[k]?.dur || !(o.dur[k] > 0)) delete o.dur[k];
  if (!ARMS.includes(o.weapon) || o.weapon && !o.dur[o.weapon]) o.weapon = ''; return o;
}

// ---- 타격감
let hitStop = 0;
function tempo(dt) { if (hitStop > 0) { hitStop -= dt; return dt * .12; } return dt; }
const critRoll = w => Math.random() < (ITEMS[w]?.crit || .1), CRIT = 1.6;
function shove(e, d) { const a = Math.atan2(e.x - pl.x, e.z - pl.z), x = e.x + Math.sin(a) * d, z = e.z + Math.cos(a) * d; if (height(x, z) > .2) { e.x = x; e.z = z; push(e, BEASTS[e.k].rad * .7); } }
function struck(e, w, crit) {
  const d = BEASTS[e.k], big = d.boss || d.rad > 1.2, stun = ITEMS[w]?.stun || 0; if (crit && !still) hitStop = .06; if (e.dead) return;
  if (stun && Math.random() < stun * (d.boss ? .15 : big ? .28 : 1)) { if (e.st === 'wind') { e.st = 'rest'; e.t = .6; floatAt(e, '휘청!', 'good'); if (!still) hitStop = .08; } shove(e, big ? .5 : 1.3); } else if (crit && !big) shove(e, .45);
}
{ const craft0 = craft; craft = r => { const fresh = ITEMS[r.id].dmg && !(S.dur[r.id] > 0) && !craftBlock(r) && ['club', 'blade', 'tidespear', 'nightspear'].includes(r.id); craft0(r); if (fresh) { S.weapon = r.id; hold(); } }; } // 새로 만든 무기는 바로 든다
// 손에 든 모습: 쌍칼은 왼손에도 하나 든다
const GRIP = { club: [.72, .42], blade: [.7, .32], tidespear: [.72, .35] }; let offKnife, glint, side = 0;
{ const show0 = show; show = id => { const g = GRIP[id]; if (g && !held[id]) { held[id] = mesh(id === 'blade' ? FEATHER_KNIFE : ITEMS[id].m); held[id].scale.setScalar(g[0]); held[id].position.y = g[1]; held[id].visible = false; pl.mesh.hand.add(held[id]); if (id === 'blade') { offKnife = mesh(FEATHER_KNIFE); offKnife.scale.setScalar(.7); const h = new THREE.Group(); h.position.copy(pl.mesh.hand.position); h.rotation.x = 1.35; offKnife.position.y = .32; offKnife.rotation.y = Math.PI; h.add(offKnife); pl.mesh.fore[0].add(h); } } show0(id); }; }
function armsDraw() {
  const k = heldNow, u = k && S.up[k] || 0, A = pl.mesh.arms, q = clamp(pl.swing / (ITEMS[k]?.sw || .3), 0, 1);
  if (offKnife) offKnife.visible = k === 'blade' && !pl.torch.visible;
  if (q > 0 && k === 'club') { for (const i of [0, 1]) bendArm(pl.mesh, i, -2.6 * Math.sqrt(q) - .3, -.7); A[0].rotation.z = .42; A[1].rotation.z = -.2; } else if (q > 0 && k === 'blade' && side && !pl.torch.visible) { bendArm(pl.mesh, 1, -.3, -.4); bendArm(pl.mesh, 0, -2.1 * q - .2, -.35 - .6 * q); }
  if (u >= 3 && !glint) { glint = glow(0xffffff, 1, .5); pl.mesh.hand.add(glint); }
  if (glint) { glint.visible = u >= 3; if (u >= 3) { const t = still ? .6 : .45 + .55 * Math.pow(.5 + .5 * Math.sin(clock * 2.4), 6); glint.position.y = ITEMS[k].tip || 1; glint.material.color.setHex(u >= 5 ? 0x7dffe8 : 0xffe0a0); glint.material.opacity = t * (u >= 5 ? .6 : .4); glint.scale.setScalar(u >= 5 ? .95 : .7); } }
}

// ---- 날씨: 게임 시각(S.t)만으로 정해지므로 저장할 것이 없다. 네 시간(80초)마다 바뀐다
const WX_LEN = 80, WX = { clear: ['맑음', 0, 0], cloud: ['흐림', .55, 0], rain: ['비', .85, .8], storm: ['천둥비', 1, 1] };
function wxKind(i) { if (i < 2) return 'clear'; let h = Math.imul(i + 19, 0x9E3779B1); h = Math.imul(h ^ h >>> 15, 0x85EBCA6B); h = Math.imul(h ^ h >>> 13, 0xC2B2AE35); const r = ((h ^ h >>> 16) >>> 0) / 4294967296; return r < .52 ? 'clear' : r < .75 ? 'cloud' : r < .945 ? 'rain' : 'storm'; }
const sky2 = { c: 0, r: 0, kind: 'clear', t: -1 }; // 지금의 구름, 비
function weather(t = S.t) {
  if (sky2.t === t) return sky2; const i = Math.floor(t / WX_LEN), s = t - i * WX_LEN, a = WX[wxKind(i - 1)], z = WX[wxKind(i)], wet = z[2] > a[2];
  sky2.t = t; sky2.kind = wxKind(i); sky2.c = lerp(a[1], z[1], wet ? smooth(0, 9, s) : smooth(3, 16, s)); sky2.r = lerp(a[2], z[2], wet ? smooth(5, 16, s) : smooth(0, 10, s)); return sky2;
}
const wxWord = () => iced() ? weather().r > .4 ? '눈보라' : '눈' : WX[weather().kind][0], cropRate = () => 1 + .5 * smooth(.1, .5, weather().r);
function rainTime(a, z) { let n = 0; for (let t = a; t < z; t += WX_LEN) { const e = Math.min(z, (Math.floor(t / WX_LEN) + 1) * WX_LEN); if (WX[wxKind(Math.floor(t / WX_LEN))][2]) n += e - t; t = e - WX_LEN; } return n; } // 자는 동안 내린 비
let wxWas = null, wxFor = null, bolt = 9, flash = 0;
function weatherStep(dt, fire) {
  const w = weather(), night = isNight(); if (wxFor !== S) { wxFor = S; wxWas = w.kind; }
  if (iced()) { if (WX[w.kind][2] && w.kind !== wxWas) toast('눈보라가 몰아칩니다'); wxWas = w.kind; if (w.r > 0 && !fire && chilly(pl.x)) S.warm = Math.max(0, S.warm - dt * w.r * .5 * (S.gear.quilt ? .5 : 1)); return; }
  if (w.kind !== wxWas) { toast(w.kind === 'rain' ? wxWas === 'storm' ? '천둥이 잦아들고 비가 이어집니다' : '비가 내립니다. 불 곁에서 온기를 지키세요' : w.kind === 'storm' ? '천둥비가 몰아칩니다' : WX[wxWas][2] ? '비가 그쳤습니다' : w.kind === 'cloud' ? '구름이 몰려옵니다' : '하늘이 맑게 갰습니다'); wxWas = w.kind; dirty = true; }
  if (!(w.r > 0)) return;
  if (!fire) S.warm = Math.max(0, S.warm - dt * w.r * (night ? .5 : 3) * (S.gear.armor ? (night ? .5 : .78) : 1)); // 낮에는 저절로 데워지는 몫까지 식힌다
  if (night && S.dur.torch > 1) S.dur.torch -= dt * w.r * .8; if (fish?.ph === 'wait') fish.t -= dt * w.r * .7;
  if (w.kind === 'storm' && w.r > .7 && (bolt -= dt) < 0) { bolt = 8 + Math.random() * 10; flash = still ? 0 : 1; thunder(.5 + Math.random() * 1.3); }
}
// 빗줄기: 화면 둘레를 도는 가는 막대를 한 번에 그린다
const rain = (() => {
  const n = touch ? 300 : 520, r = rng(63), P = [], Q = [], I = []; for (let i = 0; i < n; i++) { const p = [r(), r(), r()]; for (const q of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(...p); Q.push(...q); } const k = i * 4; I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { time: { value: 0 }, amt: { value: 0 }, at: { value: V3(0, 0, 0) }, col: { value: new THREE.Color() } },
    vertexShader: 'attribute vec2 q;uniform float time,amt;uniform vec3 at;varying float a;void main(){vec3 b=vec3(32.,15.,32.),p=position*b;float v=22.+position.x*7.;p.y=mod(p.y-time*v,b.y);p.x+=p.y*.14;p.xz=mod(p.xz-at.xz,b.xz)+at.xz-b.xz*vec2(.5,.62);p.y+=at.y-1.;p.y+=q.y*1.25;p.x+=q.y*.175+q.x*.028;vec4 e=viewMatrix*vec4(p,1.);a=(1.-q.y*.8)*step(fract(position.z*7.),amt)*smoothstep(12.,17.,-e.z);gl_Position=projectionMatrix*e;}',
    fragmentShader: 'uniform vec3 col;varying float a;void main(){if(a<.01)discard;gl_FragColor=vec4(col,a*.85);}' })); m.frustumCulled = false; m.visible = false; m.renderOrder = 4; scene.add(m); return m;
})();
const EXPO0 = renderer.toneMappingExposure, FOG0 = [scene.fog.near, scene.fog.far], cW = new THREE.Color(), grey = (col, k, tint = 1) => { const l = col.r * .3 + col.g * .59 + col.b * .11; col.lerp(cW.setRGB(l * .86 * tint, l * .97 * tint, l * 1.06 * tint), k); };
// draw()가 하늘빛을 정한 바로 뒤에 부른다: 해를 어둡게, 하늘과 안개를 잿빛으로
function weatherDraw(dt, title) {
  const w = weather(title ? 0 : S.t), n = w.c; scene.fog.near = lerp(FOG0[0], 37, n); scene.fog.far = lerp(FOG0[1], 84, n); FX.wind.value = 1 + w.r * .9; motes.visible = w.r < .25; renderer.toneMappingExposure = EXPO0 * (1 - n * .1 - w.r * .17 * clamp(sun.intensity - .6, 0, 1));
  if (n > 0) { grey(scene.background, n * .8, .8); scene.fog.color.copy(scene.background); grey(sun.color, n * .7); grey(hemi.color, n * .55); sun.intensity *= 1 - n * (.36 + w.r * .22); hemi.intensity *= 1 - n * .1 - w.r * .12; }
  if (flash > 0) { flash = Math.max(0, flash - dt * 3.2); hemi.intensity += flash * flash * .9; }
  rain.visible = w.r > .02; if (rain.visible) { const u = rain.material.uniforms; u.time.value = clock % 1000 * (still ? .35 : 1); u.amt.value = w.r * w.r * (still ? .5 : 1); u.at.value.set(camAt.x, Math.max(0, height(camAt.x, camAt.z)), camAt.z); const l = clamp(.42 + sun.intensity * .36, .5, .9); u.col.value.setRGB(l * .88, l * .97, l); }
  rainSound(playing ? w.r : 0);
}
// 빗소리와 천둥: 잡음 하나를 걸러 쓴다. master를 지나므로 소리 끄기를 따른다
let hiss, rainSrc, rainVol, rainWas = 0;
function hissBuf() { if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = hiss.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .6 + (Math.random() * 2 - 1) * .4; d[i] = b; } } const s = ac.createBufferSource(); s.buffer = hiss; return s; }
function rainSound(v) {
  if (!ac || !master || Math.abs(v - rainWas) < .02 && (v > 0 || !rainWas)) return; rainWas = v;
  if (v > 0 && !rainSrc) { rainSrc = hissBuf(); rainSrc.loop = true; const f = ac.createBiquadFilter(), h = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600; h.type = 'highpass'; h.frequency.value = 380; rainVol = ac.createGain(); rainVol.gain.value = 0; rainSrc.connect(f).connect(h).connect(rainVol).connect(master); rainSrc.start(); }
  if (!rainSrc) return; rainVol.gain.setTargetAtTime(v * .16, ac.currentTime, .4); if (!v) { rainSrc.stop(ac.currentTime + 2.5); rainSrc = null; }
}
function thunder(at) { if (!ac || mute) return; const s = hissBuf(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(240, t); f.frequency.exponentialRampToValueAtTime(60, t + 2.4); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.75, t + .06); g.gain.exponentialRampToValueAtTime(.0001, t + 2.6); s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + 2.7); }
document.addEventListener('visibilitychange', () => { if (document.hidden) rainSound(0); });
