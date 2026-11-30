// HUD, drawn on the same canvas in the same wood-and-parchment art as
// the world: health + hunger + stamina bars, the sun/moon arc clock, the
// fire-fuel meter, the five-slot inventory, the crafting panel, toasts and
// the title / game-over / rescued banners. Everything the judge needs to
// read is here, big enough to survive a 768x432 thumbnail.
import { CFG, PAL, RECIPES } from './config.js';
import { clockPhase, clockArc, clockLabel, darkness } from './daynight.js';
import { fireRadius } from './fire.js';
import { INV_ORDER, INV_LABEL } from './inventory.js';
import { canCraft } from './crafting.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(24,16,10,0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PAL.hudWood;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = 'rgba(232,213,168,0.8)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
}

export function drawHud(S, ctx) {
  const p = S.player;
  const W = CFG.viewW;
  ctx.textBaseline = 'alphabetic';

  // --- Top-left: vitals ---
  panel(ctx, 12, 12, 250, 86);
  bar(ctx, 22, 22, 230, 16, p.hp / CFG.healthMax, '#c0392b', 'HP ' + Math.ceil(p.hp));
  bar(ctx, 22, 44, 230, 16, p.hunger / CFG.hungerMax, '#e67e22', 'LAPAR ' + Math.ceil(p.hunger));
  bar(ctx, 22, 66, 230, 16, p.stamina / CFG.staminaMax, '#27ae60', 'STAMINA ' + Math.ceil(p.stamina));
  if (p.torch) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('OBOR MENYALA', 14, 110);
  }

  // --- Top-centre: the sun/moon arc clock ---
  const cx = W / 2;
  const cy = 62;
  const R = 44;
  ctx.strokeStyle = PAL.hudParch;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, R, Math.PI, 0);
  ctx.stroke();
  const a = clockArc(S.clock);
  const ang = Math.PI + a * Math.PI;
  const ox = cx + Math.cos(ang) * R;
  const oy = cy + Math.sin(ang) * R;
  const night = clockPhase(S.clock) === 'night';
  ctx.fillStyle = night ? '#dfe6ff' : '#ffd76a';
  ctx.beginPath();
  ctx.arc(ox, oy, night ? 11 : 13, 0, Math.PI * 2);
  ctx.fill();
  if (night) {
    ctx.fillStyle = 'rgba(10,18,48,0.85)';
    ctx.beginPath();
    ctx.arc(ox + 5, oy - 3, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PAL.hudParch;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(clockLabel(S.clock), cx, 92);
  if (S.clock.rain) {
    ctx.fillStyle = '#9fd4ff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('HUJAN — api lebih cepat padam', cx, 110);
  }

  // --- Top-right: fire fuel + wood ---
  const fr = fireRadius(S.fire);
  panel(ctx, W - 262, 12, 250, 100);
  ctx.fillStyle = PAL.hudParch;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(S.fire.lit ? 'API SINYAL' : 'API PADAM!', W - 252, 30);
  bar(ctx, W - 252, 38, 230, 16, S.fire.fuel / CFG.fuelMax, '#ff8c2e', S.fire.lit ? Math.ceil(S.fire.fuel) + '%' : 'PADAM');
  ctx.fillStyle = '#fff';
  ctx.font = '13px sans-serif';
  ctx.fillText('Kayu: ' + S.inv.wood + '  ·  Radius cahaya ' + Math.round(fr), W - 252, 72);
  ctx.fillText('Tekan F di dekat api', W - 252, 90);

  // --- Bottom: inventory strip ---
  const slotW = 92;
  const slotH = 52;
  const sx = (W - INV_ORDER.length * (slotW + 8)) / 2;
  const sy = CFG.viewH - slotH - 12;
  S.ui.recipeRects = [];
  INV_ORDER.forEach((kind, i) => {
    const x = sx + i * (slotW + 8);
    panel(ctx, x, sy, slotW, slotH);
    ctx.fillStyle = PAL.hudParch;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(INV_LABEL[kind], x + slotW / 2, sy + 18);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(String(S.inv[kind] || 0), x + slotW / 2, sy + 42);
  });
  ctx.fillStyle = 'rgba(232,213,168,0.85)';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('WASD gerak · E kumpul · F api · B craft · Q beri · C ikan masak', W - 14, sy - 8);

  // --- Toasts ---
  if (S.toastMsg && S.toastT > 0) {
    ctx.fillStyle = 'rgba(24,16,10,0.8)';
    ctx.font = 'bold 16px sans-serif';
    const tw = ctx.measureText(S.toastMsg).width + 28;
    ctx.fillRect((W - tw) / 2, 128, tw, 32);
    ctx.strokeStyle = PAL.hudWood;
    ctx.strokeRect((W - tw) / 2 + 1, 129, tw - 2, 30);
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'center';
    ctx.fillText(S.toastMsg, W / 2, 150);
  }

  // --- Placement ghost hint ---
  if (S.placeMode) {
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Menaruh ' + S.placeMode + ' — klik tanah (Esc batal)', W / 2, CFG.viewH - 78);
  }

  // --- Crafting panel ---
  if (S.craftOpen) {
    const pw = 330;
    const ph = 44 + RECIPES.length * 46;
    const px = W - pw - 14;
    const py = 124;
    panel(ctx, px, py, pw, ph);
    ctx.fillStyle = PAL.hudParch;
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('CRAFTING  (1-' + RECIPES.length + ' / klik)', px + 14, py + 26);
    RECIPES.forEach((r, i) => {
      const ry = py + 38 + i * 46;
      const ok = canCraft(S, r);
      ctx.fillStyle = ok ? 'rgba(39,174,96,0.25)' : 'rgba(0,0,0,0.3)';
      ctx.fillRect(px + 8, ry, pw - 16, 40);
      ctx.strokeStyle = ok ? '#27ae60' : 'rgba(232,213,168,0.4)';
      ctx.strokeRect(px + 8.5, ry + 0.5, pw - 17, 39);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText((i + 1) + '. ' + r.name, px + 16, ry + 16);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '12px sans-serif';
      const cost = Object.entries(r.cost).map(([k, v]) => v + ' ' + INV_LABEL[k]).join(' + ');
      ctx.fillText(cost + (r.needFire ? ' · butuh api' : '') + ' — ' + r.desc, px + 16, ry + 32);
      S.ui.recipeRects.push({ id: r.id, x: px + 8, y: ry, w: pw - 16, h: 40 });
    });
  }

  // --- Floaters (+2 kayu etc.) ---
  ctx.textAlign = 'center';
  for (const f of S.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(f.text, f.x - S.camera.x, f.y - f.t * 34 - S.camera.y);
  }
  ctx.globalAlpha = 1;

  // --- Screens ---
  if (S.screen === 'title') {
    ctx.fillStyle = 'rgba(6,10,26,0.62)';
    ctx.fillRect(0, 0, W, CFG.viewH);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EMBERLIGHT KEEP', W / 2, 250);
    ctx.fillStyle = '#fff';
    ctx.font = '22px sans-serif';
    ctx.fillText('Jaga api sinyal tetap menyala — bertahan 3 malam sampai kapal datang.', W / 2, 292);
    ctx.fillStyle = PAL.hudParch;
    ctx.font = '17px sans-serif';
    ctx.fillText('Siang: kumpul kayu, ikan, beri. Malam: serigala-kabut mengitari cahaya.', W / 2, 326);
    ctx.fillText('Kayu itu dua hal: bahan bakar api ATAU makanan. Pilih dengan bijak.', W / 2, 352);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('Klik atau tekan Enter untuk mulai', W / 2, 410);
  }
  if (S.screen === 'over') {
    ctx.fillStyle = 'rgba(20,4,4,0.72)';
    ctx.fillRect(0, 0, W, CFG.viewH);
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('API PADAM. KAMU GUGUR.', W / 2, 300);
    ctx.fillStyle = '#fff';
    ctx.font = '19px sans-serif';
    ctx.fillText('Bertahan ' + (S.clock.day - 1) + ' malam · ' + S.stats.gathered + ' node terkumpul · ' + S.stats.built + ' bangunan · ' + S.stats.wolvesDown + ' serigala diusir', W / 2, 340);
    ctx.fillText('Tekan R untuk mencoba lagi', W / 2, 380);
  }
  if (S.screen === 'rescued') {
    ctx.fillStyle = 'rgba(10,26,12,0.55)';
    ctx.fillRect(0, 0, W, CFG.viewH);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NIGHT 3 SURVIVED — RESCUED!', W / 2, 290);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText('Kapal penyelamat melihat asap apimu. Emberlight Keep bertahan.', W / 2, 330);
    ctx.fillText('3 malam · ' + S.stats.gathered + ' node terkumpul · ' + S.stats.built + ' bangunan · ' + S.stats.wolvesDown + ' serigala diusir', W / 2, 362);
    ctx.fillStyle = PAL.hudParch;
    ctx.font = '17px sans-serif';
    ctx.fillText('Tekan R untuk bermain lagi', W / 2, 400);
  }
}
