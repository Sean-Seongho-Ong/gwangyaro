// 큰 지도: 작은 지도를 누르거나 M 키로 연다. 끌어서 옮기고, 휠·두 손가락·단추로 확대한다
const big = { on: false, x: 0, z: 0, k: 1, img: null, spots: null, ptr: new Map(), gap: 0, moved: 0 };
function bigTerrain() {
  const N = 640, W = GN + 1, H = new Float32Array(W * W), c = document.createElement('canvas'), g = c.getContext('2d'), d = g.createImageData(N, N), out = v => 255 * Math.pow(clamp(v, 0, 1), 1 / 2.2); c.width = c.height = N;
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) H[j * W + i] = height(i * GS - SIZE / 2, j * GS - SIZE / 2);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / N * GN, v = j / N * GN, a = Math.min(GN - 1, u | 0), b = Math.min(GN - 1, v | 0), s = u - a, t = v - b, o = b * W + a, at = (A, n, k) => lerp(lerp(A[o * n + k], A[(o + 1) * n + k], s), lerp(A[(o + W) * n + k], A[(o + W + 1) * n + k], s), t), h = at(H, 1, 0), q = (j * N + i) * 4;
    let r; if (h < 0) { const e = smooth(-.1, -4.5, h), foam = h > -.32 ? .55 : 0; r = [lerp(lerp(118, 24, e), 240, foam), lerp(lerp(190, 92, e), 246, foam), lerp(lerp(184, 112, e), 236, foam)]; }
    else { const sh = 1.12 + clamp((H[o] - H[o + W + 1]) * -.32, -.4, .32), line = h > 2 && Math.abs(h / 1.6 - Math.round(h / 1.6)) < .035 ? .86 : 1; r = [0, 1, 2].map(k => out(at(groundCol, 3, k)) * sh * line); }
    d.data[q] = r[0]; d.data[q + 1] = r[1]; d.data[q + 2] = r[2]; d.data[q + 3] = 255;
  }
  g.putImageData(d, 0, 0); return c;
}
function bigSpots() { // 지역 이름은 그 지역이 가장 넓게 모인 곳에 쓴다
  const best = (b, near) => { let r; for (let x = -76; x < 77; x += 4) for (let z = -76; z < 77; z += 4) { if (biome(x, z) !== b) continue; let n = 0; for (let a = 0; a < 8; a++) for (const q of [6, 12]) if (biome(x + Math.cos(a * .785) * q, z + Math.sin(a * .785) * q) === b) n++; if (near) n -= Math.hypot(x - near.x, z - near.z) * .15; if (!r || n > r.n) r = { x, z, n }; } return r || { x: 0, z: 0 }; };
  return [['거울호수', LAKE], ['흑요석 언덕', HILL], ['잿벌', best('ash')], ['바람풀밭', best('field')], ['갈퀴숲', best('wood')], ['조가비 해변', { x: spawn.x, z: spawn.z + 3 }]];
}
const bigUnit = () => Math.min(innerWidth, innerHeight) / 200 * big.k;
function bigDraw() {
  if (!big.on) return; const c = $('bigc'), pr = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight; if (c.width !== Math.round(w * pr) || c.height !== Math.round(h * pr)) { c.width = Math.round(w * pr); c.height = Math.round(h * pr); }
  const g = c.getContext('2d'), k = bigUnit(), at = (x, z) => [w / 2 + (x - big.x) * k, h / 2 + (z - big.z) * k]; g.setTransform(pr, 0, 0, pr, 0, 0); g.fillStyle = '#185c70'; g.fillRect(0, 0, w, h);
  const [ox, oz] = at(-SIZE / 2, -SIZE / 2); g.imageSmoothingQuality = 'high'; g.drawImage(big.img, ox, oz, SIZE * k, SIZE * k);
  const dot = (x, z, r, col, edge = '#fffaf0') => { const [a, b] = at(x, z); g.beginPath(); g.arc(a, b, r, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 2; g.strokeStyle = edge; g.stroke(); return [a, b]; };
  const word = (t, a, b, size, col = '#fffaf0', face = 'Hahmlet, serif') => { g.font = `700 ${size}px ${face}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#12302fcc'; g.strokeText(t, a, b); g.fillStyle = col; g.fillText(t, a, b); };
  for (const [n, p] of big.spots) word(n, ...at(p.x, p.z), clamp(14 + big.k * 3, 16, 26));
  const s = clamp(20 + big.k * 7, 26, 54); for (const b of S.blds) { if (b.k === 'fence') { dot(b.x, b.z, 1.6, '#8a5f3e', '#8a5f3e'); continue; } const im = big.pic[b.k]; if (big.k < 1.7 || !im?.complete) { dot(b.x, b.z, 4.5, '#f0663f'); continue; } const [a, q] = dot(b.x, b.z, s / 2, '#f6f8f1'); g.drawImage(im, a - s * .42, q - s * .42, s * .84, s * .84); }
  if (S.blds.length) { const n = S.blds.length, x = S.blds.reduce((a, b) => a + b.x, 0) / n, z = S.blds.reduce((a, b) => a + b.z, 0) / n; if (big.k < 1.7) { const [a, b] = at(x, z); word(villageName(), a, b - 16, 16, '#ffd9b8'); } }
  if (big.k >= 1.7) for (const f of folk) dot(f.x, f.z, 3.5, '#efc36a'); const boss = beasts.find(e => e.k === 'swell'); if (S.q >= 17 && !S.lit && !boss.gone) { const [a, b] = dot(boss.x, boss.z, 8, '#d5301c'); word('큰너울', a, b - 14, 15, '#ffc3b5'); }
  if (S.flag) { const [a, b] = at(S.flag.x, S.flag.z); g.strokeStyle = '#12302f'; g.lineWidth = 3; g.beginPath(); g.moveTo(a, b); g.lineTo(a, b - 26); g.stroke(); g.fillStyle = '#f0663f'; g.beginPath(); g.moveTo(a, b - 27); g.lineTo(a + 19, b - 20); g.lineTo(a, b - 12); g.fill(); word(`${Math.round(Math.hypot(S.flag.x - pl.x, S.flag.z - pl.z))}걸음`, a, b + 18, 14); }
  const [a, b] = at(pl.x, pl.z); g.save(); g.translate(a, b); g.rotate(Math.PI - pl.dir); g.fillStyle = '#f0663f'; g.strokeStyle = '#fffaf0'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -15); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.stroke(); g.fill(); g.restore();
}
function bigZoom(f, px = innerWidth / 2, py = innerHeight / 2) { const k0 = bigUnit(), dx = px - innerWidth / 2, dy = py - innerHeight / 2; big.k = clamp(big.k * f, .9, 7); const k1 = bigUnit(); big.x += dx / k0 - dx / k1; big.z += dy / k0 - dy / k1; bigClamp(); }
function bigClamp() { big.x = clamp(big.x, -100, 100); big.z = clamp(big.z, -100, 100); bigDraw(); }
function bigFlag() { $('bigflag').hidden = !S.flag; }
function openMap(on = !big.on) {
  if (on && (!playing || ghost || fish)) return; if (on === big.on) return; if (on) { sheet(null); armsTray(false); stick = null; pl.goal = null; }
  big.on = on; $('big').hidden = !on; paused = on; big.ptr.clear(); if (!on) return; sfx('pick');
  big.img = big.img || bigTerrain(); big.spots = big.spots || bigSpots(); if (!big.pic) { big.pic = {}; for (const k in BUILDS) { const i = new Image(); i.onload = bigDraw; i.src = THUMB['b_' + k]; big.pic[k] = i; } } big.k = 1; big.x = big.z = 0; bigFlag(); bigClamp(); $('bigx').focus({ preventScroll: true });
}
{ const c = $('bigc'), P = big.ptr;
  c.addEventListener('pointerdown', e => { c.setPointerCapture?.(e.pointerId); if (!P.size) big.moved = 0; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size === 2) { const [a, b] = [...P.values()]; big.gap = Math.hypot(a.x - b.x, a.y - b.y); big.moved = 99; } });
  c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y, k = bigUnit() * P.size; p.x = e.clientX; p.y = e.clientY; big.moved += Math.hypot(dx, dy); if (big.moved < 7) return; big.x -= dx / k; big.z -= dy / k; if (P.size === 2) { const [a, b] = [...P.values()], g = Math.hypot(a.x - b.x, a.y - b.y); bigZoom(g / (big.gap || g), (a.x + b.x) / 2, (a.y + b.y) / 2); big.gap = g; } else bigClamp(); });
  const end = e => { const had = P.delete(e.pointerId); if (!had || P.size || big.moved >= 7 || e.type !== 'pointerup') return; const k = bigUnit(), x = big.x + (e.clientX - innerWidth / 2) / k, z = big.z + (e.clientY - innerHeight / 2) / k; S.flag = { x: +clamp(x, -110, 110).toFixed(1), z: +clamp(z, -110, 110).toFixed(1) }; bigFlag(); bigDraw(); sfx('pick'); };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end); c.addEventListener('wheel', e => { e.preventDefault(); bigZoom(e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX, e.clientY); }, { passive: false }); addEventListener('resize', bigDraw);
  $('mini').onclick = () => { audio(); openMap(true); }; $('bigx').onclick = () => openMap(false); $('bigin').onclick = () => bigZoom(1.4); $('bigout').onclick = () => bigZoom(1 / 1.4); $('bigme').onclick = () => { big.k = Math.max(3, big.k); big.x = pl.x; big.z = pl.z; bigClamp(); }; $('bigflag').onclick = () => { delete S.flag; bigFlag(); bigDraw(); };
}
// 작은 지도 가장자리에 깃발 방향을 보여 준다. 가까이 가면 깃발을 거둔다
function miniFlag(g, W, at) { if (!S.flag) return; const d = Math.hypot(S.flag.x - pl.x, S.flag.z - pl.z); if (d < 3) { delete S.flag; toast('깃발을 꽂은 곳에 도착했습니다', 1); return; } let [a, b] = at(S.flag.x, S.flag.z); const l = Math.hypot(a - W / 2, b - W / 2), m = Math.min(1, W * .42 / l); a = W / 2 + (a - W / 2) * m; b = W / 2 + (b - W / 2) * m; g.fillStyle = '#f0663f'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(a, b + 9); g.lineTo(a - 7, b - 7); g.lineTo(a + 7, b - 7); g.closePath(); g.stroke(); g.fill(); }
