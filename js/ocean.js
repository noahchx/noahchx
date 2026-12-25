// 깊은 바다: 거대 해수(바다 괴수)와 바다 맵
// 어떤 해수가 나올지는 매번 랜덤! odds 숫자가 클수록 자주 나와요
const SEA = {
  snake:  { odds: 26, hp: 85 },   // 파도뱀
  angler: { odds: 24, hp: 90 },   // 등불아귀
  shark:  { odds: 24, hp: 90 },   // 톱날상어
  turtle: { odds: 18, hp: 110 },  // 섬거북
  dragon: { odds: 8,  hp: 140 },  // 황금해룡 (아주 드물어요)
};
const isSea = id => !!SEA[id];
function pickSea() { // 아직 못 만난 해수는 3배 더 잘 나와요
  const w = Object.keys(SEA).map(k => [k, SEA[k].odds * (SV.pets.includes(k) ? 1 : 3)]); let n = rnd(w.reduce((a, q) => a + q[1], 0));
  for (const [k, v] of w) if ((n -= v) <= 0) return k; return 'snake';
}

// ---------- 해수 그리기 ----------
const seaEye = (s, x, y, z, r, iris = '#ffd23c') => [part(G.sph(r, 12), '#ffffff', s * x, y, z, 0, 0, 0, 0.7, 1, 1), part(G.sph(r * 0.72, 10), iris, s * (x + r * 0.32), y, z - r * 0.2, 0, 0, 0, 0.6, 1, 1), part(G.sph(r * 0.42, 8), '#120f1c', s * (x + r * 0.56), y, z - r * 0.3, 0, 0, 0, 0.6, 1.2, 0.8)];
const teeth = (n, w, y, z, len, up) => [...Array(n)].map((_, i) => { const u = i / (n - 1) * 2 - 1; return part(G.cone(0.028, len, 5), '#fffbe8', u * w, y, z + u * u * w * 1.1, up ? 0 : Math.PI); });

function makeSerpent(o) { // 뱀처럼 긴 해수
  const g = new THREE.Group(), body = pivot(g, 0, 0.72, 0), segs = [], N = 11, R = 0.27;
  for (let i = 0; i < N; i++) {
    const k = i / (N - 1), r = R * (i < 2 ? 0.86 : 1 - Math.pow(Math.max(0, k - 0.35) / 0.65, 1.5) * 0.8), c = o.stripe && i % 2 ? o.stripe : o.col, p = [part(G.sph(r, 14), (x, y) => y < -r * 0.45 ? o.belly : c, 0, 0, 0, 0, 0, 0, 1, 1, 1.25)];
    p.push(part(G.cone(r * 0.5, r * 1.5, 4), o.fin, 0, r * 1.15, 0.02, 0.5, 0, 0, 0.35, 1, 1.2));
    if (i === 2 || i === 6) [-1, 1].forEach(s => p.push(part(G.cone(0.17, 0.6, 4), o.fin, s * (r + 0.2), -0.04, 0.12, 0.5, 0, s * -1.9, 1, 1, 0.25)));
    if (i === N - 1) [-1, 1].forEach(s => p.push(part(G.cone(0.17, 0.6, 4), o.fin, 0, s * 0.2, 0.28, Math.PI / 2 - s * 0.75, 0, 0, 0.3, 1, 1)));
    segs.push(pivot(body, 0, 0, -0.75 + i * 0.27, build(p, o.mat || matVC)));
  }
  const H = 0.33, head = pivot(body, 0, 0.16, -1.08, build([
    part(G.sph(H, 18), o.col, 0, 0.04, 0, 0, 0, 0, 1, 0.8, 1.1), part(G.rbox(0.42, 0.2, 0.52, 0.09), o.col, 0, 0.02, -0.4), part(G.sph(0.035, 6), '#1a1420', 0.1, 0.13, -0.63), part(G.sph(0.035, 6), '#1a1420', -0.1, 0.13, -0.63), ...teeth(7, 0.18, -0.12, -0.62, 0.13),
    ...[-1, 1].flatMap(s => [...seaEye(s, 0.23, 0.17, -0.14, 0.1, o.iris), part(G.box(0.2, 0.06, 0.26), o.fin, s * 0.24, 0.29, -0.14, 0.1, 0, s * 0.4), ...[0, 1, 2].map(i => part(G.cone(0.1, 0.62 - i * 0.08, 4), i % 2 ? o.col : o.fin, s * (0.33 + i * 0.03), 0.2 - i * 0.19, 0.2, 1.2, 0, s * (-0.9 - i * 0.35), 1, 1, 0.3))]), ...(o.head || []),
  ], o.mat || matVC));
  const jaw = pivot(head, 0, -0.1, -0.12, build([part(G.rbox(0.36, 0.1, 0.55, 0.05), o.belly, 0, -0.06, -0.24), part(G.box(0.24, 0.02, 0.4), '#d8455c', 0, 0, -0.22), ...teeth(6, 0.14, 0.02, -0.46, 0.1, true)]));
  return { group: g, body, head, h: 0.72, r: R, sea: true, pose(t, run, bite) {
    const sp = 3 + run * 5; segs.forEach((s, i) => { const a = Math.sin(t * sp - i * 0.75), m = 0.015 + i * 0.022; s.position.x = a * m * (1 + run * 0.5); s.position.y = Math.sin(t * 2.2 - i * 0.6) * 0.045 - Math.max(0, i - 6) * 0.03; s.rotation.y = Math.cos(t * sp - i * 0.75) * 0.25; });
    head.position.y = 0.2 + Math.sin(t * 2.2 + 0.6) * 0.04; head.rotation.set(-bite * 0.35, Math.sin(t * 1.1) * 0.12 * (1 - run), 0); jaw.rotation.x = 0.1 + Math.abs(Math.sin(t * 1.3)) * 0.1 + bite * 0.8; } };
}
function makeBigFish(o) { // 물고기처럼 생긴 해수
  const g = new THREE.Group(), body = pivot(g, 0, 0.78, 0), R = o.r;
  body.add(build([part(G.sph(1, 24), (x, y, z) => y < -0.25 ? o.belly : (o.spot && Math.sin(x * 9 + z * 7) * Math.sin(z * 11 - y * 9) > 0.45 ? o.spot : o.col), 0, 0, 0, 0, 0, 0, R, R * 0.92, o.len), ...o.parts,
    ...[-1, 1].flatMap(s => [...seaEye(s, o.eye[0], o.eye[1], o.eye[2], o.eye[3], o.iris), part(G.box(0.24, 0.07, 0.3), o.fin, s * o.eye[0], o.eye[1] + o.eye[3] * 1.15, o.eye[2], 0.15, 0, s * 0.45), ...[0, 1, 2].map(i => part(G.box(0.02, 0.2 - i * 0.03, 0.03), o.fin, s * (R * 0.97 - i * 0.015), 0, -0.14 + i * 0.09, 0.25))]), part(G.cone(0.24, 0.62, 4), o.fin, 0, R * 0.9 + 0.2, 0.18, 0.55, 0, 0, 0.28, 1, 1)]));
  const jaw = pivot(body, 0, -R * 0.28, -o.len * 0.42, build([part(G.sph(1, 16), o.belly, 0, -0.06, -0.14, 0, 0, 0, R * 0.86, 0.13, o.len * 0.52), part(G.sph(1, 12), '#b92f4d', 0, 0, -0.14, 0, 0, 0, R * 0.72, 0.09, o.len * 0.44), ...teeth(9, R * 0.7, 0.1, -o.len * 0.58, o.tooth, true)]));
  const tail = pivot(body, 0, 0, o.len * 0.8, build([part(G.cone(R * 0.42, 0.6, 8), o.col, 0, 0, 0.15, Math.PI / 2), part(G.cone(0.2, 0.75, 4), o.fin, 0, 0.27, 0.48, 0.75, 0, 0, 0.25, 1, 1), part(G.cone(0.2, 0.62, 4), o.fin, 0, -0.22, 0.46, Math.PI - 0.75, 0, 0, 0.25, 1, 1)]));
  const fins = [-1, 1].map(s => Object.assign(pivot(body, s * R * 0.85, -0.12, 0, build([part(G.cone(0.2, 0.75, 4), o.fin, s * 0.28, -0.05, 0.12, 0.5, 0, s * -1.95, 1, 1, 0.22)])), { s })); if (o.glow) body.add(build(o.glow, matGlow, false));
  return { group: g, body, head: jaw, h: 0.78, r: R * 0.92, sea: true, pose(t, run, bite) { const w = t * (4 + run * 7); tail.rotation.y = Math.sin(w) * (0.3 + run * 0.25); body.rotation.set(-bite * 0.25, Math.sin(w + 1) * 0.07, 0); body.position.y = 0.78 + Math.sin(t * 2.2) * 0.05; fins.forEach(f => { f.rotation.z = f.s * Math.sin(t * 3) * 0.25; }); jaw.rotation.x = 0.2 + Math.abs(Math.sin(t * 1.2)) * 0.12 + bite * 0.6; } };
}
function makeIslandTurtle() { // 등에 작은 섬이 있는 거북
  const g = new THREE.Group(), body = pivot(g, 0, 0.52, 0), SK = '#4d9a8c', p = [part(new THREE.SphereGeometry(0.62, 18, 10, 0, TAU, 0, Math.PI / 2), (x, y, z, i) => ['#8a6b42', '#7a5c38', '#9a7a4e'][Math.floor(i / 6) % 3], 0, 0, 0, 0, 0, 0, 1, 0.72, 1.2), part(G.cyl(0.66, 0.56, 0.16, 18), '#e8d6a0', 0, -0.03, 0, 0, 0, 0, 1, 1, 1.2), part(new THREE.SphereGeometry(0.4, 14, 6, 0, TAU, 0, 1.2), '#74c152', 0, 0.16, 0.26, 0, 0, 0, 1, 0.8, 1)];
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; p.push(part(G.cone(0.08, 0.2, 5), '#f0e2b4', Math.sin(a) * 0.62, 0.05, Math.cos(a) * 0.74, Math.cos(a) * 1.3, 0, -Math.sin(a) * 1.3)); }
  Deco.palm(p, 0.1, 0.4, 0.42, 0.2); Deco.rock(p, -0.2, 0.42, 0.34, 0.16); body.add(build(p));
  const head = pivot(body, 0, 0.06, -0.72, build([part(G.cap(0.15, 0.2), SK, 0, 0.02, -0.05, -1.1), part(G.sph(0.25, 16), SK, 0, 0.14, -0.32, 0, 0, 0, 1, 0.9, 1.1), part(G.cone(0.13, 0.24, 6), '#e8c56a', 0, 0.07, -0.6, -Math.PI / 2 - 0.25), part(G.cone(0.07, 0.26, 5), '#e8c56a', 0, 0.38, -0.36, -0.4), ...[-1, 1].flatMap(s => [...seaEye(s, 0.18, 0.2, -0.44, 0.075, '#7be0ff'), part(G.box(0.15, 0.05, 0.18), '#2f6f66', s * 0.18, 0.29, -0.44, 0, 0, s * 0.35)])]));
  const fl = [[-1, -0.45], [1, -0.45], [-1, 0.55], [1, 0.55]].map(([s, z], i) => Object.assign(pivot(body, s * 0.52, -0.06, z, build([part(G.sph(1, 12), SK, s * 0.3, -0.03, 0.05, 0, s * -0.4, 0, i < 2 ? 0.44 : 0.3, 0.07, 0.19)])), { s, i }));
  return { group: g, body, head, h: 0.52, r: 0.46, sea: true, pose(t, run, bite) { body.position.y = 0.52 + Math.sin(t * 1.8) * 0.04; fl.forEach(f => { f.rotation.z = f.s * Math.sin(t * (2.5 + run * 5) + (f.i > 1 ? 1.5 : 0)) * 0.4; }); head.rotation.set(Math.sin(t * 1.4) * 0.06 - bite * 0.4, Math.sin(t * 0.8) * 0.2 * (1 - run), 0); } };
}
const SEA_MAKERS = {
  snake: () => makeSerpent({ col: '#2fb3b0', stripe: '#1c7f9a', belly: '#f3f0cf', fin: '#ff7a4a', iris: '#ffe14a' }),
  dragon: () => { const m = makeSerpent({ col: '#f2b62c', stripe: '#e39a18', belly: '#fff3c4', fin: '#e0452e', iris: '#6fe3ff', head: [-1, 1].flatMap(s => [part(G.cone(0.06, 0.6, 7), '#fff6de', s * 0.17, 0.5, 0.12, 0.65, 0, s * -0.3), part(G.cone(0.04, 0.26, 6), '#fff6de', s * 0.27, 0.5, 0.2, 0.5, 0, s * -0.95), part(G.cap(0.018, 0.65), '#e0452e', s * 0.36, -0.02, -0.5, 0.5, 0, s * 1.15)]) }); return m; },
  angler: () => makeBigFish({ r: 0.52, len: 0.72, col: '#5a3d8f', belly: '#b79ad6', spot: '#7b59b8', fin: '#33205e', iris: '#8dff9a', eye: [0.38, 0.24, -0.38, 0.11], tooth: 0.24, parts: [...[0, 1, 2, 3, 4].map(i => part(G.cap(0.03, 0.14, 6), '#33205e', 0, 0.5 + Math.sin(i * 0.65) * 0.36, -0.12 - i * 0.16, -0.5 - i * 0.35)), ...teeth(8, 0.36, -0.06, -0.62, 0.17)], glow: [part(G.sph(0.13, 12), '#d8ff7a', 0, 0.68, -0.92)] }),
  shark: () => makeBigFish({ r: 0.4, len: 0.95, col: '#5c7f9e', belly: '#eef5f8', fin: '#38546e', iris: '#ff5a3c', eye: [0.3, 0.13, -0.5, 0.07], tooth: 0.14, parts: [part(G.box(0.17, 0.06, 0.85), '#d5dfe6', 0, 0.06, -1.28), ...[...Array(8)].flatMap((_, i) => [-1, 1].map(s => part(G.cone(0.045, 0.15, 4), '#ffffff', s * 0.12, 0.06, -0.96 - i * 0.095, 0, 0, s * -Math.PI / 2))), part(G.cone(0.05, 0.16, 4), '#fff', 0, 0.06, -1.76, -Math.PI / 2), ...[-1, 1].map(s => part(G.box(0.02, 0.03, 0.5), '#ff8a3c', s * 0.375, 0.14, 0.1))] }),
  turtle: makeIslandTurtle,
};
const seaRingGeo = new THREE.TorusGeometry(0.62, 0.07, 8, 28); seaRingGeo.shared = true;
const seaRingMat = new THREE.MeshBasicMaterial({ color: '#9fe8ff', transparent: true, opacity: 0.75 }); seaRingMat.shared = true;
function makeSeaPet(id) { // 땅에서는 물방울 고리를 타고 떠다녀요
  const m = SEA_MAKERS[id](); m.rings = [0, 1].map(() => { const r = new THREE.Mesh(seaRingGeo, seaRingMat); r.rotation.x = Math.PI / 2; m.group.add(r); return r; });
  const pose = m.pose; m.pose = (t, run, bite) => { pose(t, run, bite); m.rings.forEach((r, i) => { r.position.y = 0.12 + i * 0.12; r.scale.setScalar(0.8 + Math.sin(t * 5 + i * 2) * 0.12 - i * 0.2); }); }; return m;
}

// ---------- 바다 맵 ----------
THEMES.sand = { top: ['#f3dfa2', '#ecd594', '#f8e8b4'], side: '#dcc07c', rock: ['#c9a466', '#b99258', '#d6b578'] };
THEMES.coral = { top: ['#ff9d8a', '#ff8f7d', '#ffae9c'], side: '#e8705f', rock: ['#c95a63', '#b54b57', '#da6c70'] };
ZONES.ocean = { name: '깊은 바다', music: 'ocean', kill: -2.5, top: '#1f6fc4', hor: '#c4ecf0', near: 55, far: 230, sun: [0.55, 0.5, 0.4], sunCol: '#fff0c4', light: 3.0, sky: '#d2f0ff', ground: '#3f8fa8', amb: 1.5 };
const OCEAN_X = 75, OCEAN_Z0 = 45, OCEAN_Z1 = -235;
const coral = (p, x, y, z, s, c) => { for (let i = 0; i < 6; i++) { const a = i * 1.1, h = sr(0.7, 1.5) * s; p.push(part(G.cap(0.1 * s, h, 6), c, x + Math.sin(a) * 0.25 * s, y + h / 2, z + Math.cos(a) * 0.25 * s, Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4), part(G.sph(0.16 * s, 7), mixCol(c, '#ffffff', 0.3), x + Math.sin(a) * 0.55 * s, y + h, z + Math.cos(a) * 0.55 * s)); } };
BUILD.ocean = () => {
  seed(61); W.water = 0; liquid({ a: '#07508f', b: '#1f97b8', foam: '#e8fbff', amp: 0.28 }, -0.1);
  const c = new Course('wood', 0, 1.2, 6), bob = ph => ({ move: { ax: 'y', amp: 0.28, spd: 1.3, ph } });
  c.add(0, 0, 0, 10, 11, { theme: 'sand' });
  c.add(2.4, 0, 0, 3.6, 3.6, { ...bob(0), c: 1 }); c.add(2.8, 2, 0.1, 3.4, 3.4, { ...bob(1), arc: 1 }); c.add(2.8, -2.5, 0.1, 3.4, 3.4, bob(2));
  let s = c.add(2.8, 0.5, 0.3, 7.5, 7.5, { theme: 'coral', c: 3 }); addEnemy('spike', s, 0, 0, { tint: '#d8508f' });
  c.add(3, 0, 0.2, 3, 3, { move: { ax: 'x', amp: 3.2, spd: 1.1 } }); c.add(3.2, 0, 0.3, 3, 3, { move: { ax: 'x', amp: 3.2, spd: 1.1, ph: 2 }, c: 1 });
  s = c.add(3, 0, 0.4, 8, 12, { flag: 1, c: 5 }); addEnemy('blob', s, -2, -2, { tint: '#35b6d6' }); addEnemy('crow', s, 1, -3); const wreck = s; // 난파선 갑판
  c.add(3, 2.5, 0.4, 2.6, 2.6, { fall: 1 }); c.add(2.8, -2.5, 0.3, 2.6, 2.6, { fall: 1, arc: 1 }); c.add(2.8, -2, 0.3, 3, 3, { ...bob(0), c: 1 });
  s = c.add(2.8, 1.5, 0.2, 7, 7, { theme: 'coral', bar: 6, barSpeed: 1.6 });
  c.add(1.5, 0, 0, 2.2, 2.2, { bounce: 1 }); c.add(3, 0, 4.7, 4, 4, { theme: 'sand', c: 3 }); c.add(3.2, 1.5, -1.6, 3, 3, { move: { ax: 'z', amp: 0.9, spd: 1.1 } });
  c.add(3.2, -1, -1.8, 5, 5, { theme: 'sand', flag: 1, c: 3 }); const a = c.add(3, 0, -0.9, 19, 19, { theme: 'sand' }); W.arena = a;
  const p = W.parts; Deco.palm(p, -4.5, 1.2, -4.2, 1.15); Deco.rock(p, 4.2, 1.2, -4, 0.9); coral(p, 4.2, 1.2, 0.5, 0.7, '#ff6f7d');
  W.route.forEach((q, i) => { if (q.theme === 'coral') { coral(p, q.x - q.w / 2 + 0.7, q.top, q.z - q.d / 2 + 0.7, 0.9, '#b45ad0'); coral(p, q.x + q.w / 2 - 0.7, q.top, q.z + q.d / 2 - 0.7, 0.7, '#ffb43c'); } });
  // 난파선 장식
  { const { x, z, top: y } = wreck; p.push(part(G.cyl(0.24, 0.32, 9, 10), '#6b4527', x - 3, y + 4, z + 1, 0.05, 0, 0.16), part(G.cyl(0.12, 0.12, 5, 8), '#6b4527', x - 3.6, y + 6.3, z + 1, 0, 0, Math.PI / 2 + 0.16)); for (let i = 0; i < 6; i++) [-1, 1].forEach(k => p.push(part(G.box(0.24, 2.6 - (i % 3) * 0.6, 0.45), '#5e3b22', x + k * 4.15, y - 0.4, z - 5 + i * 2, 0, 0, k * -0.18))); p.push(part(G.rbox(1.2, 0.8, 0.8, 0.12), '#a56b3a', x + 2.8, y + 0.4, z + 4.4), part(G.box(1.24, 0.12, 0.84), '#f5b82e', x + 2.8, y + 0.55, z + 4.4), part(G.cyl(0.4, 0.4, 0.9, 12), '#8d5c36', x - 2.6, y + 0.45, z + 4.3)); }
  [[-8, -8], [8, -8], [-8, 8], [8, 8]].forEach(([x, z], i) => { p.push(part(G.cyl(0.35, 0.55, 1.3, 8), '#b8a184', a.x + x, a.top + 0.5, a.z + z), part(G.sph(0.5, 10), '#7be0ff', a.x + x, a.top + 1.45, a.z + z)); coral(p, a.x + x * 0.86, a.top, a.z + z * 0.98, 0.6, ['#ff6f7d', '#b45ad0', '#ffb43c', '#ff6f7d'][i]); });
  // 보물섬: 해수를 타고 바다를 달려야 갈 수 있어요
  [[-34, -20, 6], [38, -48, 7], [-42, -85, 8], [36, -118, 6], [-30, -150, 6], [48, -170, 8], [0, -212, 8], [-58, -45, 5]].forEach(([x, z, r], i) => {
    p.push(part(G.cyl(r * 0.8, r * 1.5, 3, 20), '#f3dfa2', x, -0.7, z), part(G.cyl(r * 0.55, r * 0.7, 0.4, 16), '#74c152', x, 0.95, z)); W.solids.push({ x, y: 0.15, z, hx: r * 0.8, hy: 0.85, hz: r * 0.8, dx: 0, dy: 0, dz: 0 });
    Deco.palm(p, x + r * 0.3, 1, z, sr(1.3, 1.9)); Deco.palm(p, x - r * 0.35, 1, z + r * 0.2, sr(1, 1.5)); Deco.rock(p, x, 0.9, z - r * 0.5, sr(1, 1.8)); for (let k = 0; k < 8; k++) addCoin(x + Math.sin(k * 0.785) * r * 0.42, 2, z + Math.cos(k * 0.785) * r * 0.42); });
  for (let i = 0; i < 26; i++) { const sg = i % 2 ? 1 : -1, x = sg * sr(13, 68), z = -sr(0, 220); if (Math.abs(x) > 14) { Deco.rock(p, x, -0.6, z, sr(2, 4.5), ['#6f8792', '#5e7682', '#839aa4']); } }
  clouds(16, 26, 55, 90, 210, '#ffffff', 2.1);
  W.sea = { next: 3.5, ph: 0, id: pickSea(), done: false }; W.spawn.set(0, 1.3, 3);
};

// ---------- 갑자기 튀어 오르는 해수 ----------
function splash(x, z, n = 40, big = 1) { puff(x, 0.3, z, n, ['#ffffff', '#bfeaf5', '#7fd0e6'], 9 * big, 0.34 * big, 1.1); ring(x, 0.1, z, 7 * big, '#e8fbff', 0.8); }
function removeModel(m) { W.g.remove(m.group); m.group.traverse(o => { if (o.geometry && !o.geometry.shared) o.geometry.dispose(); }); }
function updOcean(dt) {
  const S = W.sea; if (!S) return;
  if (P.x > OCEAN_X || P.x < -OCEAN_X || P.z > OCEAN_Z0 || P.z < OCEAN_Z1) { P.x = clamp(P.x, -OCEAN_X, OCEAN_X); P.z = clamp(P.z, OCEAN_Z1, OCEAN_Z0); say('물살이 너무 세서 더는 못 가요!', 1); }
  if (S.jump) { const j = S.jump; j.t += dt; const u = j.t / j.T, y = -5 * j.s / 6 + (j.H + 5 * j.s / 6) * 4 * u * (1 - u), vy = (1 - 2 * u); j.m.group.position.set(j.x + j.dx * j.t, y, j.z + j.dz * j.t); j.m.group.rotation.set(vy * 0.95, Math.atan2(-j.dx, -j.dz), 0, 'YXZ'); j.m.pose(W.t, 1, u > 0.3 && u < 0.6 ? 1 : 0);
    if (!j.a && y > 0) { j.a = 1; splash(j.m.group.position.x, j.m.group.position.z, 50, 1.5); Sound.play('splash'); Sound.play('roar'); shake = Math.max(shake, 0.35); }
    if (!j.b && u > 0.45) { j.b = 1; if (j.shoot && P.ground && mode === 'play') { Sound.play('warn'); dropWater(j.m.group.position, P.x, P.y, P.z, 1.25); } }
    if (!j.c && u > 0.6 && y < 0) { j.c = 1; splash(j.m.group.position.x, j.m.group.position.z, 50, 1.6); Sound.play('splash'); } if (u >= 1) { removeModel(j.m); S.jump = null; S.next = rnd(5, 10); } }
  else if (!boss && (S.next -= dt) <= 0) { const id = pickSea(), m = SEA_MAKERS[id](), s = rnd(5, 8.5), sg = Math.random() < 0.5 ? -1 : 1, across = Math.random() < 0.35; m.group.scale.setScalar(s); W.g.add(m.group); const T = rnd(2.6, 3.2), v = across ? 9 : 7, x = across ? P.x - sg * v * T / 2 : P.x + sg * rnd(15, 22), z = P.z - (across ? rnd(24, 32) : rnd(8, 16)); S.jump = { m, s, t: 0, T, H: rnd(6, 10), x, z, dx: across ? sg * v : sg * -1.5, dz: across ? 0 : -v, shoot: Math.random() < 0.6 }; if (!S.told) { S.told = 1; say('저게 거대 해수다! 물 폭탄의 빨간 원을 피해요!', 3.5); } }
  if (!S.done && !boss && mode === 'play' && P.ground === W.arena) startSeaBoss();
}
function dropWater(from, x, y, z, T) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), new THREE.MeshStandardMaterial({ color: '#4fc3e8', roughness: 0.15, transparent: true, opacity: 0.9, emissive: '#1a6f96' })); W.g.add(m); const r = warnDisc(1.5); r.position.set(x, y + 0.07, z); strikes.push({ m, r, x, z, y, t: 0, T, sx: from.x, sy: from.y, sz: from.z, water: true }); }

// ---------- 해수와의 대결 ----------
function startSeaBoss() {
  const id = W.sea.id, m = SEA_MAKERS[id](), a = W.arena; if (W.sea.jump) { removeModel(W.sea.jump.m); W.sea.jump = null; } m.group.scale.setScalar(4.4); W.g.add(m.group);
  boss = { kind: 'sea', id, m, e: { group: m.group }, x: a.x, z: a.z - 16, y: -6, r: 2.4, hp: SEA[id].hp, max: SEA[id].hp, down: 0, st: 'rise', t: 0, a: Math.PI, n: 0, face: Math.PI, hurt: 0, pitch: 0, bite: 0, waves: [] };
  big(PETS[id].name, id === 'dragon' ? '아주 드문 해수가 나타났다!' : '거대 해수가 나타났다!', 2.8); goal('머리를 내리찍은 뒤 뻗어 있을 때 공격하세요!'); Sound.play('roar'); shake = 0.8; splash(boss.x, boss.z, 60, 2); W.preBoss = P.check.clone(); P.check.set(a.x, a.top, a.z + 6);
}
function endSeaBoss() { if (!boss) return; if (boss.disc) W.g.remove(boss.disc); boss.waves.forEach(w => W.g.remove(w.m)); strikes.forEach(s => { W.g.remove(s.m); W.g.remove(s.r); }); strikes = []; removeModel(boss.m); boss = null; barOff(); }
function updSeaBoss(dt) {
  const b = boss, a = W.arena, hard = b.hp < b.max / 2, R = 15.5; b.t += dt; b.hurt = Math.max(0, b.hurt - dt * 5); barOn(PETS[b.id].name, b.hp / b.max); let face = Math.atan2(-(P.x - b.x), -(P.z - b.z)), pitch = 0.42, run = 0.4, bite = 0; const ax = P.x - a.x, az = P.z - a.z;
  if (b.st === 'rise') { b.y = lerp(-6, -0.6, clamp(b.t / 1.4, 0, 1)); bite = 1; if (b.t > 2) bossTo('swim'); }
  else if (b.st === 'swim') { b.a += dt * (hard ? 0.75 : 0.55); b.x = damp(b.x, a.x + Math.sin(b.a) * R, 2.4, dt); b.z = damp(b.z, a.z + Math.cos(b.a) * R, 2.4, dt); b.y = damp(b.y, -0.6 + Math.sin(b.t * 2) * 0.4, 3, dt); run = 1; if (Math.random() < dt * 20) puff(b.x + rnd(-2, 2), 0.2, b.z + rnd(-2, 2), 1, '#ffffff', 4, 0.3, 0.7);
    if (b.t > (hard ? 1.3 : 1.9)) { const k = b.n++ % 4; if (k === 0) { bossTo('spit'); b.k = 0; } else if (k === 2) { bossTo('wave'); Sound.play('warn'); say('큰 파도다! 점프로 넘어요!', 1.8); } else { bossTo('mark'); b.disc = warnDisc(3.3); Sound.play('roar'); } } }
  else if (b.st === 'spit') { bite = Math.sin(b.t * 14) > 0 ? 1 : 0.3; pitch = 0.6; const n = hard ? 6 : 4; if (b.t > 0.4 + b.k * 0.32 && b.k < n) { const o = b.k++ ? 2.6 : 0; Sound.play('jump2'); dropWater({ x: b.x, y: b.y + 5, z: b.z }, clamp(P.x + rnd(-o, o), a.x - 9, a.x + 9), a.top, clamp(P.z + rnd(-o, o), a.z - 9, a.z + 9), 1.05); } if (b.t > 0.9 + n * 0.32) bossTo('swim'); }
  else if (b.st === 'wave') { pitch = b.t < 0.7 ? 0.95 : -0.1; if (b.t > 0.75 && !b.w) { b.w = 1; Sound.play('boom'); shake = 0.7; splash(b.x, b.z, 60, 2); const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 72), new THREE.MeshStandardMaterial({ color: '#8fe3f7', transparent: true, opacity: 0.9, roughness: 0.2, emissive: '#2a86a8' })); m.rotation.x = Math.PI / 2; m.position.set(b.x, a.top + 0.1, b.z); W.g.add(m); b.waves.push({ m, x: b.x, z: b.z, r: 1, hit: 0 }); } if (b.t > 2.4) { b.w = 0; bossTo('swim'); } }
  else if (b.st === 'mark') { const T = hard ? 1.1 : 1.4; if (b.t < T - 0.35) { b.mx = a.x + clamp(ax, -7, 7); b.mz = a.z + clamp(az, -7, 7); } b.disc.position.set(b.mx, a.top + 0.08, b.mz); b.disc.fill.scale.setScalar(clamp(b.t / T, 0.05, 1)); pitch = 0.9; bite = 1; b.y = damp(b.y, 0.6, 3, dt); if (b.t > T) { b.f = [b.x, b.y, b.z]; bossTo('lunge'); Sound.play('dash'); } }
  else if (b.st === 'lunge') { const u = clamp(b.t / 0.5, 0, 1); b.x = lerp(b.f[0], b.mx, u); b.z = lerp(b.f[2], b.mz, u); b.y = lerp(b.f[1], a.top - 0.6, u) + Math.sin(u * Math.PI) * 4.5; pitch = 0.8 - u * 1.4; bite = 1; face = b.face; if (u >= 1) { W.g.remove(b.disc); b.disc = null; shake = 1; Sound.play('boom'); ring(b.x, a.top, b.z, 5, '#e8fbff', 0.45); puff(b.x, a.top + 0.3, b.z, 40, ['#f3dfa2', '#fff', '#9fe3f5'], 11, 0.28); if (Math.hypot(P.x - b.x, P.z - b.z) < 3.4 && P.y < a.top + 2.6) hurt(1, b.x, b.z); bossTo('down'); b.down = 4.2; say('뻗었다! 지금 공격!', 1.6); } }
  else if (b.st === 'down') { b.down -= dt; face = b.face; pitch = -0.02; run = 0; b.y = a.top - 0.9; if (Math.random() < dt * 9) puff(b.x + rnd(-1.5, 1.5), b.y + 5, b.z + rnd(-1.5, 1.5), 1, '#ffe14a', 1.5, 0.14, 0.5, 0); if (b.down <= 0) { b.down = 0; b.a = Math.atan2(b.x - a.x, b.z - a.z) || Math.PI; const l = Math.hypot(P.x - b.x, P.z - b.z) || 1; if (l < 5) { P.vx += (P.x - b.x) / l * 9; P.vz += (P.z - b.z) / l * 9; P.vy = 6; P.ground = null; P.knock = 0.25; } b.f = [b.x, b.y, b.z]; bossTo('back'); Sound.play('roar'); } }
  else if (b.st === 'back') { const u = clamp(b.t / 0.8, 0, 1); b.x = lerp(b.f[0], a.x + Math.sin(b.a) * R, u); b.z = lerp(b.f[2], a.z + Math.cos(b.a) * R, u); b.y = lerp(b.f[1], -1, u) + Math.sin(u * Math.PI) * 4; face = b.a + Math.PI; pitch = 0.6 - u * 1.3; if (u >= 1) { splash(b.x, b.z, 45, 1.7); Sound.play('splash'); bossTo('swim'); } }
  b.waves = b.waves.filter(w => { w.r += dt * 13; w.m.scale.set(w.r, w.r, 7 + Math.sin(w.r) * 2); const d = Math.hypot(P.x - w.x, P.z - w.z); if (!w.hit && Math.abs(d - w.r) < 0.7 && P.y < a.top + 0.65 && P.y > a.top - 0.5) { w.hit = 1; hurt(1, w.x, w.z); } if (w.r > 30) { W.g.remove(w.m); w.m.geometry.dispose(); return false; } return true; });
  b.face += angDiff(b.face, face) * (1 - Math.exp(-6 * dt)); b.pitch = damp(b.pitch, pitch, 8, dt); b.bite = damp(b.bite, bite, 10, dt);
  const g = b.m.group; g.position.set(b.x, b.y, b.z); g.rotation.set(b.pitch, b.face, b.hurt * 0.1, 'YXZ'); g.scale.setScalar(4.4 * (1 + Math.sin(b.hurt * Math.PI) * 0.06)); b.m.pose(W.t * 0.7, run, b.bite); updStrikes(dt);
}
function winSea() {
  const id = boss.id, d = PETS[id], isNew = !SV.pets.includes(id), bx = boss.x, bz = boss.z, a = W.arena; mode = 'cut'; W.sea.done = true; endSeaBoss(); if (isNew) SV.pets.push(id); SV.coins += isNew ? 50 : 80; P.hp = maxHp(); setPet(id); save(); hud(); goal(''); Sound.play('win'); splash(bx, bz, 60, 1.6); big('이겼다!', '', 1.4);
  P.vx = P.vz = P.vy = 0; P.y = a.top; P.x = clamp(P.x, a.x - 6, a.x + 6); P.z = clamp(P.z, a.z - 6, a.z + 6); P.face = Math.PI; pet.x = P.x + 2.2; pet.z = P.z; pet.y = P.y;
  cutscene = { t: 0, f: (k, dt) => { P.t += dt; P.run = 0; pet.foe = null; pet.x = P.x + 2.2; pet.z = P.z - 0.2; pet.y = a.top; pet.m.group.scale.setScalar(1.25); pet.m.pose(P.t, 0, 0); pet.g.position.set(pet.x, pet.y, pet.z); pet.g.rotation.set(0, Math.PI - 0.3, 0); const q = 0.2 + Math.sin(k * 0.4) * 0.25; camera.position.set(P.x + 1 + Math.sin(q) * 7.5, P.y + 2.6, P.z + Math.cos(q) * 7.5); camera.lookAt(P.x + 1, P.y - 1.1, P.z); if (Math.random() < dt * 4) puff(P.x + rnd(-4, 4), P.y + 4, P.z + rnd(-3, 2), 14, ['#ff5a6e', '#ffd23c', '#4fc3ff', '#fff'], 6, 0.15, 1.4, 6); } };
  setTimeout(() => showGet(d.rank, isNew ? '새로운 해수!' : '또 만났네요! 동전 +80', d, '바로 타 보기!', () => { cutscene = null; mode = 'play'; P.mount = true; P.face = 0; lastDrag = -9; cam.yaw = 0; updCam(0, true); hud(); goal('해수를 타면 물 위를 달릴 수 있어요. 보물섬을 찾아보세요!'); }), 1500);
}
