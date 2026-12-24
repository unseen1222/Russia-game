export class AudioManager {
  constructor() {
    this.ctx = null;
    this.musicVolume = 0.4;
    this.sfxVolume = 0.6;
    this.music = null;
    this.ambientNodes = null;
  }

  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
  }

  // Фоновая музыка (славянский эмбиент)
  playAmbientMusic(theme = 'slavic') {
    this.init();
    this.stopMusic();
    const ctx = this.ctx;
    const master = ctx.createGain();
    master.gain.value = this.musicVolume * 0.3;
    master.connect(ctx.destination);

    // Дрон
    const drone = ctx.createOscillator();
    drone.type = 'sawtooth';
    drone.frequency.value = theme === 'slavic' ? 65 : 55;
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 200;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.15;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.15;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.05;
    lfo.connect(lfoGain).connect(droneGain.gain);
    drone.connect(droneFilter).connect(droneGain).connect(master);
    drone.start();
    lfo.start();

    // Мелодия — пентатоника
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
    const base = 220;
    const scheduleNote = (time, freq, dur, gain = 0.25) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1500;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, time);
      g.gain.linearRampToValueAtTime(gain, time + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(filter).connect(g).connect(master);
      osc.start(time);
      osc.stop(time + dur + 0.1);
    };

    const interval = setInterval(() => {
      if (!this.music) return;
      const semi = scale[Math.floor(Math.random() * scale.length)];
      scheduleNote(ctx.currentTime, base * Math.pow(2, semi / 12), 1.8);
      // Иногда вторая нота
      if (Math.random() < 0.3) {
        const semi2 = scale[Math.floor(Math.random() * scale.length)];
        scheduleNote(ctx.currentTime + 0.3, (base * 1.5) * Math.pow(2, semi2 / 12), 1.2, 0.15);
      }
    }, 1000);

    this.music = { master, drone, lfo, interval };

    // Ветер (шум)
    this.startWind();
  }

  startWind() {
    const ctx = this.ctx;
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.3;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 400;
    filter.Q.value = 1;
    // LFO для завывания ветра
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.08;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 200;
    lfo.connect(lfoGain).connect(filter.frequency);
    const g = ctx.createGain();
    g.gain.value = 0.06;
    noise.connect(filter).connect(g).connect(ctx.destination);
    noise.start();
    lfo.start();
    this.ambientNodes = { noise, filter, lfo, g };
  }

  stopMusic() {
    if (this.music) {
      clearInterval(this.music.interval);
      try { this.music.drone.stop(); this.music.lfo.stop(); } catch (e) {}
      this.music = null;
    }
    if (this.ambientNodes) {
      try { this.ambientNodes.noise.stop(); this.ambientNodes.lfo.stop(); } catch (e) {}
      this.ambientNodes = null;
    }
  }

  playHit() {
    this.init();
    const c = this.ctx;
    const now = c.currentTime;
    // Удар — низкий грохот
    const o = c.createOscillator();
    o.type = 'square';
    o.frequency.setValueAtTime(180, now);
    o.frequency.exponentialRampToValueAtTime(50, now + 0.15);
    const g = c.createGain();
    g.gain.setValueAtTime(this.sfxVolume * 0.5, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    o.connect(g).connect(c.destination);
    o.start(now); o.stop(now + 0.3);

    // Короткий шум — хлёсткость
    const bufSize = c.sampleRate * 0.08;
    const buf = c.createBuffer(1, bufSize, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    const s = c.createBufferSource();
    s.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 1500;
    const g2 = c.createGain();
    g2.gain.value = this.sfxVolume * 0.4;
    s.connect(f).connect(g2).connect(c.destination);
    s.start(now);
  }

  playSwing() {
    this.init();
    const c = this.ctx;
    const now = c.currentTime;
    const bufSize = c.sampleRate * 0.18;
    const buffer = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufSize) * Math.PI);
    }
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(800, now);
    filter.frequency.exponentialRampToValueAtTime(2000, now + 0.15);
    const g = c.createGain();
    g.gain.value = this.sfxVolume * 0.35;
    src.connect(filter).connect(g).connect(c.destination);
    src.start(now);
  }

  playPickup() {
    this.init();
    const c = this.ctx;
    const now = c.currentTime;
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(660, now);
    o.frequency.exponentialRampToValueAtTime(1320, now + 0.12);
    const g = c.createGain();
    g.gain.setValueAtTime(this.sfxVolume * 0.4, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    o.connect(g).connect(c.destination);
    o.start(now); o.stop(now + 0.3);
  }

  playStep() {
    this.init();
    const c = this.ctx;
    const now = c.currentTime;
    const bufSize = c.sampleRate * 0.08;
    const buf = c.createBuffer(1, bufSize, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / bufSize) * 0.5;
    const s = c.createBufferSource();
    s.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 600;
    const g = c.createGain();
    g.gain.value = this.sfxVolume * 0.25;
    s.connect(f).connect(g).connect(c.destination);
    s.start(now);
  }

  playHurt() {
    this.init();
    const c = this.ctx;
    const now = c.currentTime;
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(220, now);
    o.frequency.exponentialRampToValueAtTime(80, now + 0.25);
    const g = c.createGain();
    g.gain.setValueAtTime(this.sfxVolume * 0.5, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    o.connect(g).connect(c.destination);
    o.start(now); o.stop(now + 0.4);
  }

  playDeath() {
    this.init();
    const c = this.ctx;
    const now = c.currentTime;
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(300, now);
    o.frequency.exponentialRampToValueAtTime(40, now + 0.8);
    const g = c.createGain();
    g.gain.setValueAtTime(this.sfxVolume * 0.5, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1);
    o.connect(g).connect(c.destination);
    o.start(now); o.stop(now + 1.1);
  }
}
