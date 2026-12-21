// Sun Devil Summit: 8-bit game-day sounds, all synthesized in the browser (no audio files, nothing copied).
// Chiptune notes, a marching drumline, a stadium crowd roar and a referee's whistle.
window.makeSound = (isMuted) => {
  let ctx = null, master = null, noiseBuf = null;
  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      ctx = new C();
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      master = ctx.createGain(); master.gain.value = .9;
      master.connect(comp).connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  const ok = () => !isMuted() && ac();
  const N = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98, C7: 2093 };

  function note(f, at, dur, { type = "square", vol = .09, slide = 0 } = {}) {
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008);
    g.gain.setValueAtTime(vol, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + .03);
  }
  function noise(at, dur, { vol = .2, type = "bandpass", freq = 1000, q = 1, attack = .005, curve = null } = {}) {
    const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack);
    if (curve) curve(g.gain, t, dur, vol); else g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur + .05);
  }
  // Drumline
  function kick(at, vol = .5) {
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + .14);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .18);
    o.connect(g).connect(master); o.start(t); o.stop(t + .2);
  }
  function snare(at, vol = .22) { noise(at, .12, { vol, freq: 1800, q: .7 }); note(190, at, .06, { type: "triangle", vol: vol * .5 }); }
  function roll(at, n, gap = .045, vol = .12) { for (let i = 0; i < n; i++) snare(at + i * gap, vol * (0.6 + i / n * .6)); }
  // Stadium crowd: filtered noise that swells and fades
  function crowd(at, dur, vol = .12) {
    noise(at, dur, { vol, freq: 900, q: .5, attack: .25, curve: (gn, t, d, v) => { gn.setValueAtTime(v, t + d * .45); gn.exponentialRampToValueAtTime(.0001, t + d); } });
    noise(at + .05, dur * .8, { vol: vol * .5, freq: 2400, q: 1.2, attack: .3, curve: (gn, t, d, v) => { gn.setValueAtTime(v, t + d * .4); gn.exponentialRampToValueAtTime(.0001, t + d); } });
  }
  function pop(at) { noise(at, .25, { vol: .18, type: "lowpass", freq: 1400 }); }

  return {
    unlock: ac,
    // Drumroll + "let's go" rise
    start() { if (!ok()) return; roll(0, 6); kick(.28); note(N.G4, .28, .1); note(N.C5, .38, .1); note(N.E5, .48, .1); note(N.G5, .58, .22); },
    // Correct answer: a coin "ding", plus more celebration the rarer it is
    correct(tier) {
      if (!ok()) return;
      note(N.B5, 0, .07); note(N.E6, .07, .22);                                  // coin
      const arp = [N.C5, N.E5, N.G5, N.C6, N.E6, N.G6];
      for (let i = 0; i < tier; i++) note(arp[i], .16 + i * .06, .14, { type: "triangle", vol: .08 });
      if (tier >= 3) { kick(.16); snare(.28); }
      if (tier >= 4) {                                                            // fight-song-style fanfare (original)
        const b = .5;
        [[N.C5, 0, .12], [N.C5, .14, .12], [N.E5, .28, .12], [N.G5, .42, .3], [N.E5, .76, .12], [N.G5, .9, .5]].forEach(([f, a, d]) => { note(f, b + a, d, { vol: .08 }); note(f / 2, b + a, d, { type: "triangle", vol: .07 }); });
        kick(b); snare(b + .28); kick(b + .42); roll(b + .76, 5); kick(b + .9, .6);
        crowd(.35, 1.8, tier >= 5 ? .16 : .1);
      }
      if (tier >= 5) { note(N.C7, 1.45, .4, { type: "triangle", vol: .06 }); pop(1.2); pop(1.45); pop(1.7); }
    },
    // Wrong guess: a low "bonk"
    wrong() { if (!ok()) return; note(196, 0, .09, { vol: .07 }); note(147, .08, .16, { vol: .07, slide: .8 }); },
    // Final seconds: woodblock tick
    tick() { if (!ok()) return; note(1600, 0, .04, { type: "triangle", vol: .06 }); note(800, 0, .03, { type: "square", vol: .02 }); },
    // Time's up: referee's whistle, two blasts
    timeout() {
      if (!ok()) return;
      for (const at of [0, .3]) {
        const t = ctx.currentTime + at, o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
        o.type = "sine"; o.frequency.value = 2900; lfo.frequency.value = 38; lg.gain.value = 90;
        lfo.connect(lg).connect(o.frequency);
        const d = at ? .45 : .2;
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.1, t + .02); g.gain.setValueAtTime(.1, t + d - .04); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(g).connect(master); o.start(t); lfo.start(t); o.stop(t + d + .02); lfo.stop(t + d + .02);
        noise(at, d, { vol: .03, freq: 3000, q: 2 });
      }
      note(N.E4, .8, .14, { vol: .05 }); note(N.C4, .94, .3, { vol: .05, slide: .9 });
    },
    // End of the climb: drumline cadence, fanfare and the crowd
    finish() {
      if (!ok()) return;
      [0, .2, .4].forEach(a => { kick(a); snare(a + .1, .16); }); roll(.6, 8, .04, .14);
      const b = .95;
      [[N.G4, 0, .14], [N.C5, .16, .14], [N.E5, .32, .14], [N.G5, .48, .3], [N.E5, .82, .14], [N.G5, .98, .14], [N.C6, 1.14, .7]].forEach(([f, a, d]) => { note(f, b + a, d, { vol: .085 }); note(f * .75, b + a, d, { type: "triangle", vol: .06 }); });
      kick(b + 1.14, .6); snare(b + 1.14);
      crowd(.9, 2.6, .13);
    },
  };
};
