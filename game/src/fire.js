// The signal fire: the one safe zone. Fuel drains every second, faster in
// rain; the light radius shrinks with the fuel, so the safe zone visibly
// closes in. F feeds it one wood at a time; an empty fire can be relit
// for two wood. A dead fire is how nights are lost.
import { CFG } from './config.js';

export function makeFire(x, y) {
  return { x, y, fuel: 70, lit: true, flick: 0 };
}

export function fireRadius(fire) {
  if (!fire.lit) return 0;
  return CFG.fireBaseR + fire.fuel * CFG.fireFuelR;
}

export function updateFire(S, dt) {
  const f = S.fire;
  f.flick += dt * 7;
  if (!f.lit) return;
  const drain = CFG.fuelDrain * (S.clock.rain ? CFG.fuelRainMult : 1);
  f.fuel -= drain * dt;
  if (f.fuel <= 0) {
    f.fuel = 0;
    f.lit = false;
    S.toast('Api padam! Serigala berani mendekat.', 3);
    S.audio.fireOut();
  }
}

// Feed or relight. Returns a short message for the toast line.
export function feedFire(S) {
  const f = S.fire;
  const p = S.player;
  const d = Math.hypot(p.x - f.x, p.y - f.y);
  if (d > 110) return null;
  if (!f.lit) {
    if (S.inv.wood >= CFG.relightWood) {
      S.inv.wood -= CFG.relightWood;
      f.lit = true;
      f.fuel = 35;
      S.audio.ignite();
      return 'Api menyala lagi!';
    }
    return 'Butuh 2 kayu untuk menyalakan api.';
  }
  if (S.inv.wood >= 1 && f.fuel < CFG.fuelMax) {
    S.inv.wood -= 1;
    f.fuel = Math.min(CFG.fuelMax, f.fuel + CFG.fuelPerWood);
    S.audio.feed();
    return 'Kayu masuk api. Cahaya membesar.';
  }
  if (f.fuel >= CFG.fuelMax) return 'Api sudah penuh.';
  return 'Tidak ada kayu.';
}
