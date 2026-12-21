// Forkrillion: full-screen pixel-art backdrop.
// A Mountain (Hayden Butte) at sunset, Sun Devil Stadium at its foot, Palm Walk and Gammage on campus,
// Tempe Town Lake with its arched bridge and the skyline, and an original little devil hiker
// (not ASU's Sparky) who climbs the switchback trail as you score. All drawn in code at low resolution
// and scaled up with crisp pixels.
(() => {
  // ---------- World layout (world units = pixels; ground at y=0, up is negative) ----------
  const WX0 = -600, WX1 = 600, WY0 = -470, WY1 = 190;
  const WW = WX1 - WX0, WH = WY1 - WY0;
  const MX = 40, SUMMIT = 262;
  const hwAt = d => 6 + d * 0.86 + 6 * Math.sin(d * 0.11) + 4 * Math.sin(d * 0.27 + 1);
  const STAD = { x: -215, y: -12, rx: 68, ry: 21 };
  const FT_TOTAL = 300;

  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const hash = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t);
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), v = sm(y - yi);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y) => vn(x / 26, y / 26) * .5 + vn(x / 12, y / 12) * .3 + vn(x / 5, y / 5) * .2;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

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
  const Y0 = TRAIL[0][1], YTOP = TRAIL[TRAIL.length - 1][1];
  const yForFt = ft => Y0 - (Y0 - YTOP) * ft / FT_TOTAL;

  // ---------- Tiny 3x5 pixel font (ruler and scoreboard) ----------
  const GL = { "0": "111101101101111", "1": "010110010010111", "2": "111001111100111", "3": "111001111001111", "4": "101101111001001",
    "5": "111100111001111", "6": "111100111101111", "7": "111001010010010", "8": "111101111101111", "9": "111101111001111",
    A: "010101111101101", C: "111100100100111", D: "110101101101110", E: "111100110100111", F: "111100110100100", G: "111100101101111",
    H: "101101111101101", I: "111010010010111", K: "101101110101101", L: "100100100100111", M: "101111111101101", N: "110101101101101",
    O: "111101101101111", P: "110101110100100", R: "110101110101101", S: "111100111001111", T: "111010010010010", U: "101101101101111",
    V: "101101101101010", Y: "101101010010010", "!": "010010010000010", "^": "000010111000000", " ": "000000000000000" };
  function text(c, s, x, y, color, shadow) {
    let cx = x;
    for (const ch of s) {
      const g = GL[ch] || GL[" "];
      for (let i = 0; i < 15; i++) if (g[i] === "1") {
        if (shadow) { c.fillStyle = shadow; c.fillRect(cx + i % 3 + 1, y + (i / 3 | 0) + 1, 1, 1); }
        c.fillStyle = color; c.fillRect(cx + i % 3, y + (i / 3 | 0), 1, 1);
      }
      cx += 4;
    }
    return cx - x;
  }

  // ---------- The devil hiker (original character, 14x18, faces right) ----------
  const PAL = { k: "#2a0812", r: "#c43a4e", R: "#8e2338", l: "#ef7a80", w: "#fff6e3", e: "#140a0f", h: "#FFC627", H: "#b8860b",
    s: "#FFC627", S: "#d39a12", p: "#8a5a32", P: "#b07a45", m: "#5a1029", b: "#2b1a10", a: "#c43a4e", t: "#8e2338", T: "#e0503a" };
  const TOP = [
    "..H.......H...",
    "..hH.....Hh...",
    "...kkkkkkkk...",
    "..krrrrrrrrrk.",
    "..krlrrrrrrrk.",
    "..krrrrwerwek.",
    "..krrrrwerwek.",
    "..krRrrrrrrrk.",
    "..kRrrkkkkrrk.",
    "...kRRrrrrkk..",
    ".ppkssssssk...",
    "pPpksssSsska..",
    "pPpkssSsssaa..",
    "pppksssssk....",
    ".ppkmmmmmmk...",
  ];
  const LEGS = [
    [".tt.kmmkmmk...", "t...kmk.kmk...", "T..kbbk.kbbk.."],
    [".tt.kmmk.kmmk.", "t..kmk....kmk.", "T.kbbk....kbbk"],
    [".tt.kmmmmk....", "t....kmmk.....", "T...kbbbbk...."],
  ];

  let cv, ctx, S = 3, W = 300, H = 200, world, ranges1, ranges2, clouds, raf = 0, skyImg = null;
  let showRuler = false, focus = .62, focusX = .5, cam = { x: -60, y: 0 }, sCur = 0, sTarget = 0, t0 = performance.now(), walkT = 0, cheerT = 0, blinkT = 0, dustT = 0;
  const parts = [], fireworks = [], blinkers = [], windowsLit = [];
  const STARS = Array.from({ length: 140 }, (_, i) => [hash(i, 7), hash(i, 13), hash(i, 29)]);

  // ---------- Static world, rendered once ----------
  function buildWorld() {
    world = document.createElement("canvas"); world.width = WW; world.height = WH;
    const wc = world.getContext("2d");
    const img = wc.createImageData(WW, WH), px = new Uint32Array(img.data.buffer);
    const col = h => { const [r, g, b] = hex(h); return (255 << 24) | (b << 16) | (g << 8) | r; };
    const put = (x, y, c) => { const ix = x - WX0, iy = y - WY0; if (ix >= 0 && ix < WW && iy >= 0 && iy < WH) px[iy * WW + ix] = c; };
    const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(Math.round(x) + i, Math.round(y) + j, c); };
    const ramp = (arr, v, x, y) => arr[Math.max(0, Math.min(arr.length - 1, Math.floor(v * (arr.length - 1) + bay(x, y))))];

    // ----- Background city: Tempe skyline (right) and campus (left) -----
    const bDark = col("#2a0b22"), bMid = col("#3a1030"), bLit = col("#c8615a"), winC = [col("#ffd36b"), col("#ffb84a"), col("#fff0b8")];
    const tower = (x, h, w, lights) => {
      for (let i = 0; i < w; i++) for (let y = -h; y < 0; y++) {
        let c = i === 0 ? bLit : i < 2 ? bMid : bDark;
        if (i > 1 && i < w - 1 && (y + h) % 4 === 2 && i % 3 === 1 && hash(x + i, y) > .42) c = winC[(hash(i, y + x) * 3) | 0];
        put(x + i, y, c);
      }
      for (let i = 0; i < w; i++) put(x + i, -h, col("#4a1838"));
      if (lights) blinkers.push({ x: x + (w >> 1), y: -h - 2, c: "#ff3b3b", p: hash(x, h) * 6 });
      if (lights) rect(x + (w >> 1), -h - 2, 1, 2, col("#2a0b22"));
    };
    [[300, 46, 14, 1], [316, 74, 16, 1], [334, 58, 12, 0], [348, 96, 18, 1], [368, 64, 14, 0], [384, 82, 16, 1], [402, 40, 20, 0],
     [424, 70, 14, 1], [440, 52, 18, 0], [460, 88, 16, 1], [478, 44, 22, 0], [502, 60, 14, 0], [518, 36, 26, 0], [546, 50, 18, 1], [566, 30, 30, 0]].forEach(b => tower(...b));
    // campus buildings behind Palm Walk
    [[-598, 26, 40], [-556, 34, 30], [-520, 22, 44], [-470, 30, 26], [-300, 24, 30], [-280, 18, 40]].forEach(([x, h, w]) => tower(x, h, w, 0));

    // ----- A Mountain -----
    const ROCK = ["#1a0614", "#290a1d", "#3c0f26", "#561731", "#71203c", "#8e2d45", "#ab3d4b", "#c8534f", "#e06f53", "#f39060", "#ffb877"].map(col);
    const Hf = (x, y) => {
      const d = y + SUMMIT; if (d < 0) return 0;
      const hw = hwAt(d), u = (x - MX) / hw;
      return Math.sqrt(Math.max(0, 1 - u * u)) * 1.3 + fbm(x, y) * .75;
    };
    for (let y = -SUMMIT; y <= 2; y++) {
      const d = y + SUMMIT, hw = hwAt(d), xl = Math.round(MX - hw * 0.95), xr = Math.round(MX + hw * 1.05);
      for (let x = xl; x <= xr; x++) {
        const dx = Hf(x + 1, y) - Hf(x - 1, y), dy = Hf(x, y + 1) - Hf(x, y - 1);
        let L = .34 + dx * 3.4 + dy * .9 + (1 - d / SUMMIT) * .1 - (d > SUMMIT - 26 ? (d - SUMMIT + 26) / 70 : 0);
        L += (hash(x, y) - .5) * .03;
        if (Math.abs(vn(x / 7 + 40, y / 2.5) - .5) < .025) L -= .22;     // cracks
        let c = ramp(ROCK, Math.max(0, Math.min(1, L)), x, y);
        if (x <= xl + 1 && d > 6 && d < SUMMIT - 10) c = col(hash(x, y) > .3 ? "#ffb469" : "#ffd08a"); // sunset rim light (west edge)
        if (x >= xr - 1) c = ROCK[1];
        put(x, y, c);
      }
    }
    // boulders
    for (let i = 0; i < 70; i++) {
      const d = 18 + hash(i, 3) * 236, y = Math.round(-SUMMIT + d), hw = hwAt(d), x = Math.round(MX - hw * .85 + hash(i, 5) * hw * 1.75);
      const r = 1 + Math.round(hash(i, 9) * 2.4), lit = .5 + (MX - x) / hw * .3;
      for (let j = -r; j <= r; j++) for (let k = -r - 1; k <= r + 1; k++) {
        if ((k * k) / ((r + 1) * (r + 1)) + (j * j) / (r * r) > 1) continue;
        const L = lit + (-k - j) / (r * 3) * .5;
        put(x + k, y + j, ramp(ROCK, Math.max(.1, Math.min(1, L)), x + k, y + j));
      }
      for (let k = -r; k <= r; k++) put(x + k, y + r + 1, ROCK[0]);
    }
    // ledges
    for (let i = 0; i < 40; i++) {
      const d = 14 + hash(i, 33) * 240, y = Math.round(-SUMMIT + d), hw = hwAt(d), x = Math.round(MX - hw * .8 + hash(i, 35) * hw * 1.6), w = 4 + Math.round(hash(i, 37) * 10);
      for (let k = 0; k < w; k++) { put(x + k, y, ROCK[1]); put(x + k, y - 1, ROCK[8]); }
    }
    // trail (worn dirt, 2px)
    const dirt = [col("#5e1e30"), col("#8a3a44"), col("#a85a56")];
    for (let s = 0; s < TOTAL; s += .5) {
      const p = pointAt(s), x = Math.round(p.x), y = Math.round(p.y);
      put(x, y, dirt[1]); put(x, y + 1, dirt[0]); put(x, y - 1, hash(x, y) > .5 ? dirt[2] : dirt[1]);
    }
    for (let k = 1; k < TRAIL.length - 1; k++) { const [x, y] = TRAIL[k]; rect(x - 3, y + 2, 7, 1, col("#5a1a2a")); rect(x - 3, y + 1, 7, 1, col("#b0705e")); }
    // desert plants on the butte
    const shrub = (x, y) => { const g = [col("#1f2a14"), col("#34441e"), col("#58692c")];
      for (let j = -2; j <= 0; j++) for (let k = -2; k <= 2; k++) if (k * k + j * j * 2 <= 5 && hash(x + k, y + j) > .2) put(x + k, y + j, g[k < 0 && j < 0 ? 2 : k < 1 ? 1 : 0]); };
    const saguaro = (x, y, h) => { const d = col("#1f3016"), m = col("#3b5a26"), l = col("#7aa04a");
      rect(x, y - h, 2, h, d); rect(x, y - h, 1, h, m); put(x, y - h, l);
      if (h > 5) { rect(x - 2, y - (h * .55 | 0), 2, 1, d); rect(x - 2, y - (h * .85 | 0), 1, (h * .3 | 0), m); }
      if (h > 7) { rect(x + 2, y - (h * .45 | 0), 2, 1, d); rect(x + 3, y - (h * .7 | 0), 1, (h * .25 | 0) + 1, d); } };
    for (let i = 0; i < 70; i++) {
      const d = 22 + hash(i, 41) * 232, y = Math.round(-SUMMIT + d), hw = hwAt(d), x = Math.round(MX - hw * .88 + hash(i, 43) * hw * 1.8);
      if (hash(i, 47) > .72) saguaro(x, y, 5 + Math.round(hash(i, 49) * 6)); else shrub(x, y);
    }
    // the gold "A" (painted on the butte's face)
    const AG = ["....######....", "...########...", "...###..###...", "..###....###..", "..###....###..", ".############.", ".############.", "###........###", "###........###", "###........###"];
    const ax = MX + 10, ay = -214, gA = [col("#fff0a0"), col("#FFC627"), col("#d99a12"), col("#8a5a0a")], ol = col("#3a1408");
    for (let pass = 0; pass < 2; pass++) AG.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch !== "#") return;
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
        const X = ax + i * 3 + a - j, Y = ay + j * 3 + b;
        if (pass === 0) { for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) put(X + ox, Y + oy, ol); }
        else put(X, Y, gA[j < 2 ? 0 : b === 2 && j > 6 ? 2 : (i + j) % 7 === 0 ? 0 : 1]);
      }
    }));

    // ----- Ground -----
    const GR = ["#120509", "#1c0810", "#2a0c18", "#3a1121", "#4c1729", "#5e1e31"].map(col);
    for (let y = 0; y < WY1; y++) for (let x = WX0; x < WX1; x++) {
      if (y <= 2 && px[(y - WY0) * WW + (x - WX0)]) continue;
      const v = 1 - Math.min(1, y / 150) + (vn(x / 30, y / 8) - .5) * .25;
      let c = ramp(GR, Math.max(0, Math.min(1, v)), x, y);
      const n = hash(x, y + 999);
      if (n > .997) c = col("#7a2a3c"); else if (n > .995) c = col("#a8703a");
      put(x, y, c);
    }
    // grass tufts
    for (let i = 0; i < 120; i++) { const x = Math.round(WX0 + hash(i, 61) * WW), y = Math.round(2 + hash(i, 63) * 120), c = col(hash(i, 65) > .5 ? "#b8863a" : "#7a5a24");
      put(x, y, c); put(x - 1, y - 1, c); put(x + 1, y - 2, c); put(x, y - 2, c); }

    // ----- Tempe Town Lake + Mill Avenue bridge -----
    const LK = ["#5a1830", "#7a2238", "#a8343c", "#d0553c", "#ee8442", "#ffb35a"].map(col);
    for (let y = 3; y < 34; y++) for (let x = 250; x < WX1; x++) {
      const edge = 250 + Math.abs(y - 16) * 2.2 + vn(y, 3) * 6; if (x < edge) continue;
      const v = 1 - (y - 3) / 34 + (Math.sin(x * .35 + y * 1.7) > .82 ? .25 : 0);
      put(x, y, ramp(LK, Math.max(0, Math.min(1, v)), x, y));
    }
    const conc = col("#d99880"), concD = col("#8a4a50"), deck = col("#5e2a36");
    for (let x = 262; x < WX1; x++) { put(x, 1, conc); put(x, 2, deck); put(x, 3, deck); if (x % 6 === 0) put(x, 0, conc); }
    for (let a = 266; a < WX1; a += 26) for (let k = 0; k <= 24; k++) {
      const y = 4 + Math.round(11 * (1 - Math.sin(k / 24 * Math.PI)));
      put(a + k, y, conc); put(a + k, y + 1, concD);
      if (k === 0) rect(a, 4, 2, 14, concD);
    }
    for (let x = 270; x < WX1; x += 13) blinkers.push({ x, y: -1, c: "#ffe7a0", p: 0, steady: 1 });

    // ----- Palm Walk + Gammage -----
    const trunk = [col("#3a1a12"), col("#5a2c1c")], frond = [col("#16240f"), col("#2a4018"), col("#d07a3a")];
    const palm = (x, y, h) => {
      for (let i = 0; i < h; i++) { const xx = x + Math.round(Math.sin(i / 14) * 1.5); put(xx, y - i, trunk[i % 3 ? 0 : 1]); put(xx + 1, y - i, trunk[0]); }
      const tx = x + Math.round(Math.sin(h / 14) * 1.5), ty = y - h;
      for (let f = 0; f < 9; f++) {
        const ang = -Math.PI / 2 + (f - 4) * .42, len = 9 + (f % 2) * 3;
        for (let k = 1; k <= len; k++) {
          const fx = Math.round(tx + Math.cos(ang) * k * 1.1), fy = Math.round(ty + Math.sin(ang) * k * .7 + k * k / 22);
          put(fx, fy, frond[k > len - 3 ? 0 : 1]); if (k > 3 && f < 4) put(fx, fy - 1, frond[2]);
        }
      }
    };
    for (let i = 0; i < 6; i++) palm(-420 + i * 13, 2 + (i % 2), 46 + (i % 3) * 4);
    for (let i = 0; i < 4; i++) palm(-340 + i * 11, 4, 40 + (i % 2) * 5);
    // Gammage Auditorium (round, arched colonnade)
    const gx = -520, gw = 64, gtop = -26, gWall = [col("#e3a48a"), col("#c27a6e"), col("#7a3a48")];
    for (let i = 0; i < gw; i++) {
      const u = i / gw, h = 18 + Math.round(Math.sin(u * Math.PI) * 6);
      for (let y = -h; y < 0; y++) {
        let c = gWall[u < .35 ? 0 : u < .75 ? 1 : 2];
        const ai = i % 6, ay2 = y + h;
        if (ay2 > 4 && ai > 0 && ai < 5 && !(ay2 < 7 && (ai === 1 || ai === 4))) c = y > -6 ? col("#ffd36b") : col("#3a1424");
        put(gx + i, y, c);
      }
      put(gx + i, -h - 1, col("#ffd7b0")); put(gx + i, -h - 2, gWall[2]);
    }
    rect(gx + 30, gtop - 6, 2, 6, gWall[2]);

    // ----- Sun Devil Stadium -----
    const sx = STAD.x, sy = STAD.y, rx = STAD.rx, ry = STAD.ry;
    const ellipse = (cx, cy, ax2, ay2, fn) => { for (let y = -ay2; y <= ay2; y++) { const w = Math.round(ax2 * Math.sqrt(Math.max(0, 1 - (y * y) / (ay2 * ay2)))); for (let x = -w; x <= w; x++) fn(cx + x, cy + y, x, y); } };
    ellipse(sx, sy + 2, rx + 3, ry + 3, (x, y) => put(x, y, col("#1a0610")));
    const seatC = [col("#6a1430"), col("#8C1D40"), col("#a3304f")], gold = col("#e0a822"), crowdC = [col("#FFC627"), col("#fff6e3"), col("#8C1D40"), col("#3a0c1e"), col("#e0503a")];
    ellipse(sx, sy, rx, ry, (x, y, ex, ey) => {
      const r = Math.sqrt((ex / rx) ** 2 + (ey / ry) ** 2);
      let c = seatC[ey < 0 ? 0 : (Math.floor(Math.atan2(ey, ex) * 8) & 1) ? 1 : 2];
      if (Math.abs(r - .62) < .03 || Math.abs(r - .92) < .025) c = gold;
      else if (hash(x, y) > .72) c = crowdC[(hash(y, x) * 5) | 0];
      put(x, y, c);
    });
    // field
    const fw = 62, fh = 12, fx0 = sx - fw / 2, fy0 = sy - fh / 2 + 1;
    for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) {
      let c = col((Math.floor(i / 5) % 2) ? "#2f8a3e" : "#3a9a48");
      if (i < 6 || i >= fw - 6) c = col("#8C1D40");
      if (i % 5 === 0 && i > 6 && i < fw - 6) c = col("#e9f5e0");
      if (j === 0 || j === fh - 1) c = col("#e9f5e0");
      put(fx0 + i, fy0 + j, c);
    }
    rect(fx0 + 2, fy0 + 4, 2, 4, col("#FFC627")); rect(fx0 + fw - 4, fy0 + 4, 2, 4, col("#FFC627"));
    // press box / upper deck on the far side
    rect(sx - 34, sy - ry - 8, 68, 7, col("#3a0c1e")); rect(sx - 34, sy - ry - 8, 68, 1, col("#a3304f"));
    for (let i = 0; i < 64; i += 3) put(sx - 32 + i, sy - ry - 5, col("#ffd36b"));
    // scoreboard frame (text is drawn live)
    rect(sx + rx - 30, sy - ry - 30, 34, 16, col("#140a0f")); rect(sx + rx - 30, sy - ry - 30, 34, 1, col("#FFC627"));
    rect(sx + rx - 20, sy - ry - 14, 2, 8, col("#140a0f")); rect(sx + rx - 6, sy - ry - 14, 2, 8, col("#140a0f"));
    // light towers
    for (const tx of [sx - rx + 6, sx - 22, sx + 22, sx + rx - 40]) {
      rect(tx, sy - ry - 46, 2, 46 - (tx === sx - 22 || tx === sx + 22 ? 8 : 0), col("#1a0610"));
      rect(tx - 4, sy - ry - 50, 10, 5, col("#2a0c18"));
      for (let i = 0; i < 4; i++) rect(tx - 3 + i * 2, sy - ry - 49, 1, 3, col("#fff2b8"));
    }

    // ----- Road in front of the butte (sidewalk, lanes, streetlights) -----
    for (let x = WX0; x < WX1; x++) {
      put(x, 40, col("#7a4048")); put(x, 41, col("#4a1c28"));                     // curb + sidewalk edge
      for (let y = 42; y < 58; y++) put(x, y, (hash(x, y) > .9) ? col("#2c1420") : col(y < 44 ? "#3a1826" : "#26101a"));
      if (x % 14 < 7) put(x, 50, col("#d9a23a"));                                 // lane dashes
      put(x, 58, col("#5a2632"));
    }
    for (let x = WX0 + 20; x < WX1; x += 64) {
      rect(x, 14, 1, 26, col("#140a0f")); rect(x, 14, 5, 1, col("#140a0f")); rect(x + 4, 15, 2, 1, col("#fff0b8"));
      blinkers.push({ x: x + 4, y: 16, c: "#ffe7a0", p: 0, steady: 2 });
    }
    // low desert scrub along the roadside
    for (let i = 0; i < 90; i++) { const x = Math.round(WX0 + hash(i, 91) * WW), y = Math.round(28 + hash(i, 93) * 10);
      for (let j = -2; j <= 0; j++) for (let k = -3; k <= 3; k++) if (k * k + j * j * 3 <= 8 && hash(x + k, y + j) > .25) put(x + k, y + j, col(k < 0 ? "#4a5a24" : "#25300f")); }

    // ----- Foreground -----
    const sag = (x, y, h) => {
      const d = col("#120a08"), rim = col("#d86a3a");
      rect(x, y - h, 5, h, d); rect(x, y - h, 1, h, rim);
      rect(x - 6, y - h * .6, 6, 3, d); rect(x - 6, y - h * .9, 3, h * .3 + 1, d); rect(x - 6, y - h * .9, 1, h * .3, rim);
      rect(x + 5, y - h * .45, 6, 3, d); rect(x + 8, y - h * .75, 3, h * .3 + 1, d);
    };
    [[-560, 120, 44], [-380, 150, 56], [-60, 135, 48], [150, 100, 34], [330, 160, 60], [520, 120, 40], [-250, 90, 30]].forEach(p => sag(...p));
    const agave = (x, y) => { const c = col("#1a2410"), r = col("#c06a3a"); for (let k = -5; k <= 5; k++) { const h = 6 - Math.abs(k); rect(x + k, y - h, 1, h, c); if (k < 0) put(x + k, y - h, r); } };
    [[-470, 100], [-150, 160], [60, 110], [250, 140], [440, 175]].forEach(p => agave(...p));

    img.data.set(new Uint8ClampedArray(px.buffer));
    wc.putImageData(img, 0, 0);
  }

  // Far mountain ranges (two parallax layers) and clouds
  function buildRanges() {
    const mk = (w, h, seed, base, amp, colA, colB, antennas) => {
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const g = c.getContext("2d");
      for (let x = 0; x < w; x++) {
        const y = Math.round(base - (vn(x / 60, seed) * amp + vn(x / 17, seed + 9) * amp * .35 + vn(x / 5, seed + 3) * 4));
        g.fillStyle = colA; g.fillRect(x, y, 1, h - y);
        g.fillStyle = colB; g.fillRect(x, y, 1, 1);
        if (hash(x, seed) > .6) g.fillRect(x, y + 1, 1, 1);
      }
      if (antennas) for (let k = 0; k < 6; k++) { const x = 300 + k * 9 + (k % 2) * 3; const y = Math.round(base - (vn(x / 60, seed) * amp + vn(x / 17, seed + 9) * amp * .35)); g.fillStyle = colA; g.fillRect(x, y - 12 - k % 3 * 3, 1, 14 + k % 3 * 3); }
      return c;
    };
    ranges1 = mk(1600, 120, 5, 90, 70, "#6a2450", "#a84a6a");
    ranges2 = mk(1400, 110, 11, 96, 52, "#46163a", "#e0785a", true);
    clouds = Array.from({ length: 9 }, (_, i) => {
      const w = 40 + (hash(i, 3) * 70 | 0), h = 7 + (hash(i, 4) * 6 | 0), c = document.createElement("canvas"); c.width = w; c.height = h;
      const g = c.getContext("2d");
      for (let x = 0; x < w; x++) { const top = Math.round(h * .55 - Math.sin(x / w * Math.PI) * h * .5 * (.6 + vn(x / 9, i) * .6));
        for (let y = Math.max(0, top); y < h; y++) { g.fillStyle = y >= h - 2 ? "#ffb36b" : y >= h - 3 ? "#f07a5a" : y < top + 2 ? "#5a2048" : "#9a3a5a"; if (!(y === top && (x + y) % 2)) g.fillRect(x, y, 1, 1); } }
      return { c, x: hash(i, 5) * 1400 - 400, y: -120 - hash(i, 6) * 300, sp: .03 + hash(i, 7) * .05, par: .25 + hash(i, 8) * .2 };
    });
  }

  // ---------- Per-frame drawing ----------
  const SKY = ["#06020c", "#0e0418", "#1c0828", "#320c34", "#4e1239", "#6c183d", "#8C1D40", "#a9293f", "#c63d3b", "#e05a36", "#f27c36", "#fba13f", "#ffc65a", "#ffe08a"].map(hex);
  function sky() {
    if (!skyImg || skyImg.width !== W || skyImg.height !== H) skyImg = ctx.createImageData(W, H);
    const d = new Uint32Array(skyImg.data.buffer), n = SKY.length - 1;
    for (let r = 0; r < H; r++) {
      const wy = (r - H / 2) * .55 + cam.y * .5;                  // pseudo world height for the gradient (parallax)
      const f = Math.max(0, Math.min(1, (wy + 260) / 290)) * n;
      for (let x = 0; x < W; x++) {
        const i = Math.min(n, Math.floor(f + bay(x, r) - .5) < 0 ? 0 : Math.floor(f + bay(x, r) - .5));
        const [R, G, B] = SKY[Math.min(n, i)];
        d[r * W + x] = (255 << 24) | (B << 16) | (G << 8) | R;
      }
    }
    ctx.putImageData(skyImg, 0, 0);
  }
  const horizonY = par => Math.round((0 - cam.y) * par + H / 2);
  function stars(t) {
    for (const [a, b, c] of STARS) {
      const x = Math.floor(a * W), y = Math.floor(b * H * 1.4 - (cam.y * .12) % 40) - H * .3;
      const wy = (y - H / 2) * .55 + cam.y * .5;
      if (y < 0 || y >= H || wy > -150) continue;
      const tw = Math.sin(t / (300 + c * 500) + c * 40);
      if (tw < -.4) continue;
      ctx.fillStyle = c > .85 ? "#FFC627" : c > .6 ? "#ffd7e6" : "#fff6e3"; ctx.fillRect(x, y, 1, 1);
      if (c > .93 && tw > .7) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
    }
  }
  function sunAndRanges(t) {
    const gy = horizonY(.45), cx = Math.round(W * .16 - cam.x * .05), R = Math.max(18, Math.round(Math.min(W, H) * .13)), cy = gy - Math.round(R * .3);
    // glow halo (dithered rings)
    for (let ring = 3; ring >= 1; ring--) {
      const rr = R + ring * 7, a = [0, .22, .14, .08][ring];
      ctx.fillStyle = `rgba(255,190,90,${a})`;
      for (let y = -rr; y <= rr; y++) { const w = Math.round(Math.sqrt(rr * rr - y * y)); ctx.fillRect(cx - w, cy + y, w * 2, 1); }
    }
    for (let y = -R; y <= R; y++) {
      if (y > -R * .15 && ((y + R) % 5 === 0 || (y > R * .25 && (y + R) % 3 === 0))) continue;
      const w = Math.round(Math.sqrt(R * R - y * y));
      ctx.fillStyle = y < -R * .55 ? "#fff3b8" : y < -R * .1 ? "#ffd65a" : "#ffb03a"; ctx.fillRect(cx - w, cy + y, w * 2, 1);
    }
    for (const cl of clouds) {
      const x = Math.round(((cl.x + t * cl.sp - cam.x * cl.par) % 1700 + 1700) % 1700 - 300), y = Math.round((cl.y - cam.y) * .55 + H / 2);
      if (y > -20 && y < H) ctx.drawImage(cl.c, x, y);
    }
    const r1y = horizonY(.5) - 100, r2y = horizonY(.62) - 98;
    for (let x = -((cam.x * .18) % 1600 + 1600) % 1600; x < W; x += 1600) ctx.drawImage(ranges1, Math.round(x), r1y);
    for (let x = -((cam.x * .3 + 500) % 1400 + 1400) % 1400; x < W; x += 1400) ctx.drawImage(ranges2, Math.round(x), r2y);
  }
  const toS = (x, y) => [Math.round(x - cam.x + W / 2), Math.round(y - cam.y + H / 2)];
  function blitWorld() {
    const sx = Math.round(cam.x - W / 2) - WX0, sy = Math.round(cam.y - H / 2) - WY0;
    ctx.drawImage(world, sx, sy, W, H, 0, 0, W, H);
  }
  let plane = { t: -1 };
  function dynamic(t) {
    // stadium light cones
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (const tx of [STAD.x - STAD.rx + 7, STAD.x - 21, STAD.x + 23, STAD.x + STAD.rx - 39]) {
      const [x, y] = toS(tx, STAD.y - STAD.ry - 48), tgt = toS(STAD.x + (STAD.x - tx) * -.1, STAD.y);
      ctx.fillStyle = `rgba(255,220,150,${.07 + .015 * Math.sin(t / 400 + tx)})`;
      ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 6, y); ctx.lineTo(tgt[0] + 26, tgt[1]); ctx.lineTo(tgt[0] - 26, tgt[1]); ctx.fill();
      ctx.fillStyle = "rgba(255,240,190,.5)"; ctx.fillRect(x - 4, y + 1, 10, 3);
    }
    ctx.restore();
    // crowd camera flashes
    for (let i = 0; i < 6; i++) {
      const a = hash(i, Math.floor(t / 180)) * Math.PI * 2, rr = .7 + hash(i + 9, Math.floor(t / 180)) * .25;
      const [x, y] = toS(STAD.x + Math.cos(a) * STAD.rx * rr, STAD.y + Math.sin(a) * STAD.ry * rr);
      if (hash(i, Math.floor(t / 90)) > .55) { ctx.fillStyle = "#ffffff"; ctx.fillRect(x, y, 1, 1); }
    }
    // scoreboard text
    {
      const [bx, by] = toS(STAD.x + STAD.rx - 29, STAD.y - STAD.ry - 28);
      const msgs = ["FORKS UP", "GO DEVILS", "SUN DEVILS"], msg = msgs[Math.abs(Math.floor(t / 4000)) % 3];
      ctx.save(); ctx.beginPath(); ctx.rect(bx, by, 32, 13); ctx.clip();
      try {
        ctx.fillStyle = "#1c0c06"; ctx.fillRect(bx, by, 32, 13);
        const w = msg.length * 4, off = Math.round(32 - ((t / 60) % (w + 34)));
        text(ctx, msg, bx + off, by + 4, Math.floor(t / 300) % 2 ? "#FFC627" : "#ffd98a");
      } finally { ctx.restore(); }
    }
    // lake shimmer + reflections
    for (let i = 0; i < 46; i++) {
      const x = 270 + hash(i, 77) * 330, y = 6 + hash(i, 79) * 26;
      if (Math.sin(t / 380 + i * 1.3) > .35) { const [a, b] = toS(x, y); ctx.fillStyle = i % 3 ? "#ffd76a" : "#fff0c0"; ctx.fillRect(a, b, 2 + (i % 3), 1); }
    }
    // light rail train crossing the bridge
    {
      const period = 16000, ph = (t % period) / period, x = 250 + ph * 420, [a, b] = toS(x, -2);
      if (ph < .9) {
        ctx.fillStyle = "#e9e2d0"; ctx.fillRect(a, b - 2, 30, 4);
        ctx.fillStyle = "#8C1D40"; ctx.fillRect(a, b + 1, 30, 1);
        ctx.fillStyle = "#ffe08a"; for (let k = 2; k < 28; k += 3) ctx.fillRect(a + k, b - 1, 2, 1);
        ctx.fillStyle = "#fff6c0"; ctx.fillRect(a + 30, b, 1, 1);
      }
    }
    // blinking tower lights / bridge lamps
    for (const bl of blinkers) {
      if (!bl.steady && Math.sin(t / 450 + bl.p) < .3) continue;
      const [a, b] = toS(bl.x, bl.y); ctx.fillStyle = bl.c; ctx.fillRect(a, b, 1, 1);
      if (bl.steady === 1) { ctx.fillStyle = "rgba(255,220,140,.25)"; ctx.fillRect(a - 1, b - 1, 3, 3); }
      if (bl.steady === 2) { ctx.fillStyle = "rgba(255,220,140,.08)"; ctx.beginPath(); ctx.moveTo(a - 1, b + 1); ctx.lineTo(a + 2, b + 1); ctx.lineTo(a + 9, b + 26); ctx.lineTo(a - 8, b + 26); ctx.fill(); }
    }
    // a plane coming in to Sky Harbor
    if (plane.t < 0 && Math.random() < .002) plane = { t: 0, y: -180 - Math.random() * 120, dir: Math.random() < .5 ? 1 : -1 };
    if (plane.t >= 0) {
      plane.t += 1;
      const x = plane.dir > 0 ? -20 + plane.t * .35 : W + 20 - plane.t * .35, y = Math.round((plane.y - cam.y) * .55 + H / 2 + plane.t * .03);
      ctx.fillStyle = "#2a0b22"; ctx.fillRect(Math.round(x) - 3, y, 7, 1); ctx.fillRect(Math.round(x), y - 1, 2, 1);
      if (Math.floor(t / 300) % 2) { ctx.fillStyle = "#ff3b3b"; ctx.fillRect(Math.round(x) - 3, y, 1, 1); }
      ctx.fillStyle = "#fff6e3"; ctx.fillRect(Math.round(x) + 3 * plane.dir, y, 1, 1);
      if (x < -40 || x > W + 40) plane.t = -1;
    }
    // birds
    for (let i = 0; i < 4; i++) {
      const bx = ((t / 45 + i * 170) % (W + 60)) - 30, by = H * (.16 + i * .06) + Math.sin(t / 700 + i) * 4, flap = Math.sin(t / 110 + i * 2) > 0;
      ctx.fillStyle = "#2a0b22"; const X = Math.round(bx), Y = Math.round(by);
      ctx.fillRect(X, Y, 1, 1); ctx.fillRect(X - 2, Y + (flap ? -1 : 0), 2, 1); ctx.fillRect(X + 1, Y + (flap ? -1 : 0), 2, 1);
    }
    // climbed part of the trail glows gold
    const pulse = .6 + .4 * Math.sin(t / 250);
    for (let s = 0; s < sCur; s += .7) { const p = pointAt(s), [a, b] = toS(p.x, p.y); ctx.fillStyle = (s / .7 | 0) % 6 === 0 ? `rgba(255,240,170,${pulse})` : "#FFC627"; ctx.fillRect(a, b - 1, 1, 2); }
    // summit flag
    const [fx, fy] = toS(MX + 1, -SUMMIT);
    ctx.fillStyle = "#2a0812"; ctx.fillRect(fx, fy - 18, 1, 18);
    for (let i = 0; i < 10; i++) { const w = Math.round(Math.sin(t / 180 - i * .6) * 1.2); ctx.fillStyle = i < 5 ? "#FFC627" : "#8C1D40"; ctx.fillRect(fx + 1 + i, fy - 18 + w, 1, 6 - Math.floor(i / 3)); }
  }
  function ruler() {
    const x0 = 3;
    for (let ft = 0; ft <= FT_TOTAL; ft += 25) {
      const [, y] = toS(0, yForFt(ft));
      if (y < -6 || y > H + 6 || y * S < 64) continue;
      const major = ft % 50 === 0;
      ctx.fillStyle = "rgba(255,246,227,.75)"; ctx.fillRect(x0, y, major ? 6 : 3, 1);
      if (major) text(ctx, ft === FT_TOTAL ? "300FT TOP" : `${ft}FT`, x0 + 8, y - 2, "#fff6e3", "#2a0812");
    }
    const p = pointAt(sCur), [, py] = toS(0, p.y);
    ctx.fillStyle = "#FFC627"; ctx.fillRect(x0, py - 1, 1, 3); ctx.fillRect(x0 + 1, py, 2, 1); ctx.fillRect(x0 - 1, py - 2, 1, 5);
  }
  function drawDevil(t) {
    const p = pointAt(sCur), moving = sTarget - sCur > .4;
    if (moving) walkT++;
    let jump = 0, cheering = cheerT > 0;
    if (cheering) { jump = Math.round(Math.abs(Math.sin((70 - cheerT) / 70 * Math.PI * 3)) * 7); cheerT--; }
    else if (!moving) jump = Math.sin(t / 420) > .7 ? 1 : 0;
    if (--blinkT < -180 - Math.random() * 200) blinkT = 8;
    const rows = TOP.concat(moving ? LEGS[Math.floor(walkT / 6) % 2 ? 1 : 2] : LEGS[0]);
    const [sx, sy] = toS(p.x, p.y), w = 14, h = rows.length, flip = p.dir < 0, X0 = sx - 7, Y0 = sy - h - jump + 1;
    const dot = (i, j, c) => { ctx.fillStyle = c; ctx.fillRect(X0 + (flip ? w - 1 - i : i), Y0 + j, 1, 1); };
    // shadow
    ctx.fillStyle = "rgba(20,4,10,.45)"; ctx.fillRect(sx - 5 + (jump ? 1 : 0), sy + 1, 10 - Math.min(4, jump), 1);
    rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch === ".") return;
      let c = PAL[ch];
      if (blinkT > 0 && (ch === "w" || ch === "e")) c = j === 6 ? PAL.k : PAL.r;
      if (cheering && j >= 11 && j <= 12 && ch === "a") return;
      dot(i, j, c);
    }));
    // pitchfork walking stick
    const up = cheering ? 7 : 0, poleTop = 2 - up, bob = moving && Math.floor(walkT / 5) % 2 ? 1 : 0;
    for (let j = poleTop + 3; j < h - (cheering ? 4 : 0); j++) dot(12, j + bob, j % 4 ? "#ffe08a" : "#c99a2e");
    for (const i of [11, 12, 13]) for (let j = poleTop; j < poleTop + 3; j++) if (i === 12 || j < poleTop + 2) dot(i, j + bob, "#fff0a0");
    dot(11, poleTop + 2 + bob, "#ffe08a"); dot(13, poleTop + 2 + bob, "#ffe08a");
    if (cheering) { for (let j = 6; j <= 10; j++) dot(11, j, PAL.r); dot(12, 6, PAL.r); for (let j = 6; j <= 10; j++) dot(1, j - 1, PAL.r); dot(1, 4, PAL.r); }
    // dust from footsteps
    if (moving && ++dustT % 7 === 0) parts.push({ x: p.x - p.dir * 3, y: p.y, vx: -p.dir * .2, vy: -.15, c: "#c99080", life: 18, s: 1, g: 0 });
  }
  function particles() {
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i]; q.x += q.vx; q.y += q.vy; q.vy += q.g === undefined ? .06 : q.g; q.life--;
      if (q.life <= 0) { parts.splice(i, 1); continue; }
      const [a, b] = toS(q.x, q.y); ctx.fillStyle = q.c; ctx.fillRect(a, b, q.s, q.s);
    }
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const f = fireworks[i]; f.t++;
      if (f.t < 0) continue;
      if (f.t < f.up) { const [a, b] = toS(f.x, f.y0 - f.t * 2.2); ctx.fillStyle = "#fff2b8"; ctx.fillRect(a, b, 1, 2); continue; }
      if (f.t === f.up) for (let k = 0; k < 36; k++) { const ang = k / 36 * Math.PI * 2, v = 1 + (k % 3) * .25; parts.push({ x: f.x, y: f.y0 - f.up * 2.2, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, c: f.c[k % f.c.length], life: 55, s: 1, g: .03 }); }
      if (f.t > f.up + 2) fireworks.splice(i, 1);
    }
  }

  function camTarget(p) {
    const tx = focusX === .5 ? p.x * .6 + MX * .4 - 16 : p.x - (focusX - .5) * W;
    return [Math.max(WX0 + W / 2, Math.min(WX1 - W / 2, tx)), Math.max(WY0 + H / 2, Math.min(WY1 - H / 2, p.y + H * (.5 - focus)))];
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const t = Math.max(0, now - t0);           // the first frame can be stamped slightly before init
    const speed = Math.max(.9, (sTarget - sCur) * .045);
    if (sCur < sTarget) sCur = Math.min(sTarget, sCur + speed); else if (sCur > sTarget) sCur = sTarget;
    const [tx, ty] = camTarget(pointAt(sCur));
    cam.x += (tx - cam.x) * .06; cam.y += (ty - cam.y) * .06;
    // Draw inside save/restore so a bad frame can never leave a clip or style stuck for later frames
    ctx.save();
    try { sky(); stars(t); sunAndRanges(t); blitWorld(); dynamic(t); if (showRuler) ruler(); drawDevil(t); particles(); }
    catch (e) { if (!frame.warned) { frame.warned = true; console.warn("scene frame error", e); } }
    finally { ctx.restore(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; }
  }

  function resize() {
    const iw = innerWidth, ih = innerHeight;
    S = Math.max(2, Math.round(ih / 300));
    if (iw / S < 180) S = Math.max(2, Math.floor(iw / 180));
    W = Math.ceil(iw / S); H = Math.ceil(ih / S);
    cv.width = W; cv.height = H;
    cv.style.width = W * S + "px"; cv.style.height = H * S + "px";
    ctx.imageSmoothingEnabled = false;
  }
  function snap() { const [tx, ty] = camTarget(pointAt(sCur)); cam.x = tx; cam.y = ty; }

  window.Scene = {
    init(canvas) {
      cv = canvas; ctx = cv.getContext("2d");
      buildWorld(); buildRanges(); resize(); snap();
      addEventListener("resize", resize);
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) { frame(performance.now()); cancelAnimationFrame(raf); setInterval(() => frame(performance.now()), 1000); }
      else raf = requestAnimationFrame(frame);
    },
    // f = 0..1 of the way up (by height gained); instant = jump there without walking
    setProgress(f, instant) {
      f = Math.max(0, Math.min(1, f));
      const yT = Y0 + (YTOP - Y0) * f;
      let lo = 0, hi = TOTAL;
      for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (pointAt(mid).y > yT) lo = mid; else hi = mid; }
      sTarget = f >= 1 ? TOTAL : f <= 0 ? 0 : hi;
      if (instant) { sCur = sTarget; snap(); }
    },
    // Where on screen (0..1) the climber's feet should sit: fy from the top, fx from the left
    setFocus(fy, fx = .5) { focus = Math.max(.12, Math.min(.8, fy)); focusX = fx; },
    setRuler(on) { showRuler = !!on; },
    // Celebrate a correct answer: sparks from the climber; fireworks for the rarest answers
    cheer(tier) {
      cheerT = 70;
      const p = pointAt(sTarget), cols = ["#FFC627", "#8C1D40", "#fff6e3", "#ffd75e", "#ff7a2f"];
      for (let i = 0; i < 12 + tier * 9; i++) { const a = Math.random() * Math.PI * 2, v = .5 + Math.random() * 1.7; parts.push({ x: p.x, y: p.y - 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.3, c: cols[i % cols.length], life: 40 + Math.random() * 30, s: 1 }); }
      if (tier >= 4) {
        const n = tier >= 5 ? 6 : 3;
        for (let i = 0; i < n; i++) fireworks.push({ x: p.x - 80 + Math.random() * 160, y0: p.y + 30, up: 28 + Math.floor(Math.random() * 22) + i * 5, t: -i * 11,
          c: i % 3 === 0 ? ["#FFC627", "#fff2b8"] : i % 3 === 1 ? ["#ff3d7f", "#FFC627", "#fff6e3"] : ["#ff7a2f", "#FFC627", "#8C1D40"] });
      }
      if (tier >= 5) for (let i = 0; i < 60; i++) parts.push({ x: cam.x - W / 2 + Math.random() * W, y: cam.y - H / 2 - Math.random() * 40, vx: (Math.random() - .5) * .3, vy: .4 + Math.random() * .6, c: i % 2 ? "#FFC627" : "#8C1D40", life: 160, s: 1, g: .004 });
    },
  };
})();
