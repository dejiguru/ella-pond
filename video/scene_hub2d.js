// Shared 2D hub, traced to the real CAD body so every flat scene matches the 3D:
// near-square rounded shell, large flush mint front panel, three tiny status LEDs,
// filled teal sensor ring low-left, two top mount tabs, small camera lens, backplate.
window.drawHub2D = function (c, x, y, w, h, o) {
  o = o || {};
  const led = o.led || '#2ee6c8';
  const cable = o.cable !== false;
  const glow = o.glow === true;
  const r = Math.min(w, h) * 0.26;
  const px = Math.max(1, w * 0.006);
  const R = (rx, ry, rw, rh, rr) => {
    rr = Math.min(rr, rw / 2, rh / 2);
    c.beginPath();
    c.moveTo(rx + rr, ry);
    c.arcTo(rx + rw, ry, rx + rw, ry + rh, rr);
    c.arcTo(rx + rw, ry + rh, rx, ry + rh, rr);
    c.arcTo(rx, ry + rh, rx, ry, rr);
    c.arcTo(rx, ry, rx + rw, ry, rr);
    c.closePath();
  };

  // soft contact shadow, no hard frame (the CAD backplate is almost hidden)
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = w * 0.10; c.shadowOffsetY = h * 0.03;
  c.fillStyle = '#1a2421';
  R(x - w * 0.035, y - h * 0.035, w * 1.07, h * 1.07, r * 1.02); c.fill();
  c.restore();

  // mount tabs on the top edge
  const tw = w * 0.10, th = h * 0.085;
  c.fillStyle = '#eef1e8';
  R(x + w * 0.21, y - th * 0.75, tw, th, tw * 0.30); c.fill();
  R(x + w * 0.69, y - th * 0.75, tw, th, tw * 0.30); c.fill();
  c.fillStyle = '#121b19';
  c.beginPath(); c.arc(x + w * 0.21 + tw / 2, y - th * 0.28, tw * 0.16, 0, 7); c.fill();
  c.beginPath(); c.arc(x + w * 0.69 + tw / 2, y - th * 0.28, tw * 0.16, 0, 7); c.fill();

  // shell
  let g = c.createLinearGradient(x, y, x + w * 0.6, y + h);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.42, '#fafbf4');
  g.addColorStop(0.78, '#e9ecdf');
  g.addColorStop(1, '#d5dacd');
  c.fillStyle = g;
  R(x, y, w, h, r); c.fill();
  c.strokeStyle = 'rgba(112,120,104,0.22)'; c.lineWidth = px;
  R(x, y, w, h, r); c.stroke();

  // large front panel, flush, mint
  const fx = x + w * 0.065, fy = y + h * 0.295;
  const fw = w * 0.87, fh = h * 0.635, fr = Math.min(fw, fh) * 0.20;
  g = c.createLinearGradient(fx, fy, fx + fw * 0.4, fy + fh);
  g.addColorStop(0, '#d9f0e9');
  g.addColorStop(0.40, '#cbe9e1');
  g.addColorStop(1, '#b4dcd2');
  c.fillStyle = g;
  R(fx, fy, fw, fh, fr); c.fill();
  // inner top shadow, inner bottom light
  c.save(); R(fx, fy, fw, fh, fr); c.clip();
  let sg = c.createLinearGradient(0, fy, 0, fy + fh * 0.22);
  sg.addColorStop(0, 'rgba(120,160,150,0.28)'); sg.addColorStop(1, 'rgba(120,160,150,0)');
  c.fillStyle = sg; c.fillRect(fx, fy, fw, fh * 0.22);
  sg = c.createLinearGradient(0, fy + fh * 0.80, 0, fy + fh);
  sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(255,255,255,0.35)');
  c.fillStyle = sg; c.fillRect(fx, fy + fh * 0.80, fw, fh * 0.20);
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = px;
  R(fx, fy, fw, fh, fr); c.stroke();

  // camera: small dark port at the bottom centre of the panel (as on the CAD body)
  const cw = w * 0.055, chh = h * 0.030;
  const ccx = x + w * 0.50, ccy = y + h * 0.905;
  c.fillStyle = '#0d1a18';
  R(ccx - cw, ccy - chh, cw * 2, chh * 2, chh * 0.9); c.fill();
  c.strokeStyle = 'rgba(160,220,210,0.28)'; c.lineWidth = px;
  R(ccx - cw, ccy - chh, cw * 2, chh * 2, chh * 0.9); c.stroke();

  // three status LEDs, tiny, centred near the top of the panel
  const lr = Math.max(1.5, w * 0.022);
  const ly = fy + fh * 0.10;
  const lcx = x + w * 0.5;
  const colours = ['rgba(46,230,200,0.95)', 'rgba(224,162,58,0.85)', 'rgba(224,86,58,0.85)'];
  for (let i = -1; i <= 1; i++) {
    const cx = lcx + i * lr * 4.4;
    const on = (i === 0);
    if (on && glow) {
      const gg = c.createRadialGradient(cx, ly, lr * 0.3, cx, ly, lr * 10);
      gg.addColorStop(0, 'rgba(120,240,215,0.32)');
      gg.addColorStop(1, 'rgba(120,240,215,0)');
      c.fillStyle = gg; c.fillRect(cx - lr * 10, ly - lr * 10, lr * 20, lr * 20);
    }
    c.fillStyle = on ? led : colours[i + 1];
    c.globalAlpha = on ? 1 : 0.55;
    c.beginPath(); c.arc(cx, ly, lr, 0, 7); c.fill();
    c.globalAlpha = 1;
  }

  // filled teal sensor disc, low left
  const rcx = x + w * 0.215, rcy = fy + fh * 0.64, rr = Math.max(2, w * 0.062);
  const rg2 = c.createRadialGradient(rcx, rcy, rr * 0.2, rcx, rcy, rr * 2.6);
  rg2.addColorStop(0, 'rgba(46,230,200,0.30)'); rg2.addColorStop(1, 'rgba(46,230,200,0)');
  c.fillStyle = rg2; c.fillRect(rcx - rr * 2.6, rcy - rr * 2.6, rr * 5.2, rr * 5.2);
  c.fillStyle = 'rgba(46,230,200,0.95)';
  c.beginPath(); c.arc(rcx, rcy, rr, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.beginPath(); c.arc(rcx - rr * 0.25, rcy - rr * 0.28, rr * 0.34, 0, 7); c.fill();

  // cable into the water
  if (cable) {
    c.strokeStyle = '#1b2b2d'; c.lineWidth = Math.max(2, w * 0.040); c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x + w * 0.64, y + h * 0.97);
    c.bezierCurveTo(x + w * 0.80, y + h * 1.45, x + w * 0.58, y + h * 1.85, x + w * 0.44, y + h * 2.30);
    c.stroke();
  }

  return { ledX: lcx, ledY: ly, ledR: lr, ringX: rcx, ringY: rcy };
};