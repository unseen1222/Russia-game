import * as THREE from 'three';
import { Renderer } from './engine/Renderer.js';
import { Input } from './engine/Input.js';
import { AudioManager } from './engine/Audio.js';
import { Physics } from './engine/Physics.js';
import { Player } from './game/Player.js';
import { ThirdPersonCamera } from './game/Camera.js';
import { World } from './game/World.js';
import { DialogueSystem } from './game/Dialogue.js';
import { Inventory } from './game/Inventory.js';
import { SaveSystem } from './game/SaveSystem.js';
import { Chapter1 } from './chapters/Chapter1_Rurik.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new Renderer(this.canvas);
    this.scene = this.renderer.scene;
    this.camera = this.renderer.camera;

    this.input = new Input();
    this.audio = new AudioManager();
    this.physics = new Physics();

    this.player = new Player(this.scene, this.physics, this.audio);
    this.cameraCtrl = new ThirdPersonCamera(this.camera, this.player.mesh);
    this.world = new World(this.scene, this.physics);
    this.dialogue = new DialogueSystem();
    this.inventory = new Inventory();

    this.chapter = null;
    this.running = false;
    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this._miniCanvas = null;

    this.ui = {
      openDialogue: (npc, cb) => this.dialogue.open(npc, cb),
      setQuest: (title, text) => {
        document.getElementById('quest-title').textContent = title;
        document.getElementById('quest-objective').textContent = text;
      },
      showAchievement: (title, text) => this.showAchievement(title, text)
    };

    this.scene.userData.onLevelUp = (level) => {
      this.showAchievement('Новый уровень!', 'Уровень ' + level);
    };

    this.bindUI();
    this.setupMobileCheck();
  }

  bindUI() {
    document.getElementById('btn-new-game').onclick = () => this.newGame();
    document.getElementById('btn-continue').onclick = () => this.continueGame();
    document.getElementById('btn-settings').onclick = () => this.openSettings();
    document.getElementById('btn-credits').onclick = () => alert('РОССИЯ: СКВОЗЬ ВЕКА\n\nГлава I: Призвание Рюрика');
    document.getElementById('btn-pause').onclick = () => this.pause();
    document.getElementById('btn-start-chapter').onclick = () => this.startChapter();
    document.getElementById('btn-respawn').onclick = () => this.respawn();
    document.getElementById('btn-close-settings').onclick = () => document.getElementById('settings-panel').classList.add('hidden');
    document.getElementById('btn-close-map').onclick = () => this.toggleMap();
    document.getElementById('btn-map-mobile').onclick = () => this.toggleMap();

    document.getElementById('s-music').oninput = e => this.audio.musicVolume = parseFloat(e.target.value);
    document.getElementById('s-sfx').oninput = e => this.audio.sfxVolume = parseFloat(e.target.value);
    document.getElementById('s-sens').oninput = e => this.cameraCtrl.sensitivity = parseFloat(e.target.value) * 0.001;

    this.input.onInventoryToggle = () => this.inventory.toggle();
    this.input.onMapToggle = () => this.toggleMap();

    this.canvas.addEventListener('click', () => {
      if (this.running && !this.dialogue.active) {
        this.input.requestPointerLock();
      }
    });
  }

  setupMobileCheck() {
    this.isMobile = matchMedia('(hover: none), (pointer: coarse)').matches;
  }

  newGame() {
    SaveSystem.clear();
    this.beginChapter1();
  }

  continueGame() {
    const data = SaveSystem.load();
    if (!data) { this.newGame(); return; }
    this.beginChapter1(true);
  }

  beginChapter1() {
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('chapter-intro').classList.remove('hidden');
  }

  startChapter() {
    document.getElementById('chapter-intro').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    if (this.isMobile) document.getElementById('mobile-controls').classList.remove('hidden');

    this.audio.init();
    this.chapter = new Chapter1(this.scene, this.physics, this.player, this.world, this.audio, this.ui);
    this.chapter.start();

    this.running = true;
    this.clock.start();
    this.loop();
  }

  pause() {
    this.running = !this.running;
    if (this.running) { this.clock.start(); this.loop(); }
  }

  respawn() {
    document.getElementById('death-screen').classList.add('hidden');
    this.player.respawn(new THREE.Vector3(0, 0, 25));
    this.running = true;
    this.clock.start();
    this.loop();
  }

  openSettings() {
    document.getElementById('settings-panel').classList.remove('hidden');
  }

  toggleMap() {
    const p = document.getElementById('map-panel');
    p.classList.toggle('hidden');
    if (!p.classList.contains('hidden')) this.drawMap();
  }

  drawMap() {
    const canvas = document.getElementById('map-canvas');
    const ctx = canvas.getContext('2d');
    const size = Math.min(canvas.clientWidth, canvas.clientHeight);
    canvas.width = size;
    canvas.height = size;

    const cx = size / 2;
    const cy = size / 2;
    const scale = size / 100;

    ctx.fillStyle = '#2a3a1a';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(138,109,59,0.15)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
      const p = (size / 10) * i;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
    }

    ctx.fillStyle = 'rgba(42,90,122,0.85)';
    ctx.fillRect(cx + 30 * scale, 0, 15 * scale, size);

    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 15 * scale, cy - 15 * scale, 30 * scale, 30 * scale);

    ctx.strokeStyle = '#2a3a1a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 2.5 * scale, cy + 15 * scale);
    ctx.lineTo(cx + 2.5 * scale, cy + 15 * scale);
    ctx.stroke();

    ctx.fillStyle = '#5a3a1e';
    const houses = [
      { x: -8, z: -6, w: 5, d: 4 }, { x: 8, z: -6, w: 5, d: 4 },
      { x: -8, z: 6, w: 5, d: 4 }, { x: 8, z: 6, w: 5, d: 4 }
    ];
    for (const h of houses) {
      ctx.fillRect(cx + (h.x - h.w / 2) * scale, cy + (h.z - h.d / 2) * scale, h.w * scale, h.d * scale);
    }

    ctx.fillStyle = '#ff8020';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();

    if (this.chapter) {
      for (const npc of this.chapter.npcs) {
        const nx = cx + npc.mesh.position.x * scale;
        const ny = cy + npc.mesh.position.z * scale;
        ctx.fillStyle = npc.name === 'Рюрик' ? '#e0b73c' : '#6ab04c';
        ctx.beginPath();
        ctx.arc(nx, ny, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    const enemies = this.scene.userData.enemies || [];
    for (const e of enemies) {
      if (!e.alive) continue;
      const ex = cx + e.mesh.position.x * scale;
      const ey = cy + e.mesh.position.z * scale;
      ctx.fillStyle = '#c0392b';
      ctx.beginPath();
      ctx.arc(ex, ey, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    const px = cx + this.player.mesh.position.x * scale;
    const py = cy + this.player.mesh.position.z * scale;
    const rot = this.player.mesh.rotation.y;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-rot);
    ctx.fillStyle = '#e0b73c';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(-5, 5);
    ctx.lineTo(0, 2);
    ctx.lineTo(5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#e8dcc0';
    ctx.font = 'bold 14px Georgia';
    ctx.fillText('Ладога, 862 г.', 12, 24);

    ctx.font = '11px Georgia';
    const legendY = size - 70;
    ctx.fillStyle = '#e0b73c'; ctx.fillText('■ Вы', 12, legendY);
    ctx.fillStyle = '#6ab04c'; ctx.fillText('■ NPC', 12, legendY + 16);
    ctx.fillStyle = '#c0392b'; ctx.fillText('■ Враги', 12, legendY + 32);
    ctx.fillStyle = '#e0b73c'; ctx.fillText('★ Князь', 12, legendY + 48);
  }

  drawMiniMap() {
    const el = document.getElementById('minimap');
    if (!el) return;
    if (!this._miniCanvas) {
      this._miniCanvas = document.createElement('canvas');
      this._miniCanvas.width = 110;
      this._miniCanvas.height = 110;
      this._miniCanvas.style.display = 'block';
      el.appendChild(this._miniCanvas);
    }
    const canvas = this._miniCanvas;
    const ctx = canvas.getContext('2d');
    const size = 110;
    const cx = size / 2;
    const cy = size / 2;
    const scale = 2.0;

    ctx.fillStyle = 'rgba(26,20,16,0.85)';
    ctx.fillRect(0, 0, size, size);

    // Ориентир — крепость (рисуем стены относительно игрока)
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 1.5;
    const wallPos = this.player.mesh.position;
    // Углы крепости: ±15 по x/z
    const corners = [[-15,-15],[15,-15],[15,15],[-15,15]];
    ctx.beginPath();
    corners.forEach((c, i) => {
      const dx = (c[0] - wallPos.x) * scale + cx;
      const dz = (c[1] - wallPos.z) * scale + cy;
      if (i === 0) ctx.moveTo(dx, dz); else ctx.lineTo(dx, dz);
    });
    ctx.closePath();
    ctx.stroke();

    // Враги
    const enemies = this.scene.userData.enemies || [];
    for (const e of enemies) {
      if (!e.alive) continue;
      const dx = (e.mesh.position.x - this.player.mesh.position.x) * scale + cx;
      const dz = (e.mesh.position.z - this.player.mesh.position.z) * scale + cy;
      if (dx > -5 && dx < size + 5 && dz > -5 && dz < size + 5) {
        ctx.fillStyle = '#c0392b';
        ctx.beginPath();
        ctx.arc(dx, dz, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // NPC
    if (this.chapter) {
      for (const npc of this.chapter.npcs) {
        const dx = (npc.mesh.position.x - this.player.mesh.position.x) * scale + cx;
        const dz = (npc.mesh.position.z - this.player.mesh.position.z) * scale + cy;
        if (dx > -5 && dx < size + 5 && dz > -5 && dz < size + 5) {
          ctx.fillStyle = npc.name === 'Рюрик' ? '#e0b73c' : '#6ab04c';
          ctx.beginPath();
          ctx.arc(dx, dz, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Игрок — стрелка в центре
    const rot = this.player.mesh.rotation.y;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-rot);
    ctx.fillStyle = '#e0b73c';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(-4, 4);
    ctx.lineTo(0, 1);
    ctx.lineTo(4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  showAchievement(title, text) {
    const toast = document.getElementById('achievement-toast');
    toast.innerHTML = `<strong>${title}</strong><br>${text}`;
    toast.classList.remove('hidden');
    toast.style.animation = 'none';
    toast.offsetHeight;
    toast.style.animation = 'slideIn 0.4s ease';
    clearTimeout(this._toastTimeout);
    this._toastTimeout = setTimeout(() => toast.classList.add('hidden'), 3500);
  }

  loop() {
    if (!this.running) return;
    requestAnimationFrame(() => this.loop());

    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;

    this.world.update(dt, this.elapsed);
    this.player.update(dt, this.input, this.camera, this.elapsed);
    this.cameraCtrl.update(dt, this.input);

    if (this.chapter) this.chapter.update(dt, this.elapsed);

    this.checkInteraction();
    this.drawMiniMap();

    if (this.player.dead && document.getElementById('death-screen').classList.contains('hidden')) {
      document.getElementById('death-screen').classList.remove('hidden');
      this.running = false;
    }

    this.renderer.render();
  }

  checkInteraction() {
    const promptEl = document.getElementById('interaction-prompt');
    let nearest = null;
    let bestDist = 2.5;
    const pPos = this.player.mesh.position;

    if (this.chapter) {
      for (const npc of this.chapter.npcs) {
        if (!npc.interactable) continue;
        const d = npc.mesh.position.distanceTo(pPos);
        if (d < bestDist) { bestDist = d; nearest = { type: 'npc', target: npc }; }
      }
      for (const item of this.chapter.interactables) {
        if (item.removed) continue;
        const d = item.mesh.position.distanceTo(pPos);
        if (d < bestDist) { bestDist = d; nearest = { type: 'item', target: item }; }
      }
    }

    if (nearest) {
      promptEl.textContent = (nearest.target.prompt || 'E — поговорить');
      promptEl.classList.remove('hidden');
      if (this.input.consumeInteract()) {
        nearest.target.onInteract();
      }
    } else {
      promptEl.classList.add('hidden');
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__game = new Game();
});
