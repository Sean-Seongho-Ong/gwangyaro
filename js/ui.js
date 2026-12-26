// 화면 표시와 창
let dirty = true, open_ = null, openArg = null;
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
// 아이템·건물 그림은 게임 모델을 그대로 찍어 만든다
const THUMB = (() => {
  const out = {}, r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), sc = new THREE.Scene(), cm = new THREE.PerspectiveCamera(28, 1, .1, 100); r.setSize(120, 120); r.outputEncoding = THREE.sRGBEncoding;
  const l = new THREE.DirectionalLight(0xfff1dc, 1.05); l.position.set(-2, 4, 4); sc.add(new THREE.HemisphereLight(0xffffff, 0xb8a890, .62), l);
  const shoot = (id, parts, dir) => { const m = new THREE.Mesh(merge(parts), MAT); sc.add(m); m.geometry.computeBoundingSphere(); const q = m.geometry.boundingSphere, d = q.radius * 4.3; cm.position.set(q.center.x + dir[0] * d, q.center.y + dir[1] * d, q.center.z + dir[2] * d); cm.lookAt(q.center); r.render(sc, cm); out[id] = r.domElement.toDataURL(); sc.remove(m); m.geometry.dispose(); };
  for (const k in PETS) petShot(k, sc, cm, r, out);
  for (const k in ITEMS) shoot(k, ITEMS[k].m, [.25, .35, .9]); for (const k in BUILDS) shoot('b_' + k, BUILDS[k].m, [.45, .5, .74]); r.dispose(); r.forceContextLoss(); return out;
})();
const img = k => `<img alt="" src="${THUMB[k === '@fish' ? 'silver' : k]}">`;

// ---- 알림
function toast(t, good) { const d = document.createElement('div'); d.textContent = t; if (good) d.className = 'good'; $('toasts').append(d); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => d.remove(), 4600); }
const floats = [];
function floatAt(o, t, cls = '') { const d = document.createElement('b'); d.className = cls; d.textContent = t; $('floats').append(d); floats.push({ d, x: o.x, z: o.z, y: (o === pl ? pl.fy ?? 0 : height(o.x, o.z)) + 2.4, t: 1.1 }); }
function pop(t, bad) { for (const f of floats) if (f.me) f.y += .55; const d = document.createElement('b'); d.className = bad ? 'bad' : ''; d.textContent = t; $('floats').append(d); floats.push({ d, me: 1, x: pl.x, z: pl.z, y: (pl.fy ?? height(pl.x, pl.z)) + 2.6, t: 1.3 }); }
function fade(f) { paused = true; $('fade').classList.add('on'); setTimeout(() => { f(); paused = !!open_; $('fade').classList.remove('on'); }, 350); }

// ---- 작은 지도
const maps = LAND_X.map(ox => { const map = document.createElement('canvas'); map.width = map.height = 128; const g = map.getContext('2d'), d = g.createImageData(128, 128), c = new THREE.Color(); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const w = LAND_W[landAt(ox)], x = (i / 128 - .5) * w + ox, z = (j / 128 - .5) * w, b = biome(x, z); c.setHex(b === 'sea' ? 0x2b98a6 : b === 'lake' || b === 'starlake' ? 0x49b6bd : GROUND[b]); const k = (j * 128 + i) * 4; d.data[k] = c.r * 255; d.data[k + 1] = c.g * 255; d.data[k + 2] = c.b * 255; d.data[k + 3] = 255; } g.putImageData(d, 0, 0); return map; });
function drawMap() { if (pl.under) return caveMap(); const c = $('map'), g = c.getContext('2d'), W = c.width, k = W / 210 * 1.7, at = (x, z) => [W / 2 + (x - pl.x) * k, W / 2 + (z - pl.z) * k], dot = (x, z, col, r) => { const [a, b] = at(x, z); g.fillStyle = col; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); }; g.fillStyle = '#2b98a6'; g.fillRect(0, 0, W, W); { const e = landAt(pl.x), w = LAND_W[e], [a, b] = at(LAND_X[e] - w / 2, -w / 2); if (joined) for (let i = 0; i < 6; i++) if (i !== e) { const v = LAND_W[i], [p, q] = at(LAND_X[e] + RP[i].x - RP[e].x - v / 2, RP[i].z - RP[e].z - v / 2); if (p < W && q < W && p + v * k > 0 && q + v * k > 0) g.drawImage(maps[i], p, q, v * k, v * k); } g.drawImage(maps[e], a, b, w * k, w * k); if (joined && landMap()) { const [p, q] = at(LAND_X[e] - RP[e].x - 480, -RP[e].z - 480); g.drawImage(bigLand, p, q, 960 * k, 960 * k); } if (e === 3) drawFaults(g, at, 4); if (e === 4) drawFlows(g, at, 6); if (e === 2 && floodNow().ph !== 'calm') { const [q, w] = at(FLAT.x - SIZE / 2, -SIZE / 2); g.drawImage(wetMap(), q, w, SIZE * k, SIZE * k); } if (e === 1 && fogNow().ph !== 'calm') { const [q, w] = at(EAST.x - SIZE / 2, -SIZE / 2); g.drawImage(lowMap(), q, w, SIZE * k, SIZE * k); } }
  if (landAt(pl.x) === 2) for (const n of nodes) if (n.k === 'salt' && n.hp > 0 && dist(n, pl) < 70) { dot(n.x, n.z, '#12556a', 5); dot(n.x, n.z, '#8fe6f5', 3.5); }
  for (const o of S.blds) if (o.k !== 'fence') dot(o.x, o.z, '#fff', 4); for (const e of beasts) if (!e.gone && !e.dead && dist(e, pl) < 34 && BEASTS[e.k].ai === 'hunt') dot(e.x, e.z, '#ff3d2e', 4); const bo = beasts.find(e => e.k === 'swell'); if (S.q >= 17 && !S.lit && !bo.gone) { const [q, w] = at(bo.x, bo.z), d = Math.hypot(q - W / 2, w - W / 2), m = Math.min(1, W * .42 / d); g.fillStyle = '#ff3d2e'; g.beginPath(); g.arc(W / 2 + (q - W / 2) * m, W / 2 + (w - W / 2) * m, 7, 0, 7); g.fill(); }
  giantMini(g, W, at); miniFlag(g, W, at); g.save(); g.translate(W / 2, W / 2); g.rotate(Math.PI - pl.dir); g.fillStyle = '#0d3a40'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.stroke(); g.fill(); g.restore(); }

// ---- 무기 고르기
function armsTray(on = $('arms').hidden) {
  $('arms').hidden = !on; if (!on) return;
  $('arms').innerHTML = `<b>무기 고르기</b>${ARMS.map((k, i) => { const own = !k || S.dur[k] > 0, r = RECIPES.find(r => r.id === k); return `<button data-w="${k}" aria-pressed="${S.weapon === k}" ${own ? '' : 'disabled'}>${k ? img(k) : '<i></i>'}<span>${k ? armName(k) : '맨손'}<small>${own ? `공격력 ${armDmg(k, k ? upOf(k) : 0)}${k === 'bow' ? `, 화살 ${S.inv.arrow || 0}` : ''}` : `${r.st ? STATIONS[r.st] + '에서' : '맨손으로'} 제작`}</small></span>${touch ? '' : `<kbd>${i + 1}</kbd>`}</button>`; }).join('')}`;
}
$('arms').addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (b) { equip(b.dataset.w); armsTray(false); } });
$('view').addEventListener('pointerdown', () => armsTray(false));

// ---- 상태 표시
const v3 = new THREE.Vector3(), scr = (x, y, z) => { v3.set(x, y, z).project(cam); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight, v3.z < 1]; };
let hudT = 0, zone = '', target = null; const text = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
function hud(dt) {
  if (ghost && playing) ghostStep();
  for (let i = floats.length; i--;) { const f = floats[i]; f.t -= dt; f.y += dt * .9; if (f.t <= 0) { f.d.remove(); floats.splice(i, 1); continue; } const [x, y] = scr(f.me ? pl.x : f.x, f.y, f.me ? pl.z : f.z); f.d.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; f.d.style.opacity = Math.min(1, f.t * 2.5); }
  petHud();
  if (!playing) { $('hint').hidden = $('say').hidden = $('foe').hidden = true; return; }
  if (stick) { $('stick').hidden = false; $('stick').style.transform = `translate(${stick.x0}px,${stick.y0}px)`; const x = stick.x - stick.x0, y = stick.y - stick.y0, l = Math.max(1, Math.hypot(x, y) / 46); $('knob').style.transform = `translate(${x / l}px,${y / l}px)`; } else $('stick').hidden = true;
  target = fish || ghost || pl.act || HOME.fixing ? null : pl.goal?.type === 'use' && alive(pl.goal.e) ? pl.goal.e : nearest(); $('homeb').hidden = !pl.under && !!(ghost || HOME.fixing || sail || fish || !HOME.nearHome()); $('homeb').lastChild.textContent = pl.under ? '굴 꾸미기' : '집 손보기'; $('hint').hidden = !target; if (target) { const [v, n] = label(target), [x, y] = scr(target.x, target.kind === 'cv' ? CAVE_Y + 1.9 : target.kind === 'room' && !target.door ? HOME.yOf(target) + 1.4 : height(target.x, target.z) + (target.kind === 'bld' ? Math.min(3.6, bldTall(target) + .5) : target.kind === 'folk' ? 2.5 : 1.7), target.z); text('hint', `${touch ? '' : 'E '}${v} · ${n}`); $('hint').style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; }
  const sp = folk.find(f => f.say > 0); $('say').hidden = !sp; if (sp) { const [x, y] = scr(sp.x, height(sp.x, sp.z) + 2.9, sp.z); text('say', sp.txt); $('say').style.transform = `translate(${clamp(x, 120, innerWidth - 120)}px,${y}px) translate(-50%,-100%)`; }
  const foe = pl.goal?.type === 'hit' ? pl.goal.e : beasts.filter(e => !e.dead && !e.gone && (e.on || e.hurt > 0 || e.hp < BEASTS[e.k].hp) && dist(e, pl) < 16).sort((a, b) => dist(a, pl) - dist(b, pl))[0]; $('foe').hidden = !foe || foe.dead; if (foe) { text('foen', BEASTS[foe.k].n); $('foeb').style.width = Math.max(0, foe.hp / BEASTS[foe.k].hp * 100) + '%'; }
  if ((hudT -= dt) > 0 && !dirty) return; hudT = .2;
  for (const k of ['hp', 'food', 'sta', 'warm']) { $(k).style.width = S[k] + '%'; $(k).parentNode.parentNode.className = S[k] < 22 ? 'low' : ''; }
  const h = hour(); text('time', `${dayNo()}일째 ${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 6) * 10).padStart(2, '0')} ${wxWord()}`); const b = pl.under ? '땅속 굴' : sail && (height(pl.x, pl.z) < -5 || Math.hypot(pl.x - LAND_X[landAt(pl.x)], pl.z) > LAND_S[landAt(pl.x)] / 2) ? '먼바다' : onIce() ? '언 바다' : BIOMES[biome(pl.x, pl.z)]; if (b !== zone) { zone = b; text('zone', b); }
  drawMap(); hold(); perilHud();
  const q = questShown(); text('qx', q ? q.x : S.lit5 ? '다섯 등대가 바다를 둥글게 지킵니다' : S.lit4 ? '네 등대가 네 땅을 지킵니다' : S.lit3 ? '세 등대가 세 땅을 지킵니다' : S.lit2 ? '두 등대가 두 땅을 지킵니다' : S.lit ? '두 땅을 잇는 뱃길이 열렸습니다' : '등대로 가서 불을 밝히세요'); text('qn', q && q.c > 1 ? `${q.n}/${q.c}` : ''); text('qh', q ? q.h : S.lit ? '배로 땅을 오가며 마을을 넓혀 보세요.' : '주민 4명과 함께 등대를 누르세요.'); { const p = pinned(); $('qp').hidden = !p; if (p) text('qp', `${p.x}${p.c > 1 ? ` ${sideN(p)}/${p.c}` : ''}`); text('qm', `눌러서 힌트 보기${sideWord()}`); }
  text('actl', sail ? '내리기' : ghost ? '짓기' : fish ? (fish.ph === 'wait' ? '거두기' : '당기기') : target ? label(target)[0] : S.dur.rod > 0 && waterSpot() ? '낚시' : '행동'); $('act').classList.toggle('alert', fish?.ph === 'bite');
  $('fishb').hidden = !(S.dur.rod > 0 && !fish && target && waterSpot()); const u = upOf(S.weapon), w = (S.weapon || 'none') + u; if ($('weap').dataset.k !== w) { $('weap').dataset.k = w; $('weap').firstElementChild.innerHTML = S.weapon ? img(S.weapon) + (u ? `<em>+${u}</em>` : '') : ''; } text('weapl', S.weapon === 'bow' ? `화살 ${S.inv.arrow || 0}` : S.weapon ? ITEMS[S.weapon].n : '맨손');
  if (dirty && open_) sheet(open_, openArg, 1); dirty = false;
}

// ---- 창
// 창고 곁에서는 창고의 재료도 함께 쓰므로, 가방과 창고에 든 수를 나누어 적는다
const heldIn = (bag, k) => k === '@fish' ? fishIds.reduce((a, f) => a + (bag[f] || 0), 0) : bag[k] || 0;
const needs = n => `<span class="need">${Object.entries(n).map(([k, c]) => { const h = has(k), s = storeNear() ? heldIn(S.stock, k) : 0; return `<i class="${h >= c ? 'ok' : 'no'}">${img(k)}${itemName(k)} ${h}/${c}${s ? `<small>(가방 ${heldIn(S.inv, k)}, 창고 ${s})</small>` : ''}</i>`; }).join('')}</span>`;
const TITLES = { quest: '목표', bag: '가방', craft: '제작', build: '건축', town: '마을', set: '설정', bld: '건물', forge: '무기 벼리기', cave: '굴 꾸미기' };
let bagSel = null;
// 창마다의 갈래(tab). 마지막으로 연 갈래를 기억하고, 목표가 바뀌면 그 목표가 든 갈래를 연다
const BUILD_IN = { home: '집', cave: '집', hut: '집', house: '집', stilt: '집', bench: '시설', rack: '시설', kiln: '시설', store: '시설', fire: '시설', brazier: '시설', farm: '마을', trap: '마을', pen: '마을', fence: '마을', lamp: '마을', censer: '대비', levee: '대비', dam: '대비' };
const buildTab = k => BUILD_IN[k] || (k === 'boat' || k.startsWith('light') ? '등대·배' : '마을');
const itemTab = k => { const i = ITEMS[k]; return i.dmg || k === 'arrow' ? '무기' : i.gear ? '옷·장비' : i.tool ? '도구' : i.food || i.heal ? '음식·약' : '재료'; }, craftTab = k => k === 'bait' ? '도구' : itemTab(k);
const bagTab = k => itemTab(k) === '음식·약' ? '음식·약' : '재료';
// 재료를 다시 나누는 작은 제목
const STUFF = { '풀과 나무': ['branch', 'wood', 'plank', 'fiber', 'rope', 'bluewood', 'cotton', 'cattail', 'mistcap'], '돌과 쇠': ['stone', 'flint', 'clay', 'brick', 'amber', 'iron', 'ingot', 'ember', 'salt', 'starore'], '사냥에서 얻은 것': ['hide', 'leather', 'bone', 'feather', 'shell', 'nightfang'], '쓰는 것과 귀한 것': [] };
const stuffOf = k => Object.keys(STUFF).find(g => STUFF[g].includes(k)) || '쓰는 것과 귀한 것';
const TABS = { build: ['집', '시설', '마을', '대비', '등대·배'], craft: ['도구', '무기', '옷·장비', '음식·약', '재료'], bag: ['재료', '음식·약', '장비', '숙련'], town: ['주민', '동료', '도전'] };
const tabNow = { quest: '지금 목표', build: '집', craft: '도구', bag: '재료', town: '주민' }, tabQ = {};
const wanted = k => { const q = questShown(); return q && (k === 'build' && q.t === 'build' && BUILDS[q.k] || k === 'craft' && q.t === 'make' && ITEMS[q.k]) ? q.k : null; };
const listOf = st => RECIPES.map((r, i) => ({ r, i, w: craftBlock(r), t: craftTab(r.id) })).filter(o => !st || o.r.st === st);
// 갈래마다 지금 만들 수 있는 가짓수
function tabsOf(k, arg) {
  if (k === 'quest') return TABS_Q();
  if (k === 'build') return TABS.build.map(t => [t, Object.keys(BUILDS).filter(b => buildTab(b) === t && !(b === 'boat' && mine()) && !buildBlock(b)).length]);
  if (k === 'craft') { const l = listOf(arg); return TABS.craft.filter(t => l.some(o => o.t === t)).map(t => [t, l.filter(o => o.t === t && !o.w).length]); }
  if (k === 'bag') return TABS.bag.map(t => [t, 0]); if (k === 'town') return TABS.town.filter(t => t !== '도전' || doomPanel()).map(t => [t, 0]); return [];
}
function drawTabs(k, arg, keep) {
  const l = tabsOf(k, arg), w = wanted(k); if (!keep && w && tabQ[k] !== w) { const t = k === 'build' ? buildTab(w) : craftTab(w); if (l.some(o => o[0] === t)) { tabNow[k] = t; tabQ[k] = w; } } if (l.length && !l.some(o => o[0] === tabNow[k])) tabNow[k] = l[0][0];
  $('stabs').hidden = l.length < 2; $('stabs').innerHTML = l.map(([t, n]) => `<button role="tab" data-t="${t}" aria-selected="${tabNow[k] === t}">${t}${n ? `<i>${n}</i>` : ''}</button>`).join('');
}
$('stabs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b || !open_) return; tabNow[open_] = b.dataset.t; bagSel = null; sheet(open_, openArg, 1); $('sbody').scrollTop = 0; sfx('pick'); });
function toggle(k) { open_ === k ? sheet(null) : sheet(k); }
function sheet(k, arg, keep) {
  open_ = k; openArg = arg || null; $('arms').hidden = true; $('sheet').hidden = !k; paused = !!k; document.querySelectorAll('#menu button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === k)); if (!k) { bagSel = null; return; } if (ghost) cancelBuild(); HOME.close(); if (!keep) { stick = null; pl.goal = null; sfx('pick'); }
  $('stitle').textContent = k === 'bld' ? BUILDS[arg.k].n : k === 'craft' && arg ? `${STATIONS[arg]}에서 제작` : k === 'pet' ? arg.n : TITLES[k]; drawTabs(k, arg, keep); const top = $('sbody').scrollTop, act = document.activeElement?.dataset?.a; $('sbody').innerHTML = VIEWS[k](arg); $('sbody').scrollTop = keep ? top : 0; if (keep && act) $('sbody').querySelector(`[data-a="${CSS.escape(act)}"]`)?.focus({ preventScroll: true });
}
const slot = (pre, k, n) => `<button class="slot" data-a="${pre}:${k}" aria-pressed="${bagSel === pre + ':' + k}">${img(k)}<b>${Math.floor(n)}</b><span>${ITEMS[k].n}</span></button>`;
// 가방과 창고의 물건: 지금 갈래만, 재료는 작은 제목으로 나누어 보인다
function slots(bag, pre) {
  const l = Object.entries(bag).filter(([k]) => bagTab(k) === tabNow.bag); if (!l.length) return `<p>${tabNow.bag === '재료' ? '재료가' : '음식과 약이'} 없습니다.</p>`; const draw = l => `<div class="slots">${l.map(([k, n]) => slot(pre, k, n)).join('')}</div>`;
  return tabNow.bag !== '재료' || l.length < 7 ? draw(l) : Object.keys(STUFF).map(g => { const q = l.filter(([k]) => stuffOf(k) === g); return q.length ? `<h4>${g}</h4>${draw(q)}` : ''; }).join('');
}
// 옮기거나 버릴 개수. 물건을 고르면 전부로 시작하고, 가방에는 무게가 되는 만큼만 들어간다
let bagN = 0;
const heldN = (side, id) => Math.floor((side === 'inv' ? S.inv : S.stock)[id] || 0), roomN = id => ITEMS[id].w ? Math.max(0, Math.floor((cap() - weight()) / ITEMS[id].w + 1e-6)) : 1e9;
const moveN = (side, id) => Math.min(bagN, heldN(side, id), side === 'stock' ? roomN(id) : 1e9);
const moveWord = (side, id) => `${side === 'inv' ? '창고에' : '가방에'} ${moveN(side, id)}개 넣기`, tightWord = (side, id) => side === 'stock' && roomN(id) < bagN ? `가방에는 무게 때문에 ${roomN(id)}개까지만 더 들어갑니다.` : '';
function qtyView(side, id, st) {
  const max = heldN(side, id); if (!max) return ''; bagN = clamp(Math.floor(bagN) || max, 1, max);
  return `<div class="qty"><button data-a="qty:-1" aria-label="하나 줄이기">−</button><input type="number" inputmode="numeric" id="qtyn" min="1" max="${max}" value="${bagN}" aria-label="개수"><button data-a="qty:1" aria-label="하나 늘리기">+</button><input type="range" id="qtyr" min="1" max="${max}" value="${bagN}" aria-label="개수 조절"${max < 2 ? ' disabled' : ''}></div>
    <div class="qty">${[['1개', 1], ['10개', 10], ['절반', Math.ceil(max / 2)], ['전부', max]].filter(([, n], i) => n <= max && (i !== 0 && i !== 1 || max > n)).map(([t, n]) => `<button data-a="qtyset:${n}">${t}</button>`).join('')}</div>
    <div class="qty">${st ? `<button class="go" id="qtym" data-a="move:${side}:${id}"${moveN(side, id) ? '' : ' disabled'}>${moveWord(side, id)}</button>` : ''}<button id="qtyd" data-a="drop:${side}:${id}">${bagN}개 버리기</button></div><small class="tight" id="qtyt">${st ? tightWord(side, id) : ''}</small>`;
}
function setQty(n, from) { // 창을 다시 그리지 않고 숫자만 바꾼다. 끌거나 적는 동안에도 끊기지 않는다
  const [side, id] = (bagSel || '').split(':'); if (!$('qtyn') || !ITEMS[id]) return; bagN = clamp(Math.floor(n) || 1, 1, heldN(side, id)); if (from !== 'qtyn') $('qtyn').value = bagN; if (from !== 'qtyr') $('qtyr').value = bagN;
  if ($('qtym')) { text('qtym', moveWord(side, id)); $('qtym').disabled = !moveN(side, id); text('qtyt', tightWord(side, id)); } delete $('qtyd').dataset.sure; text('qtyd', `${bagN}개 버리기`);
}
const VIEWS = {
  bag() {
    const st = storeNear(), tools = Object.keys(S.dur), gear = Object.keys(S.gear), [side, id] = (bagSel || '').split(':'), it = ITEMS[id], bag = side === 'inv' ? S.inv : S.stock, on = it && bag[id];
    const fx = it && [it.food && `포만감 +${it.food}`, it.heal && `체력 +${it.heal}`, it.cure && `독기 -${it.cure}`, it.sick && '날로 먹으면 체력이 줄어듭니다'].filter(Boolean).join(', ');
    if (tabNow.bag === '장비') return `<div class="tools">${[...tools.map(k => `<div${ITEMS[k].dmg ? ' class="arm"' : ''}>${img(k)}<span>${armName(k)}<em><u style="width:${Math.min(100, S.dur[k] / (ITEMS[k].dmg ? maxDur(k) : ITEMS[k].dur) * 100)}%"></u></em></span>${ITEMS[k].dmg ? `<button class="wield" data-a="wield:${k}" aria-pressed="${S.weapon === k}">${S.weapon === k ? '들고 있음' : '들기'}</button><button class="wield" data-a="forge:${k}" aria-label="${ITEMS[k].n} 벼리기">벼리기</button>` : ''}</div>`), ...gear.map(k => `<div>${img(k)}<span>${ITEMS[k].n} (착용 중)</span></div>`)].join('') || '<p>아직 장비가 없습니다.</p>'}</div>`;
    if (tabNow.bag === '숙련') return `<div class="tools">${Object.keys(SKILLS).map(k => `<div><span>${SKILLS[k]} ${S.sk[k].l}레벨<em><u style="width:${S.sk[k].l >= 10 ? 100 : Math.min(100, S.sk[k].x / (20 + S.sk[k].l * 22) * 100)}%"></u></em></span></div>`).join('')}</div>`;
    return `<div class="detail">${on ? `${img(id)}<p><b>${it.n}</b><br>${fx || (USES[id] || '제작 재료입니다.')}<br><small>가방 ${S.inv[id] || 0}개${HOME.has('store') ? `, 창고 ${S.stock[id] || 0}개` : ''}, 한 개 무게 ${it.w}</small></p><div>${side === 'inv' && (it.food || it.heal) ? `<button class="go" data-a="eat:${id}">${it.food ? '먹기' : '바르기'}</button>` : ''}</div>${side === 'inv' || st ? qtyView(side, id, st) : ''}` : '<p>물건을 누르면 쓰임새가 나옵니다.</p>'}</div>
    <h3>가방 <small${weight() > cap() ? ' class="over"' : ''}>무게 ${+weight().toFixed(1)} / ${cap()}</small></h3>${slots(S.inv, 'inv')}
    ${st ? `<h3>창고 <button data-a="allin">재료 모두 넣기</button></h3>${slots(S.stock, 'stock')}${S.blds.some(b => b.k === 'store' && dist(b, pl) < 22) ? '<button data-a="fix" data-k="store">창고 살펴보기</button>' : ''}${pl.under ? '<button data-a="den">저장고 옮기기, 허물기</button>' : ''}` : HOME.has('store') ? '<p class="mute">창고 가까이 가면 물건을 옮길 수 있습니다.</p>' : ''}`;
  },
  craft(st) { const w0 = wanted('craft'), list = listOf(st).filter(o => o.t === tabNow.craft).sort((a, b) => (b.r.id === w0) - (a.r.id === w0) || !!a.w - !!b.w); return `${!st || st === 'bench' ? tabNow.craft === '무기' ? forgeLink(st) : '' : ''}<div class="cards">${list.map(({ r, i, w }) => card(r.id, ITEMS[r.id].n + (r.n ? ` ×${r.n}` : ''), r.d, r.need, `craft:${i}`, w, '만들기', r.id === w0)).join('')}</div>${st && pl.under ? '<button data-a="den">이 방 옮기기, 허물기</button>' : st && S.blds.some(b => b.k === st && dist(b, pl) < 9) ? `<button data-a="fix">이 시설 살펴보기</button>` : ''}`; },
  forge(id) { return forgeView(id); },
  build() {
    const w0 = wanted('build'), l = Object.keys(BUILDS).filter(k => buildTab(k) === tabNow.build).map(k => ({ k, w: k === 'boat' && mine() ? '' : buildBlock(k) })).sort((a, b) => (b.k === w0) - (a.k === w0) || /이미/.test(a.w) - /이미/.test(b.w) || !!a.w - !!b.w);
    return `<div class="cards">${l.map(({ k, w }) => k === 'boat' && mine() ? card('b_boat', BUILDS.boat.n, '배가 멀리 있거나 다른 섬에 있으면, 지금 있는 섬의 가까운 물가로 부릅니다.', {}, 'callboat', callWhy(), '배 부르기') : card('b_' + k, BUILDS[k].n, BUILDS[k].d, BUILDS[k].need, `place:${k}`, w, '자리 잡기', k === w0)).join('')}</div>`;
  },
  cave(b) { return caveView(b); },
  quest() { return questView(); },
  pet(p) { const n = S.pets.indexOf(p); return n < 0 ? '<p>들판으로 돌아갔습니다.</p>' : petCard(p, n); },
  town() {
    if (tabNow.town === '동료') return petPanel(); if (tabNow.town === '도전') return doomPanel(); const t = Object.keys(ROLES); return `<div class="town"><p><b>${villageName()}</b><span>건물 ${S.blds.length}채, 주민 ${S.folk.length}명, 살 곳 ${homes()}명분</span></p></div>
    ${S.folk.length ? S.folk.map((f, i) => `<div class="folk"><b>${esc(f.n)}${f.sad ? ' (배고픔)' : ''}</b><div role="group" aria-label="${esc(f.n)} 역할">${t.map(r => `<button data-a="role:${i}:${r}" aria-pressed="${f.role === r}">${ROLES[r][0]}</button>`).join('')}</div></div>`).join('') : '<p>아직 주민이 없습니다. 이엉움막이나 널집, 이음집의 침실을 지으면 표류민이 찾아옵니다.</p>'}
    <p class="mute">주민은 약 50초마다 모은 것을 창고에 넣고, 창고의 음식을 먹습니다. 파수꾼이 있으면 칼깃이가 마을에 다가오지 못합니다.${S.folk.length && !HOME.has('store') ? ' 지금은 창고가 없어 일하지 못합니다.' : ''}</p>`;
  },
  bld(b) { const d = BUILDS[b.k], g = b.k === 'farm' ? `자란 정도 ${Math.min(100, Math.floor(b.grow / 2.4))}%` : b.k === 'trap' ? `잡힌 물고기 ${Math.min(4, Math.floor(b.grow / 100))}마리${dryTrap(b) ? ' (물이 빠져 쉬고 있습니다)' : ''}` : ''; return `<div class="detail">${img('b_' + b.k)}<p>${d.d}${g ? `<br><b>${g}</b>` : ''}${d.sleep ? '<br>저녁 6시부터 잘 수 있습니다.' : ''}${broken(b) ? '<br><b>무너져서 쓸 수 없습니다. 가까이 서서 다시 세우세요.</b>' : b.dm >= 1 ? `<br><b>상한 정도 ${Math.round(b.dm)}%</b>` : ''}${b.br ? '<br>버팀목을 댔습니다.' : ''}</p></div>${b.k === 'pen' ? S.pets.map((p, n) => p !== lead() && ownPen(p) === b ? petCard(p, n) : '').join('') : ''}${joinView(b)}<button data-a="demo">허물고 재료 절반 돌려받기</button>`; },
  set() { return `<div class="keys">${(touch ? [['화면 끌기', '걷기'], ['땅이나 물건 누르기', '이동, 줍기, 공격'], ['두 손가락', '확대와 축소'], ['둥근 지도 누르기', '큰 지도 보기'], ['구르기', '붉은 원이 차기 전에 피하기']] : [['WASD', '걷기'], ['왼쪽 클릭', '이동, 줍기, 공격'], ['E', '행동'], ['F', '공격'], ['스페이스', '구르기'], ['Q', '먹기'], ['G', '낚시'], ['R', '지을 건물 돌리기'], ['H', '먹이 던지기'], ['N', '이음집 손보기'], ['Z', '고치기와 버팀목 대기'], ['X', '동료 타기와 내리기'], [`T, 1~${ARMS.length}`, '무기 바꾸기'], ['I C B V', '가방, 제작, 건축, 마을'], ['M', '큰 지도'], ['휠', '확대와 축소']]).map(([a, b]) => `<p><b>${a}</b><span>${b}</span></p>`).join('')}</div>
    <div class="row"><button data-a="mute">${mute ? '소리 켜기' : '소리 끄기'}</button><button data-a="gfx">그래픽: ${lite ? '가볍게' : '선명하게'}</button><button data-a="save">지금 저장</button><button data-a="home">처음 화면</button></div>
    <h3>배경음 (background music)</h3><label class="vol"><input type="range" id="musicv" min="0" max="100" step="5" value="${Math.round(MU.vol * 100)}" aria-label="배경음 크기"><b id="musicn">${MU.vol ? Math.round(MU.vol * 100) : '끔'}</b></label>
    <h3>저장 코드 (save code)</h3><p class="mute">15초마다 자동으로 저장됩니다. 다른 기기로 옮기거나 백업하려면 코드를 복사해 두세요.</p><textarea id="code" aria-label="저장 코드" placeholder="가져올 저장 코드를 붙여 넣으세요"></textarea><div class="row"><button data-a="copy">내 코드 복사</button><button data-a="paste">코드 불러오기</button></div><p id="codemsg" role="status"></p>`; },
};
const USES = { branch: '도구, 모닥불, 울타리에 쓰입니다.', wood: '작업대에서 널빤지로 켭니다.', stone: '도구와 가마의 재료입니다.', flint: '화살과 흑요석창에 쓰이고 무기를 벼릴 때도 듭니다.', bone: '뼈망치를 만들고 무기를 벼릴 때 씁니다.', feather: '화살, 깃활, 칼깃쌍칼에 쓰입니다.', leather: '가죽옷과 무기, 등짐바구니에 쓰입니다.', fiber: '세 가닥을 꼬면 밧줄이 됩니다.', clay: '가마에서 벽돌로 굽습니다.', hide: '건조대에서 무두가죽이 됩니다.', tide: '물때등대의 불씨입니다. 너울창에도 쓰입니다.', bait: '낚시할 때 저절로 하나씩 쓰입니다.', arrow: '깃활에 쓰입니다.', herb: '연고와 해물탕에 들어갑니다.', shell: '미끼와 등불대, 목걸이에 쓰입니다.', amber: '호박날창과 호박목걸이의 재료입니다.', bluewood: '푸른빛이 도는 단단한 나무입니다. 호박날창의 자루가 됩니다.', cotton: '솜누비옷과 숨가리개를 만들 때 씁니다.', mistcap: '모닥불에서 해독즙을 달입니다. 독안개가 낀 동안에만 돋습니다.', shard: '백 년 전에 떨어진 별돌의 조각입니다. 섬마다 세우는 등대의 불씨가 됩니다.', iron: '가마에서 쇠붙이로 굽습니다. 땅이 갈라진 동안에만 틈 가장자리에서 나옵니다.', ingot: '쇠메와 등대에 쓰입니다.', smelt: '언 바다와 호수에서만 낚입니다.', ember: '불돌화로와 불돌주머니, 불숨등대에 쓰입니다. 용암이 식는 동안에만 골짜기에서 나옵니다.', cattail: '뜸조끼와 기둥집, 둑에 쓰입니다.', salt: '썰물등대의 등피가 됩니다. 바다가 멀리 물러났을 때만 갯벌에서 나옵니다.' };
// 옛 집과 시설을 이음집의 방으로 바꾸는 단추
function joinView(b) { const m = MERGE[b.k]; if (!m) return ''; const h = HOME.joinable(b), off = can(m.need) ? '' : 'disabled', t = ROOMS[m.t].n; return `<h3>이음집으로 합치기</h3><p>허물어서 이음집의 ${jo(t, '으로', '로')} 바꿉니다. ${BUILDS[b.k].home ? '살던 주민은 그대로 머뭅니다.' : ''}${m.back ? ` 남는 재료(${Object.entries(m.back).map(([k, n]) => `${ITEMS[k].n} ${n}`).join(', ')})도 돌려받습니다.` : ''}</p>${Object.keys(m.need).length ? needs(m.need) : ''}<div class="row">${h ? `<button class="go" data-a="join" ${off}>지은 이음집에 붙이기</button>` : ''}<button ${h ? '' : 'class="go"'} data-a="renew" ${off}>새 이음집으로 바꾸기</button></div><h3>허물기</h3>`; }
function card(pic, n, d, need, a, why, go, aim) { return `<article class="${why ? 'off' : ''}">${img(pic)}<div><b>${n}${aim ? ' <mark>목표</mark>' : ''}</b><p>${d}</p>${needs(need)}</div><button class="go" data-a="${a}" ${why ? 'disabled' : ''}>${why || go}</button></article>`; }
const enc = t => btoa(String.fromCharCode(...new TextEncoder().encode(t))), dec = t => new TextDecoder().decode(Uint8Array.from(atob(t.trim()), c => c.charCodeAt(0)));
$('sbody').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const [a, x, y] = b.dataset.a.split(':');
  if (a === 'inv' || a === 'stock') { bagSel = `${a}:${x}`; bagN = 0; $('sbody').scrollTop = 0; /* 개수를 정하는 칸이 맨 위에 있다 */ } else if (a === 'qty') return setQty(bagN + +x); else if (a === 'qtyset') return setQty(+x); else if (a === 'eat') eat(x); else if (a === 'wield') equip(x); else if (a === 'up') upgrade(x); else if (a === 'forge') return x === 'back' ? sheet('craft', stationNear('bench') ? 'bench' : null) : sheet('forge', x); else if (a === 'drop') {
    const n = Math.min(bagN, heldN(x, y)), f = x === 'inv' ? S.inv : S.stock; if (n < 1) return; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = `한 번 더 누르면 ${n}개를 버립니다`; return; }
    f[y] -= n; if (!(f[y] > 0)) { delete f[y]; bagSel = null; } bagN = 0; toast(`${ITEMS[y].n} ${n}개를 버렸습니다`);
  }
  else if (a === 'move') { const n = moveN(x, y), f = x === 'inv' ? S.inv : S.stock, t = x === 'inv' ? S.stock : S.inv; if (n > 0) { t[y] = (t[y] || 0) + n; f[y] -= n; if (!(f[y] > 0)) { delete f[y]; bagSel = null; } bagN = 0; } else toast('가방이 가득 찼습니다'); }
  else if (a === 'allin') { for (const k in S.inv) if (!['grilled', 'grillfish', 'stew', 'melonsoup', 'melon', 'salve', 'antidote', 'arrow', 'bait'].includes(k)) { S.stock[k] = (S.stock[k] || 0) + S.inv[k]; delete S.inv[k]; } bagSel = null; }
  else if (a === 'craft') craft(RECIPES[x]); else if (a === 'place') return startBuild(x); else if (a === 'callboat') return callBoat(); else if (a === 'role') S.folk[x].role = y; else if (a === 'fix') { const o = S.blds.filter(o => o.k === (b.dataset.k || openArg)).sort((p, q) => dist(p, pl) - dist(q, pl))[0]; if (o) return sheet('bld', o); } else if (a === 'demo') { if (b.dataset.sure) return demolish(openArg); b.dataset.sure = 1; b.textContent = '한 번 더 누르면 허뭅니다'; return; }
  else if (a === 'den') return sheet('cave', pl.under); else if (a === 'join') return HOME.open(HOME.joinable(openArg), openArg); else if (a === 'renew') { const o = openArg; sheet(null); return HOME.renew(o); }
  else if (a === 'pet') { if (petClick(b, x, +y)) return; }
  else if (a === 'mute') { mute = !mute; try { localStorage.setItem('gwangyaro.mute', mute ? '1' : '0'); } catch { } if (master) master.gain.value = mute ? 0 : .5; } else if (a === 'gfx') { setLite(!lite, 1); gfxSet = lite ? 'lite' : 'full'; } else if (a === 'save') { cloudT = 0; save(); if (!saveBad) toast('저장했습니다', 1); }
  else if (a === 'home') { save(); sheet(null); playing = false; $('hud').hidden = true; $('title').hidden = false; offer(S); return; }
  else if (a === 'copy') { const t = enc(dump()); $('code').value = t; $('code').select(); (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => $('codemsg').textContent = '복사했습니다.', () => $('codemsg').textContent = '위 칸의 코드를 직접 복사해 주세요.'); return; }
  else if (a === 'paste') { let d = null; try { d = parseSave(dec($('code').value)); } catch { } if (!d) { $('codemsg').textContent = '코드를 읽지 못했습니다. 빠진 글자가 없는지 확인해 주세요.'; return; } sheet(null); begin(d); toast('저장 코드를 불러왔습니다', 1); return; }
  sheet(open_, openArg, 1); dirty = true;
});
document.querySelectorAll('#menu button').forEach(b => b.onclick = () => { audio(); toggle(b.dataset.m); });
HOME.init(); $('sx').onclick = () => sheet(null); $('ok').onclick = confirmBuild; $('no').onclick = cancelBuild; $('turn').onclick = () => turnGhost(1); $('turnl').onclick = () => turnGhost(-1);
const press = (id, f) => { $(id).addEventListener('pointerdown', e => { e.preventDefault(); audio(); if (!playing || paused) return; if (id === 'act') pressed = true; f(); }); $(id).addEventListener('click', e => { if (e.detail === 0 && playing && !paused) f(); }); };
press('act', () => fish?.ph === 'reel' ? 0 : doAct()); press('hit', () => attack()); press('dodge', roll); press('eatb', quickEat); press('weap', () => armsTray()); press('fishb', cast); press('petb', petButton); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => pressed = false);
$('again').onclick = revive; $('endx').onclick = () => { $('end').hidden = true; };

// ---- 처음 화면
let offered = null;
function offer(d) { if (offered && offered.savedAt > d.savedAt) return; offered = d; $('cont').hidden = false; $('cont').firstElementChild.textContent = '이어서 하기'; $('contd').textContent = `${Math.floor((d.t / DAY * 24 + 6) / 24) + 1}일째, 건물 ${d.blds.length}채, 주민 ${d.folk.length}명`; $('start').textContent = '새로 시작'; }
$('cont').onclick = () => { audio(); begin(parseSave(JSON.stringify(offered))); };
$('start').onclick = e => { audio(); if (offered && !e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = '기존 기록을 지우고 시작'; return; } offered = null; begin(null); };
{ const d = readLocal(); if (d) offer(d); } cloudInit();
addEventListener('pagehide', () => playing && save()); document.addEventListener('visibilitychange', () => { if (document.hidden && playing) save(); });
window.claude?.hot?.snapshot(() => playing ? { s: dump() } : {}); const resume = d => { const s = d?.s && parseSave(d.s); if (s) begin(s); }; window.claude?.hot?.ready ? window.claude.hot.ready(resume) : resume(window.claude?.hot?.data);
$('load').remove(); requestAnimationFrame(frame);
// 설치형 웹앱(PWA): 자체 주소에 올렸을 때만 오프라인 저장을 켠다
if ('serviceWorker' in navigator && location.hostname.endsWith('github.io')) navigator.serviceWorker.register('sw.js').catch(() => { });
$('sbody').addEventListener('input', e => { if (/^qty[nr]$/.test(e.target.id)) return setQty(+e.target.value, e.target.id); if (e.target.id !== 'musicv') return; setMusic(e.target.value / 100); text('musicn', MU.vol ? e.target.value : '끔'); });
$('sbody').addEventListener('change', e => { if (e.target.id === 'qtyn') setQty(+e.target.value); }); // 빈칸이나 넘치는 수를 적으면 맞는 수로 고친다
