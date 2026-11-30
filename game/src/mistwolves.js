// Mist wolves: they do not walk straight at the player. They orbit the
// edge of the firelight and only close in when the fire is weak, out, or
// the player steps outside the light. That orbit is the whole threat
// design — what you built decides how safe you are.
import { CFG } from './config.js';
import { fireRadius } from './fire.js';

export function makeWolves() {
  return [];
}

export function spawnNightWolves(S) {
  const n = 1 + S.clock.day; // night 1: 2, night 2: 3, night 3: 4
  const f = S.fire;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + S.clock.day;
    S.wolves.push({
      x: f.x + Math.cos(a) * 320,
      y: f.y + Math.sin(a) * 320,
      angle: a,
      hp: CFG.wolfHp,
      cd: 0,
      state: 'orbit',
      howled: false,
    });
  }
  S.toast('Malam ' + S.clock.day + ' — serigala-kabut datang!', 3);
  S.audio.howl();
}

function blockedByWall(S, x, y) {
  for (const s of S.structures) {
    if (s.type !== 'wall') continue;
    if (Math.hypot(s.x - x, s.y - y) < CFG.wallR + 10) return s;
  }
  return null;
}

export function updateWolves(S, dt) {
  const p = S.player;
  const f = S.fire;
  const R = fireRadius(f);
  const pInLight = Math.hypot(p.x - f.x, p.y - f.y) < R;
  const fireWeak = !f.lit || f.fuel < 25;

  for (const w of S.wolves) {
    if (w.hp <= 0) continue;
    if (w.cd > 0) w.cd -= dt;
    const dFire = Math.hypot(w.x - f.x, w.y - f.y);
    const dPlay = Math.hypot(w.x - p.x, w.y - p.y);

    // Traps: step on one and it is over for this wolf.
    for (const s of S.structures) {
      if (s.type === 'trap' && s.hp > 0 && Math.hypot(s.x - w.x, s.y - w.y) < CFG.trapR + 12) {
        s.hp = 0;
        w.hp -= CFG.trapDmg;
        S.floaters.push({ x: w.x, y: w.y - 24, text: 'PERANGKAP!', t: 0 });
        S.audio.trap();
        if (w.hp <= 0) S.stats.wolvesDown += 1;
      }
      if (s.type === 'fence' && s.hp > 0 && Math.hypot(s.x - w.x, s.y - w.y) < CFG.fenceR + 12) {
        s.hp -= 1;
        w.hp -= CFG.fenceDmg;
        w.x += (w.x - s.x) * 0.4;
        w.y += (w.y - s.y) * 0.4;
        S.audio.thorn();
        if (w.hp <= 0) S.stats.wolvesDown += 1;
      }
    }
    if (w.hp <= 0) continue;

    const torchR = p.torch ? CFG.torchR : 0;
    const hunt = fireWeak || !pInLight || !f.lit;
    let tx;
    let ty;
    let speed = CFG.wolfSpeed;
    if (hunt && dPlay > 30) {
      // Close in on the player, but never through a wall.
      tx = p.x;
      ty = p.y;
      const wall = blockedByWall(S, w.x + (tx - w.x) * 0.05, w.y + (ty - w.y) * 0.05);
      if (wall) {
        wall.hp -= 2 * dt;
        tx = w.x + (w.x - wall.x);
        ty = w.y + (w.y - wall.y);
        speed *= 0.4;
      }
      // A lit torch keeps them at arm's length while the fire lives.
      if (f.lit && torchR > 0 && dPlay < torchR + 18) {
        tx = w.x + (w.x - p.x);
        ty = w.y + (w.y - p.y);
      }
    } else {
      // Orbit the rim of the light, waiting.
      w.angle += dt * 0.35;
      const orbitR = Math.max(R + CFG.wolfOrbitGap, 90);
      tx = f.x + Math.cos(w.angle) * orbitR;
      ty = f.y + Math.sin(w.angle) * orbitR;
      speed *= 0.8;
    }
    const dx = tx - w.x;
    const dy = ty - w.y;
    const d = Math.hypot(dx, dy);
    if (d > 2) {
      w.x += (dx / d) * speed * dt;
      w.y += (dy / d) * speed * dt;
    }
    // Keep the pack from stacking on one pixel: nudge apart.
    for (const o of S.wolves) {
      if (o === w || o.hp <= 0) continue;
      const ox = w.x - o.x;
      const oy = w.y - o.y;
      const od = Math.hypot(ox, oy);
      if (od > 0.1 && od < 26) {
        w.x += (ox / od) * 14 * dt;
        w.y += (oy / od) * 14 * dt;
      }
    }
    // Bite when close enough.
    if (dPlay < 30 && w.cd <= 0 && !p.dead) {
      w.cd = CFG.wolfAttackCd;
      p.hp -= CFG.wolfAttackDmg;
      p.hurtT = 0.5;
      S.shake = 7;
      S.audio.bite();
      S.floaters.push({ x: p.x, y: p.y - 28, text: '-' + CFG.wolfAttackDmg, t: 0 });
      if (p.hp <= 0) { p.hp = 0; p.dead = true; S.screen = 'over'; }
    }
  }
  // Prune the dead and the structures they destroyed.
  S.wolves = S.wolves.filter((w) => w.hp > 0);
  S.structures = S.structures.filter((s) => s.hp > 0);
}

// At dawn the pack gives up and melts back into the mist.
export function retreatWolves(S, dt) {
  for (const w of S.wolves) {
    const dx = w.x - S.fire.x;
    const dy = w.y - S.fire.y;
    const d = Math.hypot(dx, dy) || 1;
    w.x += (dx / d) * 60 * dt;
    w.y += (dy / d) * 60 * dt;
  }
}
