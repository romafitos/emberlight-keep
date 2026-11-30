// Day/night clock: 90 s of day, 60 s of night, three nights to rescue.
// Rain falls on day 2 (the fire burns faster); night 3 brings thick fog.
// The sun/moon arc position is the clock the judge reads in one second.
import { CFG } from './config.js';

export function makeClock() {
  return { day: 1, t: 0, rain: false, fog: 0 };
}

export function clockPhase(clock) {
  return clock.t < CFG.dayLen ? 'day' : 'night';
}

export function clockIsNight(clock) {
  return clockPhase(clock) === 'night';
}

// 0..1 across the current half (day or night) — drives the arc dial.
export function clockArc(clock) {
  if (clockPhase(clock) === 'day') return clock.t / CFG.dayLen;
  return (clock.t - CFG.dayLen) / CFG.nightLen;
}

export function clockLabel(clock) {
  if (clockPhase(clock) === 'day') return 'DAY ' + clock.day + ' — SIANG';
  return 'NIGHT ' + clock.day + ' — MALAM';
}

// 0 = full daylight, 1 = deepest night. Dawn/dusk ease through the edges.
export function darkness(clock) {
  const a = clockArc(clock);
  if (clockPhase(clock) === 'day') {
    if (a > 0.86) return (a - 0.86) / 0.14 * 0.45;
    if (a < 0.06) return (0.06 - a) / 0.06 * 0.25;
    return 0;
  }
  let d = 0.82;
  if (a < 0.1) d = 0.45 + a * 3.7;
  if (a > 0.9) d = 0.82 - (a - 0.9) * 4.0;
  return d + clock.fog * 0.1;
}

export function updateClock(clock, dt) {
  clock.t += dt;
  const span = CFG.dayLen + CFG.nightLen;
  if (clock.t >= span) {
    clock.t -= span;
    clock.day += 1;
    clock.rain = clock.day === 2;
    clock.fog = clock.day >= 3 ? 0.55 : 0;
    return 'dawn';
  }
  if (clock.day === 2 && clockPhase(clock) === 'day') clock.rain = true;
  if (clock.day === 2 && clockPhase(clock) === 'night') clock.rain = false;
  return null;
}
