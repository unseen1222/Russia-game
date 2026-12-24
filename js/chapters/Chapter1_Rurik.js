import * as THREE from 'three';

export class Chapter1 {
  constructor(scene, physics, player, world, audio, ui) {
    this.scene = scene;
    this.physics = physics;
    this.player = player;
    this.world = world;
    this.audio = audio;
    this.ui = ui;
    this.started = false;
    this.completed = false;
    this.quests = [
      { id: 'q1', title: 'Прибытие в Ладогу', text: 'Осмотрите деревянную крепость', done: false },
      { id: 'q2', title: 'Разговор с посадником', text: 'Найдите Гостомысла у главных ворот', done: false },
      { id: 'q3', title: 'Тревога на реке', text: 'Варяги идут! Защитите крепость', done: false },
      { id: 'q4', title: 'Встреча с Рюриком', text: 'Поговорите с князем у драккара', done: false },
    ];
    this.currentQuestIndex = 0;
    this.npcs = [];
    this.enemies = [];
    this.interactables = [];
    this.objects = [];
  }

  build() {
    this.buildFortress();
    this.buildDrakkar();
    this.spawnNPCs();
    this.spawnInteractables();
    this.buildDecor();
  }

  buildFortress() {
    const logMat = new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.95 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 1 });
    const wallLen = 30;
    const wallH = 4;
    const positions = [
      { x: 0, z: -15, rot: 0, len: wallLen },
      { x: 0, z: 15, rot: 0, len: wallLen },
      { x: -15, z: 0, rot: Math.PI / 2, len: wallLen },
      { x: 15, z: 0, rot: Math.PI / 2, len: wallLen },
    ];
    for (const p of positions) {
      for (let i = -p.len / 2 + 0.5; i < p.len / 2; i += 0.9) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, wallH, 6), logMat);
        log.position.set(p.x + (p.rot === 0 ? i : 0), wallH / 2, p.z + (p.rot === Math.PI / 2 ? i : 0));
        log.castShadow = true;
        log.receiveShadow = true;
        this.scene.add(log);
        this.objects.push(log);
      }
      const box = new THREE.Box3();
      if (p.rot === 0) { box.min.set(p.x - p.len / 2, 0, p.z - 0.4); box.max.set(p.x + p.len / 2, wallH, p.z + 0.4); }
      else { box.min.set(p.x - 0.4, 0, p.z - p.len / 2); box.max.set(p.x + 0.4, wallH, p.z + p.len / 2); }
      this.physics.addCollider(box);
    }
    const gateLeft = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5, 0.5), logMat);
    gateLeft.position.set(-2.5, 2.5, 15);
    gateLeft.castShadow = true;
    this.scene.add(gateLeft);
    const gateRight = gateLeft.clone();
    gateRight.position.x = 2.5;
    this.scene.add(gateRight);
    for (const sx of [-4, 4]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 6, 8), logMat);
      tower.position.set(sx, 3, 15);
      tower.castShadow = true;
      this.scene.add(tower);
      const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2, 8), roofMat);
      towerRoof.position.set(sx, 7, 15);
      towerRoof.castShadow = true;
      this.scene.add(towerRoof);
      const box = new THREE.Box3(new THREE.Vector3(sx - 1.2, 0, 14), new THREE.Vector3(sx + 1.2, 6, 16));
      this.physics.addCollider(box);
    }
    const housePositions = [
      { x: -8, z: -6, w: 5, d: 4, h: 3 }, { x: 8, z: -6, w: 5, d: 4, h: 3 },
      { x: -8, z: 6, w: 5, d: 4, h: 3 }, { x: 8, z: 6, w: 5, d: 4, h: 3 },
    ];
    for (const hp of housePositions) {
      const house = new THREE.Group();
      const walls = new THREE.Mesh(new THREE.BoxGeometry(hp.w, hp.h, hp.d), logMat);
      walls.position.y = hp.h / 2;
      walls.castShadow = true;
      walls.receiveShadow = true;
      house.add(walls);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(hp.w, hp.d) * 0.8, 2, 4), roofMat);
      roof.position.y = hp.h + 1;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      house.add(roof);
      const window = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshStandardMaterial({ color: 0x2a1a0a, emissive: 0x1a0a00, emissiveIntensity: 0.3 }));
      window.position.set(hp.w / 2 + 0.01, 1.5, 0);
      window.rotation.y = Math.PI / 2;
      house.add(window);
      house.position.set(hp.x, 0, hp.z);
      this.scene.add(house);
      this.objects.push(house);
      const box = new THREE.Box3(new THREE.Vector3(hp.x - hp.w / 2, 0, hp.z - hp.d / 2), new THREE.Vector3(hp.x + hp.w / 2, hp.h, hp.z + hp.d / 2));
      this.physics.addCollider(box);
    }
    const fire = new THREE.PointLight(0xff8020, 3, 18);
    fire.position.set(0, 1.2, 0);
    this.scene.add(fire);
    const fireMesh = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 6), new THREE.MeshBasicMaterial({ color: 0xff6020 }));
    fireMesh.position.set(0, 0.5, 0);
    this.scene.add(fireMesh);
    this.fireLight = fire;
    this.fireMesh = fireMesh;
    this.smokeParticles = [];
    for (let i = 0; i < 15; i++) {
      const smoke = new THREE.Mesh(new THREE.SphereGeometry(0.15, 4, 4), new THREE.MeshBasicMaterial({ color: 0x888888, transparent: true, opacity: 0.3 }));
      smoke.position.set((Math.random() - 0.5) * 0.4, 1 + i * 0.25, (Math.random() - 0.5) * 0.4);
      this.scene.add(smoke);
      this.smokeParticles.push(smoke);
    }
    const wellBase = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 1, 10), logMat);
    wellBase.position.set(-4, 0.5, 0);
    wellBase.castShadow = true;
    this.scene.add(wellBase);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 8, 6), logMat);
    pole.position.set(0, 4, -12);
    pole.castShadow = true;
    this.scene.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.2), new THREE.MeshStandardMaterial({ color: 0x8b1a1a, side: THREE.DoubleSide }));
    flag.position.set(1, 7, -12);
    this.scene.add(flag);
    this.flag = flag;
  }

  buildDrakkar() {
    const shipMat = new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.9 });
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xd8ccb0, side: THREE.DoubleSide, roughness: 1 });
    const dragonMat = new THREE.MeshStandardMaterial({ color: 0x7a2a1a, roughness: 0.7 });
    const ship = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3, 1.5, 12), shipMat);
    hull.position.y = 0.75;
    hull.castShadow = true;
    ship.add(hull);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.5, 6), dragonMat);
    bow.rotation.x = -Math.PI / 2.2;
    bow.position.set(0, 1.8, -7.5);
    bow.castShadow = true;
    ship.add(bow);
    const stern = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2, 6), dragonMat);
    stern.rotation.x = Math.PI / 2.2;
    stern.position.set(0, 1.6, 7.5);
    ship.add(stern);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 8, 6), shipMat);
    mast.position.y = 4;
    mast.castShadow = true;
    ship.add(mast);
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.5), sailMat);
    sail.position.set(0, 5, 0);
    sail.rotation.y = Math.PI / 2;
    ship.add(sail);
    for (let i = -2; i <= 2; i++) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 3.5), new THREE.MeshStandardMaterial({ color: 0x8b1a1a, side: THREE.DoubleSide }));
      stripe.position.set(i * 0.9, 5, 0.02);
      stripe.rotation.y = Math.PI / 2;
      ship.add(stripe);
    }
    const shieldMat = new THREE.MeshStandardMaterial({ color: 0x8b1a1a, roughness: 0.7 });
    for (let i = -5; i <= 5; i += 1.5) {
      for (const side of [-1, 1]) {
        const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 10), shieldMat);
        sh.rotation.z = Math.PI / 2;
        sh.position.set(side * 1.55, 0.9, i);
        ship.add(sh);
      }
    }
    ship.position.set(35, 0.2, -10);
    ship.rotation.y = Math.PI / 2;
    this.scene.add(ship);
    this.drakkar = ship;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(30, 80), new THREE.MeshStandardMaterial({ color: 0x2a5a7a, roughness: 0.3, metalness: 0.4, transparent: true, opacity: 0.8 }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(45, 0.05, 0);
    this.scene.add(water);
    this.water = water;
  }

  buildDecor() {
    for (let i = 0; i < 5; i++) {
      const hay = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 1 }));
      hay.position.set(-12 + i * 1.4, 0.5, -10);
      hay.scale.y = 0.7;
      hay.castShadow = true;
      this.scene.add(hay);
    }
    const cart = new THREE.Group();
    const cartBody = new THREE.Mesh(new THREE.BoxGeometry(2, 0.8, 1.2), new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.9 }));
    cartBody.position.y = 0.8;
    cartBody.castShadow = true;
    cart.add(cartBody);
    for (const sx of [-0.7, 0.7]) {
      for (const sz of [-0.6, 0.6]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.15, 12), new THREE.MeshStandardMaterial({ color: 0x3a2412 }));
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(sx, 0.4, sz);
        cart.add(wheel);
      }
    }
    cart.position.set(12, 0, -12);
    cart.rotation.y = 0.5;
    this.scene.add(cart);
  }

  spawnNPCs() {
    const elder = this.makeNPCMesh({ robe: 0x3a2a5a, skin: 0xd8a67a, hair: 0xcccccc, beard: true, hat: true });
    elder.position.set(0, 0, 10);
    this.scene.add(elder);
    this.addNameTag(elder, 'Гостомысл');
    const elderNPC = {
      mesh: elder, name: 'Гостомысл', title: 'Новгородский посадник',
      dialogue: [
        { text: 'Кто ты, чужеземец? Не видал тебя прежде в Ладоге.' },
        { text: 'Слышал я — с севера идут варяги. Сильные воины. Не пора ли и нам выбрать князя, что наведёт порядок?' },
        { text: 'Словене, кривичи и чудь — все племена наши. Без князя раздор между ними. Ступай к драккару — там решается судьба земли нашей.' }
      ],
      currentLine: 0, interactable: true,
      onInteract: () => {
        this.ui.openDialogue(elderNPC, () => { this.completeQuest('q2'); this.startQuest(2); });
      }
    };
    this.npcs.push(elderNPC);

    const villagerPositions = [
      { x: -6, z: -3, name: 'Кузнец' }, { x: 5, z: -4, name: 'Рыбак' },
      { x: 7, z: 4, name: 'Женщина' }, { x: -7, z: 5, name: 'Охотник' }
    ];
    for (const vp of villagerPositions) {
      const v = this.makeNPCMesh({ robe: 0x5a4a2a, skin: 0xd0a070, hair: 0x3a2412 });
      v.position.set(vp.x, 0, vp.z);
      this.scene.add(v);
      this.addNameTag(v, vp.name);
      const npc = {
        mesh: v, name: vp.name, title: '',
        dialogue: [
          { text: 'Худо без князя живём, брат. Каждый род — сам за себя.' },
          { text: 'Говорят, варяг Рюрик уже близко. Грозный воин.' }
        ],
        currentLine: 0, interactable: true,
        onInteract: () => { this.ui.openDialogue(npc); }
      };
      this.npcs.push(npc);
    }

    const rurik = this.makeNPCMesh({ robe: 0x2a1a1a, skin: 0xd8a67a, hair: 0x8a6a3a, beard: true, helmet: true, scale: 1.15, cape: true });
    rurik.position.set(30, 0.2, -10);
    rurik.rotation.y = -Math.PI / 2;
    this.scene.add(rurik);
    this.addNameTag(rurik, 'Рюрик', 0xe0b73c);
    const rurikNPC = {
      mesh: rurik, name: 'Рюрик', title: 'Князь варяжский',
      dialogue: [
        { text: 'Я — Рюрик, конунг варяжский. Пришёл по зову вашему править землёй славянской.' },
        { text: 'Буду судить по правде, защищать от врагов и блюсти обычаи ваши. Но и вы служите мне верно.' },
        { text: 'Ты, воин, показал себя в бою. Оставайся при мне — увидишь ещё много славных дел.' }
      ],
      currentLine: 0, interactable: true,
      onInteract: () => {
        this.ui.openDialogue(rurikNPC, () => {
          this.completeQuest('q4');
          this.ui.showAchievement('Глава I завершена', 'Призвание Рюрика');
          this.completed = true;
        });
      }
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
    const texture = new THREE.CanvasTexture(canvas);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false }));
    sprite.scale.set(2, 0.5, 1);
    sprite.position.y = 2.4;
    mesh.add(sprite);
  }

  makeNPCMesh(opts) {
    const g = new THREE.Group();
    const robeMat = new THREE.MeshStandardMaterial({ color: opts.robe, roughness: 0.95 });
    const skinMat = new THREE.MeshStandardMaterial({ color: opts.skin, roughness: 0.7 });
    const hairMat = new THREE.MeshStandardMaterial({ color: opts.hair, roughness: 1 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.7, 4, 8), robeMat);
    body.position.y = 1.1; body.castShadow = true; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), skinMat);
    head.position.y = 1.7; head.castShadow = true; g.add(head);
    for (const sx of [-0.06, 0.06]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), new THREE.MeshStandardMaterial({ color: 0x1a1a1a }));
      eye.position.set(sx, 1.73, 0.17); g.add(eye);
    }
    if (opts.hair) {
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), hairMat);
      hair.position.y = 1.76; g.add(hair);
    }
    if (opts.beard) {
      const beard = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.35, 8), hairMat);
      beard.position.set(0, 1.52, 0.15); beard.rotation.x = 0.2; g.add(beard);
    }
    if (opts.helmet) {
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: 0x8a8a8a, metalness: 0.9, roughness: 0.3 }));
      helm.position.y = 1.8; g.add(helm);
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.25, 0.1), new THREE.MeshStandardMaterial({ color: 0x8a8a8a, metalness: 0.9 }));
      nose.position.set(0, 1.72, 0.22); g.add(nose);
    }
    if (opts.hat) {
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.4, 6), robeMat);
      hat.position.y = 1.95; g.add(hat);
    }
    if (opts.cape) {
      const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.2), new THREE.MeshStandardMaterial({ color: 0x8b1a1a, side: THREE.DoubleSide }));
      cape.position.set(0, 1.1, -0.3); g.add(cape);
    }
    for (const sx of [-0.16, 0.16]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.5, 3, 6), robeMat);
      leg.position.set(sx, 0.35, 0); leg.castShadow = true; g.add(leg);
    }
    for (const sx of [-0.38, 0.38]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.5, 3, 6), robeMat);
      arm.position.set(sx, 1.25, 0); arm.castShadow = true; g.add(arm);
    }
    if (opts.scale) g.scale.setScalar(opts.scale);
    return g;
  }

  spawnInteractables() {
    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.8), new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.8 }));
    chest.position.set(-10, 0.4, 0); chest.castShadow = true; this.scene.add(chest);
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.1), new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.8, roughness: 0.3 }));
    lock.position.set(0, 0.6, 0.4); chest.add(lock);
    const chestInteract = {
      mesh: chest, name: 'Сундук', prompt: 'Открыть сундук',
      onInteract: () => {
        this.player.heal(40); this.audio.playPickup();
        this.ui.showAchievement('Найдено', '+40 здоровья');
        this.scene.remove(chest); chestInteract.removed = true;
      }
    };
    this.interactables.push(chestInteract);

    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 1 }));
    bag.position.set(8, 0.35, -10); bag.scale.y = 0.8; bag.castShadow = true; this.scene.add(bag);
    const bagInteract = {
      mesh: bag, name: 'Мешок', prompt: 'Взять мешок',
      onInteract: () => {
        this.player.addXP(30); this.audio.playPickup();
        this.ui.showAchievement('Найдено', '+30 опыта');
        this.scene.remove(bag); bagInteract.removed = true;
      }
    };
    this.interactables.push(bagInteract);
  }

  spawnEnemies() {
    const enemyPositions = [{ x: 12, z: 18 }, { x: 16, z: 16 }, { x: 20, z: 14 }, { x: 14, z: 20 }];
    for (const ep of enemyPositions) {
      const e = this.makeEnemyMesh();
      e.position.set(ep.x, 0, ep.z); this.scene.add(e);
      this.enemies.push(this.makeEnemyObject(e));
    }
    this.scene.userData.enemies = this.enemies;
  }

  makeEnemyMesh() {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x4a1a1a, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd0a070 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, metalness: 0.85, roughness: 0.35 });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x2a1a0a, roughness: 0.8 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.7, 4, 8), bodyMat);
    body.position.y = 1.1; body.castShadow = true; g.add(body);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.04, 6, 12), leatherMat);
    strap.position.y = 1.25; strap.rotation.x = Math.PI / 2.5; g.add(strap);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), skinMat);
    head.position.y = 1.7; g.add(head);
    for (const sx of [-0.06, 0.06]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), new THREE.MeshStandardMaterial({ color: 0x1a1a1a }));
      eye.position.set(sx, 1.73, 0.17); g.add(eye);
    }
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65), metalMat);
    helm.position.y = 1.78; g.add(helm);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.1), metalMat);
    nose.position.set(0, 1.72, 0.21); g.add(nose);
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.35, 8), new THREE.MeshStandardMaterial({ color: 0x5a3a1a, roughness: 1 }));
    beard.position.set(0, 1.5, 0.15); g.add(beard);
    const axe = new THREE.Group();
    const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6), bodyMat);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.35), metalMat);
    blade.position.set(0, 0.35, 0.15); axe.add(haft, blade);
    axe.position.set(0.5, 1.1, 0.2); axe.rotation.z = 0.3; g.add(axe);
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 10), new THREE.MeshStandardMaterial({ color: 0x8b1a1a, roughness: 0.7 }));
    shield.rotation.z = Math.PI / 2; shield.position.set(-0.45, 1.2, 0.15); g.add(shield);
    for (const sx of [-0.16, 0.16]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.5, 3, 6), bodyMat);
      leg.position.set(sx, 0.35, 0); g.add(leg);
    }
    for (const sx of [-0.38, 0.38]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.5, 3, 6), bodyMat);
      arm.position.set(sx, 1.25, 0); g.add(arm);
    }
    return g;
  }

  makeEnemyObject(mesh) {
    const scene = this.scene;
    return {
      mesh, alive: true, health: 80, maxHealth: 80, speed: 3.0,
      attackRange: 1.8, attackCooldown: 0, hitCooldown: 0,
      aggroRange: 20, damage: 14, state: 'idle', target: this.player,
      takeDamage(dmg, dir) {
        if (!this.alive) return;
        this.health -= dmg;
        if (dir) this.mesh.position.addScaledVector(dir, 0.4);
        this.state = 'chase';
        this.mesh.traverse(child => {
          if (child.isMesh && child.material) {
            const orig = child.material.color.clone();
            child.material.color.set(0xff0000);
            setTimeout(() => { child.material.color.copy(orig); }, 100);
          }
        });
        if (this.health <= 0) {
          this.alive = false; this.state = 'dead';
          this.mesh.rotation.x = -Math.PI / 2; this.mesh.position.y = 0.3;
          if (window.__game && window.__game.player) window.__game.player.addXP(25);
          setTimeout(() => { if (this.mesh.parent) scene.remove(this.mesh); }, 3000);
        }
      }
    };
  }

  start() {
    this.started = true;
    this.build();
    this.player.mesh.position.set(0, 0, 25);
    this.startQuest(0);
    this.audio.playAmbientMusic('slavic');
  }

  startQuest(index) {
    this.currentQuestIndex = index;
    const q = this.quests[index];
    if (!q) return;
    this.ui.setQuest(q.title, q.text);
  }

  completeQuest(id) {
    const q = this.quests.find(q => q.id === id);
    if (q) q.done = true;
  }

  update(dt, elapsed) {
    if (!this.started) return;
    if (this.fireLight) this.fireLight.intensity = 2.5 + Math.sin(elapsed * 12) * 0.5 + Math.random() * 0.3;
    if (this.fireMesh) this.fireMesh.scale.y = 0.8 + Math.sin(elapsed * 8) * 0.15;
    if (this.water) this.water.material.opacity = 0.75 + Math.sin(elapsed * 1.5) * 0.05;
    if (this.flag) this.flag.rotation.y = Math.sin(elapsed * 2) * 0.3;
    if (this.smokeParticles) {
      for (const smoke of this.smokeParticles) {
        smoke.position.y += dt * 0.5;
        if (smoke.position.y > 4) smoke.position.y = 1;
        smoke.material.opacity = 0.3 * (1 - (smoke.position.y - 1) / 3);
      }
    }
    const pPos = this.player.mesh.position;
    if (!this.quests[0].done && pPos.distanceTo(new THREE.Vector3(0, 0, 15)) < 12) {
      this.completeQuest('q1'); this.startQuest(1);
    }
    if (this.quests[1].done && !this.quests[2].done && this.enemies.length === 0) {
      this.spawnEnemies();
      this.ui.showAchievement('Тревога!', 'Варяги атакуют крепость!');
    }
    let allDead = true;
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      allDead = false;
      this.updateEnemy(enemy, dt);
    }
    if (this.enemies.length > 0 && allDead && !this.quests[2].done) {
      this.completeQuest('q2'); this.completeQuest('q3');
      this.startQuest(3);
      this.ui.showAchievement('Победа!', 'Варяги отбиты. Поговорите с Рюриком.');
    }
    for (const npc of this.npcs) {
      if (npc.mesh) npc.mesh.position.y += Math.sin(elapsed * 2 + npc.mesh.position.x) * 0.001;
    }
  }

  updateEnemy(enemy, dt) {
    if (!enemy.alive) return;
    const pPos = this.player.mesh.position;
    const ePos = enemy.mesh.position;
    const toPlayer = pPos.clone().sub(ePos);
    toPlayer.y = 0;
    const dist = toPlayer.length();
    enemy.attackCooldown = Math.max(0, enemy.attackCooldown - dt);
    enemy.hitCooldown = Math.max(0, enemy.hitCooldown - dt);
    if (dist < enemy.aggroRange) {
      if (dist > enemy.attackRange) {
        toPlayer.normalize();
        ePos.addScaledVector(toPlayer, enemy.speed * dt);
        enemy.mesh.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
        enemy.mesh.position.y = Math.abs(Math.sin(performance.now() * 0.01)) * 0.05;
      } else if (enemy.attackCooldown <= 0) {
        enemy.attackCooldown = 1.4;
        enemy.hitCooldown = 0.35;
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
