// Sun Devil Summit: full-screen pixel-art backdrop.
// A Mountain (Hayden Butte) at sunset, Sun Devil Stadium at its foot, Tempe Town Lake and skyline,
// and an original little devil hiker (not ASU's Sparky) who climbs the switchback trail as you score.
// Everything is drawn at low resolution on a canvas and scaled up with crisp pixels.
(() => {
  // ---------- World layout (world units = pixels; ground at y=0, up is negative) ----------
  const WX0 = -450, WX1 = 450, WY0 = -340, WY1 = 230;          // world bounds
  const WW = WX1 - WX0, WH = WY1 - WY0;
  const MX = 40, SUMMIT = 262;                                   // mountain centre and height
  const hwAt = d => 6 + d * 0.86 + 6 * Math.sin(d * 0.11) + 4 * Math.sin(d * 0.27 + 1); // half-width at depth d below summit
  const STAD = { x: -205, w: 128, h: 30 };                       // Sun Devil Stadium

  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const hash = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

  // Trail: switchbacks from the trailhead by the stadium to the summit.
  const TRAIL = [[-118, -2]];
  for (let k = 1; k <= 10; k++) {
    const y = -k * 24.5, d = y + SUMMIT, hw = hwAt(d) * (k > 7 ? 0.42 : 0.5);
    TRAIL.push([k % 2 ? MX + hw * 1.05 : MX - hw * 0.95, y]);
  }
  TRAIL.push([MX + 1, -SUMMIT + 3]);
  const SEG = []; let TOTAL = 0;
  for (let i = 1; i < TRAIL.length; i++) {
    const [ax, ay] = TRAIL[i - 1], [bx, by] = TRAIL[i], len = Math.hypot(bx - ax, by - ay);
    SEG.push({ ax, ay, bx, by, len, at: TOTAL }); TOTAL += len;
  }
  function pointAt(s) {
    s = Math.max(0, Math.min(TOTAL, s));
    for (const g of SEG) if (s <= g.at + g.len) {
      const t = (s - g.at) / g.len;
      return { x: g.ax + (g.bx - g.ax) * t, y: g.ay + (g.by - g.ay) * t, dir: Math.sign(g.bx - g.ax) || 1 };
    }
    const g = SEG[SEG.length - 1]; return { x: g.bx, y: g.by, dir: 1 };
  }

  // ---------- Sprites ----------
  const PAL = { k: "#2b0816", f: "#c9405f", w: "#fff8e6", m: "#8C1D40", n: "#5a1029", g: "#FFC627", h: "#FFC627", p: "#ffd75e", t: "#a32a52", e: "#1b1014" };
  const DEVIL = [[
    ".h......h..p.p",
    ".hh....hh..ppp",
    "..kffffffk..p.",
    ".kfwefwefk..p.",
    ".kffffffffk.p.",
    "..kffkkffk..p.",
    "...kffffk...p.",
    ".ggmmmmmmmffp.",
    ".ggmmmmmmm..p.",
    "tggmmmmmmm..p.",
    "t..nnnnnn...p.",
    ".t.mm..mm...p.",
    "...kk..kk...p.",
  ], [
    ".h......h..p.p",
    ".hh....hh..ppp",
    "..kffffffk..p.",
    ".kfwefwefk..p.",
    ".kffffffffk.p.",
    "..kffkkffk..p.",
    "...kffffk...p.",
    ".ggmmmmmmmffp.",
    ".ggmmmmmmm..p.",
    "tggmmmmmmm..p.",
    "t..nnnnnn...p.",
    ".t..mmmm....p.",
    "...kk...kk..p.",
  ]];
  const A_GLYPH = [
    "....######....",
    "...########...",
    "...###..###...",
    "..###....###..",
    "..###....###..",
    ".############.",
    ".############.",
    "###........###",
    "###........###",
    "###........###",
  ];

  let cv, ctx, S = 3, W = 300, H = 200, world, wctx, ranges, raf = 0;
  let focus = .36, cam = { x: -60, y: 0 }, sCur = 0, sTarget = 0, t0 = performance.now(), walkT = 0, cheerT = 0;
  const parts = [], fireworks = [];
  const STARS = Array.from({ length: 70 }, (_, i) => [hash(i, 7), hash(i, 13), hash(i, 29)]);

  // ---------- Static world, rendered once ----------
  function buildWorld() {
    world = document.createElement("canvas"); world.width = WW; world.height = WH;
    wctx = world.getContext("2d");
    const img = wctx.createImageData(WW, WH), px = new Uint32Array(img.data.buffer);
    const col = (r, g, b) => (255 << 24) | (b << 16) | (g << 8) | r;
    const put = (x, y, c) => { const ix = x - WX0, iy = y - WY0; if (ix >= 0 && ix < WW && iy >= 0 && iy < WH) px[iy * WW + ix] = c; };

    // Tempe skyline on the horizon (behind everything else)
    const bld = [[250, 34, 22], [276, 52, 16], [296, 40, 20], [320, 60, 14], [338, 30, 24], [366, 46, 18], [388, 26, 26], [418, 38, 20]];
    const bC = col(...hex("#3d0f26")), win = col(...hex("#ffd36b"));
    for (const [bx, bh, bw] of bld) for (let x = bx; x < bx + bw; x++) for (let y = -bh; y < 0; y++) {
      const lit = (x - bx) % 4 === 2 && (y + bh) % 5 === 2 && hash(x, y) > .45;
      put(x, y, lit ? win : bC);
    }

    // Ground (desert floor)
    const G = ["#5c1a30", "#4a1428", "#3c1022", "#2e0b1b", "#230816"].map(h => col(...hex(h)));
    for (let y = 0; y < WY1; y++) for (let x = WX0; x < WX1; x++) {
      const band = Math.min(4, Math.floor((y + hash(x, y) * 6) / 14));
      let c = G[band];
      if (hash(x, y + 999) > .995) c = col(...hex("#7a2a40"));
      put(x, y, c);
    }
    // Tempe Town Lake
    const L = ["#e0632f", "#c2452f", "#9a2f35"].map(h => col(...hex(h)));
    for (let y = 10; y < 30; y++) for (let x = 170; x < WX1; x++) {
      const edge = 170 + Math.abs(y - 20) * 3; if (x < edge) continue;
      put(x, y, L[Math.min(2, Math.floor((y - 10) / 7))]);
    }
    // Road to the trailhead
    const rd = col(...hex("#6e2a3c"));
    for (let x = -300; x < -100; x++) for (let y = 3; y < 6; y++) put(x, y, rd);

    // A Mountain
    const R = { lit: col(...hex("#9a3550")), mid: col(...hex("#6b1a37")), dark: col(...hex("#4a1024")), shad: col(...hex("#2f0a19")), rim: col(...hex("#c25a4a")) };
    for (let y = -SUMMIT; y <= 0; y++) {
      const d = y + SUMMIT, hw = hwAt(d), xl = Math.round(MX - hw * 0.95), xr = Math.round(MX + hw * 1.05);
      for (let x = xl; x <= xr; x++) {
        const u = (x - xl) / Math.max(1, xr - xl), n = hash(x, y);
        let c = u > .78 ? R.lit : u > .45 ? R.mid : u > .18 ? R.dark : R.shad;
        if (n > .975) c = u > .5 ? R.dark : R.mid;          // rock speckle
        if (n < .01) c = R.lit;
        if (x >= xr - 1 && u > .5) c = R.rim;               // sunset rim light
        put(x, y, c);
      }
    }
    img.data.set(new Uint8ClampedArray(px.buffer));
    wctx.putImageData(img, 0, 0);
    const R0 = (x, y, w, h, c) => { wctx.fillStyle = c; wctx.fillRect(x - WX0, y - WY0, w, h); };

    // Rock ledges
    for (let i = 0; i < 26; i++) {
      const d = 20 + hash(i, 3) * 230, y = -SUMMIT + d, hw = hwAt(d), x = MX - hw * .8 + hash(i, 5) * hw * 1.7;
      R0(Math.round(x), Math.round(y), 5 + Math.round(hash(i, 9) * 8), 1, "#2f0a19");
      R0(Math.round(x), Math.round(y) - 1, 5 + Math.round(hash(i, 9) * 8), 1, "#a8435a");
    }
    // The gold "A"
    const ax = MX + 22, ay = -206;
    A_GLYPH.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch !== "#") return;
      R0(ax + i * 2, ay + j * 2, 2, 2, "#FFC627");
      R0(ax + i * 2, ay + j * 2 + 2, 2, 1, "#b8860b");
    }));
    // Faint trail (dashed)
    wctx.fillStyle = "rgba(255,214,120,.5)";
    for (let s = 0; s < TOTAL; s += 3) { const p = pointAt(s); if ((s / 3 | 0) % 2 === 0) wctx.fillRect(Math.round(p.x) - WX0, Math.round(p.y) - WY0, 1, 1); }

    // Mountain saguaros
    for (let i = 0; i < 14; i++) {
      const d = 60 + hash(i, 41) * 190, y = Math.round(-SUMMIT + d), hw = hwAt(d), x = Math.round(MX - hw * .85 + hash(i, 43) * hw * 1.8);
      R0(x, y - 6, 1, 6, "#2b3d1d"); if (hash(i, 47) > .4) R0(x - 2, y - 4, 2, 1, "#2b3d1d"), R0(x - 2, y - 6, 1, 2, "#2b3d1d");
    }

    // Sun Devil Stadium
    const sx = STAD.x, sw = STAD.w, sh = STAD.h;
    const ell = (cx, cy, rx, ry, c) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry))); R0(cx - w, cy + y, w * 2 + 1, 1, c); } };
    ell(sx, -10, sw / 2 + 4, sh / 2 + 3, "#2b0816");
    ell(sx, -11, sw / 2, sh / 2, "#8C1D40");
    for (let k = 0; k < 5; k++) { const rx = sw / 2 - 4 - k * 5, ry = sh / 2 - 2 - k * 2; for (let a = 0; a < 360; a += 1.2) { const r = a * Math.PI / 180, x = Math.round(sx + Math.cos(r) * rx), y = Math.round(-11 + Math.sin(r) * ry); R0(x, y, 1, 1, k % 2 ? "#a83a5a" : "#6e1530"); } }
    ell(sx, -9, sw / 2 - 30, sh / 2 - 11, "#2f8a3e");
    for (let i = -4; i <= 4; i++) R0(sx + i * 8, -12, 1, 6, "#e9f5e0");
    R0(sx - (sw / 2 - 30), -10, 5, 3, "#FFC627"); R0(sx + (sw / 2 - 35), -10, 5, 3, "#8C1D40");
    for (let x = -sw / 2; x <= sw / 2; x++) { const y = Math.round(-11 - (sh / 2) * Math.sqrt(Math.max(0, 1 - (x * x) / ((sw / 2) ** 2)))); R0(sx + x, y, 1, 1, "#FFC627"); }
    // Upper deck on the far side
    for (let x = -sw / 2 + 12; x <= sw / 2 - 12; x++) { const y = Math.round(-14 - (sh / 2 + 2) * Math.sqrt(Math.max(0, 1 - (x * x) / ((sw / 2 - 12) ** 2)))); R0(sx + x, y, 1, 3, "#5a1029"); }
    // Light towers
    for (const tx of [sx - sw / 2 + 4, sx + sw / 2 - 6]) { R0(tx, -58, 2, 46, "#2b0816"); R0(tx - 4, -62, 10, 5, "#3a0b1d"); for (let i = 0; i < 4; i++) R0(tx - 3 + i * 2, -61, 1, 3, "#fff2b8"); }

    // Palms along the road
    const palm = (x, y, h) => {
      for (let i = 0; i < h; i++) R0(x + Math.round(Math.sin(i / 9) * 2), y - i, 2, 1, i % 3 ? "#3b1a12" : "#2a120c");
      const tx = x + Math.round(Math.sin(h / 9) * 2), ty = y - h;
      for (const [dx, dy] of [[-1, 0], [1, 0], [-1, .4], [1, .4], [0, -1], [-.7, -.6], [.7, -.6]])
        for (let k = 1; k < 10; k++) R0(Math.round(tx + dx * k), Math.round(ty + dy * k + (k * k) / 18), 2, 1, "#1d3a1f");
    };
    [[-300, 4, 34], [-262, 4, 28], [-138, 4, 30], [-96, 6, 24], [160, 8, 30], [205, 34, 36]].forEach(p => palm(...p));
    // Foreground saguaros
    const sag = (x, y, h) => {
      R0(x, y - h, 4, h, "#1f2f17"); R0(x + 1, y - h, 1, h, "#2e4521");
      R0(x - 4, y - h * .6, 4, 3, "#1f2f17"); R0(x - 4, y - h * .85, 3, h * .25 + 1, "#1f2f17");
      R0(x + 4, y - h * .45, 4, 3, "#1f2f17"); R0(x + 5, y - h * .7, 3, h * .25 + 1, "#1f2f17");
    };
    [[-380, 70, 30], [-60, 110, 40], [120, 90, 26], [300, 140, 44], [-220, 160, 36], [400, 60, 22]].forEach(p => sag(...p));
  }

  // Far mountain range strip (parallax)
  function buildRanges() {
    ranges = document.createElement("canvas"); ranges.width = 600; ranges.height = 90;
    const r = ranges.getContext("2d");
    let y = 50;
    for (let x = 0; x < 600; x++) {
      y += (hash(x, 1) - .5) * 4 + Math.sin(x / 40) * .6; y = Math.max(18, Math.min(70, y));
      r.fillStyle = "#7a2140"; r.fillRect(x, Math.round(y), 1, 90);
      r.fillStyle = "#93304b"; r.fillRect(x, Math.round(y), 1, 1);
    }
  }

  // ---------- Per-frame drawing ----------
  const SKY = ["#12040f", "#1f0619", "#2e0a24", "#460e2e", "#651637", "#8C1D40", "#a92c3e", "#c8432f", "#e2632c", "#f28a2f", "#fbb03a", "#FFC627"];
  function sky(t) {
    for (let r = 0; r < H; r++) {
      const sy = (r - H / 2) + cam.y * .35;                       // pseudo world height for the gradient
      const f = (sy + 230) / 250, i = Math.max(0, Math.min(SKY.length - 1, Math.floor(f * SKY.length)));
      ctx.fillStyle = SKY[i]; ctx.fillRect(0, r, W, 1);
    }
    // stars in the dark upper sky
    for (const [a, b, c] of STARS) {
      const x = Math.floor(a * W), y = Math.floor(((b * 360) - cam.y * .2) % 360) - 140 + Math.floor(H * .0);
      const sy = (y - H / 2) + cam.y * .35;
      if (y < 0 || y >= H || sy > -150) continue;
      if (Math.sin(t / 500 + c * 40) > -.3) { ctx.fillStyle = c > .8 ? "#FFC627" : "#fff8e6"; ctx.fillRect(x, y, 1, 1); }
    }
  }
  function sun() {
    const gy = Math.round((0 - cam.y) * .55 + H / 2), cx = Math.round(W * .2 - cam.x * .08), cy = gy - 34, R = Math.max(16, Math.round(Math.min(W, H) * .12));
    for (let y = -R; y <= 0; y++) {
      if (y > -R * .45 && ((y + R) % 4 === 0 || (y > -R * .2 && (y + R) % 3 === 0))) continue; // retro sunset stripes
      const w = Math.round(Math.sqrt(R * R - y * y));
      ctx.fillStyle = y < -R * .6 ? "#fff0a8" : "#FFC627"; ctx.fillRect(cx - w, cy + y, w * 2, 1);
    }
    const ry = Math.round((0 - cam.y) * .6 + H / 2) - 70;
    for (let x = -((cam.x * .3) % 600 + 600) % 600 - 600; x < W; x += 600) ctx.drawImage(ranges, Math.round(x), ry);
  }
  function blitWorld() {
    const sx = Math.round(cam.x - W / 2) - WX0, sy = Math.round(cam.y - H / 2) - WY0;
    ctx.drawImage(world, sx, sy, W, H, 0, 0, W, H);
  }
  const toS = (x, y) => [Math.round(x - cam.x + W / 2), Math.round(y - cam.y + H / 2)];
  function dynamic(t) {
    // stadium light glow
    ctx.fillStyle = `rgba(255,236,170,${.10 + .03 * Math.sin(t / 300)})`;
    for (const tx of [STAD.x - STAD.w / 2 + 5, STAD.x + STAD.w / 2 - 5]) {
      const [x, y] = toS(tx, -60);
      ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y); ctx.lineTo(x + (tx < STAD.x ? 50 : -50) + 18, y + 56); ctx.lineTo(x + (tx < STAD.x ? 50 : -50) - 18, y + 56); ctx.fill();
    }
    // lake shimmer
    for (let i = 0; i < 30; i++) {
      const x = 180 + hash(i, 77) * 270, y = 12 + hash(i, 79) * 16;
      if (Math.sin(t / 400 + i) > .3) { const [a, b] = toS(x, y); ctx.fillStyle = "#ffd76a"; ctx.fillRect(a, b, 3, 1); }
    }
    // climbed portion of the trail
    ctx.fillStyle = "#FFC627";
    for (let s = 0; s < sCur; s += 1) { const p = pointAt(s), [a, b] = toS(p.x, p.y); ctx.fillRect(a, b, 1, 1); }
    // summit flag
    const [fx, fy] = toS(MX + 1, -SUMMIT);
    ctx.fillStyle = "#2b0816"; ctx.fillRect(fx, fy - 16, 1, 16);
    const wave = Math.round(Math.sin(t / 200));
    ctx.fillStyle = "#FFC627"; ctx.fillRect(fx + 1, fy - 16, 8, 2); ctx.fillRect(fx + 1, fy - 14 + wave, 7, 2); ctx.fillRect(fx + 1, fy - 12, 5, 2);
    // birds
    for (let i = 0; i < 3; i++) {
      const bx = ((t / 40 + i * 140) % (W + 40)) - 20, by = H * (.18 + i * .07) + Math.sin(t / 700 + i) * 4, flap = Math.sin(t / 120 + i) > 0;
      ctx.fillStyle = "#2b0816"; ctx.fillRect(Math.round(bx), Math.round(by), 1, 1);
      ctx.fillRect(Math.round(bx) - 2, Math.round(by) + (flap ? -1 : 1), 2, 1); ctx.fillRect(Math.round(bx) + 1, Math.round(by) + (flap ? -1 : 1), 2, 1);
    }
  }
  function drawDevil(t) {
    const p = pointAt(sCur), moving = Math.abs(sTarget - sCur) > .5;
    if (moving) walkT += 1;
    const frame = DEVIL[moving ? (Math.floor(walkT / 6) % 2) : 0];
    let jump = 0;
    if (cheerT > 0) { jump = Math.round(Math.abs(Math.sin((60 - cheerT) / 60 * Math.PI * 3)) * 6); cheerT--; }
    else if (!moving) jump = Math.sin(t / 400) > .6 ? 1 : 0;
    const [sx, sy] = toS(p.x, p.y), w = frame[0].length, h = frame.length, flip = p.dir < 0;
    frame.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch === ".") return;
      ctx.fillStyle = PAL[ch];
      ctx.fillRect(sx + (flip ? (w - 1 - i) : i) - (w >> 1), sy - h + j - jump, 1, 1);
    }));
    return [sx, sy - h / 2 - jump];
  }
  function particles() {
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i]; q.x += q.vx; q.y += q.vy; q.vy += .06; q.life--;
      if (q.life <= 0) { parts.splice(i, 1); continue; }
      const [a, b] = toS(q.x, q.y); ctx.fillStyle = q.c; ctx.fillRect(a, b, q.s, q.s);
    }
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const f = fireworks[i]; f.t++;
      if (f.t < 0) continue;
      if (f.t < f.up) { const [a, b] = toS(f.x, f.y0 - f.t * 2.2); ctx.fillStyle = "#fff2b8"; ctx.fillRect(a, b, 1, 2); continue; }
      if (f.t === f.up) for (let k = 0; k < 28; k++) { const ang = k / 28 * Math.PI * 2; parts.push({ x: f.x, y: f.y0 - f.up * 2.2, vx: Math.cos(ang) * 1.3, vy: Math.sin(ang) * 1.3, c: f.c[k % f.c.length], life: 50, s: 1 }); }
      if (f.t > f.up + 2) fireworks.splice(i, 1);
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const t = now - t0;
    const speed = Math.max(1, (sTarget - sCur) * .05);
    if (sCur < sTarget) sCur = Math.min(sTarget, sCur + speed); else if (sCur > sTarget) sCur = sTarget;
    const p = pointAt(sCur);
    const tx = Math.max(WX0 + W / 2, Math.min(WX1 - W / 2, p.x * .55 + MX * .45 - 20));
    const ty = Math.min(WY1 - H / 2, p.y + H * (.5 - focus));
    cam.x += (tx - cam.x) * .05; cam.y += (ty - cam.y) * .05;
    sky(t); sun(); blitWorld(); dynamic(t);
    drawDevil(t); particles();
  }

  function resize() {
    const iw = innerWidth, ih = innerHeight;
    S = Math.max(2, Math.round(ih / 330));
    if (iw / S < 170) S = Math.max(1, Math.floor(iw / 170));
    W = Math.ceil(iw / S); H = Math.ceil(ih / S);
    cv.width = W; cv.height = H;
    cv.style.width = W * S + "px"; cv.style.height = H * S + "px";
    ctx.imageSmoothingEnabled = false;
  }

  window.Scene = {
    init(canvas) {
      cv = canvas; ctx = cv.getContext("2d");
      buildWorld(); buildRanges(); resize();
      addEventListener("resize", resize);
      const p = pointAt(0); cam.x = p.x * .55 + MX * .45 - 20; cam.y = p.y + H * (.5 - focus);
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) { frame(performance.now()); cancelAnimationFrame(raf); setInterval(() => frame(performance.now()), 1000); }
      else raf = requestAnimationFrame(frame);
    },
    // f = 0..1 of the way up; instant = jump there without walking (e.g. revisiting results)
    setProgress(f, instant) {
      // map progress to height gained (not trail length), so 50% of the points = halfway up the butte
      f = Math.max(0, Math.min(1, f));
      const yT = TRAIL[0][1] + (TRAIL[TRAIL.length - 1][1] - TRAIL[0][1]) * f;
      let lo = 0, hi = TOTAL;
      for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (pointAt(mid).y > yT) lo = mid; else hi = mid; }
      sTarget = f >= 1 ? TOTAL : hi;
      if (instant) { sCur = sTarget; const p = pointAt(sCur); cam.x = Math.max(WX0 + W / 2, Math.min(WX1 - W / 2, p.x * .55 + MX * .45 - 20)); cam.y = Math.min(WY1 - H / 2, p.y + H * (.5 - focus)); }
    },
    // Where on screen (0 = top, 1 = bottom) the climber's feet should sit: the open area between the UI
    setFocus(f) { focus = Math.max(.12, Math.min(.75, f)); },
    // Celebrate a correct answer: sparks from the climber; fireworks over the stadium for deep cuts
    cheer(tier) {
      cheerT = 60;
      const p = pointAt(sTarget), cols = ["#FFC627", "#8C1D40", "#fff8e6", "#ffd75e"];
      for (let i = 0; i < 10 + tier * 8; i++) { const a = Math.random() * Math.PI * 2, v = .6 + Math.random() * 1.6; parts.push({ x: p.x, y: p.y - 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.2, c: cols[i % 4], life: 40 + Math.random() * 30, s: 1 }); }
      if (tier >= 4) {
        const n = tier >= 5 ? 5 : 2;
        for (let i = 0; i < n; i++) fireworks.push({ x: p.x - 60 + Math.random() * 120, y0: p.y + 40, up: 30 + Math.floor(Math.random() * 25) + i * 6, t: -i * 12, c: i % 2 ? ["#FFC627", "#fff2b8"] : ["#c7339a", "#FFC627", "#8C1D40"] });
      }
    },
  };
})();
