// Tideglass Rescue — game state and loop. Fly the seaplane through the
// survey rings, supply the rafts, and put her down on the home strip.
import { COURSE, W, H } from './config.js';
import { buildWorld, windAt } from './world.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { drawScene } from './render.js';
import { drawHud, drawTitle, drawDebrief } from './hud.js';
import { clamp, lerp } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = new Input(canvas);
const sound = new SoundBank();

function freshState() {
  return {
    phase: 'title', // title | flying | landing | debrief
    paused: false,
    camera: 'chase',
    time: 0,
    timeLeft: COURSE.timeLimit,
    score: 0,
    combo: 0,
    nextGate: 0,
    shake: 0,
    banner: null,
    muted: false,
    world: buildWorld(),
    plane: {
      x: 0, y: 128, z: 0, bank: 0, pitchVis: 0, vs: 0,
      speed: COURSE.cruiseSpeed, heading: 24, hull: 100,
      pods: COURSE.raftCount, boosting: false, gusting: false,
    },
    pods: [],
    particles: [],
    stats: {
      gatesHit: 0, centreHits: 0, raftsSaved: 0, bestCombo: 0,
      nearMisses: 0, podsDropped: 0, scrapes: 0, topSpeed: 0,
      gatePoints: 0, centrePoints: 0, raftPoints: 0, comboPoints: 0,
      nearPoints: 0, landingPoints: 0, timePoints: 0, hullPoints: 0,
      landingLabel: '—',
    },
    endTitle: 'PATROL COMPLETE',
    horizonY: H * 0.42,
    scrapeCooldown: 0,
    announced: '',
  };
}
let state = freshState();

function announce(msg) {
  if (state.announced !== msg) { state.announced = msg; statusEl.textContent = msg; }
}
function banner(title, sub, colour, hold = 2.4) {
  state.banner = { title, sub, colour, until: state.time + hold };
}
function burst(x, y, z, colour, count = 26, spread = 26) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y, z,
      vx: (Math.random() - 0.5) * spread,
      vy: (Math.random() - 0.3) * spread,
      vz: (Math.random() - 0.5) * spread,
      life: 0.9 + Math.random() * 0.7,
      size: 2.4 + Math.random() * 3.4,
      colour,
    });
  }
}

function startPatrol() {
  const camera = state.camera;
  state = freshState();
  state.camera = camera;
  state.phase = 'flying';
  sound.ensure();
  banner('PATROL AWAY', 'Ring 1 · Harbour Mouth — follow the amber chevrons', '#ffe08a', 2.8);
  announce('Patrol started. Fly through the amber survey rings.');
}

function finishPatrol(title) {
  if (state.phase === 'debrief') return;
  state.phase = 'debrief';
  state.endTitle = title;
  const s = state.stats;
  s.timePoints = Math.max(0, Math.round(state.timeLeft)) * 6;
  s.hullPoints = Math.round(state.plane.hull) * 4;
  state.score += s.timePoints + s.hullPoints;
  sound.fanfare();
  announce(`${title}. Final score ${state.score}.`);
}

function dropPod() {
  const plane = state.plane;
  if (plane.pods <= 0) { banner('POD BAY EMPTY', 'Every supply pod is already away', '#ffcf5c', 1.6); return; }
  plane.pods--;
  state.stats.podsDropped++;
  state.pods.push({ x: plane.x, y: plane.y - 6, z: plane.z + 12, vy: -4, vz: plane.speed * COURSE.worldPerKnot * 0.55 });
  sound.drop();
}

function update(dt) {
  state.time += dt;
  const plane = state.plane;
  // Clouds always drift, even behind the title screen.
  for (const cloud of state.world.clouds) {
    cloud.x += cloud.drift * dt;
    if (cloud.x > 900) cloud.x = -900;
  }
  for (const part of state.particles) {
    part.life -= dt * 0.8;
    part.x += part.vx * dt; part.y += part.vy * dt; part.z += part.vz * dt;
    part.vy -= 14 * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  state.shake = Math.max(0, state.shake - dt * 2.2);
  state.scrapeCooldown = Math.max(0, state.scrapeCooldown - dt);

  if (state.phase === 'title') {
    // Gentle autopilot so the title sits over a living archipelago.
    plane.z += 46 * dt;
    plane.x = Math.sin(state.time * 0.24) * 90;
    plane.y = 132 + Math.sin(state.time * 0.4) * 22;
    plane.bank = Math.cos(state.time * 0.24) * 0.32;
    plane.pitchVis = Math.cos(state.time * 0.4) * 0.3;
    plane.heading = 24 + Math.sin(state.time * 0.24) * 9;
    if (plane.z > 2600) { const keep = state.camera; state = freshState(); state.camera = keep; }
    state.horizonY = H * 0.42 - plane.pitchVis * 30;
    return;
  }
  if (state.phase === 'debrief') {
    plane.z += plane.speed * COURSE.worldPerKnot * 0.32 * dt;
    plane.speed = lerp(plane.speed, 34, dt * 0.7);
    plane.bank = lerp(plane.bank, 0, dt * 2);
    state.horizonY = H * 0.42 - plane.pitchVis * 30;
    sound.setEngine(plane.speed, false);
    return;
  }
  if (state.paused) return;

  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    finishPatrol('OUT OF DAYLIGHT');
    return;
  }

  const { roll, pitch } = input.axes();
  plane.boosting = input.down('shift');
  const braking = input.down('c');
  const targetSpeed = plane.boosting ? COURSE.boostSpeed
    : braking ? COURSE.brakeSpeed : COURSE.cruiseSpeed;
  plane.speed = lerp(plane.speed, targetSpeed, dt * 1.5);
  state.stats.topSpeed = Math.max(state.stats.topSpeed, plane.speed);

  const wind = windAt(state.time);
  plane.gusting = wind.gusting;
  plane.bank = lerp(plane.bank, roll * 0.92, dt * 4.2);
  plane.pitchVis = lerp(plane.pitchVis, pitch, dt * 3.6);
  const lateral = plane.bank * 118 + wind.lateral;
  plane.x = clamp(plane.x + lateral * dt, -COURSE.laneHalfWidth - 160, COURSE.laneHalfWidth + 160);
  const climb = pitch * 62 - (plane.boosting ? 0 : 2.2);
  plane.vs = lerp(plane.vs, climb, dt * 3);
  plane.y = clamp(plane.y + climb * dt, COURSE.minAlt, COURSE.maxAlt);
  if (plane.y <= COURSE.minAlt + 0.5 && pitch <= 0) {
    // Skimming the swell: spray, drag, and a slow hull toll.
    plane.speed = lerp(plane.speed, COURSE.brakeSpeed, dt * 2);
    if (Math.random() < dt * 22) {
      burst(plane.x + (Math.random() - 0.5) * 30, 4, plane.z + 26, '#eafcff', 3, 12);
    }
    if (state.scrapeCooldown <= 0) {
      plane.hull -= 3; state.stats.scrapes++; state.scrapeCooldown = 1.4;
      state.shake = 0.5; sound.scrape();
      banner('HULL IN THE SWELL', 'Climb away — the floats are taking a beating', '#ffcf5c', 1.5);
    }
  }
  const prevZ = plane.z;
  plane.z += plane.speed * COURSE.worldPerKnot * dt;
  plane.heading = 24 + plane.bank * 26 + wind.lateral * 0.22;
  state.horizonY = H * 0.42 - plane.pitchVis * 46 + plane.bank * 10;
  sound.setEngine(plane.speed, true);

  // Survey rings: judged as the nose crosses the ring plane.
  const gate = state.world.gates[state.nextGate];
  if (gate && prevZ < gate.z && plane.z >= gate.z) {
    const dx = plane.x - gate.x, dy = plane.y - gate.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= gate.radius) {
      gate.state = 'hit';
      state.combo++;
      state.stats.bestCombo = Math.max(state.stats.bestCombo, state.combo);
      const centre = dist <= gate.radius * 0.34;
      const base = 220;
      const centreBonus = centre ? 160 : Math.round(90 * (1 - dist / gate.radius));
      const comboBonus = (state.combo - 1) * 45;
      state.score += base + centreBonus + comboBonus;
      state.stats.gatesHit++;
      state.stats.gatePoints += base;
      state.stats.centrePoints += centreBonus;
      state.stats.comboPoints += comboBonus;
      if (centre) state.stats.centreHits++;
      burst(gate.x, gate.y, gate.z, centre ? '#ffe08a' : '#52e0a4', centre ? 44 : 28, 40);
      sound.ring(state.combo);
      banner(centre ? 'DEAD CENTRE!' : `RING ${gate.index + 1} THREADED`,
        `${gate.name} · +${base + centreBonus + comboBonus}${state.combo > 1 ? ` · combo ×${state.combo}` : ''}`,
        centre ? '#ffe08a' : '#52e0a4', 1.9);
      announce(`Ring ${gate.index + 1} threaded.`);
    } else {
      gate.state = 'missed';
      state.combo = 0;
      sound.miss();
      banner(`RING ${gate.index + 1} MISSED`, `${gate.name} slips astern — combo lost`, '#ff9a8a', 1.9);
      announce(`Ring ${gate.index + 1} missed.`);
    }
    state.nextGate++;
    if (state.nextGate >= COURSE.gates) {
      state.phase = 'landing';
      banner('ALL RINGS DONE', 'Home strip ahead — sink gently and cross low', '#ffe08a', 3);
    }
  }

  // Supply pods falling under their little orange canopies.
  for (const pod of state.pods) {
    pod.vy = Math.max(pod.vy - 30 * dt, -34);
    pod.y += pod.vy * dt;
    pod.z += pod.vz * dt;
    pod.vz = lerp(pod.vz, 26, dt * 1.4);
    pod.x += wind.lateral * 0.35 * dt;
    if (pod.y <= 2) {
      pod.landed = true;
      let best = null, bestDist = 1e9;
      for (const raft of state.world.rafts) {
        if (raft.saved) continue;
        const d = Math.hypot(pod.x - raft.x, pod.z - raft.z);
        if (d < bestDist) { bestDist = d; best = raft; }
      }
      if (best && bestDist <= 95) {
        best.saved = true;
        const points = bestDist <= 40 ? 420 : 300;
        state.score += points;
        state.stats.raftsSaved++;
        state.stats.raftPoints += points;
        burst(best.x, 16, best.z, '#52e0a4', 36, 30);
        sound.saved();
        banner(`${best.name.toUpperCase()} SUPPLIED`, `Pod away clean · +${points}`, '#52e0a4', 2.4);
        announce(`${best.name} supplied.`);
      } else {
        burst(pod.x, 6, pod.z, '#bfeef2', 18, 18);
        banner('POD IN THE DRINK', 'No raft within reach of that splash', '#ffcf5c', 1.8);
      }
    }
  }
  state.pods = state.pods.filter((p) => !p.landed);

  // Rock spires and island peaks: scrape if you clip them, near-miss bonus
  // if you shave past close and fast.
  const hazards = [
    ...state.world.spires.map((s) => ({ x: s.x, z: s.z, top: s.height, r: s.width + 12 })),
    ...state.world.islands.filter((i) => !i.home)
      .map((i) => ({ x: i.x, z: i.z, top: i.height + 18, r: i.radius * 0.42 })),
  ];
  for (const hz of hazards) {
    if (prevZ < hz.z && plane.z >= hz.z) {
      const dx = Math.abs(plane.x - hz.x);
      if (plane.y < hz.top && dx < hz.r) {
        if (state.scrapeCooldown <= 0) {
          plane.hull -= 14; state.stats.scrapes++;
          state.scrapeCooldown = 1.6; state.shake = 1;
          state.combo = 0;
          burst(plane.x, plane.y, plane.z + 30, '#ffb02e', 30, 36);
          sound.scrape();
          banner('ROCK STRIKE!', 'Hull torn — climb and keep her flying', '#ff6b5e', 2.2);
          announce('Rock strike. Hull damaged.');
        }
      } else if (plane.y < hz.top + 46 && dx < hz.r + 58 && plane.speed > 96) {
        state.stats.nearMisses++;
        state.stats.nearPoints += 60;
        state.score += 60;
        banner('NEAR MISS +60', 'That pine nearly took the paint off', '#ffe08a', 1.4);
      }
    }
  }
  // Bird flocks crossing the lane.
  for (const bird of state.world.birds) {
    if (prevZ < bird.z && plane.z >= bird.z) {
      const dx = Math.abs(plane.x - bird.x), dy = Math.abs(plane.y - bird.y);
      if (dx < 26 && dy < 26 && state.scrapeCooldown <= 0) {
        plane.hull -= 6; state.stats.scrapes++;
        state.scrapeCooldown = 1.6; state.shake = 0.8;
        sound.scrape();
        banner('BIRD STRIKE!', 'Gulls everywhere — hull dented', '#ffcf5c', 1.8);
      } else if (dx < 70 && dy < 60) {
        state.stats.nearMisses++;
        state.stats.nearPoints += 40;
        state.score += 40;
      }
    }
  }
  if (plane.hull <= 0) {
    plane.hull = 0;
    finishPatrol('DITCHED IN THE CHANNEL');
    return;
  }

  // Landing: cross the threshold of the home strip.
  if (state.phase === 'landing' && prevZ < state.world.finishZ + 60 && plane.z >= state.world.finishZ + 60) {
    const centred = Math.abs(plane.x) < 46;
    if (plane.y <= 58 && centred) {
      const points = plane.y <= 34 ? 650 : 430;
      state.stats.landingPoints = points;
      state.stats.landingLabel = plane.y <= 34 ? 'Greased it on' : 'Firm but fair';
      state.score += points;
      burst(plane.x, 14, plane.z + 60, '#ffe08a', 48, 44);
      finishPatrol('HOME SAFE — PATROL COMPLETE');
    } else if (plane.y > 120) {
      state.stats.landingLabel = 'Too high — flew the strip';
      finishPatrol('OVERSHOT THE HOME STRIP');
    } else {
      state.stats.landingLabel = centred ? 'Floated long' : 'Off the centreline';
      state.stats.landingPoints = 160;
      state.score += 160;
      finishPatrol('DOWN, IF NOT PRETTY');
    }
  }
}

function handleKeys() {
  if (input.took('m')) {
    sound.ensure();
    state.muted = sound.toggleMute();
    banner(state.muted ? 'SOUND OFF' : 'SOUND ON', '', '#eafcff', 1.1);
  }
  if (input.took('f')) {
    state.camera = state.camera === 'chase' ? 'cockpit' : 'chase';
    banner(state.camera === 'cockpit' ? 'COCKPIT VIEW' : 'CHASE VIEW',
      state.camera === 'cockpit' ? 'Instruments lit — mind the ring ahead' : 'Seaplane in frame, floats and all',
      '#eafcff', 1.4);
  }
  if (state.phase === 'title') {
    if (input.took('enter') || input.took('space')) startPatrol();
  } else if (state.phase === 'debrief') {
    if (input.took('r') || input.took('enter')) startPatrol();
  } else {
    if (input.took('p')) state.paused = !state.paused;
    if (input.took('r')) startPatrol();
    if (!state.paused && input.took('space')) { sound.ensure(); dropPod(); }
  }
  input.drain();
}

// ---- Deterministic screenshot presets (?shot=title|play|cockpit|debrief) ----
function applyShot(name) {
  const s = freshState();
  state = s;
  if (name === 'title') {
    s.time = 6.4;
    s.plane.z = 980; s.plane.x = -46; s.plane.y = 142;
    s.plane.bank = 0.34; s.plane.pitchVis = 0.18; s.plane.heading = 33;
    s.horizonY = H * 0.42 - 12;
    return;
  }
  s.phase = 'flying';
  s.time = 47.2;
  s.timeLeft = 96;
  s.score = 3980;
  s.combo = 5;
  s.nextGate = 7;
  s.world.gates.forEach((g, i) => { if (i < 7) g.state = 'hit'; });
  s.world.rafts[0].saved = true;
  s.world.rafts[1].saved = true;
  const gate = s.world.gates[7];
  s.plane.x = gate.x - 26;
  s.plane.y = gate.y + 9;
  s.plane.z = gate.z - 360;
  s.plane.bank = 0.38;
  s.plane.pitchVis = 0.24;
  s.plane.vs = 18;
  s.plane.speed = 121;
  s.plane.heading = 38;
  s.plane.hull = 86;
  s.plane.pods = 3;
  s.plane.boosting = true;
  s.horizonY = H * 0.42 - 18;
  // A supply pod already away under its canopy, drifting toward the raft.
  s.pods.push({ x: gate.x - 118, y: 74, z: gate.z + 96, vy: -20, vz: 30 });
  s.banner = { title: 'DEAD CENTRE!', sub: 'Herons Rest · +470 · combo ×5', colour: '#ffe08a', until: 999 };
  s.stats = {
    gatesHit: 7, centreHits: 3, raftsSaved: 2, bestCombo: 5, nearMisses: 4,
    podsDropped: 2, scrapes: 1, topSpeed: 132, gatePoints: 880,
    centrePoints: 540, raftPoints: 840, comboPoints: 270, nearPoints: 160,
    landingPoints: 0, timePoints: 0, hullPoints: 0, landingLabel: '—',
  };
  if (name === 'cockpit') {
    s.camera = 'cockpit';
    s.plane.z = gate.z - 430;
    s.plane.bank = -0.3;
    s.banner = null;
  }
  if (name === 'debrief') {
    s.phase = 'landing';
    s.nextGate = COURSE.gates;
    s.world.gates.forEach((g, i) => { g.state = i === 8 ? 'missed' : 'hit'; });
    s.world.rafts.forEach((r, i) => { r.saved = i < 4; });
    s.plane.x = 6; s.plane.y = 30; s.plane.z = s.world.finishZ + 320;
    s.plane.bank = 0.04; s.plane.pitchVis = -0.1; s.plane.speed = 64;
    s.plane.hull = 78; s.plane.pods = 1; s.plane.heading = 25;
    s.timeLeft = 41; s.score = 5210; s.banner = null;
    s.stats = {
      gatesHit: 11, centreHits: 5, raftsSaved: 4, bestCombo: 7, nearMisses: 6,
      podsDropped: 5, scrapes: 1, topSpeed: 138, gatePoints: 2420,
      centrePoints: 980, raftPoints: 1560, comboPoints: 945, nearPoints: 320,
      landingPoints: 650, timePoints: 246, hullPoints: 312,
      landingLabel: 'Greased it on',
    };
    s.phase = 'debrief';
    s.endTitle = 'HOME SAFE — PATROL COMPLETE';
    s.horizonY = H * 0.42 + 8;
  }
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) applyShot(shot);

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!shot) {
    handleKeys();
    update(dt);
  }
  drawScene(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  else if (state.phase === 'debrief') drawDebrief(ctx, state);
  else drawHud(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
