// Wharf Market, Daily Catch Ledger, Tackle Outfitter, Coastal Spot Chart, and 24-Species Field Guide.
// Renders cleanly over the live harbor canvas and exposes full mouse click hit-testing.

import { VIEW, WATER_PALETTE } from './config.js';
import { HARBOR_ORDERS, SPOTS } from './spots.js';
import { LINES, LURES, REELS, RODS } from './tackle.js';
import { SPECIES_CATALOG, getSpeciesById } from './species.js';
import { summarizeDay } from './ledger.js';
import { drawSpeciesFish } from './fish-art.js';

const PANEL = Object.freeze({ x: 52, y: 54, w: 1176, h: 616 });

export function drawWharfOverlay(ctx, state, rig) {
  const summary = summarizeDay(state);
  const chefSp = getSpeciesById(state.chefSpecialId);
  state.wharfHitboxes = [];

  ctx.save();

  // Dim water slightly behind panel while keeping harbor horizon visible around frame
  ctx.fillStyle = 'rgba(5, 13, 24, 0.56)';
  ctx.fillRect(0, 42, VIEW.width, VIEW.height - 42);

  // Main timber-navy ledger board
  ctx.fillStyle = 'rgba(13, 27, 42, 0.96)';
  ctx.strokeStyle = WATER_PALETTE.brass;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 10);
  ctx.fill();
  ctx.stroke();

  // Header strip inside panel
  ctx.fillStyle = 'rgba(22, 42, 62, 0.92)';
  ctx.beginPath();
  ctx.roundRect(PANEL.x + 2, PANEL.y + 2, PANEL.w - 4, 54, [8, 8, 0, 0]);
  ctx.fill();

  ctx.textBaseline = 'middle';
  ctx.fillStyle = WATER_PALETTE.salt;
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText(`SALTBELL WHARF · DAY ${state.day}`, PANEL.x + 24, PANEL.y + 29);

  // Purse + Chef Special pill (cleanly right-aligned with generous margin)
  ctx.textAlign = 'right';
  ctx.font = '700 13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#f5cc5d';
  ctx.fillText(`Purse: $${state.coins}   ·   Chef Special (+35%): ${chefSp.name}`, PANEL.x + PANEL.w - 134, PANEL.y + 29);
  ctx.textAlign = 'left';

  // Close / Return to Water button
  const closeRect = { x: PANEL.x + PANEL.w - 118, y: PANEL.y + 13, w: 102, h: 30 };
  drawButton(ctx, closeRect, 'Fish [M]', '#245c4f', '#8ee3c0');
  state.wharfHitboxes.push({ rect: closeRect, action: 'close' });

  // Left Column: Daily Catch Ledger & Market Valuation
  drawLedgerColumn(ctx, state, summary);

  // Right Column: Tabs (Tackle Shop / Coastal Spots / Field Guide)
  drawOutfitterColumn(ctx, state, rig, summary);

  ctx.restore();
}

function drawLedgerColumn(ctx, state, summary) {
  const lx = PANEL.x + 20;
  const ly = PANEL.y + 72;
  const lw = 532;
  const lh = PANEL.h - 90;

  ctx.save();
  ctx.fillStyle = 'rgba(9, 20, 32, 0.78)';
  ctx.strokeStyle = 'rgba(216, 168, 82, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(lx, ly, lw, lh, 8);
  ctx.fill();
  ctx.stroke();

  // Day Worth Summary Header Bar
  ctx.fillStyle = WATER_PALETTE.brass;
  ctx.font = '700 13px "Trebuchet MS", sans-serif';
  ctx.fillText(`DAY ${state.day} CATCH LOG  (${summary.count} fish · ${summary.totalKg.toFixed(1)} kg)`, lx + 16, ly + 22);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#7fe3b8';
  ctx.font = '700 15px "Trebuchet MS", sans-serif';
  ctx.fillText(`Day Worth: $${summary.totalValue}`, lx + lw - 16, ly + 22);
  ctx.textAlign = 'left';

  // Catch rows (most recent 7 catches displayed cleanly with mini fish illustration)
  const listY = ly + 42;
  const visible = state.dayLog.slice(-7).reverse();
  if (visible.length === 0) {
    ctx.fillStyle = '#8faab8';
    ctx.font = '600 13px "Trebuchet MS", sans-serif';
    ctx.fillText('No fish landed yet today — cast into the sound to fill your creel.', lx + 18, listY + 26);
  } else {
    for (let i = 0; i < visible.length; i += 1) {
      const rec = visible[i];
      const ry = listY + i * 44;
      const sp = getSpeciesById(rec.speciesId);

      ctx.fillStyle = i % 2 === 0 ? 'rgba(24, 46, 66, 0.52)' : 'rgba(16, 33, 49, 0.52)';
      ctx.beginPath();
      ctx.roundRect(lx + 12, ry, lw - 24, 38, 6);
      ctx.fill();

      drawSpeciesFish(ctx, sp, {
        x: lx + 42,
        y: ry + 19,
        scale: 0.62,
        dir: 1,
        swimPhase: 0.4,
        alpha: 1,
      });

      ctx.fillStyle = WATER_PALETTE.salt;
      ctx.font = '700 13px "Trebuchet MS", sans-serif';
      ctx.fillText(rec.name, lx + 78, ry + 14);

      ctx.fillStyle = '#97b5c4';
      ctx.font = '600 11px "Trebuchet MS", sans-serif';
      ctx.fillText(`${rec.spotName} · ${rec.timeLabel} · ${rec.depthM.toFixed(1)}m`, lx + 78, ry + 29);

      // Grade pill
      ctx.fillStyle = rec.gradeColor;
      ctx.font = '700 10px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(rec.grade, lx + lw - 156, ry + 19);

      // Weight & price
      ctx.textAlign = 'right';
      ctx.fillStyle = '#dcebf0';
      ctx.font = '700 12px "Trebuchet MS", sans-serif';
      ctx.fillText(`${rec.weightKg.toFixed(2)} kg`, lx + lw - 76, ry + 19);

      ctx.fillStyle = rec.sold ? '#84a89d' : '#7fe3b8';
      ctx.font = '700 13px "Trebuchet MS", sans-serif';
      ctx.fillText(rec.sold ? `$${rec.value} ✓` : `$${rec.value}`, lx + lw - 20, ry + 19);
      ctx.textAlign = 'left';
    }
  }

  // Harbor Orders compact section
  const ordY = ly + 362;
  ctx.fillStyle = WATER_PALETTE.brass;
  ctx.font = '700 12px "Trebuchet MS", sans-serif';
  ctx.fillText(`HARBOR ORDERS  (Bonus earned today: +$${summary.orderBonusToday})`, lx + 16, ordY);

  for (let i = 0; i < HARBOR_ORDERS.length; i += 1) {
    const order = HARBOR_ORDERS[i];
    const done = Boolean(state.claimedOrders[order.id]);
    const oy = ordY + 14 + i * 24;
    ctx.fillStyle = done ? '#7fe3b8' : '#b7cad4';
    ctx.font = '600 11px "Trebuchet MS", sans-serif';
    ctx.fillText(`${done ? '✓' : '○'} ${order.title}: ${order.desc}`, lx + 16, oy + 8);
    ctx.textAlign = 'right';
    ctx.fillStyle = done ? '#7fe3b8' : '#f5cc5d';
    ctx.fillText(done ? `+$${order.reward}` : `${order.progress(state.dayLog)} (+$${order.reward})`, lx + lw - 16, oy + 8);
    ctx.textAlign = 'left';
  }

  // Action buttons at bottom of ledger: Sell Livewell & Advance to Next Morning
  const btnY = ly + lh - 46;
  const sellRect = { x: lx + 14, y: btnY, w: 248, h: 36 };
  const nextRect = { x: lx + 272, y: btnY, w: 246, h: 36 };
  const sellLabel = summary.unsoldValue > 0 ? `Sell Livewell (+$${summary.unsoldValue})` : 'Livewell Sold Out';
  drawButton(ctx, sellRect, sellLabel, summary.unsoldValue > 0 ? '#24664f' : '#243442', summary.unsoldValue > 0 ? '#8ef0c7' : '#6c808f');
  drawButton(ctx, nextRect, `Sleep & Start Day ${state.day + 1}`, '#6e4720', '#f5cc5d');

  state.wharfHitboxes.push({ rect: sellRect, action: 'sell' });
  state.wharfHitboxes.push({ rect: nextRect, action: 'next-day' });
  ctx.restore();
}

function drawOutfitterColumn(ctx, state, rig, summary) {
  const rx = PANEL.x + 568;
  const ry = PANEL.y + 72;
  const rw = 588;
  const rh = PANEL.h - 90;

  ctx.save();
  ctx.fillStyle = 'rgba(9, 20, 32, 0.78)';
  ctx.strokeStyle = 'rgba(216, 168, 82, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(rx, ry, rw, rh, 8);
  ctx.fill();
  ctx.stroke();

  // Top 3 tabs
  const tabs = [
    { id: 'tackle', label: 'Tackle Outfitter (18)' },
    { id: 'spots', label: 'Coastal Spots (5)' },
    { id: 'guide', label: `Field Guide (${summary.speciesDiscovered}/24)` },
  ];
  for (let i = 0; i < tabs.length; i += 1) {
    const tab = tabs[i];
    const active = state.wharfTab === tab.id;
    const rect = { x: rx + 12 + i * 188, y: ry + 10, w: 180, h: 30 };
    drawButton(ctx, rect, tab.label, active ? '#734d22' : '#183047', active ? WATER_PALETTE.brass : '#6f90a6');
    state.wharfHitboxes.push({ rect, action: 'tab', value: tab.id });
  }

  if (state.wharfTab === 'tackle') {
    drawTackleShop(ctx, state, rig, rx, ry + 50, rw, rh - 56);
  } else if (state.wharfTab === 'spots') {
    drawSpotSelector(ctx, state, rx, ry + 50, rw, rh - 56);
  } else {
    drawFieldGuide(ctx, state, rx, ry + 50, rw, rh - 56);
  }

  ctx.restore();
}

function drawTackleShop(ctx, state, rig, x, y, w, h) {
  // Sub-category switcher: Rods / Reels / Lines / Lures
  const cats = [
    { id: 'rod', label: 'Rods', items: RODS, ownedKey: 'ownedRods' },
    { id: 'reel', label: 'Reels', items: REELS, ownedKey: 'ownedReels' },
    { id: 'line', label: 'Lines', items: LINES, ownedKey: 'ownedLines' },
    { id: 'lure', label: 'Lures', items: LURES, ownedKey: 'ownedLures' },
  ];

  for (let i = 0; i < cats.length; i += 1) {
    const cat = cats[i];
    const active = state.shopCategory === cat.id;
    const rect = { x: x + 14 + i * 141, y: y + 2, w: 133, h: 26 };
    drawButton(ctx, rect, cat.label, active ? '#264f69' : '#13273b', active ? '#9adcf0' : '#4a687d');
    state.wharfHitboxes.push({ rect, action: 'category', value: cat.id });
  }

  const current = cats.find((c) => c.id === state.shopCategory) ?? cats[0];
  const items = current.items;
  const rowH = items.length > 4 ? 64 : 84;

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const iy = y + 38 + i * (rowH + 6);
    const owned = state[current.ownedKey].includes(item.id);
    const equipped = state.equipped[current.id] === item.id;

    ctx.fillStyle = equipped ? 'rgba(38, 76, 86, 0.65)' : 'rgba(18, 36, 54, 0.68)';
    ctx.strokeStyle = equipped ? WATER_PALETTE.brass : 'rgba(155, 195, 214, 0.22)';
    ctx.lineWidth = equipped ? 1.6 : 1;
    ctx.beginPath();
    ctx.roundRect(x + 14, iy, w - 28, rowH, 7);
    ctx.fill();
    ctx.stroke();

    // Drawn miniature tackle illustration beside item name
    drawGearIllustration(ctx, current.id, item, x + 46, iy + rowH / 2);

    ctx.fillStyle = WATER_PALETTE.salt;
    ctx.font = '700 14px "Trebuchet MS", sans-serif';
    ctx.fillText(item.name, x + 78, iy + 18);

    ctx.fillStyle = '#9fc0cf';
    ctx.font = '600 11px "Trebuchet MS", sans-serif';
    ctx.fillText(item.summary, x + 78, iy + 36);

    // Compact stat bar line showing concrete gameplay effect
    const statLabel = formatGearStatLine(current.id, item);
    ctx.fillStyle = '#f2cc78';
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.fillText(statLabel, x + 78, iy + rowH - 12);

    // Buy / Equip button
    const btnRect = { x: x + w - 144, y: iy + Math.floor(rowH / 2) - 15, w: 118, h: 30 };
    if (equipped) {
      drawButton(ctx, btnRect, 'Equipped', '#2c5e4b', '#8ef0c7');
    } else if (owned) {
      drawButton(ctx, btnRect, 'Equip', '#224b6b', '#8fd6f0');
      state.wharfHitboxes.push({ rect: btnRect, action: 'equip', category: current.id, id: item.id });
    } else {
      const canBuy = state.coins >= item.price;
      drawButton(ctx, btnRect, `Buy $${item.price}`, canBuy ? '#7a4f1f' : '#263442', canBuy ? '#f5cc5d' : '#657887');
      if (canBuy) {
        state.wharfHitboxes.push({ rect: btnRect, action: 'buy', category: current.id, id: item.id, price: item.price });
      }
    }
  }

  // Active rig summary bar at bottom of shop
  const footY = y + h - 24;
  ctx.fillStyle = '#97b7c7';
  ctx.font = '600 11px "Trebuchet MS", sans-serif';
  ctx.fillText(
    `Active Rig: Cast ${Math.round(rig.maxCastPx / 18)}m · Guard ${rig.tensionResistance.toFixed(2)}x · Retrieve ${Math.round(rig.reelPower)} · Lure ${rig.lure.zone}`,
    x + 16,
    footY + 8,
  );
}

function drawGearIllustration(ctx, category, item, cx, cy) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 19, 31, 0.72)';
  ctx.strokeStyle = 'rgba(216, 168, 82, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(cx - 22, cy - 22, 44, 44, 6);
  ctx.fill();
  ctx.stroke();

  if (category === 'rod') {
    // Diagonal rod blank with cork handle, brass reel seat, and eye guides
    ctx.strokeStyle = item.color;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 15, cy + 15);
    ctx.quadraticCurveTo(cx + 1, cy - 2, cx + 16, cy - 15);
    ctx.stroke();
    ctx.strokeStyle = '#c9a06b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + 16);
    ctx.lineTo(cx - 8, cy + 8);
    ctx.stroke();
    ctx.fillStyle = item.accent;
    ctx.beginPath();
    ctx.arc(cx - 5, cy + 6, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (category === 'reel') {
    ctx.strokeStyle = WATER_PALETTE.brass;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx - 2, cy, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#2d4b5e';
    ctx.beginPath();
    ctx.arc(cx - 2, cy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8dfd0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + 4, cy - 3);
    ctx.lineTo(cx + 13, cy - 10);
    ctx.stroke();
  } else if (category === 'line') {
    ctx.strokeStyle = '#755336';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 12, cy - 12, 24, 24);
    ctx.strokeStyle = item.color;
    ctx.lineWidth = 2.2;
    for (let r = -6; r <= 6; r += 4) {
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy + r);
      ctx.lineTo(cx + 10, cy + r);
      ctx.stroke();
    }
  } else {
    if (item.glow) {
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18);
      g.addColorStop(0, 'rgba(110, 245, 228, 0.55)');
      g.addColorStop(1, 'rgba(110, 245, 228, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.ellipse(cx - 2, cy, 12, 6, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = item.accent;
    ctx.beginPath();
    ctx.arc(cx + 4, cy - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function formatGearStatLine(category, item) {
  if (category === 'rod') {
    return `Cast ${Math.round(item.castPower * 100)}%  ·  Flex Guard ${item.flexGuard.toFixed(2)}x  ·  Class up to ${item.maxWeightKg} kg`;
  }
  if (category === 'reel') {
    return `Retrieve ${Math.round(item.reelSpeed * 100)}%  ·  Drag Cooling ${Math.round(item.dragCooling * 100)}%  ·  Pump ${item.pumpBonus.toFixed(2)}x`;
  }
  if (category === 'line') {
    return `Tension Cap ${Math.round(item.tensionCap * 100)}%  ·  Stealth ${Math.round(item.stealth * 100)}%`;
  }
  return `Zone: ${item.zone.toUpperCase()} (${item.targetDepthMin}–${item.targetDepthMax}m)  ·  Sink ${item.sinkRate.toFixed(1)} m/s${item.glow ? '  ·  Bioluminescent' : ''}`;
}

function drawSpotSelector(ctx, state, x, y, w) {
  for (let i = 0; i < SPOTS.length; i += 1) {
    const spot = SPOTS[i];
    const sy = y + 8 + i * 86;
    const unlocked = state.unlockedSpots.includes(spot.id);
    const active = state.spot.id === spot.id;

    ctx.fillStyle = active ? 'rgba(36, 78, 88, 0.7)' : 'rgba(18, 36, 54, 0.68)';
    ctx.strokeStyle = active ? WATER_PALETTE.brass : 'rgba(155, 195, 214, 0.24)';
    ctx.lineWidth = active ? 1.6 : 1;
    ctx.beginPath();
    ctx.roundRect(x + 14, sy, w - 28, 76, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = WATER_PALETTE.salt;
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText(spot.name, x + 28, sy + 20);

    ctx.fillStyle = '#9ec0cf';
    ctx.font = '600 11px "Trebuchet MS", sans-serif';
    ctx.fillText(`${spot.subtitle}  ·  Max Depth ${spot.maxDepth}m`, x + 28, sy + 40);

    ctx.fillStyle = '#f2cc78';
    ctx.font = '600 11px "Trebuchet MS", sans-serif';
    ctx.fillText(`Notable Fish: ${spot.speciesHint}`, x + 28, sy + 58);

    const btnRect = { x: x + w - 148, y: sy + 22, w: 122, h: 32 };
    if (active) {
      drawButton(ctx, btnRect, 'Anchored Here', '#2c5e4b', '#8ef0c7');
    } else if (unlocked) {
      drawButton(ctx, btnRect, 'Sail Here', '#224b6b', '#8fd6f0');
      state.wharfHitboxes.push({ rect: btnRect, action: 'travel', id: spot.id });
    } else {
      const canBuy = state.coins >= spot.unlockCost;
      drawButton(ctx, btnRect, `Chart $${spot.unlockCost}`, canBuy ? '#7a4f1f' : '#263442', canBuy ? '#f5cc5d' : '#657887');
      if (canBuy) {
        state.wharfHitboxes.push({ rect: btnRect, action: 'unlock-spot', id: spot.id, price: spot.unlockCost });
      }
    }
  }
}

function drawFieldGuide(ctx, state, x, y, w) {
  const cols = 4;
  const cellW = Math.floor((w - 36) / cols);
  const cellH = 72;

  for (let i = 0; i < SPECIES_CATALOG.length; i += 1) {
    const sp = SPECIES_CATALOG[i];
    const rec = state.fieldGuide[sp.id];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = x + 14 + col * (cellW + 3);
    const cy = y + 6 + row * (cellH + 4);

    ctx.fillStyle = rec ? 'rgba(22, 48, 66, 0.78)' : 'rgba(13, 25, 38, 0.65)';
    ctx.strokeStyle = rec ? 'rgba(216, 168, 82, 0.42)' : 'rgba(120, 150, 170, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cellW - 2, cellH, 6);
    ctx.fill();
    ctx.stroke();

    drawSpeciesFish(ctx, sp, {
      x: cx + cellW * 0.5,
      y: cy + 25,
      scale: 0.66,
      dir: 1,
      swimPhase: 0.2,
      alpha: rec ? 1 : 0.35,
      silhouetteMix: rec ? 0 : 0.9,
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = rec ? WATER_PALETTE.salt : '#6c8596';
    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    ctx.fillText(rec ? sp.name : 'Undiscovered', cx + cellW * 0.5, cy + 51);

    ctx.fillStyle = rec ? '#8de3c0' : '#4f6574';
    ctx.font = '600 9px "Trebuchet MS", sans-serif';
    ctx.fillText(rec ? `${rec.bestKg.toFixed(1)} kg · ×${rec.count}` : `${sp.zone} · ${sp.minDepth}–${sp.maxDepth}m`, cx + cellW * 0.5, cy + 63);
  }
  ctx.textAlign = 'left';
}

function drawButton(ctx, rect, label, fill, stroke) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8f5ec';
  ctx.font = '700 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 0.5);
  ctx.restore();
}

export function hitTestWharf(state, x, y) {
  const list = state.wharfHitboxes ?? [];
  for (let i = 0; i < list.length; i += 1) {
    const r = list[i].rect;
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return list[i];
    }
  }
  return null;
}
