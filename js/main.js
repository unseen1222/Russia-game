import * as THREE from 'three';
import { Input } from './engine/Input.js';
import { Physics } from './engine/Physics.js';

const audio = {
  ctx: null,
  init() { if (this.ctx) return; this.ctx = new (window.AudioContext || window.webkitAudioContext)(); },
  hit() {
    this.init(); const c = this.ctx;
    const o = c.createOscillator(); o.type = 'square';
    o.frequency.setValueAtTime(180, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(50, c.currentTime + 0.15);
    const g = c.createGain(); g.gain.setValueAtTime(0.4, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.25);
    o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.3);
  },
  swing() {
    this.init(); const c = this.ctx;
    const o = c.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(400, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(100, c.currentTime + 0.1);
    const g = c.createGain(); g.gain.setValueAtTime(0.15, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.15);
    o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.2);
  },
  pickup() {
    this.init(); const c = this.ctx;
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(660, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(1320, c.currentTime + 0.15);
    const g = c.createGain(); g.gain.setValueAtTime(0.3, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.25);
    o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.3);
  },
  hurt() {
    this.init(); const c = this.ctx;
    const o = c.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(220, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(80, c.currentTime + 0.25);
    const g = c.createGain(); g.gain.setValueAtTime(0.4, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.35);
    o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.4);
  }
};

const physics = new Physics();

// ===== СЦЕНА =====
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x9ba7b0, 0.006);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);
camera.position.set(0, 8, 14);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ===== СВЕТ =====
const ambient = new THREE.AmbientLight(0x8b9bb0, 0.5);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xfff2d0, 2.2);
sun.position.set(40, 60, 30);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -60;
sun.shadow.camera.right = 60;
sun.shadow.camera.top = 60;
sun.shadow.camera.bottom = -60;
sun.shadow.camera.far = 250;
scene.add(sun);
scene.add(sun.target);

const hemi = new THREE.HemisphereLight(0xb0c8ff, 0x4a3a20, 0.6);
scene.add(hemi);

// ===== ЗЕМЛЯ =====
const groundGeo = new THREE.PlaneGeometry(200, 200, 80, 80);
groundGeo.rotateX(-Math.PI / 2);
const gp = groundGeo.attributes.position;
for (let i = 0; i < gp.count; i++) {
  const x = gp.getX(i), z = gp.getZ(i);
  const dist = Math.hypot(x, z);
  const hill = Math.max(0, (dist - 40) * 0.05);
  gp.setY(i, Math.sin(x * 0.15) * Math.cos(z * 0.13) * hill);
}
groundGeo.computeVertexNormals();
const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ color: 0x3d5526, roughness: 0.95 }));
ground.receiveShadow = true;
scene.add(ground);

// ===== ТРАВА =====
const bladeGeo = new THREE.PlaneGeometry(0.12, 0.55, 1, 3);
const bp = bladeGeo.attributes.position;
for (let i = 0; i < bp.count; i++) {
  const y = bp.getY(i);
  bp.setZ(i, Math.pow(y + 0.275, 2) * 0.2);
}
bladeGeo.computeVertexNormals();
const grass = new THREE.InstancedMesh(
  bladeGeo,
  new THREE.MeshStandardMaterial({ color: 0x4a7a2a, side: THREE.DoubleSide, roughness: 0.85 }),
  3000
);
const dummy = new THREE.Object3D();
for (let i = 0; i < 3000; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 8 + Math.random() * 55;
  dummy.position.set(Math.cos(a) * r, 0.25, Math.sin(a) * r);
  dummy.rotation.y = Math.random() * Math.PI * 2;
  dummy.scale.setScalar(0.7 + Math.random() * 0.8);
  dummy.updateMatrix();
  grass.setMatrixAt(i, dummy.matrix);
}
grass.instanceMatrix.needsUpdate = true;
grass.receiveShadow = true;
scene.add(grass);

// ===== ДЕРЕВЬЯ =====
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 0.95 });
const leafMat = new THREE.MeshStandardMaterial({ color: 0x1e3a12, roughness: 0.9 });
for (let i = 0; i < 60; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 32 + Math.random() * 55;
  const g = new THREE.Group();
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 3.5, 7), trunkMat);
  tr.position.y = 1.75;
  tr.castShadow = true;
  g.add(tr);
  for (let j = 0; j < 4; j++) {
    const l = new THREE.Mesh(new THREE.ConeGeometry(1.7 - j * 0.35, 1.5, 8), leafMat);
    l.position.y = 3 + j * 0.9;
    l.castShadow = true;
    g.add(l);
  }
  g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
  g.rotation.y = Math.random() * Math.PI * 2;
  scene.add(g);
  physics.addCollider(new THREE.Box3(
    new THREE.Vector3(g.position.x - 0.5, 0, g.position.z - 0.5),
    new THREE.Vector3(g.position.x + 0.5, 4, g.position.z + 0.5)
  ));
}

// ===== КАМНИ =====
const rockMat = new THREE.MeshStandardMaterial({ color: 0x6a6a6a, roughness: 1, flatShading: true });
for (let i = 0; i < 25; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 20 + Math.random() * 60;
  const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4 + Math.random() * 0.6, 0), rockMat);
  rk.position.set(Math.cos(a) * r, 0.25, Math.sin(a) * r);
  rk.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
  rk.castShadow = true;
  scene.add(rk);
}

// ===== КРЕПОСТЬ =====
const logMat = new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.95 });
const roofMat = new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 1 });
const wallSegs = [
  { x: 0, z: -15, rot: 0, len: 30 },
  { x: -15, z: 0, rot: Math.PI / 2, len: 30 },
  { x: 15, z: 0, rot: Math.PI / 2, len: 30 },
  { x: -9, z: 15, rot: 0, len: 12 },
  { x: 9, z: 15, rot: 0, len: 12 }
];
for (const p of wallSegs) {
  for (let i = -p.len / 2 + 0.4; i < p.len / 2; i += 0.85) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 4.5, 7), logMat);
    log.position.set(p.x + (p.rot === 0 ? i : 0), 2.25, p.z + (p.rot ? i : 0));
    log.castShadow = true;
    log.receiveShadow = true;
    scene.add(log);
  }
  const box = new THREE.Box3();
  if (p.rot === 0) { box.min.set(p.x - p.len / 2, 0, p.z - 0.45); box.max.set(p.x + p.len / 2, 4.5, p.z + 0.45); }
  else { box.min.set(p.x - 0.45, 0, p.z - p.len / 2); box.max.set(p.x + 0.45, 4.5, p.z + p.len / 2); }
  physics.addCollider(box);
}
for (const sx of [-4.5, 4.5]) {
  const t = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 6.5, 10), logMat);
  t.position.set(sx, 3.25, 15); t.castShadow = true; scene.add(t);
  const r = new THREE.Mesh(new THREE.ConeGeometry(1.8, 2.2, 10), roofMat);
  r.position.set(sx, 7.5, 15); r.castShadow = true; scene.add(r);
  physics.addCollider(new THREE.Box3(new THREE.Vector3(sx - 1.2, 0, 13.8), new THREE.Vector3(sx + 1.2, 6.5, 16.2)));
}
for (const hp of [{ x: -8, z: -6 }, { x: 8, z: -6 }, { x: -8, z: 6 }, { x: 8, z: 6 }]) {
  const h = new THREE.Group();
  const w = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 4), logMat);
  w.position.y = 1.5; w.castShadow = true; w.receiveShadow = true; h.add(w);
  const r = new THREE.Mesh(new THREE.ConeGeometry(4, 2.5, 4), roofMat);
  r.position.y = 4.2; r.rotation.y = Math.PI / 4; r.castShadow = true; h.add(r);
  h.position.set(hp.x, 0, hp.z); scene.add(h);
  physics.addCollider(new THREE.Box3(new THREE.Vector3(hp.x - 2.5, 0, hp.z - 2), new THREE.Vector3(hp.x + 2.5, 3.2, hp.z + 2)));
}
const fire = new THREE.PointLight(0xff8020, 3, 18); fire.position.set(0, 1.2, 0); scene.add(fire);
const fireMesh = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 6), new THREE.MeshBasicMaterial({ color: 0xff6020 }));
fireMesh.position.set(0, 0.5, 0); scene.add(fireMesh);

// ===== КОРАБЛЬ =====
const ship = new THREE.Group();
ship.add(new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 12), logMat));
const bow = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.5, 6), logMat);
bow.rotation.x = -Math.PI / 2.2; bow.position.set(0, 1.8, -7.5); ship.add(bow);
const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 8, 6), logMat); mast.position.y = 4; ship.add(mast);
const sail = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.8), new THREE.MeshStandardMaterial({ color: 0xd8ccb0, side: THREE.DoubleSide }));
sail.position.y = 5; sail.rotation.y = Math.PI / 2; ship.add(sail);
ship.position.set(35, 0.2, -10); ship.rotation.y = Math.PI / 2; scene.add(ship);

// ===== ВОДА =====
const water = new THREE.Mesh(new THREE.PlaneGeometry(30, 80), new THREE.MeshStandardMaterial({ color: 0x2a5a7a, roughness: 0.2, metalness: 0.4, transparent: true, opacity: 0.85 }));
water.rotation.x = -Math.PI / 2; water.position.set(45, 0.05, 0); scene.add(water);

// ===== ИГРОК =====
const player = {
  mesh: new THREE.Group(),
  health: 100, maxHealth: 100, stamina: 100, maxStamina: 100,
  velocity: new THREE.Vector3(), grounded: true, facing: 0, radius: 0.4,
  state: 'idle', attackCooldown: 0, dodgeCooldown: 0, invuln: 0, dead: false,
  comboStep: 0, comboTimer: 0, hitStop: 0, walkPhase: 0,
  stats: { strength: 1, defense: 1 }, xp: 0, level: 1, inventory: [],
  build() {
    const g = this.mesh;
    const cloth = new THREE.MeshStandardMaterial({ color: 0x3d2a1a, roughness: 0.9 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xd8a67a, roughness: 0.7 });
    const leather = new THREE.MeshStandardMaterial({ color: 0x2a1a0a, roughness: 0.8 });
    const metal = new THREE.MeshStandardMaterial({ color: 0xc0c0c0, metalness: 0.95, roughness: 0.3 });
    this.legL = new THREE.Group(); this.legR = new THREE.Group();
    for (const [leg, sx] of [[this.legL, -0.13], [this.legR, 0.13]]) {
      const u = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.45, 3, 6), cloth);
      u.position.y = -0.3; u.castShadow = true; leg.add(u);
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.32), leather);
      b.position.set(0, -0.65, 0.05); b.castShadow = true; leg.add(b);
      leg.position.set(sx, 0.9, 0); g.add(leg);
    }
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.5, 4, 8), cloth);
    torso.position.y = 1.25; torso.castShadow = true; g.add(torso);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 12), leather);
    belt.position.y = 0.95; g.add(belt);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), skin);
    head.position.y = 1.72; head.castShadow = true; g.add(head);
    for (const sx of [-0.07, 0.07]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), new THREE.MeshStandardMaterial({ color: 0x111111 }));
      e.position.set(sx, 1.74, 0.18); g.add(e);
    }
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0x5a3a1a }));
    beard.position.set(0, 1.54, 0.15); beard.rotation.x = 0.15; g.add(beard);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.15, 12), new THREE.MeshStandardMaterial({ color: 0x7a4a2a }));
    hat.position.y = 1.88; g.add(hat);
    const fur = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 6, 12), new THREE.MeshStandardMaterial({ color: 0x8a8a8a }));
    fur.rotation.x = Math.PI / 2; fur.position.y = 1.82; g.add(fur);
    this.armL = new THREE.Group(); this.armR = new THREE.Group();
    for (const [arm, sx] of [[this.armL, -0.34], [this.armR, 0.34]]) {
      const u = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.42, 3, 6), cloth);
      u.position.y = -0.25; u.castShadow = true; arm.add(u);
      arm.position.set(sx, 1.5, 0); g.add(arm);
    }
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 12), new THREE.MeshStandardMaterial({ color: 0x8b1a1a, roughness: 0.7 }));
    shield.rotation.x = Math.PI / 2; shield.position.set(-0.08, -0.5, 0.1); this.armL.add(shield);
    const sword = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.75, 0.1), metal);
    blade.position.y = 0.5; sword.add(blade);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.22), metal);
    guard.position.y = 0.12; sword.add(guard);
    sword.position.set(0, -0.55, 0.05); this.armR.add(sword);
    g.position.set(0, 0, 28); scene.add(g);
  },
  update(dt, time) {
    if (this.dead) { updateBars(); return; }
    if (this.hitStop > 0) { this.hitStop -= dt; dt *= 0.05; }
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.comboTimer = Math.max(0, this.comboTimer - dt);
    if (this.comboTimer <= 0) this.comboStep = 0;
    const mv = input.getMove();
    const camDir = new THREE.Vector3(); camera.getWorldDirection(camDir); camDir.y = 0; camDir.normalize();
    const camRight = new THREE.Vector3().crossVectors(camDir, new THREE.Vector3(0, 1, 0)).normalize();
    const moveDir = new THREE.Vector3().addScaledVector(camDir, -mv.z).addScaledVector(camRight, mv.x);
    const moving = moveDir.lengthSq() > 0.01;
    if (moving) { moveDir.normalize(); this.facing = Math.atan2(moveDir.x, moveDir.z); }
    if (input.act.dodge && this.dodgeCooldown <= 0 && this.stamina >= 25) {
      const dir = moving ? moveDir.clone() : new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
      this.velocity.addScaledVector(dir, 14);
      this.stamina -= 25; this.dodgeCooldown = 0.8; this.invuln = 0.35; audio.swing();
    }
    if (input.act.jump && this.grounded && this.stamina >= 10) {
      this.velocity.y = 8; this.grounded = false; this.stamina -= 10; input.act.jump = false;
    }
    const blocking = input.act.block && this.stamina > 0 && this.grounded;
    this.state = blocking ? 'block' : (moving ? (input.isRunning() ? 'run' : 'walk') : 'idle');
    if (input.act.attack && this.attackCooldown <= 0 && this.stamina >= 15 && !blocking) this.doAttack();
    input.act.attack = false;
    this.velocity.y += physics.gravity * dt;
    const hVel = new THREE.Vector3(); if (moving && !blocking) hVel.copy(moveDir).multiplyScalar(input.isRunning() ? 7.5 : 4.0);
    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, hVel.x, Math.min(1, dt * 12));
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, hVel.z, Math.min(1, dt * 12));
    const delta = new THREE.Vector3(this.velocity.x * dt, 0, this.velocity.z * dt);
    const res = physics.resolve(this.mesh.position, this.radius, delta);
    this.mesh.position.x = res.position.x; this.mesh.position.z = res.position.z;
    this.mesh.position.y += this.velocity.y * dt;
    const gy = physics.ground(this.mesh.position.x, this.mesh.position.z);
    if (this.mesh.position.y <= gy) { this.mesh.position.y = gy; this.velocity.y = 0; this.grounded = true; }
    else this.grounded = false;
    if (this.state !== 'run' && this.state !== 'dodge' && this.state !== 'attack') this.stamina = Math.min(this.maxStamina, this.stamina + dt * 15);
    const targetRot = this.facing; const diff = ((targetRot - this.mesh.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
    this.mesh.rotation.y += diff * Math.min(1, dt * 12);
    this.animate(time, moving);
    updateBars();
  },
  doAttack() {
    this.comboStep++; if (this.comboStep > 3) this.comboStep = 1; this.comboTimer = 1.2;
    const heavy = this.comboStep === 3;
    this.state = 'attack'; this.attackCooldown = heavy ? 0.75 : 0.4; this.stamina -= 15; audio.swing();
    this.attackAnim = 0; this.attackActive = true; this.attackHeavy = heavy;
    const range = heavy ? 2.8 : 2.2, arc = heavy ? Math.PI * 0.9 : Math.PI * 0.7;
    const forward = new THREE.Vector3(Math.sin(this.mesh.rotation.y), 0, Math.cos(this.mesh.rotation.y));
    let hitAny = false;
    for (const e of enemies) {
      if (!e.alive) continue;
      const to = e.mesh.position.clone().sub(this.mesh.position); to.y = 0; const dist = to.length();
      if (dist < range) {
        to.normalize();
        if (to.dot(forward) > Math.cos(arc / 2)) {
          const dmg = 20 * this.stats.strength * (heavy ? 2.2 : 1);
          e.takeDamage(dmg, forward);
          e.mesh.position.addScaledVector(forward, heavy ? 1.2 : 0.5);
          hitAny = true;
        }
      }
    }
    if (hitAny) { this.hitStop = heavy ? 0.12 : 0.05; audio.hit(); }
  },
  animate(time, moving) {
    const speed = Math.hypot(this.velocity.x, this.velocity.z);
    if (moving) this.walkPhase += speed * 0.6 * 0.016; else this.walkPhase += 0.016;
    const legSwing = moving ? Math.sin(this.walkPhase * 10) * 0.7 : 0;
    const armSwing = moving ? Math.sin(this.walkPhase * 10) * 0.5 : 0;
    if (this.legL && this.legR) { this.legL.rotation.x = legSwing; this.legR.rotation.x = -legSwing; }
    if (!this.attackActive && this.state !== 'block') { this.armL.rotation.x = -armSwing; this.armR.rotation.x = armSwing; }
    this.mesh.rotation.z = input.isRunning() && moving ? -0.15 : 0;
    if (this.attackActive) {
      this.attackAnim += this.attackHeavy ? 0.06 : 0.09; const a = this.attackAnim;
      if (a < 0.5) this.armR.rotation.x = -2.7 * (a / 0.5);
      else if (a < 1) this.armR.rotation.x = -2.7 + 4.5 * ((a - 0.5) / 0.5);
      else if (a < 1.5) this.armR.rotation.x = 1.8 * (1 - (a - 1) / 0.5);
      else { this.attackActive = false; this.attackAnim = 0; this.armR.rotation.x = 0; }
    } else if (this.state === 'block') { this.armL.rotation.x = -1.4; this.armR.rotation.x = -0.5; }
  },
  takeDamage(amount, fromDir) {
    if (this.invuln > 0 || this.dead) return;
    const blocking = this.state === 'block'; let dmg = amount;
    if (blocking) {
      const forward = new THREE.Vector3(Math.sin(this.mesh.rotation.y), 0, Math.cos(this.mesh.rotation.y));
      if (fromDir && forward.dot(fromDir.clone().normalize()) > 0.2) { dmg *= 0.25; this.stamina = Math.max(0, this.stamina - 20); }
    }
    this.health -= dmg / this.stats.defense; this.invuln = 0.4; audio.hit();
    if (this.health <= 0) { this.health = 0; this.dead = true; this.mesh.rotation.x = -Math.PI / 2; this.mesh.position.y = 0.3; }
    updateBars();
  },
  heal(a) { this.health = Math.min(this.maxHealth, this.health + a); updateBars(); },
  respawn() {
    this.health = this.maxHealth; this.stamina = this.maxStamina; this.dead = false; this.state = 'idle';
    this.mesh.rotation.x = 0; this.mesh.rotation.y = 0; this.mesh.position.set(0, 0, 28);
    this.velocity.set(0, 0, 0); updateBars();
  }
};

player.build();
const input = new Input();

// ===== КАМЕРА =====
const cameraCtrl = {
  yaw: 0, pitch: 0.35, dist: 7, sens: 0.0025,
  update(dt) {
    const r = input.getCam();
    this.yaw -= r.dx * this.sens;
    this.pitch += r.dy * this.sens;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -0.2, 1.2);
    const tx = player.mesh.position.x;
    const ty = player.mesh.position.y + 1.6;
    const tz = player.mesh.position.z;
    const desired = new THREE.Vector3(
      tx + Math.sin(this.yaw) * Math.cos(this.pitch) * this.dist,
      ty + Math.sin(this.pitch) * this.dist + 1.3,
      tz + Math.cos(this.yaw) * Math.cos(this.pitch) * this.dist
    );
    camera.position.lerp(desired, Math.min(1, dt * 10));
    camera.lookAt(tx, ty, tz);
  }
};

// ===== NPC и ВРАГИ =====
const npcs = [];
const enemies = [];
let bossSpawned = false;
let quests = [];
let currentQuest = 0;
let miniCanvas = null;

function makeNPCMesh(opts) {
  const g = new THREE.Group();
  const robe = new THREE.MeshStandardMaterial({ color: opts.robe, roughness: 0.95 });
  const skin = new THREE.MeshStandardMaterial({ color: opts.skin, roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.65, 4, 8), robe);
  body.position.y = 1.15; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), skin);
  head.position.y = 1.72; head.castShadow = true; g.add(head);
  if (opts.beard) {
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.35, 8), new THREE.MeshStandardMaterial({ color: 0xaaaaaa }));
    b.position.set(0, 1.52, 0.15); b.rotation.x = 0.15; g.add(b);
  }
  if (opts.hat) {
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.35, 6), robe);
    h.position.y = 1.95; g.add(h);
  }
  for (const sx of [-0.14, 0.14]) {
    const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.55, 3, 6), robe);
    l.position.set(sx, 0.45, 0); g.add(l);
  }
  if (opts.scale) g.scale.setScalar(opts.scale);
  return g;
}

function addNameTag(mesh, name, color = 0xffffff) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, 256, 64);
  ctx.font = 'bold 28px Georgia'; ctx.textAlign = 'center';
  ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
  ctx.fillText(name, 128, 42);
  const tex = new THREE.CanvasTexture(c);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sp.scale.set(2.2, 0.55, 1); sp.position.y = 2.4; mesh.add(sp);
}

function makeEnemyMesh(isBoss = false) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: isBoss ? 0x2a1a1a : 0x4a1a1a, roughness: 0.85 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.7, 4, 8), bodyMat);
  body.position.y = 1.15; body.castShadow = true; g.add(body);
  const helm = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65),
    new THREE.MeshStandardMaterial({ color: 0x9a9a9a, metalness: 0.85 })
  );
  helm.position.y = 1.82; g.add(helm);
  const axe = new THREE.Group();
  axe.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6), bodyMat));
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.35), new THREE.MeshStandardMaterial({ color: 0xaaaaaa, metalness: 0.8 }));
  blade.position.set(0, 0.35, 0.15); axe.add(blade);
  axe.position.set(0.5, 1.1, 0.2); axe.rotation.z = 0.3; g.add(axe);
  if (isBoss) g.scale.setScalar(1.35);
  return g;
}

function makeEnemy(mesh, hp, dmg, speed, isBoss = false) {
  return {
    mesh, alive: true, health: hp, maxHealth: hp, speed,
    attackRange: 1.9, attackCooldown: 0, aggroRange: 25,
    damage: dmg, state: 'idle', isBoss,
    takeDamage(d, dir) {
      if (!this.alive) return;
      this.health -= d;
      if (dir) this.mesh.position.addScaledVector(dir, 0.4);
      if (this.health <= 0) {
        this.alive = false;
        this.mesh.rotation.x = -Math.PI / 2;
        this.mesh.position.y = 0.3;
        player.addXP(this.isBoss ? 150 : 25);
        setTimeout(() => { if (this.mesh.parent) scene.remove(this.mesh); }, 3000);
      }
    }
  };
}

// Гостомысл
const elder = makeNPCMesh({ robe: 0x3a2a5a, skin: 0xd8a67a, beard: true, hat: true });
elder.position.set(0, 0, 8); scene.add(elder); addNameTag(elder, 'Гостомысл');
npcs.push({
  mesh: elder, name: 'Гостомысл', title: 'Посадник', interactable: true,
  dialogue: [
    { text: 'Наконец-то! Воин, ты вовремя. Варяги уже на подходе.' },
    { text: 'Их вождь — свирепый Хальфдан. Он поведёт своих людей на крепость.' },
    { text: 'Возьми меч и защити Ладогу. Как отобьём их — решим, кого позвать княжить.' }
  ],
  currentLine: 0,
  onInteract: () => {
    openDialogue(this, () => { completeQuest('q2'); startQuest(2); spawnEnemies(); });
  }
});

// Рюрик
const rurik = makeNPCMesh({ robe: 0x2a1a1a, skin: 0xd8a67a, scale: 1.15, beard: true });
rurik.position.set(30, 0.2, -10); scene.add(rurik); addNameTag(rurik, 'Рюрик', 0xe0b73c);
npcs.push({
  mesh: rurik, name: 'Рюрик', title: 'Князь варяжский', interactable: true,
  dialogue: [
    { text: 'Я — Рюрик, конунг. Вы отбили налётчиков — это достойно уважения.' },
    { text: 'Ваши земли богаты, но без твёрдой руки здесь будет смута.' },
    { text: 'Я остаюсь. И ты останешься при мне — воином моим.' }
  ],
  currentLine: 0,
  onInteract: () => {
    openDialogue(this, () => { completeQuest('q5'); toast('Глава I завершена', 'Призвание Рюрика'); });
  }
});

// Сундук
const chest = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.8), new THREE.MeshStandardMaterial({ color: 0x5a3a1e }));
chest.position.set(-10, 0.4, 0); chest.castShadow = true; scene.add(chest);
const chestInteract = {
  mesh: chest, prompt: 'Открыть сундук', removed: false,
  onInteract: () => {
    player.heal(50); audio.pickup(); toast('Найдено', '+50 HP');
    scene.remove(chest); chestInteract.removed = true;
  }
};

function spawnEnemies() {
  const positions = [{ x: 12, z: 18 }, { x: 16, z: 16 }, { x: 20, z: 14 }];
  for (const ep of positions) {
    const e = makeEnemyMesh();
    e.position.set(ep.x, 0, ep.z); scene.add(e);
    enemies.push(makeEnemy(e, 80, 14, 3.0));
  }
}

function spawnBoss() {
  if (bossSpawned) return;
  bossSpawned = true;
  const b = makeEnemyMesh(true);
  b.position.set(14, 0, 20);
  scene.add(b);
  addNameTag(b, 'Хальфдан', 0xc0392b);
  enemies.push(makeEnemy(b, 260, 26, 2.6, true));
  toast('Вождь варягов!', 'Хальфдан вступил в бой!');
}

// ===== КВЕСТЫ =====
  

function setupQuests() {
  quests = [
    { id: 'q1', title: 'Прибытие в Ладогу', text: 'Войдите в крепость через ворота', done: false },
    { id: 'q2', title: 'Разговор с посадником', text: 'Найдите Гостомысла у костра', done: false },
    { id: 'q3', title: 'Нашествие варягов', text: 'Отразите атаку врагов', done: false },
    { id: 'q4', title: 'Главарь варягов', text: 'Убейте вождя налётчиков', done: false },
    { id: 'q5', title: 'Встреча с князем', text: 'Поговорите с Рюриком у корабля', done: false }
  ];
  currentQuest = 0;
}

function startQuest(i) {
  currentQuest = i;
  const q = quests[i]; if (!q) return;
  const qt = document.getElementById('quest-title');
  const qo = document.getElementById('quest-objective');
  if (qt) qt.textContent = q.title;
  if (qo) qo.textContent = q.text;
}

function completeQuest(id) {
  const q = quests.find(q => q.id === id);
  if (q) q.done = true;
}

// ===== ДИАЛОГИ =====
const dialogue = {
  active: false, npc: null, cb: null,
  open(npc, cb) {
    this.active = true;
    this.npc = npc;
    this.cb = cb || null;
    npc.currentLine = 0;
    document.getElementById('dialogue-box').classList.remove('hidden');
    this.show();
  },
  show() {
    const npc = this.npc; if (!npc) return;
    const line = npc.dialogue[npc.currentLine];
    const sp = document.querySelector('.dialogue-speaker');
    const tx = document.querySelector('.dialogue-text');
    const ch = document.querySelector('.dialogue-choices');
    if (!sp || !tx || !ch) {
      console.log('DIALOGUE ELEMENTS MISSING');
      return;
    }
    sp.textContent = npc.title ? npc.name + ' — ' + npc.title : npc.name;
    tx.textContent = line.text;
    ch.innerHTML = '';
    if (npc.currentLine >= npc.dialogue.length - 1) {
      const b = document.createElement('button');
      b.textContent = 'Завершить разговор';
      b.onclick = (e) => { e.stopPropagation(); this.close(); };
      ch.appendChild(b);
    } else {
      const b = document.createElement('button');
      b.textContent = 'Далее ▸';
      b.onclick = (e) => { e.stopPropagation(); npc.currentLine++; this.show(); };
      ch.appendChild(b);
    }
  },
  close() {
    document.getElementById('dialogue-box').classList.add('hidden');
    this.active = false;
    const cb = this.cb;
    this.npc = null;
    this.cb = null;
    if (cb) cb();
  }
};
  
  show() {
    const npc = this.npc; if (!npc) return;
    const line = npc.dialogue[npc.currentLine];
    document.querySelector('.dialogue-speaker').textContent = npc.title ? `${npc.name} — ${npc.title}` : npc.name;
    document.querySelector('.dialogue-text').textContent = line.text;
    document.querySelector('.dialogue-choices').innerHTML = '';
    if (npc.currentLine >= npc.dialogue.length - 1) {
      const b = document.createElement('button');
      b.textContent = 'Завершить разговор';
      b.onclick = e => { e.stopPropagation(); this.close(); };
      document.querySelector('.dialogue-choices').appendChild(b);
    } else {
      const b = document.createElement('button');
      b.textContent = 'Далее ▸';
      b.onclick = e => { e.stopPropagation(); npc.currentLine++; this.show(); };
      document.querySelector('.dialogue-choices').appendChild(b);
    }
  },
  close() {
    document.getElementById('dialogue-box').classList.add('hidden');
    this.active = false;
    const cb = this.cb;
    this.npc = null; this.cb = null;
    if (cb) cb();
  }
};

document.getElementById('dialogue-box').addEventListener('click', () => {
  if (dialogue.npc && dialogue.npc.currentLine < dialogue.npc.dialogue.length - 1) {
    dialogue.npc.currentLine++;
    dialogue.show();
  }
});

function openDialogue(npc, cb) { dialogue.open(npc, cb); }

// ===== ТОСТЫ =====
let toastTimeout;
function toast(t, x) {
  const el = document.getElementById('achievement-toast');
  if (!el) return;
  el.innerHTML = `<strong>${t}</strong><br>${x}`;
  el.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.add('hidden'), 3500);
}

// ===== МИНИ-КАРТА =====
function drawMiniMap() {
  const el = document.getElementById('minimap'); if (!el) return;
  if (!miniCanvas) {
    miniCanvas = document.createElement('canvas');
    miniCanvas.width = 86; miniCanvas.height = 86;
    miniCanvas.style.display = 'block';
    el.appendChild(miniCanvas);
  }
  const ctx = miniCanvas.getContext('2d');
  const s = 86, cx = 43, cy = 43, sc = 2.0;
  ctx.fillStyle = 'rgba(26,20,16,0.85)'; ctx.fillRect(0, 0, s, s);
  const wp = player.mesh.position;
  ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 1.5;
  const corners = [[-15, -15], [15, -15], [15, 15], [-15, 15]];
  ctx.beginPath();
  corners.forEach((p, i) => {
    const x = (p[0] - wp.x) * sc + cx, z = (p[1] - wp.z) * sc + cy;
    if (i === 0) ctx.moveTo(x, z); else ctx.lineTo(x, z);
  });
  ctx.closePath(); ctx.stroke();
  for (const e of enemies) {
    if (!e.alive) continue;
    const x = (e.mesh.position.x - wp.x) * sc + cx;
    const z = (e.mesh.position.z - wp.z) * sc + cy;
    if (x > -5 && x < s + 5 && z > -5 && z < s + 5) {
      ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(x, z, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (const n of npcs) {
    const x = (n.mesh.position.x - wp.x) * sc + cx;
    const z = (n.mesh.position.z - wp.z) * sc + cy;
    if (x > -5 && x < s + 5 && z > -5 && z < s + 5) {
      ctx.fillStyle = n.name === 'Рюрик' ? '#e0b73c' : '#6ab04c';
      ctx.beginPath(); ctx.arc(x, z, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-player.mesh.rotation.y);
  ctx.fillStyle = '#e0b73c';
  ctx.beginPath();
  ctx.moveTo(0, -5); ctx.lineTo(-3.5, 3.5); ctx.lineTo(0, 1); ctx.lineTo(3.5, 3.5);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ===== БОЛЬШАЯ КАРТА =====
function drawMap() {
  const c = document.getElementById('map-canvas'); if (!c) return;
  const ctx = c.getContext('2d');
  const s = Math.min(c.clientWidth, c.clientHeight);
  c.width = s; c.height = s;
  const cx = s / 2, cy = s / 2, sc = s / 100;
  ctx.fillStyle = '#2a3a1a'; ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 3;
  ctx.strokeRect(cx - 15 * sc, cy - 15 * sc, 30 * sc, 30 * sc);
  ctx.fillStyle = '#5a3a1e';
  for (const h of [{ x: -8, z: -6, w: 5, d: 4 }, { x: 8, z: -6, w: 5, d: 4 }, { x: -8, z: 6, w: 5, d: 4 }, { x: 8, z: 6, w: 5, d: 4 }])
    ctx.fillRect(cx + (h.x - h.w / 2) * sc, cy + (h.z - h.d / 2) * sc, h.w * sc, h.d * sc);
  ctx.fillStyle = '#ff8020'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
  for (const n of npcs) {
    const nx = cx + n.mesh.position.x * sc, ny = cy + n.mesh.position.z * sc;
    ctx.fillStyle = n.name === 'Рюрик' ? '#e0b73c' : '#6ab04c';
    ctx.beginPath(); ctx.arc(nx, ny, 4, 0, Math.PI * 2); ctx.fill();
  }
  for (const e of enemies) {
    if (!e.alive) continue;
    ctx.fillStyle = '#c0392b'; ctx.beginPath();
    ctx.arc(cx + e.mesh.position.x * sc, cy + e.mesh.position.z * sc, 4, 0, Math.PI * 2); ctx.fill();
  }
  const px = cx + player.mesh.position.x * sc, py = cy + player.mesh.position.z * sc;
  ctx.save(); ctx.translate(px, py); ctx.rotate(-player.mesh.rotation.y);
  ctx.fillStyle = '#e0b73c'; ctx.beginPath();
  ctx.moveTo(0, -8); ctx.lineTo(-5, 5); ctx.lineTo(0, 2); ctx.lineTo(5, 5);
  ctx.closePath(); ctx.fill(); ctx.restore();
}

function toggleMap() {
  const p = document.getElementById('map-panel');
  if (p) { p.classList.toggle('hidden'); if (!p.classList.contains('hidden')) drawMap(); }
}

function toggleInventory() {
  const p = document.getElementById('inventory-panel');
  if (p) p.classList.toggle('hidden');
}

// ===== ГЛАВНЫЙ ЦИКЛ =====
const clock = new THREE.Clock();
let elapsed = 0;
let running = false;

function respawn() {
  document.getElementById('death-screen').classList.add('hidden');
  player.respawn();
  running = true; clock.start(); loop();
}

function updateEnemies(dt) {
  for (const e of enemies) {
    if (!e.alive) continue;
    const pPos = player.mesh.position;
    const ePos = e.mesh.position;
    const toP = pPos.clone().sub(ePos); toP.y = 0;
    const dist = toP.length();
    e.attackCooldown = Math.max(0, e.attackCooldown - dt);
    if (dist < e.aggroRange) {
      if (dist > e.attackRange) {
        toP.normalize();
        ePos.addScaledVector(toP, e.speed * dt);
        e.mesh.rotation.y = Math.atan2(toP.x, toP.z);
      } else if (e.attackCooldown <= 0) {
        e.attackCooldown = e.isBoss ? 1.2 : 1.5;
        setTimeout(() => {
          if (!e.alive) return;
          if (player.mesh.position.distanceTo(ePos) < e.attackRange + 0.6) {
            const dir = player.mesh.position.clone().sub(ePos).normalize();
            player.takeDamage(e.damage, dir);
          }
        }, 300);
      }
    }
  }
}

function checkQuestsAndBoss() {
  const p = player.mesh.position;
  if (!quests[0].done && p.z < 14) {
    completeQuest('q1'); startQuest(1);
  }
  if (quests[2].done && !bossSpawned && enemies.filter(e => e.alive && !e.isBoss).length === 0) {
    spawnBoss();
  }
  if (bossSpawned && enemies.filter(e => e.alive).length === 0 && !quests[4].done) {
    completeQuest('q3'); completeQuest('q4'); startQuest(4);
    toast('Победа!', 'Идите к драккару — Рюрик ждёт.');
  }
}

function checkInteraction() {
  const p = document.getElementById('interaction-prompt'); if (!p) return;
  let nearest = null, bd = 2.5;
  const pos = player.mesh.position;
  for (const n of npcs) {
    if (!n.interactable) continue;
    const d = n.mesh.position.distanceTo(pos);
    if (d < bd) { bd = d; nearest = { target: n }; }
  }
  if (!chestInteract.removed) {
    const d = chestInteract.mesh.position.distanceTo(pos);
    if (d < bd) { bd = d; nearest = { target: chestInteract }; }
  }
  if (nearest) {
    p.textContent = nearest.target.prompt || 'E — поговорить';
    p.classList.remove('hidden');
    if (input.consumeInteract()) nearest.target.onInteract();
  } else {
    p.classList.add('hidden');
  }
}

function updateBars() {
  const hf = document.getElementById('health-fill');
  const ht = document.getElementById('health-text');
  const sf = document.getElementById('stamina-fill');
  if (hf) hf.style.width = `${(player.health / player.maxHealth) * 100}%`;
  if (ht) ht.textContent = Math.ceil(player.health);
  if (sf) sf.style.width = `${(player.stamina / player.maxStamina) * 100}%`;
}

function loop() {
  if (!running) return;
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, clock.getDelta());
  elapsed += dt;
  const t = (0.25 + elapsed * 0.002) % 1;
  const ang = t * Math.PI * 2 - Math.PI / 2;
  const sunY = Math.sin(ang) * 80, sunX = Math.cos(ang) * 60;
  sun.position.set(sunX, sunY + 10, 30);
  sun.target.position.set(0, 0, 0);
  const day = THREE.MathUtils.clamp(sunY / 60, 0, 1);
  sun.intensity = 0.3 + day * 2.2;
  ambient.intensity = 0.2 + day * 0.5;
  hemi.intensity = 0.2 + day * 0.6;
  if (scene.fog) scene.fog.color.setHex(0x9ba7b0).lerp(new THREE.Color(0x1a2030), 1 - day);
  fire.intensity = day < 0.2 ? 3 + Math.sin(elapsed * 12) * 0.5 : 1.5;
  player.update(dt, elapsed);
  cameraCtrl.update(dt);
  updateEnemies(dt);
  checkQuestsAndBoss();
  checkInteraction();
  drawMiniMap();
  if (player.dead && document.getElementById('death-screen').classList.contains('hidden')) {
    document.getElementById('death-screen').classList.remove('hidden');
    running = false;
  }
  renderer.render(scene, camera);
}

// ===== КНОПКИ =====
const btnNew = document.getElementById('btn-new-game');
if (btnNew) btnNew.onclick = () => {
  document.getElementById('main-menu').classList.add('hidden');
  document.getElementById('chapter-intro').classList.remove('hidden');
};

const btnStart = document.getElementById('btn-start-chapter');
if (btnStart) btnStart.onclick = () => {
  document.getElementById('chapter-intro').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
  if (matchMedia('(hover: none), (pointer: coarse)').matches) {
    const mc = document.getElementById('mobile-controls');
    if (mc) mc.classList.remove('hidden');
  }
  audio.init();
  setupQuests();
  startQuest(0);
  running = true;
  clock.start();
  loop();
};

const btnPause = document.getElementById('btn-pause');
if (btnPause) btnPause.onclick = () => {
  running = !running;
  if (running) { clock.start(); loop(); }
};

const btnMap = document.getElementById('btn-map-mobile');
if (btnMap) btnMap.onclick = toggleMap;
const btnInv = document.getElementById('btn-inv-mobile');
if (btnInv) btnInv.onclick = toggleInventory;
const btnCloseMap = document.getElementById('btn-close-map');
if (btnCloseMap) btnCloseMap.onclick = toggleMap;
const btnCloseInv = document.getElementById('btn-close-inv');
if (btnCloseInv) btnCloseInv.onclick = toggleInventory;
const btnRespawn = document.getElementById('btn-respawn');
if (btnRespawn) btnRespawn.onclick = respawn;

updateBars();
  
