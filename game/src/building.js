// Placed structures: walls that block wolves, spike fences that wound
// them, traps that end them, lanterns that hold light, lean-tos that rest
// you. Placement snaps to the ground and refuses water and the fire pit.
import { CFG } from './config.js';
import { terrainAt } from './world.js';

const RADIUS = { wall: CFG.wallR, fence: CFG.fenceR, trap: CFG.trapR, lantern: 16, leanto: 34 };
const HP = { wall: CFG.wallHp, fence: 3, trap: 1, lantern: 99, leanto: 99 };

export function makeStructures() {
  return [];
}

export function canPlace(S, type, x, y) {
  if (Math.hypot(x - S.fire.x, y - S.fire.y) < 60) return false;
  const t = terrainAt(x, y, S.world.seed);
  if (t === 'water' || t === 'lake') return false;
  if (x < 50 || y < 50 || x > CFG.worldW - 50 || y > CFG.worldH - 50) return false;
  for (const s of S.structures) {
    if (Math.hypot(s.x - x, s.y - y) < RADIUS[type] + RADIUS[s.type] - 6) return false;
  }
  return true;
}

export function placeStructure(S, type, x, y) {
  if (!canPlace(S, type, x, y)) return false;
  S.structures.push({ type, x, y, hp: HP[type], maxHp: HP[type] });
  S.stats.built += 1;
  S.audio.build();
  return true;
}

export function structureRadius(type) {
  return RADIUS[type] || 20;
}
