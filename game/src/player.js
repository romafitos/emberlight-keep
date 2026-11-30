// The survivor: walk/sprint with stamina, hunger that always falls, and
// gathering by holding E on the nearest node. Eating is Q (berries) and
// the cooked-fish hotkey is handled by the HUD; both are plain functions
// here so the headless playtest can drive them.
import { CFG } from './config.js';
import { moveVec, keyDown } from './input.js';
import { invAdd } from './inventory.js';

export function makePlayer(x, y) {
  return {
    x, y, hp: CFG.healthMax, hunger: CFG.hungerMax, stamina: CFG.staminaMax,
    facing: 1, moving: false, sprinting: false, torch: false,
    chopNode: null, chopT: 0, swing: 0, hurtT: 0, dead: false,
  };
}

export function nearestNode(S, maxD) {
  let best = null;
  let bestD = maxD;
  for (const n of S.world.nodes) {
    if (n.hp <= 0) continue;
    const d = Math.hypot(n.x - S.player.x, n.y - S.player.y);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

const YIELD = { tree: ['wood', 2], berry: ['berry', 3], rock: ['stone', 2], drift: ['wood', 2], fish: ['fish', 1] };
const NEED = { tree: CFG.chopSeconds, berry: 0.4, rock: CFG.chopSeconds, drift: 0.4, fish: CFG.fishSeconds };

export function updatePlayer(S, dt) {
  const p = S.player;
  const inp = S.input;
  if (p.dead) return;

  // Movement: keys first, click-to-move second.
  const mv = moveVec(inp);
  const sprint = (keyDown(inp, 'shift')) && p.stamina > 1;
  let vx = 0;
  let vy = 0;
  if (mv) { vx = mv.x; vy = mv.y; }
  else if (inp.moveTarget) {
    const dx = inp.moveTarget.x - p.x;
    const dy = inp.moveTarget.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 8) inp.moveTarget = null;
    else { vx = dx / d; vy = dy / d; }
  }
  const speed = sprint ? CFG.sprintSpeed : CFG.walkSpeed;
  p.moving = (vx !== 0 || vy !== 0);
  p.sprinting = p.moving && sprint;
  if (p.moving) {
    p.x += vx * speed * dt;
    p.y += vy * speed * dt;
    p.facing = vx < 0 ? -1 : vx > 0 ? 1 : p.facing;
    p.swing += dt * (sprint ? 14 : 9);
    if (sprint) p.stamina = Math.max(0, p.stamina - CFG.staminaSprintDrain * dt);
  } else {
    p.swing = 0;
  }
  // Stamina recovers faster beside the lean-to.
  let regen = CFG.staminaRegen;
  for (const s of S.structures) {
    if (s.type === 'leanto' && Math.hypot(s.x - p.x, s.y - p.y) < 90) regen *= 2.2;
  }
  if (!sprint) p.stamina = Math.min(CFG.staminaMax, p.stamina + regen * dt);
  p.x = Math.max(40, Math.min(CFG.worldW - 40, p.x));
  p.y = Math.max(40, Math.min(CFG.worldH - 40, p.y));

  // Hunger always falls; empty hunger bleeds health.
  p.hunger = Math.max(0, p.hunger - CFG.hungerDrain * dt);
  if (p.hunger <= 0) p.hp -= CFG.hungerStarveDps * dt;
  if (p.hurtT > 0) p.hurtT -= dt;

  // Gathering: hold E (or hold mouse) on the nearest node in range.
  // Never while placing a structure or while the craft panel is open.
  const wantGather = (keyDown(inp, 'e') || inp.mouseDown) && !S.placeMode;
  const node = nearestNode(S, CFG.gatherRange);
  if (wantGather && node && !S.craftOpen) {
    p.chopNode = node;
    p.chopT += dt;
    if (p.chopT >= NEED[node.kind]) {
      p.chopT = 0;
      node.hp -= 1;
      const [kind, n] = YIELD[node.kind];
      invAdd(S.inv, kind, n);
      S.floaters.push({ x: node.x, y: node.y - 20, text: '+' + n + ' ' + kind, t: 0 });
      S.audio.pickup();
      if (node.kind === 'tree' || node.kind === 'rock') S.audio.chop();
      if (node.hp <= 0) S.stats.gathered += 1;
    }
  } else {
    p.chopNode = null;
    p.chopT = 0;
  }

  // Eat a berry with Q.
  if (S.eatQueued) {
    S.eatQueued = false;
    if (S.inv.berry > 0 && p.hunger < CFG.hungerMax) {
      S.inv.berry -= 1;
      p.hunger = Math.min(CFG.hungerMax, p.hunger + CFG.berryHunger);
      S.audio.eat();
    }
  }
  if (p.hp <= 0) {
    p.hp = 0;
    p.dead = true;
    S.screen = 'over';
  }
}

export function eatCooked(S) {
  const p = S.player;
  if (S.inv.cooked > 0 && (p.hunger < CFG.hungerMax || p.hp < CFG.healthMax)) {
    S.inv.cooked -= 1;
    p.hunger = Math.min(CFG.hungerMax, p.hunger + CFG.cookedHunger);
    p.hp = Math.min(CFG.healthMax, p.hp + CFG.cookedHeal);
    S.audio.eat();
    return true;
  }
  return false;
}
