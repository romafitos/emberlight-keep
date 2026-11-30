// Deterministic staged shots: ?shot=day|night|craft|dawn&seed=N.
// Each shot sets the exact state (no autopilot, no free play), then the
// frame is rendered twice and window.__shotReady flips true. Same seed,
// same pixels, every run.
import { CFG } from './config.js';
import { clockPhase } from './daynight.js';
import { spawnNightWolves } from './mistwolves.js';
import { recipeById, craft } from './crafting.js';

function nearTree(S) {
  // The tree nearest the camp fire, so player + tree + fire share one frame.
  let best = null;
  let bd = 1e9;
  for (const n of S.world.nodes) {
    if (n.kind !== 'tree' || n.hp <= 0) continue;
    const d = Math.hypot(n.x - S.fire.x, n.y - S.fire.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

function addStructure(S, type, x, y) {
  S.structures.push({ type, x, y, hp: 99, maxHp: 99 });
}

export function applyShot(S, name) {
  const p = S.player;
  S.shot = name;
  S.screen = 'play';
  S.craftOpen = false;
  S.placeMode = null;
  S.wolves = [];
  S.structures = [];
  S.floaters = [];

  if (name === 'day') {
    // Cover: bright day, mid-chop, full-ish vitals, fire + lean-to + spikes,
    // one wolf lurking at the treeline, sun high on the arc.
    S.clock.day = 1;
    S.clock.t = 42;
    S.clock.rain = false;
    p.x = 700; p.y = 520;
    p.hp = 100; p.hunger = 92; p.stamina = 88;
    S.inv.wood = 6; S.inv.stone = 2; S.inv.berry = 4; S.inv.fish = 1; S.inv.cooked = 0;
    S.fire.fuel = 80; S.fire.lit = true;
    addStructure(S, 'leanto', 880, 540);
    addStructure(S, 'fence', 720, 690);
    addStructure(S, 'fence', 880, 690);
    addStructure(S, 'lantern', 740, 660);
    const tree = nearTree(S);
    if (tree) {
      p.x = tree.x - 52; p.y = tree.y + 8;
      p.facing = 1;
      p.chopNode = tree;
      p.chopT = 0.3;
      tree.prog = 0.55;
      tree.hp = 2;
    }
    // Torch in hand: the player reads as a lit figure next to the fire,
    // not a yellow dot. Staging only — the shot is frozen, no gameplay.
    p.torch = true;
    // Frame the player mid-chop with the fire beside them.
    const midX = (p.x + S.fire.x) / 2;
    const midY = (p.y + S.fire.y) / 2;
    S.camera.x = Math.max(0, Math.min(CFG.worldW - CFG.viewW, midX - CFG.viewW / 2));
    S.camera.y = Math.max(0, Math.min(CFG.worldH - CFG.viewH, midY - CFG.viewH / 2));
    // One BIG mist wolf on the right-hand treeline, placed in screen
    // space so it always lands clear of the API SINYAL panel (top-right)
    // and the toast (centre): full silhouette, amber eyes, facing camp.
    S.wolves.push({
      x: S.camera.x + 955, y: S.camera.y + 195, angle: 0, hp: 50, cd: 0,
      state: 'lurk', howled: true, scale: 2.4, flip: true,
    });
    S.toast('Siang hari — kumpulkan kayu sebelum malam.', 4);
  } else if (name === 'night') {
    // Night: the ring of firelight in blue dark, player + torch inside,
    // three wolves circling the rim, hunger half gone, moon high.
    S.clock.day = 1;
    S.clock.t = CFG.dayLen + 30;
    S.clock.rain = false;
    p.x = S.fire.x + 30; p.y = S.fire.y + 40;
    p.hp = 86; p.hunger = 50; p.stamina = 70;
    p.torch = true;
    S.inv.wood = 4; S.inv.stone = 3; S.inv.berry = 2; S.inv.fish = 0; S.inv.cooked = 1;
    S.fire.fuel = 55; S.fire.lit = true;
    addStructure(S, 'leanto', 880, 540);
    addStructure(S, 'wall', 700, 700);
    spawnNightWolves(S);
    // Snap the pack onto the rim of the light so all three read in-frame.
    const rim = 70 + S.fire.fuel * 1.5 + 42;
    S.wolves.forEach((w, i) => {
      const a = (i / S.wolves.length) * Math.PI * 2 + 0.6;
      w.x = S.fire.x + Math.cos(a) * rim;
      w.y = S.fire.y + Math.sin(a) * rim;
      w.angle = a;
    });
    S.toast('Malam 1 — jangan keluar dari cahaya!', 4);
  } else if (name === 'craft') {
    // Crafting panel open, full inventory, workbench-side lean-to, fire behind.
    S.clock.day = 2;
    S.clock.t = 30;
    S.clock.rain = false;
    p.x = S.fire.x - 60; p.y = S.fire.y + 70;
    p.hp = 94; p.hunger = 78; p.stamina = 90;
    S.inv.wood = 12; S.inv.stone = 8; S.inv.berry = 6; S.inv.fish = 3; S.inv.cooked = 2;
    S.fire.fuel = 82; S.fire.lit = true;
    addStructure(S, 'leanto', 880, 540);
    addStructure(S, 'lantern', 740, 660);
    S.craftOpen = true;
    S.toast('Crafting — pilih resep (1-7) atau klik.', 4);
  } else if (name === 'dawn') {
    // Dawn after night 3: RESCUED banner, fire still burning below it,
    // wolves leaving in plain view, the sun just up on the arc.
    S.clock.day = 4;
    S.clock.t = 3;
    S.clock.rain = false;
    S.clock.fog = 0.15;
    p.x = S.fire.x + 20; p.y = S.fire.y + 50;
    p.hp = 72; p.hunger = 40; p.stamina = 60;
    p.torch = true;
    S.inv.wood = 3; S.inv.stone = 1; S.inv.berry = 1; S.inv.fish = 0; S.inv.cooked = 1;
    S.fire.fuel = 42; S.fire.lit = true;
    S.stats.nights = 3;
    S.stats.gathered = 18;
    S.stats.built = 5;
    S.stats.wolvesDown = 4;
    addStructure(S, 'leanto', 880, 540);
    addStructure(S, 'wall', 700, 700);
    addStructure(S, 'fence', 880, 690);
    S.wolves.push({ x: 1000, y: 500, angle: 0, hp: 50, cd: 0, state: 'retreat', howled: true });
    S.wolves.push({ x: 600, y: 510, angle: 0, hp: 50, cd: 0, state: 'retreat', howled: true });
    S.screen = 'rescued';
    S.audio.rescued();
    // Drop the fire below the banner so both read at once.
    S.camera.x = Math.max(0, Math.min(CFG.worldW - CFG.viewW, S.fire.x - CFG.viewW / 2));
    S.camera.y = Math.max(0, Math.min(CFG.worldH - CFG.viewH, S.fire.y - 480));
  }
  // Default framing: centred on the camp fire. Day and dawn set their
  // own framing inside their branch and keep it.
  if (name !== 'day' && name !== 'dawn') {
    S.camera.x = Math.max(0, Math.min(CFG.worldW - CFG.viewW, S.fire.x - CFG.viewW / 2));
    S.camera.y = Math.max(0, Math.min(CFG.worldH - CFG.viewH, S.fire.y - CFG.viewH / 2));
  }
}
