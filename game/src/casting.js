// Casting trajectory physics, wind drift, lure sink/retrieve kinematics, and rod tip anchor.

import { SIM, VIEW, depthMetersToY, yToDepthMeters } from './config.js';
import { clamp } from './random.js';

export function getRodButtAnchor(boatBobY) {
  return {
    x: VIEW.boatX + 46,
    y: VIEW.boatY + boatBobY - 26,
  };
}

export function getNeutralRodTip(boatBobY, rodAngleRad = -0.64, rodLength = 128) {
  const butt = getRodButtAnchor(boatBobY);
  return {
    buttX: butt.x,
    buttY: butt.y,
    tipX: butt.x + Math.cos(rodAngleRad) * rodLength,
    tipY: butt.y + Math.sin(rodAngleRad) * rodLength,
  };
}

export function launchCast(state, rig, powerRatio, aimNorm) {
  const anchor = getNeutralRodTip(state.boatBobY);
  const clampedPower = clamp(powerRatio, 0.18, 1.0);
  const windFactor = 1 + (state.weather.windKt * state.windDir) * 0.011;
  const distPx = clamp((195 + clampedPower * (rig.maxCastPx - 195)) * windFactor, 180, VIEW.width - 255);
  const targetX = clamp(anchor.tipX + distPx, 320, VIEW.width - 78);
  const flightTime = 0.62 + clampedPower * 0.42;
  const vx = (targetX - anchor.tipX) / flightTime;
  const vy = (VIEW.waterlineY - anchor.tipY - 0.5 * SIM.gravity * flightTime * flightTime) / flightTime - aimNorm * 45;

  state.lure.x = anchor.tipX;
  state.lure.y = anchor.tipY;
  state.lure.vx = vx;
  state.lure.vy = vy;
  state.lure.inWater = false;
  state.lure.twitchTimer = 0;
  state.lure.depthM = 0;
  state.lure.lineOutM = Math.max(4, (distPx / 26));
  state.castArcPreview = [];
}

export function computeCastPreviewPoints(state, rig, powerRatio) {
  const anchor = getNeutralRodTip(state.boatBobY);
  const clampedPower = clamp(powerRatio, 0.18, 1.0);
  const windFactor = 1 + (state.weather.windKt * state.windDir) * 0.011;
  const distPx = clamp((195 + clampedPower * (rig.maxCastPx - 195)) * windFactor, 180, VIEW.width - 255);
  const targetX = clamp(anchor.tipX + distPx, 320, VIEW.width - 78);
  const flightTime = 0.62 + clampedPower * 0.42;
  const vx = (targetX - anchor.tipX) / flightTime;
  const vy = (VIEW.waterlineY - anchor.tipY - 0.5 * SIM.gravity * flightTime * flightTime) / flightTime;
  const pts = [];
  for (let i = 1; i <= 14; i += 1) {
    const t = (flightTime * i) / 14;
    pts.push({
      x: anchor.tipX + vx * t,
      y: anchor.tipY + vy * t + 0.5 * SIM.gravity * t * t,
    });
  }
  return { pts, targetX };
}

export function stepCastingFlight(state, dt, spawnSplash, spawnRipple) {
  const lure = state.lure;
  lure.x += lure.vx * dt;
  lure.y += lure.vy * dt;
  lure.vy += SIM.gravity * dt;

  if (lure.y >= VIEW.waterlineY + 4) {
    lure.y = VIEW.waterlineY + 6;
    lure.vx *= 0.18;
    lure.vy = 24;
    lure.inWater = true;
    lure.depthM = yToDepthMeters(lure.y);
    spawnSplash(lure.x, VIEW.waterlineY, 12, 1.0);
    spawnRipple(lure.x, VIEW.waterlineY + 2, 1.25);
    return true;
  }
  return false;
}

export function stepLureInWater(state, rig, input, dt, spawnRipple) {
  const lure = state.lure;
  const spotMaxY = depthMetersToY(state.spot.maxDepth - 0.8);
  const currentDrift = state.spot.currentBias * 18;
  const sinkPxPerSec = rig.lure.sinkRate * 26;

  if (lure.twitchTimer > 0) lure.twitchTimer = Math.max(0, lure.twitchTimer - dt);

  if (input.twitchJustPressed) {
    lure.twitchTimer = 0.48;
    lure.vx -= 52;
    lure.vy -= 42;
    if (lure.depthM < 2.2) {
      spawnRipple(lure.x, VIEW.waterlineY + 2, 1.05);
    }
  }

  if (input.reelHeld) {
    const pull = rig.reelPower * 0.92;
    lure.vx = -pull * 0.82;
    const liftBias = rig.lure.zone === 'surface' ? -68 : rig.lure.zone === 'mid' ? -26 : -14;
    lure.vy += (liftBias - lure.vy) * Math.min(1, dt * 4.5);
  } else {
    lure.vx += (currentDrift - lure.vx) * Math.min(1, dt * 2.8);
    const targetSink = rig.lure.zone === 'surface' && lure.y > VIEW.waterlineY + 26 ? -18 : sinkPxPerSec;
    lure.vy += (targetSink - lure.vy) * Math.min(1, dt * 3.2);
  }

  lure.x = clamp(lure.x + lure.vx * dt, VIEW.boatX + 108, VIEW.width - 52);
  lure.y = clamp(lure.y + lure.vy * dt, VIEW.waterlineY + 8, spotMaxY);
  lure.depthM = yToDepthMeters(lure.y);
  lure.lineOutM = Math.max(1.5, Math.hypot(lure.x - (VIEW.boatX + 120), lure.y - (VIEW.boatY - 80)) / 24);

  // Surface popper leaves rhythmic ripples when twitched or reeled near topwater.
  if (lure.depthM < 1.8 && (input.reelHeld || lure.twitchTimer > 0.2) && Math.floor(state.elapsed * 5) !== Math.floor((state.elapsed - dt) * 5)) {
    spawnRipple(lure.x, VIEW.waterlineY + 2, 0.72);
  }

  // Reeling all the way back to the skiff stows the rig cleanly.
  if (input.reelHeld && lure.x <= VIEW.boatX + 114 && lure.y <= VIEW.waterlineY + 42) {
    return true;
  }
  return false;
}
