import * as THREE from 'three';
export class Chapter1 {
  constructor(scene, physics, player, world, audio, ui) {
    this.scene = scene; this.physics = physics; this.player = player; this.world = world; this.audio = audio; this.ui = ui;
    this.started = false; this.completed = false;
    this.quests = [
      { id: 'q1', title: 'Прибытие в Ладогу', text: 'Осмотрите деревянную крепость', done: false },
      { id: 'q2', title: 'Разговор с посадником', text: 'Найдите Гостомысла у главных ворот', done: false },
      { id: 'q3', title: 'Тревога на реке', text: 'Варяги идут! Защитите крепость', done: false },
      { id: 'q4', title: 'Встреча с Рюриком', text: 'Поговорите с князем у драккара', done: false },
    ];
    this.currentQuestIndex = 0; this.npcs = []; this.enemies = []; this.interactables = []; this.objects = [];
  }
  build() { this.buildFortress(); this.buildDrakkar(); this.spawnNPCs(); this.spawnInteractables(); this.buildDecor(); }
  buildFortress() {
    const logMat = new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.95 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 1 });
    const wallLen = 30; const wallH = 4;
    const positions = [
      { x: 0, z: -15, rot: 0, len: wallLen }, { x: 0, z: 15, rot: 0, len: wallLen },
      { x: -15, z: 0, rot: Math.PI / 2, len: wallLen }, { x: 15, z: 0, rot: Math.PI / 2, len: wallLen },
    ];
    for (const p of positions) {
      for (let i = -p.len / 2 + 0.5; i < p.len / 2; i += 0.9) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, wallH, 6), logMat);
        log.position.set(p.x + (p.rot === 0 ? i : 0), wallH / 2, p.z + (p.rot === Math.PI / 2 ? i : 0));
        log.castShadow = true; log.receiveShadow = true; this.scene.add(log); this.objects.push(log);
      }
      const box = new THREE.Box3();
      if (p.rot === 0) { box.min.set(p.x - p.len / 2, 0, p.z - 0.4); box.max.set(p.x + p.len / 2, wallH, p.z + 0.4); }
      else { box.min.set(p.x - 0.4, 0, p.z - p.len / 2); box.max.set(p.x + 0.4, wallH, p.z + p.len / 2); }
      this.physics.addCollider(box);
    }
    // Проём ворот: убираем коллайдер в центре южной стены (упрощённо — уже в цикле, поэтому добавим проход через визуальную щель)
    const gateLeft = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5, 0.5), logMat); gateLeft.position.set(-2.5, 2.5, 15); gateLeft.castShadow = true; this.scene.add(gateLeft);
    const gateRight = gateLeft.clone(); gateRight.position.x = 2.5; this.scene.add(gateRight);
    const housePositions = [
      { x: -8, z: -6, w: 5, d: 4, h: 3 }, { x: 8, z: -6, w: 5, d: 4, h: 3 },
      { x: -8, z: 6, w: 5, d: 4, h: 3 }, { x: 8, z: 6, w: 5, d: 4, h: 3 },
    ];
    for (const hp of housePositions) {
      const house = new THREE.Group();
      const walls = new THREE.Mesh(new THREE.BoxGeometry(hp.w, hp.h, hp.d), logMat); walls.position.y = hp.h / 2; walls.castShadow = true; walls.receiveShadow = true; house.add(walls);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(hp.w, hp.d) * 0.8, 2, 4), roofMat); roof.position.y = hp.h + 1; roof.rotation.y = Math.PI / 4; roof.castShadow = true; house.add(roof);
      house.position.set(hp.x, 0, hp.z); this.scene.add(house); this.objects.push(house);
      const box = new THREE.Box3(new THREE.Vector3(hp.x - hp.w / 2, 0, hp.z - hp.d / 2), new THREE.Vector3(hp.x + hp.w / 2, hp.h, hp.z + hp.d / 2));
      this.physics.addCollider(box);
    }
    const fire = new THREE.PointLight(0xff8020, 3, 15); fire.position.set(0, 1.2, 0); this.scene.add(fire);
    const fireMesh = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 6), new THREE.MeshBasicMaterial({ color: 0xff6020 })); fireMesh.position.set(0, 0.5, 0); this.scene.add(fireMesh);
    this.fireLight = fire; this.fireMesh = fireMesh;
    const wellBase = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 1, 10), logMat); wellBase.position.set(-4, 0.5, 0); wellBase.castShadow = true; this.scene.add(wellBase);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 8, 6), logMat); pole.position.set(0, 4, -12); pole.castShadow = true; this.scene.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.2), new THREE.MeshStandardMaterial({ color: 0x8b1a1a, side: THREE.DoubleSide })); flag.position.set(1, 7, -12); this.scene.add(flag); this.flag = flag;
  }
  buildDrakkar() {
    const shipMat = new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.9 });
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xd8ccb0, side: THREE.DoubleSide, roughness: 1 });
    const dragonMat = new THREE.MeshStandardMaterial({ color: 0x7a2a1a, roughness: 0.7 });
    const ship = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3, 1.5, 12), shipMat); hull.position.y = 0.75; hull.castShadow = true; ship.add(hull);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.5, 6), dragonMat); bow.rotation.x = -Math.PI / 2.2; bow.position.set(0, 1.8, -7.5); bow.castShadow = true; ship.add(bow);
    const stern = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2, 6), dragonMat); stern.rotation.x = Math.PI / 2.2; stern.position.set(0, 1.6, 7.5); ship.add(stern);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 8, 6), shipMat); mast.position.y = 4; mast.castShadow = true; ship.add(mast);
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.5), sailMat); sail.position.set(0, 5, 0); sail.rotation.y = Math.PI / 2; ship.add(sail);
    const shieldMat = new THREE.MeshStandardMaterial({ color: 0x8b1a1a, roughness: 0.7 });
    for (let i = -5; i <= 5; i += 1.5) for (const side of [-1, 1]) { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 10), shieldMat); sh.rotation.z = Math.PI / 2; sh.position.set(side * 1.55, 0.9, i); ship.add(sh); }
    ship.position.set(35, 0.2, -10); ship.rotation.y = Math.PI / 2; this.scene.add(ship); this.drakkar = ship;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(30, 80), new THREE.MeshStandardMaterial({ color: 0x2a5a7a, roughness: 0.3, metalness: 0.4, transparent: true, opacity: 0.8 })); water.rotation.x = -Math.PI / 2; water.position.set(45, 0.05, 0); this.scene.add(water); this.water = water;
  }
  buildDecor() {
    for (let i = 0; i < 5; i++) { const hay = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 1 })); hay.position.set(-12 + i * 1.4, 0.5, -10); hay.scale.y = 0.7; hay.castShadow = true; this.scene.add(hay); }
  }
  spawnNPCs() {
    const elder = this.makeNPCMesh({ robe: 0x3a2a5a, skin: 0xd8a67a, hair: 0xcccccc, beard: true }); elder.position.set(0, 0, 10); this.scene.add(elder);
    const elderNPC = { mesh: elder, name: 'Гостомысл', title: 'Новгородский посадник', dialogue: [
      { text: 'Кто ты, чужеземец? Не видал тебя прежде в Ладоге.' },
      { text: 'Слышал я — с севера идут варяги. Сильные воины. Не пора ли и нам выбрать князя, что наведёт порядок?' },
      { text: 'Словене, кривичи и чудь — все племена наши. Без князя раздор между ними. Ступай к драккару — там решается судьба земли нашей.' }
    ], currentLine: 0, interactable:
