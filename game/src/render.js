// Master canvas frame compositor for Saltbell Sound: layers sky, coast, water column,
// underwater fish, flexing rod, dynamic fishing line, lures, splashes, ripples, HUD, and wharf UI.

import { FIGHT_MODE, PHASE, VIEW } from './config.js';
import { getSpeciesById } from './species.js';
import { computeCastPreviewPoints } from './casting.js';
import { computeParabolicRodCurve } from './fight.js';
import { drawSkyAndCoast, drawSurfaceWaves, drawWaterColumn, drawWeatherOverlay } from './environment.js';
import { drawSkiffAndAngler } from './boat-angler.js';
import { drawSpeciesFish, getFishMouthWorldPos } from './fish-art.js';
import { drawHudOverlay, drawTensionArc, drawTitleOverlay, drawWeighInCard } from './hud.js';
import { drawWharfOverlay } from './shop-ui.js';

export function renderGameFrame(ctx, state, rig) {
  ctx.save();

  // Subtle Sakurai hit-shake during hookset / heavy tension surges
  if (state.screenShake > 0.2) {
    const sx = Math.sin(state.elapsed * 64) * state.screenShake;
    const sy = Math.cos(state.elapsed * 53) * state.screenShake * 0.65;
    ctx.translate(sx, sy);
  }

  drawSkyAndCoast(ctx, state);
  drawWaterColumn(ctx, state);

  // Ambient underwater bubbles
  drawBubbles(ctx, state);

  // Cast arc preview while charging
  if (state.phase === PHASE.CHARGING) {
    drawCastArcPreview(ctx, state, rig);
  }

  // Draw free-swimming fish in the water column
  drawUnderwaterSchool(ctx, state);

  // Draw surface wave band & surface ripples
  drawSurfaceWaves(ctx, state);
  drawSurfaceRipples(ctx, state);

  // Draw skiff & angler
  drawSkiffAndAngler(ctx, state, rig);

  // Compute flexing rod curve and draw rod (hidden during net-landing hoist pose)
  const rodCurve = computeParabolicRodCurve(state);
  if (state.phase !== PHASE.CAUGHT) {
    drawFishingRod(ctx, rodCurve, rig);
  }

  // Hooked fish drawn first with dynamic bubble wake, then fishing line terminates cleanly at its mouth lip!
  if (state.activeFish && state.phase === PHASE.FIGHTING) {
    drawHookedFish(ctx, state);
  }

  drawFishingLineAndLure(ctx, state, rodCurve, rig);

  // Water splashes and floating callout bursts
  drawSplashes(ctx, state);
  drawWeatherOverlay(ctx, state);

  // Bite telegraph & tension feedback right where the eye looks (never cluttering the water)
  if (state.phase === PHASE.BITE) {
    drawBiteCallout(ctx, state);
  }
  if (state.phase === PHASE.FIGHTING && state.activeFish) {
    drawTensionArc(ctx, state, rodCurve);
  }
  if (state.phase === PHASE.SNAP && state.snapMessage) {
    drawSnapToast(ctx, state);
  }

  // Clean edge-hugging HUD
  if (state.phase !== PHASE.TITLE) {
    drawHudOverlay(ctx, state, rig);
  }

  // Side-mounted Scale Weigh-In Card on catch landing
  if (state.phase === PHASE.CAUGHT && state.lastCatch) {
    drawWeighInCard(ctx, state, state.lastCatch);
  }

  // Wharf Market, Catch Ledger, Tackle Outfitter & Species Guide
  if (state.phase === PHASE.WHARF) {
    drawWharfOverlay(ctx, state, rig);
  }

  // Atmospheric Title Banner over live harbor scene
  if (state.phase === PHASE.TITLE) {
    drawTitleOverlay(ctx, state);
  }

  ctx.restore();
}

function drawCastArcPreview(ctx, state, rig) {
  const { pts, targetX } = computeCastPreviewPoints(state, rig, state.castPower);
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 224, 152, 0.85)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 1) {
    if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
    else ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Landing ring on the surface
  ctx.strokeStyle = '#f5d273';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(targetX, VIEW.waterlineY + 2, 22, 6, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Power gauge beside boat
  const gx = VIEW.boatX + 112;
  const gy = VIEW.boatY - 122;
  ctx.fillStyle = 'rgba(10, 24, 38, 0.78)';
  ctx.fillRect(gx, gy, 118, 12);
  ctx.fillStyle = state.castPower > 0.85 ? '#f5cc5d' : '#65c4b4';
  ctx.fillRect(gx + 2, gy + 2, Math.round(114 * state.castPower), 8);
  ctx.fillStyle = '#f1efe6';
  ctx.font = '700 11px "Trebuchet MS", sans-serif';
  ctx.fillText(`CAST ${Math.round(state.castPower * 100)}%`, gx, gy - 5);
  ctx.restore();
}

function drawUnderwaterSchool(ctx, state) {
  for (let i = 0; i < state.fishPool.length; i += 1) {
    const fish = state.fishPool[i];
    if (fish.hooked) continue;
    const sp = getSpeciesById(fish.speciesId);
    const depthRatio = Math.min(1, fish.depthM / 22);
    const isBiting = state.biteFishId === fish.uid;
    const silhouetteMix = isBiting ? 0.05 : Math.min(0.58, depthRatio * 0.52);
    const alpha = isBiting ? 0.98 : Math.max(0.52, 0.92 - depthRatio * 0.34);
    const tilt = isBiting ? -0.18 * fish.dir : Math.atan2(fish.vy, Math.max(30, Math.abs(fish.vx))) * 0.35 * fish.dir;

    drawSpeciesFish(ctx, sp, {
      x: fish.x,
      y: fish.y,
      scale: fish.scale,
      dir: fish.dir,
      swimPhase: fish.swimPhase,
      tilt,
      alpha,
      silhouetteMix,
      mouthOpen: isBiting,
    });
  }
}

function drawHookedFish(ctx, state) {
  const fish = state.activeFish;
  const sp = getSpeciesById(fish.speciesId);
  const renderScale = Math.max(1.22, fish.scale * 1.18);
  const thrashTilt =
    fish.fightMode === FIGHT_MODE.LEAP
      ? -0.34
      : fish.fightMode === FIGHT_MODE.HEADSHAKE
        ? Math.sin(state.elapsed * 28) * 0.24
        : fish.fightMode === FIGHT_MODE.DIVE
          ? 0.34
          : fish.fightMode === FIGHT_MODE.RUN
            ? 0.16 * fish.dir
            : -0.06;

  // Turbulent bubble-and-vortex wake trailing behind the surging fish's tail
  ctx.save();
  const tailSide = -fish.dir;
  for (let i = 1; i <= 11; i += 1) {
    const wx = fish.x + tailSide * (46 * renderScale + i * 15);
    const wy = fish.y - i * 4.5 + Math.sin(state.elapsed * 16 + i * 1.3) * (3 + i * 0.8);
    const rad = Math.max(1.6, 5.2 - i * 0.34);
    ctx.strokeStyle = `rgba(224, 248, 255, ${(0.58 - i * 0.042).toFixed(3)})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(wx, wy, rad, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Subtle sunlit illumination around the fighting fish so it pops cleanly in the water column
  ctx.save();
  const aura = ctx.createRadialGradient(fish.x, fish.y, 12, fish.x, fish.y, 76 * renderScale);
  aura.addColorStop(0, 'rgba(230, 248, 255, 0.24)');
  aura.addColorStop(1, 'rgba(230, 248, 255, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(fish.x, fish.y, 76 * renderScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawSpeciesFish(ctx, sp, {
    x: fish.x,
    y: fish.y,
    scale: renderScale,
    dir: fish.dir,
    swimPhase: fish.swimPhase,
    tilt: thrashTilt,
    alpha: 1,
    silhouetteMix: 0,
    mouthOpen: true,
  });
}

function drawFishingRod(ctx, rodCurve, rig) {
  ctx.save();
  // Main flexible rod blank
  ctx.strokeStyle = rig.rod.color;
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(rodCurve.buttX, rodCurve.buttY);
  ctx.quadraticCurveTo(rodCurve.ctrlX, rodCurve.ctrlY, rodCurve.tipX, rodCurve.tipY);
  ctx.stroke();

  // Accent highlight along rod spine
  ctx.strokeStyle = rig.rod.accent;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(rodCurve.buttX, rodCurve.buttY);
  ctx.quadraticCurveTo(rodCurve.ctrlX, rodCurve.ctrlY, rodCurve.tipX, rodCurve.tipY);
  ctx.stroke();

  // Reel housing near butt
  ctx.fillStyle = '#d8a852';
  ctx.beginPath();
  ctx.arc(rodCurve.buttX + 18, rodCurve.buttY - 12, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2d2115';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

function drawFishingLineAndLure(ctx, state, rodCurve, rig) {
  const activeLine =
    state.phase === PHASE.CASTING ||
    state.phase === PHASE.SINKING ||
    state.phase === PHASE.BITE ||
    state.phase === PHASE.FIGHTING;

  if (!activeLine) return;

  // Lock line endpoint to exact mouth of hooked fish during fight!
  let lx = state.lure.x;
  let ly = state.lure.y;
  if (state.phase === PHASE.FIGHTING && state.activeFish) {
    const fish = state.activeFish;
    const sp = getSpeciesById(fish.speciesId);
    const renderScale = Math.max(1.22, fish.scale * 1.18);
    const tilt =
      fish.fightMode === FIGHT_MODE.LEAP
        ? -0.34
        : fish.fightMode === FIGHT_MODE.HEADSHAKE
          ? Math.sin(state.elapsed * 28) * 0.24
          : fish.fightMode === FIGHT_MODE.DIVE
            ? 0.34
            : fish.fightMode === FIGHT_MODE.RUN
              ? 0.16 * fish.dir
              : -0.06;
    const mouth = getFishMouthWorldPos(fish, sp, renderScale, tilt);
    lx = mouth.x;
    ly = mouth.y;
  }

  const isTaut = state.phase === PHASE.FIGHTING || state.phase === PHASE.BITE;
  ctx.save();

  const lineColor =
    state.phase === PHASE.FIGHTING && state.tension > 0.78
      ? '#ff7d61'
      : state.phase === PHASE.FIGHTING && state.tension > 0.45
        ? '#ffe299'
        : state.phase === PHASE.BITE
          ? '#fff3c4'
          : rig.line.color;

  // Compute physical surface entry point with subtle underwater refraction kink
  const submerged = state.lure.inWater && ly > VIEW.waterlineY + 4;
  if (submerged) {
    const frac = (VIEW.waterlineY - rodCurve.tipY) / Math.max(1, ly - rodCurve.tipY);
    const rawEntryX = rodCurve.tipX + (lx - rodCurve.tipX) * Math.max(0.08, Math.min(0.95, frac));
    const entryX = isTaut ? rawEntryX - 18 : rawEntryX;
    const entryY = VIEW.waterlineY + 2;

    // Above-water taut chord (with faint vibration aura during fight/strike)
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = isTaut ? 2.1 : 1.5;
    ctx.beginPath();
    ctx.moveTo(rodCurve.tipX, rodCurve.tipY);
    if (isTaut) {
      const vib = Math.sin(state.elapsed * 52) * (state.phase === PHASE.FIGHTING ? state.tension * 2.5 : 2.2);
      ctx.quadraticCurveTo((rodCurve.tipX + entryX) * 0.5, (rodCurve.tipY + entryY) * 0.5 + vib, entryX, entryY);
    } else {
      ctx.quadraticCurveTo((rodCurve.tipX + entryX) * 0.5, (rodCurve.tipY + entryY) * 0.5 + 16, entryX, entryY);
    }
    ctx.stroke();

    // Underwater refracted leader segment curving gracefully to the fish's lip or lure
    ctx.strokeStyle = isTaut ? 'rgba(246, 238, 198, 0.88)' : 'rgba(218, 240, 248, 0.64)';
    ctx.lineWidth = isTaut ? 1.7 : 1.25;
    ctx.beginPath();
    ctx.moveTo(entryX, entryY);
    ctx.quadraticCurveTo((entryX + lx) * 0.5 - 12, (entryY + ly) * 0.5 + (isTaut ? 10 : 18), lx, ly);
    ctx.stroke();

    // Surface float / cork bobber (plunges & tilts hard underwater on BITE; sprays wake on FIGHT)
    if (state.phase === PHASE.BITE) {
      ctx.save();
      ctx.translate(entryX, entryY + 5);
      ctx.rotate(0.58);
      ctx.fillStyle = '#e84d38';
      ctx.beginPath();
      ctx.arc(0, -4, 6, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f5f2e6';
      ctx.beginPath();
      ctx.arc(0, -4, 6, 0, Math.PI);
      ctx.fill();
      ctx.restore();
    } else if (state.phase === PHASE.FIGHTING) {
      // Crisp water-cut spray crown right where taut line slices the waves!
      ctx.strokeStyle = 'rgba(245, 252, 255, 0.86)';
      ctx.lineWidth = 1.6;
      for (let s = -2; s <= 2; s += 1) {
        ctx.beginPath();
        ctx.moveTo(entryX, entryY);
        ctx.quadraticCurveTo(entryX + s * 9, entryY - 12 - Math.abs(s) * 2, entryX + s * 17, entryY - 4);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#e25b45';
      ctx.beginPath();
      ctx.arc(entryX, entryY, 4.8, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f1efe6';
      ctx.beginPath();
      ctx.arc(entryX, entryY, 4.8, 0, Math.PI);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(rodCurve.tipX, rodCurve.tipY);
    ctx.quadraticCurveTo((rodCurve.tipX + lx) * 0.5, (rodCurve.tipY + ly) * 0.5 + 18, lx, ly);
    ctx.stroke();
  }

  // Draw metallic hook/lure glint right at the hooked fish's jaw during fight!
  if (state.phase === PHASE.FIGHTING) {
    ctx.fillStyle = rig.lure.color;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 6.5, 3.4, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff5cc';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(lx, ly, 4.5, -0.4, 1.8);
    ctx.stroke();
  } else {
    if (rig.lure.glow) {
      const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 36);
      glow.addColorStop(0, 'rgba(110, 245, 228, 0.78)');
      glow.addColorStop(1, 'rgba(110, 245, 228, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, 36, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = rig.lure.color;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 9.5, 4.8, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rig.lure.accent;
    ctx.beginPath();
    ctx.arc(lx + 4, ly - 1, 2.3, 0, Math.PI * 2);
    ctx.fill();

    if (state.lure.inWater) {
      ctx.fillStyle = 'rgba(11, 24, 38, 0.74)';
      ctx.beginPath();
      ctx.roundRect(lx - 52, ly - 26, 44, 17, 4);
      ctx.fill();
      ctx.fillStyle = '#e7f4f8';
      ctx.font = '700 11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${state.lure.depthM.toFixed(1)}m`, lx - 30, ly - 14);
      ctx.textAlign = 'left';
    }
  }
  ctx.restore();
}

function drawBiteCallout(ctx, state) {
  const lx = state.lure.x;
  const ly = VIEW.waterlineY - 46;
  const pulse = 1 + Math.sin(state.elapsed * 22) * 0.06;

  ctx.save();
  ctx.translate(lx, ly);
  ctx.scale(pulse, pulse);

  // Stylized nautical diegetic strike spark & crisp compact tag
  ctx.strokeStyle = 'rgba(255, 228, 152, 0.9)';
  ctx.lineWidth = 2;
  const rays = [[-54, -8], [-48, -22], [54, -8], [48, -22]];
  for (let i = 0; i < rays.length; i += 1) {
    ctx.beginPath();
    ctx.moveTo(rays[i][0] * 0.78, rays[i][1] * 0.78);
    ctx.lineTo(rays[i][0], rays[i][1]);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(184, 56, 38, 0.94)';
  ctx.strokeStyle = '#ffdf9e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-48, -19, 96, 32, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fffaf0';
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('STRIKE!', 0, 1);
  ctx.font = '700 9px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffe5ad';
  ctx.fillText('SPACE / CLICK', 0, 10);
  ctx.restore();
}

function drawSnapToast(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(18, 28, 40, 0.86)';
  ctx.strokeStyle = '#e25b45';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(VIEW.width / 2 - 170, 118, 340, 52, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff9d87';
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.snapMessage, VIEW.width / 2, 142);
  ctx.fillStyle = '#d7e2e8';
  ctx.font = '600 12px "Trebuchet MS", sans-serif';
  ctx.fillText('Ease reel during red surges · Click or Space to cast again', VIEW.width / 2, 160);
  ctx.restore();
}

function drawSurfaceRipples(ctx, state) {
  ctx.save();
  for (let i = 0; i < state.ripples.length; i += 1) {
    const r = state.ripples[i];
    const alpha = Math.max(0, r.life / r.maxLife);
    ctx.strokeStyle = `rgba(244, 250, 252, ${(alpha * 0.72).toFixed(3)})`;
    ctx.lineWidth = 2 * alpha + 0.6;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSplashes(ctx, state) {
  ctx.save();
  for (let i = 0; i < state.splashes.length; i += 1) {
    const p = state.splashes[i];
    const alpha = Math.max(0, p.life / p.maxLife);
    const speed = Math.hypot(p.vx, p.vy);
    const stretch = Math.min(2.6, 1 + speed * 0.008);
    const angle = Math.atan2(p.vy, p.vx);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    ctx.fillStyle = `rgba(240, 250, 254, ${(alpha * 0.88).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, (p.size * alpha + 1.1) * stretch, p.size * alpha * 0.55 + 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawBubbles(ctx, state) {
  ctx.save();
  for (let i = 0; i < state.bubbles.length; i += 1) {
    const b = state.bubbles[i];
    ctx.strokeStyle = 'rgba(218, 245, 252, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
