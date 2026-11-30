// Procedural island: one seeded pass decides terrain and resource nodes.
// Terrain is a pure function of position (radial falloff + noise), so the
// world is identical for a seed and cheap to query from anywhere.
import { CFG, PAL } from './config.js';
import { mulberry32, range, fbm } from './random.js';

export function terrainAt(x, y, seed) {
  const cx = CFG.worldW / 2;
  const cy = CFG.worldH / 2;
  const dx = (x - cx) / CFG.islandR;
  const dy = (y - cy) / CFG.islandR;
  const d = Math.sqrt(dx * dx + dy * dy);
  const n = fbm(x / 260, y / 260, seed);
  // The fishing lake: a calm ellipse north-west of camp.
  const lx = (x - 360) / 150;
  const ly = (y - 330) / 120;
  if (lx * lx + ly * ly < 1) return 'lake';
  if (d + n * 0.16 > 1.0) return 'water';
  if (d > 0.86) return 'sand';
  if (fbm(x / 190 + 40, y / 190 + 40, seed) > 0.28) return 'forest';
  return 'grass';
}

function landSpot(rng, seed, want) {
  for (let i = 0; i < 60; i++) {
    const x = range(rng, 90, CFG.worldW - 90);
    const y = range(rng, 90, CFG.worldH - 90);
    const t = terrainAt(x, y, seed);
    if (!want.includes(t)) continue;
    if (Math.hypot(x - CFG.campX, y - CFG.campY) < 120) continue;
    return { x, y };
  }
  return null;
}

export function makeWorld(seed) {
  const rng = mulberry32(seed);
  const nodes = [];
  const kinds = [
    ['tree', 46, ['grass', 'forest']],
    ['berry', 14, ['grass', 'forest']],
    ['rock', 18, ['grass', 'sand', 'forest']],
    ['drift', 10, ['sand']],
    ['fish', 6, ['lake']],
  ];
  for (const [kind, count, terrains] of kinds) {
    for (let i = 0; i < count; i++) {
      const spot = landSpot(rng, seed, terrains);
      if (!spot) continue;
      const hp = kind === 'tree' ? 3 : kind === 'rock' ? 3 : 1;
      nodes.push({ kind, x: spot.x, y: spot.y, hp, maxHp: hp, prog: 0, sway: rng() * 6.28 });
    }
  }
  return {
    seed,
    nodes,
    camp: { x: CFG.campX, y: CFG.campY },
    // Camp clearing stays grass: nothing spawns within 120 px of the fire.
  };
}

// Terrain colour lookup used by the pre-rendered ground layer.
export function terrainColor(t) {
  if (t === 'water') return PAL.waterDeep;
  if (t === 'sand') return PAL.sand;
  if (t === 'lake') return PAL.lake;
  if (t === 'forest') return PAL.forest;
  return PAL.grass;
}
