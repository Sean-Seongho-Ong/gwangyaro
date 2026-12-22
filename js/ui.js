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
function floatAt(o, t, cls = '') { const d = document.createElement('b'); d.className = cls; d.textContent = t; $('floats').append(d); floats.push({ d, x: o.x, z: o.z, y: height(o.x, o.z) + 2.4, t: 1.1 }); }
function pop(t, bad) { for (const f of floats) if (f.me) f.y += .55; const d = document.createElement('b'); d.className = bad ? 'bad' : ''; d.textContent = t; $('floats').append(d); floats.push({ d, me: 1, x: pl.x, z: pl.z, y: height(pl.x, pl.z) + 2.6, t: 1.3 }); }
function fade(f) { paused = true; $('fade').classList.add('on'); setTimeout(() => { f(); paused = !!open_; $('fade').classList.remove('on'); }, 700); }

// ---- 작은 지도
const map = document.createElement('canvas'); map.width = map.height = 128;
{ const g = map.getContext('2d'), d = g.createImageData(128, 128), c = new THREE.Color(); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const x = (i / 128 - .5) * 210, z = (j / 128 - .5) * 210, b = biome(x, z); c.setHex(b === 'sea' ? 0x2b98a6 : b === 'lake' ? 0x49b6bd : GROUND[b]); const k = (j * 128 + i) * 4; d.data[k] = c.r * 255; d.data[k + 1] = c.g * 255; d.data[k + 2] = c.b * 255; d.data[k + 3] = 255; } g.putImageData(d, 0, 0); }
function drawMap() { const c = $('map'), g = c.getContext('2d'), W = c.width, k = W / 210 * 1.7, at = (x, z) => [W / 2 + (x - pl.x) * k, W / 2 + (z - pl.z) * k], dot = (x, z, col, r) => { const [a, b] = at(x, z); g.fillStyle = col; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); }; g.fillStyle = '#2b98a6'; g.fillRect(0, 0, W, W); const [a, b] = at(-105, -105); g.drawImage(map, a, b, 210 * k, 210 * k);
  for (const o of S.blds) if (o.k !== 'fence') dot(o.x, o.z, '#fff', 4); for (const e of beasts) if (!e.gone && !e.dead && dist(e, pl) < 34 && BEASTS[e.k].ai === 'hunt') dot(e.x, e.z, '#ff3d2e', 4); const bo = beasts.find(e => e.k === 'swell'); if (S.q >= 17 && !S.lit && !bo.gone) { const [q, w] = at(bo.x, bo.z), d = Math.hypot(q - W / 2, w - W / 2), m = Math.min(1, W * .42 / d); g.fillStyle = '#ff3d2e'; g.beginPath(); g.arc(W / 2 + (q - W / 2) * m, W / 2 + (w - W / 2) * m, 7, 0, 7); g.fill(); }
  miniFlag(g, W, at); g.save(); g.translate(W / 2, W / 2); g.rotate(Math.PI - pl.dir); g.fillStyle = '#0d3a40'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.stroke(); g.fill(); g.restore(); }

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
  target = fish || ghost || pl.act ? null : nearest(); $('hint').hidden = !target; if (target) { const [v, n] = label(target), [x, y] = scr(target.x, height(target.x, target.z) + (target.kind === 'bld' ? 2.6 : target.kind === 'folk' ? 2.5 : 1.7), target.z); text('hint', `${touch ? '' : 'E '}${v} · ${n}`); $('hint').style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; }
  const sp = folk.find(f => f.say > 0); $('say').hidden = !sp; if (sp) { const [x, y] = scr(sp.x, height(sp.x, sp.z) + 2.9, sp.z); text('say', sp.txt); $('say').style.transform = `translate(${clamp(x, 120, innerWidth - 120)}px,${y}px) translate(-50%,-100%)`; }
  const foe = pl.goal?.type === 'hit' ? pl.goal.e : beasts.filter(e => !e.dead && !e.gone && (e.on || e.hurt > 0 || e.hp < BEASTS[e.k].hp) && dist(e, pl) < 16).sort((a, b) => dist(a, pl) - dist(b, pl))[0]; $('foe').hidden = !foe || foe.dead; if (foe) { text('foen', BEASTS[foe.k].n); $('foeb').style.width = Math.max(0, foe.hp / BEASTS[foe.k].hp * 100) + '%'; }
  if ((hudT -= dt) > 0 && !dirty) return; hudT = .2;
  for (const k of ['hp', 'food', 'sta', 'warm']) { $(k).style.width = S[k] + '%'; $(k).parentNode.parentNode.className = S[k] < 22 ? 'low' : ''; }
  const h = hour(); text('time', `${dayNo()}일째 ${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 6) * 10).padStart(2, '0')} ${wxWord()}`); const b = BIOMES[biome(pl.x, pl.z)]; if (b !== zone) { zone = b; text('zone', b); }
  drawMap(); hold();
  const q = questShown(); text('qx', q ? q.x : S.lit ? '섬의 등대가 빛나고 있습니다' : '등대로 가서 불을 밝히세요'); text('qn', q && q.c > 1 ? `${q.n}/${q.c}` : ''); text('qh', q ? q.h : S.lit ? '마을을 마음껏 넓혀 보세요.' : '주민 4명과 함께 등대를 누르세요.');
  text('actl', ghost ? '짓기' : fish ? (fish.ph === 'wait' ? '거두기' : '당기기') : target ? label(target)[0] : S.dur.rod > 0 && waterSpot() ? '낚시' : '행동'); $('act').classList.toggle('alert', fish?.ph === 'bite');
  $('fishb').hidden = !(S.dur.rod > 0 && !fish && target && waterSpot()); const u = upOf(S.weapon), w = (S.weapon || 'none') + u; if ($('weap').dataset.k !== w) { $('weap').dataset.k = w; $('weap').firstElementChild.innerHTML = S.weapon ? img(S.weapon) + (u ? `<em>+${u}</em>` : '') : ''; } text('weapl', S.weapon === 'bow' ? `화살 ${S.inv.arrow || 0}` : S.weapon ? ITEMS[S.weapon].n : '맨손');
  if (dirty && open_) sheet(open_, openArg, 1); dirty = false;
}

// ---- 창
const needs = n => `<span class="need">${Object.entries(n).map(([k, c]) => { const h = has(k); return `<i class="${h >= c ? 'ok' : 'no'}">${img(k)}${itemName(k)} ${h}/${c}</i>`; }).join('')}</span>`;
const TITLES = { bag: '가방', craft: '제작', build: '건축', town: '마을', set: '설정', bld: '건물', forge: '무기 벼리기' };
let bagSel = null;
function toggle(k) { open_ === k ? sheet(null) : sheet(k); }
function sheet(k, arg, keep) {
  open_ = k; openArg = arg || null; $('arms').hidden = true; $('sheet').hidden = !k; paused = !!k; document.querySelectorAll('#menu button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === k)); if (!k) { bagSel = null; return; } if (ghost) cancelBuild(); if (!keep) { stick = null; pl.goal = null; sfx('pick'); }
  $('stitle').textContent = k === 'bld' ? BUILDS[arg.k].n : k === 'craft' && arg ? `${STATIONS[arg]}에서 제작` : TITLES[k]; const top = $('sbody').scrollTop, act = document.activeElement?.dataset?.a; $('sbody').innerHTML = VIEWS[k](arg); $('sbody').scrollTop = keep ? top : 0; if (keep && act) $('sbody').querySelector(`[data-a="${CSS.escape(act)}"]`)?.focus({ preventScroll: true });
}
const slots = (bag, pre) => Object.entries(bag).map(([k, n]) => `<button class="slot" data-a="${pre}:${k}" aria-pressed="${bagSel === pre + ':' + k}">${img(k)}<b>${Math.floor(n)}</b><span>${ITEMS[k].n}</span></button>`).join('');
const VIEWS = {
  bag() {
    const st = S.blds.some(b => b.k === 'store') && storeNear(), tools = Object.keys(S.dur), gear = Object.keys(S.gear), [side, id] = (bagSel || '').split(':'), it = ITEMS[id], bag = side === 'inv' ? S.inv : S.stock, on = it && bag[id];
    const fx = it && [it.food && `포만감 +${it.food}`, it.heal && `체력 +${it.heal}`, it.sick && '날로 먹으면 체력이 줄어듭니다'].filter(Boolean).join(', ');
    return `<div class="detail">${on ? `${img(id)}<p><b>${it.n}</b><br>${fx || (USES[id] || '제작 재료입니다.')}</p><div>${side === 'inv' && (it.food || it.heal) ? `<button class="go" data-a="eat:${id}">${it.food ? '먹기' : '바르기'}</button>` : ''}${st ? `<button data-a="move:${side}:${id}">${side === 'inv' ? '창고에 넣기' : '가방에 넣기'}</button>` : side === 'inv' ? `<button data-a="drop:${id}">10개 버리기</button>` : ''}</div>` : '<p>물건을 누르면 쓰임새가 나옵니다.</p>'}</div>
    <h3>가방 <small>${Math.round(weight())} / ${cap()}</small></h3><div class="slots">${slots(S.inv, 'inv') || '<p>비어 있습니다.</p>'}</div>
    ${st ? `<h3>창고 <button data-a="allin">재료 모두 넣기</button></h3><div class="slots">${slots(S.stock, 'stock') || '<p>비어 있습니다.</p>'}</div>` : S.blds.some(b => b.k === 'store') ? '<p class="mute">창고 가까이 가면 물건을 옮길 수 있습니다.</p>' : ''}
    <h3>장비</h3><div class="tools">${[...tools.map(k => `<div${ITEMS[k].dmg ? ' class="arm"' : ''}>${img(k)}<span>${armName(k)}<em><u style="width:${Math.min(100, S.dur[k] / (ITEMS[k].dmg ? maxDur(k) : ITEMS[k].dur) * 100)}%"></u></em></span>${ITEMS[k].dmg ? `<button class="wield" data-a="wield:${k}" aria-pressed="${S.weapon === k}">${S.weapon === k ? '들고 있음' : '들기'}</button><button class="wield" data-a="forge:${k}" aria-label="${ITEMS[k].n} 벼리기">벼리기</button>` : ''}</div>`), ...gear.map(k => `<div>${img(k)}<span>${ITEMS[k].n} (착용 중)</span></div>`)].join('') || '<p>아직 장비가 없습니다.</p>'}</div>
    <h3>숙련 (skill)</h3><div class="tools">${Object.keys(SKILLS).map(k => `<div><span>${SKILLS[k]} ${S.sk[k].l}레벨<em><u style="width:${S.sk[k].l >= 10 ? 100 : Math.min(100, S.sk[k].x / (20 + S.sk[k].l * 22) * 100)}%"></u></em></span></div>`).join('')}</div>`;
  },
  craft(st) { const list = RECIPES.map((r, i) => ({ r, i, w: craftBlock(r) })).filter(o => !st || o.r.st === st).sort((a, b) => !!a.w - !!b.w); return `${forgeLink(st)}<div class="cards">${list.map(({ r, i, w }) => card(r.id, ITEMS[r.id].n + (r.n ? ` ×${r.n}` : ''), r.d, r.need, `craft:${i}`, w, '만들기')).join('')}</div>${st ? `<button data-a="fix">이 시설 살펴보기</button>` : ''}`; },
  forge(id) { return forgeView(id); },
  build() { return `<div class="cards">${Object.keys(BUILDS).map(k => card('b_' + k, BUILDS[k].n, BUILDS[k].d, BUILDS[k].need, `place:${k}`, buildBlock(k), '자리 잡기')).join('')}</div>`; },
  town() {
    const t = Object.keys(ROLES); return `<div class="town"><p><b>${villageName()}</b><span>건물 ${S.blds.length}채, 주민 ${S.folk.length}명, 살 곳 ${homes()}명분</span></p></div>
    ${S.folk.length ? S.folk.map((f, i) => `<div class="folk"><b>${esc(f.n)}${f.sad ? ' (배고픔)' : ''}</b><div role="group" aria-label="${esc(f.n)} 역할">${t.map(r => `<button data-a="role:${i}:${r}" aria-pressed="${f.role === r}">${ROLES[r][0]}</button>`).join('')}</div></div>`).join('') : '<p>아직 주민이 없습니다. 이엉움막이나 널집을 지으면 표류민이 찾아옵니다.</p>'}
    ${petPanel()}
    <p class="mute">주민은 약 50초마다 모은 것을 창고에 넣고, 창고의 음식을 먹습니다. 파수꾼이 있으면 칼깃이가 마을에 다가오지 못합니다.${S.folk.length && !S.blds.some(b => b.k === 'store') ? ' 지금은 창고가 없어 일하지 못합니다.' : ''}</p>`;
  },
  bld(b) { const d = BUILDS[b.k], g = b.k === 'farm' ? `자란 정도 ${Math.min(100, Math.floor(b.grow / 2.4))}%` : b.k === 'trap' ? `잡힌 물고기 ${Math.min(4, Math.floor(b.grow / 100))}마리` : ''; return `<div class="detail">${img('b_' + b.k)}<p>${d.d}${g ? `<br><b>${g}</b>` : ''}${d.sleep ? '<br>저녁 6시부터 잘 수 있습니다.' : ''}</p></div><button data-a="demo">허물고 재료 절반 돌려받기</button>`; },
  set() { return `<div class="keys">${(touch ? [['화면 끌기', '걷기'], ['땅이나 물건 누르기', '이동, 줍기, 공격'], ['두 손가락', '확대와 축소'], ['둥근 지도 누르기', '큰 지도 보기'], ['구르기', '붉은 원이 차기 전에 피하기']] : [['WASD', '걷기'], ['왼쪽 클릭', '이동, 줍기, 공격'], ['E', '행동'], ['F', '공격'], ['스페이스', '구르기'], ['Q', '먹기'], ['G', '낚시'], ['R', '지을 건물 돌리기'], ['H', '먹이 던지기'], ['X', '동료 타기와 내리기'], [`T, 1~${ARMS.length}`, '무기 바꾸기'], ['I C B V', '가방, 제작, 건축, 마을'], ['M', '큰 지도'], ['휠', '확대와 축소']]).map(([a, b]) => `<p><b>${a}</b><span>${b}</span></p>`).join('')}</div>
    <div class="row"><button data-a="mute">${mute ? '소리 켜기' : '소리 끄기'}</button><button data-a="gfx">그래픽: ${lite ? '가볍게' : '선명하게'}</button><button data-a="save">지금 저장</button><button data-a="home">처음 화면</button></div>
    <h3>저장 코드 (save code)</h3><p class="mute">15초마다 자동으로 저장됩니다. 다른 기기로 옮기거나 백업하려면 코드를 복사해 두세요.</p><textarea id="code" aria-label="저장 코드" placeholder="가져올 저장 코드를 붙여 넣으세요"></textarea><div class="row"><button data-a="copy">내 코드 복사</button><button data-a="paste">코드 불러오기</button></div><p id="codemsg" role="status"></p>`; },
};
const USES = { branch: '도구, 모닥불, 울타리에 쓰입니다.', wood: '작업대에서 널빤지로 켭니다.', stone: '도구와 가마의 재료입니다.', flint: '화살과 흑요석창에 쓰이고 무기를 벼릴 때도 듭니다.', bone: '뼈망치를 만들고 무기를 벼릴 때 씁니다.', feather: '화살, 깃활, 칼깃쌍칼에 쓰입니다.', leather: '가죽옷과 무기, 등짐바구니에 쓰입니다.', fiber: '세 가닥을 꼬면 밧줄이 됩니다.', clay: '가마에서 벽돌로 굽습니다.', hide: '건조대에서 무두가죽이 됩니다.', tide: '물때등대의 불씨입니다. 너울창에도 쓰입니다.', bait: '낚시할 때 저절로 하나씩 쓰입니다.', arrow: '깃활에 쓰입니다.', herb: '연고와 해물탕에 들어갑니다.', shell: '미끼와 등불대에 쓰입니다.' };
function card(pic, n, d, need, a, why, go) { return `<article class="${why ? 'off' : ''}">${img(pic)}<div><b>${n}</b><p>${d}</p>${needs(need)}</div><button class="go" data-a="${a}" ${why ? 'disabled' : ''}>${why || go}</button></article>`; }
const enc = t => btoa(String.fromCharCode(...new TextEncoder().encode(t))), dec = t => new TextDecoder().decode(Uint8Array.from(atob(t.trim()), c => c.charCodeAt(0)));
$('sbody').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const [a, x, y] = b.dataset.a.split(':');
  if (a === 'inv' || a === 'stock') bagSel = `${a}:${x}`; else if (a === 'eat') eat(x); else if (a === 'wield') equip(x); else if (a === 'up') upgrade(x); else if (a === 'forge') return x === 'back' ? sheet('craft', stationNear('bench') ? 'bench' : null) : sheet('forge', x); else if (a === 'drop') { S.inv[x] -= Math.min(10, S.inv[x]); if (!S.inv[x]) delete S.inv[x]; }
  else if (a === 'move') { const f = x === 'inv' ? S.inv : S.stock, t = x === 'inv' ? S.stock : S.inv; let n = f[y] || 0; if (x === 'stock') n = Math.min(n, Math.floor((cap() - weight()) / ITEMS[y].w)); if (n > 0) { t[y] = (t[y] || 0) + n; f[y] -= n; if (!f[y]) delete f[y]; } else toast('가방이 가득 찼습니다'); bagSel = null; }
  else if (a === 'allin') { for (const k in S.inv) if (!['grilled', 'grillfish', 'stew', 'salve', 'arrow', 'bait'].includes(k)) { S.stock[k] = (S.stock[k] || 0) + S.inv[k]; delete S.inv[k]; } bagSel = null; }
  else if (a === 'craft') craft(RECIPES[x]); else if (a === 'place') return startBuild(x); else if (a === 'role') S.folk[x].role = y; else if (a === 'fix') { const o = S.blds.filter(o => o.k === openArg).sort((p, q) => dist(p, pl) - dist(q, pl))[0]; if (o) return sheet('bld', o); } else if (a === 'demo') { if (b.dataset.sure) return demolish(openArg); b.dataset.sure = 1; b.textContent = '한 번 더 누르면 허뭅니다'; return; }
  else if (a === 'pet') { if (petClick(b, x, +y)) return; }
  else if (a === 'mute') { mute = !mute; try { localStorage.setItem('gwangyaro.mute', mute ? '1' : '0'); } catch { } if (master) master.gain.value = mute ? 0 : .5; } else if (a === 'gfx') { setLite(!lite, 1); gfxSet = lite ? 'lite' : 'full'; } else if (a === 'save') { cloudT = 0; save(); if (!saveBad) toast('저장했습니다', 1); }
  else if (a === 'home') { save(); sheet(null); playing = false; $('hud').hidden = true; $('title').hidden = false; offer(S); return; }
  else if (a === 'copy') { const t = enc(dump()); $('code').value = t; $('code').select(); (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => $('codemsg').textContent = '복사했습니다.', () => $('codemsg').textContent = '위 칸의 코드를 직접 복사해 주세요.'); return; }
  else if (a === 'paste') { let d = null; try { d = parseSave(dec($('code').value)); } catch { } if (!d) { $('codemsg').textContent = '코드를 읽지 못했습니다. 빠진 글자가 없는지 확인해 주세요.'; return; } sheet(null); begin(d); toast('저장 코드를 불러왔습니다', 1); return; }
  sheet(open_, openArg, 1); dirty = true;
});
document.querySelectorAll('#menu button').forEach(b => b.onclick = () => { audio(); toggle(b.dataset.m); });
$('sx').onclick = () => sheet(null); $('ok').onclick = confirmBuild; $('no').onclick = cancelBuild; $('turn').onclick = () => turnGhost(1); $('turnl').onclick = () => turnGhost(-1);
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
