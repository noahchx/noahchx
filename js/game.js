// 게임 진행: 조작, 점프, 싸움, 카메라, 이야기 장면
const $ = id => document.getElementById(id);
const TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window && !matchMedia('(pointer: fine)').matches;
document.body.classList.toggle('touch', TOUCH);

// ---------- 저장 ----------
const KEY = 'steel-eagle-v1', VERSION = 6;
const fresh = () => ({ pets: [], pet: null, coins: 0, up: { heart: 0, sword: 0, boots: 0 }, feathers: {}, eagle: false, best: null, started: false, sound: true });
let SV = fresh();
try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) SV = { ...fresh(), ...d, up: { ...fresh().up, ...d.up } }; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SV)); } catch (e) {} };

// ---------- 화면 준비 ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.92;
let dpr = Math.min(devicePixelRatio || 1, TOUCH ? 1.6 : 2);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, 0.1, 900);
const hemi = new THREE.HemisphereLight('#fff', '#888', 1.4), sun = new THREE.DirectionalLight('#fff', 3);
sun.castShadow = true; sun.shadow.mapSize.set(TOUCH ? 1024 : 2048, TOUCH ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 120 });
scene.add(hemi, sun, sun.target);
const pmrem = new THREE.PMREMGenerator(renderer); let envRT = null;
function setEnv(z) { // 강철에 하늘이 비쳐 보이게
  const s = new THREE.Scene(), sky = makeSky(z); sky.scale.setScalar(0.2); s.add(sky);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(60, 20), new THREE.MeshBasicMaterial({ color: z.ground })); fl.rotation.x = -Math.PI / 2; fl.position.y = -8; s.add(fl);
  const rt = pmrem.fromScene(s, 0.02); matSteel.envMap = rt.texture; matSteel.needsUpdate = true; envRT?.dispose(); envRT = rt; sky.geometry.dispose(); sky.material.dispose(); fl.geometry.dispose(); fl.material.dispose();
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 68 : 58; camera.updateProjectionMatrix(); }
addEventListener('resize', resize);

// ---------- 반짝이 알갱이 ----------
const PN = 260, puffs = [], puffMesh = new THREE.InstancedMesh(G.ico(1), new THREE.MeshBasicMaterial(), PN);
puffMesh.frustumCulled = false; scene.add(puffMesh); let puffI = 0; const dummy = new THREE.Object3D(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
for (let i = 0; i < PN; i++) { puffs.push({ life: 0 }); puffMesh.setMatrixAt(i, zero); puffMesh.setColorAt(i, new THREE.Color('#fff')); }
function puff(x, y, z, n, col, spd = 4, size = 0.16, life = 0.6, grav = 9) {
  for (let i = 0; i < n; i++) { const p = puffs[puffI], a = rnd(TAU), u = rnd(-0.3, 1); Object.assign(p, { x, y, z, vx: Math.cos(a) * spd * rnd(0.3, 1), vy: u * spd, vz: Math.sin(a) * spd * rnd(0.3, 1), s: size * rnd(0.6, 1.4), life, max: life, grav }); puffMesh.setColorAt(puffI, _c.set(Array.isArray(col) ? col[i % col.length] : col)); puffI = (puffI + 1) % PN; }
  puffMesh.instanceColor.needsUpdate = true;
}
function updPuffs(dt) {
  puffs.forEach((p, i) => { if (p.life <= 0) return; p.life -= dt; if (p.life <= 0) { puffMesh.setMatrixAt(i, zero); return; } p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.life * 5, i, p.life * 3); dummy.scale.setScalar(p.s * Math.min(1, p.life / p.max * 1.8)); dummy.updateMatrix(); puffMesh.setMatrixAt(i, dummy.matrix); });
  puffMesh.instanceMatrix.needsUpdate = true;
}
// 바닥에 퍼지는 고리
const rings = []; function ring(x, y, z, r, col, T = 0.45) { const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.08, z); scene.add(m); rings.push({ m, r, t: 0, T }); }
function updRings(dt) { for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.t += dt; const k = q.t / q.T; if (k >= 1) { scene.remove(q.m); q.m.geometry.dispose(); q.m.material.dispose(); rings.splice(i, 1); } else { q.m.scale.setScalar(0.3 + q.r * k); q.m.material.opacity = 1 - k; } } }
// 위험 표시 (빨간 원)
function warnDisc(r) { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CircleGeometry(r, 36), new THREE.MeshBasicMaterial({ color: '#ff2a1a', transparent: true, opacity: 0.32, depthWrite: false })), e = new THREE.Mesh(new THREE.RingGeometry(r * 0.9, r, 36), new THREE.MeshBasicMaterial({ color: '#ff4a2a', transparent: true, opacity: 0.95, depthWrite: false })); g.add(m, e); g.rotation.x = -Math.PI / 2; g.fill = m; W.g.add(g); return g; }

// ---------- 주인공 ----------
const P = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, face: Math.PI, ground: null, coyote: 0, buf: 0, jumps: 0, hp: 5, inv: 0, atk: 0, atkCd: 0, skill: 0, shield: 0, dash: 0, fast: 0, ride: false, mount: false, seat: 0, t: 0, run: 0, check: V3(), held: false, squash: 0, spin: 0 };
const hero = makeHero(); scene.add(hero.group);
const slash = new THREE.Mesh(new THREE.RingGeometry(1.0, 2.15, 28, 1, -0.2, 2.6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); slash.rotation.order = 'YXZ'; scene.add(slash);
const blob = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ color: '#10131f', transparent: true, opacity: 0.45, depthWrite: false })); blob.rotation.x = -Math.PI / 2; scene.add(blob);
const petDef = () => SV.pet && PETS[SV.pet] || { hearts: 0, attack: 1, speed: 1, jump: 1, jumps: 0 };
const maxHp = () => PLAYER.hearts + SV.up.heart + petDef().hearts;
const maxJumps = () => PLAYER.jumps + petDef().jumps;
const atkPow = () => (PLAYER.attack + SV.up.sword) * petDef().attack;

// ---------- 팻 ----------
let pet = null;
function setPet(id) {
  if (pet) { scene.remove(pet.g); pet.g.traverse(o => { if (o.geometry && !o.geometry.shared) o.geometry.dispose(); }); }
  pet = null; SV.pet = id; P.ride = false; if (!id || id === 'eagle') P.mount = false; if (!id) return;
  const m = id === 'eagle' ? makeEagle() : isSea(id) ? makeSeaPet(id) : PET_MAKERS[id](), g = new THREE.Group(); g.add(m.group); if (id === 'eagle') m.group.scale.setScalar(0.3);
  scene.add(g); pet = { id, m, g, x: P.x + 1, y: P.y, z: P.z + 1, vy: 0, face: 0, cd: 1, bite: 0, foe: null, run: 0, combo: 0 };
  P.hp = Math.min(P.hp, maxHp()); hud(); save();
}
function groundAt(x, y, z) { let best = null, by = -1e9; for (const s of W.solids) { if (s.off) continue; const top = s.y + s.hy; if (top <= y + 0.5 && top > by && inside(s, x, z, 0)) { by = top; best = s; } } return best ? by : null; }
const inside = (s, x, z, r) => s.round ? Math.hypot(x - s.x, z - s.z) < s.round + r : Math.abs(x - s.x) < s.hx + r && Math.abs(z - s.z) < s.hz + r;
const foesNear = (x, z, r, y) => W.enemies.filter(e => e.hp > 0 && Math.hypot(e.x - x, e.z - z) < r + e.r && Math.abs(e.y - y) < 4);
const posePet = (m, t, run, bite) => m.pose ? m.pose(t, run, bite) : poseBeast(m, t, run, bite);
function updPet(dt) {
  if (!pet) return; const d = PETS[pet.id];
  pet.cd -= dt; pet.bite = Math.max(0, pet.bite - dt * 4);
  if (P.ride) { pet.x = P.x; pet.y = P.y; pet.z = P.z; pet.face = P.face; const e = pet.m; e.group.scale.setScalar(0.62); e.group.position.y = -0.1; poseEagle(e, P.t, P.vy > 1 ? 1 : 0.35, 0, P.vy > 1 ? 11 : 5); pet.g.position.set(P.x, P.y - 0.35, P.z); pet.g.rotation.set(clamp(P.vy * 0.04, -0.4, 0.4), P.face, 0); return; }
  if (P.mount) { // 등에 탄 팻: 주인공 바로 아래에서 같이 달려요
    const [size] = d.ride, air = !P.ground; pet.x = P.x; pet.y = P.y; pet.z = P.z; pet.face = P.face; pet.foe = null; pet.vy = 0; pet.run = damp(pet.run, air ? 0.45 : clamp(P.run, 0, 1), 10, dt);
    if (pet.cd <= 0) { const e = foesNear(P.x, P.z, 2.4, P.y)[0], b = boss?.down > 0 && Math.hypot(boss.x - P.x, boss.z - P.z) < 4.9; if (e || b) { pet.bite = 1; e ? hitEnemy(e, d.bite, P.x, P.z) : hitBoss(d.bite); pet.combo > 0 ? (pet.combo--, pet.cd = 0.16) : pet.cd = d.biteDelay; } }
    pet.m.group.scale.setScalar(size); posePet(pet.m, P.t, pet.run, pet.bite); if (pet.m.rings) pet.m.rings.forEach(r => { r.visible = !P.onSea; }); P.seat = (pet.m.body.position.y + pet.m.r * 0.92) * size - 0.56;
    pet.g.position.set(P.x, P.y, P.z); pet.g.rotation.set(air ? clamp(P.vy * 0.03, -0.3, 0.35) : 0, P.face, 0); return;
  }
  if (pet.id !== 'eagle') pet.m.group.scale.setScalar(1);
  const back = P.face, bx = P.x + Math.cos(back) * 1.3 + Math.sin(back) * 0.9, bz = P.z - Math.sin(back) * 1.3 + Math.cos(back) * 0.9;
  let tx = bx, tz = bz, chase = false;
  if (pet.cd <= 0 || pet.foe) {
    if (!pet.foe || pet.foe.hp <= 0) { const l = foesNear(P.x, P.z, 6.5, P.y).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)); pet.foe = l[0] || (boss && boss.down > 0 ? boss : null); pet.ft = 0; }
    if (pet.foe) { chase = true; tx = pet.foe.x; tz = pet.foe.z; pet.ft += dt; if (Math.hypot(pet.x - tx, pet.z - tz) < pet.foe.r + 0.7) { pet.bite = 1; (pet.foe === boss ? hitBoss : hitEnemy)(pet.foe === boss ? d.bite : pet.foe, pet.foe === boss ? 'pet' : d.bite, pet.x, pet.z); pet.combo > 0 ? (pet.combo--, pet.cd = 0.16) : pet.cd = d.biteDelay; pet.foe = null; } else if (pet.ft > 1.6 || (pet.foe === boss && !(boss?.down > 0))) { pet.foe = null; pet.cd = 0.6; } }
  }
  const dx = tx - pet.x, dz = tz - pet.z, D = Math.hypot(dx, dz), ox = pet.x, oz = pet.z;
  if (D > 14 || Math.abs(pet.y - P.y) > 9) { pet.x = bx; pet.z = bz; pet.y = P.y; puff(pet.x, pet.y + 0.4, pet.z, 6, '#ffffff', 2); }
  else if (D > (chase ? 0.05 : 0.35)) { const v = Math.min(D / dt, chase ? 13 : Math.min(14, 2.5 + D * 3.2)); pet.x += dx / D * v * dt; pet.z += dz / D * v * dt; }
  const sp = Math.hypot(pet.x - ox, pet.z - oz) / dt; pet.run = damp(pet.run, clamp(sp / 5, 0, 1), 10, dt);
  if (sp > 0.6) pet.face += angDiff(pet.face, Math.atan2(-(pet.x - ox), -(pet.z - oz))) * (1 - Math.exp(-10 * dt)); else pet.face += angDiff(pet.face, P.face) * (1 - Math.exp(-3 * dt));
  if (pet.id === 'eagle') { pet.y = damp(pet.y, P.y + 2.3, 4, dt); pet.m.group.scale.setScalar(0.3); poseEagle(pet.m, P.t, 0.9, 0, 8); }
  else { // 땅이 있으면 땅 위로, 없으면 주인공 높이로 폴짝
    const gy = groundAt(pet.x, Math.max(pet.y, P.y) + 0.8, pet.z), want = gy !== null && gy > P.y - 2.5 ? gy : P.y;
    if (pet.y > want + 0.05 || pet.vy > 0) { pet.vy -= 28 * dt; pet.y += pet.vy * dt; if (pet.y <= want) { pet.y = want; pet.vy = 0; } } else { if (want - pet.y > 0.3) pet.vy = 0; pet.y = damp(pet.y, want, 16, dt); if (gy === null && pet.vy === 0 && sp > 1) pet.vy = 5; }
    posePet(pet.m, P.t, pet.run, pet.bite); if (pet.m.rings) pet.m.rings.forEach(r => { r.visible = true; });
  }
  pet.g.position.set(pet.x, pet.y, pet.z); pet.g.rotation.set(0, pet.face, 0);
}
function toggleRide() { // 타기 / 내리기
  if (mode !== 'play' || !pet || busy || P.rideCd > 0) return; if (W.id === 'tutorial') return say('첫 점프맵은 내 발로 도전해요!', 2); if (P.mount && P.onSea) return say('바다 한가운데에서는 내릴 수 없어요!', 2);
  P.rideCd = 0.35; puff(P.x, P.y + 0.4, P.z, 14, '#ffffff', 5);
  if (pet.id === 'eagle') { P.ride = !P.ride; if (P.ride) { P.vy = 8; P.ground = null; Sound.play('screech'); say('점프를 꾹 누르면 올라가요!'); } }
  else { P.mount = !P.mount; P.vy = P.mount ? 5 : 7; P.ground = null; P.jumps = 1; Sound.play(P.mount ? (pet.id === 'lion' ? 'roar' : 'bounce') : 'jump'); }
  hud();
}
function useSkill() {
  if (mode !== 'play' || !pet) return; const id = pet.id, d = PETS[id];
  if (id === 'eagle') return toggleRide();
  if (P.skill > 0) return; P.skill = d.cool;
  const near = foesNear(P.x, P.z, 9, P.y);
  if (id === 'lion') { Sound.play('roar'); shake = 0.5; ring(pet.x, pet.y, pet.z, 9, '#ffc53a', 0.6); pet.bite = 1; near.forEach(e => { e.stun = 3; hitEnemy(e, 2, pet.x, pet.z); }); if (boss?.down > 0) boss.down += 1; }
  if (id === 'hyena') { Sound.play('dash'); pet.combo = 4; pet.cd = 0; if (P.hp < maxHp()) { P.hp++; puff(P.x, P.y + 1, P.z, 10, '#ff5a6e', 3, 0.14, 0.8, -2); } hud(); }
  if (id === 'boar') { Sound.play('dash'); P.dash = 0.42; P.dashPow = 4; P.shield = 3; P.vy = Math.max(P.vy, 2); P.hits = new Set(); }
  if (id === 'snake' || id === 'shark') { Sound.play('dash'); Sound.play('splash'); P.dash = id === 'snake' ? 0.75 : 0.45; P.shield = Math.max(P.shield, P.dash + 0.2); P.vy = Math.max(P.vy, 3); P.hits = new Set(); P.dashPow = id === 'shark' ? 7 : 3; for (let i = 0; i < 3; i++) ring(P.x, P.y + 0.1, P.z, 2 + i, '#9fe8ff', 0.4 + i * 0.1); }
  if (id === 'angler') { Sound.play('flag'); $('fade').style.background = '#eaffb0'; $('fade').classList.add('on'); setTimeout(() => { if (!busy) $('fade').classList.remove('on'); }, 90); ring(P.x, P.y, P.z, 11, '#d8ff7a', 0.6); foesNear(P.x, P.z, 11, P.y).forEach(e => { e.stun = 5; hitEnemy(e, 2, P.x, P.z); }); if (boss?.down > 0) boss.down += 1.5; }
  if (id === 'turtle') { Sound.play('flag'); P.shield = 6; ring(P.x, P.y, P.z, 3, '#8fe8a0', 0.6); }
  if (id === 'dragon') { Sound.play('roar'); Sound.play('splash'); shake = 0.6; const fx = -Math.sin(P.face), fz = -Math.cos(P.face), on = q => { const dx = q.x - P.x, dz = q.z - P.z, u = dx * fx + dz * fz; return u > -1 && u < 16 && Math.abs(dx * fz - dz * fx) < 2 + q.r; }; for (let i = 1; i < 15; i++) puff(P.x + fx * i, P.y + 1.1, P.z + fz * i, 6, ['#ffffff', '#8fe3f7', '#ffd95c'], 3.5, 0.32, 0.6, 1); W.enemies.filter(e => e.hp > 0 && on(e) && Math.abs(e.y - P.y) < 4).forEach(e => hitEnemy(e, 8, P.x, P.z)); if (boss?.down > 0 && on(boss)) hitBoss(12); }
  if (id === 'weasel') { Sound.play('bounce'); P.vy = 19; P.jumps = Math.min(P.jumps, 1); P.fast = 4; P.spin = 1; P.ground = null; for (let i = 0; i < 3; i++) ring(P.x, P.y + i * 0.5, P.z, 2.4 - i * 0.5, '#bff3ff', 0.5); puff(P.x, P.y, P.z, 24, ['#ffffff', '#bff3ff'], 6); near.filter(e => Math.hypot(e.x - P.x, e.z - P.z) < 3 + e.r).forEach(e => hitEnemy(e, 2, P.x, P.z)); }
}

// ---------- 조작 ----------
const keys = {}, inp = { x: 0, y: 0, jump: false, camYaw: 0 }; let stick = null, camDrag = null, lastDrag = -9;
const JUMP = ['Space'], ATK = ['KeyJ', 'KeyF', 'Enter'], SKL = ['KeyK', 'KeyE', 'ShiftLeft'], RIDE = ['KeyR', 'KeyG'];
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) { if (e.target.tagName !== 'BUTTON' || mode === 'play' || mode === 'cannon') e.preventDefault(); }
  if (e.repeat) return; keys[e.code] = true;
  if (JUMP.includes(e.code)) pressJump(); if (ATK.includes(e.code)) pressAttack(); if (SKL.includes(e.code)) useSkill(); if (RIDE.includes(e.code)) toggleRide();
  if (e.code === 'Escape' || e.code === 'KeyP') toggleMenu();
});
addEventListener('keyup', e => { keys[e.code] = false; if (JUMP.includes(e.code)) inp.jump = false; });
const clearInput = () => { for (const k in keys) keys[k] = false; inp.jump = false; stick = camDrag = null; $('stick').classList.remove('on'); $('knob').style.transform = ''; };
addEventListener('blur', clearInput);
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInput(); save(); Sound.suspend(); } else Sound.resume(); });
function pressJump() { inp.jump = true; if (mode === 'play') P.buf = 0.14; else if (mode === 'cannon') fireCannon(); }
function pressAttack() { if (mode === 'cannon') return fireCannon(); if (mode !== 'play') return; if (near) return near.go(); if (P.atkCd <= 0) { P.atk = 1; P.atkCd = PLAYER.attackDelay; P.swung = false; Sound.play('swing'); } }
// 마우스: 누르면 공격, 끌면 둘러보기
const look = (dx, dy, lo, hi) => { lastDrag = now; if (mode === 'cannon') { aim.yaw = clamp(aim.yaw - dx * 0.6, -0.95, 0.95); aim.pitch = clamp(aim.pitch - dy * 0.5, 0, 0.75); } else { cam.yaw -= dx; cam.pitch = clamp(cam.pitch + dy, lo, hi); } };
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch') return; Sound.start(); if (mode !== 'play' && mode !== 'cannon') return;
  try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  camDrag = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (e.button === 0) pressAttack();
});
canvas.addEventListener('pointermove', e => { if (e.pointerType === 'touch' || camDrag?.id !== e.pointerId) return; const dx = (e.clientX - camDrag.x) * 0.0052, dy = (e.clientY - camDrag.y) * 0.0052; camDrag.x = e.clientX; camDrag.y = e.clientY; look(dx, dy, -0.15, 1.25); });
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, e => { if (e.pointerType !== 'touch') camDrag = null; });
canvas.addEventListener('contextmenu', e => e.preventDefault());

// 터치: 지금 화면에 "정말로 닿아 있는" 손가락 목록만 믿어요
const STICK = 52;
const dropStick = () => { stick = null; $('stick').classList.remove('on'); $('knob').style.transform = ''; };
function syncTouches(e) { // 목록에 없는 손가락이 조종하고 있으면 바로 놓아요
  const all = [...e.touches], has = id => all.some(q => q.identifier === id);
  if (stick && !has(stick.id)) dropStick(); if (camDrag?.touch && !has(camDrag.id)) camDrag = null;
  if (!all.some(q => q.target.closest?.('#bJump'))) inp.jump = keys.Space || false;
  if (!all.length) document.querySelectorAll('.dn').forEach(b => b.classList.remove('dn'));
}
for (const t of ['touchstart', 'touchend', 'touchcancel']) addEventListener(t, syncTouches, { passive: true, capture: true });
canvas.addEventListener('touchstart', e => {
  e.preventDefault(); if (mode !== 'play' && mode !== 'cannon') return;
  for (const q of e.changedTouches) {
    if (q.clientX < innerWidth * 0.45) { stick = { id: q.identifier, x: q.clientX, y: q.clientY, dx: 0, dy: 0 }; drawStick(); }
    else camDrag = { touch: true, id: q.identifier, x: q.clientX, y: q.clientY, lock: 0 };
  }
}, { passive: false });
canvas.addEventListener('touchmove', e => {
  e.preventDefault();
  for (const q of e.changedTouches) {
    if (stick?.id === q.identifier) {
      // 엄지가 원 밖으로 나가면 원이 따라와요. 그래서 살짝만 되돌려도 방향이 바로 바뀌어요
      let dx = q.clientX - stick.x, dy = q.clientY - stick.y; const d = Math.hypot(dx, dy);
      if (d > STICK) { stick.x += dx * (1 - STICK / d); stick.y += dy * (1 - STICK / d); dx *= STICK / d; dy *= STICK / d; }
      const room = clamp(innerHeight - 14 - stick.y, 16, STICK); stick.dx = dx / STICK; stick.dy = dy > 0 ? Math.min(1, dy / room) : dy / STICK; drawStick();
    } else if (camDrag?.touch && camDrag.id === q.identifier) {
      const dx = (q.clientX - camDrag.x) * 0.0075, my = q.clientY - camDrag.y; camDrag.x = q.clientX; camDrag.y = q.clientY; camDrag.lock += Math.abs(my);
      look(dx, camDrag.lock < 16 && mode === 'play' ? 0 : my * 0.0045, 0, 0.95);
    }
  }
}, { passive: false });
function drawStick() { const s = $('stick'); s.style.left = stick.x + 'px'; s.style.top = stick.y + 'px'; s.classList.add('on'); $('knob').style.transform = `translate(${stick.dx * STICK}px,${stick.dy * STICK}px)`; }
const btn = (id, dn, u) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('dn'); try { b.setPointerCapture(e.pointerId); } catch (_) {} dn(); }); const f = () => { b.classList.remove('dn'); u && u(); }; b.addEventListener('pointerup', f); b.addEventListener('pointercancel', f); b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); };
btn('bJump', pressJump, () => { inp.jump = false; }); btn('bAtk', pressAttack); btn('bSkill', useSkill); btn('bRide', toggleRide);
document.addEventListener('touchmove', e => { if (!e.target.closest?.('.panel')) e.preventDefault(); }, { passive: false });
function readMove() {
  let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  if (stick) { x += stick.dx || 0; y -= stick.dy || 0; } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (l < 0.14) x = y = 0; inp.x = x; inp.y = y;
}

// ---------- 카메라 ----------
const cam = { yaw: 0, pitch: 0.36, base: 0.36, dist: 8.6, tx: 0, ty: 0, tz: 0 }; let shake = 0, now = 0;
function updCam(dt, snap) {
  const port = innerHeight > innerWidth, want = (P.ride ? 13 : boss ? 11.5 : P.mount ? 10 : 8.6) * (port ? 1.2 : 1);
  cam.dist = snap ? want : damp(cam.dist, want, 3, dt);
  if (keys.KeyZ) cam.yaw += dt * 2.2; if (keys.KeyC) cam.yaw -= dt * 2.2;
  if (now - lastDrag > 1.6 && !snap && (inp.x || inp.y)) cam.pitch = damp(cam.pitch, cam.base, 1.6, dt); // 위아래 시점도 원래대로
  const seaRide = P.mount && !!pet?.m?.sea;
  if (now - lastDrag > 1.6 && !snap) { // 한동안 안 돌리면 알아서 뒤로 와요
    if (boss && boss.hp > 0) { const a = Math.atan2(-(boss.x - P.x), -(boss.z - P.z)); if (Math.hypot(boss.x - P.x, boss.z - P.z) > 3) cam.yaw += angDiff(cam.yaw, a) * (1 - Math.exp(-1.6 * dt)); }
    else if (P.run > 0.3 || seaRide) { const course = W.id !== 'village' && !P.ride, a = seaRide ? P.face + Math.PI : course ? 0 : P.face; const d = angDiff(cam.yaw, a); if (seaRide || course || inp.y > -0.2) cam.yaw += d * (1 - Math.exp(-(seaRide ? 2.5 : course ? 1.1 : 0.9) * dt)); } // 해왕류를 타면 등 뒤에서 따라가요
  }
  const k = snap ? 1 : 1 - Math.exp(-14 * dt); cam.tx = lerp(cam.tx, P.x, k); cam.tz = lerp(cam.tz, P.z, k); cam.ty = lerp(cam.ty, P.y + 1.5 + (P.mount ? P.seat * 0.6 : 0), snap ? 1 : 1 - Math.exp(-(P.ground ? 7 : 5) * dt)); if (P.y + 1.5 < cam.ty - 3) cam.ty = P.y + 4.5;
  const cp = Math.cos(cam.pitch), dx = Math.sin(cam.yaw) * cp, dy = Math.sin(cam.pitch), dz = Math.cos(cam.yaw) * cp; let D = cam.dist;
  for (let i = 1; i <= 14; i++) { const q = cam.dist * i / 14, x = cam.tx + dx * q, y = cam.ty + dy * q, z = cam.tz + dz * q; if (W.solids.some(s => s.wall && Math.abs(x - s.x) < s.hx + 0.3 && Math.abs(z - s.z) < s.hz + 0.3 && Math.abs(y - s.y) < s.hy + 0.3)) { D = Math.max(1.6, q - 0.6); break; } }
  camera.position.set(cam.tx + dx * D, Math.max(cam.ty + dy * D, W.id === 'village' ? 0.4 : -99), cam.tz + dz * D); camera.lookAt(cam.tx, cam.ty + (W.id === 'boss' ? 1.6 : 0), cam.tz);
  doShake(dt);
}
function doShake(dt) { if (shake > 0) { shake = Math.max(0, shake - dt * 1.6); camera.position.x += rnd(-1, 1) * shake * 0.35; camera.position.y += rnd(-1, 1) * shake * 0.35; } }

// ---------- 화면 글씨 ----------
let sayT = 0, bigT = 0, near = null;
function say(t, s = 3.5) { const e = $('say'); if (e.textContent !== t) e.textContent = t; e.classList.add('on'); sayT = s; }
function big(t, sub = '', s = 2.4) { $('big1').textContent = t; $('big2').textContent = sub; $('big').classList.add('on'); bigT = s; }
function hud() {
  const m = maxHp(); $('hearts').innerHTML = Array.from({ length: m }, (_, i) => `<svg viewBox="0 0 24 22" class="${i < P.hp ? '' : 'off'}"><path d="M12 21C4 14.5 1 11 1 6.6 1 3.4 3.4 1 6.5 1 8.7 1 10.8 2.2 12 4.2 13.2 2.2 15.3 1 17.5 1 20.6 1 23 3.4 23 6.6 23 11 20 14.5 12 21Z"/></svg>`).join('');
  $('coinN').textContent = SV.coins; $('featN').textContent = STAGES.filter(s => SV.feathers[s]).length + '/3';
  $('petN').textContent = SV.pet ? PETS[SV.pet].name : '팻 없음'; $('bSkill').style.display = SV.pet ? '' : 'none'; $('bRide').style.display = SV.pet ? '' : 'none'; $('rideT').textContent = P.ride || P.mount ? '내리기' : '타기'; $('skillT').textContent = SV.pet ? PETS[SV.pet].skill : '';
}
const goal = t => { $('goal').textContent = t; };
const barOn = (name, k) => { $('boss').classList.add('on'); $('bossN').textContent = name; $('bossF').style.transform = `scaleX(${clamp(k, 0, 1)})`; }, barOff = () => $('boss').classList.remove('on');
function fade(col, fn, hold = 250) { const f = $('fade'); f.style.background = col; f.classList.add('on'); busy = true; setTimeout(() => { fn(); setTimeout(() => { f.classList.remove('on'); busy = false; }, hold); }, 420); }

// ---------- 지역 이동 ----------
let mode = 'title', boss = null, strikes = [], shots = [], run = null, busy = false;
function enter(id, at) {
  boss = null; strikes = []; shots = []; run = null; near = null; barOff(); loadZone(id); save();
  P.held = false; dots.visible = false; if (id === 'tutorial') P.mount = false; if (pet) pet.g.visible = true; Object.assign(P, { x: W.spawn.x, y: W.spawn.y, z: W.spawn.z, vx: 0, vy: 0, vz: 0, face: 0, ground: null, inv: 1, atk: 0, skill: 0, dash: 0, shield: 0, ride: false, jumps: 0 }); if (at) Object.assign(P, at);
  P.check.copy(W.spawn); P.hp = maxHp(); if (pet) { pet.x = P.x + 1.2; pet.y = P.y; pet.z = P.z + 1; pet.foe = null; pet.vy = 0; }
  cam.yaw = 0; cam.pitch = cam.base = id === 'village' ? 0.26 : id === 'boss' ? 0.2 : 0.42; lastDrag = -9; mode = 'play'; document.body.dataset.mode = 'play'; $('timer').classList.toggle('on', id === 'tutorial'); hud(); updCam(0, true);
  const n = STAGES.filter(s => SV.feathers[s]).length;
  if (id === 'village') goal(!SV.pets.length ? '노란 화살표가 있는 "첫 점프맵" 문으로 가세요' : SV.eagle ? '강철독수리를 타고 마음껏 날아 보세요!' : n < 3 ? `강철 깃털을 모으세요 (${n}/3)` : '강철 둥지로 가서 강철독수리와 싸우세요!');
  if (id === 'tutorial') { run = { t: 0, falls: 0, on: false }; goal('빨리 도착할수록 높은 등급의 팻을 만나요!'); }
  if (STAGES.includes(id)) goal('문지기 골렘을 이기고 강철 깃털을 얻으세요');
  if (id === 'ocean') goal('섬 끝까지 가서 거대 해수를 만나 보세요!');
  if (id === 'boss') startBoss();
  if (id !== 'village' && id !== 'boss') big(W.z.name, id === 'tutorial' ? '출발!' : '');
}
const travel = id => { if (!busy) { Sound.play('dash'); fade('#fff', () => enter(id)); } };

// ---------- 다침, 떨어짐 ----------
function hurt(n = 1, fx, fz) {
  if (P.inv > 0 || P.shield > 0 || mode !== 'play' || busy) return; P.hp -= n; P.inv = 1.4; shake = 0.45; Sound.play('hurt'); puff(P.x, P.y + 0.8, P.z, 10, ['#ff5a5a', '#ffffff'], 5); hud();
  if (fx !== undefined && !P.ride) { const a = Math.atan2(P.x - fx, P.z - fz); P.vx = Math.sin(a) * 9; P.vz = Math.cos(a) * 9; P.vy = 6; P.ground = null; P.knock = 0.25; }
  if (P.hp <= 0) faint();
}
function faint() { if (busy) return; mode = 'dead'; big('앗!', '깃발에서 다시 도전!', 1.6); setTimeout(() => fade('#14213a', () => { if (W.id === 'boss') return enter('boss'); if (boss?.kind === 'sea') { endSeaBoss(); P.check.copy(W.preBoss || W.spawn); } P.hp = maxHp(); respawn(); mode = 'play'; hud(); }), 700); }
function respawn() { Object.assign(P, { x: P.check.x, y: P.check.y + 0.4, z: P.check.z, vx: 0, vy: 0, vz: 0, inv: 1.6, dash: 0, ground: null, jumps: 0, ride: false }); if (pet) { pet.x = P.x + 1; pet.y = P.y; pet.z = P.z + 1; pet.foe = null; } W.solids.forEach(s => { if (s.fall) s.ft = 0; }); lastDrag = -9; cam.yaw = 0; updCam(0, true); }
function fell() {
  if (busy) return; Sound.play(W.liquid ? 'splash' : 'hurt'); if (W.liquid) puff(P.x, W.liquid.position.y + 0.6, P.z, 24, W.id === 'lava' ? ['#ffb03a', '#ff5a1c'] : ['#ffffff', '#9fe3f5'], 8, 0.22, 0.9);
  if (run) { run.falls++; run.t += 4; big('+4초', '', 0.9); } else if (W.id !== 'village') { P.hp--; hud(); if (P.hp <= 0) { P.vy = 0; return faint(); } }
  respawn(); shake = 0.3;
}

// ---------- 주인공 움직이기 ----------
const SEA_FLOOR = { x: 1e6, z: 1e6, y: 0, hx: 0, hy: 0, hz: 0, dx: 0, dy: 0, dz: 0 };
function updPlayer(dt) {
  P.t += dt; ['inv', 'atkCd', 'skill', 'shield', 'dash', 'fast', 'buf', 'knock', 'rideCd'].forEach(k => { P[k] = Math.max(0, (P[k] || 0) - dt); }); P.coyote = P.ground ? 0.11 : Math.max(0, P.coyote - dt);
  readMove(); const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), mx = inp.x * c - inp.y * s, mz = -inp.x * s - inp.y * c, mag = Math.hypot(mx, mz), d = petDef();
  const sp = PLAYER.speed * (1 + SV.up.boots * 0.05) * d.speed * (P.fast > 0 ? 1.35 : 1) * (P.ride ? 1.7 : P.mount ? d.ride[1] * (P.onSea ? 1.3 : 1) : 1), ice = P.ground?.ice, acc = P.knock > 0 ? 2 : ice ? (mag > 0 ? 4 : 1.6) : P.ground ? 16 : 9;
  P.vx = damp(P.vx, mx * sp, acc, dt); P.vz = damp(P.vz, mz * sp, acc, dt);
  if (P.dash > 0) { P.vx = -Math.sin(P.face) * 21; P.vz = -Math.cos(P.face) * 21; P.vy = Math.max(P.vy, -1); puff(P.x, P.y + 0.3, P.z, 1, '#ffd9a0', 2, 0.2); foesNear(P.x, P.z, 1.5, P.y).forEach(e => { if (!P.hits.has(e)) { P.hits.add(e); hitEnemy(e, P.dashPow || 4, P.x, P.z); shake = 0.3; } }); if (boss?.down > 0 && !P.hits.has(boss) && Math.hypot(boss.x - P.x, boss.z - P.z) < 4) { P.hits.add(boss); hitBoss(8); } }
  if (mag > 0.1 && P.dash <= 0) P.face += angDiff(P.face, Math.atan2(-mx, -mz)) * (1 - Math.exp(-15 * dt));
  P.run = damp(P.run, P.ground ? clamp(Math.hypot(P.vx, P.vz) / PLAYER.speed, 0, 1.2) : 0, 12, dt);
  // 점프
  if (P.ride) { P.vy = damp(P.vy, inp.jump ? 9 : -1.8, 3, dt); if (P.y > 40) P.vy = Math.min(P.vy, 0); }
  else {
    if (P.buf > 0) {
      if (P.coyote > 0) { P.vy = PLAYER.jump * d.jump; P.jumps = 1; P.buf = P.coyote = 0; P.ground = null; Sound.play('jump'); puff(P.x, P.y + 0.1, P.z, 5, '#ffffff', 2.4); P.squash = -0.2; }
      else { if (P.jumps === 0) P.jumps = 1; if (P.jumps < maxJumps()) { P.vy = PLAYER.jump2 * d.jump; P.jumps++; P.buf = 0; Sound.play('jump2'); ring(P.x, P.y, P.z, 1.3, '#ffffff', 0.3); P.spin = 1; } }
    }
    P.vy -= PLAYER.gravity * (P.vy > 0 && !inp.jump && P.vy < 12 ? 1.7 : 1) * dt; P.vy = Math.max(P.vy, -24);
  }
  if (W.wind) { P.vx += W.wind.x * dt; P.vz += W.wind.z * dt; }
  // 움직이는 발판을 타고 있으면 같이 움직여요
  if (P.ground) { P.x += P.ground.dx; P.z += P.ground.dz; P.y += P.ground.dy; }
  const oy = P.y, was = P.ground, vy0 = P.vy; P.x += P.vx * dt; P.z += P.vz * dt; const H = 1.45, R = 0.34;
  for (const q of W.solids) { if (q.off || q.round) continue; const top = q.y + q.hy, bot = q.y - q.hy; if (oy > top - 0.38 || oy + H < bot) continue; const px = q.hx + R - Math.abs(P.x - q.x), pz = q.hz + R - Math.abs(P.z - q.z); if (px > 0 && pz > 0) { if (px < pz) { P.x += Math.sign(P.x - q.x) * px; P.vx = 0; } else { P.z += Math.sign(P.z - q.z) * pz; P.vz = 0; } } }
  P.y += P.vy * dt; P.ground = null;
  for (const q of W.solids) { if (q.off || !inside(q, P.x, P.z, 0.2)) continue; const top = q.y + q.hy, bot = q.y - q.hy;
    if (P.vy <= 0 && oy >= top - 0.4 - Math.abs(q.dy) && P.y <= top + 0.02) {
      if (q.bounce) { P.vy = 19.5; P.y = top + 0.05; P.jumps = 1; P.spin = 1; q.sq = 1; Sound.play('bounce'); puff(P.x, P.y, P.z, 12, ['#ffffff', '#ff8a7a'], 4); break; }
      P.y = top; P.vy = 0; P.ground = q; P.jumps = 0; if (!was && vy0 < -7) { Sound.play('land'); puff(P.x, P.y + 0.1, P.z, 6, '#f1e8d8', 2.5); P.squash = 0.25; } if (q.fall && !q.ft) { q.ft = 0.001; }
    } else if (P.vy > 0 && !q.round && oy + H <= bot + 0.1 && P.y + H > bot) { P.y = bot - H; P.vy = 0; } }
  if (P.ground && inside(P.ground, P.x, P.z, -0.1)) { const f = W.flags.find(f => f.s === P.ground && !f.on); if (f) { W.flags.forEach(q => { q.on = q === f || q.on; }); f.on = true; f.m.material.color.set('#ff4a3a'); P.check.set(f.s.x, f.y, f.s.z + (f.s.bar ? f.s.hz - 0.8 : 0)); Sound.play('flag'); puff(f.x, f.y + 2, f.z, 14, ['#ffd23c', '#ff4a3a', '#fff'], 4); say('여기서 다시 시작할 수 있어요!', 1.6); } }
  // 해수를 타면 물 위를 달려요
  P.onSea = false;
  if (P.mount && pet?.m.sea && W.water !== undefined && P.vy <= 0 && P.y <= W.water) {
    if (W.id === 'village' && Math.hypot(P.x, P.z) < 33.4) { P.y = 0.02; P.vy = 0; }
    else { if (!was && vy0 < -5) { splash(P.x, P.z, 20, 0.6); Sound.play('splash'); } P.y = W.water; P.vy = 0; P.jumps = 0; P.onSea = true; P.ground = SEA_FLOOR; if (Math.hypot(P.vx, P.vz) > 3 && Math.random() < dt * 40) puff(P.x + rnd(-0.7, 0.7) + Math.sin(P.face) * 1.4, W.water + 0.2, P.z + rnd(-0.7, 0.7) + Math.cos(P.face) * 1.4, 1, '#ffffff', 2.5, 0.2, 0.6); }
  }
  if (W.id === 'village' && P.onSea) { const r = Math.hypot(P.x, P.z); if (r > 110) { P.x *= 110 / r; P.z *= 110 / r; } }
  if (W.id === 'village' && P.ride) { const r = Math.hypot(P.x, P.z); if (r > 110) { P.x *= 110 / r; P.z *= 110 / r; } if (P.y < 0.6 && r > 33) { P.y = 0.6; P.vy = Math.max(0, P.vy); } }
  if (P.y < W.z.kill) return fell();
  // 칼
  if (P.atk > 0) { P.atk = Math.max(0, P.atk - dt / 0.3); if (!P.swung && P.atk < 0.75) { P.swung = true; strike(); } }
}
function strike() {
  const fx = -Math.sin(P.face), fz = -Math.cos(P.face); let any = false;
  for (const e of foesNear(P.x, P.z, 2.35, P.y)) { const dx = e.x - P.x, dz = e.z - P.z, D = Math.hypot(dx, dz) || 1; if ((dx * fx + dz * fz) / D > -0.2 || D < 1 + e.r) { if (Math.abs(e.y + e.h / 2 - P.y - 0.7) < 2.2 + e.h / 2) { hitEnemy(e, atkPow(), P.x, P.z); any = true; } } }
  if (boss && boss.down > 0 && Math.hypot(boss.x - P.x, boss.z - P.z) < 4.9) { hitBoss(atkPow()); any = true; } if (any) shake = Math.max(shake, 0.16);
}
function drawPlayer(dt) {
  const sit = P.mount && !P.held, sy = sit ? P.seat : 0, g = hero.group; g.position.set(P.x + (sit ? Math.sin(P.face) * 0.12 : 0), P.y + sy, P.z + (sit ? Math.cos(P.face) * 0.12 : 0)); g.rotation.set(0, P.face, 0); P.squash = damp(P.squash, 0, 11, dt); P.spin = Math.max(0, P.spin - dt * 2.1); const q = P.squash; g.scale.set(1 + q * 0.6, 1 - q, 1 + q * 0.6);
  poseHero(hero, { t: P.t, run: P.run, air: !P.ground && !P.ride && mode === 'play', vy: P.vy, atk: P.atk, held: P.held, ride: P.ride || sit });
  if (P.spin > 0 && !P.ride && !sit) { hero.body.rotation.x = -(1 - P.spin) * TAU; hero.body.position.y = Math.sin(P.spin * Math.PI) * 0.35 + (1 - Math.cos((1 - P.spin) * TAU)) * 0.35; }
  g.visible = !(P.inv > 0 && P.shield <= 0 && mode === 'play' && Math.floor(P.t * 14) % 2);
  slash.material.opacity = P.atk > 0.15 ? P.atk * 0.75 : 0; if (P.atk > 0) { slash.position.set(P.x, P.y + 0.85 + sy * 0.7, P.z); slash.rotation.set(-Math.PI / 2 + 0.12, P.face, 0); slash.rotation.z = lerp(0.9, -0.5, 1 - P.atk) + 0.4; }
  const gy = mode === 'play' ? groundAt(P.x, P.y, P.z) : null; blob.visible = gy !== null && !P.held; if (gy !== null) { blob.position.set(P.x, gy + 0.04, P.z); blob.scale.setScalar((sit ? 1.7 : 1) + clamp((P.y - gy) * 0.06, 0, 0.7)); }
  if (P.shield > 0 && Math.random() < 0.5) puff(P.x + rnd(-0.5, 0.5), P.y + rnd(1.4), P.z + rnd(-0.5, 0.5), 1, '#ffc53a', 1, 0.1, 0.4, -2);
}

// ---------- 적 ----------
function hitEnemy(e, n, fx, fz) {
  if (e.hp <= 0) return; e.hp -= n; e.hurt = 1; const a = Math.atan2(e.x - fx, e.z - fz), k = e.type === 'golem' ? 1.5 : 8; e.kx = Math.sin(a) * k; e.kz = Math.cos(a) * k; Sound.play(e.type === 'golem' || e.type === 'crow' ? 'clang' : 'hit'); puff(e.x, e.y + e.h * 0.6, e.z, 6, ['#ffffff', '#ffd95c'], 5, 0.12, 0.35);
  if (e.hp <= 0) { Sound.play('pop'); puff(e.x, e.y + e.h * 0.5, e.z, e.guard ? 50 : 16, ['#ffffff', '#ffd95c', '#ff9a5a'], e.guard ? 10 : 6, e.guard ? 0.3 : 0.18, 0.8); W.g.remove(e.g); const c = e.guard ? 25 : 3; SV.coins += c; hud(); Sound.play('coin'); if (e.guard) guardDown(e); }
}
function guardDown(e) {
  barOff(); shake = 0.8; Sound.play('boom'); big('골렘을 이겼다!', '강철 깃털을 잡으세요');
  const m = new THREE.Group(); m.add(build([part(G.box(0.07, 2, 0.1), '#dfe9f2', 0, 0, 0), ...[...Array(9)].flatMap((_, i) => [-1, 1].map(s => part(G.box(0.52 - Math.abs(i - 3.5) * 0.06, 0.2, 0.05), i % 2 ? '#b9c7d5' : '#8fa3b8', s * 0.24, -0.6 + i * 0.18, 0, 0, 0, s * 0.5)))], matSteel));
  const s = W.route[W.route.length - 1]; m.position.set(s.x, s.top + 1.6, s.z - 3); W.g.add(m); W.feather = m;
}
function updEnemies(dt) {
  for (const e of W.enemies) {
    if (e.hp <= 0) continue; e.t += dt; e.hurt = Math.max(0, e.hurt - dt * 5); e.stun = Math.max(0, e.stun - dt);
    const dx = P.x - e.x, dz = P.z - e.z, D = Math.hypot(dx, dz), same = Math.abs(P.y - e.hy) < 5, a = e.a; e.kx = damp(e.kx, 0, 7, dt); e.kz = damp(e.kz, 0, 7, dt); let mx = e.kx, mz = e.kz, face = null;
    if (e.stun > 0) { a.body.rotation.z = Math.sin(e.t * 20) * 0.12; if (Math.random() < dt * 8) puff(e.x, e.y + e.h + 0.3, e.z, 1, '#ffe14a', 1.5, 0.1, 0.4, 0); if (e.type === 'golem') { e.st = 'idle'; e.ct = 0; if (e.disc) { W.g.remove(e.disc); e.disc = null; } } }
    else if (e.type === 'blob') {
      const T = 1.15, k = (e.t % T) / T, hop = clamp((k - 0.35) / 0.55, 0, 1); if (k < 0.1) e.dir = same && D < 9 ? Math.atan2(dx, dz) : e.dir + rnd(-0.3, 0.3); if (hop > 0 && hop < 1) { mx += Math.sin(e.dir) * 3.4; mz += Math.cos(e.dir) * 3.4; }
      e.y = e.hy + Math.sin(hop * Math.PI) * 0.95; const q = hop > 0 && hop < 1 ? -0.14 : Math.sin(k * 18) * 0.1; a.body.scale.set(1 + q, 1 - q * 1.2, 1 + q); face = e.dir;
    } else if (e.type === 'spike') { e.dir = same && D < 7 ? Math.atan2(dx, dz) : e.t * 0.7; mx += Math.sin(e.dir) * 1.8; mz += Math.cos(e.dir) * 1.8; a.body.rotation.z = Math.sin(e.t * 9) * 0.13; a.body.position.y = Math.abs(Math.sin(e.t * 9)) * 0.09; face = e.dir; }
    else if (e.type === 'crow') {
      a.wings.forEach(w => { w.rotation.z = w.s * Math.sin(e.t * (e.st === 'dive' ? 24 : 13)) * 0.75; });
      if (e.st === 'idle') { const tx = e.hx + Math.sin(e.t * 0.9) * 2, tz = e.hz + Math.cos(e.t * 0.9) * 2; e.x = damp(e.x, tx, 2, dt); e.z = damp(e.z, tz, 2, dt); e.y = damp(e.y, e.hy + Math.sin(e.t * 2.4) * 0.3, 3, dt); e.ct = (e.ct || 0) + dt; face = D < 11 ? Math.atan2(dx, dz) : e.t * 0.9 + Math.PI / 2; if (D < 9 && same && e.ct > 2.2) { e.st = 'aim'; e.ct = 0; Sound.play('warn'); } }
      else if (e.st === 'aim') { e.ct += dt; e.y += dt * 1.4; face = Math.atan2(dx, dz); a.body.rotation.x = -0.4; if (e.ct > 0.65) { e.st = 'dive'; e.ct = 0; const l = Math.hypot(dx, P.y + 0.6 - e.y, dz) || 1; e.v = [dx / l * 12, (P.y + 0.6 - e.y) / l * 12, dz / l * 12]; e.dir = Math.atan2(dx, dz); a.body.rotation.x = 0.35; } }
      else { e.ct += dt; e.x += e.v[0] * dt; e.y = Math.max(e.hy - 1.6, e.y + e.v[1] * dt); e.z += e.v[2] * dt; face = e.dir; if (e.ct > 0.95) { e.st = 'idle'; e.ct = 0; a.body.rotation.x = 0; } }
    } else { // 골렘
      if (same && D < 13) barOn(e.name, e.hp / e.max); else barOff();
      e.ct = (e.ct || 0) + dt; const w = Math.sin(e.t * 5);
      if (e.st === 'idle') { if (same && D < 13) { face = Math.atan2(dx, dz); if (D > 2.6) { mx += Math.sin(e.dir) * 2.6; mz += Math.cos(e.dir) * 2.6; a.legs.forEach((l, i) => { l.rotation.x = w * (i ? 0.5 : -0.5); }); a.arms.forEach((l, i) => { l.rotation.x = w * (i ? -0.4 : 0.4); }); a.body.position.y = Math.abs(w) * 0.1; } if (e.ct > 1.3 && D < 5) { e.st = 'up'; e.ct = 0; Sound.play('warn'); e.disc = warnDisc(5); e.disc.position.set(e.x, e.hy + 0.06, e.z); } } }
      else if (e.st === 'up') { a.arms.forEach(l => { l.rotation.x = damp(l.rotation.x, -2.9, 9, dt); }); a.body.rotation.x = -0.12; e.disc.fill.scale.setScalar(clamp(e.ct / 0.95, 0.05, 1)); if (e.ct > 0.95) { e.st = 'rest'; e.ct = 0; W.g.remove(e.disc); e.disc = null; Sound.play('boom'); shake = 0.6; ring(e.x, e.hy, e.z, 5.4, '#ffb03a', 0.4); puff(e.x, e.hy + 0.2, e.z, 26, ['#d8cbb8', '#b5a591'], 9, 0.24); if (D < 5 && P.y < e.hy + 0.75) hurt(1, e.x, e.z); } }
      else { a.arms.forEach(l => { l.rotation.x = damp(l.rotation.x, e.ct < 1 ? -0.7 : 0, 14, dt); }); a.body.rotation.x = e.ct < 1 ? 0.28 : 0; if (e.ct > 1.7) { e.st = 'idle'; e.ct = 0; } }
    }
    e.x += mx * dt; e.z += mz * dt; const s = e.s, m = e.type === 'crow' ? -4 : e.r; e.x = clamp(e.x, s.x - s.hx + m, s.x + s.hx - m); e.z = clamp(e.z, s.z - s.hz + m, s.z + s.hz - m);
    if (face !== null) { e.dir = e.type === 'golem' ? e.dir + angDiff(e.dir, face) * (1 - Math.exp(-3 * dt)) : e.dir; const f = e.type === 'golem' ? e.dir : face; e.g.rotation.y += angDiff(e.g.rotation.y, f + Math.PI) * (1 - Math.exp(-8 * dt)); }
    e.g.position.set(e.x, e.y, e.z); e.g.scale.setScalar(e.size * (1 + Math.sin(e.hurt * Math.PI) * 0.2));
    // 부딪힘
    const gap = Math.hypot(P.x - e.x, P.z - e.z); if (mode === 'play' && gap < e.r + 0.38 && P.y < e.y + e.h && P.y + 1.35 > e.y) {
      const stomp = P.vy < -0.5 && P.y > e.y + e.h * 0.45; if (P.dash > 0) continue;
      if (stomp && e.type !== 'spike') { P.vy = 11; P.jumps = 1; P.spin = 1; e.y = e.y; hitEnemy(e, 2 * petDef().attack, P.x, P.z); ring(P.x, P.y, P.z, 1.4, '#ffe14a', 0.3); P.inv = Math.max(P.inv, 0.25); } else if (!(e.stun > 0)) hurt(1, e.x, e.z); }
  }
}

// ---------- 발판, 동전, 함정 ----------
function updWorld(dt) {
  W.t += dt; fogUni.uT.value = W.t; W.ups.forEach(f => f(dt));
  for (const s of W.solids) {
    s.dx = s.dy = s.dz = 0;
    if (s.move) { const m = s.move, o = Math.sin(W.t * m.spd + (m.ph || 0)) * m.amp, ox = s.x, oy = s.y, oz = s.z; if (m.ax === 'x') s.x = s.x0 + o; if (m.ax === 'y') s.y = s.y0 + o; if (m.ax === 'z') s.z = s.z0 + o; s.dx = s.x - ox; s.dy = s.y - oy; s.dz = s.z - oz; s.mesh.position.set(s.x, s.y, s.z); }
    if (s.fall) { if (s.ft > 0) s.ft += dt; const t = s.ft || 0, k = Math.max(0, t - 0.75); s.off = t > 0.75; const drop = s.off ? k * k * 14 : 0; s.mesh.position.set(s.x + (t && t < 0.75 ? Math.sin(t * 60) * 0.06 : 0), s.y - drop, s.z); s.mesh.visible = k < 1.4; if (t > 3.4) { s.ft = 0; s.off = false; s.mesh.visible = true; puff(s.x, s.y + 0.5, s.z, 8, '#ffffff', 3); } }
    if (s.bounce) { s.sq = Math.max(0, (s.sq || 0) - dt * 2.4); const q = Math.sin(s.sq * 14) * s.sq * 0.35; s.mesh.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5); }
  }
  if (W.coinMesh) { W.coins.forEach((c, i) => { if (c.got) { W.coinMesh.setMatrixAt(i, zero); return; } if (mode === 'play' && Math.hypot(c.x - P.x, c.z - P.z) < 1 && Math.abs(c.y - P.y - 0.7) < 1.3) { c.got = true; SV.coins++; Sound.play('coin'); puff(c.x, c.y, c.z, 6, '#ffe14a', 3, 0.1, 0.4); hud(); } dummy.position.set(c.x, c.y + Math.sin(W.t * 3 + i) * 0.1, c.z); dummy.rotation.set(0, W.t * 3 + i * 0.4, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); W.coinMesh.setMatrixAt(i, dummy.matrix); }); W.coinMesh.instanceMatrix.needsUpdate = true; }
  for (const b of W.bars) { b.a = W.t * b.spd; b.m.rotation.y = -b.a; const dx = P.x - b.x, dz = P.z - b.z, c = Math.cos(b.a), s = Math.sin(b.a), u = dx * c + dz * s, v = -dx * s + dz * c; if (mode === 'play' && Math.abs(u) < b.len + 0.2 && Math.abs(v) < 0.48 && P.y > b.y - 0.5 && P.y < b.y + 0.62) hurt(1, P.x + s * Math.sign(v || 1), P.z - c * Math.sign(v || 1)); }
  for (const b of W.balls) { const k = ((W.t + b.ph) % b.per) / b.per, y = b.y0 + (b.y1 - b.y0) * 4 * k * (1 - k); b.m.position.set(b.x, y, b.z); b.m.rotation.x = W.t * 5; if (Math.random() < dt * 14) puff(b.x, y, b.z, 1, '#ff9a3a', 1, 0.2, 0.5, -1); if (mode === 'play' && Math.hypot(P.x - b.x, P.z - b.z) < 0.85 && y > P.y - 0.4 && y < P.y + 1.7) hurt(1, b.x, b.z + 0.1); }
  W.flags.forEach((f, i) => { const p = f.m.geometry.attributes.position; for (let j = 0; j < p.count; j++) p.setZ(j, Math.sin(W.t * 6 + p.getX(j) * 4 + i) * 0.1 * Math.abs(p.getX(j))); p.needsUpdate = true; });
  if (W.feather) { W.feather.rotation.y = W.t * 1.8; W.feather.position.y += Math.sin(W.t * 3) * dt * 0.3; if (Math.random() < dt * 14) puff(W.feather.position.x, W.feather.position.y, W.feather.position.z, 1, '#cfe8ff', 1.5, 0.1, 0.7, 0); if (mode === 'play' && P.ground && W.feather.position.distanceTo(hero.group.position) < 2.2) gotFeather(); }
  if (mode !== 'play') return;
  near = null;
  if (W.id === 'village') {
    for (const p of W.portals) if (!busy && Math.hypot(P.x - p.x, P.z - p.z) < 1.5 && P.y < 3) { if (p.locked) { say(p.title + ' 문은 아직 잠겨 있어요', 1.2); const l = Math.hypot(P.x, P.z) || 1; P.vx = -P.x / l * 8; P.vz = -P.z / l * 8; } else travel(p.to); }
    for (const n of W.npcs) { const d = Math.hypot(P.x - n.x, P.z - n.z); poseHero(n.h, { t: W.t + n.x, run: 0, air: false, vy: 0, atk: 0 }); if (d < 4) { n.h.group.rotation.y += angDiff(n.h.group.rotation.y, Math.atan2(-(P.x - n.x), -(P.z - n.z))) * (1 - Math.exp(-5 * dt)); if (d < 3.2) { say(n.say(), 0.4); if (n.act) near = { t: '상점', go: openShop }; } } }
  }
  if (boss && W.cannons) for (const c of W.cannons) { c.cool = Math.max(0, c.cool - dt); c.l.visible = c.cool <= 0; c.c.barrel.rotation.x = 0.55; c.c.group.rotation.y = Math.atan2(-(boss.x - c.x), -(boss.z - c.z)); if (c.cool <= 0 && boss.down <= 0 && Math.hypot(P.x - c.x, P.z - c.z) < 2.6) near = { t: '발사!', go: () => fireAtBoss(c) }; }
  $('atkT').textContent = near ? near.t : '공격'; $('bAtk').classList.toggle('hot', !!near);
  $('use').classList.toggle('on', !!near && !TOUCH); if (near) $('use').textContent = `J 또는 클릭: ${near.t}`;
  if (run) { if (!run.on && Math.hypot(P.vx, P.vz) > 1) run.on = true; if (run.on) run.t += dt; const r = RANKS.find(q => run.t <= q.time); $('time').textContent = run.t.toFixed(1); $('rank').textContent = `${r.rank} · ${PETS[r.pet].name}`; if (P.ground === W.finish && P.z < W.finish.z + 3.6) finishTutorial(r); }
}
function finishTutorial(r) {
  const t = run.t; run = null; mode = 'cut'; Sound.play('win'); const d = PETS[r.pet], isNew = !SV.pets.includes(r.pet); if (isNew) SV.pets.push(r.pet); if (SV.best === null || t < SV.best) SV.best = t;
  W.cages[r.pet].group.visible = false; setPet(r.pet); pet.x = P.x + 1.6; pet.z = P.z - 0.8; pet.y = P.y; P.hp = maxHp(); save(); hud();
  for (let i = 0; i < 4; i++) setTimeout(() => puff(P.x + rnd(-3, 3), P.y + 3, P.z + rnd(-3, 3), 24, ['#ff5a6e', '#ffd23c', '#5fe06a', '#4fc3ff', '#fff'], 7, 0.15, 1.3, 6), i * 250);
  P.face = Math.PI; cutscene = { t: 0, f: (k, dt) => { const q = 0.35 + Math.sin(k * 0.4) * 0.25; camera.position.set(P.x + Math.sin(q) * 7, P.y + 2.4, P.z + Math.cos(q) * 7); camera.lookAt(P.x + 0.7, P.y - 1.1, P.z); updPet(dt); pet.face = Math.PI; } }; setTimeout(() => showGet(r.rank, `${t.toFixed(1)}초`, d, '다시 도전하기', () => fade('#fff', () => { cutscene = null; enter('tutorial'); })), 1100);
}
let getAgain = () => {};
function showGet(rank, sub, d, again, fn) { // 새 친구 소개 창
  $('gRank').textContent = rank; $('gTime').textContent = sub; $('gRetry').textContent = again; getAgain = fn;
  $('gName').textContent = `${d.name}${(d.name.charCodeAt(d.name.length - 1) - 44032) % 28 ? '이' : '가'} 친구가 되었어요!`; $('gGood').textContent = d.good; $('gBad').textContent = d.bad; $('gSkill').textContent = `${d.skill}: ${d.info}`;
  open('get');
}
function gotFeather() {
  mode = 'cut'; const id = W.id; W.g.remove(W.feather); W.feather = null; const first = !SV.feathers[id]; SV.feathers[id] = true; SV.coins += first ? 20 : 5; save(); hud(); Sound.play('win'); P.vx = P.vz = 0; P.face = Math.PI;
  const n = STAGES.filter(s => SV.feathers[s]).length; big(first ? '강철 깃털 획득!' : '다시 깼어요!', first ? (n < 3 ? `앞으로 ${3 - n}개` : '강철 둥지의 문이 열렸어요!') : '동전 +5', 3); puff(P.x, P.y + 2, P.z, 50, ['#cfe8ff', '#ffd23c', '#fff'], 9, 0.18, 1.4, 6);
  cutscene = { t: 0, f: k => { camera.position.set(P.x + Math.sin(k * 0.5) * 5, P.y + 2, P.z + Math.cos(k * 0.5) * 5); camera.lookAt(P.x, P.y + 1, P.z); if (k > 3 && !cutscene.done) { cutscene.done = true; fade('#fff', () => enter('village')); } } };
}

// ---------- 이야기 장면: 배와 독수리 ----------
let cutscene = null, eagle = null, sunk = 0, seaT = 0, fireCd = 0; const aim = { yaw: 0, pitch: 0.28 };
const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe14a' }), 22); dots.frustumCulled = false; dots.visible = false; scene.add(dots);
const ballGeo = new THREE.SphereGeometry(0.3, 12, 10), ballMat = new THREE.MeshStandardMaterial({ color: '#20242c', roughness: 0.4, metalness: 0.4 }); ballGeo.shared = ballMat.shared = true;
const seaH = (x, z, t) => (Math.sin(x * 0.22 + t * 1.1) * 0.5 + Math.sin(z * 0.31 - t * 0.9 + x * 0.1) * 0.4) * 0.45;
function startSea(title) { boss = null; shots = []; strikes = []; run = null; loadZone('sea'); sunk = 0; seaT = 0; aim.yaw = 0; aim.pitch = 0.2; P.held = false; P.ride = P.mount = false; P.inv = 0; if (pet) pet.g.visible = false; eagle = makeEagle(); W.g.add(eagle.group); eagle.group.visible = false; mode = title ? 'title' : 'cannon'; document.body.dataset.mode = mode; }
const muzzle = () => { const c = W.cannon; W.ship.updateMatrixWorld(true); return c.barrel.localToWorld(V3(0, 0, -1.5)); };
const aimDir = () => V3(-Math.sin(aim.yaw) * Math.cos(aim.pitch), Math.sin(aim.pitch), -Math.cos(aim.yaw) * Math.cos(aim.pitch));
function fireCannon() { if (fireCd > 0 || busy) return; fireCd = 0.7; const p = muzzle(), v = aimDir().multiplyScalar(38), m = new THREE.Mesh(ballGeo, ballMat); m.position.copy(p); W.g.add(m); shots.push({ m, v, sea: true }); Sound.play('boom'); shake = 0.3; puff(p.x, p.y, p.z, 14, ['#ffffff', '#ffd23c', '#c9c9c9'], 5, 0.26, 0.6, -1); W.cannon.kick = 1; }
function updSea(dt) {
  seaT += dt; fireCd -= dt; const S = W.ship, t = W.t; S.position.y = seaH(0, 0, t); S.rotation.set(Math.sin(t * 0.8) * 0.025, 0, Math.sin(t * 0.65) * 0.035); S.updateMatrixWorld(true);
  const c = W.cannon; c.kick = Math.max(0, (c.kick || 0) - dt * 3); c.group.rotation.y = aim.yaw; c.barrel.rotation.x = aim.pitch; c.barrel.position.z = 0.1 + c.kick * 0.35;
  if (!P.held) { const h = S.localToWorld(V3(Math.sin(aim.yaw) * 1.5, 1.4, -3.3 + Math.cos(aim.yaw) * 1.5)); P.x = h.x; P.y = h.y; P.z = h.z; P.face = aim.yaw; P.run = 0; }
  W.foes.forEach((f, i) => { if (f.dead) { f.dead += dt; f.m.rotation.x = Math.min(0.9, f.dead * 0.4); f.m.rotation.z = f.dead * 0.25; f.m.position.y = -f.dead * f.dead * 0.7; f.m.visible = f.dead < 5; } else { f.m.position.set(f.x + Math.sin(t * 0.22 + f.ph) * 7, seaH(f.x, f.z, t), f.z); f.m.rotation.z = Math.sin(t + i) * 0.05; } });
  for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; if (!s.sea) continue; s.v.y -= 14 * dt; s.m.position.addScaledVector(s.v, dt); const q = s.m.position; let end = q.y < -0.5; if (end) { Sound.play('splash'); puff(q.x, 0.4, q.z, 18, ['#ffffff', '#bfeaf5'], 8, 0.3, 0.8); }
    for (const f of W.foes) if (!f.dead && Math.abs(q.x - f.m.position.x) < 5 && Math.abs(q.z - f.m.position.z) < 4 && q.y < 9.5) { f.dead = 0.01; end = true; sunk++; Sound.play('boom'); shake = 0.5; puff(q.x, q.y, q.z, 50, ['#ffb03a', '#ff5a1c', '#5a4636', '#fff'], 12, 0.42, 1.1); big(sunk < 4 ? '명중!' : '모두 물리쳤다!', sunk < 4 ? `${sunk} / 4` : '', 1.2); }
    if (end) { W.g.remove(s.m); shots.splice(i, 1); } }
  if (mode === 'title') { const a = t * 0.07 + 2.5; P.t += dt; camera.position.set(Math.sin(a) * 15, 6.5 + Math.sin(t * 0.3), Math.cos(a) * 15); camera.lookAt(0, 4.2, 0); eagle.group.visible = true; const b = -t * 0.32; eagle.group.position.set(Math.sin(b) * 19, 13 + Math.sin(t * 0.6) * 1.5, Math.cos(b) * 19 - 4); eagle.group.rotation.set(0, b + Math.PI / 2, 0.35); poseEagle(eagle, t, 0.8, 0, 4); dots.visible = false; return; }
  if (mode === 'cannon') {
    P.t += dt; readMove(); aim.yaw = clamp(aim.yaw - inp.x * dt * 0.85, -0.95, 0.95); aim.pitch = clamp(aim.pitch + inp.y * dt * 0.55, 0, 0.75);
    const p = muzzle(), v = aimDir().multiplyScalar(38); dots.visible = true; for (let i = 0; i < 22; i++) { const k = (i + 1) * 0.11; dummy.position.set(p.x + v.x * k, p.y + v.y * k - 7 * k * k, p.z + v.z * k); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1 + k * 0.7); dummy.updateMatrix(); dots.setMatrixAt(i, dummy.matrix); } dots.instanceMatrix.needsUpdate = true;
    const yy = aim.yaw * 0.75; camera.position.set(P.x + Math.sin(yy) * 4 + Math.cos(yy) * 0.9, P.y + 2.7, P.z + Math.cos(yy) * 4); camera.lookAt(P.x - Math.sin(yy) * 22, P.y + 1.6, P.z - Math.cos(yy) * 22); doShake(dt);
    if ((sunk >= 4 && (W.done = (W.done || 0) + dt) > 1.6) || seaT > 75) snatch();
  }
}
function snatch() { // 독수리가 낚아채요
  mode = 'cut'; document.body.dataset.mode = 'cut'; dots.visible = false; goal(''); Sound.play('screech'); big('저게 뭐지?!', '', 1.8); const from = V3(-34, 32, -62), start = V3(P.x, P.y, P.z); let grab = false; eagle.group.visible = true;
  cutscene = { t: 0, f: (k, dt) => {
    P.t += dt; const e = eagle.group, at = V3(start.x, start.y + 3.35, start.z);
    if (k < 2.6) { const u = Math.pow(k / 2.6, 1.5), n = from.clone().lerp(at, u); n.y += Math.sin(u * Math.PI) * -2; e.position.copy(n); e.rotation.set(-0.3 * (1 - u), Math.atan2(-(at.x - from.x), -(at.z - from.z)), 0); poseEagle(eagle, k, k > 1.5 ? 0.15 : 1, 0, 7); camera.position.set(start.x + 3.4, start.y + 1.5, start.z + 4.2); camera.lookAt(lerp(n.x, start.x, 0.35), lerp(n.y, start.y + 1.5, 0.35), lerp(n.z, start.z, 0.35)); if (k > 1.9 && !eagle.s) { eagle.s = 1; Sound.play('screech'); } }
    else { if (!grab) { grab = true; P.held = true; shake = 0.9; Sound.play('flap'); Sound.play('hurt'); puff(P.x, P.y + 1, P.z, 24, ['#fff', '#b9c7d5'], 7); big('독수리에게 붙잡혔다!', '', 2.2); }
      const u = k - 2.6; e.position.set(at.x + u * u * 1.1, at.y + u * 2 + u * u * 1.9, at.z - u * 5 - u * u); e.rotation.set(0.3, lerp(e.rotation.y, -0.35, 0.06), 0); poseEagle(eagle, k, 1.1, 0, 9); if (Math.floor(k * 1.45) !== eagle.f) { eagle.f = Math.floor(k * 1.45); Sound.play('flap'); }
      P.x = e.position.x; P.y = e.position.y - 3.35 + eagle.body.position.y; P.z = e.position.z; P.face = e.rotation.y; camera.position.set(start.x + 4 + u, start.y + 2 + u * 2.2, start.z + 5 - u * 1.2); camera.lookAt(P.x, P.y + 1.5, P.z); doShake(dt);
      if (u > 3.4 && !cutscene.done) { cutscene.done = true; fade('#fff', dropAtVillage, 150); } }
  } };
}
function dropAtVillage() { // 마을에 떨어뜨려요
  SV.started = true; save(); enter('village'); mode = 'cut'; document.body.dataset.mode = 'cut'; goal(''); eagle = makeEagle(); W.g.add(eagle.group); let let_go = false, land = 0; P.held = true; if (pet) pet.g.visible = false;
  const L = { x: 2.6, z: 9 };
  cutscene = { t: 0, f: (k, dt) => {
    P.t += dt; const e = eagle.group, u = k - 2.4; e.position.set(L.x + u * 11, 17 + u * u * 2.4, L.z - u * 9); e.rotation.set(0.1, -Math.PI / 2 + 0.65, 0); poseEagle(eagle, k, 1, 0, 8); if (Math.floor(k * 1.3) !== eagle.f && k < 6) { eagle.f = Math.floor(k * 1.3); Sound.play('flap'); }
    if (k < 2.4) { P.x = e.position.x; P.y = e.position.y - 3.35; P.z = e.position.z; P.face = e.rotation.y; } else { if (!let_go) { let_go = true; P.x = L.x; P.z = L.z; P.vy = 0; Sound.play('screech'); } if (!land) { P.vy -= 22 * dt; P.y += P.vy * dt; if (P.y <= 0) { P.y = 0; land = k; P.held = false; P.squash = 0.55; shake = 0.9; Sound.play('boom'); puff(P.x, 0.2, P.z, 40, ['#d9c79c', '#fff', '#9ccf7c'], 8, 0.24, 0.9); big('쿵!', '', 1); } } }
    camera.position.set(12, land ? 3.2 : 5, 20); if (land) camera.position.lerp(V3(P.x + 1, 2.4, P.z + 6), clamp((k - land) / 1.6, 0, 1)); camera.lookAt(P.x, P.y + 1, P.z); doShake(dt);
    if (land && k > land + 2.2) { cutscene = null; mode = 'play'; document.body.dataset.mode = 'play'; if (pet) pet.g.visible = true; P.face = 0; P.check.copy(W.spawn); lastDrag = -9; updCam(0, true); goal('노란 화살표가 있는 "첫 점프맵" 문으로 가세요'); big('바람 마을', '강철독수리를 찾아 복수하자!', 3); }
  } };
}

// ---------- 최종 보스 ----------
function startBoss() {
  const e = makeEagle(); W.g.add(e.group); boss = { e, x: 0, y: 26, z: -30, r: 2.6, hp: BOSS.hp, down: 0, st: 'intro', t: 0, a: Math.PI, n: 0, face: Math.PI, hurt: 0, next: 0, pitch: 0 }; goal('대포로 독수리를 떨어뜨린 다음 공격하세요!'); big('강철독수리', '최종 결전!', 3); Sound.play('screech');
}
function fireAtBoss(c) { c.cool = 13; Sound.play('boom'); shake = 0.35; const m = new THREE.Mesh(ballGeo, ballMat); m.scale.setScalar(1.6); m.position.set(c.x, 1.9, c.z); W.g.add(m); shots.push({ m, home: true, t: 0 }); puff(c.x, 2, c.z, 18, ['#fff', '#ffd23c'], 6, 0.28, 0.6, -1); }
function hitBoss(n, by) { if (!boss || boss.hp <= 0 || boss.down <= 0) return; boss.hp -= n; boss.hurt = 1; Sound.play('clang'); puff(boss.x + rnd(-1, 1), boss.y + 1, boss.z + rnd(-1, 1), 8, ['#fff', '#ffd23c', '#b9c7d5'], 7, 0.13, 0.4); if (boss.hp <= 0) boss.kind === 'sea' ? winSea() : winBoss(); }
function dropFeather(x, z, T) { const m = new THREE.Group(), q = build([part(G.box(0.16, 2.1, 0.5), '#b9c7d5'), part(G.cone(0.32, 0.8, 4), '#eef4fa', 0, -1.3, 0, Math.PI)], matSteel); m.add(q); W.g.add(m); const r = warnDisc(1.35); r.position.set(x, 0.07, z); strikes.push({ m, r, x, z, t: 0, T, sx: boss.x, sy: boss.y, sz: boss.z }); }
function bossTo(st) { boss.st = st; boss.t = 0; }
function updStrikes(dt) {
  for (let i = strikes.length - 1; i >= 0; i--) { const s = strikes[i]; s.t += dt; const u = clamp(s.t / s.T, 0, 1), k = u * u; s.m.position.set(lerp(s.sx, s.x, u), lerp(s.sy, (s.y || 0) + 0.9, k) + (s.water ? Math.sin(u * Math.PI) * 5 : 0), lerp(s.sz, s.z, u)); s.m.rotation.z = (1 - u) * 1.2; s.r.fill.scale.setScalar(Math.max(0.05, u)); if (u >= 1 && !s.hit) { s.hit = true; Sound.play(s.water ? 'splash' : 'clang'); W.g.remove(s.r); puff(s.x, (s.y || 0) + 0.3, s.z, s.water ? 20 : 7, s.water ? ['#8fe3f7', '#fff'] : ['#b9c7d5', '#fff'], s.water ? 7 : 5); if (s.water) s.m.visible = false; if (Math.hypot(P.x - s.x, P.z - s.z) < 1.6 && Math.abs(P.y - (s.y || 0)) < 1.8) hurt(1, s.x, s.z); } if (s.t > s.T + 0.9) { W.g.remove(s.m); strikes.splice(i, 1); } }
}
function updBoss(dt) {
  const b = boss, e = b.e, hard = b.hp < BOSS.hp / 2; b.t += dt; b.hurt = Math.max(0, b.hurt - dt * 5); barOn('강철독수리', b.hp / BOSS.hp); W.wind = null; let flap = 0.9, fold = 0, spd = 6, face = null, pitch = 0; const R = 14.5;
  if (b.st === 'intro') { const u = clamp(b.t / 2.4, 0, 1); b.x = 0; b.y = lerp(26, 7.5, u); b.z = lerp(-34, -R, u); face = Math.PI; if (b.t > 2.6) { bossTo('fly'); b.a = Math.PI; } }
  else if (b.st === 'fly') { b.a += dt * (hard ? 0.62 : 0.45); const tx = Math.sin(b.a) * R, tz = Math.cos(b.a) * R; b.x = damp(b.x, tx, 2.2, dt); b.z = damp(b.z, tz, 2.2, dt); b.y = damp(b.y, 7.5 + Math.sin(b.t * 1.2) * 0.7, 2, dt); face = Math.atan2(P.x - b.x, P.z - b.z) + Math.PI;
    if (b.t > (hard ? 1.7 : 2.5)) { const k = b.n++ % 4; if (k === 0 || k === 2) { bossTo('shoot'); b.k = 0; } else if (k === 1) { bossTo('mark'); b.disc = warnDisc(3.2); Sound.play('screech'); } else { bossTo('gust'); Sound.play('warn'); say('날갯짓 바람이다! 가운데로 버텨요!', 1.8); } if (hard && b.n % 4 === 0 && W.enemies.filter(q => q.hp > 0).length < 2) { const s = { x: 0, y: -0.5, z: 0, hx: 14, hy: 0.5, hz: 14 }; const c = addEnemy('crow', s, rnd(-6, 6), rnd(-6, 6), { hp: 4 }); puff(c.x, c.y, c.z, 14, '#50596d', 5); } } }
  else if (b.st === 'shoot') { face = Math.atan2(P.x - b.x, P.z - b.z) + Math.PI; spd = 14; const n = hard ? 8 : 5; if (b.t > 0.35 + b.k * (hard ? 0.2 : 0.28) && b.k < n) { b.k++; Sound.play('swing'); const lead = b.k % 2 ? 0.55 : 0; let x = P.x + P.vx * lead + rnd(-1, 1) * (b.k > 2 ? 2.4 : 0.4), z = P.z + P.vz * lead + rnd(-1, 1) * (b.k > 2 ? 2.4 : 0.4); const l = Math.hypot(x, z); if (l > 17) { x *= 17 / l; z *= 17 / l; } dropFeather(x, z, 0.95); } if (b.t > 0.6 + n * 0.28) bossTo('fly'); }
  else if (b.st === 'mark') { const T = hard ? 1.05 : 1.35; if (b.t < T - 0.35) { b.mx = P.x; b.mz = P.z; const l = Math.hypot(b.mx, b.mz); if (l > 14) { b.mx *= 14 / l; b.mz *= 14 / l; } } b.disc.position.set(b.mx, 0.08, b.mz); b.disc.fill.scale.setScalar(clamp(b.t / T, 0.05, 1)); b.y = damp(b.y, 12, 3, dt); face = Math.atan2(b.mx - b.x, b.mz - b.z) + Math.PI; spd = 11; if (b.t > T) { b.f = [b.x, b.y, b.z]; bossTo('dive'); Sound.play('dash'); } }
  else if (b.st === 'dive') { const u = clamp(b.t / 0.38, 0, 1); b.x = lerp(b.f[0], b.mx, u); b.y = lerp(b.f[1], 1.4, u * u); b.z = lerp(b.f[2], b.mz, u); flap = 0; fold = 0.7; pitch = -0.85; face = b.face; if (u >= 1) { W.g.remove(b.disc); b.disc = null; shake = 1; Sound.play('boom'); ring(b.x, 0, b.z, 5, '#ffb03a', 0.45); puff(b.x, 0.3, b.z, 40, ['#b9c7d5', '#ffd23c', '#fff'], 11, 0.25); if (Math.hypot(P.x - b.x, P.z - b.z) < 3.4 && P.y < 2.6) hurt(1, b.x, b.z); bossTo('down'); b.down = BOSS.stunDive; b.nose = true; say('부리가 박혔다! 지금 공격!', 1.6); } }
  else if (b.st === 'gust') { spd = 15; flap = 1.2; face = Math.atan2(P.x - b.x, P.z - b.z) + Math.PI; if (b.t > 0.7) { const dx = P.x - b.x, dz = P.z - b.z, l = Math.hypot(dx, dz) || 1; W.wind = { x: dx / l * 27, z: dz / l * 27 }; if (Math.random() < 0.8) puff(b.x + dx * rnd(1), rnd(0.4, 2.6), b.z + dz * rnd(1), 1, '#fff', 3, 0.12, 0.5, 0); if (Math.floor(b.t * 5) !== b.fl) { b.fl = Math.floor(b.t * 5); if (b.fl % 2) Sound.play('flap'); } } if (b.t > 2.6) bossTo('fly'); }
  else if (b.st === 'fallen') { b.vy -= 26 * dt; b.y += b.vy * dt; b.x = damp(b.x, 0, 1.8, dt); b.z = damp(b.z, 0, 1.8, dt); flap = 0.3; spd = 20; face = b.face + dt * 5; if (b.y < 1.2) { b.y = 1.2; shake = 0.9; Sound.play('boom'); ring(b.x, 0, b.z, 5, '#fff', 0.4); puff(b.x, 0.3, b.z, 40, ['#b9c7d5', '#fff'], 10, 0.25); bossTo('down'); b.down = BOSS.stunCannon; b.nose = false; say('쓰러졌다! 마구 공격해요!', 2); } }
  else if (b.st === 'down') { b.down -= dt; flap = 0.12; spd = 9; fold = b.nose ? 0.5 : 0.85; pitch = b.nose ? -0.6 : 0.05; b.y = b.nose ? 1.5 : 1.15; if (Math.random() < dt * 9) puff(b.x + rnd(-1, 1), b.y + 2.4, b.z + rnd(-1, 1), 1, '#ffe14a', 1.5, 0.13, 0.5, 0); if (b.down <= 0) { b.down = 0; b.a = Math.atan2(b.x, b.z); Sound.play('screech'); ring(b.x, 0, b.z, 6, '#cfe8ff', 0.4); const d = Math.hypot(P.x - b.x, P.z - b.z) || 1; if (d < 5) { P.vx += (P.x - b.x) / d * 13; P.vz += (P.z - b.z) / d * 13; P.vy = 6; P.knock = 0.3; } bossTo('fly'); } }
  if (face !== null) b.face += angDiff(b.face, face) * (1 - Math.exp(-6 * dt)); b.pitch = damp(b.pitch, pitch, 9, dt);
  e.group.position.set(b.x, b.y, b.z); e.group.rotation.set(b.pitch, b.face, b.hurt * 0.12); e.group.scale.setScalar(1.25 * (1 + Math.sin(b.hurt * Math.PI) * 0.06)); poseEagle(e, W.t, flap, fold, spd);
  updStrikes(dt);
  for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.t += dt; const d = V3(b.x, b.y, b.z).sub(s.m.position), l = d.length(); if (l < 1.8) { W.g.remove(s.m); shots.splice(i, 1); puff(b.x, b.y, b.z, 40, ['#ffb03a', '#ff5a1c', '#fff'], 11, 0.32); Sound.play('boom'); shake = 0.6; if (b.down <= 0 && b.st !== 'fallen') { if (b.disc) { W.g.remove(b.disc); b.disc = null; } b.hp = Math.max(1, b.hp - 5); b.hurt = 1; b.vy = 3; bossTo('fallen'); big('명중!', '', 1); } } else s.m.position.addScaledVector(d, Math.min(1, 34 * dt / l)); }
}
function winBoss() {
  const b = boss; mode = 'cut'; barOff(); W.wind = null; strikes.forEach(s => { W.g.remove(s.m); W.g.remove(s.r); }); strikes = []; W.enemies.forEach(e => { if (e.hp > 0) { e.hp = 0; W.g.remove(e.g); } }); Sound.play('screech'); big('이겼다!!', '', 2.5); const first = !SV.eagle; SV.eagle = true; if (!SV.pets.includes('eagle')) SV.pets.push('eagle'); SV.coins += first ? 100 : 30; save(); hud(); P.vx = P.vz = 0; let ok = false; goal('');
  const a = Math.atan2(P.x - b.x, P.z - b.z), hx = b.x, hz = b.z; b.down = 0;
  cutscene = { t: 0, f: (k, dt) => { P.t += dt; P.run = 0; P.y = Math.max(0, P.y - dt * 6); P.x = damp(P.x, hx + Math.sin(a) * 5.4, 4, dt); P.z = damp(P.z, hz + Math.cos(a) * 5.4, 4, dt); P.face = a; b.x = hx; b.z = hz; b.y = 1.35; b.e.group.position.set(hx, 1.35, hz); b.e.group.rotation.set(lerp(0, -0.22, clamp(k - 2, 0, 1)), b.face += angDiff(b.face, a + Math.PI) * (1 - Math.exp(-3 * dt)), 0); poseEagle(b.e, W.t, 0.08, 0.8, 3); updPet(dt);
    const q = a + 1.1 + k * 0.1; camera.position.set(hx + Math.sin(q) * 11, 3.6, hz + Math.cos(q) * 11); camera.lookAt(hx + Math.sin(a) * 2, 1.6, hz + Math.cos(a) * 2);
    if (k > 2.6 && !ok) { ok = true; big('강철독수리가 고개를 숙였다', '이제 너를 친구로 인정한대요!', 4); Sound.play('win'); b.e.eyes.material = new THREE.MeshBasicMaterial({ color: '#59d2ff' }); }
    if (ok && Math.random() < dt * 5) puff(hx + rnd(-7, 7), 7, hz + rnd(-7, 7), 16, ['#ff5a6e', '#ffd23c', '#5fe06a', '#4fc3ff', '#fff'], 6, 0.17, 1.6, 5);
    if (k > 6.8 && !cutscene.done) { cutscene.done = true; open('end'); } } };
}

// ---------- 메뉴 ----------
let panel = null, prevMode = 'play';
function open(id) { if (panel) $(panel).classList.remove('on'); panel = id; $(id).classList.add('on'); clearInput(); $(id).querySelector('button')?.focus({ preventScroll: true }); }
function close() { if (panel) $(panel).classList.remove('on'); panel = null; document.activeElement?.blur(); }
const STAT = d => `<b class="g">${d.good}</b><b class="b">${d.bad}</b>`;
function drawMenu() {
  $('pets').innerHTML = Object.keys(PETS).filter(k => k !== 'eagle' || SV.eagle).map(k => { const h = SV.pets.includes(k), d = PETS[k]; return `<button data-pet="${k}" ${h ? '' : 'disabled'} class="${SV.pet === k ? 'sel' : ''}"><i>${d.rank}</i><span>${h ? d.name : '???'}</span>${h ? STAT(d) + `<em>${d.skill}: ${d.info}</em>` : isSea(k) ? `<em>${k === 'dragon' ? '깊은 바다에서 아주 드물게 만나요' : '깊은 바다에서 랜덤으로 만나요'}</em>` : `<em>첫 점프맵에서 ${d.rank} 등급을 받으면 만나요</em>`}</button>`; }).join('');
  $('mSound').textContent = SV.sound ? '소리 끄기' : '소리 켜기'; $('mVillage').disabled = !SV.started || W.id === 'village' || W.id === 'sea'; $('mReset').textContent = '처음부터 다시'; $('mBest').textContent = SV.best ? `첫 점프맵 최고 기록 ${SV.best.toFixed(1)}초 · 버전 ${VERSION}` : `버전 ${VERSION}`;
}
function toggleMenu() { if (panel === 'menu') { close(); mode = prevMode; return; } if (panel === 'shop') return closeShop(); if (panel || busy || (mode !== 'play' && mode !== 'cannon')) return; prevMode = mode; mode = 'menu'; drawMenu(); open('menu'); }
$('bMenu').onclick = toggleMenu; $('mClose').onclick = toggleMenu;
$('pets').onclick = e => { const b = e.target.closest('[data-pet]'); if (!b || b.disabled) return; const id = b.dataset.pet; setPet(id); pet.g.visible = W.id !== 'sea'; Sound.play('pop'); drawMenu(); };
$('mSound').onclick = () => { SV.sound = !SV.sound; Sound.setOn(SV.sound); save(); drawMenu(); };
$('mVillage').onclick = () => { close(); mode = 'play'; travel('village'); };
$('mFull').onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()?.catch(() => {}); } catch (e) {} }; if (!document.documentElement.requestFullscreen) $('mFull').style.display = 'none';
$('mReset').onclick = e => { if (e.target.textContent !== '정말 다 지울까요? 한 번 더!') { e.target.textContent = '정말 다 지울까요? 한 번 더!'; return; } const s = SV.sound; SV = fresh(); SV.sound = s; save(); setPet(null); close(); fade('#fff', beginIntro); };
function drawShop() { $('shopC').textContent = SV.coins; $('items').innerHTML = SHOP.map(s => { const l = SV.up[s.id], c = s.cost[l]; return `<button data-buy="${s.id}" ${c === undefined || SV.coins < c ? 'disabled' : ''}><span>${s.name}</span><em>${s.desc} · ${l}/${s.cost.length}단계</em><strong>${c === undefined ? '최고!' : `동전 ${c}`}</strong></button>`; }).join(''); }
function openShop() { mode = 'menu'; drawShop(); open('shop'); } function closeShop() { close(); mode = 'play'; } $('sClose').onclick = closeShop;
$('items').onclick = e => { const b = e.target.closest('[data-buy]'); if (!b || b.disabled) return; const s = SHOP.find(q => q.id === b.dataset.buy), c = s.cost[SV.up[s.id]]; if (c === undefined || SV.coins < c) return; SV.coins -= c; SV.up[s.id]++; P.hp = maxHp(); save(); hud(); Sound.play('win'); drawShop(); };
$('gGo').onclick = () => { close(); fade('#fff', () => { cutscene = null; enter('village'); say(TOUCH ? '타기 버튼을 누르면 팻의 등에 탈 수 있어요!' : 'R 키를 누르면 팻의 등에 탈 수 있어요!', 6); }); }; $('gRetry').onclick = () => { close(); getAgain(); };
$('eGo').onclick = () => { close(); fade('#fff', () => { cutscene = null; setPet('eagle'); enter('village'); say('R 키 또는 타기 버튼으로 강철독수리를 타 보세요!', 6); }); };
function beginIntro() { cutscene = null; startSea(false); hud(); goal(''); big('해적선이다!', '포를 쏴서 모두 물리치세요', 3); }
$('tNew').onclick = () => { Sound.start(); close(); $('title').classList.remove('on'); if (SV.started) fade('#fff', () => { if (SV.pet) setPet(SV.pet); enter('village'); big('바람 마을', '', 1.8); }); else fade('#fff', beginIntro); };
$('tHow').textContent = TOUCH ? '왼쪽을 문질러 움직이고, 오른쪽 버튼으로 점프와 공격! 오른쪽 화면을 문지르면 둘러봐요.' : '이동 WASD 또는 화살표 · 점프 스페이스(두 번 누르면 2단 점프) · 공격 J 또는 클릭 · 팻 기술 E · 팻 타기 R · 마우스를 누른 채 끌면 둘러보기';
if (SV.started) $('tNew').textContent = '이어하기';

// ---------- 매 순간 반복 ----------
function step(dt) {
  now += dt;
  if (mode !== 'menu') {
    updWorld(dt);
    if (W.id === 'sea') updSea(dt);
    if (mode === 'play') { updPlayer(dt); if (mode === 'play') { updEnemies(dt); if (boss && mode === 'play') boss.kind === 'sea' ? updSeaBoss(dt) : updBoss(dt); if (mode === 'play' && W.sea) { updOcean(dt); if (!boss) updStrikes(dt); } updPet(dt); } }
    if (mode === 'cut' && cutscene) { cutscene.t += dt; cutscene.f(cutscene.t, dt); }
    drawPlayer(dt); updPuffs(dt); updRings(dt); if (mode === 'play' || mode === 'dead') updCam(dt);
  }
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on'); if (bigT > 0 && (bigT -= dt) <= 0) $('big').classList.remove('on');
  if (pet) { const d = PETS[pet.id]; $('skillF').style.transform = `scaleY(${clamp(P.skill / d.cool, 0, 1)})`; }
  const f = W.sunDir; sun.target.position.set(P.x, P.y, P.z); sun.position.set(P.x + f.x * 50, P.y + f.y * 50, P.z + f.z * 50);
}
let last = 0, slow = 0, frames = 0;
function loop(t) { requestAnimationFrame(loop); const raw = (t - last) / 1000, dt = Math.min(raw, 0.05); last = t; if (document.hidden || window.__stop) return; const n = dt > 0.024 ? 2 : 1; for (let i = 0; i < n; i++) step(dt / n); renderer.render(scene, camera);
  // 느린 기기에서는 화면을 조금 흐리게 해서 부드럽게
  if (++frames > 60) { slow = lerp(slow, raw > 0.026 && raw < 0.3 ? 1 : 0, 0.03); if (slow > 0.7 && dpr > 0.8) { dpr = Math.max(0.8, dpr * 0.82); slow = 0; frames = 0; resize(); } } }
Sound.setOn(SV.sound); resize(); hud(); startSea(true); $('title').classList.add('on');
document.fonts?.load('40px Jua').catch(() => {}); requestAnimationFrame(loop);
// 새 버전으로 바뀌어도 진행이 남아 있도록
addEventListener('pagehide', save);
