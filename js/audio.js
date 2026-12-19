// kid — sound. One piece of music on a loop; everything else is made in the browser:
// birds in the morning, waves at noon, a hum over the lagoon, wind on the hill, crickets at night, and the noises he makes.
export class Sound {
  constructor() { this.ctx = null; this.muted = false; this.birdT = 1; try { this.muted = localStorage.getItem('kid_mute') === '1'; } catch (e) { } }
  start() {
    if (this.ctx) { this.ctx.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(), out = this.out = c.createGain(); out.gain.value = this.muted ? 0 : 1;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -6; lim.knee.value = 4; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .15; out.connect(lim); lim.connect(c.destination);
    this.mus = c.createGain(); this.mus.gain.value = 0; this.mus.connect(out); this.sfx = c.createGain(); this.sfx.gain.value = .9; this.sfx.connect(out);
    const len = c.sampleRate * 2, nb = this.noise = c.createBuffer(1, len, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const loop = () => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; s.start(); return s; }, G = (v = 0) => { const g = c.createGain(); g.gain.value = v; return g; };
    const F = (type, f, q = .7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }, lfo = (f, depth, to) => { const o = c.createOscillator(), g = G(depth); o.frequency.value = f; o.connect(g); g.connect(to); o.start(); };
    const L = this.L = {};
    { const g = L.wave = G(), f = F('lowpass', 650), a = G(.5); loop().connect(f); f.connect(a); a.connect(g); g.connect(out); lfo(.13, .45, a.gain); lfo(.031, 200, f.frequency); }
    { const g = L.wind = G(), f = F('bandpass', 480, .6), a = G(.5); loop().connect(f); f.connect(a); a.connect(g); g.connect(out); lfo(.17, .35, a.gain); lfo(.07, 220, f.frequency); }
    { const g = L.hum = G(); for (const [fr, v] of [[196, .5], [293.7, .35], [440.5, .2]]) { const o = c.createOscillator(), a = G(v); o.frequency.value = fr; o.connect(a); a.connect(g); o.start(); lfo(.1 + fr * .0003, v * .6, a.gain); } g.connect(out); }
    { const g = L.pod = G(), o = c.createOscillator(), f = this.podF = F('lowpass', 260, 2); o.type = 'sawtooth'; o.frequency.value = 62; this.podO = o; o.connect(f); f.connect(g); g.connect(out); o.start(); }
    { const g = L.crk = G(), o = c.createOscillator(), a = G(0), sq = c.createOscillator(), sg = G(.5); o.frequency.value = 4300; sq.type = 'square'; sq.frequency.value = 24; sq.connect(sg); sg.connect(a.gain); a.gain.value = .5; o.connect(a); a.connect(g); g.connect(out); o.start(); sq.start(); }
    this.birdG = G(); this.birdG.connect(out);
    if (this.musBuf) this.playMusic();
  }
  async loadMusic(url) { try { const r = await fetch(url); if (!r.ok) return; this.musData = await r.arrayBuffer(); if (this.ctx) this.decode(); } catch (e) { } }
  decode() { if (!this.musData || this.musBuf) return; const d = this.musData; this.musData = null; this.ctx.decodeAudioData(d, b => { this.musBuf = b; this.playMusic(); }, () => { }); }
  playMusic() { if (this.musOn || !this.musBuf) return; this.musOn = true; const c = this.ctx, s = c.createBufferSource(); s.buffer = this.musBuf; s.loop = true; s.connect(this.mus); s.start(); this.mus.gain.setTargetAtTime(.5, c.currentTime, 1.5); }
  setMuted(m) { this.muted = m; try { localStorage.setItem('kid_mute', m ? '1' : '0'); } catch (e) { } if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, .05); }
  // called every frame with how much of each place he is in, how fast he goes and what he rides
  tick(dt, w, speed, mode) {
    const c = this.ctx; if (!c) return; if (this.musData) this.decode(); const t = c.currentTime, L = this.L, set = (g, v) => g.gain.setTargetAtTime(v, t, .5);
    set(L.wave, w[1] * .16); set(L.wind, w[3] * .2 + w[2] * .03); set(L.hum, w[2] * .024); set(L.crk, w[4] * .012); set(this.birdG, w[0] * .9 + w[1] * .2);
    const pod = mode === 'pod' ? 1 : 0, sp = Math.abs(speed); set(L.pod, pod * (.028 + sp * .007)); this.podO.frequency.setTargetAtTime(62 + sp * 9, t, .3); this.podF.frequency.setTargetAtTime(240 + sp * 90, t, .3);
    this.birdT -= dt; if (this.birdT < 0) { this.birdT = .5 + Math.random() * 2.6; if (w[0] + w[1] > .1) this.bird(); }
  }
  env(g, t, a, peak, d) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  tone(f0, f1, dur, peak, type = 'sine', dest = this.sfx, at = 0) { const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); this.env(g, t, .008, peak, dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .05); }
  burst(dur, peak, type, f, q = 1, at = 0) { const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; this.env(g, t, .004, peak, dur); s.connect(b); b.connect(g); g.connect(this.sfx); s.start(t, Math.random()); s.stop(t + dur + .05); }
  bird() { const n = 2 + (Math.random() * 3 | 0), f = 2400 + Math.random() * 1800; for (let i = 0; i < n; i++) this.tone(f * (1 + i * .04), f * (1.25 + Math.random() * .3), .07, .05, 'sine', this.birdG, i * .11); }
  play(name) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime;
    switch (name) {
      case 'step': this.burst(.05, .17, 'lowpass', 420); break;
      case 'hoof': this.burst(.035, .24, 'bandpass', 950, 3); break;
      case 'pop': this.tone(1100, 260, .07, .2); this.burst(.02, .1, 'highpass', 3000); break;
      case 'key': this.tone(880, 1320, .06, .08); break;
      case 'change': [1318.5, 1760, 2093, 2637].forEach((f, i) => this.tone(f, f, .5, .07, 'sine', this.sfx, i * .07)); this.burst(.35, .03, 'highpass', 5000); break;
      case 'go': this.burst(.5, .08, 'bandpass', 900, .8); this.tone(300, 900, .4, .04); break;
      case 'shutter': this.burst(.03, .25, 'highpass', 2500); this.burst(.04, .2, 'bandpass', 1800, 2, .09); break;
      case 'day': [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, f, .9, .07, 'triangle', this.sfx, i * .12)); break;
      case 'meh': {   // a small goat: a reedy note with a fast wobble, through a mouth
        const o = c.createOscillator(), v = c.createOscillator(), vg = c.createGain(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g = c.createGain(), b = 560 + Math.random() * 110, d = .34 + Math.random() * .14;
        o.type = 'sawtooth'; o.frequency.setValueAtTime(b * .9, t); o.frequency.linearRampToValueAtTime(b * 1.12, t + .07); o.frequency.linearRampToValueAtTime(b * .88, t + d);
        v.frequency.value = 11; vg.gain.setValueAtTime(8, t); vg.gain.linearRampToValueAtTime(46, t + d); v.connect(vg); vg.connect(o.frequency);
        f1.type = 'bandpass'; f1.frequency.value = 1250; f1.Q.value = 2.2; f2.type = 'bandpass'; f2.frequency.value = 2900; f2.Q.value = 3;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.36, t + .03); g.gain.setValueAtTime(.36, t + d * .6); g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); g.connect(this.sfx); o.start(t); v.start(t); o.stop(t + d + .05); v.stop(t + d + .05); break; }
    }
  }
}
