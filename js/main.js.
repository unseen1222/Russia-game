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

    this.ui = {
      openDialogue: (npc, cb) => this.dialogue.open(npc, cb),
      setQuest: (title, text) => {
        document.getElementById('quest-title').textContent = title;
        document.getElementById('quest-objective').textContent = text;
      },
      showAchievement: (title, text) => this.showAchievement(title, text)
    };

    this.bindUI();
    this.setupMobileCheck();
  }

  bindUI() {
    document.getElementById('btn-new-game').onclick = () => this.newGame();
    document.getElementById('btn-continue').onclick = () => this.continueGame();
    document.getElementById('btn-settings').onclick = () => this.openSettings();
    document.getElementById('btn-credits').onclick = () => alert('РОССИЯ: СКВОЗЬ ВЕКА\n\nРазработано на Three.js\nГлава I: Призвание Рюрика');
    document.getElementById('btn-pause').onclick = () => this.pause();
    document.getElementById('btn-start-chapter').onclick = () => this.startChapter();
    document.getElementById('btn-respawn').onclick = () => this.respawn();
    document.getElementById('btn-close-settings').onclick = () => document.getElementById('settings-panel').classList.add('hidden');

    document.getElementById('s-music').oninput = e => this.audio.musicVolume = parseFloat(e.target.value);
    document.getElementById('s-sfx').oninput = e => this.audio.sfxVolume = parseFloat(e.target.value);
    document.getElementById('s-sens').oninput = e => this.cameraCtrl.sensitivity = parseFloat(e.target.value) * 0.001;

    this.input.onInventoryToggle = () => this.inventory.toggle();
    this.input.onMapToggle = () => this.toggleMap();
    document.getElementById('btn-close-map').onclick = () => this.toggleMap();

    this.canvas.addEventListener('click', () => {
      if (this.running && !this.dialogue.active && !this.inventory.open) {
        this.input.requestPointerLock();
      }
    });
  }

  setupMobileCheck() {
    const isTouch = matchMedia('(hover: none), (pointer: coarse)').matches;
    this.isMobile = isTouch;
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
    const intro = document.getElementById('chapter-intro');
    intro.classList.remove('hidden');
    intro.querySelector('h2').textContent = 'ПРИЗВАНИЕ РЮРИКА';
    intro.querySelector('.chapter-date').textContent = '862 год';
    intro.querySelector('.chapter-desc').textContent = 'Ладога. Северные земли, где словене, кривичи и чудь решают, кто станет их князем...';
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
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    ctx.fillStyle = '#1a1410';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const cx = canvas.width / 2, cy = canvas.height / 2;
    const scale = canvas.width / 60;
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 15 * scale, cy - 15 * scale, 30 * scale, 30 * scale);

    const px = cx + this.player.mesh.position.x * scale;
    const py = cy + this.player.mesh.position.z * scale;
    ctx.fillStyle = '#e0b73c';
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();

    if (this.chapter) {
      for (const npc of this.chapter.npcs) {
        const nx = cx + npc.mesh.position.x * scale;
        const ny = cy + npc.mesh.position.z * scale;
        ctx.fillStyle = '#6ab04c';
        ctx.beginPath();
        ctx.arc(nx, ny, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#b8ad91';
    ctx.font = '12px Georgia';
    ctx.fillText('Ладога, 862 г.', 10, 20);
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
        if (nearest.type === 'npc') nearest.target.onInteract();
        else if (nearest.type === 'item') nearest.target.onInteract();
      }
    } else {
      promptEl.classList.add('hidden');
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__game = new Game();
});
