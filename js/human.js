// 사람 모델(주인공, 주민). 겉면은 models.js에 빚어 두었고(만드는 법: tests/sculpt/people.js), 여기서는 색을 입히고 뼈대로 움직인다.
// 온몸이 이어진 그물이라 어깨나 무릎을 굽혀도 틈이 생기지 않는다. 앞은 +z, 발바닥은 y=0
const HB = { hip: [.1, .82], arm: [.2, 1.365], up: .28, knee: .44, tilt: .62 }; // 관절 자리, 위팔 길이, 무릎까지 길이, 본뜰 때 팔을 벌린 각도
const BONE_AT = Object.fromEntries(['body', 'chest', 'head', 'eyes', 'tail', 'armL', 'armR', 'armHL', 'armHR', 'foreL', 'foreR', 'foreHL', 'foreHR', 'legL', 'legR', 'legHL', 'legHR', 'shinL', 'shinR', 'shinHL', 'shinHR', 'footL', 'footR'].map((k, i) => [k, i])); // H가 붙은 것은 관절 각도의 절반만 도는 도우미 뼈: 크게 굽혀도 살이 꺼지지 않는다

// 점마다 적어 둔 부위 번호의 이름(people.js의 REG와 같은 차례)
const HUMAN_R = ['skin', 'blush', 'shirt', 'shirt2', 'trim', 'pants', 'dk', 'boot', 'bag', 'sole', 'band', 'brass', 'hair', 'hair2', 'brow', 'lash', 'white', 'iris', 'pupil', 'glint', 'mouth', 'scarf', 'scarf2', 'vest', 'vest2', 'fur', 'under'];
const HUMAN_C = { skin: 0xf6c49c, dk: 0x5a3a28, sole: 0x3a2a24, brass: 0xffd057, band: 0xf0d8a0, scarf: 0xff6a3d, scarf2: 0xd8432c, boot: 0x8a5238, bag: 0xa0683c, fur: 0xfbe6bd, under: 0xfff2d6, iris: 0xb87434, white: 0xfdf8f0, mouth: 0x8a3d30 };
const HUMAN_M = patch(phong({ skinning: true, side: THREE.DoubleSide }), { bend: 1 });
// 두 팔: 어깨 각도와 팔꿈치 각도
const bendArm = (g, i, a, e) => { g.arms[i].rotation.x = a; g.fore[i].rotation.x = e; };
const dimHex = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
function makeHuman(shirt, hair, pants = 0x3d4f5c, trim = 0xf0e2c4, { hero = 0, style = 0, skin = HUMAN_C.skin } = {}) {
  const s = unpack(hero ? 'hero' : 'folk' + style), geo = new THREE.BufferGeometry(), pal = { ...HUMAN_C, skin, blush: new THREE.Color(skin).lerp(new THREE.Color(0xf0644e), .2).getHex(), shirt, vest: shirt, trim, pants, hair, brow: dimHex(hair, .75), lash: 0x2a1512, pupil: 0x140a08, glint: 0xffffff };
  const tone = HUMAN_R.map(k => pal[k] === undefined ? [1, 1, 1] : k === 'glint' ? [1, 1, 1] : lin(pal[k])), raw = s.attributes.color.array, col = new Float32Array(raw.length); for (let i = 0; i < raw.length; i += 3) { const c = tone[raw[i]], v = raw[i + 1] / 255; for (let k = 0; k < 3; k++) col[i + k] = c[k] * v; }
  for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) geo.setAttribute(k, s.attributes[k]); geo.setIndex(s.index); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const g = new THREE.Group(), B = [], bone = (k, up, x, y, z = 0) => { const o = B[BONE_AT[k]] = new THREE.Bone(); o.position.set(x, y, z); up.add(o); return o; };
  g.body = bone('body', g, 0, .8); g.chest = bone('chest', g.body, 0, .2); g.head = bone('head', g.chest, 0, .5); g.eyes = bone('eyes', g.head, 0, .223, .15); g.tail = undefined; g.scarf = bone('tail', g.chest, .08, .42, -.14);
  g.arms = []; g.fore = []; g.legs = []; g.shin = []; g.foot = []; const half = [];
  ['L', 'R'].forEach((n, i) => {
    const q = i ? 1 : -1, pair = (k, up, x, y) => { const a = bone(k + n, up, x, y); half.push([a, bone(k + 'H' + n, up, x, y)]); return a; };
    g.arms[i] = pair('arm', g.chest, q * HB.arm[0], HB.arm[1] - 1); g.fore[i] = pair('fore', g.arms[i], 0, -HB.up);
    g.legs[i] = pair('leg', g, q * HB.hip[0], HB.hip[1]); g.shin[i] = pair('shin', g.legs[i], 0, -HB.knee); g.foot[i] = bone('foot' + n, g.shin[i], 0, -.29);
  });
  // 팔을 벌린 자세로 본떴으므로 그 자세에서 뼈와 살을 묶는다
  g.sync = () => { for (const [a, h] of half) { h.position.copy(a.position); h.quaternion.set(0, 0, 0, 1).slerp(a.quaternion, .5); } };
  g.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * HB.tilt; }); g.updateMatrixWorld(true); for (const [a, h] of half) { h.position.copy(a.position); h.quaternion.copy(a.quaternion); } g.updateMatrixWorld(true);
  const m = g.skin = new THREE.SkinnedMesh(geo, HUMAN_M); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); const sk = new THREE.Skeleton(B); m.bind(sk, new THREE.Matrix4()); const ink = m.ink = new THREE.SkinnedMesh(geo, INK_SKIN); ink.isInk = true; ink.frustumCulled = false; g.add(ink); ink.bind(sk, new THREE.Matrix4());
  g.hand = new THREE.Group(); g.hand.position.set(0, -.3, .0); g.hand.rotation.x = 1.35; g.fore[1].add(g.hand); // 오른손에 쥔 것
  g.updateMatrixWorld = function (f) { this.sync(); THREE.Group.prototype.updateMatrixWorld.call(this, f); }; poseHuman(g, 0, 0); return g;
}
// 웅크려 앉아 손질하는 자세
function kneel(g) { g.body.position.y -= .27; g.body.rotation.x = .38; [0, 1].forEach(i => { g.legs[i].position.y -= .27; g.legs[i].rotation.x = i ? -.5 : -1.3; g.shin[i].rotation.x = i ? 1.95 : 1.4; g.foot[i].rotation.x = i ? .1 : -.1; bendArm(g, i, -.75 + Math.sin(clock * 9 + i * 2) * .1, -.45); }); }
// 걷기·달리기·숨쉬기. 뒤에 오는 코드가 필요한 관절만 덮어쓴다
function poseHuman(g, t, move) {
  const p = t * 9, s = Math.sin(p), up = Math.abs(Math.cos(p)) * .05 * move - .02 * move, br = Math.sin(t * 2);
  g.body.position.y = .8 + up; g.body.rotation.y = s * .13 * move; g.body.rotation.z = 0; g.chest.rotation.set(.1 * move + br * .008, -s * .26 * move, 0); g.head.rotation.y = s * .13 * move + Math.sin(t * .43) * .12 * (1 - move); g.head.rotation.z = Math.sin(t * .31) * .03;
  [0, 1].forEach(i => {
    const a = p + i * Math.PI, c = Math.cos(a), sn = Math.sin(a), q = i ? 1 : -1, sw = Math.max(0, -c); // sw: 발이 떠서 앞으로 나가는 동안
    g.legs[i].position.y = HB.hip[1] + up; g.legs[i].rotation.set((sn * .68 - .16 - sw * .22) * move, 0, 0); g.shin[i].rotation.x = (.2 + sw * 1.15) * move; g.foot[i].rotation.x = (sw * .35 - .06) * move;
    g.arms[i].rotation.set(-sn * .62 * move + br * .012, 0, q * (.14 - .02 * br)); g.fore[i].rotation.set(-.16 - .85 * move, 0, -q * .1 * (1 - move));
  });
  g.scarf.rotation.x = .06 + move * (.62 + Math.sin(t * 13) * .12) + br * .02; g.scarf.rotation.z = Math.sin(t * 7) * .08 * move;
  const b = (t + (g.id % 7) * .6) % 3.9; g.eyes.scale.y = b < .13 ? .12 : 1;
}
