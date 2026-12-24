import * as THREE from 'three';

export class Chapter1 {
  constructor(scene, physics, player, world, audio, ui) {
    this.scene = scene; this.physics = physics; this.player = player;
    this.world = world; this.audio = audio; this.ui = ui;
    this.started = false; this.completed = false;
    this.quests = [
      { id: 'q1', title: 'Прибытие в Ладогу', text: 'Осмотрите деревянную крепость', done: false },
      { id: 'q2', title: 'Разговор с посадником', text: 'Найдите Гостомысла у главных ворот', done: false },
      { id: 'q3', title: 'Тревога на реке', text: 'Варяги идут! Защитите крепость', done: false },
      { id: 'q4', title: 'Встреча с Рюриком', text: 'Поговорите с князем у драккара', done: false },
    ];
    this.npcs = []; this.enemies = []; this.interactables = []; this.objects = [];
  }

  build() {
    this.buildFortress(); this.buildDrakkar(); this.spawnNPCs();
    this.spawnInteractables(); this.buildDecor();
  }

  buildFortress() {
    const logMat = new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.95 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 1 });
    const L = 30, H = 4;
    const walls = [
      { x: 0, z: -15, rot: 0 }, { x: 0, z: 15, rot: 0 },
      { x: -15, z: 0, rot: Math.PI / 2 }, { x: 15, z: 0, rot: Math.PI / 2 }
    ];
    for (const p of walls) {
      for (let i = -L / 2 + 0.5; i < L / 2; i += 0.9) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, H, 6), logMat);
        log.position.set(p.x + (p.rot === 0 ? i : 0), H / 2, p.z + (p.rot ? i : 0));
        log.castShadow = true; this.scene.add(log);
      }
      const box = new THREE.Box3();
      if (p.rot === 0) { box.min.set(p.x - L / 2, 0, p.z - 0.4); box.max.set(p.x + L / 2, H, p.z + 0.4); }
      else { box.min.set(p.x - 0.4, 0, p.z - L / 2); box.max.set(p.x + 0.4, H, p.z + L / 2); }
      this.physics.addCollider(box);
    }
    const houses = [
      { x: -8, z: -6 }, { x: 8, z: -6 }, { x: -8, z: 6 }, { x: 8, z: 6 }
    ];
    for (const hp of houses) {
      const house = new THREE.Group();
      const w = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 4), logMat);
      w.position.y = 1.5; w.castShadow = true; house.add(w);
      const r = new THREE.Mesh(new THREE.ConeGeometry(4, 2, 4), roofMat);
      r.position.y = 4; r.rotation.y = Math.PI / 4; house.add(r);
      house.position.set(hp.x, 0, hp.z); this.scene.add(house);
      this.physics.addCollider(new THREE.Box3(new THREE.Vector3(hp.x - 2.5, 0, hp.z - 2), new THREE.Vector3(hp.x + 2.5, 3, hp.z + 2)));
    }
    const fire = new THREE.PointLight(0xff8020, 3, 18); fire.position.set(0, 1.2, 0); this.scene.add(fire);
    const fm = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 6), new THREE.MeshBasicMaterial({ color: 0xff6020 }));
    fm.position.set(0, 0.5, 0); this.scene.add(fm);
    this.fireLight = fire; this.fireMesh = fm;
  }

  buildDrakkar() {
    const shipMat = new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.9 });
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xd8ccb0, side: THREE.DoubleSide });
    const ship = new THREE.Group();
    ship.add(new THREE.Mesh(new THREE.BoxGeometry(3, 1.5, 12), shipMat));
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.5), sailMat);
    sail.position.y = 5; sail.rotation.y = Math.PI / 2; ship.add(sail);
    ship.position.set(35, 0.2, -10); ship.rotation.y = Math.PI / 2;
    this.scene.add(ship);
  }

  buildDecor() {
    for (let i = 0; i < 5; i++) {
      const hay = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshStandardMaterial({ color: 0xc9a227 }));
      hay.position.set(-12 + i * 1.4, 0.5, -10); hay.scale.y = 0.7; this.scene.add(hay);
    }
  }

  spawnNPCs() {
    const elder = this.makeNPCMesh({ robe: 0x3a2a5a, skin: 0xd8a67a, hair: 0xcccccc });
    elder.position.set(0, 0, 10); this.scene.add(elder); this.addNameTag(elder, 'Гостомысл');
    const elderNPC = {
      mesh: elder, name: 'Гостомысл', title: 'Посадник',
      dialogue: [
        { text: 'Кто ты, чужеземец?' },
        { text: 'С севера идут варяги. Не пора ли выбрать князя?' },
        { text: 'Ступай к драккару — там решается судьба земли нашей.' }
      ],
      currentLine: 0, interactable: true,
      onInteract: () => { this.ui.openDialogue(elderNPC, () => { this.completeQuest('q2'); this.startQuest(2); }); }
    };
    this.npcs.push(elderNPC);

    const rurik = this.makeNPCMesh({ robe: 0x2a1a1a, skin: 0xd8a67a, hair: 0x8a6a3a, scale: 1.15 });
    rurik.position.set(30, 0.2, -10); this.scene.add(rurik); this.addNameTag(rurik, 'Рюрик', 0xe0b73c);
    const rurikNPC = {
      mesh: rurik, name: 'Рюрик', title: 'Князь варяжский',
      dialogue: [
        { text: 'Я — Рюрик, конунг варяжский.' },
        { text: 'Буду судить по правде и защищать землю вашу.' },
        { text: 'Ты, воин, показал себя в бою. Оставайся при мне.' }
      ],
      currentLine: 0, interactable: true,
      onInteract: () => { this.ui.openDialogue(rurikNPC, () => { this.completeQuest('q4'); this.ui.showAchievement('Глава I завершена', 'Призвание Рюрика'); this.completed = true; }); }
    };
    this.npcs.push(rurikNPC);
  }

  addNameTag(mesh, name, color = 0xffffff) {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, 256, 64);
    ctx.font = 'bold 28px Georgia'; ctx.textAlign = 'center';
    ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
    ctx.fillText(name, 128, 42);
    const tex = new THREE.CanvasTexture(canvas);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
    sprite.scale.set(2, 0.5, 1); sprite.position.y = 2.4; mesh.add(sprite);
  }

  makeNPCMesh(opts) {
    const g = new THREE.Group();
    const robeMat = new THREE.MeshStandardMaterial({ color: opts.robe, roughness: 0.95 });
    const skinMat = new THREE.MeshStandardMaterial({ color: opts.skin, roughness: 0.7 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.7, 4, 8), robeMat);
    body.position.y = 1.1; body.castShadow = true; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), skinMat);
    head.position.y = 1.7; head.castShadow = true; g.add(head);
    if (opts.scale) g.scale.setScalar(opts.scale);
    return g;
  }

  spawnInteractables() {
    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.8), new THREE.MeshStandardMaterial({ color: 0x5a3a1e }));
    chest.position.set(-10, 0.4, 0); this.scene.add(chest);
    const ci = {
      mesh: chest, name: 'Сундук', prompt: 'Открыть сундук',
      onInteract: () => { this.player.heal(40); this.audio.playPickup(); this.ui.showAchievement('Найдено', '+40 HP'); this.scene.remove(chest); ci.removed = true; }
    };
    this.interactables.push(ci);
  }

  spawnEnemies() {
    const pos = [{ x: 12, z: 18 }, { x: 16, z: 16 }, { x: 20, z: 14 }];
    for (const ep of pos) {
      const e = this.makeEnemyMesh(); e.position.set(ep.x, 0, ep.z); this.scene.add(e);
      this.enemies.push(this.makeEnemyObject(e));
    }
    this.scene.userData.enemies = this.enemies;
  }

  makeEnemyMesh() {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x4a1a1a, roughness: 0.85 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, metalness: 0.85, roughness: 0.35 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.7, 4, 8), bodyMat);
    body.position.y = 1.1; body.castShadow = true; g.add(body);
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65), metalMat);
    helm.position.y = 1.78; g.add(helm);
    for (const sx of [-0.16, 0.16]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.5, 3, 6), bodyMat);
      leg.position.set(sx, 0.35, 0); g.add(leg);
    }
    return g;
  }

  makeEnemyObject(mesh) {
    const scene = this.scene;
    return {
      mesh, alive: true, health: 80, maxHealth: 80, speed: 3.0, attackRange: 1.8,
      attackCooldown: 0, aggroRange: 20, damage: 14, state: 'idle', target: this.player,
      takeDamage(dmg, dir) {
        if (!this.alive) return;
        this.health -= dmg;
        if (dir) this.mesh.position.addScaledVector(dir, 0.4);
        this.state = 'chase';
        if (this.health <= 0) {
          this.alive = false; this.mesh.rotation.x = -Math.PI / 2; this.mesh.position.y = 0.3;
          if (window.__game && window.__game.player) window.__game.player.addXP(25);
          setTimeout(() => { if (this.mesh.parent) scene.remove(this.mesh); }, 3000);
        }
      }
    };
  }

  start() {
    this.started = true; this.build();
    this.player.mesh.position.set(0, 0, 25);
    this.startQuest(0);
    this.audio.playAmbientMusic('slavic');
  }

  startQuest(index) {
    const q = this.quests[index]; if (!q) return;
    this.ui.setQuest(q.title, q.text);
  }

  completeQuest(id) {
    const q = this.quests.find(q => q.id === id); if (q) q.done = true;
  }

  update(dt, elapsed) {
    if (!this.started) return;
    if (this.fireLight) this.fireLight.intensity = 2.5 + Math.sin(elapsed * 12) * 0.5 + Math.random() * 0.3;
    if (this.fireMesh) this.fireMesh.scale.y = 0.8 + Math.sin(elapsed * 8) * 0.15;
    const pPos = this.player.mesh.position;
    if (!this.quests[0].done && pPos.distanceTo(new THREE.Vector3(0, 0, 15)) < 12) {
      this.completeQuest('q1'); this.startQuest(1);
    }
    if (this.quests[1].done && !this.quests[2].done && this.enemies.length === 0) {
      this.spawnEnemies(); this.ui.showAchievement('Тревога!', 'Варяги атакуют крепость!');
    }
    let allDead = true;
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      allDead = false; this.updateEnemy(enemy, dt);
    }
    if (this.enemies.length > 0 && allDead && !this.quests[2].done) {
      this.completeQuest('q2'); this.completeQuest('q3'); this.startQuest(3);
      this.ui.showAchievement('Победа!', 'Варяги отбиты. Поговорите с Рюриком.');
    }
  }

  updateEnemy(enemy, dt) {
    if (!enemy.alive) return;
    const pPos = this.player.mesh.position;
    const ePos = enemy.mesh.position;
    const toPlayer = pPos.clone().sub(ePos); toPlayer.y = 0;
    const dist = toPlayer.length();
    enemy.attackCooldown = Math.max(0, enemy.attackCooldown - dt);
    if (dist < enemy.aggroRange) {
      if (dist > enemy.attackRange) {
        toPlayer.normalize();
        ePos.addScaledVector(toPlayer, enemy.speed * dt);
        enemy.mesh.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
      } else if (enemy.attackCooldown <= 0) {
        enemy.attackCooldown = 1.4;
        setTimeout(() => {
          if (!enemy.alive) return;
          const d2 = this.player.mesh.position.distanceTo(ePos);
          if (d2 < enemy.attackRange + 0.5) {
            const dir = this.player.mesh.position.clone().sub(ePos).normalize();
            this.player.takeDamage(enemy.damage, dir);
          }
        }, 350);
      }
    }
  }
}
