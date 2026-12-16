/* ELLA Pond — "water" beat, 17.0–30.0s. Pure 2D canvas, no external assets.
   Style matches video/nightwatch.html: flat vector, soft gradients, thin light strokes. */
(function () {
  'use strict';

  // ---------- helpers (same vocabulary as nightwatch.html) ----------
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const seg = (t, a, b) => smooth((t - a) / (b - a));
  function mulberry(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  // ---------- fixed geometry (authored at 1600x900) ----------
  const W = 1600, H = 900;
  const HORIZON = 322;
  const MOON = { x: 1050, y: 142, r: 20 };
  const POLE = { x: 744, w: 32, top: 84 };
  const S_HIGH = 512;       // waterline on the pole at 17s
  const S_LOW = 584;        // lowest point (~21.4s)
  const S_END = 540;        // where it stops when the pump dies
  const OUT = { x: 462, y: 714 };  // pipe mouth / ripple centre
  const ISLE = { left: 344, right: 516, top: 548 };

  function waterY(t) {
    if (t <= 17.2) return S_HIGH;
    if (t < 21.4) return lerp(S_HIGH, S_LOW, seg(t, 17.2, 21.35));
    if (t < 21.58) return S_LOW;
    if (t < 24.0) return lerp(S_LOW, S_END, seg(t, 21.60, 23.95));
    return S_END;
  }
  // 0 = pump off, 1 = pump running (soft ramps both ends)
  function pumpAmt(t) {
    return seg(t, 21.55, 22.25) * (1 - seg(t, 24.0, 24.75));
  }

  // ---------- deterministic texture seeds ----------
  const STARS = (() => { const r = mulberry(204); const a = []; for (let i = 0; i < 70; i++) a.push({ x: r() * W, y: 18 + r() * 236, s: 0.7 + r() * 1.4, a: 0.10 + r() * 0.45 }); return a; })();
  const BANDS = (() => { const r = mulberry(77); const a = []; for (let i = 0; i < 30; i++) a.push({ x: r() * W, y: 344 + r() * 520, w: 70 + r() * 340, a: 0.010 + r() * 0.026, p: r() * 6.28 }); return a; })();
  const BUB = (() => { const r = mulberry(913); const a = []; for (let i = 0; i < 16; i++) a.push({ x: (r() - 0.5) * 34, r: 1.7 + r() * 2.6, sp: 0.62 + r() * 0.55, ph: r(), drift: (r() - 0.5) * 16 }); return a; })();
  const FOAM = (() => { const r = mulberry(155); const a = []; for (let i = 0; i < 22; i++) a.push({ x: (r() - 0.5) * 66, y: (r() - 0.5) * 15, r: 0.8 + r() * 1.8, a: 0.14 + r() * 0.32 }); return a; })();

  // ---------- sky ----------
  function drawSky(ctx, t) {
    let g = ctx.createLinearGradient(0, 0, 0, 380);
    g.addColorStop(0, '#020a0d');
    g.addColorStop(0.40, '#041316');
    g.addColorStop(0.72, '#061f1e');
    g.addColorStop(1, '#0a2c29');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 400);

    // stars, barely there
    ctx.save();
    for (const s of STARS) {
      ctx.globalAlpha = s.a * (0.7 + 0.3 * Math.sin(t * 0.7 + s.x));
      ctx.fillStyle = '#d8efe9';
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }
    ctx.restore();

    // moon bloom + disc
    const mx = MOON.x + t * 0.6, my = MOON.y;
    let rg = ctx.createRadialGradient(mx, my, 4, mx, my, 300);
    rg.addColorStop(0, 'rgba(212,240,233,0.26)');
    rg.addColorStop(0.20, 'rgba(186,226,219,0.10)');
    rg.addColorStop(0.55, 'rgba(150,205,198,0.035)');
    rg.addColorStop(1, 'rgba(150,205,198,0)');
    ctx.fillStyle = rg; ctx.fillRect(mx - 310, my - 310, 620, 620);
    ctx.fillStyle = 'rgba(236,250,244,0.86)';
    ctx.beginPath(); ctx.arc(mx, my, MOON.r, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(176,212,206,0.30)';
    ctx.beginPath(); ctx.arc(mx - 6, my - 5, 5.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 7, my + 6, 3.8, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 3, my - 9, 2.4, 0, 7); ctx.fill();

    // far treeline, two soft layers
    const rnd = mulberry(311);
    ctx.fillStyle = 'rgba(3,17,20,0.75)';
    ctx.beginPath(); ctx.moveTo(0, HORIZON - 6); let x = 0;
    while (x < W) {
      const w = 22 + rnd() * 58, hh = 6 + rnd() * 22;
      ctx.quadraticCurveTo(x + w * 0.5, HORIZON - 6 - hh, x + w, HORIZON - 6);
      x += w;
    }
    ctx.lineTo(W, HORIZON + 8); ctx.lineTo(0, HORIZON + 8); ctx.closePath(); ctx.fill();

    const rnd2 = mulberry(47);
    ctx.fillStyle = '#03161a';
    ctx.beginPath(); ctx.moveTo(0, HORIZON + 4); x = 0;
    while (x < W) {
      const w = 26 + rnd2() * 66, hh = 10 + rnd2() * 34;
      ctx.quadraticCurveTo(x + w * 0.5, HORIZON + 4 - hh, x + w, HORIZON + 4);
      x += w;
    }
    ctx.lineTo(W, HORIZON + 16); ctx.lineTo(0, HORIZON + 16); ctx.closePath(); ctx.fill();

    // thin lit edge where the bank meets the water
    const eg = ctx.createLinearGradient(0, HORIZON + 2, 0, HORIZON + 22);
    eg.addColorStop(0, 'rgba(120,200,186,0.13)');
    eg.addColorStop(1, 'rgba(120,200,186,0)');
    ctx.fillStyle = eg; ctx.fillRect(0, HORIZON + 2, W, 20);
  }

  // ---------- water ----------
  function drawWater(ctx, t) {
    let g = ctx.createLinearGradient(0, HORIZON, 0, H);
    g.addColorStop(0, '#155e57');
    g.addColorStop(0.10, '#10463f');
    g.addColorStop(0.30, '#0d3833');
    g.addColorStop(0.58, '#0a2a27');
    g.addColorStop(1, '#061716');
    ctx.fillStyle = g; ctx.fillRect(0, HORIZON, W, H - HORIZON);

    // still-surface bands
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of BANDS) {
      const dx = Math.sin(t * 0.16 + b.p) * 6;
      ctx.fillStyle = `rgba(150,220,208,${b.a})`;
      ctx.fillRect(b.x + dx, b.y, b.w, 1.6);
    }
    ctx.restore();

    // faint moon path
    const mx = MOON.x + t * 0.6;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.filter = 'blur(1.4px)';
    const rnd = mulberry(19);
    for (let i = 0; i < 40; i++) {
      const y = 332 + i * 13;
      const k = i / 40;
      const half = (58 * (1 - k * 0.4)) * (0.55 + rnd() * 0.8);
      const px = mx + Math.sin(t * 0.38 + i * 1.27) * (4 + k * 14) + (rnd() - 0.5) * 26;
      ctx.fillStyle = `rgba(206,238,230,${0.055 * (1 - k) * (1 - k) + 0.006})`;
      ctx.fillRect(px - half, y, half * 2, 2.0);
    }
    ctx.restore();

    // distant water sheen at the horizon
    const sg = ctx.createLinearGradient(0, HORIZON, 0, HORIZON + 90);
    sg.addColorStop(0, 'rgba(190,230,220,0.09)');
    sg.addColorStop(1, 'rgba(190,230,220,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, HORIZON, W, 90);
  }

  // ---------- marker pole ----------
  function drawPole(ctx, t) {
    const wy = waterY(t);
    const x = POLE.x, w = POLE.w, top = POLE.top;
    const bottom = wy + 96;

    // soft dark reflection on the water below the pole
    ctx.save();
    ctx.globalAlpha = 0.20;
    const refg = ctx.createLinearGradient(0, wy, 0, wy + 190);
    refg.addColorStop(0, 'rgba(4,14,13,0.55)');
    refg.addColorStop(1, 'rgba(4,14,13,0)');
    ctx.fillStyle = refg;
    ctx.fillRect(x - 6, wy, w + 12, 190);
    ctx.restore();

    ctx.save();
    ctx.beginPath(); ctx.rect(x - 2, top - 12, w + 4, bottom - top + 12); ctx.clip();

    // body
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#4a3f31');
    g.addColorStop(0.16, '#3b3226');
    g.addColorStop(0.72, '#30281f');
    g.addColorStop(0.94, '#413628');
    g.addColorStop(1, '#4c4031');
    ctx.fillStyle = g; ctx.fillRect(x, top, w, bottom - top);

    // wood grain
    ctx.strokeStyle = 'rgba(16,12,9,0.30)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      const gx = x + 5 + i * 7;
      ctx.beginPath(); ctx.moveTo(gx, top);
      ctx.bezierCurveTo(gx + 2, top + 180, gx - 1, top + 360, gx + 1, bottom); ctx.stroke();
    }
    // moon-side rim (moon sits frame-right)
    ctx.fillStyle = 'rgba(214,238,230,0.13)'; ctx.fillRect(x + w - 5, top, 5, bottom - top);
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(x, top, 4, bottom - top);

    // dry cap edge
    ctx.fillStyle = '#574a39'; ctx.fillRect(x, top - 4, w, 7);
    ctx.fillStyle = 'rgba(220,240,232,0.16)'; ctx.fillRect(x, top - 4, w, 1.6);

    // etched level marks
    ctx.save();
    ctx.strokeStyle = 'rgba(214,234,226,0.20)'; ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const my = 152 + i * 42;
      const long = (i % 3 === 0);
      const mw = long ? 18 : 11;
      ctx.beginPath(); ctx.moveTo(x + w - 4 - mw, my); ctx.lineTo(x + w - 4, my); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(214,234,226,0.30)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 2, S_HIGH); ctx.lineTo(x + w - 2, S_HIGH); ctx.stroke();
    // low-water threshold mark glowing warm amber when water drops near S_LOW
    const lowWarn = seg(wy, S_HIGH + 20, S_LOW - 6);
    if (lowWarn > 0.02) {
      ctx.strokeStyle = `rgba(255,140,75,${0.35 + 0.55 * lowWarn})`; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(x + 1, S_LOW); ctx.lineTo(x + w - 1, S_LOW); ctx.stroke();
    }
    ctx.restore();

    // wet band left behind by the falling water (S_HIGH down to the live surface)
    if (wy > S_HIGH + 0.5) {
      const wg = ctx.createLinearGradient(0, S_HIGH, 0, wy);
      wg.addColorStop(0, 'rgba(5,16,14,0.16)');
      wg.addColorStop(0.55, 'rgba(5,16,14,0.38)');
      wg.addColorStop(1, 'rgba(3,12,11,0.60)');
      ctx.fillStyle = wg;
      ctx.fillRect(x, S_HIGH, w, wy - S_HIGH);
      // damp sheen just above the waterline
      const sh = ctx.createLinearGradient(0, wy - 16, 0, wy);
      sh.addColorStop(0, 'rgba(170,222,210,0)');
      sh.addColorStop(1, 'rgba(170,222,210,0.16)');
      ctx.fillStyle = sh; ctx.fillRect(x + 3, wy - 16, w - 6, 16);
      // dark stain line at the old high-water mark
      ctx.fillStyle = 'rgba(4,12,11,0.34)'; ctx.fillRect(x, S_HIGH - 2, w, 3);
      ctx.fillStyle = 'rgba(190,225,214,0.10)'; ctx.fillRect(x, S_HIGH - 3, w, 1);
    }

    // submerged part fades into the pond
    const sg = ctx.createLinearGradient(0, wy, 0, wy + 84);
    sg.addColorStop(0, 'rgba(10,38,35,0.42)');
    sg.addColorStop(0.30, 'rgba(9,31,29,0.86)');
    sg.addColorStop(1, 'rgba(7,25,24,1)');
    ctx.fillStyle = sg; ctx.fillRect(x, wy, w, 96);
    ctx.restore();

    // waterline contact
    ctx.save();
    ctx.strokeStyle = 'rgba(178,236,222,0.38)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x - 2, wy); ctx.lineTo(x + w + 2, wy); ctx.stroke();
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = 'rgba(178,236,222,1)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(x + w / 2, wy + 1.5, w * 0.95, 5.5, 0, 0, 7); ctx.stroke();
    ctx.restore();

    // rings around the pole while the water is climbing: shows level movement
    const rising = seg(t, 21.62, 22.2) * (1 - seg(t, 23.4, 24.2));
    if (rising > 0.01) {
      for (let i = 0; i < 3; i++) {
        const ph = ((t - 21.62) * 0.55 + i / 3) % 1;
        if (ph < 0) continue;
        ctx.strokeStyle = `rgba(170,232,218,${0.16 * (1 - ph) * rising})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(x + w / 2, wy + 1.5, w * (0.9 + ph * 1.5), 5 + ph * 7, 0, 0, 7); ctx.stroke();
      }
    }
  }

  // ---------- reed island (bases get exposed as the level drops) ----------
  function drawIsle(ctx, t) {
    const wy = waterY(t);
    const mudY = 596 + (wy - S_HIGH) * 0.66;      // shoreline against the bar
    const cx = (ISLE.left + ISLE.right) / 2;

    // reflection of the bar
    ctx.save();
    ctx.globalAlpha = 0.22;
    const rg = ctx.createLinearGradient(0, mudY, 0, mudY + 64);
    rg.addColorStop(0, 'rgba(3,12,11,0.7)'); rg.addColorStop(1, 'rgba(3,12,11,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.ellipse(cx, mudY + 8, 98, 30, 0, 0, 7); ctx.fill();
    ctx.restore();

    // mud + grass mound, bottom edge follows the waterline
    ctx.beginPath();
    ctx.moveTo(ISLE.left + 6, ISLE.top + 16);
    ctx.bezierCurveTo(ISLE.left - 16, 572, ISLE.left - 4, mudY - 22, ISLE.left + 24, mudY - 4);
    ctx.bezierCurveTo(ISLE.left + 58, mudY + 16, ISLE.right - 52, mudY + 14, ISLE.right - 18, mudY - 2);
    ctx.bezierCurveTo(ISLE.right + 12, mudY - 22, ISLE.right + 2, 566, ISLE.right - 10, ISLE.top + 14);
    ctx.bezierCurveTo(cx + 40, ISLE.top - 4, cx - 40, ISLE.top - 2, ISLE.left + 6, ISLE.top + 16);
    ctx.closePath();
    const mg = ctx.createLinearGradient(0, ISLE.top - 4, 0, mudY + 12);
    mg.addColorStop(0, '#0d2119');
    mg.addColorStop(0.42, '#0a1a15');
    mg.addColorStop(0.82, '#071410');
    mg.addColorStop(1, '#040f0d');
    ctx.fillStyle = mg; ctx.fill();

    // dry crown catches a little moon
    ctx.fillStyle = 'rgba(120,170,150,0.10)';
    ctx.beginPath(); ctx.ellipse(cx, ISLE.top + 2, 62, 9, 0, 0, 7); ctx.fill();
    // wetter, darker mud near the live edge
    ctx.save();
    ctx.beginPath(); ctx.rect(0, mudY - 26, W, 60); ctx.clip();
    ctx.fillStyle = 'rgba(3,12,11,0.34)';
    ctx.beginPath(); ctx.ellipse(cx, mudY - 2, 86, 22, 0, 0, 7); ctx.fill();
    ctx.restore();
    // old waterline stain on the bar
    ctx.strokeStyle = 'rgba(160,205,192,0.13)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(ISLE.left + 20, 596); ctx.lineTo(ISLE.right - 18, 596); ctx.stroke();

    // water edge line
    ctx.strokeStyle = 'rgba(158,224,208,0.26)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ISLE.left + 24, mudY - 4);
    ctx.bezierCurveTo(ISLE.left + 58, mudY + 16, ISLE.right - 52, mudY + 14, ISLE.right - 18, mudY - 2);
    ctx.stroke();

    // short reed stubs revealed below the old line
    const stubs = [[382, 566, 44, -14], [404, 578, 34, 8], [432, 588, 40, -10], [472, 576, 30, 12]];
    for (const [sx, sy, sh, lean] of stubs) {
      const k = clamp01((mudY - sy - 4) / 12);
      if (k <= 0.02) continue;
      ctx.save(); ctx.globalAlpha = k * 0.95;
      ctx.fillStyle = 'rgba(6,22,17,0.95)';
      ctx.beginPath();
      ctx.moveTo(sx - 3, sy + 6);
      ctx.quadraticCurveTo(sx + lean * 0.3, sy - sh * 0.55, sx + lean, sy - sh);
      ctx.quadraticCurveTo(sx + lean * 0.2 + 3, sy - sh * 0.5, sx + 3, sy + 6);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // reed clump on the crown
    const rnd = mulberry(521);
    for (let i = 0; i < 15; i++) {
      const bx = ISLE.left + 22 + rnd() * (ISLE.right - ISLE.left - 40);
      const by = ISLE.top + 6 + rnd() * 16;
      const bh = 92 + rnd() * 96;
      const lean = -34 + rnd() * 68;
      const bw = 3.6 + rnd() * 3.4;
      const sway = Math.sin(t * 0.42 + i * 1.9) * 1.4;
      ctx.fillStyle = 'rgba(5,20,16,0.96)';
      ctx.beginPath();
      ctx.moveTo(bx - bw / 2, by);
      ctx.quadraticCurveTo(bx + lean * 0.22 + sway, by - bh * 0.6, bx + lean + sway * 1.6, by - bh);
      ctx.quadraticCurveTo(bx + lean * 0.26 + bw * 0.3 + sway, by - bh * 0.5, bx + bw / 2, by);
      ctx.closePath(); ctx.fill();
    }
    // a lit edge on two blades
    ctx.strokeStyle = 'rgba(96,158,140,0.20)'; ctx.lineWidth = 1.3;
    for (let i = 0; i < 3; i++) {
      const bx = 372 + i * 38, by = ISLE.top + 10;
      ctx.beginPath(); ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + 14, by - 76, bx + 26, by - 132); ctx.stroke();
    }
  }

  // ---------- near bank, pipe ----------
  function bankPath(ctx) {
    ctx.beginPath();
    ctx.moveTo(-40, 520);
    ctx.bezierCurveTo(120, 556, 226, 610, 312, 680);
    ctx.bezierCurveTo(372, 730, 418, 800, 448, 932);
    ctx.lineTo(-40, 932);
    ctx.closePath();
  }
  function drawBank(ctx, t) {
    const wy = waterY(t);
    const mud = (wy - S_HIGH) * 0.30;

    // submerged apron
    ctx.save();
    const ag = ctx.createLinearGradient(0, 600, 0, 800);
    ag.addColorStop(0, 'rgba(6,26,22,0.55)');
    ag.addColorStop(1, 'rgba(5,20,18,0)');
    ctx.fillStyle = ag; ctx.fillRect(0, 600, 520, 210);
    ctx.restore();

    bankPath(ctx);
    const bg = ctx.createLinearGradient(0, 560, 260, 900);
    bg.addColorStop(0, '#0b1c15');
    bg.addColorStop(0.42, '#071510');
    bg.addColorStop(1, '#040d0a');
    ctx.fillStyle = bg; ctx.fill();

    // wet lip + newly exposed damp band
    ctx.save();
    ctx.beginPath(); ctx.moveTo(-40, 520); ctx.bezierCurveTo(120, 556, 226, 610, 312, 680); ctx.bezierCurveTo(372, 730, 418, 800, 448, 932);
    ctx.strokeStyle = 'rgba(150,205,190,0.16)'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.restore();
    if (mud > 1) {
      ctx.save(); bankPath(ctx); ctx.clip();
      ctx.strokeStyle = 'rgba(6,18,15,0.55)'; ctx.lineWidth = mud * 2 + 8;
      ctx.beginPath(); ctx.moveTo(-40, 520); ctx.bezierCurveTo(120, 556, 226, 610, 312, 680); ctx.bezierCurveTo(372, 730, 418, 800, 448, 932); ctx.stroke();
      ctx.restore();
    }

    // a few stones and tufts for scale
    const rnd = mulberry(808);
    for (let i = 0; i < 7; i++) {
      const sx = 20 + rnd() * 300, sy = 650 + rnd() * 230;
      const srx = 10 + rnd() * 26, sry = 4 + rnd() * 9;
      ctx.fillStyle = `rgba(4,14,11,${0.35 + rnd() * 0.3})`;
      ctx.beginPath(); ctx.ellipse(sx, sy, srx, sry, rnd() * 0.4, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(140,180,166,0.07)';
      ctx.beginPath(); ctx.ellipse(sx - 2, sy - 2, srx * 0.6, sry * 0.5, 0, 0, 7); ctx.fill();
    }

    // reeds on the bank
    for (let i = 0; i < 22; i++) {
      const u = rnd();
      const bx = 8 + u * 330;
      const by = 590 + u * 230 + rnd() * 26;
      const bh = 100 + rnd() * 190;
      const lean = -44 + rnd() * 90;
      const bw = 4 + rnd() * 5;
      const sway = Math.sin(t * 0.36 + i * 1.37) * 1.8;
      ctx.fillStyle = `rgba(4,17,13,${0.88 + rnd() * 0.1})`;
      ctx.beginPath();
      ctx.moveTo(bx - bw / 2, by);
      ctx.quadraticCurveTo(bx + lean * 0.22 + sway, by - bh * 0.62, bx + lean + sway * 1.7, by - bh);
      ctx.quadraticCurveTo(bx + lean * 0.3 + bw * 0.3 + sway, by - bh * 0.5, bx + bw / 2, by);
      ctx.closePath(); ctx.fill();
    }

    // ---- plain outlet pipe ----
    const ax = 306, ay = 752, bx = OUT.x, by = OUT.y;
    const ang = Math.atan2(by - ay, bx - ax);
    ctx.save();
    ctx.translate(0, 0);
    // shadow on the bank
    ctx.strokeStyle = 'rgba(0,0,0,0.34)'; ctx.lineWidth = 34; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ax + 6, ay + 12); ctx.lineTo(bx + 6, by + 12); ctx.stroke();
    // sod mound where it enters the bank
    ctx.fillStyle = '#071410';
    ctx.beginPath(); ctx.ellipse(ax + 18, ay + 6, 58, 26, -0.18, 0, 7); ctx.fill();

    ctx.strokeStyle = 'rgba(6,12,11,0.9)'; ctx.lineWidth = 36; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    const pg = ctx.createLinearGradient(0, ay - 18, 0, ay + 18);
    pg.addColorStop(0, '#3c4a46');
    pg.addColorStop(0.35, '#28352f');
    pg.addColorStop(1, '#141f1c');
    ctx.strokeStyle = pg; ctx.lineWidth = 31;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    // top rim light
    ctx.strokeStyle = 'rgba(196,222,212,0.16)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(ax + 16, ay - 10); ctx.lineTo(bx - 10, by - 9.5); ctx.stroke();
    // one collar
    const cxx = lerp(ax, bx, 0.55), cyy = lerp(ay, by, 0.55);
    ctx.save(); ctx.translate(cxx, cyy); ctx.rotate(ang);
    ctx.fillStyle = '#26332f'; ctx.fillRect(-5, -15, 10, 30);
    ctx.fillStyle = 'rgba(190,216,206,0.12)'; ctx.fillRect(-5, -15, 10, 2.4);
    ctx.restore();

    // mouth
    ctx.save(); ctx.translate(bx, by); ctx.rotate(ang);
    ctx.fillStyle = '#22302c';
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 15, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#020a09';
    ctx.beginPath(); ctx.ellipse(1.5, 0, 5.5, 12, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(180,210,200,0.20)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 15, 0, 0, 7); ctx.stroke();
    ctx.restore();

    // contact waterline at the mouth
    ctx.strokeStyle = 'rgba(170,230,216,0.22)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(bx + 4, by + 9, 20, 5, 0, 0, 7); ctx.stroke();
    ctx.restore();
  }

  // ---------- outlet: single click, steady pump rings, bubble column ----------
  function drawOutlet(ctx, t) {
    const amt = pumpAmt(t);
    const cx = OUT.x + 4, cy = OUT.y + 8;

    // one soft click ring when the pump is asked to run
    {
      const ph = (t - 21.40) / 2.0;
      if (ph > 0 && ph < 1) {
        const rx = 42 + ph * 210;
        ctx.strokeStyle = `rgba(176,236,222,${0.30 * (1 - ph) * (1 - ph)})`;
        ctx.lineWidth = 1.9;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, 4 + rx * 0.10, 0, 0, 7); ctx.stroke();
      }
    }

    // steady rings while running; they fade together when the pump dies
    if (t >= 21.55) {
      const stopFade = 1 - seg(t, 24.0, 25.05);
      for (let i = 0; i < 6; i++) {
        const ph = (((t - 21.55) * 0.62) + i / 6) % 1;
        const rx = 46 + ph * 196;
        const a = Math.pow(1 - ph, 1.7) * 0.26 * stopFade * (0.5 + 0.5 * amt);
        if (a <= 0.002) continue;
        ctx.strokeStyle = `rgba(170,234,219,${a})`;
        ctx.lineWidth = 1.7;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, 4 + rx * 0.10, 0, 0, 7); ctx.stroke();
        ctx.strokeStyle = `rgba(224,255,246,${a * 0.5})`;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx - 2.4, 3.4 + rx * 0.10, 0, 0, 7); ctx.stroke();
      }
    }

    // foam line at the mouth
    if (amt > 0.02) {
      ctx.save();
      for (const f of FOAM) {
        const wob = Math.sin(t * 2.2 + f.x) * 1.6;
        ctx.fillStyle = `rgba(216,250,242,${f.a * amt})`;
        ctx.beginPath(); ctx.arc(cx + f.x + wob, cy + f.y * 0.5, f.r, 0, 7); ctx.fill();
      }
      ctx.restore();
    }

    // bubble column rising off the mouth
    if (amt > 0.01) {
      ctx.save();
      for (const b of BUB) {
        const ph = (t * b.sp + b.ph) % 1;
        const by = cy - 6 - ph * 52;
        const bx = cx + b.x + Math.sin(t * 1.6 + b.ph * 12) * 3 + ph * b.drift;
        const r = b.r * (0.8 + ph * 0.35);
        const a = amt * (1 - ph) * 0.85;
        if (a <= 0.01) continue;
        ctx.fillStyle = `rgba(186,244,230,${a * 0.30})`;
        ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill();
        ctx.strokeStyle = `rgba(224,255,247,${a * 0.75})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.stroke();
        ctx.fillStyle = `rgba(244,255,252,${a * 0.9})`;
        ctx.beginPath(); ctx.arc(bx - r * 0.3, by - r * 0.35, r * 0.28, 0, 7); ctx.fill();
      }
      // a glint where the water is disturbed
      ctx.fillStyle = `rgba(110,245,220,${0.22 * amt})`;
      ctx.beginPath(); ctx.ellipse(cx, cy, 58, 11, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = `rgba(200,255,244,${0.36 * amt})`; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(cx, cy, 34 + Math.sin(t * 9) * 4, 6.5, 0, 0, 7); ctx.stroke();
      ctx.restore();
    }
  }

  // ---------- atmosphere over the scene ----------
  function drawAir(ctx, t) {
    // low haze resting on the far water
    const hg = ctx.createLinearGradient(0, HORIZON - 10, 0, HORIZON + 130);
    hg.addColorStop(0, 'rgba(150,205,196,0.055)');
    hg.addColorStop(1, 'rgba(150,205,196,0)');
    ctx.fillStyle = hg; ctx.fillRect(0, HORIZON - 10, W, 140);

    // vignette
    const vg = ctx.createRadialGradient(800, 430, 300, 800, 460, 1060);
    vg.addColorStop(0.5, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.44)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    // top scrim so the notification cards sit on a calm field
    const tg = ctx.createLinearGradient(0, 0, 0, 320);
    tg.addColorStop(0, 'rgba(2,9,9,0.34)');
    tg.addColorStop(1, 'rgba(2,9,9,0)');
    ctx.fillStyle = tg; ctx.fillRect(0, 0, W, 320);
  }

  // ---------- notification cards ----------
  function bubbleGlyph(ctx, cx, cy, col) {
    ctx.save();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(cx - 6.5, cy + 8.5, 3.1, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 1, cy + 1.5, 5.0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 8, cy - 7.5, 7.0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.beginPath(); ctx.arc(cx + 8 - 2.3, cy - 7.5 - 2.6, 1.7, 0, 7); ctx.fill();
    ctx.restore();
  }

  function drawCard(ctx, t, o) {
    const e = seg(t, o.t0, o.t0 + 0.62);
    if (e <= 0.002) return;
    const x = o.x + (1 - e) * 116;
    const y = o.y - (1 - e) * 24;
    const w = o.w, h = o.h;

    ctx.save();
    ctx.globalAlpha = e;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.42)';
    ctx.shadowBlur = 26; ctx.shadowOffsetY = 12;
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, 'rgba(11,27,25,0.94)');
    g.addColorStop(1, 'rgba(7,18,17,0.93)');
    ctx.fillStyle = g; rr(ctx, x, y, w, h, 22); ctx.fill();
    ctx.restore();

    ctx.strokeStyle = o.border; ctx.lineWidth = 1.2;
    rr(ctx, x + 0.6, y + 0.6, w - 1.2, h - 1.2, 21.4); ctx.stroke();
    // inner top catch light
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 24, y + 1.4); ctx.lineTo(x + w - 24, y + 1.4); ctx.stroke();

    // icon disc
    const ccx = x + 52, ccy = y + 60;
    ctx.strokeStyle = o.accentSoft; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(ccx, ccy, 31, 0, 7); ctx.stroke();
    ctx.fillStyle = o.accent;
    ctx.beginPath(); ctx.arc(ccx, ccy, 26, 0, 7); ctx.fill();
    bubbleGlyph(ctx, ccx, ccy, '#06231f');

    // copy
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#eafffa';
    ctx.font = '700 23px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(o.title, x + 98, y + 56);
    ctx.fillStyle = o.subColor;
    ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(o.sub, x + 98, y + 86);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(169,193,194,0.62)';
    ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(o.stamp, x + w - 24, y + 36);
    ctx.restore();
  }

  function drawCards(ctx, t) {
    drawCard(ctx, t, {
      x: 1128, y: 96, w: 430, h: 132, t0: 21.90,
      accent: '#2ee6c8', accentSoft: 'rgba(46,230,200,0.22)',
      border: 'rgba(46,230,200,0.35)',
      title: 'Water low', sub: 'Pump on', stamp: '2:51 AM',
      subColor: '#a9c1c2'
    });
    drawCard(ctx, t, {
      x: 1128, y: 114, w: 430, h: 132, t0: 24.60,
      accent: '#ffb35c', accentSoft: 'rgba(255,179,92,0.22)',
      border: 'rgba(255,179,92,0.38)',
      title: 'Pump stopped', sub: 'Check it', stamp: '2:58 AM',
      subColor: '#cdbfae'
    });
  }

  // ---------- full frame ----------
  function paint(ctx, rawT) {
    const t = Math.max(16.4, Math.min(30.4, rawT));

    ctx.save();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#020a0c'; ctx.fillRect(0, 0, W, H);
    ctx.restore();

    ctx.save();
    // camera: starts slightly tight, settles a touch wider by the hold
    const cam = 1.075 - 0.075 * seg(t, 16.8, 26.4);
    ctx.translate(800 + (1 - seg(t, 16.8, 26.0)) * 6, 450);
    ctx.scale(cam, cam);
    ctx.translate(-800, -450);

    // paint past the frame so the camera scale never reveals an edge
    ctx.save();
    ctx.beginPath(); ctx.rect(-90, -90, W + 180, H + 180); ctx.clip();

    drawSky(ctx, t);
    drawWater(ctx, t);
    drawPole(ctx, t);
    drawOutlet(ctx, t);
    drawIsle(ctx, t);
    drawBank(ctx, t);
    drawAir(ctx, t);

    ctx.restore();
    ctx.restore();

    drawCards(ctx, t);

    // thin frame settle, keeps the last hold from feeling like a freeze-frame
    if (rawT < 16.9 || rawT > 30.1) {
      const k = rawT < 16.9 ? 1 - seg(rawT, 16.4, 16.9) : seg(rawT, 30.1, 30.4);
      ctx.fillStyle = `rgba(2,9,9,${0.85 * k})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  window.drawWaterBeat = function (ctx, t, w, h) {
    const sx = (w || W) / W, sy = (h || H) / H;
    ctx.save();
    if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    paint(ctx, t);
    ctx.restore();
  };
})();

