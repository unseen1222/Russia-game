import * as THREE from 'three';
export class Player {
  constructor(scene, physics, audio) {
    this.scene = scene; this.physics = physics; this.audio = audio;
    this.maxHealth = 100; this.health = 100; this.maxStamina = 100; this.stamina = 100;
    this.radius = 0.4; this.velocity = new THREE.Vector3(); this.grounded = true; this.facing = 0;
    this.state = 'idle'; this.attackCooldown = 0; this.dodgeCooldown = 0; this.invulnerable = 0; this.dead = false;
    this.stats = { strength: 1, agility: 1, defense: 1 };
    this.buildMesh(); this.buildWeapon();
  }
  buildMesh() {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x7a4a2a, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd8a67a, roughness: 0.7 });
    const clothMat = new THREE.MeshStandardMaterial({ color: 0x3d2a1a, roughness: 0.9 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, metalness: 0.8, roughness: 0.4 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.55, 4, 8), clothMat); torso.position.y = 1.15; torso.castShadow = true; group.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), skinMat); head.position.y = 1.72; head.castShadow = true; group.add(head);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.16, 10), bodyMat); hat.position.y = 1.88; hat.castShadow = true; group.add(hat);
    for (const sx of [-0.16, 0.16]) { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.55, 3, 6), clothMat); leg.position.set(sx, 0.4, 0); leg.castShadow = true; group.add(leg); }
    this.armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.5, 3, 6), clothMat); this.armR.position.set(0.38, 1.25, 0); this.armR.castShadow = true; group.add(this.armR);
    this.armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.5, 3, 6), clothMat); this.armL.position.set(-0.38, 1.25, 0); this.armL.castShadow = true; group.add(this.armL);
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.06, 12), metalMat); shield.rotation.x = Math.PI / 2; shield.position.set(-0.5, 1.15, 0.15); shield.castShadow = true; group.add(shield);
    group.userData.isPlayer = true; this.mesh = group; this.scene.add(group); this.mesh.position.set(0, 0, 0);
  }
  buildWeapon() {
    const weapon = new THREE.Group();
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xb0b0b0, metalness: 0.9, roughness: 0.3 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a2a15 });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.14), metalMat); blade.position.y = 0.55; blade.castShadow = true; weapon.add(blade);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.28), metalMat); guard.position.y = 0.1; weapon.add(guard);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.25, 6), woodMat); handle.position.y = -0.05; weapon.add(handle);
    weapon.position.set(0.52, 1.1, 0); weapon.rotation.z = 0.3; this.weapon = weapon; this.mesh.add(weapon);
  }
  update(dt, input, camera, time) {
    if (this.dead) { this.updateBars(); return; }
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    const mv = input.getMovementVector(); const running = input.isRunning(); const speed = running ? 8 : 4.5;
    const camDir = new THREE.Vector3(); camera.getWorldDirection(camDir); camDir.y = 0; camDir.normalize();
    const camRight = new THREE.Vector3().crossVectors(camDir, new THREE.Vector3(0,1,0)).normalize();
    const moveDir = new THREE.Vector3().addScaledVector(camDir, -mv.z).addScaledVector(camRight, mv.x);
    let moving = moveDir.lengthSq() > 0.01;
    if (moving) { moveDir.normalize(); this.facing = Math.atan2(moveDir.x, moveDir.z); }
    if (input.actionState.dodge && this.dodgeCooldown <= 0 && this.stamina >= 25 && (moving || this.state !== 'idle')) {
      const dir = moving ? moveDir.clone() : new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
      this.velocity.addScaledVector(dir, 14); this.stamina -= 25; this.dodgeCooldown = 0.8; this.invulnerable = 0.35; this.state = 'dodge'; this.audio.playSwing();
    }
    if (input.actionState.jump && this.grounded && this.stamina >= 10) { this.velocity.y = 8; this.grounded = false; this.stamina -= 10; input.actionState.jump = false; }
    const blocking = input.actionState.block && this.stamina > 0 && this.grounded;
    this.state = blocking ? 'block' : (moving ? (running ? 'run' : 'walk') : 'idle');
    if (input.actionState.attack && this.attackCooldown <= 0 && this.stamina >= 15 && !blocking) this.doAttack(input);
    input.actionState.attack = false;
    this.velocity.y += this.physics.gravity * dt;
    const horizVel = new THREE.Vector3(); if (moving && !blocking) horizVel.copy(moveDir).multiplyScalar(speed);
    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, horizVel.x, Math.min(1, dt * 12));
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, horizVel.z, Math.min(1, dt * 12));
    const delta = new THREE.Vector3(this.velocity.x * dt, 0, this.velocity.z * dt);
    const res = this.physics.resolveMovement(this.mesh.position, this.radius, delta);
    this.mesh.position.x = res.position.x; this.mesh.position.z = res.position.z;
    this.mesh.position.y += this.velocity.y * dt;
    const groundY = this.physics.getGroundHeight(this.mesh.position.x, this.mesh.position.z);
    if (this.mesh.position.y <= groundY) { this.mesh.position.y = groundY; this.velocity.y = 0; this.grounded = true; }
    else { this.grounded = false; }
    if (this.state !== 'run' && this.state !== 'dodge' && this.state !== 'attack') this.stamina = Math.min(this.maxStamina, this.stamina + dt * 15);
    const targetRot = this.facing; const diff = ((targetRot - this.mesh.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
    this.mesh.rotation.y += diff * Math.min(1, dt * 12);
    this.animate(time, moving, running); this.updateBars();
  }
  doAttack(input) {
    this.state = 'attack'; this.attackCooldown = 0.45; this.stamina -= 15; this.audio.playSwing();
    this.attackAnim = 0; this.attackActive = true;
    const attackRange = 2.4; const attackArc = Math.PI * 0.7;
    const forward = new THREE.Vector3(Math.sin(this.mesh.rotation.y), 0, Math.cos(this.mesh.rotation.y));
    const enemies = this.scene.userData.enemies || [];
    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      const toEnemy = enemy.mesh.position.clone().sub(this.mesh.position); toEnemy.y = 0;
      const dist = toEnemy.length();
      if (dist < attackRange) {
        toEnemy.normalize(); const dot = toEnemy.dot(forward);
        if (dot > Math.cos(attackArc / 2)) { const dmg = 20 * this.stats.strength; enemy.takeDamage(dmg, forward); this.audio.playHit(); }
      }
    }
  }
  animate(time, moving, running) {
    const freq = running ? 12 : 8; const amp = moving ? (running ? 0.5 : 0.3) : 0; const swing = Math.sin(time * freq) * amp;
    this.armR.rotation.x = swing; this.armL.rotation.x = -swing;
    if (this.attackActive) {
      this.attackAnim += 0.08; const a = this.attackAnim;
      if (a < 0.5) this.armR.rotation.x = -2.5 * (a / 0.5);
      else if (a < 1) this.armR.rotation.x = -2.5 + 4 * ((a - 0.5) / 0.5);
      else if (a < 1.5) this.armR.rotation.x = 1.5 * (1 - (a - 1) / 0.5);
      else { this.attackActive = false; this.attackAnim = 0; this.armR.rotation.x = 0; }
    } else if (this.state === 'block') { this.armL.rotation.x = -1.4; this.armR.rotation.x = -0.5; }
    else if (!moving) { this.armR.rotation.x = Math.sin(time * 2) * 0.03; this.armL.rotation.x = -Math.sin(time * 2) * 0.03; }
  }
  takeDamage(amount, fromDir) {
    if (this.invulnerable > 0 || this.dead) return;
    const blocking = this.state === 'block'; let dmg = amount;
    if (blocking) {
      const forward = new THREE.Vector3(Math.sin(this.mesh.rotation.y), 0, Math.cos(this.mesh.rotation.y));
      if (fromDir && forward.dot(fromDir.clone().normalize()) > 0.2) { dmg = Math.max(0, dmg * 0.25); this.stamina = Math.max(0, this.stamina - 20); }
    }
    this.health -= dmg / this.stats.defense; this.invulnerable = 0.4; this.audio.playHit();
    const vignette = document.getElementById('damage-vignette'); vignette.classList.add('hit'); setTimeout(() => vignette.classList.remove('hit'), 200);
    if (this.health <= 0) { this.health = 0; this.dead = true; this.state = 'dead'; this.mesh.rotation.x = -Math.PI / 2; this.mesh.position.y = 0.3; }
    this.updateBars();
  }
  heal(amount) { this.health = Math.min(this.maxHealth, this.health + amount); this.updateBars(); }
  respawn(pos) {
    this.health = this.maxHealth; this.stamina = this.maxStamina; this.dead = false; this.state = 'idle';
    this.mesh.rotation.x = 0; this.mesh.rotation.y = 0; this.mesh.position.copy(pos); this.velocity.set(0,0,0); this.updateBars();
  }
  updateBars() {
    const hf = document.getElementById('health-fill'); const ht = document.getElementById('health-text'); const sf = document.getElementById('stamina-fill');
    if (hf) hf.style.width = `${(this.health / this.maxHealth) * 100}%`;
    if (ht) ht.textContent = Math.ceil(this.health);
    if (sf) sf.style.width = `${(this.stamina / this.maxStamina) * 100}%`;
  }
}
