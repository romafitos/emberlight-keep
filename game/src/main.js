// Emberlight Keep — boot, fixed-timestep loop, screen flow.
// One update() owns the whole frame: clock -> player -> fire -> wolves.
// Everything else only draws. The headless playtest drives this same
// update() through window.__ember, so a tested path is the real path.
import { CFG } from './config.js';
import { mulberry32 } from './random.js';
import { makeWorld } from './world.js';
import { makeClock, updateClock, clockIsNight, clockPhase } from './daynight.js';
import { makePlayer, updatePlayer, eatCooked } from './player.js';
import { makeFire, updateFire, feedFire } from './fire.js';
import { makeWolves, spawnNightWolves, updateWolves, retreatWolves } from './mistwolves.js';
import { makeInventory } from './inventory.js';
import { makeStructures, placeStructure, canPlace } from './building.js';
import { recipeById, craft } from './crafting.js';
import { makeInput, bindInput, pressed, releaseSeen } from './input.js';
import { makeAudio, soundboard } from './audio.js';
import { drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { applyShot } from './shots.js';

const STEP = 1 / 60;

function makeState(seed) {
  const world = makeWorld(seed);
  const S = {
    seed,
    world,
    clock: makeClock(),
    player: makePlayer(world.camp.x + 40, world.camp.y + 60),
    fire: makeFire(world.camp.x, world.camp.y),
    wolves: makeWolves(),
    structures: makeStructures(),
    inv: makeInventory(),
    input: makeInput(),
    audio: makeAudio(),
    camera: { x: 0, y: 0 },
    screen: 'title',
    craftOpen: false,
    placeMode: null,
    eatQueued: false,
    floaters: [],
    toastMsg: '',
    toastT: 0,
    shake: 0,
    time: 0,
    stats: { gathered: 0, built: 0, wolvesDown: 0, nights: 0 },
    ui: { recipeRects: [] },
    shot: null,
    prevPhase: 'day',
  };
  S.toast = (msg, secs) => { S.toastMsg = msg; S.toastT = secs || 3; };
  Object.assign(S.audio, soundboard(S));
  return S;
}

function update(S, dt) {
  S.time += dt;
  if (S.screen !== 'play') return;
  updateClock(S.clock, dt);
  const phase = clockPhase(S.clock);
  if (phase === 'night' && S.prevPhase === 'day') spawnNightWolves(S);
  if (phase === 'day' && S.prevPhase === 'night') {
    S.stats.nights += 1;
    retreatWolves(S, dt);
    S.toast('Malam ' + (S.clock.day - 1) + ' selamat! Fajar datang.', 4);
    S.audio.dawn();
    if (S.clock.day > CFG.totalNights) {
      S.screen = 'rescued';
      S.audio.rescued();
    }
  }
  S.prevPhase = phase;
  if (S.screen !== 'play') return;

  updatePlayer(S, dt);
  updateFire(S, dt);
  if (clockIsNight(S.clock)) updateWolves(S, dt);
  else if (S.wolves.length) retreatWolves(S, dt);

  for (const f of S.floaters) f.t += dt;
  S.floaters = S.floaters.filter((f) => f.t < 1.1);
  if (S.toastT > 0) S.toastT -= dt;
  if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 22);

  // Camera follows the player, clamped to the island.
  const p = S.player;
  S.camera.x = Math.max(0, Math.min(CFG.worldW - CFG.viewW, p.x - CFG.viewW / 2));
  S.camera.y = Math.max(0, Math.min(CFG.worldH - CFG.viewH, p.y - CFG.viewH / 2));
}

function handleKeys(S) {
  const inp = S.input;
  if (S.screen === 'title' && (pressed(inp, 'enter') || pressed(inp, ' '))) {
    S.screen = 'play';
    S.toast('Kumpulkan kayu — malam pertama segera tiba.', 4);
  }
  if ((S.screen === 'over' || S.screen === 'rescued') && pressed(inp, 'r')) {
    restart(S);
  }
  if (S.screen !== 'play') return;
  if (pressed(inp, 'b')) {
    S.craftOpen = !S.craftOpen;
    if (S.craftOpen) S.placeMode = null;
  }
  if (pressed(inp, 'escape')) {
    S.craftOpen = false;
    S.placeMode = null;
  }
  if (pressed(inp, 'f')) {
    const msg = feedFire(S);
    if (msg) S.toast(msg, 2.5);
  }
  if (pressed(inp, 'q')) S.eatQueued = true;
  if (pressed(inp, 'c')) {
    if (!eatCooked(S)) S.toast('Tidak ada ikan masak.', 2);
  }
  if (S.craftOpen) {
    const keys = ['1', '2', '3', '4', '5', '6', '7'];
    keys.forEach((k, i) => {
      if (pressed(inp, k)) {
        const r = recipeById(['torch', 'wall', 'fence', 'trap', 'cooked', 'lantern', 'leanto'][i]);
        if (r) {
          const msg = craft(S, r);
          if (msg) S.toast(msg, 2.5);
        }
      }
    });
  }
}

function handleClick(S) {
  const c = S.input.clicked;
  if (!c) return;
  S.input.clicked = null;
  if (S.screen === 'title') {
    S.screen = 'play';
    S.toast('Kumpulkan kayu — malam pertama segera tiba.', 4);
    return;
  }
  if (S.screen !== 'play') return;
  // Crafting panel clicks first.
  if (S.craftOpen) {
    for (const r of S.ui.recipeRects) {
      if (c.x >= r.x && c.x <= r.x + r.w && c.y >= r.y && c.y <= r.y + r.h) {
        const msg = craft(S, recipeById(r.id));
        if (msg) S.toast(msg, 2.5);
        return;
      }
    }
    S.craftOpen = false;
    return;
  }
  // Placement clicks.
  if (S.placeMode) {
    const wx = c.x + S.camera.x;
    const wy = c.y + S.camera.y;
    if (placeStructure(S, S.placeMode, wx, wy)) {
      S.toast('Terbangun!', 1.5);
      S.placeMode = null;
    } else {
      S.toast('Tidak bisa ditaruh di sini.', 2);
    }
    return;
  }
  // Click-to-move, unless the click landed on a HUD strip.
  if (c.y > 110 && c.y < CFG.viewH - 80) {
    S.input.moveTarget = { x: c.x + S.camera.x, y: c.y + S.camera.y };
  }
}

function restart(S) {
  const fresh = makeState(S.seed);
  for (const k of Object.keys(fresh)) S[k] = fresh[k];
  S.screen = 'play';
}

export function boot(canvas) {
  const params = new URLSearchParams(window.location.search);
  const seed = parseInt(params.get('seed') || '7', 10) || 7;
  const shot = params.get('shot');
  const S = makeState(seed);
  bindInput(S.input, canvas, () => {});
  if (shot) applyShot(S, shot);

  const ctx = canvas.getContext('2d');
  let acc = 0;
  let last = performance.now();
  let paints = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    handleKeys(S);
    handleClick(S);
    if (S.shot) {
      // Staged shots are frozen: fixed clock for every flicker, sway and
      // smoke wisp, so the same seed renders the same pixels every run.
      S.time = 1.5;
      S.fire.flick = 2.0;
    } else {
      acc += dt;
      while (acc >= STEP) {
        update(S, STEP);
        acc -= STEP;
      }
    }
    releaseSeen(S.input);
    ctx.clearRect(0, 0, CFG.viewW, CFG.viewH);
    drawWorld(S, ctx, S.time);
    drawHud(S, ctx);
    paints += 1;
    if (S.shot && paints >= 2) window.__shotReady = true;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Headless hooks: the playtest drives the real update() through these.
  window.__ember = {
    S,
    step(n) { for (let i = 0; i < n; i++) { handleKeys(S); handleClick(S); update(S, STEP); releaseSeen(S.input); } },
    start() { S.screen = 'play'; },
    teleport(x, y) { S.player.x = x; S.player.y = y; S.input.moveTarget = null; },
    give(kind, n) { S.inv[kind] = (S.inv[kind] || 0) + n; },
    setClock(day, t) { S.clock.day = day; S.clock.t = t; S.prevPhase = clockPhase(S.clock); },
    key(k, down) { S.input.keys[k] = down; },
    clickAt(x, y) { S.input.clicked = { x, y }; },
  };
  return S;
}

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game');
  if (canvas) boot(canvas);
});
