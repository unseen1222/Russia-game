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
    this._mini = null;
    this.ui = {
      openDialogue: (npc, cb) => this.dialogue.open(npc, cb),
      setQuest: (t, o) => {
        document.getElementById('quest-title').textContent = t;
        document.getElementById('quest-objective').textContent = o;
      },
      showAchievement: (t, x) => this.showAchievement(t, x)
    };
    this.scene.userData.onLevelUp = (lvl) => this.showAchievement('Новый уровень!', 'Уровень ' + lvl);
    this.bindUI();
    this.isMobile = matchMedia('(hover: none), (pointer: coarse)').matches;
  }

  bindUI() {
    const $ = id => document.getElementById(id);
    $('btn-new-game').onclick = () => { SaveSystem.clear(); this.beginChapter1(); };
    $('btn-continue').onclick = () => { const d = SaveSystem.load(); if (!d) this.beginChapter1(); else this.beginChapter1(); };
    $('btn-settings').onclick = () => $('settings-panel').classList.remove('hidden');
    $('btn-credits').onclick = () => alert('РОССИЯ: СКВОЗЬ ВЕКА');
    $('btn-pause').onclick = () => this.pause();
    $('btn-start-chapter').onclick = () => this.startChapter();
    $('btn-respawn').onclick = () => this.respawn();
    $('btn-close-settings').onclick = () => $('settings-panel').classList.add('hidden');
    $('btn-close-map').onclick = () => this.toggleMap();
    $('btn-map-mobile').onclick = () => this.toggleMap();
    $('s-music').oninput = e => this.audio.musicVolume = parseFloat(e.target.value);
    $('s-sfx').oninput = e => this.audio.sfxVolume = parseFloat(e.target.value);
    $('s-sens').oninput = e => this.cameraCtrl.sensitivity = parseFloat(e.target.value) * 0.001;
    this.input.onInventoryToggle = () => this.inventory.toggle();
    this.input.onMapToggle = () => this.toggleMap();
    this.canvas.addEventListener('click', () => {
      if (this.running && !this.dialogue.active) this.input.requestPointerLock();
    });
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

  pause() { this.running = !this.running; if (this.running) { this.clock.start(); this.loop(); } }
  respawn() { document.getElementById('death-screen').classList.add('hidden'); this.player.respawn(new THREE.Vector3(0, 0, 25)); this.running = true; this.clock.start(); this.loop(); }
  toggleMap() { const p = document.getElementById('map-panel'); p.classList.toggle('hidden'); if (!p.classList.contains('hidden')) this.drawMap(); }

  drawMap() {
    const c = document.getElementById('map-canvas');
    const ctx = c.getContext('2d');
    const s = Math.min(c.clientWidth, c.clientHeight);
    c.width = s; c.height = s;
    const cx = s / 2, cy = s / 2, sc = s / 100;
    ctx.fillStyle = '#2a3a1a'; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 3;
    ctx.strokeRect(cx - 15 * sc, cy - 15 * sc, 30 * sc, 30 * sc);
    ctx.fillStyle = '#5a3a1e';
    for (const h of [{x:-8,z:-6,w:5,d:4},{x:8,z:-6,w:5,d:4},{x:-8,z:6,w:5,d:4},{x:8,z:6,w:5,d:4}])
      ctx.fillRect(cx + (h.x - h.w / 2) * sc, cy + (h.z - h.d / 2) * sc, h.w * sc, h.d * sc);
    ctx.fillStyle = '#ff8020'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
    if (this.chapter) for (const n of this.chapter.npcs) {
      const nx = cx + n.mesh.position.x * sc, ny = cy + n.mesh.position.z * sc;
      ctx.fillStyle = n.name === 'Рюрик' ? '#e0b73c' : '#6ab04c';
      ctx.beginPath(); ctx.arc(nx, ny, 4, 0, Math.PI * 2); ctx.fill();
    }
    for (const e of (this.scene.userData.enemies || [])) {
      if (!e.alive) continue;
      ctx.fillStyle = '#c0392b';
      ctx.beginPath(); ctx.arc(cx + e.mesh.position.x * sc, cy + e.mesh.position.z * sc, 4, 0, Math.PI * 2); ctx.fill();
    }
    const px = cx + this.player.mesh.position.x * sc, py = cy + this.player.mesh.position.z * sc;
    ctx.save(); ctx.translate(px, py); ctx.rotate(-this.player.mesh.rotation.y);
    ctx.fillStyle = '#e0b73c'; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-5, 5); ctx.lineTo(0, 2); ctx.lineTo(5, 5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  drawMiniMap() {
    const el = document.getElementById('minimap');
    if (!el) return;
    if (!this._mini) {
      this._mini = document.createElement('canvas');
      this._mini.width = 110; this._mini.height = 110;
      this._mini.style.display = 'block';
      el.appendChild(this._mini);
    }
    const ctx = this._mini.getContext('2d');
    const s = 110, cx = 55, cy = 55, sc = 2.0;
    ctx.fillStyle = 'rgba(26,20,16,0.85)'; ctx.fillRect(0, 0, s, s);
    const wp = this.player.mesh.position;
    ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 1.5;
    const corners = [[-15,-15],[15,-15],[15,15],[-15,15]];
    ctx.beginPath();
    corners.forEach((p, i) => {
      const x = (p[0] - wp.x) * sc + cx, z = (p[1] - wp.z) * sc + cy;
      if (i === 0) ctx.moveTo(x, z); else ctx.lineTo(x, z);
    });
    ctx.closePath(); ctx.stroke();
    for (const e of (this.scene.userData.enemies || [])) {
      if (!e.alive) continue;
      const x = (e.mesh.position.x - wp.x) * sc + cx, z = (e.mesh.position.z - wp.z) * sc + cy;
      if (x > -5 && x < s + 5 && z > -5 && z < s + 5) {
        ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(x, z, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (this.chapter) for (const n of this.chapter.npcs) {
      const x = (n.mesh.position.x - wp.x) * sc + cx, z = (n.mesh.position.z - wp.z) * sc + cy;
      if (x > -5 && x < s + 5 && z > -5 && z < s + 5) {
        ctx.fillStyle = n.name === 'Рюрик' ? '#e0b73c' : '#6ab04c';
        ctx.beginPath(); ctx.arc(x, z, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-this.player.mesh.rotation.y);
    ctx.fillStyle = '#e0b73c'; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(-4, 4); ctx.lineTo(0, 1); ctx.lineTo(4, 4); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  showAchievement(t, x) {
    const el = document.getElementById('achievement-toast');
    el.innerHTML = `<strong>${t}</strong><br>${x}`;
    el.classList.remove('hidden');
    clearTimeout(this._toast);
    this._toast = setTimeout(() => el.classList.add('hidden'), 3500);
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
    const p = document.getElementById('interaction-prompt');
    let nearest = null, bd = 2.5;
    const pos = this.player.mesh.position;
    if (this.chapter) {
      for (const n of this.chapter.npcs) {
        if (!n.interactable) continue;
        const d = n.mesh.position.distanceTo(pos);
        if (d < bd) { bd = d; nearest = { target: n }; }
      }
      for (const it of this.chapter.interactables) {
        if (it.removed) continue;
        const d = it.mesh.position.distanceTo(pos);
        if (d < bd) { bd = d; nearest = { target: it }; }
      }
    }
    if (nearest) {
      p.textContent = nearest.target.prompt || 'E — поговорить';
      p.classList.remove('hidden');
      if (this.input.consumeInteract()) nearest.target.onInteract();
    } else {
      p.classList.add('hidden');
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__game = new Game();
});
