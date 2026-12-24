export class Input {
  constructor() {
    this.keys = {};
    this.left = { x: 0, y: 0, active: false, id: null };
    this.right = { dx: 0, dy: 0, active: false, id: null, lx: 0, ly: 0 };
    this.act = { attack: false, block: false, dodge: false, jump: false, interact: false };
    this.interactPressed = false;
    window.addEventListener('keydown', e => this.onKey(e, true));
    window.addEventListener('keyup', e => this.onKey(e, false));
    this.setupTouch();
  }
  onKey(e, down) {
    this.keys[e.code] = down;
    if (down && e.code === 'KeyE') this.interactPressed = true;
    if (down && e.code === 'Space') this.act.jump = true;
    if (down && (e.code === 'KeyJ' || e.code === 'Mouse0')) this.act.attack = true;
    if (down && e.code === 'ShiftLeft') this.act.dodge = true;
  }
  setupTouch() {
    const lz = document.getElementById('joystick-left');
    if (!lz) return;
    const knob = lz.querySelector('.joystick-knob');
    lz.addEventListener('touchstart', e => {
      e.preventDefault();
      const t = e.changedTouches[0];
      this.left.id = t.identifier; this.left.active = true;
      this.updateJoy(t.clientX, t.clientY, knob, lz);
    }, { passive: false });
    lz.addEventListener('touchmove', e => {
      e.preventDefault();
      for (const t of e.changedTouches)
        if (t.identifier === this.left.id) this.updateJoy(t.clientX, t.clientY, knob, lz);
    }, { passive: false });
    const endL = e => {
      for (const t of e.changedTouches)
        if (t.identifier === this.left.id) {
          this.left.active = false; this.left.x = 0; this.left.y = 0;
          this.left.id = null; knob.style.transform = 'translate(0,0)';
        }
    };
    lz.addEventListener('touchend', endL, { passive: false });
    lz.addEventListener('touchcancel', endL, { passive: false });

    const rz = document.getElementById('joystick-right');
    if (rz) {
      rz.addEventListener('touchstart', e => {
        e.preventDefault();
        const t = e.changedTouches[0];
        this.right.id = t.identifier; this.right.active = true;
        this.right.lx = t.clientX; this.right.ly = t.clientY;
      }, { passive: false });
      rz.addEventListener('touchmove', e => {
        e.preventDefault();
        for (const t of e.changedTouches)
          if (t.identifier === this.right.id) {
            this.right.dx += (t.clientX - this.right.lx) * 2.2;
            this.right.dy += (t.clientY - this.right.ly) * 2.2;
            this.right.lx = t.clientX; this.right.ly = t.clientY;
          }
      }, { passive: false });
      const endR = e => {
        for (const t of e.changedTouches)
          if (t.identifier === this.right.id) {
            this.right.active = false; this.right.id = null;
          }
      };
      rz.addEventListener('touchend', endR, { passive: false });
      rz.addEventListener('touchcancel', endR, { passive: false });
    }

    const bind = (id, a) => {
      const b = document.getElementById(id);
      if (!b) return;
      b.addEventListener('touchstart', e => {
        e.preventDefault();
        this.act[a] = true;
        if (a === 'interact') this.interactPressed = true;
      });
      b.addEventListener('touchend', e => {
        e.preventDefault();
        this.act[a] = false;
      });
    };
    bind('btn-attack', 'attack');
    bind('btn-block', 'block');
    bind('btn-dodge', 'dodge');
    bind('btn-jump', 'jump');
    bind('btn-interact', 'interact');
  }
  updateJoy(cx, cy, knob, zone) {
    const r = zone.getBoundingClientRect();
    let dx = (cx - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (cy - (r.top + r.height / 2)) / (r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    this.left.x = dx; this.left.y = dy;
    knob.style.transform = `translate(${dx * 40}px, ${dy * 40}px)`;
  }
  getMove() {
    let x = 0, z = 0;
    if (this.keys['KeyW']) z -= 1;
    if (this.keys['KeyS']) z += 1;
    if (this.keys['KeyA']) x -= 1;
    if (this.keys['KeyD']) x += 1;
    if (this.left.active) { x += this.left.x; z += this.left.y; }
    const len = Math.hypot(x, z);
    if (len > 1) { x /= len; z /= len; }
    return { x, z };
  }
  getCam() {
    const dx = this.right.dx, dy = this.right.dy;
    this.right.dx = 0; this.right.dy = 0;
    return { dx, dy };
  }
  isRunning() { return this.keys['ShiftLeft'] || false; }
  consumeInteract() {
    if (this.interactPressed) { this.interactPressed = false; return true; }
    return false;
  }
}
