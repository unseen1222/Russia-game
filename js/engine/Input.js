export class Input {
  constructor() {
    this.keys = {};
    this.mouse = { dx: 0, dy: 0, locked: false };
    this.touch = { left: { x: 0, y: 0, active: false }, right: { x: 0, y: 0, active: false } };
    this.actionState = { attack: false, block: false, dodge: false, jump: false, interact: false };
    this.interactPressed = false;
    window.addEventListener('keydown', e => this.onKey(e, true));
    window.addEventListener('keyup', e => this.onKey(e, false));
    document.addEventListener('mousemove', e => {
      if (document.pointerLockElement) { this.mouse.dx += e.movementX; this.mouse.dy += e.movementY; }
    });
    document.addEventListener('pointerlockchange', () => { this.mouse.locked = document.pointerLockElement !== null; });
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
  requestPointerLock() { document.getElementById('game-canvas').requestPointerLock?.(); }
  getMovementVector() {
    let x = 0, z = 0;
    if (this.keys['KeyW']) z -= 1;
    if (this.keys['KeyS']) z += 1;
    if (this.keys['KeyA']) x -= 1;
    if (this.keys['KeyD']) x += 1;
    if (this.touch.left.active) { x += this.touch.left.x; z += this.touch.left.y; }
    const len = Math.hypot(x, z);
    if (len > 1) { x /= len; z /= len; }
    return { x, z };
  }
  getCameraRotation() {
    let dx = this.mouse.dx, dy = this.mouse.dy;
    this.mouse.dx = 0; this.mouse.dy = 0;
    if (this.touch.right.active) { dx += this.touch.right.x * 30; dy += this.touch.right.y * 20; }
    return { dx, dy };
  }
  isRunning() { return this.keys['ShiftLeft'] || this.keys['ShiftRight'] || false; }
  consumeInteract() { if (this.interactPressed) { this.interactPressed = false; return true; } return false; }
  setupMobileControls() {
    const setupJoystick = (el, side) => {
      const knob = el.querySelector('.joystick-knob');
      let touchId = null;
      const rect = () => el.getBoundingClientRect();
      const update = t => {
        const r = rect(); const cx = r.left + r.width / 2; const cy = r.top + r.height / 2;
        let dx = (t.clientX - cx) / (r.width / 2); let dy = (t.clientY - cy) / (r.height / 2);
        const len = Math.hypot(dx, dy); if (len > 1) { dx /= len; dy /= len; }
        this.touch[side].x = dx; this.touch[side].y = dy;
        knob.style.transform = `translate(${dx * 40}px, ${dy * 40}px)`;
      };
      el.addEventListener('touchstart', e => { e.preventDefault(); touchId = e.changedTouches[0].identifier; this.touch[side].active = true; update(e.changedTouches[0]); }, { passive: false });
      el.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === touchId) update(t); }, { passive: false });
      const onEnd = e => { for (const t of e.changedTouches) if (t.identifier === touchId) { touchId = null; this.touch[side] = { x: 0, y: 0, active: false }; knob.style.transform = 'translate(0,0)'; } };
      el.addEventListener('touchend', onEnd, { passive: false });
      el.addEventListener('touchcancel', onEnd, { passive: false });
    };
    setupJoystick(document.getElementById('joystick-left'), 'left');
    setupJoystick(document.getElementById('joystick-right'), 'right');
    const bindBtn = (id, action) => {
      const btn = document.getElementById(id);
      btn.addEventListener('touchstart', e => { e.preventDefault(); this.actionState[action] = true; if (action === 'interact') this.interactPressed = true; });
      btn.addEventListener('touchend', e => { e.preventDefault(); this.actionState[action] = false; });
    };
    bindBtn('btn-attack', 'attack'); bindBtn('btn-block', 'block'); bindBtn('btn-dodge', 'dodge'); bindBtn('btn-jump', 'jump'); bindBtn('btn-interact', 'interact');
  }
}
