import * as THREE from 'three';
import { Input } from './engine/Input.js';
import { Physics } from './engine/Physics.js';

const audio = {
  ctx: null,
  init() { if (this.ctx) return; this.ctx = new (window.AudioContext || window.webkitAudioContext)(); },
  hit() { this.init(); const c = this.ctx; const o = c.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(180, c.currentTime); o.frequency.exponentialRampToValueAtTime(50, c.currentTime + 0.15); const g = c.createGain(); g.gain.setValueAtTime(0.4, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.25); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.3); },
  swing() { this.init(); const c = this.ctx; const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(400, c.currentTime); o.frequency.exponentialRampToValueAtTime(100, c.currentTime + 0.1); const g = c.createGain(); g.gain.setValueAtTime(0.15, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.15); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.2); },
  pickup() { this.init(); const c = this.ctx; const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(660, c.currentTime); o.frequency.exponentialRampToValueAtTime(1320, c.currentTime + 0.15); const g = c.createGain(); g.gain.setValueAtTime(0.3, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.25); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.3); },
  hurt() { this.init(); const c = this.ctx; const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(220, c.currentTime); o.frequency.exponentialRampToValueAtTime(80, c.currentTime + 0.25); const g = c.createGain(); g.gain.setValueAtTime(0.4, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.35); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.4); }
};

const physics = new Physics();
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x9ba7b0, 0.006);
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);
camera.position.set(0, 8, 14);
window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });

const ambient = new THREE.AmbientLight(0x8b9bb0, 0.5); scene.add(ambient);
const sun = new THREE.DirectionalLight(0xfff2d0, 2.2);
sun.position.set(40, 60, 30); sun.castShadow = true;
scene.add(sun); scene.add(sun.target);
const hemi = new THREE.HemisphereLight(0xb0c8ff, 0x4a3a20, 0.6); scene.add(hemi);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x3d5526 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

// Трава
const grass = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.12, 0.55), new THREE.MeshStandardMaterial({ color: 0x4a7a2a, side: THREE.DoubleSide }), 1500);
const dummy = new THREE.Object3D();
for (let i = 0; i < 1500; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 8 + Math.random() * 50;
  dummy.position.set(Math.cos(a) * r, 0.25, Math.sin(a) * r);
  dummy.rotation.y = Math.random() * Math.PI * 2;
  dummy.updateMatrix();
  grass.setMatrixAt(i, dummy.matrix);
}
scene.add(grass);

// Деревья
for (let i = 0; i < 30; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 30 + Math.random() * 50;
  const g = new THREE.Group();
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 3.5, 6), new THREE.MeshStandardMaterial({ color: 0x3a2412 }));
  tr.position.y = 1.75; g.add(tr);
  const l = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2, 7), new THREE.MeshStandardMaterial({ color: 0x1e3a12 }));
  l.position.y = 3.5; g.add(l);
  g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
  scene.add(g);
}

// Крепость
const logMat = new THREE.MeshStandardMaterial({ color: 0x5a3a1e });
const walls = [{ x: 0, z: -15, rot: 0, len: 30 }, { x: -15, z: 0, rot: Math.PI / 2, len: 30 }, { x: 15, z: 0, rot: Math.PI / 2, len: 30 }, { x: -9, z: 15, rot: 0, len: 12 }, { x: 9, z: 15, rot: 0, len: 12 }];
for (const p of walls) {
  for (let i = -p.len / 2 + 0.4; i < p.len / 2; i += 0.85) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 4.5, 6), logMat);
    log.position.set(p.x + (p.rot === 0 ? i : 0), 2.25, p.z + (p.rot ? i : 0));
    scene.add(log);
  }
  const box = new THREE.Box3();
  if (p.rot === 0) { box.min.set(p.x - p.len / 2, 0, p.z - 0.45); box.max.set(p.x + p.len / 2, 4.5, p.z + 0.45); }
  else { box.min.set(p.x - 0.45, 0, p.z - p.len / 2); box.max.set(p.x + 0.45, 4.5, p.z + p.len / 2); }
  physics.addCollider(box);
}
for (const hp of [{ x: -8, z: -6 }, { x: 8, z: -6 }, { x: -8, z: 6 }, { x: 8, z: 6 }]) {
  const w = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 4), logMat);
  w.position.set(hp.x, 1.5, hp.z); scene.add(w);
  physics.addCollider(new THREE.Box3(new THREE.Vector3(hp.x - 2.5, 0, hp.z - 2), new THREE.Vector3(hp.x + 2.5, 3, hp.z + 2)));
}

// Игрок
const player = {
  mesh: new THREE.Group(),
  health: 100, maxHealth: 100, stamina: 100, maxStamina: 100,
  velocity: new THREE.Vector3(), grounded: true, facing: 0, radius: 0.4,
  state: 'idle', attackCooldown: 0, dodgeCooldown: 0, invuln: 0, dead: false,
  comboTimer: 0, hitStop: 0,
  stats: { strength: 1, defense: 1 }, xp: 0, level: 1,
  build() {
    const g = this.mesh;
    const cloth = new THREE.MeshStandardMaterial({ color: 0x3d2a1a });
    const skin = new THREE.MeshStandardMaterial({ color: 0xd8a67a });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.7, 4, 8), cloth);
    body.position.y = 1.15; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), skin);
    head.position.y = 1.72; g.add(head);
    this.legL = new THREE.Group(); this.legR = new THREE.Group();
    this.legL.position.set(-0.13, 0.9, 0); this.legR.position.set(0.13, 0.9, 0);
    this.legL.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.5, 3, 6), cloth));
    this.legR.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.5, 3, 6), cloth));
    g.add(this.legL); g.add(this.legR);
    this.armL = new THREE.Group(); this.armR = new THREE.Group();
    this.armL.position.set(-0.34, 1.5, 0); this.armR.position.set(0.34, 1.5, 0);
    this.armL.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.42, 3, 6), cloth));
    this.armR.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.42, 3, 6), cloth));
    g.add(this.armL); g.add(this.armR);
    g.position.set(0, 0, 28);
    scene.add(g);
  },
  update(dt) {
    if (this.dead) { updateBars(); return; }
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    const mv = input.getMove();
    const camDir = new THREE.Vector3(); camera.getWorldDirection(camDir); camDir.y = 0; camDir.normalize();
    const camRight = new THREE.Vector3().crossVectors(camDir, new THREE.Vector3(0, 1, 0)).normalize();
    const moveDir = new THREE.Vector3().addScaledVector(camDir, -mv.z).addScaledVector(camRight, mv.x);
    const moving = moveDir.lengthSq() > 0.01;
    if (moving) { moveDir.normalize(); this.facing = Math.atan2(moveDir.x, moveDir.z); }
    if (input.act.jump && this.grounded) { this.velocity.y = 8; this.grounded = false; input.act.jump = false; }
    if (input.act.attack && this.attackCooldown <= 0) this.doAttack();
    input.act.attack = false;
    this.velocity.y += physics.gravity * dt;
    const hVel = new THREE.Vector3(); if (moving) hVel.copy(moveDir).multiplyScalar(4);
    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, hVel.x, Math.min(1, dt * 12));
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, hVel.z, Math.min(1, dt * 12));
    const delta = new THREE.Vector3(this.velocity.x * dt, 0, this.velocity.z * dt);
    const res = physics.resolve(this.mesh.position, this.radius, delta);
    this.mesh.position.x = res.position.x; this.mesh.position.z = res.position.z;
    this.mesh.position.y += this.velocity.y * dt;
    const gy = physics.ground(this.mesh.position.x, this.mesh.position.z);
    if (this.mesh.position.y <= gy) { this.mesh.position.y = gy; this.velocity.y = 0; this.grounded = true; }
    else this.grounded = false;
    const targetRot = this.facing; const diff = ((targetRot - this.mesh.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
    this.mesh.rotation.y += diff * Math.min(1, dt * 12);
    const legSwing = moving ? Math.sin(performance.now() * 0.008) * 0.5 : 0;
    if (this.legL) this.legL.rotation.x = legSwing;
    if (this.legR) this.legR.rotation.x = -legSwing;
    updateBars();
  },
  doAttack() {
    this.attackCooldown = 0.4;
    audio.swing();
    const forward = new THREE.Vector3(Math.sin(this.mesh.rotation.y), 0, Math.cos(this.mesh.rotation.y));
    for (const e of enemies) {
      if (!e.alive) continue;
      const to = e.mesh.position.clone().sub(this.mesh.position); to.y = 0;
      if (to.length() < 2.5) { e.takeDamage(20); audio.hit(); }
    }
  },
  takeDamage(amount) {
    if (this.invuln > 0 || this.dead) return;
    this.health -= amount; this.invuln = 0.4; audio.hurt();
    if (this.health <= 0) { this.health = 0; this.dead = true; }
    updateBars();
  },
  heal(a) { this.health = Math.min(this.maxHealth, this.health + a); updateBars(); },
  addXP(a) { this.xp += a; },
  respawn() { this.health = this.maxHealth; this.dead = false; this.mesh.position.set(0, 0, 28); updateBars(); }
};
player.build();
const input = new Input();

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
    const desired = new THREE.Vector3(tx + Math.sin(this.yaw) * Math.cos(this.pitch) * this.dist, ty + Math.sin(this.pitch) * this.dist + 1.3, tz + Math.cos(this.yaw) * Math.cos(this.pitch) * this.dist);
    camera.position.lerp(desired, Math.min(1, dt * 10));
    camera.lookAt(tx, ty, tz);
  }
};

const npcs = [];
const enemies = [];
let quests = [];
let currentQuest = 0;
let miniCanvas = null;

function addNameTag(mesh, name, color) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, 256, 64);
  ctx.font = 'bold 28px Georgia'; ctx.textAlign = 'center';
  ctx.fillStyle = color || '#ffffff';
  ctx.fillText(name, 128, 42);
  const tex = new THREE.CanvasTexture(c);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sp.scale.set(2.2, 0.55, 1); sp.position.y = 2.4; mesh.add(sp);
}

const elder = new THREE.Group();
const ebody = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.65, 4, 8), new THREE.MeshStandardMaterial({ color: 0x3a2a5a }));
ebody.position.y = 1.15; elder.add(ebody);
const ehead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), new THREE.MeshStandardMaterial({ color: 0xd8a67a }));
ehead.position.y = 1.72; elder.add(ehead);
elder.position.set(0, 0, 8); scene.add(elder); addNameTag(elder, 'Гостомысл');
npcs.push({
  mesh: elder, name: 'Гостомысл', title: 'Посадник', interactable: true,
  dialogue: [
    { text: 'Наконец-то! Воин, ты вовремя. Варяги уже на подходе.' },
    { text: 'Их вождь — свирепый Хальфдан. Он поведёт своих людей на крепость.' },
    { text: 'Возьми меч и защити Ладогу.' }
  ],
  currentLine: 0,
  onInteract: () => { openDialogue(this, () => { completeQuest('q2'); startQuest(2); spawnEnemies(); }); }
});

const rurik = new THREE.Group();
const rbody = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.7, 4, 8), new THREE.MeshStandardMaterial({ color: 0x2a1a1a }));
rbody.position.y = 1.25; rurik.add(rbody);
const rhead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), new THREE.MeshStandardMaterial({ color: 0xd8a67a }));
rhead.position.y = 1.9; rurik.add(rhead);
rurik.position.set(30, 0, -10); scene.add(rurik); addNameTag(rurik, 'Рюрик', '#e0b73c');
npcs.push({
  mesh: rurik, name: 'Рюрик', title: 'Князь', interactable: true,
  dialogue: [
    { text: 'Я — Рюрик, конунг.' },
    { text: 'Вы отбили налётчиков — это достойно уважения.' },
    { text: 'Я остаюсь княжить здесь.' }
  ],
  currentLine: 0,
  onInteract: () => { openDialogue(this, () => { completeQuest('q5'); toast('Глава I завершена', 'Призвание Рюрика'); }); }
});

function spawnEnemies() {
  for (const ep of [{ x: 12, z: 18 }, { x: 16, z: 16 }, { x: 20, z: 14 }]) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.7, 4, 8), new THREE.MeshStandardMaterial({ color: 0x4a1a1a }));
    b.position.y = 1.15; g.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), new THREE.MeshStandardMaterial({ color: 0x9a9a9a }));
    h.position.y = 1.82; g.add(h);
    g.position.set(ep.x, 0, ep.z); scene.add(g);
    enemies.push({
      mesh: g, alive: true, health: 80, speed: 3.0, attackRange: 1.9, attackCooldown: 0, damage: 14,
      takeDamage(d) {
        if (!this.alive) return;
        this.health -= d;
        if (this.health <= 0) { this.alive = false; scene.remove(g); player.addXP(25); }
      }
    });
  }
}

function setupQuests() {
  quests = [
    { id: 'q1', title: 'Прибытие в Ладогу', text: 'Войдите в крепость через ворота', done: false },
    { id: 'q2', title: 'Разговор с посадником', text: 'Найдите Гостомысла у костра', done: false },
    { id: 'q3', title: 'Нашествие варягов', text: 'Отразите атаку врагов', done: false },
    { id: 'q4', title: 'Главарь варягов', text: 'Убейте вождя', done: false },
    { id: 'q5', title: 'Встреча с князем', text: 'Поговорите с Рюриком', done: false }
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

function completeQuest(id) { const q = quests.find(q => q.id === id); if (q) q.done = true; }

const dialogue = {
  active: false, npc: null, cb: null,
  open(npc, cb) {
    this.active = true; this.npc = npc; this.cb = cb || null;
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
    if (!sp || !tx || !ch) return;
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
    this.npc = null; this.cb = null;
    if (cb) cb();
  }
};

function openDialogue(npc, cb) { dialogue.open(npc, cb); }

let toastTimeout;
function toast(t, x) {
  const el = document.getElementById('achievement-toast');
  if (!el) return;
  el.innerHTML = '<strong>' + t + '</strong><br>' + x;
  el.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.add('hidden'), 3500);
}

function drawMiniMap() {
  const el = document.getElementById('minimap'); if (!el) return;
  if (!miniCanvas) {
    miniCanvas = document.createElement('canvas');
    miniCanvas.width = 86; miniCanvas.height = 86;
    el.appendChild(miniCanvas);
  }
  const ctx = miniCanvas.getContext('2d');
  const s = 86, cx = 43, cy = 43, sc = 2.0;
  ctx.fillStyle = 'rgba(26,20,16,0.85)'; ctx.fillRect(0, 0, s, s);
  const wp = player.mesh.position;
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
}

const clock = new THREE.Clock();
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
    if (dist < 25) {
      if (dist > e.attackRange) {
        toP.normalize();
        ePos.addScaledVector(toP, e.speed * dt);
        e.mesh.rotation.y = Math.atan2(toP.x, toP.z);
      } else if (e.attackCooldown <= 0) {
        e.attackCooldown = 1.5;
        setTimeout(() => {
          if (!e.alive) return;
          if (player.mesh.position.distanceTo(ePos) < e.attackRange + 0.6) player.takeDamage(e.damage);
        }, 300);
      }
    }
  }
}

function checkInteraction() {
  const p = document.getElementById('interaction-prompt'); if (!p) return;
  let nearest = null, bd = 2.5;
  const pos = player.mesh.position;
  for (const n of npcs) {
    if (!n.interactable) continue;
    const d = n.mesh.position.distanceTo(pos);
    if (d < bd) { bd = d; nearest = n; }
  }
  if (nearest) {
    p.textContent = 'E — поговорить';
    p.classList.remove('hidden');
    if (input.consumeInteract()) nearest.onInteract();
  } else p.classList.add('hidden');
}

function updateBars() {
  const hf = document.getElementById('health-fill');
  const ht = document.getElementById('health-text');
  const sf = document.getElementById('stamina-fill');
  if (hf) hf.style.width = (player.health / player.maxHealth * 100) + '%';
  if (ht) ht.textContent = Math.ceil(player.health);
  if (sf) sf.style.width = (player.stamina / player.maxStamina * 100) + '%';
}

function loop() {
  if (!running) return;
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, clock.getDelta());
  const t = (0.25 + performance.now() * 0.000002) % 1;
  const ang = t * Math.PI * 2 - Math.PI / 2;
  const sunY = Math.sin(ang) * 80;
  sun.position.set(Math.cos(ang) * 60, sunY + 10, 30);
  const day = THREE.MathUtils.clamp(sunY / 60, 0, 1);
  sun.intensity = 0.3 + day * 2.2;
  ambient.intensity = 0.2 + day * 0.5;
  hemi.intensity = 0.2 + day * 0.6;
    if (scene.fog) scene.fog.color.setHex(0x9ba7b0).lerp(new THREE.Color(0x1a2030), 1 - day);
  player.update(dt);
  cameraCtrl.update(dt);
  updateEnemies(dt);
  checkInteraction();
  drawMiniMap();
  if (player.dead && document.getElementById('death-screen').classList.contains('hidden')) {
    document.getElementById('death-screen').classList.remove('hidden');
    running = false;
  }
  renderer.render(scene, camera);
}

const btnNew = document.getElementById('btn-new-game');
if (btnNew) btnNew.onclick = () => {
  document.getElementById('main-menu').classList.add('hidden');
  document.getElementById('chapter-intro').classList.remove('hidden');
};

const btnStart = document.getElementById('btn-start-chapter');
if (btnStart) btnStart.onclick = () => {
  document.getElementById('chapter-intro').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
  const mc = document.getElementById('mobile-controls');
  if (mc) mc.classList.remove('hidden');
  audio.init();
  setupQuests();
  startQuest(0);
  running = true;
  clock.start();
  loop();
};

const btnRespawn = document.getElementById('btn-respawn');
if (btnRespawn) btnRespawn.onclick = respawn;

updateBars();
