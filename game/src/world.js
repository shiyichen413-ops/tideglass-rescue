// The archipelago: survey rings to thread, rafts waiting for supply pods,
// pine islands, rock spires, a lighthouse and the home airstrip at the end.
import { COURSE, GATE_NAMES, RAFT_NAMES, ISLAND_NAMES } from './config.js';
import { mulberry32 } from './rng.js';

export function buildWorld(seed = 20261220) {
  const rand = mulberry32(seed);
  const gates = [];
  for (let i = 0; i < COURSE.gates; i++) {
    const t = i / (COURSE.gates - 1);
    gates.push({
      index: i,
      name: GATE_NAMES[i],
      x: Math.sin(i * 1.35) * 150 + (rand() - 0.5) * 60,
      y: 120 + Math.sin(i * 0.9 + 0.6) * 55 + rand() * 26,
      z: COURSE.firstGateZ + i * COURSE.gateSpacing,
      radius: COURSE.gateRadius - t * 8,
      state: 'pending', // pending | hit | missed
      centreBonus: 0,
    });
  }
  const finishZ = gates[gates.length - 1].z + 720;
  const islands = [];
  for (let i = 0; i < 26; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    islands.push({
      name: ISLAND_NAMES[i % ISLAND_NAMES.length],
      x: side * (190 + rand() * 460),
      z: 240 + i * (finishZ / 24) + rand() * 220,
      radius: 90 + rand() * 150,
      height: 26 + rand() * 74,
      pines: 5 + Math.floor(rand() * 9),
      seed: rand() * 1000,
      lighthouse: i === 7 || i === 19,
      village: i === 3 || i === 14 || i === 22,
    });
  }
  // Home island carries the landing strip, dead ahead past the last ring.
  islands.push({
    name: 'Home Strip', x: 0, z: finishZ + 260, radius: 330, height: 30,
    pines: 14, seed: 77, lighthouse: true, village: true, home: true,
  });
  const rafts = [];
  for (let i = 0; i < COURSE.raftCount; i++) {
    const gate = gates[1 + i * 2];
    rafts.push({
      name: RAFT_NAMES[i],
      x: gate.x + (i % 2 === 0 ? 120 : -130),
      z: gate.z + 210,
      saved: false,
      flarePhase: rand() * Math.PI * 2,
    });
  }
  const spires = [];
  for (let i = 0; i < 16; i++) {
    spires.push({
      x: (rand() - 0.5) * 560,
      z: 700 + rand() * (finishZ - 900),
      height: 70 + rand() * 130,
      width: 16 + rand() * 22,
    });
  }
  const clouds = [];
  for (let i = 0; i < 42; i++) {
    clouds.push({
      x: (rand() - 0.5) * 1500,
      y: 240 + rand() * 190,
      z: rand() * (finishZ + 900),
      scale: 60 + rand() * 130,
      drift: 2 + rand() * 5,
    });
  }
  const birds = [];
  for (let i = 0; i < 9; i++) {
    birds.push({
      x: (rand() - 0.5) * 420, y: 130 + rand() * 110,
      z: 900 + i * 640 + rand() * 300, phase: rand() * Math.PI * 2,
    });
  }
  return { gates, islands, rafts, spires, clouds, birds, finishZ };
}

// Wind over the channel: a slow swell plus a gust that builds every ~18 s.
export function windAt(time) {
  const swell = Math.sin(time * 0.35) * 9;
  const gustCycle = (time % 18) / 18;
  const gust = gustCycle > 0.72 ? Math.sin((gustCycle - 0.72) / 0.28 * Math.PI) * 26 : 0;
  return { lateral: swell + gust * (Math.sin(time * 0.11) > 0 ? 1 : -1), gusting: gust > 12 };
}
