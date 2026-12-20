// HUD, title screen and the end-of-patrol debrief. The shortcut bar is always
// on screen so a screenshot alone explains how the game is flown.
import { PALETTE, W, H, SHORTCUTS, COURSE, gradeFor } from './config.js';
import { clamp, fmtTime, headingLabel } from './rng.js';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = PALETTE.panelLine; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(ctx, str, x, y, size, colour = PALETTE.hudText, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = colour; ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

export function drawShortcutBar(ctx, state) {
  const y = H - 44;
  panel(ctx, W / 2 - 468, y, 936, 34, 17);
  let x = W / 2 - 448;
  ctx.textAlign = 'left';
  for (const [key, label] of SHORTCUTS) {
    ctx.font = 'bold 14px system-ui, sans-serif';
    const kw = ctx.measureText(key).width + 16;
    ctx.fillStyle = '#eafcff';
    ctx.beginPath(); ctx.roundRect(x, y + 6, kw, 22, 6); ctx.fill();
    text(ctx, key, x + kw / 2, y + 22, 14, PALETTE.ink, 'center');
    x += kw + 6;
    text(ctx, label, x, y + 22, 14, PALETTE.hudDim);
    x += ctx.measureText(label).width + 18;
  }
  if (state && state.muted) text(ctx, 'MUTED', W - 26, y + 22, 14, PALETTE.warn, 'right');
}

function drawCompass(ctx, state) {
  const cx = W / 2, y = 22, w = 430;
  panel(ctx, cx - w / 2, y, w, 46, 23);
  const heading = ((state.plane.heading % 360) + 360) % 360;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx - w / 2 + 8, y + 4, w - 16, 38, 19); ctx.clip();
  for (let d = -70; d <= 70; d += 5) {
    const deg = Math.round((heading + d) / 5) * 5;
    const x = cx + (deg - heading) * 3.1;
    const norm = ((deg % 360) + 360) % 360;
    if (norm % 45 === 0) {
      text(ctx, headingLabel(norm), x, y + 30, 19, norm === 0 ? PALETTE.warn : PALETTE.hudText, 'center');
    } else if (norm % 15 === 0) {
      ctx.fillStyle = PALETTE.hudDim; ctx.fillRect(x - 1, y + 26, 2, 10);
    } else {
      ctx.fillStyle = 'rgba(159,212,222,0.55)'; ctx.fillRect(x - 1, y + 31, 2, 6);
    }
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.ring;
  ctx.beginPath(); ctx.moveTo(cx - 9, y + 44); ctx.lineTo(cx + 9, y + 44); ctx.lineTo(cx, y + 32);
  ctx.closePath(); ctx.fill();
  // Bearing bug to the next ring.
  const gate = state.world.gates[state.nextGate];
  if (gate) {
    const bearing = Math.atan2(gate.x - state.plane.x, gate.z - state.plane.z) * 180 / Math.PI;
    let rel = ((bearing - heading + 540) % 360) - 180;
    const bx = cx + clamp(rel, -66, 66) * 3.1;
    ctx.fillStyle = PALETTE.ringHot;
    ctx.beginPath(); ctx.arc(bx, y + 13, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2; ctx.stroke();
  }
}

function drawInstruments(ctx, state) {
  // Left cluster: altitude / speed / heading readouts.
  panel(ctx, 22, 22, 216, 150);
  const rows = [
    ['ALT', `${Math.round(state.plane.y * 6)} ft`],
    ['SPD', `${Math.round(state.plane.speed)} kt`],
    ['HDG', `${String(Math.round(((state.plane.heading % 360) + 360) % 360)).padStart(3, '0')}° ${headingLabel(state.plane.heading)}`],
    ['V/S', `${state.plane.vs >= 0 ? '+' : ''}${Math.round(state.plane.vs * 60)} fpm`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 56 + i * 34;
    text(ctx, label, 40, y, 16, PALETTE.hudDim);
    text(ctx, value, 220, y, 23, i === 1 && state.plane.boosting ? PALETTE.ringHot : PALETTE.hudText, 'right');
  });
  // Right cluster: score, clock, hull, pods.
  panel(ctx, W - 238, 22, 216, 150);
  text(ctx, 'SCORE', W - 220, 56, 16, PALETTE.hudDim);
  text(ctx, String(state.score).padStart(6, '0'), W - 40, 60, 30, PALETTE.ringHot, 'right');
  text(ctx, 'TIME', W - 220, 92, 16, PALETTE.hudDim);
  text(ctx, fmtTime(state.timeLeft), W - 40, 96, 25,
    state.timeLeft < 25 ? PALETTE.danger : PALETTE.hudText, 'right');
  text(ctx, 'HULL', W - 220, 126, 16, PALETTE.hudDim);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(W - 168, 112, 128, 15, 7); ctx.fill();
  ctx.fillStyle = state.plane.hull > 45 ? '#52e0a4' : state.plane.hull > 22 ? PALETTE.warn : PALETTE.danger;
  ctx.beginPath();
  ctx.roundRect(W - 168, 112, 128 * clamp(state.plane.hull / 100, 0, 1), 15, 7); ctx.fill();
  text(ctx, 'PODS', W - 220, 156, 16, PALETTE.hudDim);
  for (let i = 0; i < COURSE.raftCount; i++) {
    const x = W - 158 + i * 26, y = 148;
    ctx.fillStyle = i < state.plane.pods ? '#ff8c42' : 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(x, y, 9, Math.PI, 0); ctx.fill();
    ctx.fillRect(x - 4, y, 8, 8);
  }
}

function drawObjective(ctx, state) {
  const gate = state.world.gates[state.nextGate];
  const y = 84;
  if (state.phase === 'landing') {
    panel(ctx, W / 2 - 300, y, 600, 52, 26);
    text(ctx, 'FINAL APPROACH — HOME STRIP AHEAD · SINK GENTLY, CROSS LOW',
      W / 2, y + 34, 19, PALETTE.ringHot, 'center');
    return;
  }
  if (!gate) return;
  const dist = Math.max(0, Math.round(gate.z - state.plane.z));
  panel(ctx, W / 2 - 330, y, 660, 52, 26);
  text(ctx, `RING ${gate.index + 1}/${COURSE.gates} · ${gate.name.toUpperCase()} · ${dist} m`,
    W / 2 - 18, y + 34, 20, PALETTE.hudText, 'center');
  if (state.combo > 1) {
    text(ctx, `COMBO ×${state.combo}`, W / 2 + 252, y + 34, 20, PALETTE.ring, 'center');
  }
  // Gate progress pips.
  const pipY = y + 66;
  state.world.gates.forEach((g, i) => {
    const x = W / 2 - (COURSE.gates - 1) * 17 + i * 34;
    ctx.fillStyle = g.state === 'hit' ? '#52e0a4'
      : g.state === 'missed' ? 'rgba(200,120,110,0.8)'
      : i === state.nextGate ? PALETTE.ring : 'rgba(234,252,255,0.35)';
    ctx.beginPath(); ctx.arc(x, pipY, i === state.nextGate ? 8 : 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(8,38,52,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  });
}

function drawMinimap(ctx, state) {
  const x = W - 150, y = 196, w = 128, h = 300;
  panel(ctx, x, y, w, h, 16);
  text(ctx, 'PATROL CHART', x + w / 2, y + 24, 13, PALETTE.hudDim, 'center');
  const mapZ = (z) => y + h - 18 - (z / (state.world.finishZ + 700)) * (h - 52);
  const mapX = (wx) => x + w / 2 + clamp(wx, -420, 420) / 420 * (w / 2 - 12);
  ctx.fillStyle = 'rgba(77,166,90,0.85)';
  for (const isl of state.world.islands) {
    ctx.beginPath();
    ctx.ellipse(mapX(isl.x), mapZ(isl.z), clamp(isl.radius / 26, 3, 15), clamp(isl.radius / 44, 2, 9), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  state.world.gates.forEach((g, i) => {
    ctx.strokeStyle = g.state === 'hit' ? '#52e0a4' : i === state.nextGate ? PALETTE.ring : 'rgba(234,252,255,0.7)';
    ctx.lineWidth = i === state.nextGate ? 3 : 2;
    ctx.beginPath(); ctx.arc(mapX(g.x), mapZ(g.z), i === state.nextGate ? 7 : 5, 0, Math.PI * 2); ctx.stroke();
  });
  for (const raft of state.world.rafts) {
    ctx.fillStyle = raft.saved ? '#52e0a4' : '#ff8c42';
    ctx.beginPath(); ctx.arc(mapX(raft.x), mapZ(raft.z), 4, 0, Math.PI * 2); ctx.fill();
  }
  // Home strip marker + the plane herself.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(mapX(0) - 3, mapZ(state.world.finishZ + 300) - 9, 6, 18);
  const px = mapX(state.plane.x), py = mapZ(state.plane.z);
  ctx.fillStyle = PALETTE.hullRed;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px, py - 11); ctx.lineTo(px + 8, py + 8); ctx.lineTo(px, py + 3); ctx.lineTo(px - 8, py + 8);
  ctx.closePath(); ctx.fill(); ctx.stroke();
}

function drawBanner(ctx, state) {
  if (!state.banner || state.time > state.banner.until) return;
  const fade = clamp((state.banner.until - state.time) / 0.5, 0, 1);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.font = 'bold 38px system-ui, sans-serif';
  const tw = ctx.measureText(state.banner.title).width;
  panel(ctx, W / 2 - tw / 2 - 42, 164, tw + 84, state.banner.sub ? 92 : 68, 20);
  text(ctx, state.banner.title, W / 2, 210, 38, state.banner.colour || PALETTE.ringHot, 'center');
  if (state.banner.sub) text(ctx, state.banner.sub, W / 2, 242, 19, PALETTE.hudText, 'center');
  ctx.restore();
}

function drawWarnings(ctx, state) {
  const msgs = [];
  if (state.plane.y < 42 && state.phase === 'flying') msgs.push(['LOW ALTITUDE — PULL UP', PALETTE.danger]);
  if (state.plane.gusting) msgs.push(['GUSTING CROSSWIND', PALETTE.warn]);
  if (state.plane.hull <= 30) msgs.push(['HULL CRITICAL', PALETTE.danger]);
  msgs.forEach(([msg, colour], i) => {
    if (Math.sin(state.time * 7) < -0.35 && colour === PALETTE.danger) return;
    const y = 322 + i * 40;
    ctx.font = 'bold 22px system-ui, sans-serif';
    const tw = ctx.measureText(msg).width + 44;
    panel(ctx, W / 2 - tw / 2, y - 28, tw, 38, 19);
    text(ctx, msg, W / 2, y, 22, colour, 'center');
  });
}

export function drawHud(ctx, state) {
  drawCompass(ctx, state);
  drawInstruments(ctx, state);
  drawObjective(ctx, state);
  drawMinimap(ctx, state);
  drawBanner(ctx, state);
  drawWarnings(ctx, state);
  drawShortcutBar(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(6,30,42,0.55)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, W / 2 - 220, H / 2 - 90, 440, 180, 22);
    text(ctx, 'PAUSED', W / 2, H / 2 - 22, 52, PALETTE.hudText, 'center');
    text(ctx, 'P to resume · R to restart the patrol', W / 2, H / 2 + 26, 20, PALETTE.hudDim, 'center');
  }
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(6,34,48,0.34)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 470, 58, 940, 452, 28);
  text(ctx, 'TIDEGLASS RESCUE', W / 2, 148, 76, '#ffffff', 'center');
  text(ctx, 'SEAPLANE PATROL OF THE GLASSWATER ISLES', W / 2, 190, 22, PALETTE.ringHot, 'center');
  text(ctx, 'Thread 12 survey rings, drop supply pods to 5 rafts, then land on the home strip.',
    W / 2, 232, 21, PALETTE.hudText, 'center', 'normal');
  const cards = [
    ['12 SURVEY RINGS', 'Centre hits pay more.', 'Combos multiply.'],
    ['5 RESCUE RAFTS', 'SPACE drops a pod.', 'Flare smoke marks them.'],
    ['HOME STRIP', 'Cross the threshold low', 'for the landing bonus.'],
  ];
  cards.forEach(([title, l1, l2], i) => {
    const x = W / 2 - 424 + i * 292;
    panel(ctx, x, 262, 272, 118, 18);
    text(ctx, title, x + 136, 302, 21, PALETTE.ringHot, 'center');
    text(ctx, l1, x + 136, 334, 17, PALETTE.hudText, 'center', 'normal');
    text(ctx, l2, x + 136, 358, 17, PALETTE.hudText, 'center', 'normal');
  });
  const pulse = 0.72 + Math.sin(state.time * 3.4) * 0.28;
  ctx.save(); ctx.globalAlpha = pulse;
  text(ctx, 'PRESS ENTER — OR CLICK — TO TAKE OFF', W / 2, 446, 30, '#ffffff', 'center');
  ctx.restore();
  text(ctx, 'Mouse steers too · F swaps chase / cockpit view · Watch the gusting crosswind',
    W / 2, 482, 17, PALETTE.hudDim, 'center', 'normal');
  drawShortcutBar(ctx, state);
}

export function drawDebrief(ctx, state) {
  ctx.fillStyle = 'rgba(6,34,48,0.42)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 480, 36, 960, 596, 28);
  const s = state.stats;
  text(ctx, state.endTitle, W / 2, 118, 54, '#ffffff', 'center');
  text(ctx, gradeFor(state.score, s.gatesHit, s.raftsSaved), W / 2, 158, 24, PALETTE.ringHot, 'center');
  text(ctx, `FINAL SCORE  ${state.score}`, W / 2, 210, 40, PALETTE.ring, 'center');
  const rows = [
    ['Survey rings threaded', `${s.gatesHit} / ${COURSE.gates}`, s.gatePoints],
    ['Dead-centre bonuses', `${s.centreHits} rings`, s.centrePoints],
    ['Rafts supplied', `${s.raftsSaved} / ${COURSE.raftCount}`, s.raftPoints],
    ['Best combo', `×${s.bestCombo}`, s.comboPoints],
    ['Near misses (spires & birds)', `${s.nearMisses}`, s.nearPoints],
    ['Landing', s.landingLabel, s.landingPoints],
    ['Time remaining bonus', fmtTime(Math.max(0, state.timeLeft)), s.timePoints],
    ['Hull remaining', `${Math.round(state.plane.hull)}%`, s.hullPoints],
  ];
  rows.forEach(([label, value, points], i) => {
    const y = 258 + i * 36;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath(); ctx.roundRect(W / 2 - 430, y - 26, 860, 34, 9); ctx.fill();
    }
    text(ctx, label, W / 2 - 404, y, 20, PALETTE.hudText);
    text(ctx, value, W / 2 + 190, y, 20, PALETTE.hudDim, 'right');
    text(ctx, points > 0 ? `+${points}` : '—', W / 2 + 404, y, 21,
      points > 0 ? '#52e0a4' : PALETTE.hudDim, 'right');
    // Points bar.
    const frac = clamp(points / 2400, 0, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.roundRect(W / 2 + 214, y - 15, 110, 10, 5); ctx.fill();
    ctx.fillStyle = PALETTE.ring;
    if (frac > 0) { ctx.beginPath(); ctx.roundRect(W / 2 + 214, y - 15, 110 * frac, 10, 5); ctx.fill(); }
  });
  const extra = `Top speed ${Math.round(s.topSpeed)} kt · Distance ${(state.plane.z / 1000).toFixed(1)} km · Pods dropped ${s.podsDropped} · Scrapes ${s.scrapes}`;
  text(ctx, extra, W / 2, 258 + rows.length * 36 + 8, 18, PALETTE.hudDim, 'center', 'normal');
  const pulse = 0.72 + Math.sin(state.time * 3.4) * 0.28;
  ctx.save(); ctx.globalAlpha = pulse;
  text(ctx, 'PRESS R OR ENTER TO FLY THE PATROL AGAIN', W / 2, 258 + rows.length * 36 + 44, 24, '#ffffff', 'center');
  ctx.restore();
  drawShortcutBar(ctx, state);
}
