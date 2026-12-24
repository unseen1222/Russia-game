export class AudioManager {
  constructor() { this.ctx = null; this.musicVolume = 0.5; this.sfxVolume = 0.7; this.music = null; }
  init() { if (this.ctx) return; this.ctx = new (window.AudioContext || window.webkitAudioContext)(); }
  playAmbientMusic(theme = 'slavic') {
    this.init(); this.stopMusic();
    const ctx = this.ctx; const master = ctx.createGain(); master.gain.value = this.musicVolume * 0.3; master.connect(ctx.destination);
    const drone = ctx.createOscillator(); drone.type = 'sawtooth'; drone.frequency.value = theme === 'slavic' ? 65 : 55;
    const droneGain = ctx.createGain(); droneGain.gain.value = 0.15;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.15; const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.05;
    lfo.connect(lfoGain).connect(droneGain.gain); drone.connect(droneGain).connect(master); drone.start(); lfo.start();
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]; const base = 220;
    const scheduleNote = (time, freq, dur) => {
      const osc = ctx.createOscillator(); osc.type = 'triangle'; osc.frequency.value = freq;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, time); g.gain.linearRampToValueAtTime(0.25, time + 0.02); g.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(g).connect(master); osc.start(time); osc.stop(time + dur + 0.1);
    };
    const interval = setInterval(() => {
      if (!this.music) return;
      const semi = scale[Math.floor(Math.random() * scale.length)];
      scheduleNote(ctx.currentTime, base * Math.pow(2, semi / 12), 1.6);
    }, 900);
    this.music = { master, drone, lfo, interval };
  }
  stopMusic() { if (this.music) { clearInterval(this.music.interval); try { this.music.drone.stop(); this.music.lfo.stop(); } catch(e){} this.music = null; } }
  playHit() { this.init(); const c = this.ctx; const o = c.createOscillator(); o.type='square'; o.frequency.setValueAtTime(180, c.currentTime); o.frequency.exponentialRampToValueAtTime(60, c.currentTime+0.15); const g = c.createGain(); g.gain.setValueAtTime(this.sfxVolume*0.4, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime+0.2); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime+0.25); }
  playSwing() { this.init(); const c = this.ctx; const bufSize = c.sampleRate*0.15; const buf = c.createBuffer(1, bufSize, c.sampleRate); const d = buf.getChannelData(0); for (let i=0;i<bufSize;i++) d[i]=(Math.random()*2-1)*(1-i/bufSize); const s=c.createBufferSource(); s.buffer=buf; const f=c.createBiquadFilter(); f.type='bandpass'; f.frequency.value=1200; const g=c.createGain(); g.gain.value=this.sfxVolume*0.3; s.connect(f).connect(g).connect(c.destination); s.start(); }
  playPickup() { this.init(); const c = this.ctx; const o = c.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(660, c.currentTime); o.frequency.exponentialRampToValueAtTime(990, c.currentTime+0.1); const g = c.createGain(); g.gain.setValueAtTime(this.sfxVolume*0.3, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime+0.2); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime+0.25); }
}
