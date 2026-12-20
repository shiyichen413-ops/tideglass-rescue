// Scene rendering: a projected archipelago — sea, pine islands, lighthouse,
// rock spires, survey rings, rescue rafts, clouds, birds and the home strip.
// Everything is drawn far-to-near so nearer land overlaps the horizon haze.
import { PALETTE, W, H } from './config.js';
import { clamp, mulberry32 } from './rng.js';
import { drawSeaplane, drawCockpit } from './plane.js';

const FOCAL = 620;
export function project(state, x, y, z) {
  const dz = z - state.plane.z;
  if (dz < 6) return null;
  const scale = FOCAL / dz;
  return {
    x: W / 2 + (x - state.plane.x) * scale + state.plane.bank * 60 * Math.min(1, dz / 900),
    y: state.horizonY - (y - state.plane.y) * scale,
    scale, dz,
  };
}

function drawSky(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, state.horizonY + 40);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, state.horizonY + 2);
  // Morning sun with a soft halo, upper right.
  const sunX = W * 0.8 - state.plane.bank * 40, sunY = 104;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255,246,200,0.95)');
  halo.addColorStop(0.25, 'rgba(255,236,170,0.45)');
  halo.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = halo; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#fff8dc';
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  // Distant island silhouettes in two haze layers.
  for (const [base, colour, amp, phase] of [
    [state.horizonY - 6, 'rgba(70,130,150,0.45)', 46, 1.7],
    [state.horizonY + 2, 'rgba(46,104,124,0.65)', 30, 4.2],
  ]) {
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.moveTo(0, base);
    for (let x = 0; x <= W; x += 32) {
      const y = base - Math.max(0, Math.sin(x * 0.006 + phase + state.plane.x * 0.0006)) * amp
        - Math.max(0, Math.sin(x * 0.017 + phase * 2)) * amp * 0.4;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, base + 4); ctx.lineTo(0, base + 4); ctx.closePath(); ctx.fill();
  }
}

function drawSea(ctx, state) {
  const sea = ctx.createLinearGradient(0, state.horizonY, 0, H);
  sea.addColorStop(0, '#3fa8bd');
  sea.addColorStop(0.35, PALETTE.seaMid);
  sea.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(0, state.horizonY, W, H - state.horizonY);
  // Sun glitter path.
  ctx.fillStyle = 'rgba(255,244,190,0.20)';
  ctx.beginPath();
  ctx.moveTo(W * 0.74, state.horizonY);
  ctx.lineTo(W * 0.86, state.horizonY);
  ctx.lineTo(W * 0.98, H); ctx.lineTo(W * 0.58, H);
  ctx.closePath(); ctx.fill();
  // Moving wave bands + foam flecks, projected from world z so speed reads.
  const startZ = Math.floor(state.plane.z / 90) * 90;
  for (let i = 1; i < 26; i++) {
    const z = startZ + i * 90;
    const p = project(state, state.plane.x, 0, z);
    if (!p || p.y > H + 30) continue;
    const alpha = clamp(0.34 - i * 0.012, 0.05, 0.34);
    ctx.strokeStyle = `rgba(191,238,242,${alpha})`;
    ctx.lineWidth = clamp(p.scale * 2.2, 1, 5);
    ctx.beginPath();
    for (let x = -40; x <= W + 40; x += 56) {
      const y = p.y + Math.sin(x * 0.02 + z * 0.05 + state.time * 1.6) * clamp(p.scale * 3, 1, 6);
      if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const rand = mulberry32(Math.floor(state.plane.z / 90));
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 46; i++) {
    const wx = state.plane.x + (rand() - 0.5) * 900;
    const wz = state.plane.z + 60 + rand() * 1500;
    const p = project(state, wx, 0, wz);
    if (!p || p.y > H) continue;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, clamp(p.scale * 9, 2, 20), clamp(p.scale * 1.6, 1, 3.4), 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawIsland(ctx, state, isl) {
  const base = project(state, isl.x, 0, isl.z);
  if (!base || base.dz > 3400) return;
  const rx = isl.radius * base.scale;
  if (rx < 3 || base.x + rx < -80 || base.x - rx > W + 80) return;
  const ry = rx * 0.30;
  const peakY = base.y - isl.height * base.scale;
  // Foam collar, sand rim, grass dome.
  ctx.fillStyle = 'rgba(230,250,248,0.75)';
  ctx.beginPath(); ctx.ellipse(base.x, base.y, rx * 1.1, ry * 1.18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath(); ctx.ellipse(base.x, base.y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  const grass = ctx.createLinearGradient(0, peakY, 0, base.y);
  grass.addColorStop(0, '#69bd6d'); grass.addColorStop(1, PALETTE.grassDark);
  ctx.fillStyle = grass;
  ctx.beginPath();
  ctx.moveTo(base.x - rx * 0.88, base.y);
  ctx.quadraticCurveTo(base.x - rx * 0.4, peakY, base.x, peakY);
  ctx.quadraticCurveTo(base.x + rx * 0.4, peakY, base.x + rx * 0.88, base.y);
  ctx.quadraticCurveTo(base.x, base.y + ry * 0.7, base.x - rx * 0.88, base.y);
  ctx.fill();
  // Pine trees scattered by the island's own seed.
  const rand = mulberry32(Math.floor(isl.seed * 100));
  for (let i = 0; i < isl.pines; i++) {
    const tx = base.x + (rand() - 0.5) * rx * 1.25;
    const tFrac = Math.abs(tx - base.x) / (rx * 0.88);
    const ty = base.y - (base.y - peakY) * Math.max(0, 1 - tFrac * tFrac) + rand() * ry * 0.3;
    const th = clamp(isl.height * base.scale * (0.5 + rand() * 0.5), 4, 64);
    ctx.fillStyle = '#5a4230';
    ctx.fillRect(tx - th * 0.045, ty - th * 0.22, th * 0.09, th * 0.24);
    ctx.fillStyle = PALETTE.pine;
    for (let tier = 0; tier < 3; tier++) {
      const tw = th * (0.52 - tier * 0.13), tyy = ty - th * (0.2 + tier * 0.27);
      ctx.beginPath();
      ctx.moveTo(tx - tw / 2, tyy); ctx.lineTo(tx + tw / 2, tyy); ctx.lineTo(tx, tyy - th * 0.42);
      ctx.closePath(); ctx.fill();
    }
  }
  if (isl.village && rx > 46) {
    const rand2 = mulberry32(Math.floor(isl.seed * 57));
    for (let i = 0; i < 6; i++) {
      const hx = base.x + (rand2() - 0.5) * rx * 1.1;
      const hy = base.y - ry * (0.25 + rand2() * 0.5);
      const hw = clamp(rx * 0.11, 6, 30), hh = hw * 0.72;
      ctx.fillStyle = '#fff3da'; ctx.fillRect(hx - hw / 2, hy - hh, hw, hh);
      ctx.fillStyle = PALETTE.hullRed;
      ctx.beginPath();
      ctx.moveTo(hx - hw * 0.62, hy - hh); ctx.lineTo(hx + hw * 0.62, hy - hh);
      ctx.lineTo(hx, hy - hh * 1.7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe08a';
      ctx.fillRect(hx - hw * 0.14, hy - hh * 0.62, hw * 0.28, hh * 0.34);
    }
  }
  if (isl.lighthouse && rx > 30) {
    const lx = base.x + rx * 0.34;
    const ly = base.y - (base.y - peakY) * 0.72;
    const lh = clamp(isl.height * base.scale * 1.5, 16, 130);
    const lw = lh * 0.24;
    for (let band = 0; band < 4; band++) {
      ctx.fillStyle = band % 2 ? PALETTE.hullRed : '#ffffff';
      const by = ly - lh * band / 4;
      ctx.fillRect(lx - lw / 2 + band * lw * 0.05, by - lh / 4, lw - band * lw * 0.1, lh / 4);
    }
    ctx.fillStyle = '#274b5a';
    ctx.fillRect(lx - lw * 0.42, ly - lh - lh * 0.16, lw * 0.84, lh * 0.16);
    const sweep = (Math.sin(state.time * 0.9 + isl.seed) + 1) / 2;
    ctx.fillStyle = 'rgba(255,240,170,0.30)';
    ctx.beginPath();
    ctx.moveTo(lx, ly - lh - lh * 0.08);
    ctx.lineTo(lx + (sweep - 0.5) * lh * 5.2, ly - lh * 0.5);
    ctx.lineTo(lx + (sweep - 0.5) * lh * 5.2, ly - lh * 1.25);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.shadowColor = '#ffe08a'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(lx, ly - lh - lh * 0.08, clamp(lw * 0.3, 3, 10), 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
}

function drawRunway(ctx, state) {
  const z0 = state.world.finishZ + 60, z1 = state.world.finishZ + 560;
  const corners = [
    project(state, -42, 6, z0), project(state, 42, 6, z0),
    project(state, 42, 6, z1), project(state, -42, 6, z1),
  ];
  if (corners.some((c) => !c)) return;
  ctx.fillStyle = '#3c4a4f';
  ctx.beginPath();
  corners.forEach((c, i) => (i === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
  ctx.closePath(); ctx.fill();
  // Threshold stripes, centreline dashes, edge lights.
  ctx.fillStyle = '#ffffff';
  for (let i = -2; i <= 2; i++) {
    const a = project(state, i * 14 - 4, 6, z0 + 14);
    const b = project(state, i * 14 + 4, 6, z0 + 14);
    const c = project(state, i * 14 + 4, 6, z0 + 74);
    const d = project(state, i * 14 - 4, 6, z0 + 74);
    if (!a || !b || !c || !d) continue;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
  }
  for (let z = z0 + 110; z < z1 - 40; z += 78) {
    const a = project(state, -3.4, 6, z), b = project(state, 3.4, 6, z);
    const c = project(state, 3.4, 6, z + 42), d = project(state, -3.4, 6, z + 42);
    if (!a || !b || !c || !d) continue;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
  }
  for (let z = z0; z <= z1; z += 62) {
    for (const side of [-1, 1]) {
      const p = project(state, side * 48, 8, z);
      if (!p) continue;
      ctx.fillStyle = '#ffe08a';
      ctx.shadowColor = '#ffb02e'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(p.x, p.y, clamp(p.scale * 3.4, 1.6, 6), 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
  // PAPI-style approach lights beside the threshold.
  for (let i = 0; i < 4; i++) {
    const p = project(state, -64 - i * 13, 9, z0 + 10);
    if (!p) continue;
    ctx.fillStyle = i < 2 ? '#ff5a4e' : '#ffffff';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(p.x, p.y, clamp(p.scale * 4, 2, 7), 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
}

function drawSpire(ctx, state, spire) {
  const base = project(state, spire.x, 0, spire.z);
  if (!base || base.dz > 2600) return;
  const w = spire.width * base.scale, h = spire.height * base.scale;
  if (w < 2) return;
  const grad = ctx.createLinearGradient(base.x - w, 0, base.x + w, 0);
  grad.addColorStop(0, PALETTE.rockDark); grad.addColorStop(0.55, PALETTE.rock);
  grad.addColorStop(1, '#8fa3a3');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(base.x - w, base.y);
  ctx.lineTo(base.x - w * 0.32, base.y - h * 0.72);
  ctx.lineTo(base.x, base.y - h);
  ctx.lineTo(base.x + w * 0.42, base.y - h * 0.6);
  ctx.lineTo(base.x + w, base.y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath(); ctx.ellipse(base.x, base.y, w * 1.25, clamp(w * 0.16, 1, 7), 0, 0, Math.PI * 2); ctx.fill();
}

function drawRaft(ctx, state, raft) {
  const p = project(state, raft.x, 0, raft.z);
  if (!p || p.dz > 2400) return;
  const w = clamp(34 * p.scale, 4, 120), h = w * 0.34;
  const bob = Math.sin(state.time * 2 + raft.flarePhase) * clamp(p.scale * 2, 0.5, 4);
  // Flare smoke column so the raft can be spotted from altitude.
  if (!raft.saved && p.dz < 1700) {
    const grad = ctx.createLinearGradient(0, p.y - h * 9, 0, p.y);
    grad.addColorStop(0, 'rgba(255,120,80,0)');
    grad.addColorStop(1, 'rgba(255,120,80,0.55)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(p.x - w * 0.16, p.y);
    ctx.quadraticCurveTo(p.x + w * 0.5, p.y - h * 5, p.x + w * 0.34, p.y - h * 9);
    ctx.lineTo(p.x + w * 0.62, p.y - h * 9);
    ctx.quadraticCurveTo(p.x + w * 0.72, p.y - h * 4, p.x + w * 0.2, p.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff7a4d';
    ctx.shadowColor = '#ff7a4d'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(p.x, p.y - h * 0.7, clamp(w * 0.09, 2, 7), 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.fillStyle = raft.saved ? '#52e0a4' : '#ff8c42';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + bob, w, h, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3da';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + bob - h * 0.25, w * 0.72, h * 0.66, 0, 0, Math.PI * 2); ctx.fill();
  if (w > 26) {
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold ${clamp(w * 0.3, 10, 17)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(raft.saved ? 'SAVED' : raft.name.toUpperCase(), p.x, p.y + bob + h * 2.1);
    // Two tiny survivors waving.
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = clamp(w * 0.045, 1.4, 3.4); ctx.lineCap = 'round';
    for (const off of [-0.3, 0.28]) {
      const sx = p.x + w * off, sy = p.y + bob - h * 0.5;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - h * 0.85); ctx.stroke();
      const wave = Math.sin(state.time * 7 + off * 9) * w * 0.12;
      ctx.beginPath(); ctx.moveTo(sx, sy - h * 0.7);
      ctx.lineTo(sx + w * 0.22 + wave, sy - h * 1.25); ctx.stroke();
      ctx.fillStyle = '#f2c49b';
      ctx.beginPath(); ctx.arc(sx, sy - h * 1.02, clamp(w * 0.09, 2, 6), 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawGate(ctx, state, gate, isNext) {
  const p = project(state, gate.x, gate.y, gate.z);
  if (!p || p.dz > 3200) return;
  const r = gate.radius * p.scale;
  if (r < 4) return;
  const pulse = isNext ? 1 + Math.sin(state.time * 4.5) * 0.045 : 1;
  // Buoy posts down to the sea so the ring reads as anchored, not floating UI.
  if (p.dz < 1500) {
    const footL = project(state, gate.x - gate.radius, 0, gate.z);
    const footR = project(state, gate.x + gate.radius, 0, gate.z);
    ctx.strokeStyle = 'rgba(255,246,230,0.55)';
    ctx.lineWidth = clamp(p.scale * 2.4, 1, 5);
    ctx.setLineDash([8, 7]);
    for (const foot of [footL, footR]) {
      if (!foot) continue;
      ctx.beginPath();
      ctx.moveTo(p.x + (foot === footL ? -r : r), p.y);
      ctx.lineTo(foot.x, foot.y); ctx.stroke();
      ctx.fillStyle = PALETTE.hullRed;
      ctx.beginPath(); ctx.ellipse(foot.x, foot.y, clamp(p.scale * 9, 2, 13), clamp(p.scale * 4, 1, 6), 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.setLineDash([]);
  }
  const colour = gate.state === 'hit' ? PALETTE.ringDone
    : gate.state === 'missed' ? 'rgba(160,180,190,0.55)'
    : isNext ? PALETTE.ring : 'rgba(255,176,46,0.62)';
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.shadowColor = colour; ctx.shadowBlur = isNext ? 26 : 10;
  ctx.strokeStyle = colour;
  ctx.lineWidth = clamp(r * 0.11, 3, 17);
  ctx.beginPath(); ctx.arc(0, 0, r * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = clamp(r * 0.035, 1.2, 5);
  ctx.beginPath(); ctx.arc(0, 0, r * pulse * 0.93, 0, Math.PI * 2); ctx.stroke();
  // Chevrons on the ring pointing the way through.
  if (isNext && r > 42) {
    ctx.fillStyle = PALETTE.ringHot;
    for (let i = 0; i < 8; i++) {
      const a = state.time * 1.4 + i * Math.PI / 4;
      const cxp = Math.cos(a) * r * pulse, cyp = Math.sin(a) * r * pulse;
      ctx.save(); ctx.translate(cxp, cyp); ctx.rotate(a + Math.PI / 2);
      const s = clamp(r * 0.11, 5, 15);
      ctx.beginPath(); ctx.moveTo(-s, -s * 0.6); ctx.lineTo(0, s * 0.7); ctx.lineTo(s, -s * 0.6);
      ctx.lineTo(s, -s * 1.15); ctx.lineTo(0, 0); ctx.lineTo(-s, -s * 1.15);
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
  ctx.restore();
  if (r > 34) {
    ctx.fillStyle = 'rgba(8,38,52,0.78)';
    const label = `${gate.index + 1} · ${gate.name.toUpperCase()}`;
    ctx.font = `bold ${clamp(r * 0.17, 12, 21)}px system-ui, sans-serif`;
    const tw = ctx.measureText(label).width + 22;
    ctx.beginPath();
    ctx.roundRect(p.x - tw / 2, p.y - r * pulse - clamp(r * 0.34, 26, 44), tw, clamp(r * 0.26, 21, 32), 9);
    ctx.fill();
    ctx.fillStyle = isNext ? PALETTE.ringHot : PALETTE.hudText;
    ctx.textAlign = 'center';
    ctx.fillText(label, p.x, p.y - r * pulse - clamp(r * 0.13, 10, 17));
  }
}

function drawClouds(ctx, state) {
  const sorted = [...state.world.clouds].sort((a, b) => b.z - a.z);
  for (const cloud of sorted) {
    const p = project(state, cloud.x, cloud.y, cloud.z);
    if (!p || p.dz > 3400) continue;
    const w = cloud.scale * p.scale;
    if (w < 8 || p.x + w < -60 || p.x - w > W + 60) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    for (const [ox, oy, rr] of [[-0.55, 0.1, 0.42], [-0.2, -0.14, 0.55], [0.22, -0.1, 0.5], [0.58, 0.12, 0.38], [0, 0.16, 0.48]]) {
      ctx.beginPath();
      ctx.ellipse(p.x + ox * w, p.y + oy * w * 0.5, rr * w, rr * w * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(190,220,232,0.55)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + w * 0.16, w * 0.72, w * 0.15, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBirds(ctx, state) {
  ctx.strokeStyle = 'rgba(20,50,64,0.85)';
  ctx.lineCap = 'round';
  for (const bird of state.world.birds) {
    const p = project(state, bird.x + Math.sin(state.time * 0.7 + bird.phase) * 26, bird.y, bird.z);
    if (!p || p.dz > 1800) continue;
    const s = clamp(p.scale * 11, 3, 17);
    const flap = Math.sin(state.time * 9 + bird.phase) * s * 0.55;
    ctx.lineWidth = clamp(s * 0.16, 1.2, 3);
    ctx.beginPath();
    ctx.moveTo(p.x - s, p.y - flap);
    ctx.quadraticCurveTo(p.x - s * 0.3, p.y + s * 0.22, p.x, p.y);
    ctx.quadraticCurveTo(p.x + s * 0.3, p.y + s * 0.22, p.x + s, p.y - flap);
    ctx.stroke();
  }
}

function drawPodsAndParticles(ctx, state) {
  for (const pod of state.pods) {
    const p = project(state, pod.x, pod.y, pod.z);
    if (!p) continue;
    const s = clamp(p.scale * 13, 3, 20);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(p.x - s, p.y - s * 0.9); ctx.lineTo(p.x, p.y);
    ctx.lineTo(p.x + s, p.y - s * 0.9); ctx.stroke();
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath(); ctx.arc(p.x, p.y - s * 0.95, s * 0.95, Math.PI, 0); ctx.fill();
    ctx.fillStyle = PALETTE.hullRed;
    ctx.fillRect(p.x - s * 0.34, p.y, s * 0.68, s * 0.6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(p.x - s * 0.09, p.y + s * 0.08, s * 0.18, s * 0.44);
    ctx.fillRect(p.x - s * 0.24, p.y + s * 0.2, s * 0.48, s * 0.16);
  }
  for (const part of state.particles) {
    const p = project(state, part.x, part.y, part.z);
    if (!p) continue;
    ctx.globalAlpha = clamp(part.life, 0, 1);
    ctx.fillStyle = part.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, clamp(p.scale * part.size, 1.4, 9), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 14, (Math.random() - 0.5) * state.shake * 10);
  }
  drawSky(ctx, state);
  drawSea(ctx, state);
  // Far-to-near pass over everything anchored in the world.
  const items = [];
  for (const isl of state.world.islands) items.push({ z: isl.z, draw: () => drawIsland(ctx, state, isl) });
  for (const spire of state.world.spires) items.push({ z: spire.z, draw: () => drawSpire(ctx, state, spire) });
  for (const raft of state.world.rafts) items.push({ z: raft.z, draw: () => drawRaft(ctx, state, raft) });
  state.world.gates.forEach((gate, i) => {
    items.push({ z: gate.z, draw: () => drawGate(ctx, state, gate, i === state.nextGate) });
  });
  items.push({ z: state.world.finishZ + 300, draw: () => drawRunway(ctx, state) });
  items.sort((a, b) => b.z - a.z);
  for (const item of items) if (item.z > state.plane.z - 80) item.draw();
  drawPodsAndParticles(ctx, state);
  drawBirds(ctx, state);
  // Plane shadow on the water, shrinking as altitude grows.
  if (state.camera === 'chase') {
    const shadowScale = clamp(1 - state.plane.y / 520, 0.35, 0.95);
    ctx.fillStyle = 'rgba(6,40,54,0.30)';
    ctx.beginPath();
    ctx.ellipse(W / 2 + state.plane.bank * 130, H * 0.94, 150 * shadowScale, 17 * shadowScale, state.plane.bank * 0.2, 0, Math.PI * 2);
    ctx.fill();
    drawSeaplane(ctx, state.plane, state.time);
  }
  drawClouds(ctx, state);
  if (state.camera === 'cockpit') drawCockpit(ctx, state.plane, state.time);
  ctx.restore();
}
