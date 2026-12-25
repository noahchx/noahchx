// 그림: 캐릭터, 동물, 땅, 나무, 바다 같은 3D 모양을 만드는 곳
const TAU = Math.PI * 2;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// 정해진 씨앗으로 뽑는 난수: 맵 장식이 매번 같은 모양이 되게 해요
let seedN = 1;
const seed = n => { seedN = n; };
const sr = (a = 1, b) => { seedN = (seedN * 16807) % 2147483647; const r = (seedN & 0xfffffff) / 0x10000000; return b === undefined ? r * a : a + r * (b - a); };

const G = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  rbox: (w, h, d, r = 0.12, s = 2) => new THREE.RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01)),
  sph: (r, s = 14) => new THREE.SphereGeometry(r, s, Math.ceil(s * 0.7)),
  cap: (r, l, s = 10) => new THREE.CapsuleGeometry(r, l, 4, s),
  cyl: (a, b, h, s = 12) => new THREE.CylinderGeometry(a, b, h, s),
  cone: (r, h, s = 10) => new THREE.ConeGeometry(r, h, s),
  ico: (r, d = 0) => new THREE.IcosahedronGeometry(r, d),
  tor: (r, t, a = TAU, s = 20) => new THREE.TorusGeometry(r, t, 8, s, a),
};

const _c = new THREE.Color(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
// 모양 하나에 색과 위치를 입혀요. color가 함수면 꼭짓점마다 색을 다르게 칠해요
function part(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  _m.compose(V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), V3(sx, sy, sz));
  const p0 = g.attributes.position, n = p0.count, col = new Float32Array(n * 3);
  if (typeof color === 'function') {
    for (let i = 0; i < n; i++) { _c.set(color(p0.getX(i), p0.getY(i), p0.getZ(i), i)); col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  } else { _c.set(color); for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; } }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.applyMatrix4(_m);
  return g;
}
const matVC = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
const matSteel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.72, envMapIntensity: 1.3 });
const matGlow = new THREE.MeshBasicMaterial({ vertexColors: true });
[matVC, matSteel, matGlow].forEach(m => { m.shared = true; });

function build(parts, material = matVC, shadow = true) {
  const m = new THREE.Mesh(THREE.mergeGeometries(parts), material);
  m.castShadow = m.receiveShadow = shadow;
  return m;
}
const pivot = (parent, x, y, z, ...kids) => { const g = new THREE.Group(); g.position.set(x, y, z); kids.forEach(k => g.add(k)); parent.add(g); return g; };
const mixCol = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

// ---------- 주인공 ----------
function makeHero() {
  const g = new THREE.Group(), body = pivot(g, 0, 0, 0);
  const SK = '#f3b98a', HR = '#4a2a1a', RED = '#e2432f', NAVY = '#22406b', CR = '#fff3dc', BR = '#6e4526', GD = '#f5b82e';
  const torso = pivot(body, 0, 0.62, 0, build([
    part(G.cap(0.23, 0.22, 14), CR, 0, 0.18, 0, 0, 0, 0, 1, 1, 0.82),
    part(G.cyl(0.25, 0.31, 0.42, 14), NAVY, 0, 0.16, 0.015, 0, 0, 0, 1, 1, 0.86),
    part(G.box(0.16, 0.44, 0.06), CR, 0, 0.18, -0.25),
    part(G.cyl(0.272, 0.285, 0.09, 14), BR, 0, 0.05, 0.01, 0, 0, 0, 1, 1, 0.9),
    part(G.box(0.11, 0.1, 0.04), GD, 0, 0.05, -0.26),
    part(G.tor(0.18, 0.075), RED, 0, 0.42, 0, Math.PI / 2, 0, 0, 1, 1, 1),
    part(G.box(0.12, 0.34, 0.05), RED, 0.06, 0.26, 0.25, 0.25, 0, 0.15),
    part(G.box(0.1, 0.26, 0.05), RED, -0.06, 0.3, 0.25, 0.35, 0, -0.2),
  ]));
  const head = pivot(torso, 0, 0.56, 0, build([
    part(G.sph(0.33, 20), SK, 0, 0.24, 0, 0, 0, 0, 1, 0.97, 0.95),
    part(G.sph(0.08, 8), SK, 0.33, 0.21, 0), part(G.sph(0.08, 8), SK, -0.33, 0.21, 0),
    part(G.sph(0.045, 8), '#e59a6c', 0, 0.19, -0.325),
    ...[-1, 1].flatMap(s => [
      part(G.sph(0.075, 12), '#ffffff', s * 0.125, 0.26, -0.275, 0, 0, 0, 1, 1.25, 0.5),
      part(G.sph(0.047, 10), '#1c2233', s * 0.12, 0.255, -0.312, 0, 0, 0, 1, 1.25, 0.5),
      part(G.sph(0.016, 6), '#ffffff', s * 0.12 + 0.016, 0.285, -0.335),
      part(G.box(0.12, 0.03, 0.03), HR, s * 0.125, 0.385, -0.29, 0, 0, s * -0.16),
      part(G.sph(0.05, 8), '#f49a7c', s * 0.215, 0.16, -0.235, 0, 0, 0, 1, 0.6, 0.4),
    ]),
    part(G.tor(0.07, 0.016, Math.PI, 10), '#8c3b2a', 0, 0.125, -0.3, 0.2, 0, Math.PI),
    // 머리카락과 빨간 두건
    part(G.sph(0.35, 16), HR, 0, 0.27, 0.05, 0, 0, 0, 1, 0.95, 0.95),
    part(G.cone(0.1, 0.24, 6), HR, 0.14, 0.4, -0.27, 2.6, 0, 0.3), part(G.cone(0.1, 0.22, 6), HR, 0, 0.42, -0.28, 2.6, 0, 0), part(G.cone(0.09, 0.2, 6), HR, -0.14, 0.4, -0.27, 2.6, 0, -0.3),
    part(new THREE.SphereGeometry(0.375, 18, 8, 0, TAU, 0, 1.25), RED, 0, 0.27, 0.02, 0.18, 0, 0),
    part(G.tor(0.352, 0.035), '#ffffff', 0, 0.395, 0.0, Math.PI / 2 + 0.18, 0, 0),
    part(G.sph(0.075, 8), RED, 0.1, 0.3, 0.37), part(G.cone(0.07, 0.3, 6), RED, 0.2, 0.18, 0.44, 0.7, 0, 0.6), part(G.cone(0.06, 0.26, 6), RED, 0.06, 0.13, 0.46, 0.7, 0, 0.05),
  ]));
  const arm = s => pivot(torso, s * 0.3, 0.33, 0, build([
    part(G.cap(0.085, 0.16), CR, s * 0.02, -0.1, 0), part(G.cap(0.07, 0.12), SK, s * 0.03, -0.27, 0), part(G.sph(0.09, 8), SK, s * 0.03, -0.38, 0),
  ]));
  const armL = arm(-1), armR = arm(1);
  const sword = pivot(armR, 0.03, -0.38, 0, build([
    part(G.cyl(0.035, 0.035, 0.22, 8), BR, 0, 0, 0), part(G.rbox(0.26, 0.06, 0.09, 0.03), GD, 0, 0.12, 0),
    part(G.box(0.1, 0.72, 0.028), '#dfe9f2', 0, 0.5, 0), part(G.cone(0.07, 0.16, 4), '#dfe9f2', 0, 0.94, 0, 0, Math.PI / 4, 0, 1, 1, 0.3),
    part(G.box(0.025, 0.66, 0.034), '#9fb4c6', 0, 0.48, 0), part(G.sph(0.05, 8), RED, 0, -0.13, 0),
  ], matVC));
  sword.rotation.x = -1.35;
  const leg = s => pivot(body, s * 0.125, 0.6, 0, build([
    part(G.cap(0.1, 0.14), '#d8b98a', 0, -0.12, 0), part(G.cyl(0.105, 0.115, 0.24, 10), BR, 0, -0.38, 0),
    part(G.rbox(0.21, 0.15, 0.34, 0.06), BR, 0, -0.51, -0.05), part(G.tor(0.105, 0.025), '#8d5c36', 0, -0.27, 0, Math.PI / 2),
  ]));
  const legL = leg(-1), legR = leg(1);
  return { group: g, body, torso, head, armL, armR, legL, legR, sword };
}

// 주인공 움직임
function poseHero(h, s) {
  const { t, run, air, vy, atk, held, ride } = s, w = t * 11.5, k = clamp(run, 0, 1.2);
  const sw = Math.sin(w) * 0.95 * k;
  h.legL.rotation.set(sw, 0, 0); h.legR.rotation.set(-sw, 0, 0);
  h.armL.rotation.set(-sw * 0.9, 0, -0.18); h.armR.rotation.set(sw * 0.7 - 0.15, 0, 0.18);
  h.body.position.y = Math.abs(Math.sin(w)) * 0.09 * k + Math.sin(t * 2.4) * 0.012;
  h.body.rotation.set(-0.16 * k, 0, 0); h.torso.rotation.set(0, 0, 0); h.head.rotation.set(0.1 * k, 0, 0);
  if (air) {
    const u = clamp(vy / 10, -1, 1);
    h.legL.rotation.x = -0.75 + u * 0.35; h.legR.rotation.x = 0.55 - u * 0.2;
    h.armL.rotation.set(-0.4, 0, -1.3 + u * 0.5); h.armR.rotation.set(-0.4, 0, 1.3 - u * 0.5);
    h.body.rotation.x = u * -0.12;
  }
  if (ride) { h.legL.rotation.set(-0.5, 0, -0.85); h.legR.rotation.set(-0.5, 0, 0.85); h.armL.rotation.set(-0.9, 0, 0); h.armR.rotation.set(-0.9, 0, 0); h.body.position.y = 0; h.body.rotation.x = -0.15; }
  if (held) { h.legL.rotation.x = Math.sin(t * 13) * 0.6; h.legR.rotation.x = -Math.sin(t * 13) * 0.6; h.armL.rotation.set(0, 0, -2.6 + Math.sin(t * 15) * 0.3); h.armR.rotation.set(0, 0, 2.6 + Math.cos(t * 15) * 0.3); h.body.rotation.x = 0; }
  if (atk > 0) { // 0→1 동안 칼을 크게 휘둘러요
    const a = 1 - atk, e = 1 - Math.pow(1 - a, 3);
    h.torso.rotation.y = lerp(-0.9, 0.9, e); h.armR.rotation.set(-1.5, lerp(-1.2, 1.3, e), 0.2); h.armL.rotation.set(0.5, 0, -0.6);
  }
}

// ---------- 네 발 동물 ----------
function makeBeast(o) {
  const g = new THREE.Group(), body = pivot(g, 0, o.h, 0), L = o.len, R = o.r;
  const fur = (x, y, z) => y < -R * 0.35 ? o.belly : (o.spot && Math.sin(x * 23 + z * 17) * Math.sin(z * 21 - y * 19) > 0.42 ? o.spot : o.col);
  body.add(build([
    part(new THREE.CapsuleGeometry(R, L, 8, 18), (x, y, z) => fur(x, -z, y), 0, 0, 0, Math.PI / 2 + (o.slope || 0), 0, 0, 1, 1, 1),
    part(G.sph(R * 1.08, 16), fur, 0, o.slope ? 0.07 : 0.02, -L * 0.42), ...(o.bodyX || []),
  ]));
  const H = o.head, head = pivot(body, 0, o.neckY, -L / 2 - R * 0.75, build([
    part(G.sph(H, 16), o.col, 0, 0, 0, 0, 0, 0, 1, 0.95, 1),
    part(new THREE.CapsuleGeometry(H * 0.5, H * o.snout, 5, 12), o.muz, 0, -H * 0.25, -H * 0.85, Math.PI / 2),
    part(G.sph(H * 0.2, 8), '#1d1a1c', 0, -H * 0.05, -H * (1.3 + o.snout * 0.55), 0, 0, 0, 1.2, 0.8, 0.8),
    ...[-1, 1].flatMap(s => [
      part(G.sph(H * 0.19, 10), '#ffffff', s * H * 0.42, H * 0.25, -H * 0.8), part(G.sph(H * 0.13, 8), '#1a1414', s * H * 0.43, H * 0.26, -H * 0.92),
      part(G.sph(H * 0.045, 6), '#ffffff', s * H * 0.4, H * 0.33, -H * 1.03),
      part(G.sph(H * 0.34, 10), o.earCol || o.col, s * H * 0.72, H * 0.82, H * 0.1, 0, 0, s * -0.4, 0.8, o.ear || 1, 0.4),
      part(G.sph(H * 0.2, 8), o.muz, s * H * 0.72, H * 0.82, -H * 0.02, 0, 0, s * -0.4, 0.8, o.ear || 1, 0.4),
    ]), ...(o.headX || []),
  ]));
  const legs = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => {
    const top = sz > 0 && o.slope ? -0.06 : 0, len = o.h - 0.02 + top;
    return pivot(body, sx * R * 0.62, top, sz * L * 0.45, build([
      part(G.cap(o.leg, Math.max(0.01, len - o.leg * 2)), o.legCol || o.col, 0, -len / 2, 0), part(G.sph(o.leg * 1.25, 8), o.foot || o.legCol || o.col, 0, -len + o.leg * 0.8, -o.leg * 0.4, 0, 0, 0, 1, 0.75, 1.25),
    ]));
  });
  const tail = pivot(body, 0, R * 0.4, L / 2 + R * 0.8, build(o.tail));
  return { group: g, body, head, legs, tail, h: o.h, r: R };
}
const PET_MAKERS = {
  lion: () => makeBeast({
    h: 0.62, len: 0.75, r: 0.27, head: 0.27, neckY: 0.3, snout: 0.35, leg: 0.095, col: '#e7a83f', belly: '#f7dca0', muz: '#fae6bd', ear: 0.9,
    headX: [...Array(13)].flatMap((_, i) => { const a = i / 13 * TAU; return [part(G.cone(0.13, 0.36, 6), i % 2 ? '#8a3f16' : '#a9531d', Math.sin(a) * 0.29, Math.cos(a) * 0.29, 0.07, 0.25, 0, -a), part(G.cone(0.15, 0.4, 6), '#73310f', Math.sin(a + 0.2) * 0.27, Math.cos(a + 0.2) * 0.27, 0.2, 0.7, 0, -a - 0.2)]; }),
    tail: [part(G.cap(0.035, 0.5), '#e7a83f', 0, 0.1, 0.24, 1.1), part(G.sph(0.1, 8), '#73310f', 0, 0.24, 0.5, 0, 0, 0, 1, 1, 1.4)],
  }),
  hyena: () => makeBeast({
    h: 0.6, len: 0.66, r: 0.225, head: 0.215, neckY: 0.3, snout: 0.75, slope: 0.16, leg: 0.07, col: '#b89a6c', belly: '#d8c39a', spot: '#54402c', muz: '#3f3029', legCol: '#8f7550', foot: '#3f3029', earCol: '#54402c', ear: 1.15,
    bodyX: [...Array(8)].map((_, i) => part(G.cone(0.06, 0.2, 5), '#3f3029', 0, 0.27 - i * 0.02, -0.42 + i * 0.1, 0.5)),
    tail: [part(G.cap(0.05, 0.22), '#54402c', 0, -0.1, 0.08, -0.4)],
  }),
  boar: () => makeBeast({
    h: 0.47, len: 0.62, r: 0.32, head: 0.27, neckY: 0.03, snout: 0.55, leg: 0.085, col: '#6b4632', belly: '#8d6246', muz: '#d38c80', foot: '#2a1c17', legCol: '#523425', ear: 1.1,
    bodyX: [...Array(10)].map((_, i) => part(G.cone(0.07, 0.24, 5), '#2f1f18', 0, 0.35 - Math.abs(i - 3) * 0.012, -0.5 + i * 0.1, 0.55)),
    headX: [part(G.cyl(0.115, 0.115, 0.06, 12), '#e8a598', 0, -0.07, -0.45, Math.PI / 2), part(G.sph(0.022, 6), '#6d3a34', 0.04, -0.07, -0.485), part(G.sph(0.022, 6), '#6d3a34', -0.04, -0.07, -0.485),
      ...[-1, 1].flatMap(s => [part(G.cone(0.045, 0.24, 7), '#fff6de', s * 0.15, -0.03, -0.36, -0.35, 0, s * -0.5)])],
    tail: [part(G.tor(0.07, 0.022, 5, 12), '#6b4632', 0, 0, 0.05, 0, Math.PI / 2)],
  }),
  weasel: () => makeBeast({
    h: 0.29, len: 0.85, r: 0.15, head: 0.17, neckY: 0.17, snout: 0.35, leg: 0.05, col: '#c2662c', belly: '#fff1d8', muz: '#fff1d8', foot: '#6d3314', ear: 0.8,
    tail: [part(G.cap(0.075, 0.4), '#c2662c', 0, 0.08, 0.24, 1.3), part(G.cone(0.09, 0.26, 8), '#5b2a10', 0, 0.17, 0.58, 1.35)],
  }),
};
function poseBeast(b, t, run, bite = 0) {
  const w = t * 13, k = clamp(run, 0, 1);
  b.legs.forEach((l, i) => { l.rotation.x = Math.sin(w + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.8 * k; });
  b.body.position.y = b.h + Math.abs(Math.sin(w)) * 0.06 * k + Math.sin(t * 2.5) * 0.008;
  b.body.rotation.x = Math.sin(w) * 0.06 * k - bite * 0.3;
  b.head.rotation.set(Math.sin(t * 1.7) * 0.06 - bite * 0.4, Math.sin(t * 0.9) * 0.2 * (1 - k), 0);
  b.tail.rotation.y = Math.sin(t * 7) * 0.4;
}

// ---------- 강철독수리 ----------
function makeEagle() {
  const g = new THREE.Group(), body = pivot(g, 0, 0, 0);
  const S1 = '#9fb0c2', S2 = '#66788e', S3 = '#3f4d60', W = '#eef4fa', GD = '#f3a81c';
  const plates = [];
  for (let r = 0; r < 5; r++) for (let i = 0; i < 7; i++) { const a = (i / 7 - 0.5) * 3 + (r % 2 ? 0.2 : 0); plates.push(part(G.cone(0.34, 0.75, 4), r % 2 ? S1 : '#b9c7d5', Math.sin(a) * 0.93, -Math.cos(a) * 0.75, -1 + r * 0.55, -1.25, 0, a * 0.8, 1, 1, 0.35)); }
  body.add(build([
    part(G.sph(1, 20), S2, 0, 0, 0, 0, 0, 0, 0.95, 0.85, 1.75), ...plates,
    part(G.rbox(0.5, 0.3, 2.4, 0.12), S3, 0, 0.75, 0.05), ...[0, 1, 2, 3].map(i => part(G.cone(0.16, 0.42, 4), S1, 0, 1.0, -0.8 + i * 0.55, 0.5)),
    ...[-3, -2, -1, 0, 1, 2, 3].map(i => part(G.box(0.36, 0.06, 1.7), i % 2 ? S1 : S3, i * 0.24, 0.05 - Math.abs(i) * 0.03, 2.25, 0, i * 0.13)),
  ], matSteel));
  const head = pivot(body, 0, 0.42, -1.75, build([
    part(G.sph(0.62, 18), W, 0, 0.12, -0.1, 0, 0, 0, 0.95, 0.95, 1.12),
    ...[...Array(7)].map((_, i) => part(G.cone(0.17, 0.7, 4), W, (i - 3) * 0.17, 0.28 - Math.abs(i - 3) * 0.1, 0.5, 1.75, 0, 0, 1, 1, 0.4)),
    part(G.cone(0.32, 0.85, 8), GD, 0, 0.08, -0.95, -Math.PI / 2, 0, 0, 1, 1, 1.1), part(G.cone(0.15, 0.42, 8), GD, 0, -0.17, -1.24, Math.PI + 0.25),
    part(G.box(0.3, 0.09, 0.45), '#c47f0c', 0, -0.12, -0.85),
    ...[-1, 1].map(s => part(G.box(0.4, 0.13, 0.5), S3, s * 0.34, 0.42, -0.5, 0.15, 0, s * 0.42)),
  ], matSteel));
  const eyes = build([-1, 1].map(s => part(G.sph(0.13, 10), '#ff2a17', s * 0.44, 0.22, -0.52)), matGlow, false); head.add(eyes);
  const wing = s => {
    const inner = pivot(body, s * 0.75, 0.35, -0.35, build([
      part(G.rbox(2.3, 0.26, 0.6, 0.12), S3, s * 1.05, 0, -0.35), part(G.sph(0.42, 10), S1, 0, 0, -0.2),
      ...[...Array(7)].flatMap((_, i) => [part(G.box(0.4, 0.06, 1.75), i % 2 ? S1 : S2, s * (0.2 + i * 0.33), -0.02 - i % 2 * 0.05, 0.65, 0.04), part(G.box(0.38, 0.08, 0.8), i % 2 ? '#c6d3df' : S1, s * (0.2 + i * 0.33), 0.09, 0.2, 0.06)]),
    ], matSteel));
    const outer = pivot(inner, s * 2.2, 0, 0, build([
      part(G.rbox(1.9, 0.2, 0.42, 0.1), S3, s * 0.85, 0, -0.38, 0, s * -0.1), part(G.sph(0.28, 10), GD, 0, 0, -0.35),
      ...[...Array(8)].map((_, i) => part(G.box(0.3, 0.05, 1.9 - i * 0.08), i % 2 ? '#c6d3df' : S1, s * (0.15 + i * 0.27), -0.02, 0.6 - i * 0.07, 0.03, s * i * 0.115)),
    ], matSteel));
    return { inner, outer, s };
  };
  const foot = s => pivot(body, s * 0.42, -0.65, 0.25, build([
    part(G.cyl(0.17, 0.12, 0.75, 8), S3, 0, -0.3, 0), part(G.sph(0.2, 8), GD, 0, -0.7, 0),
    ...[-0.5, 0, 0.5].map(a => part(G.cone(0.085, 0.55, 6), GD, Math.sin(a) * 0.28, -0.8, -0.26, -2.1, a)), part(G.cone(0.08, 0.4, 6), GD, 0, -0.8, 0.24, 2.2),
  ], matSteel));
  return { group: g, body, head, eyes, wings: [wing(-1), wing(1)], feet: [foot(-1), foot(1)] };
}
// flap: 0이면 활공, 1이면 힘찬 날갯짓. fold: 1이면 날개를 접어요
function poseEagle(e, t, flap = 1, fold = 0, speed = 6) {
  const a = Math.sin(t * speed);
  e.wings.forEach(({ inner, outer, s }) => {
    inner.rotation.set(0, s * fold * -0.9, s * (0.12 + a * 0.55 * flap + fold * 0.12));
    outer.rotation.set(0, s * fold * -1.1, s * (-0.08 + Math.sin(t * speed - 0.9) * 0.6 * flap));
  });
  e.body.position.y = -a * 0.22 * flap;
  e.head.rotation.x = Math.sin(t * 1.3) * 0.06;
}

// ---------- 적 ----------
function makeEnemy(type, tint) {
  const g = new THREE.Group(), body = pivot(g, 0, 0, 0), out = { group: g, body, wings: [], arms: [], legs: [] };
  const eye = (x, y, z, r, angry = true) => [part(G.sph(r, 10), '#ffffff', x, y, z, 0, 0, 0, 1, 1.15, 0.6), part(G.sph(r * 0.55, 8), '#15131c', x * 0.9, y, z - r * 0.45), ...(angry ? [part(G.box(r * 2.2, r * 0.5, r * 0.5), '#1f1a28', x, y + r * 1.15, z - r * 0.3, 0, 0, Math.sign(x) * 0.42)] : [])];
  if (type === 'blob') {        // 통통이
    const c = tint || '#58c04a', d = mixCol(c, '#123018', 0.4);
    body.add(build([part(G.sph(0.52, 18), (x, y) => mixCol(d, c, clamp(y * 1.4 + 0.6, 0, 1)), 0, 0.42, 0, 0, 0, 0, 1, 0.85, 1),
      ...eye(0.18, 0.55, -0.42, 0.12), ...eye(-0.18, 0.55, -0.42, 0.12), part(G.sph(0.13, 8), '#3a1420', 0, 0.3, -0.48, 0, 0, 0, 1.3, 0.55, 0.4),
      part(G.cyl(0.02, 0.035, 0.24, 6), d, 0, 0.92, 0, 0, 0, 0.2), part(G.sph(0.13, 8), mixCol(c, '#ffffff', 0.35), 0.06, 1.07, 0, 0, 0, 0.8, 1.6, 0.6, 1)]));
  } else if (type === 'spike') { // 가시돌이: 밟으면 아파요
    const c = tint || '#7b4bb0', sp = [];
    for (let i = 0; i < 26; i++) { const y = 1 - (i + 0.5) / 26 * 1.25, r = Math.sqrt(1 - y * y), a = i * 2.4, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z < -0.55 && y < 0.55) continue; _q.setFromUnitVectors(V3(0, 1, 0), V3(x, y, z)); const e = new THREE.Euler().setFromQuaternion(_q); sp.push(part(G.cone(0.1, 0.38, 6), '#ffd9a0', x * 0.55, 0.48 + y * 0.52, z * 0.55, e.x, e.y, e.z)); }
    body.add(build([part(G.sph(0.48, 16), c, 0, 0.48, 0), ...sp, ...eye(0.16, 0.54, -0.42, 0.11), ...eye(-0.16, 0.54, -0.42, 0.11), part(G.box(0.24, 0.05, 0.05), '#2a1238', 0, 0.32, -0.46)]));
  } else if (type === 'crow') {  // 강철까마귀
    body.add(build([part(G.sph(0.34, 14), '#3b4354', 0, 0, 0, 0, 0, 0, 1, 0.95, 1.35), part(G.sph(0.25, 12), '#50596d', 0, 0.22, -0.4), part(G.cone(0.1, 0.36, 6), '#f0a51d', 0, 0.18, -0.74, -Math.PI / 2),
      part(G.box(0.3, 0.05, 0.5), '#262c39', 0, 0, 0.6), part(G.sph(0.065, 8), '#ff4326', 0.17, 0.3, -0.57), part(G.sph(0.065, 8), '#ff4326', -0.17, 0.3, -0.57)]));
    [-1, 1].forEach(s => out.wings.push(Object.assign(pivot(body, s * 0.25, 0.1, 0, build([0, 1, 2, 3].map(i => part(G.box(0.26, 0.04, 0.6 - i * 0.07), i % 2 ? '#50596d' : '#2d3443', s * (0.15 + i * 0.22), 0, 0.08 + i * 0.04)))), { s })));
  } else if (type === 'golem') { // 문지기 골렘
    const c = tint || '#8b8f86', d = mixCol(c, '#000000', 0.35), l = mixCol(c, '#ffffff', 0.25);
    body.add(build([part(G.ico(0.85, 1), (x, y, z, i) => [c, d, l][Math.floor(i / 3) % 3], 0, 1.35, 0, 0, 0, 0, 1.15, 1, 0.9), part(G.ico(0.46, 1), l, 0, 2.2, -0.2), part(G.box(0.7, 0.18, 0.25), d, 0, 2.42, -0.48)]));
    body.add(build([part(G.sph(0.09, 8), '#ffcf33', 0.18, 2.24, -0.62), part(G.sph(0.09, 8), '#ffcf33', -0.18, 2.24, -0.62), part(G.ico(0.17), '#ffcf33', 0, 1.45, -0.82)], matGlow, false));
    [-1, 1].forEach(s => { out.arms.push(pivot(body, s * 1.05, 1.75, 0, build([part(G.ico(0.36), l, 0, 0, 0), part(G.ico(0.3), c, s * 0.12, -0.5, 0), part(G.ico(0.46, 0), d, s * 0.14, -1.05, -0.05)]))); out.legs.push(pivot(body, s * 0.42, 0.65, 0, build([part(G.ico(0.34), d, 0, -0.3, 0, 0, 0, 0, 1, 1.1, 1.1)]))); });
  }
  return out;
}

// ---------- 땅 ----------
const THEMES = {
  wood:  { top: ['#c98d4f', '#b87b40', '#d69c5e'], side: '#8a5a30', rock: ['#6d4726', '#5b3a1f'], trim: '#e9d2a4' },
  grass: { top: ['#6cc04a', '#5eb340', '#7acb55'], side: '#4b9836', rock: ['#9a7450', '#86623f', '#ab855f'] },
  leaf:  { top: ['#4fa648', '#439a42', '#62b552'], side: '#2f7d38', rock: ['#7b5f45', '#6a5039', '#8b6d50'] },
  ice:   { top: ['#f5fbff', '#e9f5fd', '#ffffff'], side: '#cfe8f7', rock: ['#7db8dd', '#69a6d0', '#93c9e8'] },
  lava:  { top: ['#5a4a52', '#50424a', '#66545c'], side: '#40343c', rock: ['#332930', '#2a2129', '#3d3038'], glow: '#ff6a1c' },
  steel: { top: ['#a9b6c6', '#9caabb', '#b8c4d2'], side: '#7c8b9e', rock: ['#5d6b7e', '#4d5a6c', '#6b798c'], trim: '#f0b437' },
};
function platformParts(w, h, d, theme, tail = true) {
  const T = THEMES[theme], p = [];
  if (theme === 'wood') {
    const n = Math.max(2, Math.round(d / 0.75));
    for (let i = 0; i < n; i++) p.push(part(G.rbox(w, 0.24, d / n - 0.05, 0.05, 1), T.top[i % 3], 0, h / 2 - 0.12, -d / 2 + (i + 0.5) * d / n));
    [-1, 1].forEach(s => p.push(part(G.box(0.22, h - 0.24, d - 0.1), T.side, s * (w / 2 - 0.35), -0.12, 0)));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { p.push(part(G.cyl(0.13, 0.13, 0.36, 8), T.side, a * (w / 2 - 0.16), h / 2 + 0.12, b * (d / 2 - 0.16)), part(G.tor(0.13, 0.04), T.trim, a * (w / 2 - 0.16), h / 2 + 0.12, b * (d / 2 - 0.16), Math.PI / 2)); });
  } else {
    p.push(part(G.rbox(w + 0.14, 0.42, d + 0.14, 0.14, 2), (x, y, z, i) => y > 0.1 ? T.top[Math.floor(i / 6) % 3] : T.side, 0, h / 2 - 0.21, 0));
    if (theme !== 'steel') { const n = Math.round((w + d) * 0.9); for (let i = 0; i < n; i++) { const e = sr() < w / (w + d), sg = sr() < 0.5 ? -1 : 1; p.push(part(G.cone(sr(0.16, 0.32), sr(0.3, 0.75), 5), T.side, e ? sr(-w / 2 + 0.2, w / 2 - 0.2) : sg * w / 2, h / 2 - 0.5, e ? sg * d / 2 : sr(-d / 2 + 0.2, d / 2 - 0.2), Math.PI)); } }
    p.push(part(G.box(w * 0.94, h - 0.35, d * 0.94), (x, y, z, i) => T.rock[Math.floor(i / 3) % T.rock.length], 0, -0.15, 0));
    if (T.trim) [-1, 1].forEach(s => { p.push(part(G.box(w + 0.18, 0.1, 0.14), T.trim, 0, h / 2 - 0.02, s * d / 2), part(G.box(0.14, 0.1, d + 0.18), T.trim, s * w / 2, h / 2 - 0.02, 0)); });
  }
  if (tail && theme !== 'wood') { // 공중에 뜬 섬처럼 아래로 뾰족한 바위
    const n = Math.max(2, Math.round(w * d / 9));
    for (let i = 0; i < Math.min(n, 9); i++) { const r = Math.min(w, d) * sr(0.24, 0.42), H = r * sr(1.4, 2.6); p.push(part(G.cone(r, H, 6), (x, y, z, k) => T.rock[Math.floor(k / 3) % T.rock.length], sr(-1, 1) * Math.max(0, w / 2 - r), -h / 2 - H / 2 + 0.2, sr(-1, 1) * Math.max(0, d / 2 - r), Math.PI, sr(3))); }
  }
  return p;
}

// ---------- 나무와 장식 (parts에 더해 넣어요) ----------
const Deco = {
  tree(p, x, y, z, s = 1, c = ['#3f9a3e', '#54b14a', '#2f8238']) {
    p.push(part(G.cyl(0.16 * s, 0.26 * s, 1.5 * s, 7), '#7a5130', x, y + 0.7 * s, z));
    [[0, 2.1, 0, 0.95], [0.55, 1.75, 0.2, 0.62], [-0.5, 1.85, -0.25, 0.66], [0.05, 2.75, 0.1, 0.6]].forEach(([a, b, d, r], i) => p.push(part(G.ico(r * s, 1), (X, Y, Z, k) => Y > r * s * 0.2 ? c[1] : c[(Math.floor(k / 3) % 5 === 0) ? 2 : 0], x + a * s, y + b * s, z + d * s, sr(3), sr(3))));
  },
  pine(p, x, y, z, s = 1, c = '#2f7a55', snow = true) {
    p.push(part(G.cyl(0.13 * s, 0.2 * s, 0.8 * s, 7), '#6b4a33', x, y + 0.35 * s, z));
    for (let i = 0; i < 4; i++) p.push(part(G.cone((1 - i * 0.2) * s, 1.05 * s, 8), (X, Y) => snow && Y > 0.05 * s ? '#f4fbff' : c, x, y + (1.05 + i * 0.6) * s, z, 0, sr(3)));
  },
  palm(p, x, y, z, s = 1) {
    let px = x; for (let i = 0; i < 6; i++) { px = x + i * i * 0.035 * s; p.push(part(G.cyl(0.14 * s, 0.19 * s, 0.62 * s, 7), i % 2 ? '#a77a4b' : '#93683d', px, y + (0.3 + i * 0.56) * s, z, 0, 0, -0.06 * i)); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; for (let k = 0; k < 3; k++) p.push(part(G.box(0.36 * s * (1 - k * 0.25), 0.05, 0.75 * s), k % 2 ? '#4cb04f' : '#38983f', px + Math.sin(a) * (0.4 + k * 0.6) * s, y + (3.45 - k * k * 0.16) * s, z + Math.cos(a) * (0.4 + k * 0.6) * s, 0.15 + k * 0.38, a, 0, 1, 1, 1)); }
    for (let i = 0; i < 3; i++) p.push(part(G.sph(0.14 * s, 8), '#6b4326', px + Math.sin(i * 2.1) * 0.2 * s, y + 3.25 * s, z + Math.cos(i * 2.1) * 0.2 * s));
  },
  rock(p, x, y, z, s = 1, c = ['#8d9096', '#7b7f87', '#a0a4aa']) { p.push(part(G.ico(0.6 * s, 0), (a, b, d, k) => c[Math.floor(k / 3) % c.length], x, y + 0.22 * s, z, sr(3), sr(3), 0, 1.2, 0.8, 1)); },
  tuft(p, x, y, z, c = '#4f9f3a') { for (let i = 0; i < 4; i++) p.push(part(G.cone(0.05, sr(0.25, 0.5), 3), c, x + sr(-0.15, 0.15), y + 0.15, z + sr(-0.15, 0.15), sr(-0.3, 0.3), 0, sr(-0.3, 0.3))); },
  flower(p, x, y, z, c) { p.push(part(G.cyl(0.02, 0.02, 0.3, 4), '#3f8f35', x, y + 0.15, z)); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; p.push(part(G.sph(0.07, 6), c, x + Math.sin(a) * 0.08, y + 0.32, z + Math.cos(a) * 0.08, 0, 0, 0, 1, 0.6, 1)); } p.push(part(G.sph(0.055, 6), '#ffd84a', x, y + 0.35, z)); },
  crystal(p, x, y, z, s, c = ['#9be1ff', '#6fc6f2', '#c9f1ff']) { for (let i = 0; i < 4; i++) p.push(part(new THREE.OctahedronGeometry(0.4 * s), (a, b, d, k) => c[Math.floor(k / 3) % 3], x + sr(-0.4, 0.4) * s, y + 0.5 * s, z + sr(-0.4, 0.4) * s, sr(-0.4, 0.4), sr(3), sr(-0.4, 0.4), 0.6, sr(1.4, 2.4), 0.6)); },
  spire(p, x, y, z, s) { p.push(part(G.cone(0.7 * s, 3.4 * s, 6), (a, b, d, k) => ['#3b2f37', '#2d242b', '#4b3c45'][Math.floor(k / 3) % 3], x, y + 1.5 * s, z, 0, sr(3))); },
  fence(p, x, y, z, ry, n) { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 0.9, a = Math.cos(ry), b = -Math.sin(ry); p.push(part(G.rbox(0.16, 0.95, 0.16, 0.05, 1), '#f1e2c4', x + o * a, y + 0.45, z + o * b, 0, ry)); } [0.35, 0.68].forEach(h => p.push(part(G.box(n * 0.9 - 0.7, 0.1, 0.07), '#e2cfa8', x, y + h, z, 0, ry))); },
  house(p, x, y, z, ry, wall, roof, s = 1) {
    const at = (g, c, a, b, d, rx = 0, r2 = 0, rz = 0) => { const q = part(g, c, a, b, d, rx, r2, rz); q.applyMatrix4(new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V3(s, s, s))); p.push(q); };
    at(G.rbox(4.4, 0.5, 3.8, 0.1, 1), '#8f8a86', 0, 0.2, 0); at(G.box(4, 2.6, 3.4), wall, 0, 1.6, 0);
    [[-2, -1.7], [2, -1.7], [-2, 1.7], [2, 1.7]].forEach(([a, b]) => at(G.box(0.26, 2.7, 0.26), '#6e4a2d', a, 1.6, b)); at(G.box(4.2, 0.22, 3.6), '#6e4a2d', 0, 2.85, 0);
    const tri = new THREE.Shape([new THREE.Vector2(-2, 0), new THREE.Vector2(2, 0), new THREE.Vector2(0, 1.7)]);
    [-1, 1].forEach(sg => at(new THREE.ExtrudeGeometry(tri, { depth: 0.1, bevelEnabled: false }), wall, sg * 1.7 , 2.9, 0, 0, Math.PI / 2, 0));
    for (let r = 0; r < 5; r++) [-1, 1].forEach(sg => at(G.box(4.8, 0.16, 0.72), r % 2 ? roof : mixCol(roof, '#000000', 0.14), 0, 3.0 + r * 0.38 + 0.02, sg * (2.05 - r * 0.45), sg * 0.7)); at(G.rbox(4.9, 0.2, 0.3, 0.08, 1), mixCol(roof, '#000000', 0.3), 0, 4.98, 0);
    at(G.box(0.95, 1.75, 0.12), '#7d4a26', 0, 1.2, -1.72); at(G.box(1.15, 0.14, 0.2), '#5a3519', 0, 2.12, -1.74); at(G.sph(0.06, 6), '#f3c84c', 0.33, 1.2, -1.82);
    [-1.3, 1.3].forEach(a => { at(G.box(0.85, 0.85, 0.1), '#5a3519', a, 1.75, -1.71); at(G.box(0.68, 0.68, 0.12), '#ffe59a', a, 1.75, -1.72); at(G.box(0.07, 0.7, 0.14), '#5a3519', a, 1.75, -1.72); at(G.box(0.7, 0.07, 0.14), '#5a3519', a, 1.75, -1.72); at(G.box(0.95, 0.22, 0.28), '#93602f', a, 1.2, -1.84); [-0.3, 0, 0.3].forEach((f, i) => at(G.sph(0.13, 6), ['#ff6f7d', '#ffd84a', '#ffffff'][i], a + f, 1.38, -1.86)); });
    at(G.box(0.6, 1.5, 0.6), '#96786a', 1.2, 4.6, 0.8); at(G.box(0.74, 0.18, 0.74), '#7b6054', 1.2, 5.35, 0.8);
  },
};

function makeShip(sail, hull = '#7d4d2a', enemy = false, mz = 1.2) { // mz: 돛대 위치
  const g = new THREE.Group(), p = [], d = mixCol(hull, '#000000', 0.3), l = mixCol(hull, '#ffffff', 0.18);
  const prof = [[-5.2, 0.35], [-4, 1.25], [-2, 1.85], [0, 2], [2.5, 1.9], [4.4, 1.6]]; // z, 폭의 반
  for (let k = 0; k < 4; k++) for (let i = 0; i < prof.length - 1; i++) [-1, 1].forEach(s => { const [z0, w0] = prof[i], [z1, w1] = prof[i + 1], sh = 0.66 + k * 0.12, a = Math.atan2((w1 - w0) * sh, z1 - z0), L = Math.hypot(z1 - z0, (w1 - w0) * sh) + 0.12; p.push(part(G.box(0.24, 0.52, L), [d, hull, hull, l][k], s * (w0 + w1) / 2 * sh, 0.1 + k * 0.5, (z0 + z1) / 2, 0, s * a, 0)); });
  p.push(part(G.box(2.9, 2.3, 0.24), hull, 0, 1, 4.45), part(G.box(3.3, 0.16, 8), l, 0, 1.32, 0.4), part(G.box(1.6, 0.16, 1.6), l, 0, 1.32, -4), part(G.box(2.6, 1.6, 7.4), d, 0, 0.4, 0.3), part(G.cyl(0.1, 0.16, 3, 7), l, 0, 2.3, -6, -1.15));
  p.push(part(G.cyl(0.13, 0.2, 7.5, 9), '#6b4527', 0, 5, mz), part(G.cyl(0.09, 0.09, 4.8, 7), '#6b4527', 0, 7.8, mz - 0.05, 0, 0, Math.PI / 2), part(G.cyl(0.09, 0.09, 4.8, 7), '#6b4527', 0, 4.1, mz - 0.05, 0, 0, Math.PI / 2), part(G.cyl(0.55, 0.42, 0.5, 10), hull, 0, 8.4, mz));
  g.add(build(p));
  const sg = new THREE.PlaneGeometry(4.5, 3.6, 10, 8), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) sp.setZ(i, -(1 - Math.pow(sp.getX(i) / 2.4, 2)) * (1 - Math.pow(sp.getY(i) / 2, 2)) * 0.9); sg.computeVertexNormals();
  const parts = [part(sg, x => enemy ? sail : Math.floor((x + 10) / 0.9) % 2 ? '#fff6e2' : sail, 0, 5.95, mz - 0.15)];
  if (enemy) parts.push(part(G.sph(0.55, 12), '#f4f1e6', 0, 6.15, mz - 0.85, 0, 0, 0, 1, 0.95, 0.35), part(G.box(0.6, 0.35, 0.2), '#f4f1e6', 0, 5.65, mz - 0.85), part(G.sph(0.15, 8), '#17141d', 0.2, 6.15, mz - 1.05), part(G.sph(0.15, 8), '#17141d', -0.2, 6.15, mz - 1.05));
  parts.push(part(G.box(0.05, 0.6, 1.1), enemy ? '#1c1a22' : '#e2432f', 0, 9.0, mz + 0.6));
  const m = build(parts, matSail); g.add(m); return g;
}
const matSail = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }); matSail.shared = true;

function makeCannon(gold) {
  const g = new THREE.Group(), M = gold ? '#e0a52f' : '#3a414d', D = gold ? '#a8741a' : '#242a34';
  g.add(build([part(G.rbox(0.9, 0.34, 1.3, 0.08), '#7d4d2a', 0, 0.36, 0.05), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => [part(G.cyl(0.25, 0.25, 0.14, 12), '#5a3519', a * 0.5, 0.25, b * 0.42, 0, 0, Math.PI / 2), part(G.sph(0.08, 6), D, a * 0.58, 0.25, b * 0.42)])]));
  const barrel = pivot(g, 0, 0.78, 0.1, build([part(G.cyl(0.24, 0.34, 1.7, 14), M, 0, 0, -0.5, -Math.PI / 2), part(G.tor(0.26, 0.07), D, 0, 0, -1.32), part(G.tor(0.31, 0.05), D, 0, 0, -0.5), part(G.sph(0.35, 12), M, 0, 0, 0.35), part(G.sph(0.12, 8), D, 0, 0, 0.72), part(G.cyl(0.18, 0.18, 0.06, 12), '#0c0d12', 0, 0, -1.36, Math.PI / 2)], matVC));
  return { group: g, barrel };
}

// ---------- 하늘, 물, 포탈 ----------
const fogUni = { uFog: { value: new THREE.Color() }, uNear: { value: 40 }, uFar: { value: 160 }, uT: { value: 0 } };
function makeSky(z) {
  return new THREE.Mesh(new THREE.SphereGeometry(400, 32, 18), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(z.top) }, b: { value: new THREE.Color(z.hor) }, s: { value: V3(...z.sun).normalize() }, sc: { value: new THREE.Color(z.sunCol) }, stars: { value: z.stars || 0 } },
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 a,b,s,sc; uniform float stars;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
      void main(){ vec3 n=normalize(d); float y=max(n.y,0.); vec3 c=mix(b,a,pow(smoothstep(0.,.75,y),.65));
        float k=max(dot(n,s),0.); c+=sc*(pow(k,900.)*2.5+pow(k,24.)*.28+pow(k,5.)*.12);
        vec3 q=floor(n*170.); c+=stars*step(.9975,h(q))*smoothstep(.05,.4,n.y)*.8;
        gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>

#include <colorspace_fragment>
      }` }));
}
function makeLiquid(o) {
  const g = new THREE.PlaneGeometry(520, 520, 90, 90); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { ...fogUni, a: { value: new THREE.Color(o.a) }, b: { value: new THREE.Color(o.b) }, f: { value: new THREE.Color(o.foam) }, amp: { value: o.amp ?? 0.35 }, hot: { value: o.hot ? 1 : 0 } },
    vertexShader: `uniform float uT,amp; varying vec3 w; varying float hh;
      void main(){ vec4 p=modelMatrix*vec4(position,1.); float h=sin(p.x*.22+uT*1.1)*.5+sin(p.z*.31-uT*.9+p.x*.1)*.4+sin((p.x+p.z)*.6+uT*1.7)*.18; p.y+=h*amp; hh=h; w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `uniform vec3 a,b,f,uFog; uniform float uT,uNear,uFar,hot; varying vec3 w; varying float hh;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
      float n(vec2 p){ vec2 i=floor(p),u=fract(p); u=u*u*(3.-2.*u); return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y); }
      float vor(vec2 p){ vec2 i=floor(p),k=fract(p); float r=9.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(x,y); vec2 o=vec2(h(i+g),h(i+g+7.)); o=.5+.5*sin(uT*.8+6.28*o); vec2 q=g+o-k; r=min(r,dot(q,q)); } return sqrt(r); }
      void main(){ float D=distance(w,cameraPosition); vec3 v=normalize(cameraPosition-w); vec2 p=w.xz;
        float fr=pow(1.-max(v.y,0.),3.); float c=vor(p*.32+vec2(n(p*.2+uT*.1)));
        vec3 col;
        if(hot>.5){ float k=smoothstep(.25,.75,c+n(p*.5)*.25); col=mix(f,mix(b,a,smoothstep(.6,1.,c)),k); col*=.9+.25*sin(uT*2.+p.x*.3); }
        else { col=mix(b,a,clamp(.45+hh*.35,0.,1.)); float l=smoothstep(.62,.9,c)*smoothstep(90.,15.,D); col=mix(col,f,l*.5); col=mix(col,uFog,fr*.55); float sp=step(.985,n(p*3.+uT*.7)*n(p*4.1-uT*.6)*1.5); col+=sp*.6*smoothstep(80.,10.,D); }
        col=mix(col,uFog,smoothstep(uNear,uFar,D)); gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>

#include <colorspace_fragment>
      }` }));
  m.frustumCulled = false; return m;
}
function makePortal(color, locked) {
  const g = new THREE.Group(), c = locked ? ['#6f727a', '#5f626a', '#7f828a'] : ['#cfc4b2', '#b8ac99', '#dfd5c4'], p = [];
  for (let i = 0; i <= 10; i++) { const a = -0.35 + i / 10 * (Math.PI + 0.7); p.push(part(G.rbox(0.72, 0.6, 0.8, 0.1, 1), c[i % 3], Math.cos(a) * 1.75, 1.95 + Math.sin(a) * 1.75, 0, 0, 0, a)); }
  p.push(part(G.rbox(3.4, 0.3, 1.9, 0.1, 1), c[1], 0, 0.1, 0), part(new THREE.OctahedronGeometry(0.34), locked ? '#55585f' : color, 0, 3.72, -0.42, 0, 0, 0, 1, 1.2, 0.6));
  g.add(build(p));
  if (!locked) {
    const s = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { uT: fogUni.uT, c: { value: new THREE.Color(color) } },
      vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform float uT; uniform vec3 c; void main(){ float r=length(u),a=atan(u.y,u.x); float s=.5+.5*sin(a*4.+r*11.-uT*4.); vec3 k=mix(c,vec3(1.),s*.45*(1.-r)+smoothstep(.35,0.,r)*.8); gl_FragColor=vec4(k,(.65+.35*s)*smoothstep(1.,.86,r));
#include <colorspace_fragment>
 }` }));
    s.position.y = 1.95; g.add(s);
  }
  return g;
}
function makeLabel(text, sub, size = 1) {
  const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = 512; c.height = sub ? 170 : 110;
  const w = c.width; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineJoin = 'round';
  k.font = '58px Jua, sans-serif'; k.lineWidth = 13; k.strokeStyle = '#14213a'; k.strokeText(text, w / 2, 56); k.fillStyle = '#fff'; k.fillText(text, w / 2, 56);
  if (sub) { k.font = '36px Jua, sans-serif'; k.lineWidth = 10; k.strokeText(sub, w / 2, 122); k.fillStyle = '#ffd95c'; k.fillText(sub, w / 2, 122); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.scale.set(4.4 * size, 4.4 * size * c.height / w, 1); return s;
}
