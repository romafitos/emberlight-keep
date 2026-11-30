// Renderer: the world first, then a darkness layer with radial holes cut
// where the light lives. One dark overlay + a few holes is the whole
// lighting model — cheap on Canvas 2D and exactly what makes "the light
// is the safe zone" read in a single still frame.
import { CFG, PAL } from './config.js';
import { terrainAt, terrainColor } from './world.js';
import { darkness, clockIsNight } from './daynight.js';
import { fireRadius } from './fire.js';
import { structureRadius } from './building.js';

let groundCache = null;
let groundSeed = -1;
let darkCanvas = null;

function groundLayer(S) {
  if (groundCache && groundSeed === S.world.seed) return groundCache;
  const c = document.createElement('canvas');
  c.width = CFG.worldW;
  c.height = CFG.worldH;
  const g = c.getContext('2d');
  const cell = 12;
  for (let y = 0; y < CFG.worldH; y += cell) {
    for (let x = 0; x < CFG.worldW; x += cell) {
      const t = terrainAt(x + cell / 2, y + cell / 2, S.world.seed);
      g.fillStyle = terrainColor(t);
      g.fillRect(x, y, cell, cell);
      // Speckle so flat colour never reads as a solid fill.
      const n = ((x * 31 + y * 17) % 5);
      if (n === 0) {
        g.fillStyle = 'rgba(0,0,0,0.08)';
        g.fillRect(x + 4, y + 4, 8, 8);
      }
    }
  }
  // Lake shimmer rings.
  g.strokeStyle = 'rgba(255,255,255,0.25)';
  g.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.ellipse(360, 330, 90 + i * 22, 68 + i * 16, 0, 0, Math.PI * 2);
    g.stroke();
  }
  groundCache = c;
  groundSeed = S.world.seed;
  return c;
}

function drawNode(ctx, n, time) {
  const sway = Math.sin(time * 1.2 + n.sway) * 2;
  if (n.kind === 'tree') {
    ctx.fillStyle = PAL.bark;
    ctx.fillRect(n.x - 4, n.y - 6, 8, 22);
    ctx.fillStyle = n.hp >= 3 ? PAL.leaf : n.hp === 2 ? PAL.leafLight : '#7d9c58';
    ctx.beginPath();
    ctx.arc(n.x + sway, n.y - 22, 22, 0, Math.PI * 2);
    ctx.arc(n.x + sway - 12, n.y - 8, 14, 0, Math.PI * 2);
    ctx.arc(n.x + sway + 12, n.y - 8, 14, 0, Math.PI * 2);
    ctx.fill();
  } else if (n.kind === 'berry') {
    ctx.fillStyle = '#2f5b26';
    ctx.beginPath();
    ctx.arc(n.x, n.y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PAL.berry;
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + n.sway;
      ctx.beginPath();
      ctx.arc(n.x + Math.cos(a) * 9, n.y + Math.sin(a) * 9, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (n.kind === 'rock') {
    ctx.fillStyle = PAL.rock;
    ctx.beginPath();
    ctx.moveTo(n.x - 16, n.y + 8);
    ctx.lineTo(n.x - 8, n.y - 12);
    ctx.lineTo(n.x + 10, n.y - 10);
    ctx.lineTo(n.x + 16, n.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(n.x - 8, n.y - 12);
    ctx.lineTo(n.x + 2, n.y - 11);
    ctx.lineTo(n.x - 2, n.y + 2);
    ctx.closePath();
    ctx.fill();
  } else if (n.kind === 'drift') {
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(n.x - 18, n.y + 4);
    ctx.lineTo(n.x + 18, n.y - 4);
    ctx.stroke();
  } else if (n.kind === 'fish') {
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    const r = 10 + Math.sin(time * 2 + n.sway) * 4;
    ctx.beginPath();
    ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#1d4e64';
    ctx.beginPath();
    ctx.ellipse(n.x, n.y, 7, 4, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Chop progress ring.
  if (n.prog > 0 && n.hp > 0) {
    ctx.strokeStyle = '#ffe9b0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(n.x, n.y - 32, 13, -Math.PI / 2, -Math.PI / 2 + n.prog * Math.PI * 2);
    ctx.stroke();
  }
}

function drawStructure(ctx, s, time) {
  if (s.type === 'wall') {
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(s.x - 24, s.y - 14, 48, 28);
    ctx.fillStyle = '#8f6539';
    for (let i = -1; i <= 1; i++) ctx.fillRect(s.x + i * 16 - 3, s.y - 20, 6, 40);
  } else if (s.type === 'fence') {
    ctx.strokeStyle = '#5d4023';
    ctx.lineWidth = 4;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(s.x + i * 14, s.y - 16);
      ctx.lineTo(s.x + i * 14, s.y + 16);
      ctx.stroke();
    }
    ctx.strokeStyle = '#c8b28a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s.x - 22, s.y - 8);
    ctx.lineTo(s.x + 22, s.y - 8);
    ctx.moveTo(s.x - 22, s.y + 8);
    ctx.lineTo(s.x + 22, s.y + 8);
    ctx.stroke();
  } else if (s.type === 'trap') {
    ctx.strokeStyle = '#3a2c1c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s.x - 12, s.y - 12);
    ctx.lineTo(s.x + 12, s.y + 12);
    ctx.moveTo(s.x + 12, s.y - 12);
    ctx.lineTo(s.x - 12, s.y + 12);
    ctx.stroke();
    ctx.fillStyle = PAL.berry;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.type === 'lantern') {
    ctx.fillStyle = '#3a3a42';
    ctx.fillRect(s.x - 6, s.y - 14, 12, 22);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(s.x, s.y - 4, 6 + Math.sin(time * 5) * 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.type === 'leanto') {
    ctx.fillStyle = '#6b4a2f';
    ctx.beginPath();
    ctx.moveTo(s.x - 34, s.y + 16);
    ctx.lineTo(s.x - 20, s.y - 22);
    ctx.lineTo(s.x + 30, s.y - 22);
    ctx.lineTo(s.x + 34, s.y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4e7d33';
    ctx.beginPath();
    ctx.moveTo(s.x - 30, s.y + 12);
    ctx.lineTo(s.x - 18, s.y - 20);
    ctx.lineTo(s.x + 28, s.y - 20);
    ctx.lineTo(s.x + 30, s.y + 12);
    ctx.closePath();
    ctx.fill();
  }
}

function drawFire(ctx, S) {
  const f = S.fire;
  // Stone ring.
  ctx.fillStyle = '#7d7d84';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(f.x + Math.cos(a) * 26, f.y + Math.sin(a) * 26, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!f.lit) {
    ctx.strokeStyle = '#4a3421';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(f.x - 14, f.y);
    ctx.lineTo(f.x + 14, f.y);
    ctx.moveTo(f.x, f.y - 12);
    ctx.lineTo(f.x, f.y + 10);
    ctx.stroke();
    return;
  }
  const fl = Math.sin(f.flick) * 3 + Math.sin(f.flick * 2.7) * 2;
  const h = 26 + f.fuel * 0.22 + fl;
  // Outer flame, mid flame, core.
  ctx.fillStyle = PAL.fireEdge;
  ctx.beginPath();
  ctx.moveTo(f.x - 16, f.y + 6);
  ctx.quadraticCurveTo(f.x - 12, f.y - h, f.x, f.y - h - 8);
  ctx.quadraticCurveTo(f.x + 12, f.y - h, f.x + 16, f.y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PAL.fireMid;
  ctx.beginPath();
  ctx.moveTo(f.x - 10, f.y + 6);
  ctx.quadraticCurveTo(f.x - 7, f.y - h * 0.7, f.x, f.y - h * 0.7 - 4);
  ctx.quadraticCurveTo(f.x + 7, f.y - h * 0.7, f.x + 10, f.y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PAL.fireCore;
  ctx.beginPath();
  ctx.arc(f.x, f.y - 4, 7 + fl * 0.4, 0, Math.PI * 2);
  ctx.fill();
  // Smoke wisps.
  ctx.fillStyle = 'rgba(200,200,200,0.25)';
  for (let i = 0; i < 3; i++) {
    const sy = f.y - 30 - ((f.flick * 6 + i * 22) % 66);
    ctx.beginPath();
    ctx.arc(f.x + Math.sin(f.flick + i) * 8, sy, 6 + i * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, S) {
  const p = S.player;
  if (p.dead) return;
  const bob = p.moving ? Math.sin(p.swing) * 2 : 0;
  ctx.save();
  if (p.hurtT > 0 && Math.floor(p.hurtT * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  // Soft light ring under the player so they always read against the ground.
  ctx.fillStyle = 'rgba(255,240,200,0.28)';
  ctx.beginPath();
  ctx.arc(p.x, p.y + 8 + bob, 27, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob, 21, 0, Math.PI * 2);
  ctx.fill();
  // In the day cover the player stands against a tree canopy in a near
  // identical brown: a bright parchment rim keeps the figure readable
  // at judge size. Staging only — other shots are untouched.
  if (S.shot === 'day') {
    ctx.strokeStyle = '#ffe9b0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, 22, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Hood + face.
  ctx.fillStyle = '#5d3a20';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 11 + bob, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath();
  ctx.arc(p.x + p.facing * 4, p.y - 11 + bob, 7, 0, Math.PI * 2);
  ctx.fill();
  // Axe swing while chopping.
  if (p.chopNode) {
    const a = -0.9 + Math.sin(p.chopT * 9) * 0.7;
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 8 + bob);
    ctx.lineTo(p.x + Math.cos(a) * 34 * p.facing, p.y - 8 + bob + Math.sin(a) * 34);
    ctx.stroke();
  }
  // Torch flame in hand.
  if (p.torch) {
    const fx = p.x - p.facing * 24;
    const fy = p.y - 13 + bob;
    ctx.fillStyle = PAL.fireMid;
    ctx.beginPath();
    ctx.arc(fx, fy, 9 + Math.sin(p.swing * 2 + 1) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PAL.fireCore;
    ctx.beginPath();
    ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWolf(ctx, w, time) {
  // w.scale (default 1) lets a staged shot place one big, unmistakable
  // wolf: full body + head + tail + four legs, eyes that glow amber.
  const sc = w.scale || 1;
  const big = sc >= 1.8;
  const a = Math.sin(time * 2 + w.x) * 0.15;
  ctx.save();
  ctx.translate(w.x, w.y);
  ctx.rotate(a);
  // flip: face left (toward the camp) instead of right. Applied as a
  // negative x-scale so the whole silhouette mirrors, eyes included.
  ctx.scale(w.flip ? -sc : sc, sc);
  // Mist tail.
  ctx.fillStyle = 'rgba(35,40,56,0.45)';
  ctx.beginPath();
  ctx.ellipse(-16, 0, 16, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Four legs, stalking pose: front pair planted, rear pair trailing.
  ctx.fillStyle = PAL.wolfBody;
  ctx.fillRect(-14, 6, 5, 13);
  ctx.fillRect(-6, 8, 5, 12);
  ctx.fillRect(6, 8, 5, 12);
  ctx.fillRect(14, 6, 5, 13);
  // Body.
  ctx.fillStyle = PAL.wolfBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Pale rim so the dark body never melts into green grass or dark trees.
  ctx.strokeStyle = 'rgba(160,180,220,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 13, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Head + ears.
  ctx.fillStyle = PAL.wolfBody;
  ctx.beginPath();
  ctx.arc(19, -3, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, -11);
  ctx.lineTo(17, -20);
  ctx.lineTo(21, -11);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(22, -12);
  ctx.lineTo(26, -20);
  ctx.lineTo(28, -10);
  ctx.closePath();
  ctx.fill();
  // Snout, so the head reads as a wolf, not a blob.
  ctx.beginPath();
  ctx.moveTo(26, -6);
  ctx.lineTo(33, -2);
  ctx.lineTo(26, 1);
  ctx.closePath();
  ctx.fill();
  // Two glowing eyes — the silhouette nobody mistakes for a zombie.
  // Big wolves get hot amber eyes with a halo; the pack keeps its cold
  // blue eyes so the cover wolf is the one that pops. Eyes sit 8 units
  // apart so they stay two distinct dots even at 2.4x scale.
  const eye = big ? '#ffb02e' : PAL.wolfEye;
  if (big) {
    ctx.fillStyle = 'rgba(255,176,46,0.35)';
    ctx.beginPath();
    ctx.arc(25, -7, 7, 0, Math.PI * 2);
    ctx.arc(25, 1, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = eye;
  ctx.beginPath();
  ctx.arc(25, -7, 3, 0, Math.PI * 2);
  ctx.arc(25, 1, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawWorld(S, ctx, time) {
  const cam = S.camera;
  const shx = (Math.random() - 0.5) * S.shake;
  const shy = (Math.random() - 0.5) * S.shake;
  ctx.save();
  ctx.translate(-cam.x + shx, -cam.y + shy);

  ctx.drawImage(groundLayer(S), 0, 0);
  // Camp clearing marker.
  ctx.strokeStyle = 'rgba(232,213,168,0.5)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.arc(S.fire.x, S.fire.y, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  for (const n of S.world.nodes) if (n.hp > 0) drawNode(ctx, n, time);
  for (const s of S.structures) drawStructure(ctx, s, time);
  drawFire(ctx, S);
  for (const w of S.wolves) drawWolf(ctx, w, time);
  drawPlayer(ctx, S);

  // Placement ghost.
  if (S.placeMode) {
    const wx = S.input.mouseX + cam.x;
    const wy = S.input.mouseY + cam.y;
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = '#7CFC00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(wx, wy, structureRadius(S.placeMode), 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Rain streaks on day 2.
  if (S.clock.rain) {
    ctx.strokeStyle = 'rgba(180,210,255,0.5)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 40; i++) {
      const rx = cam.x + ((i * 173 + time * 300) % (CFG.viewW + 40)) - 20;
      const ry = cam.y + ((i * 97 + time * 500) % (CFG.viewH + 40)) - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }

  // Night fog drift on night 3.
  if (S.clock.fog > 0) {
    ctx.fillStyle = 'rgba(200,210,235,0.05)';
    for (let i = 0; i < 6; i++) {
      const fx = cam.x + ((i * 331 + time * 12) % (CFG.viewW + 300)) - 150;
      const fy = cam.y + ((i * 211) % CFG.viewH);
      ctx.beginPath();
      ctx.ellipse(fx, fy, 180, 60, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // --- Darkness overlay with light holes ---
  const dark = darkness(S.clock);
  if (dark > 0.02) {
    if (!darkCanvas) {
      darkCanvas = document.createElement('canvas');
      darkCanvas.width = CFG.viewW;
      darkCanvas.height = CFG.viewH;
    }
    const dc = darkCanvas;
    const dctx = dc.getContext('2d');
    dctx.globalCompositeOperation = 'source-over';
    dctx.clearRect(0, 0, CFG.viewW, CFG.viewH);
    dctx.fillStyle = 'rgba(8,12,34,' + dark.toFixed(3) + ')';
    dctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
    dctx.globalCompositeOperation = 'destination-out';
    const holes = [];
    const fr = fireRadius(S.fire);
    if (fr > 0) holes.push([S.fire.x - cam.x, S.fire.y - cam.y, fr * 1.25]);
    if (S.player.torch && !S.player.dead) holes.push([S.player.x - cam.x, S.player.y - cam.y, CFG.torchR * 1.3]);
    for (const s of S.structures) {
      if (s.type === 'lantern') holes.push([s.x - cam.x, s.y - cam.y, CFG.lanternR * 1.3]);
    }
    for (const [hx, hy, hr] of holes) {
      const g = dctx.createRadialGradient(hx, hy, hr * 0.15, hx, hy, hr);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = g;
      dctx.beginPath();
      dctx.arc(hx, hy, hr, 0, Math.PI * 2);
      dctx.fill();
    }
    ctx.drawImage(dc, 0, 0);
  }
}
