// Tideglass Rescue — tuning, palette and naming. All names are original to this game.
export const W = 1280, H = 720;
export const COURSE = {
  gates: 12,
  gateSpacing: 460,
  firstGateZ: 620,
  gateRadius: 46,
  raftCount: 5,
  timeLimit: 165,
  cruiseSpeed: 92,       // knots-ish, shown on the HUD
  boostSpeed: 138,
  brakeSpeed: 58,
  worldPerKnot: 1.55,    // world units per second at 1 knot
  minAlt: 14,
  maxAlt: 340,
  laneHalfWidth: 330,
};
export const PALETTE = {
  skyTop: '#2e7fb8', skyMid: '#79c2e0', skyLow: '#d9f0e8',
  seaDeep: '#0d5a73', seaMid: '#12809b', seaFoam: '#bfeef2',
  sand: '#eed9a4', grass: '#4da65a', grassDark: '#2f7d43', pine: '#1e5c38',
  rock: '#6b7a7d', rockDark: '#46555a',
  ring: '#ffb02e', ringHot: '#ffe08a', ringDone: '#52e0a4',
  hullRed: '#d63b2f', hullCream: '#fff6e6', hullTeal: '#0f7d8c',
  ink: '#0b2432', panel: 'rgba(8,38,52,0.82)', panelLine: 'rgba(150,225,235,0.55)',
  hudText: '#eafcff', hudDim: '#9fd4de', warn: '#ffcf5c', danger: '#ff6b5e',
};
export const GATE_NAMES = [
  'Harbour Mouth', 'Gullwing Bend', 'Kelp Shallows', 'Lantern Rock',
  'Twin Pines', 'Foam Channel', 'Herons Rest', 'Breaker Line',
  'Saltmarsh Turn', 'Beacon Hill', 'Glasswater', 'Home Strip Approach',
];
export const RAFT_NAMES = ['Raft Kestrel', 'Raft Mallow', 'Raft Brine', 'Raft Sorrel', 'Raft Tern'];
export const ISLAND_NAMES = [
  'Pell Isle', 'Marrow Cay', 'Sorrel Island', 'Brine Holm', 'Tern Rock',
  'Mallow Isle', 'Kelp Cay', 'Herons Holm', 'Lantern Isle', 'Glasswater Cay',
];
export const SHORTCUTS = [
  ['A / D', 'roll'], ['W / S', 'pitch'], ['SHIFT', 'boost'], ['C', 'brake'],
  ['SPACE', 'drop pod'], ['F', 'camera'], ['P', 'pause'], ['R', 'restart'], ['M', 'sound'],
];
export function gradeFor(score, gatesHit, raftsSaved) {
  if (score >= 5200 && gatesHit >= 11) return 'S — Harbourmaster';
  if (score >= 4000) return 'A — Rescue Captain';
  if (score >= 2900) return 'B — Patrol Pilot';
  if (score >= 1800) return 'C — Ferry Hand';
  if (score >= 900) return 'D — Deck Cadet';
  return 'E — Still Learning the Tides';
}
