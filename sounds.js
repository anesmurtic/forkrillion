// Forkrillion sounds: soft 8-bit game-day audio, synthesized in the browser (no recordings, no copyrighted clips).
// Marimba and bell tones for answers, a gentle brass fanfare and drumline for the rarest answers,
// and a stadium crowd swell for the finish. Everything runs through a little reverb so nothing sounds harsh.
window.makeSound = function (isMuted) {
  let ac = null, out = null, wet = null, noise = null;
  const N = n => 440 * Math.pow(2, (n - 69) / 12);          // MIDI note -> Hz
  function ctx() {
    if (ac) return ac;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 7500;
    out = ac.createGain(); out.gain.value = .5;
    out.connect(lp); lp.connect(comp); comp.connect(ac.destination);
    // small hall reverb from a decaying noise impulse
    const len = ac.sampleRate * 1.6, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    const conv = ac.createConvolver(); conv.buffer = ir;
    wet = ac.createGain(); wet.gain.value = .22; wet.connect(conv); conv.connect(lp);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    return ac;
  }
  const go = () => !isMuted() && ctx();
  function env(g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function route(node, send = 1) { node.connect(out); if (send) { const s = ac.createGain(); s.gain.value = send; node.connect(s); s.connect(wet); } }
  // marimba: sine + quickly fading upper partials
  function marimba(n, t, vol = .25, dur = .6) {
    const f = N(n);
    [[1, vol, dur], [3.98, vol * .35, dur * .25], [10, vol * .08, .05]].forEach(([m, v, d]) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = f * m;
      env(g, t, .004, v, d); o.connect(g); route(g, .8); o.start(t); o.stop(t + d + .05);
    });
  }
  // bell: bright, longer, inharmonic shimmer
  function bell(n, t, vol = .12, dur = 1.2) {
    const f = N(n);
    [[1, vol, dur], [2.76, vol * .4, dur * .5], [5.4, vol * .2, dur * .3]].forEach(([m, v, d]) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = f * m;
      env(g, t, .003, v, d); o.connect(g); route(g, 1.2); o.start(t); o.stop(t + d + .05);
    });
  }
  // soft brass: detuned saws through a swelling low-pass
  function brass(n, t, dur = .4, vol = .09) {
    const f = N(n), lp = ac.createBiquadFilter(), g = ac.createGain();
    lp.type = "lowpass"; lp.Q.value = 2;
    lp.frequency.setValueAtTime(f * 1.2, t); lp.frequency.linearRampToValueAtTime(f * 5, t + .08); lp.frequency.exponentialRampToValueAtTime(f * 2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .05); g.gain.setValueAtTime(vol, t + dur * .7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + .15);
    for (const det of [-6, 6]) { const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + dur + .2); }
    lp.connect(g); route(g, .9);
  }
  function hit(t, { freq = 1800, q = 1, dur = .12, vol = .2, type = "bandpass" } = {}) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    env(g, t, .003, vol, dur); s.connect(f); f.connect(g); route(g, .5); s.start(t); s.stop(t + dur + .05);
  }
  function kick(t, vol = .35) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = "sine";
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .14);
    env(g, t, .003, vol, .22); o.connect(g); route(g, .2); o.start(t); o.stop(t + .3);
  }
  const snare = (t, vol = .14) => hit(t, { freq: 2200, q: .8, dur: .13, vol });
  function crowd(t, dur = 1.8, vol = .1) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; s.loop = true; f.type = "bandpass"; f.frequency.value = 1100; f.Q.value = .5;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); route(g, 1); s.start(t); s.stop(t + dur + .1);
  }

  return {
    unlock() { const c = ctx(); if (c && c.state === "suspended") c.resume(); },
    click() { if (!go()) return; marimba(96, ac.currentTime, .06, .08); },
    start() {
      if (!go()) return; const t = ac.currentTime + .03;
      for (let i = 0; i < 8; i++) snare(t + i * .045, .03 + i * .012);
      kick(t + .38);
      [67, 72, 76, 79].forEach((n, i) => marimba(n, t + .38 + i * .09, .2));
      bell(84, t + .74, .08);
    },
    // tier 1 = common ... 5 = 1 in a Forkrillion
    correct(tier) {
      if (!go()) return; const t = ac.currentTime + .02;
      bell(88, t, .07, .5); bell(95, t + .06, .06, .6);                       // the "got it" sparkle
      const arp = [[72], [72, 79], [72, 76, 79], [72, 76, 79, 84], [72, 76, 79, 84, 88]][Math.max(0, tier - 1)];
      arp.forEach((n, i) => marimba(n, t + .1 + i * .075, .2));
      if (tier >= 3) kick(t + .1, .22);
      if (tier >= 4) {
        const s = t + .1 + arp.length * .075;
        snare(s, .1); snare(s + .08, .12); kick(s + .16);
        [[67, 0, .18], [72, .18, .18], [76, .36, .55]].forEach(([n, d, l]) => brass(n, s + .16 + d, l));
        brass(64, s + .52, .55, .06); brass(60, s + .52, .55, .05);
        crowd(s + .2, 1.6, tier >= 5 ? .09 : .05);
      }
      if (tier >= 5) { const s = t + .9; [96, 100, 103, 108].forEach((n, i) => bell(n, s + i * .07, .05, .9)); hit(s, { freq: 6000, q: .4, dur: 1.2, vol: .05, type: "highpass" }); }
    },
    wrong() {
      if (!go()) return; const t = ac.currentTime;
      const o = ac.createOscillator(), g = ac.createGain(); o.type = "triangle";
      o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(150, t + .16);
      env(g, t, .005, .14, .2); o.connect(g); route(g, .3); o.start(t); o.stop(t + .25);
    },
    tick(sec) { if (!go()) return; marimba(sec <= 2 ? 91 : 86, ac.currentTime, .08, .07); },
    timeout() {
      if (!go()) return; const t = ac.currentTime;
      [67, 64, 60].forEach((n, i) => marimba(n, t + i * .14, .16, .5));
      hit(t + .42, { freq: 300, q: .7, dur: .25, vol: .06, type: "lowpass" });
    },
    // frac = how far up the mountain (0..1)
    finish(frac = .5) {
      if (!go()) return; const t = ac.currentTime + .05;
      for (let i = 0; i < 4; i++) { kick(t + i * .2, .22); snare(t + i * .2 + .1, .1); }
      const s = t + .85;
      const mel = frac >= .5 ? [[67, 0, .16], [72, .16, .16], [76, .32, .16], [79, .48, .3], [76, .82, .14], [79, .98, .7]] : [[67, 0, .2], [72, .2, .2], [76, .4, .6]];
      mel.forEach(([n, d, l]) => brass(n, s + d, l, .08));
      const end = s + mel[mel.length - 1][1];
      [60, 64, 67].forEach(n => brass(n, end, .7, .04));
      bell(84, end, .06, 1.4);
      if (frac >= .25) crowd(s, 2.4, .05 + frac * .07);
    },
  };
};
