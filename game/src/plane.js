// The rescue seaplane, drawn as vector shapes: a chase view from behind and
// above (wings, floats, tail, lit nav lamps) and a cockpit view with a lit
// instrument panel. Banking rolls the whole airframe around its centre.
import { PALETTE, W, H } from './config.js';
import { clamp } from './rng.js';

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSeaplane(ctx, plane, time) {
  const cx = W / 2 + plane.bank * 90;
  const cy = H * 0.66 - plane.pitchVis * 46 + Math.sin(time * 2.1) * 3;
  const s = 1.0;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank * 0.52);
  ctx.scale(s, s);
  // Soft shadow far below is drawn by the scene; here: spray off the floats.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const px = side * (74 + i * 7) + Math.sin(time * 14 + i * 2.4) * 4;
      const py = 96 + i * 9 + Math.cos(time * 11 + i) * 3;
      ctx.beginPath(); ctx.ellipse(px, py, 9 - i * 0.7, 3.4, side * 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Floats (pontoons) on struts.
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#37525c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(side * 26, 34); ctx.lineTo(side * 72, 84); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 8, 58); ctx.lineTo(side * 66, 88); ctx.stroke();
    const grad = ctx.createLinearGradient(side * 40, 78, side * 110, 104);
    grad.addColorStop(0, PALETTE.hullCream); grad.addColorStop(1, PALETTE.hullRed);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(side * 34, 92);
    ctx.quadraticCurveTo(side * 78, 76, side * 118, 88);
    ctx.quadraticCurveTo(side * 122, 100, side * 96, 104);
    ctx.lineTo(side * 44, 104);
    ctx.quadraticCurveTo(side * 30, 100, side * 34, 92);
    ctx.fill();
    ctx.fillStyle = PALETTE.hullTeal;
    ctx.fillRect(side > 0 ? 52 : -104, 95, 52, 5);
  }
  // Main wing, swept slightly, red tips.
  const wing = ctx.createLinearGradient(-260, 0, 260, 0);
  wing.addColorStop(0, PALETTE.hullRed); wing.addColorStop(0.14, PALETTE.hullCream);
  wing.addColorStop(0.5, '#ffffff'); wing.addColorStop(0.86, PALETTE.hullCream);
  wing.addColorStop(1, PALETTE.hullRed);
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-262, 6); ctx.lineTo(-52, -34); ctx.lineTo(52, -34); ctx.lineTo(262, 6);
  ctx.lineTo(252, 26); ctx.lineTo(52, -2); ctx.lineTo(-52, -2); ctx.lineTo(-252, 26);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(11,36,50,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  // Aileron lines + rescue crosses on the wing.
  ctx.strokeStyle = 'rgba(11,36,50,0.28)'; ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 150, -12); ctx.lineTo(side * 238, 12); ctx.stroke();
    ctx.fillStyle = PALETTE.hullRed;
    const rx = side * 168, ry = 2;
    ctx.fillRect(rx - 5, ry - 15, 10, 30); ctx.fillRect(rx - 15, ry - 5, 30, 10);
  }
  // Fuselage tapering to the tail (nearest the camera).
  const body = ctx.createLinearGradient(0, -120, 0, 130);
  body.addColorStop(0, '#ffffff'); body.addColorStop(0.55, PALETTE.hullCream);
  body.addColorStop(1, '#e8d9bd');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -128);
  ctx.quadraticCurveTo(34, -96, 38, -34);
  ctx.quadraticCurveTo(40, 40, 26, 104);
  ctx.quadraticCurveTo(14, 138, 0, 140);
  ctx.quadraticCurveTo(-14, 138, -26, 104);
  ctx.quadraticCurveTo(-40, 40, -38, -34);
  ctx.quadraticCurveTo(-34, -96, 0, -128);
  ctx.fill();
  ctx.strokeStyle = 'rgba(11,36,50,0.3)'; ctx.stroke();
  // Teal cheatline + cabin windows.
  ctx.fillStyle = PALETTE.hullTeal;
  ctx.beginPath();
  ctx.moveTo(-37, 6); ctx.quadraticCurveTo(0, 20, 37, 6);
  ctx.lineTo(35, 30); ctx.quadraticCurveTo(0, 44, -35, 30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#173f52';
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    rounded(ctx, side * 20 - 7, -58 + i * 26, 14, 16, 5); ctx.fill();
  }
  // Cockpit glass with a sky glint.
  const glass = ctx.createLinearGradient(0, -112, 0, -58);
  glass.addColorStop(0, '#bfe9f7'); glass.addColorStop(1, '#2c6d8f');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -114);
  ctx.quadraticCurveTo(26, -96, 27, -66);
  ctx.quadraticCurveTo(14, -54, 0, -54);
  ctx.quadraticCurveTo(-14, -54, -27, -66);
  ctx.quadraticCurveTo(-26, -96, 0, -114);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-9, -92, 6, 15, 0.35, 0, Math.PI * 2); ctx.fill();
  // Propeller disc at the nose, blurred arc + spinner.
  ctx.save();
  ctx.translate(0, -126);
  ctx.fillStyle = 'rgba(30,50,60,0.16)';
  ctx.beginPath(); ctx.ellipse(0, 0, 74, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(30,50,60,0.4)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, 74, 15, 0, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke();
  const bladeA = time * 42;
  ctx.strokeStyle = 'rgba(20,34,42,0.85)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = bladeA + i * Math.PI * 2 / 3;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 70, Math.sin(a) * 14); ctx.stroke();
  }
  ctx.fillStyle = PALETTE.hullRed;
  ctx.beginPath(); ctx.ellipse(0, 0, 11, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Tailplane + fin with registration stripe.
  ctx.fillStyle = PALETTE.hullCream;
  ctx.beginPath();
  ctx.moveTo(-96, 118); ctx.lineTo(-18, 96); ctx.lineTo(18, 96); ctx.lineTo(96, 118);
  ctx.lineTo(88, 134); ctx.lineTo(-88, 134); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(11,36,50,0.3)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.hullRed;
  ctx.beginPath();
  ctx.moveTo(-7, 140); ctx.lineTo(-5, 66); ctx.quadraticCurveTo(0, 52, 8, 66);
  ctx.lineTo(10, 140); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('TG-7', 1, 108);
  // Navigation lamps: red left, green right, white tail strobe.
  const blink = Math.sin(time * 6) > 0.55;
  const lamp = (x, y, colour, r) => {
    ctx.fillStyle = colour;
    ctx.shadowColor = colour; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  };
  lamp(-258, 14, '#ff4b3e', 6);
  lamp(258, 14, '#37e08b', 6);
  if (blink) lamp(0, 142, '#ffffff', 5);
  ctx.restore();
}

function gauge(ctx, x, y, r, label, value, min, max, unit) {
  ctx.fillStyle = '#10262f';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7fd8e8'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.strokeStyle = i % 5 === 0 ? '#eafcff' : '#5d93a3'; ctx.lineWidth = i % 5 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
    ctx.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3));
    ctx.stroke();
  }
  const frac = clamp((value - min) / (max - min), 0, 1);
  const na = Math.PI * 0.75 + frac * Math.PI * 1.5;
  ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(na) * (r - 13), y + Math.sin(na) * (r - 13)); ctx.stroke();
  ctx.fillStyle = '#eafcff';
  ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
  ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(label, x, y - 16);
  ctx.font = 'bold 17px system-ui, sans-serif'; ctx.fillStyle = '#ffe08a';
  ctx.fillText(`${Math.round(value)}${unit}`, x, y + 30);
}

export function drawCockpit(ctx, plane, time) {
  // Windshield frame + nose + spinning prop over the panel.
  ctx.save();
  ctx.translate(W / 2, 0);
  ctx.rotate(plane.bank * 0.06);
  ctx.fillStyle = '#274b5a';
  ctx.beginPath();
  ctx.moveTo(-W / 2, H); ctx.lineTo(-W / 2, 190); ctx.quadraticCurveTo(-520, 84, -360, 58);
  ctx.lineTo(-318, H); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W / 2, H); ctx.lineTo(W / 2, 190); ctx.quadraticCurveTo(520, 84, 360, 58);
  ctx.lineTo(318, H); ctx.closePath(); ctx.fill();
  ctx.fillRect(-W / 2, 0, W, 46);
  ctx.fillStyle = '#1b3947'; ctx.fillRect(-11, 40, 22, 128);
  // Nose cowling and prop blur.
  const nose = ctx.createLinearGradient(0, 430, 0, 580);
  nose.addColorStop(0, '#ffffff'); nose.addColorStop(1, '#d9c9a6');
  ctx.fillStyle = nose;
  ctx.beginPath();
  ctx.moveTo(-92, 580); ctx.quadraticCurveTo(-70, 452, 0, 440);
  ctx.quadraticCurveTo(70, 452, 92, 580); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.hullRed; ctx.fillRect(-92, 548, 184, 14);
  ctx.strokeStyle = 'rgba(20,34,42,0.35)'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.ellipse(0, 446, 215, 30, 0, 0, Math.PI * 2); ctx.stroke();
  const a = time * 42;
  ctx.strokeStyle = 'rgba(20,34,42,0.8)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const ba = a + i * Math.PI * 2 / 3;
    ctx.beginPath(); ctx.moveTo(0, 446);
    ctx.lineTo(Math.cos(ba) * 208, 446 + Math.sin(ba) * 29); ctx.stroke();
  }
  ctx.fillStyle = PALETTE.hullRed;
  ctx.beginPath(); ctx.ellipse(0, 446, 20, 13, 0, 0, Math.PI * 2); ctx.fill();
  // Instrument panel, lamps lit.
  const panel = ctx.createLinearGradient(0, 540, 0, H);
  panel.addColorStop(0, '#1d3d4b'); panel.addColorStop(1, '#0d222c');
  ctx.fillStyle = panel;
  ctx.beginPath();
  ctx.moveTo(-W / 2, H); ctx.lineTo(-W / 2, 596);
  ctx.quadraticCurveTo(0, 532, W / 2, 596);
  ctx.lineTo(W / 2, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(150,225,235,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-W / 2, 596);
  ctx.quadraticCurveTo(0, 532, W / 2, 596); ctx.stroke();
  gauge(ctx, -330, 630, 52, 'AIRSPEED', plane.speed, 0, 160, 'kt');
  gauge(ctx, -170, 630, 52, 'ALTITUDE', plane.y * 6, 0, 2000, 'ft');
  gauge(ctx, 170, 630, 52, 'HEADING', ((plane.heading % 360) + 360) % 360, 0, 360, '°');
  gauge(ctx, 330, 630, 52, 'HULL', plane.hull, 0, 100, '%');
  // Artificial horizon in the middle.
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 630, 54, 0, Math.PI * 2); ctx.clip();
  ctx.translate(0, 630); ctx.rotate(-plane.bank * 0.7);
  ctx.fillStyle = '#3d9fd6'; ctx.fillRect(-90, -90 + plane.pitchVis * 26, 180, 90);
  ctx.fillStyle = '#8a6b42'; ctx.fillRect(-90, plane.pitchVis * 26, 180, 90);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-90, plane.pitchVis * 26 - 2, 180, 4);
  ctx.restore();
  ctx.strokeStyle = '#7fd8e8'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 630, 54, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-34, 630); ctx.lineTo(-10, 630); ctx.lineTo(0, 640);
  ctx.lineTo(10, 630); ctx.lineTo(34, 630); ctx.stroke();
  // Warning lamps row.
  const lamps = [
    ['POD', plane.pods > 0, '#37e08b'], ['BOOST', plane.boosting, '#ffb02e'],
    ['WIND', plane.gusting, '#ffcf5c'],
  ];
  lamps.forEach(([label, on, colour], i) => {
    const x = -596 + i * 72, y = 606;
    ctx.fillStyle = on ? colour : '#23414e';
    if (on) { ctx.shadowColor = colour; ctx.shadowBlur = 12; }
    rounded(ctx, x, y, 62, 24, 6); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = on ? '#0b2432' : '#7fa8b5';
    ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, x + 31, y + 17);
  });
  ctx.restore();
}
