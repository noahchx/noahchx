// 맵: 각 지역이 어떻게 생겼는지 정하는 곳
// 발판은 Course의 add(간격, 옆으로, 위로, 너비, 길이, 옵션) 순서로 이어 붙여요.
const ZONES = {
  sea:      { name: '넓은 바다', music: 'sea', kill: -50, top: '#2f7fd6', hor: '#bfe6f5', near: 60, far: 230, sun: [0.5, 0.42, -0.8], sunCol: '#fff0c8', light: 3.0, sky: '#cfeaff', ground: '#4b88a8', amb: 1.5 },
  village:  { name: '바람 마을', music: 'village', kill: -4, top: '#3b93e6', hor: '#d3eefa', near: 70, far: 330, sun: [0.55, 0.75, 0.35], sunCol: '#fff1cf', light: 3.0, sky: '#d8efff', ground: '#8fae6a', amb: 1.4 },
  tutorial: { name: '첫 점프맵', music: 'tutorial', kill: -9, top: '#3a8fe8', hor: '#ffe7c2', near: 55, far: 190, sun: [0.6, 0.6, 0.4], sunCol: '#ffe9b8', light: 3.0, sky: '#e4f1ff', ground: '#c79c6a', amb: 1.4 },
  forest:   { name: '속삭이는 숲', music: 'forest', kill: -12, top: '#4aa8c9', hor: '#d9f2c8', near: 35, far: 150, sun: [0.5, 0.7, 0.45], sunCol: '#fff3b8', light: 2.8, sky: '#dff7e0', ground: '#4f7a3e', amb: 1.5 },
  ice:      { name: '얼음 봉우리', music: 'ice', kill: -12, top: '#2b4f9e', hor: '#d5e4ff', near: 35, far: 160, sun: [-0.5, 0.5, 0.5], sunCol: '#ffe0ee', light: 2.5, sky: '#dbe9ff', ground: '#7fa3cf', amb: 1.6, stars: 0.6 },
  lava:     { name: '불타는 화산', music: 'lava', kill: -7, top: '#1f1224', hor: '#b0432a', near: 30, far: 140, sun: [0.4, 0.6, 0.5], sunCol: '#ffb070', light: 2.6, sky: '#ff9d78', ground: '#ff5a24', amb: 1.5, stars: 0.4 },
  boss:     { name: '강철 둥지', music: 'boss', kill: -14, top: '#191a42', hor: '#e2745a', near: 60, far: 230, sun: [-0.6, 0.35, -0.7], sunCol: '#ffc58a', light: 2.8, sky: '#ffd0c4', ground: '#5b5f8c', amb: 1.6, stars: 1 },
};
const STAGES = ['forest', 'ice', 'lava'];

// 지금 있는 지역의 모든 것
let W = null;
function newWorld(id) {
  const g = new THREE.Group();
  return { id, z: ZONES[id], g, solids: [], enemies: [], coins: [], bars: [], balls: [], flags: [], portals: [], npcs: [], ups: [], parts: [], glow: [], route: [], spawn: V3(0, 1, 0), t: 0 };
}

function addPlatform(o) {
  const h = o.h || 1, s = { x: o.x, y: o.top - h / 2, z: o.z, hx: o.w / 2, hy: h / 2, hz: o.d / 2, dx: 0, dy: 0, dz: 0, x0: o.x, y0: o.top - h / 2, z0: o.z, ...o, h };
  if (o.hide) { W.solids.push(s); return s; }
  const moving = o.move || o.fall || o.bounce;
  let p;
  if (o.bounce) { // 통통 버섯
    p = [part(G.cyl(0.4, 0.55, 1.3, 12), '#fff0d6', 0, -0.4, 0), part(new THREE.SphereGeometry(1, 20, 8, 0, TAU, 0, Math.PI / 2), '#e8453c', 0, -0.05, 0, 0, 0, 0, o.w * 0.56, 0.62, o.w * 0.56), part(G.cyl(o.w * 0.54, o.w * 0.4, 0.14, 20), '#ffd9b8', 0, -0.08, 0)];
    for (let i = 0; i < 7; i++) { const a = i * 0.9, r = i ? o.w * 0.33 : 0; p.push(part(G.sph(0.2, 8), '#ffffff', Math.sin(a) * r, 0.56 - r * r * 0.17, Math.cos(a) * r, 0, 0, 0, 1, 0.35, 1)); }
  } else p = platformParts(o.w, h, o.d, o.theme, !moving);
  if (o.fall) p.push(part(G.box(o.w * 0.7, 0.03, 0.12), '#ffb52e', 0, h / 2 + 0.02, 0, 0, 0.7), part(G.box(o.w * 0.7, 0.03, 0.12), '#ffb52e', 0, h / 2 + 0.02, 0, 0, -0.7));
  if (moving) { s.mesh = build(p); s.mesh.position.set(s.x, s.y, s.z); W.g.add(s.mesh); }
  else p.forEach(q => W.parts.push(q.translate(s.x, s.y, s.z)));
  if (THEMES[o.theme]?.glow && !moving) W.glow.push(part(G.box(o.w + 0.2, 0.09, o.d + 0.2), THEMES[o.theme].glow, s.x, s.y + h / 2 - 0.5, s.z));
  W.solids.push(s); return s;
}
const block = (x, top, z, w, h, d, extra) => addPlatform({ x, top, z, w, h, d, hide: true, wall: true, ...extra });

class Course {
  constructor(theme, x = 0, top = 0, z = 0) { this.theme = theme; this.x = x; this.top = top; this.edge = z; }
  add(gap, dx, dy, w, d, o = {}) {
    this.x += dx; this.top += dy; const z = this.edge - gap - d / 2; this.edge = z - d / 2;
    const s = addPlatform({ x: this.x, top: this.top, z, w, d, theme: this.theme, ...o });
    W.route.push(s);
    for (let i = 0; i < (o.c || 0); i++) addCoin(this.x + (o.c > 1 ? (i - (o.c - 1) / 2) * Math.min(1.1, (w - 0.8) / (o.c - 1)) : 0), this.top + 0.9, z);
    if (o.arc) for (let i = 1; i < 4; i++) { const k = i / 4; addCoin(this.x - dx * (1 - k), this.top - dy * (1 - k) + 1.2 + Math.sin(k * Math.PI) * 1.4, z + d / 2 + gap * (1 - k)); }
    if (o.flag) addFlag(this.x + w / 2 - 0.6, this.top, z, s);
    if (o.bar) addBar(this.x, this.top, z, o.bar, o.barSpeed || 1.7);
    return s;
  }
}
const addCoin = (x, y, z) => W.coins.push({ x, y, z, got: false });
function addFlag(x, y, z, s) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  g.add(build([part(G.cyl(0.06, 0.06, 2.4, 8), '#f1e2c4', 0, 1.2, 0), part(G.sph(0.12, 8), '#f5b82e', 0, 2.45, 0), part(G.cyl(0.3, 0.36, 0.16, 10), '#8d9098', 0, 0.08, 0)]));
  const mk = c => { const q = new THREE.PlaneGeometry(1.1, 0.7, 6, 1); q.translate(-0.58, 2, 0); const m = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide })); m.castShadow = true; g.add(m); return m; };
  const f = { x, y, z, s, on: false, m: mk('#b9bec9') }; W.flags.push(f); W.g.add(g);
}
function addBar(x, y, z, len, spd) { // 빙글빙글 도는 통나무
  const m = build([part(G.cap(0.24, len - 0.5), '#d8432f', 0, 0, 0, 0, 0, Math.PI / 2), ...[-0.35, -0.12, 0.12, 0.35].map(k => part(G.cyl(0.255, 0.255, 0.3, 12), '#fff3dc', k * len, 0, 0, 0, 0, Math.PI / 2)), part(G.cyl(0.3, 0.36, 0.95, 12), '#5d626d', 0, -0.05, 0)]);
  m.position.set(x, y + 0.5, z); W.g.add(m); W.bars.push({ x, y, z, len: len / 2, spd, m, a: 0 });
}
function addBall(x, z, y0, y1, per, ph) { // 용암에서 튀어 오르는 불덩이
  const m = new THREE.Group(); m.add(build([part(G.ico(0.5, 1), (a, b, c, i) => i % 9 < 3 ? '#ffe27a' : i % 9 < 6 ? '#ff9a2e' : '#ff5a1c', 0, 0, 0)], matGlow, false)); W.g.add(m);
  W.balls.push({ x, z, y0, y1, per, ph, m });
}
function addEnemy(type, s, dx = 0, dz = 0, o = {}) {
  const sz = o.size || 1, D = { blob: [4, 0.5, 0.95], spike: [4, 0.6, 1.0], crow: [3, 0.45, 0.6], golem: [44, 1.15, 2.6] }[type];
  const a = makeEnemy(type, o.tint), e = { type, a, g: a.group, s, x: s.x + dx, z: s.z + dz, y: s.y + s.hy + (type === 'crow' ? 2 : 0), hp: o.hp || D[0], max: o.hp || D[0], r: D[1] * sz, h: D[2] * sz, size: sz, t: rnd(2), st: 'idle', hurt: 0, stun: 0, dir: 0, kx: 0, kz: 0, guard: o.guard, name: o.name };
  e.hx = e.x; e.hz = e.z; e.hy = e.y; e.g.scale.setScalar(sz); e.g.position.set(e.x, e.y, e.z); W.g.add(e.g); W.enemies.push(e); return e;
}
function addPortal(x, y, z, ry, to, color, title, sub, locked) {
  const m = makePortal(color, locked); m.position.set(x, y, z); m.rotation.y = ry; W.g.add(m);
  const l = makeLabel(title, sub, 1.75); l.position.set(x, y + 5.6, z); W.g.add(l);
  W.portals.push({ x, y, z, to, locked, title });
}
function clouds(n, y0, y1, r0, r1, col = '#ffffff', s = 1) {
  const p = []; for (let i = 0; i < n; i++) { const a = sr(TAU), r = sr(r0, r1), x = Math.sin(a) * r, z = Math.cos(a) * r, y = sr(y0, y1), k = sr(2, 4.5) * s; for (let j = 0; j < 5; j++) p.push(part(G.ico(k * sr(0.5, 1), 2), (X, Y) => Y < -k * 0.2 ? mixCol(col, W.z.hor, 0.55) : col, x + (j - 2) * k * 0.85, y + sr(-0.2, 0.3) * k, z + sr(-0.5, 0.5) * k, 0, 0, 0, 1, 0.68, 1)); }
  const m = build(p, matVC, false); W.g.add(m); W.ups.push(() => { m.rotation.y = W.t * 0.004; }); return m;
}
function mountains(n, r, h, cols, y = -6, zc = -50) {
  for (let i = 0; i < n; i++) { const a = i / n * TAU + sr(0.15), H = h * sr(0.6, 1.25), R = H * sr(0.55, 0.8); W.parts.push(part(new THREE.ConeGeometry(R, H, 7, 4), (x, y2, z, k) => y2 > H * 0.18 ? cols[2] : cols[Math.floor(k / 3) % 2], Math.sin(a) * r, y + H / 2, zc + Math.cos(a) * r * 1.25, 0, sr(3))); }
}
function liquid(o, y) { const m = makeLiquid(o); m.position.y = y; W.g.add(m); W.liquid = m; W.ups.push(() => { m.position.x = Math.round(P.x / 6) * 6; m.position.z = Math.round(P.z / 6) * 6; }); return m; }

// 섬들 주변을 떠다니는 장식 섬
function sideIslands(theme, n, len, fn) {
  for (let i = 0; i < n; i++) { const sg = i % 2 ? 1 : -1, w = sr(4, 8), d = sr(4, 8), x = sg * sr(13, 26), z = -i / n * len - sr(6), y = sr(-5, 5) + W.route[Math.min(W.route.length - 1, Math.floor(i / n * W.route.length))].top * 0.8; platformParts(w, 1, d, theme).forEach(q => W.parts.push(q.translate(x, y - 0.5, z))); fn(W.parts, x, y, z, w, d); }
}

const BUILD = {
  sea() {
    liquid({ a: '#0d5fa8', b: '#2fa7c9', foam: '#e8fbff', amp: 0.45 }, 0);
    clouds(16, 26, 55, 110, 230, '#ffffff', 2.2);
    const ship = makeShip('#e2432f', '#7d4d2a', false, 3.7); W.g.add(ship); W.ship = ship;
    const c = makeCannon(); c.group.position.set(0, 1.4, -3.4); ship.add(c.group); W.cannon = c;
    const p = []; [[-70, -120, 14], [90, -140, 20], [-120, -60, 16]].forEach(([x, z, s]) => { p.push(part(G.sph(s, 14), '#e9d59b', x, -s * 0.72, z, 0, 0, 0, 1.4, 0.8, 1)); for (let i = 0; i < 5; i++) Deco.palm(p, x + sr(-s, s) * 0.7, s * 0.02, z + sr(-s, s) * 0.4, sr(1.4, 2)); Deco.rock(p, x + s * 0.8, 0, z, 6); });
    W.parts.push(...p);
    W.foes = [];
    [[-17, -46, '#7a4fa0'], [15, -58, '#b03a4a'], [-4, -74, '#2f7f74'], [26, -42, '#c07a2a']].forEach(([x, z, sail], i) => { const m = makeShip(sail, '#4a3a3a', true); m.position.set(x, 0, z); m.rotation.y = i % 2 ? 1.2 : -1.2; W.g.add(m); W.foes.push({ m, x, z, ph: i * 1.7, dead: 0 }); });
  },

  village() {
    seed(77);
    const R = 33, P2 = W.parts;
    W.solids.push({ x: 0, y: -1, z: 0, hx: R, hy: 1, hz: R, round: R, dx: 0, dy: 0, dz: 0 });
    // 섬: 모래사장 + 잔디 + 흙길
    P2.push(part(G.cyl(R - 1.5, R - 1.2, 0.6, 72), (x, y, z, i) => y > 0 ? '#74c152' : '#58a03e', 0, -0.3, 0), part(G.cyl(R - 0.6, R + 7, 3.2, 72), '#f0dca3', 0, -1.75, 0));
    const path = (x, z, r) => P2.push(part(G.cyl(r, r, 0.05, 14), ['#dcbf8a', '#d5b67f', '#e2c794'][Math.floor(sr(3))], x, 0.012 + sr(0.012), z, 0, sr(3)));
    P2.push(part(G.cyl(6.4, 6.4, 0.08, 40), '#cbb59a', 0, 0.02, 0)); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i) * 0.9; P2.push(part(G.cyl(0.44, 0.44, 0.06, 7), ['#b9a78f', '#d8c6ab', '#c4b297'][i % 3], Math.sin(a) * r, 0.05, Math.cos(a) * r)); }
    const A = [-56, -28, 0, 28, 56].map(d => d * Math.PI / 180); A.forEach(a => { for (let r = 7; r < 25; r += 1.1) path(Math.sin(a) * r + sr(-0.3, 0.3), -Math.cos(a) * r, sr(0.95, 1.3)); }); for (let r = 7; r < 26; r += 1.1) path(sr(-0.3, 0.3), r, 1.2);
    // 분수
    P2.push(part(G.tor(1.75, 0.28, TAU, 28), '#e5ddcf', 0, 0.42, 0, Math.PI / 2), part(G.cyl(1.7, 1.9, 0.4, 28), '#cfc5b4', 0, 0.2, 0), part(G.cyl(1.55, 1.55, 0.05, 24), '#5cc4ec', 0, 0.45, 0), part(G.cyl(0.2, 0.32, 1.6, 10), '#e5ddcf', 0, 1, 0), part(G.cyl(0.8, 0.3, 0.3, 16), '#e5ddcf', 0, 1.7, 0));
    block(0, 0.7, 0, 3.4, 0.8, 3.4, { wall: false });
    // 집
    [[-14, 4, 1.25, '#fff0d2', '#d9523c'], [14, 4, -1.25, '#e7f0f5', '#3d78b8'], [-10, 16, 2.6, '#ffe3c4', '#e39a2e'], [11, 16, -2.6, '#f3e6f3', '#7d58a8'], [-23, -1, 1.5, '#eaf3dc', '#4b9a5b'], [23, 0, -1.5, '#fff0d2', '#c94f6d']].forEach(([x, z, ry, w, r], i) => { Deco.house(P2, x, 0, z, ry + Math.PI, w, r, 1.08); const side = Math.abs(Math.sin(ry)) > 0.8; block(x, 5.2, z, side ? 4 : 4.6, 5.2, side ? 4.6 : 4.3); });
    // 나무, 꽃, 울타리
    for (let i = 0; i < 26; i++) { const a = sr(TAU), r = sr(20, 29.5), x = Math.sin(a) * r, z = Math.cos(a) * r; if ((Math.abs(x) < 5 && z > 16) || z < -4 && A.some(b => Math.hypot(x - Math.sin(b) * r, z + Math.cos(b) * r) < 4.2) || [[-23, -1], [23, 0], [-10, 16], [11, 16]].some(h => Math.hypot(x - h[0], z - h[1]) < 5)) continue; Deco.tree(P2, x, 0, z, sr(0.95, 1.5)); block(x, 3, z, 0.6, 3, 0.6, { wall: false }); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3; Deco.palm(P2, Math.sin(a) * 32.3, -0.2, Math.cos(a) * 32.3, sr(1, 1.4)); }
    for (let i = 0; i < 90; i++) { const a = sr(TAU), r = sr(7.5, 30), x = Math.sin(a) * r, z = Math.cos(a) * r; if (i % 2) Deco.tuft(P2, x, 0, z); else Deco.flower(P2, x, 0, z, ['#ff7d92', '#ffffff', '#ffb43c', '#b98cff'][i % 4 + (i % 8 > 3 ? 1 : 0)] || '#ffffff'); }
    Deco.fence(P2, -14, 0, 9.5, 0.15, 5); Deco.fence(P2, 14, 0, 9.5, -0.15, 5); Deco.fence(P2, -17.5, 0, -3, 1.4, 4); Deco.fence(P2, 17.5, 0, -3, -1.4, 4);
    for (let i = 0; i < 12; i++) Deco.rock(P2, Math.sin(i * 1.9) * 33.5, -0.6, Math.cos(i * 1.9) * 33.5, sr(0.8, 2));
    // 상점 가판대
    const sx = 6.8, sz = 5.2; P2.push(part(G.rbox(3, 1, 1.1, 0.08), '#a56b3a', sx, 0.5, sz), part(G.box(3.2, 0.12, 1.3), '#d69c5e', sx, 1.04, sz), ...[-1.4, 1.4].map(a => part(G.cyl(0.07, 0.07, 2.7, 6), '#7d4d2a', sx + a, 1.35, sz + 0.5)), ...[0, 1, 2, 3, 4, 5].map(i => part(G.box(0.56, 0.08, 1.9), i % 2 ? '#fff6e2' : '#e2432f', sx - 1.4 + i * 0.56, 2.65, sz - 0.05, 0.25)), part(G.sph(0.18, 8), '#e2432f', sx - 0.9, 1.25, sz), part(G.sph(0.18, 8), '#ffb43c', sx - 0.5, 1.25, sz + 0.1), part(G.rbox(0.4, 0.3, 0.4, 0.05), '#3d78b8', sx + 0.8, 1.25, sz));
    block(sx, 1.1, sz, 3, 1.1, 1.1, { wall: false });
    liquid({ a: '#1277b8', b: '#4fcbd6', foam: '#ffffff', amp: 0.16 }, -1.05); W.water = -0.95;
    clouds(14, 24, 48, 80, 200, '#ffffff', 1.8); mountains(7, 190, 46, ['#7fb2c9', '#73a6c0', '#f3fbff'], -8, 0);
    // 마을 사람들
    const npc = (x, z, ry, col, hat, say, act) => { const h = makeHero(); h.sword.visible = false; h.group.position.set(x, 0, z); h.group.rotation.y = ry; h.group.scale.setScalar(1.02);
      h.torso.add(build([part(G.cyl(0.29, 0.38, 0.62, 14), col, 0, 0.1, 0.01)])); h.head.add(build([part(new THREE.SphereGeometry(0.4, 16, 8, 0, TAU, 0, 1.35), hat, 0, 0.27, 0.02), part(G.cyl(0.6, 0.62, 0.05, 20), hat, 0, 0.38, 0.02)])); W.g.add(h.group); W.npcs.push({ x, z, h, say, act }); };
    npc(-4.6, -3.4, 2.5, '#5aa86a', '#e8c77a', () => !SV.pets.length ? '하늘에서 떨어지다니, 괜찮니? 저 빛나는 문으로 가면 너와 함께할 팻을 만날 수 있단다!' : SV.eagle ? '정말 강철독수리와 친구가 됐구나! 넌 우리 마을의 영웅이야!' : '강철독수리의 둥지 문은 강철 깃털 3개가 있어야 열린단다.');
    npc(4.8, -3.8, -2.4, '#c96a9a', '#f0f0f0', () => '문지기 골렘이 주먹을 내리칠 때는 점프! 땅에 있으면 충격파에 맞아.');
    npc(sx + 0.2, sz + 1.2, 0, '#3d78b8', '#e2432f', () => '어서 와! 동전으로 더 강해질 수 있어.', 'shop');
    const shopL = makeLabel('상점', null, 0.7); shopL.position.set(sx, 3.6, sz); W.g.add(shopL);
    // 문 다섯 개
    const f = SV.feathers, has = SV.pets.length > 0, n = STAGES.filter(s => f[s]).length;
    const at = i => [Math.sin(A[i]) * 26, 0, -Math.cos(A[i]) * 26, -A[i]];
    addPortal(...at(0), 'tutorial', '#4fc3ff', '첫 점프맵', has ? '다른 팻에 도전!' : '팻을 만나러 가자!');
    addPortal(...at(1), 'forest', '#5fe06a', '속삭이는 숲', !has ? '팻이 있어야 해요' : f.forest ? '깃털 획득!' : '강철 깃털 1', !has);
    addPortal(...at(2), 'ice', '#a8e6ff', '얼음 봉우리', !f.forest ? '숲을 먼저 깨요' : f.ice ? '깃털 획득!' : '강철 깃털 2', !f.forest);
    addPortal(...at(3), 'lava', '#ff7a35', '불타는 화산', !f.ice ? '얼음을 먼저 깨요' : f.lava ? '깃털 획득!' : '강철 깃털 3', !f.ice);
    addPortal(...at(4), 'boss', '#d9a6ff', '강철 둥지', n < 3 ? `깃털 ${n}/3` : SV.eagle ? '다시 도전!' : '강철독수리!', n < 3);
    addPortal(0, 0, 27, Math.PI, 'ocean', '#2fd0e0', '깊은 바다', !has ? '팻이 있어야 해요' : '거대 해수 출몰!', !has);
    const next = !has ? 0 : !f.forest ? 1 : !f.ice ? 2 : !f.lava ? 3 : 4, [nx, , nz] = at(next), ar = build([part(G.cone(0.6, 1.1, 4), '#ffd23c', 0, 0, 0, Math.PI), part(G.box(0.4, 0.8, 0.4), '#ffd23c', 0, 0.9, 0)], matGlow, false);
    W.g.add(ar); W.ups.push(() => { ar.position.set(nx, 8.2 + Math.sin(W.t * 4) * 0.35, nz); ar.rotation.y = W.t * 2; });
    W.spawn.set(0, 0.1, 5); W.next = { x: nx, z: nz };
  },

  tutorial() {
    seed(5);
    const c = new Course('wood', 0, 0, 4.5);
    c.add(0, 0, 0, 7, 9);
    c.add(2, 0, 0.3, 4, 3.4, { c: 3 });
    c.add(2.2, 1.5, 0.6, 3.6, 3.2, { arc: 1 });
    c.add(2.4, -2, 0.8, 3.2, 3.2, { c: 1 });
    c.add(2.6, -1.5, 0.8, 3, 3, { arc: 1 });
    c.add(2.4, 2, 0, 5.4, 5.4, { flag: 1, bar: 4.6, barSpeed: 1.5 });
    c.add(3.2, 0, 0.2, 3.2, 3.2, { move: { ax: 'x', amp: 2.4, spd: 1.1 } });
    c.add(3, 0, 0.6, 3, 3, { c: 1 });
    c.add(2.8, 1, 0.9, 2.6, 2.6, { arc: 1 });
    c.add(1.4, 0.5, 0, 2, 2, { bounce: 1 });
    c.add(2.6, 0, 4.6, 5, 4.4, { flag: 1, c: 3 });
    c.add(3, -1.5, -0.4, 2.2, 2.2, { fall: 1 });
    c.add(2.6, 1.5, 0.3, 2.2, 2.2, { fall: 1 });
    c.add(2.6, 0, 0.4, 3, 3, { move: { ax: 'z', amp: 1, spd: 1.2 }, c: 1 });
    c.add(3.6, 0, 0.3, 4.6, 3, { bar: 4, barSpeed: 2, arc: 1 });
    const e = c.add(3, 0, 0.5, 11, 10, { theme: 'grass' }); W.finish = e;
    // 도착 문과 팻들의 자리
    const y = e.top; W.parts.push(...[-3, 3].map(s => part(G.cyl(0.2, 0.24, 4, 10), '#e2432f', s, y + 2, e.z + 4)), ...[...Array(12)].map((_, i) => part(G.box(0.5, 0.8, 0.16), i % 2 ? '#ffffff' : '#14213a', -2.75 + i * 0.5, y + 3.7, e.z + 4)));
    const l = makeLabel('도착!', null, 1.3); l.position.set(0, y + 5.2, e.z + 4); W.g.add(l);
    W.cages = {}; Object.keys(PET_MAKERS).forEach((k, i) => { const x = (i - 1.5) * 2.5, z = e.z - 2.8, b = PET_MAKERS[k](); b.group.position.set(x, y + 0.36, z); b.group.rotation.y = Math.PI; W.g.add(b.group); W.cages[k] = b; W.parts.push(part(G.cyl(0.95, 1.05, 0.36, 20), ['#f5b82e', '#c9d2dc', '#c98a52', '#8fbf6a'][['lion', 'hyena', 'boar', 'weasel'].indexOf(k)], x, y + 0.18, z)); const t = makeLabel(PETS[k].name, PETS[k].rank + ' 등급', 0.5); t.position.set(x, y + 2.1, z); W.g.add(t); W.ups.push(() => b.group.visible && poseBeast(b, W.t + i, 0)); });
    [[-4.6, 3], [4.6, 3], [-4.8, -4], [4.8, -4]].forEach(([a, b]) => Deco.tree(W.parts, e.x + a, y, e.z + b, 0.8));
    sideIslands('grass', 14, 78, (p, x, y2, z, w, d) => { Deco.tree(p, x, y2, z, sr(0.8, 1.3)); Deco.rock(p, x + w * 0.3, y2, z + d * 0.2, 0.7); Deco.tuft(p, x - 1, y2, z + 1); });
    liquid({ a: '#1583c4', b: '#59d0dc', foam: '#ffffff', amp: 0.3 }, -8); clouds(14, 14, 40, 60, 170, '#fff8ee', 1.6);
    W.spawn.set(0, 0.1, 2.5);
  },

  forest() {
    seed(21);
    const c = new Course('grass', 0, 0, 5), t = '#58c04a';
    c.add(0, 0, 0, 8, 10); let s = c.add(2.2, 0, 0.4, 7, 7, { c: 3 }); addEnemy('blob', s);
    c.add(2.6, 2, 0.8, 3.4, 3.4, { arc: 1 }); c.add(2.8, -3, 0.9, 3.2, 3.2, { c: 1 });
    s = c.add(2.6, 1, 0.4, 8, 8, { c: 5 }); addEnemy('blob', s, -2, 0); addEnemy('blob', s, 2, -1, { tint: '#e58a3a' });
    c.add(1.6, 0, 0, 2.2, 2.2, { bounce: 1 }); s = c.add(2.6, 0, 4.6, 6, 6, { flag: 1, c: 3 });
    c.add(3.2, 0, 0, 3.2, 3.2, { move: { ax: 'x', amp: 3, spd: 1.1 } }); c.add(3.2, 0, 0.6, 3.2, 3.2, { move: { ax: 'x', amp: 3, spd: 1.1, ph: 1.6 }, c: 1 });
    s = c.add(3, 0, 0.5, 7.5, 7.5, { c: 3 }); addEnemy('spike', s); addEnemy('crow', s, 0, -2);
    c.add(2.8, -2, 0.9, 2.8, 2.8, { arc: 1 }); c.add(3, 2.5, 0.9, 2.6, 2.6, { fall: 1 }); c.add(3, 1, 0.9, 2.8, 2.8, { arc: 1 });
    s = c.add(2.6, -1, 0.2, 7, 7, { flag: 1, bar: 6, barSpeed: 1.4 });
    c.add(1.6, 0, 0, 2.2, 2.2, { bounce: 1 }); s = c.add(2.8, 0, 4.8, 6, 6, { c: 3 }); addEnemy('crow', s, -2); addEnemy('blob', s, 1);
    c.add(3.6, 0, -0.6, 3.4, 3.4, { move: { ax: 'z', amp: 1, spd: 1 } }); c.add(3.6, 0, 0.6, 4, 4, { flag: 1 });
    s = c.add(2.6, 0, 0.2, 17, 17); addEnemy('golem', s, 0, -3, { guard: 1, hp: 30, tint: '#7f9a62', name: '이끼 골렘' });
    decorate(); sideIslands('leaf', 22, 135, (p, x, y, z, w, d) => { for (let i = 0; i < 3; i++) Deco.tree(p, x + sr(-w, w) * 0.35, y, z + sr(-d, d) * 0.35, sr(1, 2), ['#3b8f42', '#4ca64e', '#2a7038']); for (let i = 0; i < 3; i++) p.push(part(G.cyl(0.08, 0.12, 0.5, 6), '#fff0d6', x + sr(-2, 2), y + 0.2, z + sr(-2, 2)), part(G.sph(0.3, 8), '#e8453c', x + i, y + 0.45, z + 1.5, 0, 0, 0, 1, 0.6, 1)); });
    function decorate() { W.route.forEach((q, i) => { if (q.w < 6 || q.bar || i === W.route.length - 1) return; Deco.tree(W.parts, q.x - q.w / 2 + 0.6, q.top, q.z - q.d / 2 + 0.7, 0.75); for (let k = 0; k < 5; k++) Deco.tuft(W.parts, q.x + sr(-q.w, q.w) * 0.45, q.top, q.z + sr(-q.d, q.d) * 0.45); for (let k = 0; k < 3; k++) Deco.flower(W.parts, q.x + sr(-q.w, q.w) * 0.45, q.top, q.z + sr(-q.d, q.d) * 0.45, ['#ff7d92', '#fff', '#ffb43c'][k]); }); }
    clouds(24, -26, -16, 10, 130, '#eefbe6', 2.4); mountains(12, 120, 50, ['#7cb78c', '#70ab82', '#a5d3a0'], -34, -60);
    W.spawn.set(0, 0.1, 3);
  },

  ice() {
    seed(33);
    const c = new Course('ice', 0, 0, 5), I = { ice: 1 }, blue = '#5bb8ee';
    c.add(0, 0, 0, 8, 10); let s = c.add(2.4, 0, 0.5, 6, 6, { ...I, c: 3 }); addEnemy('blob', s, 0, 0, { tint: blue });
    c.add(2.8, 2.5, 0.8, 3.6, 4.4, { ...I, arc: 1 }); c.add(2.8, -2.5, 0.8, 3.6, 4.4, { ...I, c: 1 });
    c.add(3, 0, 0.7, 3.2, 3.2, { move: { ax: 'y', amp: 1.1, spd: 1.2 } }); s = c.add(3, 0, 1.3, 8, 8, { ...I, flag: 1, c: 3 }); addEnemy('crow', s, -2, -1); addEnemy('crow', s, 2, -2);
    c.add(3.2, -2, 0.5, 2.6, 2.6, { fall: 1 }); c.add(3, 2, 0.5, 2.6, 2.6, { fall: 1 }); c.add(3, 2, 0.5, 2.6, 2.6, { fall: 1, arc: 1 });
    s = c.add(2.8, -2, 0.4, 7, 12, { ...I, bar: 6, barSpeed: 1.6, c: 1 }); addEnemy('spike', s, 0, -4, { tint: '#3f7fc4' });
    c.add(3.2, 0, 0.6, 3.4, 3.4, { flag: 1 });
    c.add(3.4, 0, 0, 3, 3, { move: { ax: 'x', amp: 3.4, spd: 1.35 } }); c.add(3.4, 0, 0.7, 3, 3, { move: { ax: 'x', amp: 3.4, spd: 1.35, ph: 2 }, c: 1 }); c.add(3.4, 0, 0.7, 3, 3, { move: { ax: 'x', amp: 3.4, spd: 1.35, ph: 4 } });
    s = c.add(3, 0, 0.4, 8, 8, { ...I, flag: 1, c: 5 }); addEnemy('blob', s, -2, 0, { tint: blue }); addEnemy('blob', s, 2, 0, { tint: blue }); addEnemy('crow', s, 0, -2);
    c.add(1.5, 0, 0, 2.2, 2.2, { bounce: 1 }); c.add(3, 0, 4.8, 3.4, 3.4, { c: 1 }); c.add(3.6, 3, 0.6, 2.8, 2.8, { arc: 1 }); c.add(3.6, -3, 0.6, 2.8, 2.8, { arc: 1 });
    c.add(3.4, 0, 0.5, 6, 6, { ...I, bar: 5.4, barSpeed: 2, flag: 1 });
    s = c.add(2.8, 0, 0.2, 18, 18); addEnemy('golem', s, 0, -3, { guard: 1, hp: 44, tint: '#86bfe6', name: '얼음 골렘' });
    W.route.forEach((q, i) => { if (q.w < 6 || q.bar || i === W.route.length - 1) return; Deco.pine(W.parts, q.x - q.w / 2 + 0.7, q.top, q.z - q.d / 2 + 0.7, 0.7); Deco.crystal(W.parts, q.x + q.w / 2 - 0.5, q.top, q.z - q.d / 2 + 0.6, 0.6); });
    sideIslands('ice', 22, 160, (p, x, y, z, w, d) => { Deco.pine(p, x - w * 0.2, y, z, sr(1, 1.8)); Deco.pine(p, x + w * 0.2, y, z + d * 0.2, sr(0.8, 1.3)); Deco.crystal(p, x, y, z - d * 0.3, sr(0.8, 1.8)); });
    clouds(24, -28, -17, 10, 140, '#f2f7ff', 2.4); mountains(13, 125, 70, ['#8fb4dd', '#7ea6d4', '#ffffff'], -36, -70);
    const n = 260, sp = new Float32Array(n * 3).map(() => rnd(-20, 20)), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const sn = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff', size: 0.16, transparent: true, opacity: 0.9 })); sn.frustumCulled = false; W.g.add(sn);
    W.ups.push(dt => { for (let i = 0; i < n; i++) { sp[i * 3 + 1] -= dt * (1.5 + i % 3); sp[i * 3] += Math.sin(W.t + i) * dt; if (sp[i * 3 + 1] < -14) sp[i * 3 + 1] = 18; } sg.attributes.position.needsUpdate = true; sn.position.set(P.x, P.y, P.z); });
    W.spawn.set(0, 0.1, 3);
  },

  lava() {
    seed(48);
    const c = new Course('lava', 0, 0, 5), red = '#ff7040';
    c.add(0, 0, 0, 8, 10); c.add(3, 0, 0.4, 3.4, 3.4, { c: 1 }); addBall(0, c.edge - 1.6, -7, 4.5, 2.6, 0);
    c.add(3.2, 1.5, 0.5, 3, 3, { arc: 1 }); c.add(3, -2, 0.5, 2.6, 2.6, { fall: 1 }); let s = c.add(3, 0.5, 0.5, 8, 8, { c: 3 }); addEnemy('blob', s, -2, 0, { tint: red, hp: 6 }); addEnemy('spike', s, 1.5, -1.5, { tint: '#a8322a' });
    addBall(c.x, c.edge - 1.7, -7, 5.5, 2.4, 1); c.add(3.4, 0, 0.4, 3, 3, { flag: 1 }); c.add(3.2, 2.5, 0.8, 2.4, 2.4, { fall: 1 }); c.add(3, -2.5, 0.8, 2.4, 2.4, { fall: 1, arc: 1 }); c.add(3, -2.5, 0.8, 2.4, 2.4, { fall: 1 });
    s = c.add(3, 2.5, 0.4, 7, 7, { bar: 6.2, barSpeed: 2.1, flag: 1 }); addBall(c.x, c.edge - 1.8, -7, 7.5, 2.2, 0.5);
    c.add(3.6, 0, 0.4, 3, 3, { move: { ax: 'x', amp: 3.4, spd: 1.5 } }); c.add(3.4, 0, 0.8, 3, 3, { move: { ax: 'y', amp: 1.2, spd: 1.5 }, c: 1 }); c.add(3.4, 0, 1, 3, 3, { move: { ax: 'x', amp: 3.4, spd: 1.5, ph: 3 } });
    s = c.add(3, 0, 0.3, 9, 9, { flag: 1, c: 5 }); addEnemy('crow', s, -3, 0, { hp: 5 }); addEnemy('crow', s, 3, 0, { hp: 5 }); addEnemy('blob', s, 0, -2, { tint: red, hp: 6 });
    c.add(1.5, 0, 0, 2.1, 2.1, { bounce: 1 }); c.add(3, 0, 4.9, 3, 3, { c: 1 }); addBall(c.x, c.edge - 1.8, -7, 12.5, 2.6, 0); c.add(3.6, 0, 0.3, 2.4, 2.4, { fall: 1 }); addBall(c.x, c.edge - 1.8, -7, 12.8, 2.6, 1.3); c.add(3.6, 0, 0.3, 2.4, 2.4, { fall: 1 });
    c.add(3.4, 0, 0.4, 6, 6, { bar: 5.4, barSpeed: 2.3, flag: 1 });
    s = c.add(3, 0, 0.2, 19, 19); addEnemy('golem', s, 0, -3, { guard: 1, hp: 60, tint: '#6b3c38', name: '용암 골렘' }); addEnemy('crow', s, -5, 2, { hp: 5 });
    W.route.forEach((q, i) => { if (q.w < 7 || q.bar || i === W.route.length - 1) return; Deco.spire(W.parts, q.x - q.w / 2 + 0.7, q.top, q.z - q.d / 2 + 0.7, 0.6); Deco.rock(W.parts, q.x + q.w / 2 - 0.6, q.top, q.z - q.d / 2 + 0.6, 0.8, ['#4a3b44', '#3a2e36']); });
    sideIslands('lava', 22, 150, (p, x, y, z, w) => { Deco.spire(p, x, y - 0.3, z, sr(1, 2.6)); Deco.spire(p, x + w * 0.3, y - 0.3, z + 1, sr(0.7, 1.4)); });
    liquid({ a: '#c4240a', b: '#ff6a14', foam: '#ffd45a', hot: 1, amp: 0.5 }, -6); mountains(11, 115, 75, ['#3a2430', '#2f1d29', '#54303a'], -20, -65);
    const vp = [], vg = []; [[-60, -150, 60], [55, -190, 80]].forEach(([x, z, h]) => { vp.push(part(new THREE.CylinderGeometry(h * 0.16, h * 0.8, h, 9, 4), (a, b, d, k) => ['#3a2430', '#46303a', '#2d1b26'][Math.floor(k / 3) % 3], x, h / 2 - 12, z)); vg.push(part(G.cyl(h * 0.15, h * 0.15, 1, 9), '#ff8a2a', x, h - 11.6, z)); for (let i = 0; i < 4; i++) vg.push(part(G.box(h * 0.03, h * 0.6, 0.6), '#ff5a1c', x + (i - 1.5) * h * 0.13, h * 0.58 - 12, z + h * 0.35 + Math.abs(i - 1.5), -0.56, 0, (i - 1.5) * -0.12)); }); W.parts.push(...vp); W.glow.push(...vg);
    W.ups.push(dt => { if (Math.random() < dt * 22) puff(P.x + rnd(-14, 14), P.y + rnd(-5, 2), P.z + rnd(-20, 6), 1, '#ff9a3a', 0.4, 0.13, 3, -1.2); });
    W.spawn.set(0, 0.1, 3);
  },

  boss() {
    seed(9);
    const R = 18; W.R = R; W.solids.push({ x: 0, y: -1, z: 0, hx: R, hy: 1, hz: R, round: R, dx: 0, dy: 0, dz: 0 });
    const C = ['#8794a8', '#7b889c', '#93a0b4']; for (let r = 0; r < 6; r++) { const n = 6 + r * 6; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, sh = new THREE.Shape(), r0 = r * 3 + 0.05, r1 = r * 3 + 2.95, w = TAU / n - 0.03 / (r + 0.5); sh.absarc(0, 0, r1, a0, a0 + w); sh.absarc(0, 0, r0, a0 + w, a0, true); const q = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false, curveSegments: 5 }); W.parts.push(part(q, C[(i * 7 + r * 3) % 3], 0, -0.13, 0, -Math.PI / 2)); } }
    W.parts.push(part(G.cyl(R, R - 1.5, 1.6, 48), '#4c586b', 0, -0.95, 0), part(G.cone(R - 2, 20, 10), (x, y, z, k) => ['#5d6b7e', '#4d5a6c', '#6b798c'][Math.floor(k / 3) % 3], 0, -11.5, 0, Math.PI), part(G.tor(R, 0.24, TAU, 64), '#f0b437', 0, 0, 0, Math.PI / 2));
    // 둘레의 둥지 가시
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; W.parts.push(part(G.cone(0.6, sr(3, 6), 5), i % 2 ? '#6d5640' : '#8a6e50', Math.sin(a) * (R + 1.3), 0.2, Math.cos(a) * (R + 1.3), Math.cos(a) * 0.7, 0, -Math.sin(a) * 0.7)); }
    W.cannons = [45, 135, 225, 315].map(d => { const a = d * Math.PI / 180, c = makeCannon(true), x = Math.sin(a) * 13, z = Math.cos(a) * 13; c.group.position.set(x, 0, z); c.group.scale.setScalar(1.25); W.g.add(c.group); block(x, 1.2, z, 1.2, 1.2, 1.2, { wall: false }); const l = makeLabel('대포', null, 0.6); l.position.set(x, 2.9, z); W.g.add(l); return { x, z, c, l, cool: 0 }; });
    clouds(30, -34, -18, 10, 150, '#ffd9cf', 2.8); clouds(10, 25, 50, 90, 180, '#e9a7a0', 1.6);
    W.spawn.set(0, 0.1, 9);
  },
};

function loadZone(id) {
  if (W) { scene.remove(W.g); W.g.traverse(o => { if (o.geometry && !o.geometry.shared) o.geometry.dispose(); if (o.material && !o.material.shared) { o.material.map?.dispose(); o.material.dispose(); } }); }
  W = newWorld(id); const z = W.z;
  BUILD[id]();
  if (W.parts.length) { const m = build(W.parts); m.frustumCulled = false; W.g.add(m); W.parts = []; }
  if (W.glow.length) W.g.add(build(W.glow, matGlow, false));
  if (W.coins.length) { const cg = THREE.mergeGeometries([part(G.cyl(0.32, 0.32, 0.09, 18), '#ffc928', 0, 0, 0, Math.PI / 2), part(G.cyl(0.21, 0.21, 0.13, 5), '#fff0a0', 0, 0, 0, Math.PI / 2)]); W.coinMesh = new THREE.InstancedMesh(cg, matVC, W.coins.length); W.coinMesh.castShadow = true; W.coinMesh.frustumCulled = false; W.g.add(W.coinMesh); }
  const sky = makeSky(z); W.g.add(sky); W.ups.push(() => sky.position.copy(camera.position));
  scene.fog = new THREE.Fog(z.hor, z.near, z.far); fogUni.uFog.value.set(z.hor); fogUni.uNear.value = z.near; fogUni.uFar.value = z.far;
  sun.color.set(z.sunCol); sun.intensity = z.light; hemi.color.set(z.sky); hemi.groundColor.set(z.ground); hemi.intensity = z.amb; W.sunDir = V3(...z.sun).normalize(); if (W.sunDir.y < 0.45) { W.sunDir.y = 0.55; W.sunDir.normalize(); }
  setEnv(z);
  scene.add(W.g); Sound.music(z.music);
}
