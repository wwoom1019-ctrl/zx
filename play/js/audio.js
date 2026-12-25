/* SECTOR ZERO — procedural Web Audio: cold-front ambience, dynamic combat pulse & synthesized sfx */
window.FL = window.FL || {};
(function () {
  const A = FL.Audio = {
    ctx: null, master: null, sfxBus: null, musBus: null, noiseBuf: null,
    enabled: true, unlocked: false, _t: {}, _windGain: null, _windBp: null,
    _nextBar: 0, _bar: 0, _timer: null, combatLevel: 0, stormLevel: 0,

    attach() {
      if (this._attached) return;
      this._attached = true;
      const fn = () => this.unlock();
      window.addEventListener('pointerdown', fn, { passive: true });
      window.addEventListener('touchstart', fn, { passive: true });
      window.addEventListener('keydown', fn);
    },
    unlock() {
      if (this.unlocked) { if (this.ctx && this.ctx.state === 'suspended') { try { this.ctx.resume(); } catch (e) {} } return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        const ctx = this.ctx = new AC();
        this.master = ctx.createGain();
        this.master.gain.value = this.enabled ? 0.85 : 0;
        this.master.connect(ctx.destination);
        this.sfxBus = ctx.createGain(); this.sfxBus.gain.value = 0.9; this.sfxBus.connect(this.master);
        this.musBus = ctx.createGain(); this.musBus.gain.value = 0.55; this.musBus.connect(this.master);
        const len = ctx.sampleRate * 2;
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        this.noiseBuf = buf;
        this.unlocked = true;
        if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
        this.startAmbience();
        this._nextBar = ctx.currentTime + 0.6; this._bar = 0;
        this._timer = setInterval(() => this.schedule(), 200);
      } catch (e) { /* audio not available */ }
    },
    setEnabled(on) {
      this.enabled = !!on;
      if (this.master) { try { this.master.gain.setTargetAtTime(this.enabled ? 0.85 : 0, this.ctx.currentTime, 0.05); } catch (e) {} }
    },
    setIntensity(combat, storm) {
      this.combatLevel = combat || 0;
      this.stormLevel = storm || 0;
      if (this._windGain && this.ctx) {
        try {
          const targetG = 0.032 + this.stormLevel * 0.055;
          this._windGain.gain.setTargetAtTime(targetG, this.ctx.currentTime, 0.4);
          if (this._windBp) this._windBp.frequency.setTargetAtTime(420 + this.stormLevel * 280, this.ctx.currentTime, 0.4);
        } catch (e) {}
      }
    },
    startAmbience() {
      const ctx = this.ctx;
      const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
      const bp = this._windBp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.7;
      const g = this._windGain = ctx.createGain(); g.gain.value = 0.035;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
      const lg = ctx.createGain(); lg.gain.value = 0.018;
      lfo.connect(lg); lg.connect(g.gain);
      const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.05;
      const lg2 = ctx.createGain(); lg2.gain.value = 120;
      lfo2.connect(lg2); lg2.connect(bp.frequency);
      src.connect(bp); bp.connect(g); g.connect(this.musBus);
      src.start(); lfo.start(); lfo2.start();
    },
    /* ---------- primitives ---------- */
    _tone(f0, f1, dur, type, gain, dest, attack, when) {
      const ctx = this.ctx, t = when || ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(f0, t);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      const at = attack || 0.008;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + at);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest || this.sfxBus);
      o.start(t); o.stop(t + dur + 0.03);
    },
    _noise(dur, gain, type, f0, f1, q, dest, attack, when) {
      const ctx = this.ctx, t = (when || ctx.currentTime);
      const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = type || 'lowpass';
      f.frequency.setValueAtTime(f0, t);
      if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
      f.Q.value = q || 0.6;
      const g = ctx.createGain();
      const at = attack || 0.006;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + at);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(dest || this.sfxBus);
      src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
    },
    /* ---------- game sounds ---------- */
    play(name, opt) {
      if (!this.unlocked || !this.enabled || !this.ctx) return;
      const ctx = this.ctx;
      if (ctx.state === 'suspended') return;
      const now = performance.now();
      const minGap = { rifle: 42, autocannon: 65, sniper: 120, atgm: 140, rocket: 110, explosion: 70, bigboom: 120, collapse: 140, cannon: 55, mg: 80, ui: 40, deny: 150 }[name] || 30;
      if (this._t[name] && now - this._t[name] < minGap) return;
      this._t[name] = now;
      const vol = (opt && opt.vol) || 1;
      switch (name) {
        case 'rifle':
          this._noise(0.06, 0.16 * vol, 'bandpass', 1800, 700, 0.9);
          this._tone(190, 90, 0.06, 'square', 0.05 * vol);
          break;
        case 'sniper':
          this._noise(0.11, 0.22 * vol, 'bandpass', 2400, 620, 1.4);
          this._tone(280, 72, 0.1, 'triangle', 0.14 * vol);
          break;
        case 'autocannon':
          this._noise(0.08, 0.19 * vol, 'bandpass', 1100, 380, 0.9);
          this._tone(155, 62, 0.09, 'sawtooth', 0.09 * vol);
          break;
        case 'atgm':
          this._noise(0.45, 0.22 * vol, 'bandpass', 520, 2200, 1.1);
          this._tone(140, 360, 0.28, 'sawtooth', 0.06 * vol);
          break;
        case 'mg':
          this._noise(0.05, 0.12 * vol, 'bandpass', 1300, 600, 0.8);
          break;
        case 'rocket':
          this._noise(0.55, 0.2 * vol, 'bandpass', 300, 1900, 0.8);
          this._tone(90, 220, 0.4, 'sawtooth', 0.045 * vol);
          break;
        case 'cannon':
          this._tone(150, 44, 0.34, 'sine', 0.42 * vol);
          this._noise(0.3, 0.3 * vol, 'lowpass', 1400, 180, 0.7);
          break;
        case 'explosion':
          this._noise(0.42, 0.34 * vol, 'lowpass', 1100, 110, 0.7);
          this._tone(95, 38, 0.34, 'sine', 0.28 * vol);
          break;
        case 'bigboom':
          this._noise(0.85, 0.5 * vol, 'lowpass', 900, 70, 0.6);
          this._tone(80, 30, 0.7, 'sine', 0.45 * vol);
          this._noise(0.25, 0.2 * vol, 'highpass', 1500, 900, 0.5);
          break;
        case 'collapse':
          this._noise(0.95, 0.46 * vol, 'lowpass', 680, 65, 0.55);
          this._tone(74, 26, 0.68, 'triangle', 0.36 * vol);
          this._noise(0.55, 0.22 * vol, 'bandpass', 1200, 320, 0.8, null, 0.08, ctx.currentTime + 0.12);
          break;
        case 'smoke':
          this._noise(0.75, 0.24 * vol, 'bandpass', 2200, 800, 0.5);
          break;
        case 'repair':
          this._tone(540, 810, 0.12, 'triangle', 0.12 * vol);
          this._tone(810, 1080, 0.16, 'sine', 0.11 * vol, null, 0.01, ctx.currentTime + 0.08);
          break;
        case 'drone':
          this._tone(240, 420, 0.28, 'sine', 0.09 * vol);
          this._noise(0.32, 0.09 * vol, 'bandpass', 950, 1400, 1.8);
          break;
        case 'upgrade':
        case 'star':
          [587.3, 783.99, 1174.66].forEach((f, i) => this._tone(f, f, 0.22, 'triangle', 0.11 * vol, null, 0.01, ctx.currentTime + i * 0.07));
          break;
        case 'hit':
          this._tone(1100, 700, 0.05, 'triangle', 0.07 * vol);
          break;
        case 'ui':
          this._tone(620, 760, 0.05, 'triangle', 0.09 * vol);
          break;
        case 'deny':
          this._tone(200, 150, 0.14, 'square', 0.06 * vol);
          break;
        case 'notify':
          this._tone(740, 740, 0.08, 'sine', 0.1 * vol);
          this._tone(988, 988, 0.1, 'sine', 0.1 * vol);
          break;
        case 'capture': {
          const ctx2 = ctx, t0 = ctx2.currentTime;
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            const o = ctx2.createOscillator(), g = ctx2.createGain();
            o.type = 'triangle'; o.frequency.value = f;
            g.gain.setValueAtTime(0.0001, t0 + i * 0.09);
            g.gain.exponentialRampToValueAtTime(0.12 * vol, t0 + i * 0.09 + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.09 + 0.34);
            o.connect(g); g.connect(this.sfxBus); o.start(t0 + i * 0.09); o.stop(t0 + i * 0.09 + 0.36);
          });
          break;
        }
        case 'lost':
          [440, 349.2, 261.6].forEach((f, i) => {
            const t0 = ctx.currentTime + i * 0.13;
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'sawtooth'; o.frequency.value = f;
            const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 700;
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.exponentialRampToValueAtTime(0.1 * vol, t0 + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
            o.connect(flt); flt.connect(g); g.connect(this.sfxBus); o.start(t0); o.stop(t0 + 0.34);
          });
          break;
        case 'supply':
          [659.25, 880, 1318.5].forEach((f, i) => this._tone(f, f, 0.2, 'sine', 0.11 * vol, null, 0.01, ctx.currentTime + i * 0.09));
          break;
        case 'spawn':
          this._tone(130, 70, 0.18, 'square', 0.08 * vol);
          this._noise(0.16, 0.1 * vol, 'bandpass', 500, 260, 0.8);
          break;
        default: break;
      }
    },
    /* ---------- dynamic ambient + combat score ---------- */
    schedule() {
      const ctx = this.ctx;
      if (!ctx || !this.enabled || ctx.state === 'suspended') return;
      const now = ctx.currentTime;
      if (this._nextBar < now - 2) this._nextBar = now + 0.2;
      const BAR = 4.4;
      while (this._nextBar < now + 0.8) {
        this.playBar(this._nextBar, this._bar);
        this._bar++;
        this._nextBar += BAR;
      }
    },
    playBar(t, bar) {
      const ctx = this.ctx;
      const chords = [[45, 57, 60, 64, 71], [41, 53, 57, 60, 67], [48, 55, 60, 64, 71], [43, 55, 59, 62, 67]];
      const ch = chords[bar % 4];
      const dur = 4.6;
      for (let i = 1; i < ch.length; i++) {
        const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
        o.type = i % 2 ? 'triangle' : 'sine';
        o.frequency.value = 440 * Math.pow(2, (ch[i] - 69) / 12);
        o.detune.value = (i - 2) * 4;
        f.type = 'lowpass'; f.frequency.value = 620 + this.combatLevel * 380; f.Q.value = 0.4;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.028, t + 1.3);
        g.gain.setValueAtTime(0.028, t + dur - 1.5);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(f); f.connect(g); g.connect(this.musBus);
        o.start(t); o.stop(t + dur + 0.1);
      }
      {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = 440 * Math.pow(2, (ch[0] - 69) / 12);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.12, t + 0.4);
        g.gain.setValueAtTime(0.1, t + 2.0);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(this.musBus); o.start(t); o.stop(t + dur + 0.1);
      }
      // tactical percussion pulse when combat is active
      if (this.combatLevel > 0.18) {
        const pulseA = 0.04 + 0.07 * Math.min(1, this.combatLevel);
        for (let step = 0; step < 8; step++) {
          const st = t + step * 0.55;
          if (step % 2 === 0) this._tone(68, 36, 0.14, 'sine', pulseA, this.musBus, 0.005, st);
          if (step % 4 === 2 && this.combatLevel > 0.45) this._noise(0.06, pulseA * 0.45, 'bandpass', 1400, 900, 1.2, this.musBus, 0.004, st);
        }
      }
      const scale = [ch[2] + 12, ch[3] + 12, ch[4] + 12, ch[1] + 24];
      const rnd = FL.U.rng(bar * 7919 + 3);
      for (let k = 0; k < 3; k++) {
        if (rnd() < 0.35) continue;
        const nt = t + 0.4 + Math.floor(rnd() * 7) * 0.6;
        const m = scale[Math.floor(rnd() * scale.length)];
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12);
        g.gain.setValueAtTime(0.0001, nt);
        g.gain.exponentialRampToValueAtTime(0.035, nt + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, nt + 1.8);
        o.connect(g); g.connect(this.musBus); o.start(nt); o.stop(nt + 1.9);
      }
    },
  };
})();
