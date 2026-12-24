export class Input {
  constructor() {
    this.keys = {};
    this.mouse = { dx: 0, dy: 0, locked: false };
    this.touch = {
      left: { x: 0, y: 0, active: false, id: null, startX: 0, startY: 0 },
      right: { x: 0, y: 0, active: false, id: null, lastX: 0, lastY: 0 }
    };
    this.actionState = { attack: false, block: false, dodge: false, jump: false, interact: false };
    this.interactPressed = false;

    window.addEventListener('keydown', e => this.onKey(e, true));
    window.addEventListener('keyup', e => this.onKey(e, false));
    document.addEventListener('mousemove', e => {
      if (document.pointerLockElement) {
        this.mouse.dx += e.movementX;
        this.mouse.dy += e.movementY;
      }
    });
    document.addEventListener('pointerlockchange', () => {
      this.mouse.locked = document.pointerLockElement !== null;
    });

    this.setupMobileControls();
  }

  onKey(e, down) {
    const k = e.code;
    this.keys[k] = down;
    if (down && k === 'KeyE') this.interactPressed = true;
    if (down && k === 'KeyI') this.onInventoryToggle?.();
    if (down && k === 'KeyM') this.onMapToggle?.();
    if (down && k === 'Space') this.actionState.jump = true;
    if (down && (k === 'KeyJ' || k === 'Mouse0')) this.actionState.attack = true;
    if (down && k === 'ShiftLeft') this.actionState.dodge = true;
  }

  requestPointerLock() {
    document.getElementById('game-canvas').requestPointerLock?.();
  }

  getMovementVector() {
    let x = 0, z = 0;
    if (this.keys['KeyW']) z -= 1;
    if (this.keys['KeyS']) z += 1;
    if (this.keys['KeyA']) x -= 1;
    if (this.keys['KeyD']) x += 1;

    if (this.touch.left.active) {
      x += this.touch.left.x;
      z += this.touch.left.y;
    }
    const len = Math.hypot(x, z);
    if (len > 1) { x /= len; z /= len; }
    return { x, z };
  }

  getCameraRotation() {
    let dx = this.mouse.dx, dy = this.mouse.dy;
    this.mouse.dx = 0; this.mouse.dy = 0;

    if (this.touch.right.active) {
      dx += this.touch.right.dx;
      dy += this.touch.right.dy;
      this.touch.right.dx = 0;
      this.touch.right.dy = 0;
    }
    return { dx, dy };
  }

  isRunning() {
    return this.keys['ShiftLeft'] || this.keys['ShiftRight'] || false;
  }

  consumeInteract() {
    if (this.interactPressed) { this.interactPressed = false; return true; }
    return false;
  }

  setupMobileControls() {
    // 1. Динамический джойстик слева
    const leftZone = document.getElementById('joystick-left');
    const knob = leftZone.querySelector('.joystick-knob');

    leftZone.addEventListener('touchstart', e => {
      e.preventDefault();
      const t = e.changedTouches[0];
      this.touch.left.id = t.identifier;
      this.touch.left.active = true;
      this.touch.left.startX = t.clientX;
      this.touch.left.startY = t.clientY;
      this.updateLeftJoystick(t.clientX, t.clientY);
    }, { passive: false });

    leftZone.addEventListener('touchmove', e => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === this.touch.left.id) {
          this.updateLeftJoystick(t.clientX, t.clientY);
        }
      }
    }, { passive: false });

    const endLeft = e => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.touch.left.id) {
          this.touch.left.active = false;
          this.touch.left.x = 0; this.touch.left.y = 0;
          this.touch.left.id = null;
          knob.style.transform = 'translate(0,0)';
        }
      }
    };
    leftZone.addEventListener('touchend', endLeft, { passive: false });
    leftZone.addEventListener('touchcancel', endLeft, { passive: false });

    // 2. Свайп камеры справа
    const rightZone = document.getElementById('joystick-right');
    rightZone.addEventListener('touchstart', e => {
      e.preventDefault();
      const t = e.changedTouches[0];
      this.touch.right.id = t.identifier;
      this.touch.right.active = true;
      this.touch.right.lastX = t.clientX;
      this.touch.right.lastY = t.clientY;
      this.touch.right.dx = 0;
      this.touch.right.dy = 0;
    }, { passive: false });

    rightZone.addEventListener('touchmove', e => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === this.touch.right.id) {
          const dx = t.clientX - this.touch.right.lastX;
          const dy = t.clientY - this.touch.right.lastY;
          this.touch.right.dx += dx * 2.2;
          this.touch.right.dy += dy * 2.2;
          this.touch.right.lastX = t.clientX;
          this.touch.right.lastY = t.clientY;
        }
      }
    }, { passive: false });

    const endRight = e => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.touch.right.id) {
          this.touch.right.active = false;
          this.touch.right.id = null;
        }
      }
    };
    rightZone.addEventListener('touchend', endRight, { passive: false });
    rightZone.addEventListener('touchcancel', endRight, { passive: false });

    // 3. Кнопки действий
    const bindBtn = (id, action) => {
      const btn = document.getElementById(id);
      btn.addEventListener('touchstart', e => {
        e.preventDefault();
        this.actionState[action] = true;
        if (action === 'interact') this.interactPressed = true;
      });
      btn.addEventListener('touchend', e => {
        e.preventDefault();
        this.actionState[action] = false;
      });
    };
    bindBtn('btn-attack', 'attack');
    bindBtn('btn-block', 'block');
    bindBtn('btn-dodge', 'dodge');
    bindBtn('btn-jump', 'jump');
    bindBtn('btn-interact', 'interact');
  }

  updateLeftJoystick(cx, cy) {
    const leftZone = document.getElementById('joystick-left');
    const knob = leftZone.querySelector('.joystick-knob');
    const r = leftZone.getBoundingClientRect();
    const centerX = r.left + r.width / 2;
    const centerY = r.top + r.height / 2;

    let dx = (cx - centerX) / (r.width / 2);
    let dy = (cy - centerY) / (r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }

    this.touch.left.x = dx;
    this.touch.left.y = dy;
    knob.style.transform = `translate(${dx * 40}px, ${dy * 40}px)`;
  }
}
