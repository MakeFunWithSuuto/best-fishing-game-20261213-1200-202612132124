// Edge-hugging maritime HUD, curved rod-tip tension arc, catch scale weigh-in card,
// and atmospheric title banner. Keeps >88% of the canvas unobstructed during active fishing.

import { FIGHT_MODE, PHASE, VIEW, WATER_PALETTE } from './config.js';
import { formatClock } from './spots.js';
import { getSpeciesById } from './species.js';
import { LURES } from './tackle.js';
import { summarizeDay } from './ledger.js';
import { drawSpeciesFish } from './fish-art.js';

export function getHudButtons() {
  return {
    wharfBtn: { x: VIEW.width - 178, y: 7, w: 164, h: 28 },
    spotBtn: { x: VIEW.width - 282, y: 7, w: 96, h: 28 },
    timeBtn: { x: VIEW.width - 374, y: 7, w: 84, h: 28 },
  };
}

export function drawHudOverlay(ctx, state, rig) {
  const summary = summarizeDay(state);
  const buttons = getHudButtons();

  ctx.save();

  // Slim translucent top horizon strip (stays completely in the top sky edge)
  ctx.fillStyle = 'rgba(11, 24, 38, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, 42);
  ctx.fillStyle = 'rgba(216, 168, 82, 0.35)';
  ctx.fillRect(0, 41, VIEW.width, 1);

  // Left: Day, Clock, Time Window, Spot, Weather (guaranteed non-overlapping widths)
  ctx.textBaseline = 'middle';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillStyle = WATER_PALETTE.brass;
  ctx.fillText(`DAY ${state.day}`, 16, 21);

  ctx.font = '600 12px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = WATER_PALETTE.salt;
  ctx.fillText(
    `${formatClock(state.hour)} · ${state.timeWindow.label}  |  ${state.spot.name}  |  ${state.weather.label} ${state.weather.windKt}kt`,
    80,
    21,
  );

  // Right-center: Counted Catch (Livewell) & Banked Purse
  const liveVal = state.livewell.reduce((s, c) => s + c.value, 0);
  ctx.textAlign = 'right';
  ctx.font = '700 12px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = '#9ce0cf';
  ctx.fillText(
    `Catch ${state.dayLog.length} (${summary.totalKg.toFixed(1)} kg) · Creel $${liveVal} · Bank $${state.coins}`,
    buttons.timeBtn.x - 14,
    21,
  );
  ctx.textAlign = 'left';

  // Interactive compact top buttons
  drawTopChip(ctx, buttons.timeBtn, '[T] Tide', '#1d3a52');
  drawTopChip(ctx, buttons.spotBtn, '[B] Spots', '#1d3a52');
  drawTopChip(ctx, buttons.wharfBtn, '[M] Wharf & Ledger', '#6b4722', true);

  // Compact bottom-left rig badge & lure selector (hidden while Wharf ledger is open)
  if (state.phase !== PHASE.WHARF) {
    const rigY = VIEW.height - 36;
    ctx.fillStyle = 'rgba(9, 20, 32, 0.78)';
    ctx.beginPath();
    ctx.roundRect(14, rigY, 548, 28, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(216, 168, 82, 0.34)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '600 12px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.fillStyle = '#d9ccb2';
    ctx.fillText(
      `${rig.rod.name}  ·  ${rig.line.name}  ·  ${rig.lure.name} (${rig.lure.zone.toUpperCase()})`,
      24,
      rigY + 14,
    );

    // Compact lure quick-bar slots [1..6] with miniature lure shape & zone code
    const slotW = 54;
    const startX = VIEW.width - 16 - LURES.length * (slotW + 5);
    for (let i = 0; i < LURES.length; i += 1) {
      const lure = LURES[i];
      const owned = state.ownedLures.includes(lure.id);
      const active = state.equipped.lure === lure.id;
      const sx = startX + i * (slotW + 5);
      ctx.fillStyle = active ? 'rgba(216, 168, 82, 0.28)' : 'rgba(9, 20, 32, 0.76)';
      ctx.strokeStyle = active ? WATER_PALETTE.brass : owned ? 'rgba(180, 212, 224, 0.32)' : 'rgba(120, 140, 155, 0.16)';
      ctx.lineWidth = active ? 1.8 : 1;
      ctx.beginPath();
      ctx.roundRect(sx, rigY, slotW, 28, 5);
      ctx.fill();
      ctx.stroke();

      // Mini lure teardrop icon
      ctx.fillStyle = owned ? lure.color : 'rgba(120, 136, 150, 0.35)';
      ctx.beginPath();
      ctx.ellipse(sx + 13, rigY + 14, 6.5, 3.4, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = owned ? lure.accent : 'rgba(160, 175, 190, 0.3)';
      ctx.beginPath();
      ctx.arc(sx + 16, rigY + 13, 1.5, 0, Math.PI * 2);
      ctx.fill();

      const zoneCode = lure.zone === 'surface' ? 'TOP' : lure.zone === 'mid' ? 'MID' : 'DEP';
      ctx.fillStyle = owned ? WATER_PALETTE.salt : 'rgba(160, 175, 190, 0.45)';
      ctx.font = '700 10px "Trebuchet MS", sans-serif';
      ctx.fillText(`${i + 1}:${zoneCode}`, sx + 23, rigY + 14);
    }
  }

  // Subtle single-line context hint in top-left sky when idle or sinking
  if (state.phase === PHASE.IDLE || state.phase === PHASE.SINKING) {
    const hint =
      state.phase === PHASE.IDLE
        ? 'Hold Click or Space to cast · Release on target · [1-6] switch lure · [M] Wharf Shop'
        : `Depth ${state.lure.depthM.toFixed(1)}m · [W / Right-Click] twitch lure · Hold Click/Space to retrieve`;
    ctx.fillStyle = 'rgba(10, 24, 38, 0.52)';
    ctx.beginPath();
    ctx.roundRect(14, 52, Math.min(540, hint.length * 6.9 + 26), 24, 5);
    ctx.fill();
    ctx.fillStyle = '#e7edf0';
    ctx.font = '600 12px "Trebuchet MS", sans-serif';
    ctx.fillText(hint, 24, 64);
  }

  // Harbor order completion banner if recently unlocked
  if (state.orderToastTimer > 0 && state.orderToast) {
    ctx.fillStyle = 'rgba(22, 46, 38, 0.9)';
    ctx.strokeStyle = WATER_PALETTE.brass;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(VIEW.width / 2 - 190, 52, 380, 32, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe599';
    ctx.font = '700 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.orderToast, VIEW.width / 2, 68);
  }

  ctx.restore();
}

function drawTopChip(ctx, rect, label, fill, accent = false) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = accent ? WATER_PALETTE.brass : 'rgba(182, 212, 224, 0.34)';
  ctx.lineWidth = accent ? 1.5 : 1;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = accent ? '#fff4d4' : WATER_PALETTE.salt;
  ctx.font = '700 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 0.5);
  ctx.restore();
}

export function drawTensionArc(ctx, state, rodCurve) {
  const fish = state.activeFish;
  if (!fish) return;

  // Position cleanly in the upper-center open sky, well clear of rod tip, line, and water
  const cx = 562;
  const cy = 114;
  const r = 44;
  const startA = Math.PI * 0.78;
  const endA = Math.PI * 2.22;
  const span = endA - startA;

  ctx.save();

  // Dark translucent gauge backing disc
  ctx.fillStyle = 'rgba(11, 24, 38, 0.78)';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(216, 168, 82, 0.48)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Background track
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, startA, endA);
  ctx.stroke();

  // Sweet spot zone (32%–78%)
  ctx.strokeStyle = 'rgba(92, 212, 168, 0.4)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, startA + span * 0.32, startA + span * 0.78);
  ctx.stroke();

  // Danger zone (78%–100%)
  ctx.strokeStyle = 'rgba(226, 91, 69, 0.48)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, startA + span * 0.78, endA);
  ctx.stroke();

  // Live tension progress arc
  const tVal = Math.max(0.03, Math.min(1, state.tension));
  const tensionColor = tVal > 0.78 ? '#ff5d47' : tVal > 0.32 ? '#f5cc5d' : '#73c6dc';
  ctx.strokeStyle = tensionColor;
  ctx.beginPath();
  ctx.arc(cx, cy, r, startA, startA + span * tVal);
  ctx.stroke();

  // Center numeric tension readout
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = tensionColor;
  ctx.font = '700 20px "Trebuchet MS", sans-serif';
  ctx.fillText(`${Math.round(tVal * 100)}%`, cx, cy - 5);
  ctx.fillStyle = '#cfdce3';
  ctx.font = '700 9px "Trebuchet MS", sans-serif';
  ctx.fillText('LINE TENSION', cx, cy + 12);
  ctx.fillStyle = '#97b7c4';
  ctx.font = '600 10px "Trebuchet MS", sans-serif';
  ctx.fillText(`${state.lure.lineOutM.toFixed(1)}m out`, cx, cy + 25);

  // Fish behavior cue pill right beneath the arc (still cleanly in sky!)
  let cue = 'PULL! HOLD REEL';
  let cueBg = 'rgba(30, 88, 72, 0.9)';
  let cueFg = '#bdf5df';
  if (fish.fightMode === FIGHT_MODE.RUN) {
    cue = 'SURGE — EASE REEL · PUMP [A]';
    cueBg = 'rgba(164, 46, 36, 0.92)';
    cueFg = '#ffe6dc';
  } else if (fish.fightMode === FIGHT_MODE.HEADSHAKE) {
    cue = 'HEADSHAKE — FEATHER LINE';
    cueBg = 'rgba(156, 86, 26, 0.92)';
    cueFg = '#fff0d1';
  } else if (fish.fightMode === FIGHT_MODE.DIVE) {
    cue = 'SOUNDING DEEP — PUMP [A]';
    cueBg = 'rgba(138, 62, 34, 0.92)';
    cueFg = '#ffe6d6';
  } else if (fish.fightMode === FIGHT_MODE.LEAP) {
    cue = 'BREACHING — HOLD ROD LOW';
    cueBg = 'rgba(168, 56, 40, 0.92)';
    cueFg = '#fff2df';
  }

  ctx.fillStyle = cueBg;
  ctx.strokeStyle = 'rgba(255, 240, 210, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(cx - 108, cy + 48, 216, 24, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = cueFg;
  ctx.font = '700 11px "Trebuchet MS", sans-serif';
  ctx.fillText(cue, cx, cy + 60);

  // Hooked fish name, weight & stamina bar tucked neatly under the sky tension HUD (keeps water clean!)
  const ratio = Math.max(0, fish.stamina / Math.max(1, fish.maxStamina));
  ctx.fillStyle = 'rgba(11, 24, 38, 0.76)';
  ctx.beginPath();
  ctx.roundRect(cx - 108, cy + 76, 216, 26, 5);
  ctx.fill();
  ctx.fillStyle = WATER_PALETTE.salt;
  ctx.font = '700 11px "Trebuchet MS", sans-serif';
  ctx.fillText(`${fish.name} · ${fish.weightKg.toFixed(1)} kg`, cx, cy + 85);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(cx - 88, cy + 94, 176, 4);
  ctx.fillStyle = fish.fightMode === FIGHT_MODE.TIRED ? '#62d4a8' : '#f2c15a';
  ctx.fillRect(cx - 88, cy + 94, 176 * ratio, 4);

  ctx.restore();
}

export function drawWeighInCard(ctx, state, record) {
  const sp = getSpeciesById(record.speciesId);
  const x = 838;
  const y = 78;
  const w = 416;
  const h = 468;

  ctx.save();

  // Harbor parchment-slate weigh-in card docked on right side (water & boat remain clear!)
  ctx.fillStyle = 'rgba(13, 28, 42, 0.94)';
  ctx.strokeStyle = WATER_PALETTE.brass;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();

  // Inner brass hairline frame
  ctx.strokeStyle = 'rgba(216, 168, 82, 0.3)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);

  // Header ribbon
  ctx.textAlign = 'center';
  ctx.fillStyle = record.gradeColor;
  ctx.font = '700 12px "Trebuchet MS", sans-serif';
  ctx.fillText(`${record.grade} GRADE CATCH  ·  ${record.rarity.toUpperCase()}`, x + w / 2, y + 32);

  ctx.fillStyle = WATER_PALETTE.salt;
  ctx.font = '700 26px Georgia, serif';
  ctx.fillText(record.name, x + w / 2, y + 62);

  ctx.fillStyle = '#9ec0cf';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText(`${sp.latin}  ·  Caught at ${record.depthM.toFixed(1)}m`, x + w / 2, y + 84);

  // Specimen showcase box with illuminated depth backdrop & physical hanging brass harbor scale
  const boxX = x + 26;
  const boxY = y + 98;
  const boxW = w - 52;
  const boxH = 166;
  const boxGrad = ctx.createLinearGradient(boxX, boxY, boxX, boxY + boxH);
  boxGrad.addColorStop(0, '#18445e');
  boxGrad.addColorStop(1, '#091b2c');
  ctx.fillStyle = boxGrad;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(182, 224, 238, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Centered vertical brass harbor spring-scale hanging straight down into the specimen's jaw
  const dialX = boxX + boxW * 0.56;
  const dialY = boxY + 34;
  // Top hanging shackle & brass mount
  ctx.strokeStyle = WATER_PALETTE.brass;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(dialX, boxY + 4);
  ctx.lineTo(dialX, dialY - 22);
  ctx.stroke();
  // Brass dial face with calibration ticks
  ctx.fillStyle = '#efe5cf';
  ctx.strokeStyle = WATER_PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(dialX, dialY, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let tk = 0; tk < 12; tk += 1) {
    const a = -Math.PI * 0.8 + (tk / 11) * Math.PI * 1.6;
    ctx.strokeStyle = tk >= 9 ? '#b93f34' : '#314454';
    ctx.lineWidth = tk % 3 === 0 ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(dialX + Math.cos(a) * 15, dialY + Math.sin(a) * 15);
    ctx.lineTo(dialX + Math.cos(a) * 19, dialY + Math.sin(a) * 19);
    ctx.stroke();
  }
  // Red spring-scale needle deflected heavily by actual catch weight!
  const needleA = -Math.PI * 0.8 + Math.min(1, record.weightKg / 22) * Math.PI * 1.55;
  ctx.strokeStyle = '#c83a2b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(dialX, dialY);
  ctx.lineTo(dialX + Math.cos(needleA) * 16, dialY + Math.sin(needleA) * 16);
  ctx.stroke();
  ctx.fillStyle = '#2c3d4d';
  ctx.beginPath();
  ctx.arc(dialX, dialY, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#334656';
  ctx.font = '700 8px "Trebuchet MS", sans-serif';
  ctx.fillText('KG', dialX, dialY + 11);

  // Brass weigh-hook hanging straight down from bottom of scale dial into fish lip
  const hookX = dialX;
  const hookY = dialY + 22;
  ctx.strokeStyle = WATER_PALETTE.brass;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(hookX, hookY);
  ctx.lineTo(hookX, hookY + 13);
  ctx.arc(hookX + 4, hookY + 13, 4, Math.PI, 0, true);
  ctx.stroke();

  // Specimen suspended steeply head-up directly beneath the brass hook (fits 100% inside box)
  drawSpeciesFish(ctx, sp, {
    x: hookX - 24,
    y: boxY + 106,
    scale: 1.58,
    dir: 1,
    swimPhase: 0.4,
    tilt: -0.92,
    alpha: 1,
    silhouetteMix: 0,
    mouthOpen: true,
  });

  // Glistening seawater droplets dripping off the suspended tail & flanks
  ctx.fillStyle = 'rgba(202, 240, 255, 0.72)';
  const drops = [
    [hookX - 50, boxY + 144, 2.1],
    [hookX - 55, boxY + 156, 1.7],
    [hookX - 32, boxY + 150, 1.9],
    [hookX - 16, boxY + 138, 1.6],
  ];
  for (let d = 0; d < drops.length; d += 1) {
    ctx.beginPath();
    ctx.ellipse(drops[d][0], drops[d][1], drops[d][2] * 0.75, drops[d][2] * 1.45, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Big readable Weight & Length & Value metrics
  const rowY = y + 302;
  drawMetricBlock(ctx, x + 28, rowY, 114, 'WEIGHT', `${record.weightKg.toFixed(2)} kg`, '#fff6dd');
  drawMetricBlock(ctx, x + 151, rowY, 114, 'LENGTH', `${record.lengthCm} cm`, '#d8eef5');
  drawMetricBlock(ctx, x + 274, rowY, 114, 'WORTH', `+$${record.value}`, '#7fe3b8');

  // Chef Special & Spot context
  ctx.textAlign = 'left';
  ctx.font = '600 13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#c9dce5';
  ctx.fillText(`Spot: ${record.spotName} (${record.timeLabel})`, x + 30, y + 368);
  if (record.chefBonus) {
    ctx.fillStyle = '#f5cc5d';
    ctx.fillText('★ Wharf Chef Special Demand Bonus (+35% value)', x + 30, y + 390);
  } else {
    const summary = summarizeDay(state);
    ctx.fillStyle = '#9ec4d1';
    ctx.fillText(`Today's Creel: ${summary.count} fish · ${summary.totalKg.toFixed(1)} kg · $${summary.totalValue} worth`, x + 30, y + 390);
  }

  // Action footer prompt with generous padding
  ctx.fillStyle = '#255c4e';
  ctx.strokeStyle = '#7fe3b8';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x + 34, y + 408, w - 68, 38, 7);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7fbf9';
  ctx.font = '700 14px "Trebuchet MS", sans-serif';
  ctx.fillText('Keep in Livewell  [Click / Space]', x + w / 2, y + 432);

  ctx.restore();
}

function drawMetricBlock(ctx, x, y, w, label, val, valColor) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 19, 30, 0.72)';
  ctx.strokeStyle = 'rgba(216, 168, 82, 0.26)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y - 24, w, 60, 7);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#91aebc';
  ctx.font = '700 10px "Trebuchet MS", sans-serif';
  ctx.fillText(label, x + w / 2, y - 6);
  ctx.fillStyle = valColor;
  ctx.font = '700 20px "Trebuchet MS", sans-serif';
  ctx.fillText(val, x + w / 2, y + 20);
  ctx.restore();
}

export function drawTitleOverlay(ctx, state) {
  ctx.save();
  const panelX = VIEW.width / 2 - 270;
  const panelY = 76;
  const panelW = 540;
  const panelH = 228;

  ctx.fillStyle = 'rgba(11, 25, 39, 0.84)';
  ctx.strokeStyle = WATER_PALETTE.brass;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = WATER_PALETTE.brass;
  ctx.font = '700 13px "Trebuchet MS", sans-serif';
  ctx.fillText('COASTAL ANGLING & HARBOR LEDGER', VIEW.width / 2, panelY + 34);

  ctx.fillStyle = WATER_PALETTE.salt;
  ctx.font = '700 44px Georgia, serif';
  ctx.fillText('SALTBELL SOUND', VIEW.width / 2, panelY + 84);

  ctx.fillStyle = '#c8dce5';
  ctx.font = '600 14px "Trebuchet MS", sans-serif';
  ctx.fillText('5 Coastal Spots · 4 Tides · 24 Species · 18 Tackle Upgrades', VIEW.width / 2, panelY + 118);
  ctx.fillStyle = '#9ec2cf';
  ctx.font = '600 13px "Trebuchet MS", sans-serif';
  ctx.fillText('Read the depth column, strike the bite, ease the reel on red surges.', VIEW.width / 2, panelY + 142);

  // Start button
  ctx.fillStyle = '#b95838';
  ctx.strokeStyle = '#ffdf9e';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(VIEW.width / 2 - 122, panelY + 164, 244, 42, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff9ee';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText('Cast Off  [Click or Space]', VIEW.width / 2, panelY + 190);
  ctx.restore();
}
