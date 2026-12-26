// 배경음: 지금 상황(섬, 밤낮, 비, 굴, 싸움, 재해)에 맞는 곡을 그 자리에서 연주한다. 소리 파일은 쓰지 않는다. tasks.js 다음, map.js 앞에 읽는다
// 곡 하나 = 빠르기, 으뜸음, 음계, 화음 차례, 가락(씨앗으로 정해져 늘 같은 가락), 북. 여덟 마디를 A A' B A로 되풀이한다
const MODES = { major: [0, 2, 4, 7, 9], minor: [0, 3, 5, 7, 10], hira: [0, 2, 3, 7, 8], sus: [0, 2, 5, 7, 10], lydian: [0, 2, 4, 6, 7, 9, 11], dark: [0, 1, 3, 6, 7, 10], aeol: [0, 2, 3, 5, 7, 8, 10] };
const TRI = { M: [0, 4, 7], m: [0, 3, 7], s: [0, 5, 7], n: [0, 3, 6], o: [0, 7, 12] };
// n 이름, bpm 빠르기, key 으뜸음(MIDI), ch 화음 [으뜸에서 반음, 종류], dens 가락의 빽빽함, lead·pad·bass 음색, drum 북, air 바람·물결
const TUNES = {
  title: { n: '광야로', bpm: 66, key: 57, mode: 'minor', ch: [[0, 'm'], [-4, 'M'], [3, 'M'], [-2, 'M']], dens: .45, lead: 'flute', pad: 'warm', bass: 1, seed: 3, air: 'wave' },
  isle: { n: '첫 섬', bpm: 84, key: 60, mode: 'major', ch: [[0, 'M'], [-3, 'm'], [5, 'M'], [7, 'M']], dens: .55, lead: 'pluck', pad: 'warm', bass: 2, seed: 11, drum: 'soft' },
  east: { n: '해돋이땅', bpm: 88, key: 62, mode: 'sus', ch: [[0, 's'], [5, 'M'], [-2, 'M'], [0, 'M']], dens: .55, lead: 'bell', pad: 'warm', bass: 2, seed: 29, drum: 'soft' },
  flat: { n: '썰물벌', bpm: 72, key: 58, mode: 'major', ch: [[0, 'M'], [2, 'm'], [-3, 'm'], [5, 'M']], dens: .4, lead: 'flute', pad: 'glass', bass: 1, seed: 41, air: 'wave' },
  rift: { n: '금간뫼', bpm: 78, key: 55, mode: 'aeol', ch: [[0, 'm'], [-2, 'M'], [-4, 'M'], [-2, 'M']], dens: .45, lead: 'pluck', pad: 'warm', bass: 2, seed: 57, drum: 'frame' },
  ember: { n: '불숨섬', bpm: 80, key: 52, mode: 'hira', ch: [[0, 'm'], [1, 'M'], [0, 'm'], [-4, 'M']], dens: .4, lead: 'reed', pad: 'low', bass: 2, seed: 71, drum: 'frame' },
  hub: { n: '한별섬', bpm: 76, key: 59, mode: 'lydian', ch: [[0, 'M'], [2, 'M'], [-3, 'm'], [7, 'M']], dens: .5, lead: 'bell', pad: 'glass', bass: 1, seed: 83 },
  bed: { n: '솟아오른 땅', bpm: 74, key: 57, mode: 'aeol', ch: [[0, 'm'], [3, 'M'], [-2, 'M'], [5, 'm']], dens: .42, lead: 'flute', pad: 'low', bass: 1, seed: 97, drum: 'frame', air: 'wind' },
  village: { n: '마을', bpm: 96, key: 65, mode: 'major', ch: [[0, 'M'], [5, 'M'], [-3, 'm'], [7, 'M']], dens: .7, lead: 'pluck', pad: 'warm', bass: 3, seed: 13, drum: 'soft' },
  night: { n: '밤', bpm: 58, key: 57, mode: 'minor', ch: [[0, 'm'], [-4, 'M'], [5, 'm'], [0, 'm']], dens: .26, lead: 'bell', pad: 'glass', bass: 0, seed: 19, vol: .8 },
  rain: { n: '비', bpm: 64, key: 60, mode: 'minor', ch: [[0, 'm'], [3, 'M'], [-4, 'M'], [-2, 'M']], dens: .34, lead: 'pluck', pad: 'glass', bass: 1, seed: 23, vol: .85 },
  sea: { n: '뱃길', bpm: 92, key: 62, mode: 'major', ch: [[0, 'M'], [7, 'M'], [-3, 'm'], [5, 'M']], dens: .6, lead: 'flute', pad: 'warm', bass: 3, seed: 31, drum: 'soft', air: 'wave' },
  cave: { n: '굴', bpm: 54, key: 50, mode: 'hira', ch: [[0, 'o'], [0, 'o'], [1, 'o'], [0, 'm']], dens: .2, lead: 'drip', pad: 'low', bass: 0, seed: 37, vol: .9 },
  fight: { n: '싸움', bpm: 124, key: 52, mode: 'minor', ch: [[0, 'm'], [0, 'm'], [-2, 'M'], [3, 'M']], dens: .45, lead: 'reed', pad: 0, bass: 4, seed: 43, drum: 'war' },
  boss: { n: '우두머리', bpm: 136, key: 50, mode: 'dark', ch: [[0, 'm'], [1, 'M'], [0, 'm'], [6, 'n']], dens: .5, lead: 'reed', pad: 'low', bass: 4, seed: 47, drum: 'war', vol: 1.1 },
  hunt: { n: '밤울음이', bpm: 100, key: 47, mode: 'dark', ch: [[0, 'n'], [0, 'n'], [1, 'n'], [0, 'n']], dens: .16, lead: 'bell', pad: 'low', bass: 4, seed: 53, drum: 'heart' },
  omen: { n: '재해의 예고', bpm: 76, key: 52, mode: 'dark', ch: [[0, 'm'], [1, 'M'], [0, 'm'], [1, 'M']], dens: .2, lead: 'reed', pad: 'low', bass: 1, seed: 59, drum: 'heart' },
  poison: { n: '독안개', bpm: 66, key: 53, mode: 'dark', ch: [[0, 'n'], [1, 'n'], [3, 'n'], [1, 'n']], dens: .28, lead: 'drip', pad: 'glass', bass: 1, seed: 61, air: 'wind' },
  flood: { n: '홍수', bpm: 104, key: 50, mode: 'aeol', ch: [[0, 'm'], [-4, 'M'], [-2, 'M'], [0, 'm']], dens: .4, lead: 'reed', pad: 'low', bass: 4, seed: 67, drum: 'frame', air: 'wave' },
  quake: { n: '지진', bpm: 112, key: 48, mode: 'dark', ch: [[0, 'm'], [0, 'm'], [1, 'M'], [-1, 'n']], dens: .22, lead: 'reed', pad: 'low', bass: 4, seed: 73, drum: 'war' },
  volcano: { n: '화산', bpm: 108, key: 49, mode: 'hira', ch: [[0, 'm'], [1, 'M'], [0, 'm'], [-4, 'M']], dens: .4, lead: 'reed', pad: 'low', bass: 4, seed: 79, drum: 'war', air: 'wind' },
  ice: { n: '빙하시대', bpm: 56, key: 62, mode: 'aeol', ch: [[0, 'm'], [-4, 'M'], [3, 'M'], [-5, 'm']], dens: .3, lead: 'bell', pad: 'glass', bass: 0, seed: 89, air: 'wind' },
  doom: { n: '별돌의 사흘', bpm: 120, key: 50, mode: 'aeol', ch: [[0, 'm'], [-4, 'M'], [3, 'M'], [-2, 'M']], dens: .5, lead: 'reed', pad: 'warm', bass: 4, seed: 101, drum: 'war', air: 'wind', vol: 1.05 },
  end: { n: '다시 밝은 아침', bpm: 78, key: 60, mode: 'major', ch: [[0, 'M'], [7, 'M'], [-3, 'm'], [5, 'M']], dens: .6, lead: 'flute', pad: 'warm', bass: 2, seed: 107, drum: 'soft', vol: 1.1 },
};
const hz = m => 440 * 2 ** ((m - 69) / 12);

// ---- 지금 상황에 맞는 곡 고르기
const LANDT = ['isle', 'east', 'flat', 'rift', 'ember', 'hub'], CALM_T = new Set([...LANDT, 'bed', 'village', 'night', 'rain', 'sea', 'cave', 'ice', 'title']);
function tuneFor() {
  if (!playing) return S && !$('dead').hidden ? 'night' : 'title'; if (S.held && !doomOn && S.t - S.over < 150 && S.t >= S.over) return 'end';
  let boss = 0, foe = 0; for (const e of beasts) { if (e.gone || e.dead || !(e.giant ? e.mad > 0 && e.far < 30 : e.on && dist(e, pl) < 24)) continue; if (BEASTS[e.k].boss) boss = 1; else foe = 1; }
  if (!pl.under) { if (boss) return 'boss'; if (hunterNear()) return 'hunt'; } if (doomOn) return 'doom'; const L = landAt(pl.x);
  const on = [['poison', fogNow(), 1], ['flood', floodNow(), 2], ['quake', quakeNow(), 3], ['volcano', blowNow(), 4]].filter(([, , l]) => l === L); for (const [k, q] of on) if (q.ph === 'on') return k; if (pl.under) return 'cave';
  if (foe) return 'fight'; for (const [, q] of on) if (q.ph === 'warn') return 'omen'; if (iced()) return 'ice'; if (sail) return 'sea'; if (isNight()) return 'night'; if (weather(S.t).r > .25) return 'rain';
  if (S.folk.length && S.blds.some(b => b.k !== 'cave' && BUILDS[b.k].r && dist(b, pl) < 16) && S.blds.filter(b => dist(b, pl) < 24).length >= 5) return 'village'; return riseK === 1 && onBed(pl.x, pl.z) ? 'bed' : LANDT[L] || 'isle';
}

// ---- 가락: 씨앗 하나로 네 마디짜리 두 토막(A, B)을 짓는다. 16분음표 단위
function compose(d) {
  const r = rng(d.seed * 7919), sc = MODES[d.mode], deg = i => sc[((i % sc.length) + sc.length) % sc.length] + 12 * Math.floor(i / sc.length);
  const part = up => { const out = []; let at = up + Math.floor(r() * 3); const motif = []; for (let s = 0; s < 16; s += 2) if (r() < d.dens * (s % 8 === 0 ? 1.5 : s % 4 === 0 ? 1.1 : .7)) motif.push([s, Math.floor(r() * 5) - 2]); if (!motif.length) motif.push([0, 0]);
    for (let bar = 0; bar < 4; bar++) { const cut = bar === 3 ? 10 : 16; for (const [s, mv] of motif) if (s < cut && r() > .12) { at = clamp(at + (bar === 2 ? -mv : mv), up - 3, up + 6); out.push({ s: bar * 16 + s, m: deg(at), v: s % 8 === 0 ? 1 : .75 }); } if (bar === 3) out.push({ s: bar * 16 + 10, m: deg(up), v: .8, long: 1 }); } return out; };
  const A = part(2), B = part(5); return [A, A, B, A];
}
for (const k in TUNES) TUNES[k].part = compose(TUNES[k]);

// ---- 악기. 울림(메아리) 하나를 모든 곡이 함께 쓴다
const MU = { k: null, want: null, wantT: 0, step: 0, next: 0, g: null, bus: null, vol: 1, on: true, n: 0 };
try { const v = localStorage.getItem('gwangyaro.music'); if (v !== null && isFinite(+v)) MU.vol = clamp(+v, 0, 1); } catch { }
function musicBus() {
  if (MU.bus) return; MU.bus = ac.createGain(); MU.bus.gain.value = MU.vol; MU.bus.connect(master); const d = ac.createDelay(1), f = ac.createGain(), l = ac.createBiquadFilter(), w = ac.createGain(); d.delayTime.value = .31; f.gain.value = .36; l.type = 'lowpass'; l.frequency.value = 1800; w.gain.value = .4; MU.echo = ac.createGain(); MU.echo.connect(d); d.connect(l); l.connect(f).connect(d); l.connect(w).connect(MU.bus);
}
function setMusic(v) { MU.vol = clamp(v, 0, 1); try { localStorage.setItem('gwangyaro.music', MU.vol); } catch { } if (MU.bus) MU.bus.gain.setTargetAtTime(MU.vol, ac.currentTime, .08); }
// 소리 하나: 음높이, 시각, 길이, 크기, 파형, [들머리, 꼬리], 저역 통과, 메아리 양
function tone(f, at, len, v, type, a, rel, cut, echo, bend) {
  const o = ac.createOscillator(), g = ac.createGain(); let out = g; o.type = type; o.frequency.setValueAtTime(f, at); if (bend) o.frequency.exponentialRampToValueAtTime(f * bend, at + len); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + a); g.gain.setValueAtTime(v, at + Math.max(a, len - rel)); g.gain.exponentialRampToValueAtTime(.0001, at + Math.max(a, len - rel) + rel); o.connect(g);
  if (cut) { out = ac.createBiquadFilter(); out.type = 'lowpass'; out.frequency.value = cut; g.connect(out); } out.connect(MU.g); if (echo) { const e = ac.createGain(); e.gain.value = echo; out.connect(e); e.connect(MU.tail); } o.start(at); o.stop(at + Math.max(a, len - rel) + rel + .05); MU.n++;
}
const LEADS = {
  pluck: (f, t, l, v) => { tone(f, t, .02, v * .9, 'triangle', .004, l * .9, 2600, .5); tone(f * 2, t, .02, v * .22, 'sine', .003, l * .4); },
  bell: (f, t, l, v) => { tone(f * 2, t, .02, v * .5, 'sine', .004, l * 1.8, 0, .9); tone(f * 5.4, t, .02, v * .08, 'sine', .002, .35); },
  flute: (f, t, l, v) => { tone(f, t, l, v * .7, 'sine', .07, l * .5, 0, .6); tone(f * 2, t, l, v * .1, 'triangle', .09, l * .4); },
  reed: (f, t, l, v) => tone(f, t, l * .9, v * .42, 'sawtooth', .03, l * .4, 1150, .4),
  drip: (f, t, l, v) => tone(f * 4, t, .02, v * .45, 'sine', .003, .32, 0, 1, .82),
};
const PADS = { warm: ['triangle', 900, .05], glass: ['sine', 0, .06], low: ['sawtooth', 330, .055] };
function hit4(kind, t, v) { // 북과 쇳소리
  if (kind === 'kick') return tone(105, t, .02, v, 'sine', .003, .24, 0, 0, .42); if (kind === 'tom') return tone(165, t, .02, v * .8, 'sine', .003, .2, 0, .2, .55);
  const s = hissBuf(), f = ac.createBiquadFilter(), g = ac.createGain(), l = kind === 'snap' ? .13 : .045; f.type = kind === 'snap' ? 'bandpass' : 'highpass'; f.frequency.value = kind === 'snap' ? 1700 : 5200; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + l); s.connect(f).connect(g).connect(MU.g); s.start(t, Math.random()); s.stop(t + l + .02); MU.n++;
}
const DRUMS = { soft: s => s % 16 === 0 ? [['kick', .16]] : s % 16 === 8 ? [['tom', .08]] : s % 4 === 2 ? [['tick', .025]] : 0, frame: s => s % 16 === 0 ? [['kick', .24]] : [6, 10].includes(s % 16) ? [['tom', .13]] : s % 16 === 12 ? [['snap', .05]] : 0, heart: s => s % 16 === 0 ? [['kick', .3]] : s % 16 === 3 ? [['kick', .2]] : 0, war: s => [...([0, 6, 10].includes(s % 16) ? [['kick', .3]] : []), ...(s % 8 === 4 ? [['snap', .13]] : []), ...(s % 32 >= 28 ? [['tom', .2]] : []), ...(s % 2 ? [] : [['tick', .035]])] };
function air4(kind, t, len) { const s = hissBuf(), f = ac.createBiquadFilter(), g = ac.createGain(), wave = kind === 'wave'; s.loop = true; f.type = wave ? 'lowpass' : 'bandpass'; f.Q.value = wave ? .4 : 2.5; f.frequency.setValueAtTime(wave ? 420 : 340, t); f.frequency.linearRampToValueAtTime(wave ? 1300 : 620, t + len * .45); f.frequency.linearRampToValueAtTime(wave ? 320 : 300, t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(wave ? .06 : .075, t + len * .45); g.gain.linearRampToValueAtTime(.0001, t + len); s.connect(f).connect(g).connect(MU.g); s.start(t); s.stop(t + len + .05); MU.n++; }

// ---- 연주: 조금 앞을 미리 짜 둔다. 화면이 느려도 박자가 흔들리지 않는다
function swap4(k) {
  const now = ac.currentTime, old = MU.g, slow = CALM_T.has(k) && CALM_T.has(MU.k) ? 2.4 : .7; if (old) { old.gain.cancelScheduledValues(now); old.gain.setTargetAtTime(0, now, slow / 3); MU.tail.gain.setTargetAtTime(0, now, slow / 3); const t = MU.tail; setTimeout(() => { old.disconnect(); t.disconnect(); }, slow * 2200 + 1500); }
  MU.g = ac.createGain(); MU.g.gain.setValueAtTime(.0001, now); MU.g.gain.setTargetAtTime(TUNES[k].vol || 1, now + (old ? slow * .35 : 0), slow / 3); MU.g.connect(MU.bus); MU.tail = ac.createGain(); MU.tail.connect(MU.echo); MU.k = k; MU.step = 0; MU.next = now + (old ? slow * .35 : .08);
}
function play4(d, step, t, sp) {
  const s = step % 256, bar = s >> 4, q = s % 16, [root, kind] = d.ch[bar % 4], full = step >= 32; if (q === 0) { if (d.pad) { const [ty, cut, v] = PADS[d.pad]; for (const n of TRI[kind]) tone(hz(d.key - 12 + root + n), t, sp * 16.5, v, ty, sp * 5, sp * 6, cut, .25); } if (d.air && bar % 2 === 0) air4(d.air, t, sp * 32); }
  if (d.bass) { const hits = [0, [0], [0, 8], [0, 6, 8, 14], [0, 2, 4, 6, 8, 10, 12, 14]][d.bass]; if (hits.includes(q)) tone(hz(d.key - 24 + root + (d.bass === 3 && q === 8 ? 7 : 0)), t, sp * (d.bass < 3 ? 6 : 1.6), .12 * (q ? .8 : 1), 'triangle', .012, sp * (d.bass < 3 ? 3 : 1), 520); }
  if (d.drum && (full || d.bass === 4)) for (const [k, v] of DRUMS[d.drum](s) || []) hit4(k, t, v); if (d.dens && (step >= 16 || d.bass === 4)) for (const n of d.part[(s >> 6) % 4]) if (n.s === s % 64) LEADS[d.lead](hz(d.key + n.m), t, sp * (n.long ? 9 : 3.4), .15 * n.v);
}
function musicTick() {
  if (!ac || ac.state !== 'running' || document.hidden) return; if (mute || MU.vol <= 0) { MU.next = 0; if (MU.g) { MU.g.gain.setTargetAtTime(0, ac.currentTime, .1); MU.g = null; MU.k = null; } return; } musicBus(); const now = ac.currentTime;
  // 싸움이 끝나도 잠깐은 이어 간다. 곡이 자꾸 바뀌지 않게 한다
  const w = tuneFor(); if (w !== MU.want) { MU.want = w; MU.wantT = now; } if (MU.want !== MU.k) { const wait = !MU.k ? 0 : !CALM_T.has(MU.want) ? .3 : CALM_T.has(MU.k) ? 2.5 : 5; if (now - MU.wantT >= wait) swap4(MU.want); } if (!MU.k) return;
  const d = TUNES[MU.k], sp = 15 / d.bpm; if (MU.next < now - .3) MU.next = now + .05; while (MU.next < now + .45) { play4(d, MU.step++, MU.next, sp); MU.next += sp; }
}
setInterval(() => { try { musicTick(); } catch (e) { if (!MU.err) { MU.err = String(e); console.warn('music', e); } } }, 120);
