// 별돌: 빙하시대가 끝나는 순간 떨어지고, 그때부터 사흘 동안 하나로 이어진 땅에 네 재해가 겹쳐 온다. ice.js 다음, map.js 앞에 읽는다
// 저장하는 것은 떨어지는 시각(S.fall), 끝난 시각(S.over), 하드 모드인지(S.hard), 기록(S.best)이다. 재해의 순서는 아래 표로 정해져 있다
const HOLD = DAY * 3, DOOM_LEN = { poison: [60, 190, 40], flood: [100, 170, 55], quake: [70, 78, 90], volcano: [80, 165, 40] };
// 예고가 시작되는 때(떨어진 뒤 초). 지진 본번과 화산 본번은 겹치지 않는다: 지진은 집 밖으로, 화산은 지붕 밑으로 몰기 때문이다
const DOOM = { poison: [20, 540, 1000], flood: [330, 730, 1060], quake: [190, 690, 1050], volcano: [440, 850, 1140] };
const doomOver = (t0, p) => S.fall >= 0 && t0 + p.warn + p.on + p.after > S.fall - 90 && t0 < (S.over >= S.fall ? S.over : S.hard ? 1e12 : S.fall + HOLD);
const quietAt = (t0, p) => icedOver(t0, p) || doomOver(t0, p);
// 세기: 첫날 0, 둘째 날 1, 셋째 날 2. 하드 모드는 2에서 시작해 날마다 조금씩 세진다
const doomLv = at => S.hard ? 2 + Math.min(5, at / DAY * .4) : Math.min(2, Math.floor(at / DAY)), byLv = (a, l) => a[Math.min(2, Math.floor(l))], extra = l => Math.max(0, l - 2);
const FOGTOP = [2.4, 2.9, 3.2], TIDETOP = [1.7, 2.3, 2.9];
const doomFog = q => byLv(FOGTOP, q.lv) + extra(q.lv) * .08, doomTide = q => byLv(TIDETOP, q.lv) + extra(q.lv) * .08, doomShock = q => byLv([.5, .65, .85], q.lv) + extra(q.lv) * .12, doomAsh = q => byLv([.5, .65, .85], q.lv) + extra(q.lv) * .06;
function doomAt(k) {
  const s = S.t - S.fall, lap = S.hard ? Math.floor(s / HOLD) : 0, L = DOOM_LEN[k]; for (let j = 0; j < 3; j++) { const at = lap * HOLD + DOOM[k][j], u = s - at; if (u < 0 || u >= L[0] + L[1] + L[2]) continue; const i = lap * 3 + j, lv = doomLv(at);
    if (u < L[0]) return { ph: 'warn', v: 0, left: L[0] - u, i, lv }; if (u < L[0] + L[1]) return { ph: 'on', v: smooth(0, 22, u - L[0]), left: L[0] + L[1] - u, i, lv }; return { ph: 'after', v: smooth(L[2], 0, u - L[0] - L[1]), left: L[0] + L[1] + L[2] - u, i, lv }; }
  return { ...CALM_NOW, lv: 0 };
}
function doomTick() { const was = doomOn; doomOn = !!S && S.fall >= 0 && S.t >= S.fall && !(S.over >= S.fall); if (was !== doomOn) miasma.t = flood.t = quake.t = blow.t = -1; }
// 지금 자리가 어느 재해에 드러나 있는가. 화면의 안내와 시험이 함께 쓴다
function dangers(x = pl.x, z = pl.z, up = pl.lv > 0, roof = roofed(), indoors = !!pl.room) {
  const d = {}, f = fogNow(), w = floodNow(), q = quakeNow(), b = blowNow(); if (f.v > .15 && !up && foggy(x, z)) d.poison = 1; if (tide > 0 && !up && !pl.perch && rel(x, z) < -.4) d.flood = 1; if (q.ph === 'on' && (pl.under ? caveWeakAt(x, z) : indoors || underCrag(x, z))) d.quake = 1; if (b.ph === 'on' && (molten(x, z, 1) || b.lv >= 1 && !roof)) d.volcano = 1; return d;
}
let sFor = null, starT = 99, cardT = 0, eveMem = null, edgeS = 0; const EVE_KEY = 'gwangyaro.eve';
const readEve = () => { if (eveMem) return eveMem; try { return localStorage.getItem(EVE_KEY); } catch { return null; } };
function starStep(dt) {
  if (sFor !== S) { sFor = S; starT = 99; cardT = 0; }
  if (S.frost >= 0 && !(S.fall >= 0)) { S.fall = Math.max(S.frost + ICE_LEN, S.t + DAY); S.shook = -1; dirty = true; }
  if (!(S.fall >= 0)) return; const s = S.t - S.fall; starT += dt;
  if (s < 0) {
    if (s > -DAY && !S.hard && !(S.over >= 0) && !S.eve && !sail) { S.eve = 1; eveMem = dump(); try { localStorage.setItem(EVE_KEY, eveMem); } catch { } dirty = true;
      tale('별돌이 내일 떨어집니다', '하늘의 별돌(meteor)이 이제 곧장 이곳으로 옵니다. 떨어지고 나면 사흘 동안 온 땅에서 독안개와 홍수, 지진, 화산을 한꺼번에 버텨야 합니다. 솟아오른 낮은 바닥이 가장 먼저 잠기니, 섬의 높은 자리나 바다등뼈, 깊이 판 굴을 보루로 삼으세요. 마지막 날에는 밤울음이가 낮에도 나섭니다. 굴은 든든하지만 공기가 탁해지니 이따금 밖에서 숨을 돌려야 합니다. 버팀목을 대고, 향로와 둑을 세우고, 숨가리개와 약을 챙기세요. 둑은 이제 어디에나 쌓을 수 있습니다. 지금 이 순간을 따로 저장해 두었으니, 쓰러지면 다시 돌아올 수 있습니다.'); }
    return;
  }
  if (doomOn) {
    if (!S.hit) { S.hit = 1; S.shook = -1; S.downs = 0; if (s < 30) { starT = 0; if (starAt) { burst(starAt.x, Math.max(0, height(starAt.x, starAt.z)) + .5, starAt.z, 0xffa050, 26); if (Math.hypot(pl.x - starAt.x, pl.z - starAt.z) < 5) hurt(25); } } dirty = true; if (sail || onIce() || awash(pl) && !pl.under) { sail = null; sailV = 0; S.moor = null; const p = shoreNear(pl.x, pl.z); if (p) { pl.x = p.x; pl.z = p.z; } pl.goal = pl.act = null; endFish(); } sfx('roar'); save(); cardT = 5; }
    if (cardT > 0 && (cardT -= dt) <= 0) S.hard ? toast('하드 모드가 시작되었습니다. 쓰러질 때까지 버티세요') : tale('별돌이 떨어졌습니다', '얼음이 한꺼번에 녹고, 땅속에 잠자던 독과 물과 불이 모두 깨어났습니다. 이제 사흘을 버티면 됩니다. 독과 물은 높은 곳으로, 지진은 집 밖 트인 곳으로, 불붙은 돌은 지붕 밑으로 피하세요. 왼쪽 위의 안내가 지금 가장 안전한 곳을 알려 줍니다. 그동안에는 잠들 수 없습니다.');
    // 지진: 지금 있는 섬의 건물만 상한다
    const q = quakeNow(); if (q.ph === 'on') { const u = PERILS.quake.on - q.left; SHOCKS.forEach(([at], k) => { const id = q.i * 3 + k; if (u >= at + 1 && id > (S.shook ?? -1)) { S.shook = id; shockHit(k, true); shockLive(k); } }); }
    const n = Math.floor(s / DAY); if (S.hard && n > (S.best || 0)) { S.best = n; toast(`하드 모드에서 ${n}일을 버텼습니다. 새 기록입니다`, 1); sfx('quest'); dirty = true; }
    if (!S.hard && s >= HOLD) endure();
  }
}
function endure() {
  S.over = S.t; S.held = 1; S.tox = 0; doomTick(); tide = 0; gape = 0; sfx('quest'); save(); const bad = S.blds.filter(b => b.dm >= 1).length;
  tale('하늘이 개었습니다', `사흘이 지나자 별돌의 불이 꺼지고, 다섯 등대의 빛이 넓은 땅 위로 둥글게 이어졌습니다. 백 년에 한 번 솟았다 잠기던 이 땅은 이제 가라앉지 않습니다. 건물 ${S.blds.length}채와 주민 ${S.folk.length}명이 함께 아침을 맞았습니다.${bad ? ` 상한 건물 ${bad}채는 천천히 고치면 됩니다.` : ''}${S.downs ? ` ${S.downs}번 쓰러졌지만 다시 일어섰습니다.` : ' 한 번도 쓰러지지 않았습니다.'} 이대로 평화롭게 지내셔도 좋고, 마을 화면에서 하드 모드(hard mode)에 도전하실 수도 있습니다.`);
}
function hardStart() { if (!S.held || doomOn || S.hard || sail || iced()) return; S.hard = 1; S.fall = S.t + 60; S.hit = 0; S.shook = -1; delete S.over; miasma.t = flood.t = quake.t = blow.t = -1; toast('1분 뒤 별돌 조각이 떨어집니다'); sfx('roar'); dirty = true; save(); }
function hardEnd() { if (!S.hard) return; const s = Math.max(0, S.t - S.fall); S.over = Math.max(S.t, S.fall); S.hard = 0; S.fall = Math.min(S.fall, S.over); S.tox = 0; doomTick(); tide = 0; gape = 0; toast(`하드 모드에서 ${spell(s)} 버텼습니다. 가장 오래 버틴 날은 ${S.best || 0}일입니다`); dirty = true; save(); }
const doomPanel = () => !S.held ? '' : `<h3>하드 모드 (hard mode)</h3><p>네 재해가 끝없이 이어지고 날마다 조금씩 세집니다. 쓰러지면 끝나고 건물은 남습니다. 가장 오래 버틴 날: <b>${S.best || 0}일</b></p><div class="row"><button data-a="hard" ${S.hard ? '' : 'class="go"'}>${S.hard ? '하드 모드 그만두기' : '하드 모드 시작'}</button></div>`;
$('sbody').addEventListener('click', e => { const b = e.target.closest('[data-a="hard"]'); if (!b) return; e.stopImmediatePropagation(); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = S.hard ? '한 번 더 누르면 끝납니다' : '한 번 더 누르면 시작합니다'; return; } sheet(null); S.hard ? hardEnd() : hardStart(); }, true);

{ const p0 = perilStep; perilStep = dt => { doomTick(); p0(dt); starStep(dt); };
  const l0 = load; load = d => { doomOn = false; l0(d); doomTick(); if (doomOn) { miasma.t = flood.t = quake.t = blow.t = -1; tide = floodNow().y; gape = quakeNow().open; blowNow(); } };
  const b0 = board; board = b => doomOn ? pop('바다가 거칠어 배를 띄울 수 없습니다', 1) : b0(b);
  const n0 = napCap; napCap = skip => { skip = n0(skip); const left = S.fall - S.t; return left > 0 && skip > left - 40 ? Math.max(1, left - 40) : skip; };
  // 다시 일어날 자리가 물이나 안개 속이면 가까운 높은 땅에서 일어난다
  const r0 = revive; revive = () => { if (S.hard) { hardEnd(); return r0(); } if (doomOn) S.downs = (S.downs || 0) + 1; r0(); if (doomOn) { S.hp = 80; if (height(pl.x, pl.z) < doomTide({ lv: 2 }) + .3 && (floodNow().ph !== 'calm' || foggy(pl.x, pl.z))) { const p = highNear(pl.x, pl.z); if (p) { pl.x = p.x; pl.z = p.z; pl.room = null; } } pl.hurt = 3; save(); } }; }
function highNear(x, z) { for (let r = 0; r < 110; r += 2) for (let i = 0; i < 24; i++) { const a = i * .2618, u = x + Math.sin(a) * r, w = z + Math.cos(a) * r; if (landAt(u) === landAt(x) && height(u, w) > 3.4 && !underCrag(u, w) && !molten(u, w, 2) && !nearNodes(u, w, 1.8).some(n => NODES[n.k].col) && !S.blds.some(b => b.k !== 'levee' && Math.hypot(b.x - u, b.z - w) < 3)) return { x: u, z: w }; } }
$('eveb').onclick = () => { let d = null; try { d = parseSave(readEve()); } catch { } if (!d) return; $('dead').hidden = true; begin(d); toast('별돌이 떨어지기 전날로 돌아왔습니다', 1); };
{ const d0 = die; die = () => { d0(); $('eveb').hidden = !(doomOn && !S.hard && readEve()); $('again').textContent = S.hard ? '도전을 마치고 일어나기' : '다시 일어나기'; }; }

// ---- 목표
const bastion = () => S.blds.some(b => b.k === 'cave' && b.gate && caveHas(b, 'incense') && caveHas(b, 'prop')) || [0, 1, 2, 3, 4, 5].some(L => { const l = S.blds.filter(b => landAt(b.x) === L); return l.some(b => b.br && BUILDS[b.k].sleep || b.br && b.k === 'home') && l.some(b => b.k === 'censer'); });
Object.assign(EAST_QUEST, { bastion, held: () => !!S.held, hard: () => S.best >= 3 ? 1 : 0 });
QUESTS.push(
  { x: '별돌에 맞설 보루 마련하기', t: 'bastion', c: 1, h: '버팀목을 댄 집과 향로를 같은 땅에 두거나, 굴에 막이문, 향로, 버팀목을 놓으세요.' },
  { x: '별돌의 사흘 버티기', t: 'held', c: 1, h: '실제 시간으로 24분입니다. 왼쪽 위 안내를 따라 자리를 옮기세요.' },
  { x: '하드 모드에서 사흘 버티기', t: 'hard', c: 1, h: '마을 화면에서 시작합니다. 언제든 그만둘 수 있습니다.' });

// ---- 저장
function tidyStar(o) { for (const k of ['fall', 'over', 'best', 'downs']) if (!(Number.isFinite(o[k]) && o[k] >= 0)) delete o[k]; if (!Number.isInteger(o.shook)) delete o.shook; for (const k of ['hard', 'hit', 'held', 'eve']) if (o[k]) o[k] = 1; else delete o[k]; if (!(o.fall >= 0)) { delete o.over; delete o.hard; delete o.hit; } return o; }
{ const p0 = parseSave; parseSave = t => { const o = p0(t); return o && tidyStar(o); }; }

// ---- 그리기: 떨어지는 별돌, 번쩍임, 붉은 하늘
const starM = new THREE.Group(), starTail = []; { const m = new THREE.Mesh(rockG[1], MAT); m.scale.setScalar(2.6); starM.add(m); for (let i = 0; i < 14; i++) { const q = glow(i < 3 ? 0xfff0c0 : i < 7 ? 0xffa040 : 0xe0452a, 9 - i * .3, .95 - i * .055); starM.add(q); starTail.push(q); } starM.visible = false; scene.add(starM); }
const doomC = new THREE.Color(0xc4705a).convertSRGBToLinear(), doomH = new THREE.Color(0xff9a80).convertSRGBToLinear(); doomS = new THREE.Color(0xff7a4a).convertSRGBToLinear(); let doomTint = 0, starAt = null; const starRing = warnRing();
const blaze = document.createElement('div'); blaze.style.cssText = 'position:fixed;inset:0;pointer-events:none;background:#fff3dc;opacity:0;z-index:3'; document.body.appendChild(blaze);
function starDraw(dt, title) {
  const s = !title && S.fall >= 0 && !(S.over >= S.fall) ? S.t - S.fall : -1e9, near = s > -DAY && s < 0 ? smooth(-DAY, 0, s) * .45 : 0; doomTint = lerp(doomTint, title ? 0 : doomOn ? .75 : near, Math.min(1, dt * 1.2));
  if (doomTint > .01) { scene.fog.color.lerp(doomC, doomTint * .4 * clamp(sun.intensity, .3, 1)); scene.background.lerp(doomC, doomTint * .4 * clamp(sun.intensity, .3, 1)); hemi.color.lerp(doomH, doomTint * .6); sun.color.lerp(doomS, doomTint * .6); sun.intensity *= 1 - doomTint * .3; }
  // 떨어질 자리: 9초 전에 주인공 가까이로 정해지고 붉은 원이 뜬다
  const u = clamp(1 + s / 3.4, 0, 1); if (s > -9 && s < 0) { if (!starAt) starAt = { x: pl.x + 1, z: pl.z - 6.5 }; } else if (s < -9 || s > 1) starAt = null; const y0 = starAt ? Math.max(0, height(starAt.x, starAt.z)) : 0; starRing.visible = !!starAt && s < 0; if (starRing.visible) { starRing.position.set(starAt.x, y0 + .15, starAt.z); starRing.scale.set(5, 1, 5); starRing.f.scale.setScalar(clamp(1 + s / 9, .01, 1)); }
  starM.visible = !!starAt && s > -3.4 && s < 0; if (starM.visible) { starM.position.set(starAt.x + lerp(8, 0, u), y0 + lerp(21, .5, u), starAt.z + lerp(11, 0, u)); starM.scale.setScalar(.8 + u * .4); starTail.forEach((q, i) => q.position.set(i * .5, i * 1.25, i * .66)); starM.children[0].rotation.set(clock * 2, clock * 3, 0); }
  blaze.style.opacity = title ? 0 : still ? smooth(1.5, 0, starT) * .35 : Math.max(smooth(1.8, .1, starT), s > -9 && s < 0 ? Math.max(0, u - .9) * 5 : 0); const k = title || paused ? 0 : smooth(4.5, 0, starT) * (still ? .12 : 1.3); if (k > .01) { shakeX += Math.sin(clock * 47) * .34 * k; shakeY += Math.sin(clock * 61 + 1) * .3 * k; }
  const L = landAt(camAt.x), w = water.material.uniforms; if (L === 0 && tide && !title) { w.tE.value = homeDepth = homeDepth || depthTex(0); w.ex.value = 0; w.east.value = 1; } else if (L === 0 && w.ex.value === 0 && eastOpen) { w.tE.value = eastDepth; w.ex.value = EAST.x / SIZE; }
}
let homeDepth = null;
const DNAME = { poison: '독안개', flood: '홍수', quake: '지진', volcano: '화산' }, clockOf = s => s >= 60 ? `${Math.floor(s / 60)}분 ${Math.floor(s % 60)}초` : `${Math.ceil(s)}초`;
// 지금 어디로 가야 하는가
function doomTip() {
  const f = fogNow(), w = floodNow(), q = quakeNow(), b = blowNow(), soon = o => o.ph === 'on' || o.ph === 'warn' && o.left < 25, wet = soon(f) || soon(w), bad = dangers();
  if (soon(q)) return pl.room ? '집 밖으로 나오세요.' : bad.quake ? '바위산에서 멀어지세요.' : bad.flood || bad.poison ? '탁 트인 높은 곳으로 가세요.' : q.ph === 'on' ? '트인 자리입니다. 여기서 버티세요.' : '집에서 떨어져 트인 곳에 서세요.';
  if (soon(b) && b.lv >= 1) return bad.flood || bad.poison ? '높은 곳의 지붕 밑이나 위층으로 가세요.' : roofed() ? '지붕 밑입니다. 여기서 버티세요.' : '지붕 밑으로 피하세요.';
  if (bad.flood) return '높은 곳이나 둑 안, 위층으로 가세요.'; if (bad.poison) return '높은 곳이나 향로 곁으로 가세요.'; if (soon(b)) return '재가 날립니다. 숨가리개를 쓰거나 집 안으로 가세요.'; if (wet) return height(pl.x, pl.z) > 3.4 || pl.lv > 0 ? '높은 자리입니다. 여기서 버티세요.' : '높은 곳이나 위층이 안전합니다.'; return '잠시 잠잠합니다. 집을 고치고 배를 채우세요.';
}
function doomHud() {
  const chips = $('perilx'); chips.hidden = true; if (!(S.fall >= 0) || S.over >= S.fall) return; const s = S.t - S.fall;
  if (s < 0) { if (s < -DAY || $('peril').hidden === false && s < -DAY * .25) return; document.body.classList.add('peril'); $('peril').hidden = false; $('peril').className = 'star'; text('periln', `별돌까지 ${s > -120 ? clockOf(-s) : spell(-s)}`); text('perilh', s > -9 ? '붉은 원에서 떨어지세요!' : S.hard ? '트인 곳에서 기다리세요.' : bastion() ? '보루가 섰습니다. 먹을거리와 약을 챙기세요.' : '버팀목 댄 집과 향로, 또는 깊은 굴을 마련하세요.'); $('perilb').style.width = clamp(-s / (S.hard ? 60 : DAY), 0, 1) * 100 + '%'; return; }
  document.body.classList.add('peril'); $('peril').hidden = false; $('peril').className = 'star'; text('periln', S.hard ? `하드 모드 ${Math.floor(s / DAY) + 1}일째` : `${Math.floor(s / DAY) + 1}일째, ${clockOf(HOLD - s)} 남음`); text('perilh', doomTip()); $('perilb').style.width = (S.hard ? s % DAY / DAY : 1 - s / HOLD) * 100 + '%';
  const l = Object.entries({ poison: fogNow(), flood: floodNow(), quake: quakeNow(), volcano: blowNow() }).filter(([, q]) => q.ph === 'warn' || q.ph === 'on'); chips.hidden = !l.length; const h = l.map(([k, q]) => `<span class="${q.ph}">${DNAME[k]} ${q.ph === 'warn' ? `${Math.ceil(q.left)}초 뒤` : clockOf(q.left)}</span>`).join(''); if (chips.h !== h) { chips.h = h; chips.innerHTML = h; }
}
{ const h0 = perilHud; perilHud = () => { h0(); doomHud(); }; const d0 = perilDraw; perilDraw = (dt, title) => { d0(dt, title); starDraw(dt, title); ringDraw(); }; }
