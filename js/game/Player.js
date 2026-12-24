import * as THREE from 'three';

export class Player {
  constructor(scene, physics, audio) {
    this.scene = scene;
    this.physics = physics;
    this.audio = audio;

    this.maxHealth = 100;
    this.health = 100;
    this.maxStamina = 100;
    this.stamina = 100;

    this.radius = 0.4;
    this.velocity = new THREE.Vector3();
    this.grounded = true;
    this.facing = 0;

    this.state = 'idle';
    this.attackCooldown = 0;
    this.dodgeCooldown = 0;
    this.invulnerable = 0;
    this.dead = false;

    this.comboStep = 0;
    this.comboTimer = 0;
    this.comboResetTime = 1.2;

    this.hitStopTime = 0;
    this.stepTimer = 0;

    this.stats = { strength: 1, agility: 1, defense: 1 };
    this.xp = 0;
    this.level = 1;

    this.buildMesh();
    this.buildWeapon();
  }

  buildMesh() {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x7a4a2a, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd8a67a, roughness: 0.7 });
    const clothMat = new THREE.MeshStandardMaterial({ color: 0x3d2a1a, roughness: 0.9 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, metalness: 0.8, roughness: 0.4 });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x2a1a0a, roughness: 0.8 });

    // Торс
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.55, 4, 8), clothMat);
    torso.position.y = 1.15;
    torso.castShadow = true;
    group.add(torso);

    // Пояс
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 12), leatherMat);
    belt.position.y = 0.9;
    group.add(belt);

    // Голова
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), skinMat);
    head.position.y = 1.72;
    head.castShadow = true;
    group.add(head);

    // Глаза
    for (const sx of [-0.07, 0.07]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), new THREE.MeshStandardMaterial({ color: 0x1a1a1a }));
      eye.position.set(sx, 1.76, 0.18);
      group.add(eye);
    }

    // Борода
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0x5a3a1a, roughness: 1 }));
    beard.position.set(0, 1.55, 0.16);
    beard.rotation.x = 0.2;
    group.add(beard);

    // Шапка меховая
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.16, 10), bodyMat);
    hat.position.y = 1.88;
    hat.castShadow = true;
    group.add(hat);

    // Мех на шапке
    const fur = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 6, 12), new THREE.MeshStandardMaterial({ color: 0x8a8a8a, roughness: 1 }));
    fur.rotation.x = Math.PI / 2;
    fur.position.y = 1.82;
    group.add(fur);

    // Ноги
    for (const sx of [-0.16, 0.16]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.55, 3, 6), clothMat);
      leg.position.set(sx, 0.4, 0);
      leg.castShadow = true;
      group.add(leg);
      // Сапоги
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.3), leatherMat);
      boot.position.set(sx, 0.1, 0.05);
      boot.castShadow = true;
      group.add(boot);
    }

    // Руки
    this.armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.5, 3, 6), clothMat);
    this.armR.position.set(0.38, 1.25, 0);
    this.armR.castShadow = true;
    group.add(this.armR);

    this.armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.5, 3, 6), clothMat);
    this.armL.position.set(-0.38, 1.25, 0);
    this.armL.castShadow = true;
    group.add(this.armL);

    // Щит
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.06, 12), metalMat);
    shield.rotation.x = Math.PI / 2;
    shield.position.set(-0.5, 1.15, 0.15);
    shield.castShadow = true;
    group.add(shield);

    // Кожаная перевязь
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.03, 6, 12), leatherMat);
    strap.position.y = 1.35;
    strap.rotation.x = Math.PI / 2.5;
    strap.rotation.z = 0.3;
    group.add(strap);

    group.userData.isPlayer = true;
    this.mesh = group;
    this.scene.add(group);
    this.mesh.position.set(0, 0, 0);
  }

  buildWeapon() {
    const weapon = new THREE.Group();
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xc0c0c0, metalness: 0.95, roughness: 0.25 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a2a15 });

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.14), metalMat);
    blade.position.y = 0.55;
    blade.castShadow = true;
    weapon.add(blade);

    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.28), metalMat);
    guard.position.y = 0.1;
    weapon.add(guard);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.25, 6), woodMat);
    handle.position.y = -0.05;
    weapon.add(handle);

    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), metalMat);
    pommel.position.y = -0.2;
    weapon.add(pommel);

    weapon.position.set(0.52, 1.1, 0);
    weapon.rotation.z = 0.3;
    this.weapon = weapon;
    this.mesh.add(weapon);
  }

  update(dt, input, camera, time) {
    if (this.dead) {
      this.updateBars();
      return;
    }

    if (this.hitStopTime > 0) {
      this.hitStopTime -= dt;
      dt *= 0.05;
    }

    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.comboTimer = Math.max(0, this.comboTimer - dt);
    if (this.comboTimer <= 0) this.comboStep = 0;

    const mv = input.getMovementVector();
    const running = input.isRunning();
    const speed = running ? 8 : 4.5;

    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    camDir.y = 0;
    camDir.normalize();
    const camRight = new THREE.Vector3().crossVectors(camDir, new THREE.Vector3(0, 1, 0)).normalize();

    const moveDir = new THREE.Vector3()
      .addScaledVector(camDir, -mv.z)
      .addScaledVector(camRight, mv.x);

    let moving = moveDir.lengthSq() > 0.01;
    if (moving) {
      moveDir.normalize();
      this.facing = Math.atan2(moveDir.x, moveDir.z);
    }

    // Шаги со звуком
    if (moving && this.grounded) {
      this.stepTimer += dt * (running ? 12 : 8);
      if (this.stepTimer > Math.PI) {
        this.stepTimer -= Math.PI;
        this.audio.playStep();
      }
    }

    if (input.actionState.dodge && this.dodgeCooldown <= 0 && this.stamina >= 25 && (moving || this.state !== 'idle')) {
      const dir = moving ? moveDir.clone() : new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
      this.velocity.addScaledVector(dir, 14);
      this.stamina -= 25;
      this.dodgeCooldown = 0.8;
      this.invulnerable = 0.35;
      this.state = 'dodge';
      this.audio.playSwing();
    }

    if (input.actionState.jump && this.grounded && this.stamina >= 10) {
      this.velocity.y = 8;
      this.grounded = false;
      this.stamina -= 10;
      input.actionState.jump = false;
    }

    const blocking = input.actionState.block && this.stamina > 0 && this.grounded;
    this.state = blocking ? 'block' : (moving ? (running ? 'run' : 'walk') : 'idle');

    if (input.actionState.attack && this.attackCooldown <= 0 && this.stamina >= 15 && !blocking) {
      this.doAttack();
    }
    input.actionState.attack = false;

    this.velocity.y += this.physics.gravity * dt;

    const horizVel = new THREE.Vector3();
    if (moving && !blocking) horizVel.copy(moveDir).multiplyScalar(speed);

    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, horizVel.x, Math.min(1, dt * 12));
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, horizVel.z, Math.min(1, dt * 12));

    const delta = new THREE.Vector3(this.velocity.x * dt, 0, this.velocity.z * dt);
    const res = this.physics.resolveMovement(this.mesh.position, this.radius, delta);
    this.mesh.position.x = res.position.x;
    this.mesh.position.z = res.position.z;

    this.mesh.position.y += this.velocity.y * dt;
    const groundY = this.physics.getGroundHeight(this.mesh.position.x, this.mesh.position.z);
    if (this.mesh.position.y <= groundY) {
      this.mesh.position.y = groundY;
      this.velocity.y = 0;
      this.grounded = true;
    } else {
      this.grounded = false;
    }

    if (this.state !== 'run' && this.state !== 'dodge' && this.state !== 'attack') {
      this.stamina = Math.min(this.maxStamina, this.stamina + dt * 15);
    }

    const targetRot = this.facing;
    const diff = ((targetRot - this.mesh.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
    this.mesh.rotation.y += diff * Math.min(1, dt * 12);

    this.animate(time, moving, running);
    this.updateBars();
  }

  doAttack() {
    this.comboStep++;
    if (this.comboStep > 3) this.comboStep = 1;
    this.comboTimer = this.comboResetTime;

    const isHeavy = this.comboStep === 3;
    const dmgMult = isHeavy ? 2.2 : 1.0;
    const cooldown = isHeavy ? 0.75 : 0.4;

    this.state = 'attack';
    this.attackCooldown = cooldown;
    this.stamina -= 15;
    this.audio.playSwing();

    this.attackAnim = 0;
    this.attackActive = true;
    this.attackHeavy = isHeavy;

    const attackRange = isHeavy ? 3.0 : 2.4;
    const attackArc = isHeavy ? Math.PI * 0.9 : Math.PI * 0.7;
    const forward = new THREE.Vector3(Math.sin(this.mesh.rotation.y), 0, Math.cos(this.mesh.rotation.y));

    const enemies = this.scene.userData.enemies || [];
    let hitAny = false;

    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      const toEnemy = enemy.mesh.position.clone().sub(this.mesh.position);
      toEnemy.y = 0;
      const dist = toEnemy.length();
      if (dist < attackRange) {
        toEnemy.normalize();
        const dot = toEnemy.dot(forward);
        if (dot > Math.cos(attackArc / 2)) {
          const dmg = 20 * this.stats.strength * dmgMult;
          enemy.takeDamage(dmg, forward);
          hitAny = true;
          enemy.mesh.position.addScaledVector(forward, isHeavy ? 1.2 : 0.5);
          this.spawnHitEffect(enemy.mesh.position);
          this.showDamageNumber(enemy.mesh.position, Math.round(dmg), isHeavy);
        }
      }
    }

    if (hitAny) {
      this.hitStopTime = isHeavy ? 0.12 : 0.05;
      this.audio.playHit();
    }
  }

  spawnHitEffect(pos) {
    // Искры при попадании
    const count = 8;
    for (let i = 0; i < count; i++) {
      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 4, 4),
        new THREE.MeshBasicMaterial({ color: 0xffd700, transparent: true, opacity: 1 })
      );
      spark.position.copy(pos);
      spark.position.y += 1.2;
      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8 + 0.2, Math.random() - 0.5).normalize();
      spark.userData.velocity = dir.multiplyScalar(3 + Math.random() * 2);
      spark.userData.life = 0.4;
      this.scene.add(spark);

      const animate = () => {
        spark.userData.life -= 0.016;
        if (spark.userData.life <= 0) {
          this.scene.remove(spark);
          return;
        }
        spark.position.addScaledVector(spark.userData.velocity, 0.016);
        spark.userData.velocity.y -= 0.15;
        spark.material.opacity = spark.userData.life / 0.4;
        spark.scale.setScalar(spark.userData.life / 0.4);
        requestAnimationFrame(animate);
      };
      animate();
    }
  }

  showDamageNumber(pos, dmg, crit) {
    // Визуальный фидбэк через DOM-элемент не нужен — но можно добавить всплывающий текст
    // Для простоты — добавим подсветку через изменение цвета врага (обрабатывается в enemy.takeDamage)
  }

  animate(time, moving, running) {
    const freq = running ? 12 : 8;
    const amp = moving ? (running ? 0.5 : 0.3) : 0;
    const swing = Math.sin(time * freq) * amp;

    this.armR.rotation.x = swing;
    this.armL.rotation.x = -swing;

    if (this.attackActive) {
      this.attackAnim += this.attackHeavy ? 0.06 : 0.09;
      const a = this.attackAnim;
      if (a < 0.5) {
        this.armR.rotation.x = -2.7 * (a / 0.5);
      } else if (a < 1) {
        this.armR.rotation.x = -2.7 + 4.5 * ((a - 0.5) / 0.5);
      } else if (a < 1.5) {
        this.armR.rotation.x = 1.8 * (1 - (a - 1) / 0.5);
      } else {
        this.attackActive = false;
        this.attackAnim = 0;
        this.armR.rotation.x = 0;
      }
    } else if (this.state === 'block') {
      this.armL.rotation.x = -1.4;
      this.armR.rotation.x = -0.5;
    } else if (!moving) {
      this.armR.rotation.x = Math.sin(time * 2) * 0.03;
      this.armL.rotation.x = -Math.sin(time * 2) * 0.03;
    }
  }

  takeDamage(amount, fromDir) {
    if (this.invulnerable > 0 || this.dead) return;
    const blocking = this.state === 'block';
    let dmg = amount;

    if (blocking) {
      const forward = new THREE.Vector3(Math.sin(this.mesh.rotation.y), 0, Math.cos(this.mesh.rotation.y));
      if (fromDir && forward.dot(fromDir.clone().normalize()) > 0.2) {
        dmg = Math.max(0, dmg * 0.25);
        this.stamina = Math.max(0, this.stamina - 20);
      }
    }

    this.health -= dmg / this.stats.defense;
    this.invulnerable = 0.4;
    this.audio.playHurt();

    const vignette = document.getElementById('damage-vignette');
    vignette.classList.add('hit');
    setTimeout(() => vignette.classList.remove('hit'), 200);

    if (this.health <= 0) {
      this.health = 0;
      this.dead = true;
      this.state = 'dead';
      this.audio.playDeath();
      this.mesh.rotation.x = -Math.PI / 2;
      this.mesh.position.y = 0.3;
    }
    this.updateBars();
  }

  heal(amount) {
    this.health = Math.min(this.maxHealth, this.health + amount);
    this.updateBars();
  }

  addXP(amount) {
    this.xp += amount;
    const needed = this.level * 100;
    if (this.xp >= needed) {
      this.xp -= needed;
      this.level++;
      this.stats.strength += 0.1;
      this.stats.defense += 0.05;
      this.maxHealth += 10;
      this.health = this.maxHealth;
      if (this.scene.userData.onLevelUp) this.scene.userData.onLevelUp(this.level);
    }
  }

  respawn(pos) {
    this.health = this.maxHealth;
    this.stamina = this.maxStamina;
    this.dead = false;
    this.state = 'idle';
    this.mesh.rotation.x = 0;
    this.mesh.rotation.y = 0;
    this.mesh.position.copy(pos);
    this.velocity.set(0, 0, 0);
    this.comboStep = 0;
    this.updateBars();
  }

  updateBars() {
    const hf = document.getElementById('health-fill');
    const ht = document.getElementById('health-text');
    const sf = document.getElementById('stamina-fill');
    if (hf) hf.style.width = `${(this.health / this.maxHealth) * 100}%`;
    if (ht) ht.textContent = Math.ceil(this.health);
    if (sf) sf.style.width = `${(this.stamina / this.maxStamina) * 100}%`;
  }
}
