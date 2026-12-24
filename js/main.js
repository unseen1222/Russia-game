import * as THREE from 'three';
import { Input } from './engine/Input.js';
import { Physics } from './engine/Physics.js';

const audio = {
  ctx: null,
  init() { if (this.ctx) return; this.ctx = new (window.AudioContext || window.webkitAudioContext)(); },
  hit() { this.init(); const c = this.ctx; const o = c.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(180, c.currentTime); o.frequency.exponentialRampToValueAtTime(50, c.currentTime + 0.15); const g = c.createGain(); g.gain.setValueAtTime(0.4, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.25); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.3); },
  swing() { this.init(); const c = this.ctx; const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(400, c.currentTime); o.frequency.exponentialRampToValueAtTime(100, c.currentTime + 0.1); const g = c.createGain(); g.gain.setValueAtTime(0.15, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.15); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.2); }
};

const physics = new Physics();
