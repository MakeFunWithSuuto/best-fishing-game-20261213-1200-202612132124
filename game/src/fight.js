// Underwater fish population AI, nibble-to-strike telegraphing, tension fight state machine,
// and live parabolic rod bending kinematics.

import { FIGHT_MODE, PHASE, SIM, VIEW, depthMetersToY, yToDepthMeters } from './config.js';
import { clamp, lerp, pickWeighted, randRange } from './random.js';
import { SPECIES_CATALOG, getSpeciesById } from './species.js';
import { getRodButtAnchor } from './casting.js';
import { getFishMouthWorldPos } from './fish-art.js';

export function eligibleSpeciesForContext(spot, timeWindow) {
  return SPECIES_CATALOG.filter((sp) => sp.spots.includes(spot.id));
}

export function spawnSchoolFish(rng, spot, timeWindow, idCounter, existingCount) {
  const pool = eligibleSpeciesForContext(spot, timeWindow);
  const chosen = pickWeighted(rng, pool, (sp) => {
    let w = sp.rarity === 'common' ? 36 : sp.rarity === 'uncommon' ? 20 : sp.rarity === 'rare' ? 10 : 4;
    if (sp.times.includes(timeWindow.id)) w *= 2.4;
    else w *= 0.45;
    return w;
  });

  const depthM = clamp(
    randRange(rng, chosen.minDepth, Math.min(chosen.maxDepth, spot.maxDepth - 0.8)),
    0.9,
    spot.maxDepth - 0.8,
  );
  const weightRatio = Math.pow(rng(), 1.32);
  const weightKg = chosen.minKg + (chosen.maxKg - chosen.minKg) * weightRatio;
  const dir = rng() < 0.5 ? 1 : -1;
  const x = existingCount < 10 ? randRange(rng, 320, VIEW.width - 90) : dir > 0 ? 290 : VIEW.width - 55;
  const scale = clamp(0.62 + Math.pow(weightKg, 0.32) * 0.42, 0.65, 2.05);

  return {
    uid: idCounter,
    speciesId: chosen.id,
    name: chosen.name,
    rarity: chosen.rarity,
    x,
    y: depthMetersToY(depthM),
    vx: dir * randRange(rng, 22, 54),
    vy: 0,
    dir,
    depthM,
    weightKg,
    scale,
    swimPhase: rng() * Math.PI * 2,
    interest: 0,
    aiState: 'patrol',
    nibbleCount: 0,
    nibbleTimer: 0,
    stamina: chosen.stamina * (0.85 + weightRatio * 0.45),
    maxStamina: chosen.stamina * (0.85 + weightRatio * 0.45),
    fightMode: FIGHT_MODE.RUN,
    modeTimer: 1.6,
    breachTimer: 0,
    hooked: false,
  };
}

export function stepUnderwaterFish(state, rig, dt, spawnRipple, spawnSplash) {
  const lure = state.lure;
  const lureActive = state.phase === PHASE.SINKING || state.phase === PHASE.BITE;
  let bitingFish = null;

  for (let i = 0; i < state.fishPool.length; i += 1) {
    const fish = state.fishPool[i];
    if (fish.hooked) continue;

    const sp = getSpeciesById(fish.speciesId);
    fish.swimPhase += dt * (3.8 + Math.abs(fish.vx) * 0.045);

    if (!lureActive || state.biteFishId !== null && state.biteFishId !== fish.uid) {
      fish.aiState = 'patrol';
      fish.interest = Math.max(0, fish.interest - dt * 0.6);
    }

    if (lureActive && (state.biteFishId === null || state.biteFishId === fish.uid)) {
      const dx = lure.x - fish.x;
      const dy = lure.y - fish.y;
      const dist = Math.hypot(dx, dy);
      const lureMatches = sp.lures.includes(rig.lure.id);
      const timeBonus = sp.times.includes(state.timeWindow.id) ? 1.32 : 0.72;
      const twitchBoost = lure.twitchTimer > 0 ? 1.48 : 1.0;
      const glowBoost = rig.lure.glow && (state.timeWindow.id === 'dusk' || fish.depthM > 11) ? 1.35 : 1.0;
      const radius = rig.lure.attractRadius * (lureMatches ? 1.25 : 0.72) * rig.stealth * state.weather.biteMult;

      if (dist < radius && state.phase === PHASE.SINKING) {
        fish.interest = Math.min(1.6, fish.interest + dt * (lureMatches ? 0.85 : 0.34) * timeBonus * twitchBoost * glowBoost);
        if (fish.interest > 0.35) {
          fish.aiState = 'inspect';
          const approachSpeed = lureMatches ? 88 : 56;
          fish.vx = lerp(fish.vx, clamp(dx * 1.45, -approachSpeed, approachSpeed), dt * 3.5);
          fish.vy = lerp(fish.vy, clamp(dy * 1.35, -48, 48), dt * 3.5);
          fish.dir = dx >= 0 ? 1 : -1;
        }
        if (dist < 30 && fish.interest >= 0.75) {
          fish.nibbleTimer -= dt;
          if (fish.nibbleTimer <= 0) {
            fish.nibbleCount += 1;
            fish.nibbleTimer = 0.52 + state.rng() * 0.42;
            state.rodTipNod = 1.0;
            spawnRipple(lure.x, VIEW.waterlineY + 2, 0.9);
            state.pendingEvents.push('nibble');
            if (fish.nibbleCount >= 2 || fish.interest > 1.12) {
              bitingFish = fish;
              state.biteFishId = fish.uid;
              state.phase = PHASE.BITE;
              state.strikeTimer = rig.strikeWindow;
              state.bitePulse = 1.0;
              spawnSplash(lure.x, VIEW.waterlineY, 14, 1.15);
              spawnRipple(lure.x, VIEW.waterlineY + 2, 1.55);
              state.pendingEvents.push('bite');
            }
          }
        }
      } else if (state.phase === PHASE.BITE && state.biteFishId === fish.uid) {
        fish.x = lerp(fish.x, lure.x + (fish.dir > 0 ? -12 : 12), dt * 9);
        fish.y = lerp(fish.y, lure.y + Math.sin(state.elapsed * 26) * 5, dt * 9);
        bitingFish = fish;
      }
    }

    if (fish.aiState === 'patrol') {
      const targetY = depthMetersToY(clamp(fish.depthM, sp.minDepth, Math.min(sp.maxDepth, state.spot.maxDepth - 0.8)));
      fish.vy += (targetY - fish.y) * dt * 0.9;
      fish.vy *= 0.94;
      const cruiseSpeed = 24 + (sp.power * 16);
      fish.vx = lerp(fish.vx, fish.dir * cruiseSpeed, dt * 1.4);
      if (fish.x < 280) fish.dir = 1;
      if (fish.x > VIEW.width - 58) fish.dir = -1;
    }

    fish.x = clamp(fish.x + fish.vx * dt, 260, VIEW.width - 42);
    fish.y = clamp(fish.y + fish.vy * dt, VIEW.waterlineY + 18, depthMetersToY(state.spot.maxDepth - 0.5));
    fish.depthM = yToDepthMeters(fish.y);
  }

  return bitingFish;
}

export function beginFishFight(state, fish, spawnSplash) {
  fish.hooked = true;
  fish.aiState = 'fighting';
  fish.fightMode = FIGHT_MODE.RUN;
  fish.modeTimer = 1.7;
  state.activeFish = fish;
  state.biteFishId = null;
  state.phase = PHASE.FIGHTING;
  state.tension = 0.34;
  state.slackTime = 0;
  state.hitstopTimer = SIM.hitstopStrikeSec;
  state.screenShake = 7.5;
  state.fightBanner = 'HOOKED! READ THE RUN';
  state.fightBannerTimer = 1.6;
  spawnSplash(fish.x, Math.min(fish.y, VIEW.waterlineY + 6), 18, 1.35);
}

function chooseNextFightMode(rng, sp, fish) {
  if (fish.stamina < fish.maxStamina * 0.25 && rng() < 0.65) {
    return { mode: FIGHT_MODE.TIRED, dur: 2.3 };
  }
  const roll = rng();
  if (sp.fightStyle === 'leaper' && roll < 0.34) return { mode: FIGHT_MODE.LEAP, dur: 1.25 };
  if (sp.fightStyle === 'diver' && roll < 0.42) return { mode: FIGHT_MODE.DIVE, dur: 1.9 };
  if (sp.fightStyle === 'thrasher' && roll < 0.42) return { mode: FIGHT_MODE.HEADSHAKE, dur: 1.55 };
  if (roll < 0.42) return { mode: FIGHT_MODE.RUN, dur: 1.85 };
  if (roll < 0.68) return { mode: FIGHT_MODE.HEADSHAKE, dur: 1.45 };
  return { mode: FIGHT_MODE.TIRED, dur: 2.05 };
}

export function stepFishFight(state, rig, input, dt, spawnSplash, spawnRipple) {
  const fish = state.activeFish;
  if (!fish) return null;

  const sp = getSpeciesById(fish.speciesId);
  const weightScale = 0.72 + (fish.weightKg / Math.max(1, rig.rod.maxWeightKg)) * 0.55;
  const fishForce = sp.power * weightScale;

  fish.modeTimer -= dt;
  if (fish.modeTimer <= 0) {
    const next = chooseNextFightMode(state.rng, sp, fish);
    fish.fightMode = next.mode;
    fish.modeTimer = next.dur;
    if (next.mode === FIGHT_MODE.LEAP) {
      fish.breachTimer = 1.05;
      spawnSplash(fish.x, VIEW.waterlineY, 22, 1.45);
      spawnRipple(fish.x, VIEW.waterlineY + 2, 1.7);
      state.screenShake = Math.max(state.screenShake, 5.5);
      state.pendingEvents.push('breach');
    } else if (next.mode === FIGHT_MODE.RUN) {
      state.pendingEvents.push('surge');
    }
  }

  const rodPump = input.pumpAxis; // -1 lean left (pull back), +1 lean right
  state.rodLean = lerp(state.rodLean, rodPump, dt * 8);

  const isAggressive =
    fish.fightMode === FIGHT_MODE.RUN ||
    fish.fightMode === FIGHT_MODE.HEADSHAKE ||
    fish.fightMode === FIGHT_MODE.DIVE ||
    fish.fightMode === FIGHT_MODE.LEAP;

  // Reading the fish: reeling during a fierce surge spikes tension; leaning left (pumping opposite)
  // while feathering the reel drains fish stamina safely.
  const boatTargetX = VIEW.boatX + 108;
  const boatTargetY = VIEW.waterlineY + 22;

  let tensionDelta = 0;
  let staminaDrain = 5.5;
  let fx = 0;
  let fy = 0;

  if (fish.fightMode === FIGHT_MODE.RUN) {
    fx = 92 * fishForce;
    fy = Math.sin(state.elapsed * 9) * 28;
    fish.dir = 1;
    if (input.reelHeld) {
      tensionDelta += (0.58 * fishForce) / rig.tensionResistance;
      staminaDrain += 10 * rig.pumpPower;
    } else {
      tensionDelta -= rig.dragCooling * 0.78;
      staminaDrain += rodPump < -0.25 ? 16 * rig.pumpPower : 9;
    }
  } else if (fish.fightMode === FIGHT_MODE.HEADSHAKE) {
    fx = Math.sin(state.elapsed * 22) * 58 * fishForce;
    fy = Math.cos(state.elapsed * 18) * 44;
    fish.dir = fx >= 0 ? 1 : -1;
    if (input.reelHeld) {
      tensionDelta += (0.44 * fishForce) / rig.tensionResistance;
      staminaDrain += 11 * rig.pumpPower;
    } else {
      tensionDelta -= rig.dragCooling * 0.92;
      staminaDrain += 13 * rig.pumpPower;
    }
  } else if (fish.fightMode === FIGHT_MODE.DIVE) {
    fx = 36 * fishForce;
    fy = 84 * fishForce;
    fish.dir = 1;
    if (input.reelHeld) {
      tensionDelta += (0.48 * fishForce) / rig.tensionResistance;
      staminaDrain += 10 * rig.pumpPower;
    } else {
      tensionDelta -= rig.dragCooling * 0.85;
      staminaDrain += rodPump < -0.25 ? 15 * rig.pumpPower : 8;
    }
  } else if (fish.fightMode === FIGHT_MODE.LEAP) {
    fish.breachTimer = Math.max(0, fish.breachTimer - dt);
    const arc = Math.sin(clamp(1 - fish.breachTimer / 1.05, 0, 1) * Math.PI);
    fx = 28;
    fy = (VIEW.waterlineY - 68 * arc - fish.y) * 5.2;
    fish.dir = -1;
    if (input.reelHeld) {
      tensionDelta += (0.52 * fishForce) / rig.tensionResistance;
    } else {
      tensionDelta -= rig.dragCooling * 0.8;
      staminaDrain += 15 * rig.pumpPower;
    }
  } else {
    // TIRED: ideal window to reel hard & pump left!
    fx = -12;
    fy = (VIEW.waterlineY + 70 - fish.y) * 0.5;
    fish.dir = -1;
    if (input.reelHeld) {
      tensionDelta += (0.14 * fishForce) / rig.tensionResistance - rig.dragCooling * 0.16;
      staminaDrain += 18 * rig.pumpPower;
    } else {
      tensionDelta -= rig.dragCooling * 1.15;
    }
  }

  // Pulling fish toward the boat when reeling or pumping left.
  if (input.reelHeld) {
    const pullGain = rig.reelPower * (isAggressive ? 0.58 : 1.38) * (rodPump < -0.25 ? 1.24 : 1.0);
    const toBoatX = boatTargetX - fish.x;
    const toBoatY = boatTargetY - fish.y;
    const d = Math.max(1, Math.hypot(toBoatX, toBoatY));
    fx += (toBoatX / d) * pullGain;
    fy += (toBoatY / d) * pullGain * 0.88;
  } else if (rodPump < -0.25) {
    fx -= 44 * rig.pumpPower;
    fy -= 20 * rig.pumpPower;
  }

  fish.x = clamp(fish.x + fx * dt, boatTargetX - 8, VIEW.width - 54);
  const minY = fish.fightMode === FIGHT_MODE.LEAP ? VIEW.waterlineY - 82 : VIEW.waterlineY + 14;
  const maxY = depthMetersToY(state.spot.maxDepth - 0.5);
  fish.y = clamp(fish.y + fy * dt, minY, maxY);
  fish.depthM = Math.max(0, yToDepthMeters(fish.y));
  fish.swimPhase += dt * (isAggressive ? 14 : 6);
  fish.stamina = Math.max(0, fish.stamina - staminaDrain * dt);

  const renderScale = Math.max(1.22, fish.scale * 1.18);
  const fightTilt =
    fish.fightMode === FIGHT_MODE.LEAP
      ? -0.34
      : fish.fightMode === FIGHT_MODE.HEADSHAKE
        ? Math.sin(state.elapsed * 28) * 0.24
        : fish.fightMode === FIGHT_MODE.DIVE
          ? 0.34
          : fish.fightMode === FIGHT_MODE.RUN
            ? 0.16 * fish.dir
            : -0.06;
  const mouth = getFishMouthWorldPos(fish, sp, renderScale, fightTilt);
  state.lure.x = mouth.x;
  state.lure.y = mouth.y;
  state.lure.depthM = fish.depthM;
  state.lure.lineOutM = Math.max(1.0, Math.hypot(mouth.x - boatTargetX, mouth.y - boatTargetY) / 24);

  // Sweet-spot tension bonus + line snap / slack escape checks.
  state.tension = clamp(state.tension + tensionDelta * dt, 0.04, 1.05);
  if (state.tension >= 0.32 && state.tension <= 0.78) {
    fish.stamina = Math.max(0, fish.stamina - 6 * dt);
  }
  if (state.tension > 0.8) {
    state.screenShake = Math.max(state.screenShake, (state.tension - 0.78) * 14);
  }
  if (isAggressive && fish.y < VIEW.waterlineY + 26 && Math.floor(state.elapsed * 9) !== Math.floor((state.elapsed - dt) * 9)) {
    spawnSplash(fish.x, VIEW.waterlineY, 7, 0.8);
    spawnRipple(fish.x, VIEW.waterlineY + 2, 0.95);
  }

  if (state.tension < 0.09) {
    state.slackTime += dt;
  } else {
    state.slackTime = Math.max(0, state.slackTime - dt * 1.6);
  }

  if (state.tension >= 1.0) {
    return 'snap';
  }
  if (state.slackTime >= 2.8) {
    return 'slack-lost';
  }
  if (Math.hypot(fish.x - boatTargetX, fish.y - boatTargetY) < 42 || (fish.x < boatTargetX + 36 && fish.stamina <= 0.5)) {
    return 'landed';
  }
  return null;
}

export function computeParabolicRodCurve(state) {
  const butt = getRodButtAnchor(state.boatBobY);
  const leanOffset = state.rodLean * 0.22;
  const chargeBack = state.phase === PHASE.CHARGING ? -state.castPower * 0.65 : 0;
  const baseAngle = -0.82 + leanOffset + chargeBack;
  const length = 148;
  const bend =
    state.phase === PHASE.FIGHTING
      ? clamp(0.45 + state.tension * 1.18, 0.45, 1.62)
      : state.phase === PHASE.BITE
        ? 0.88
        : state.rodTipNod * 0.36;

  const ctrlDist = length * 0.56;
  const ctrlX = butt.x + Math.cos(baseAngle) * ctrlDist;
  const ctrlY = butt.y + Math.sin(baseAngle) * ctrlDist;

  const tipAngle = baseAngle + bend * 1.05;
  const tipX = butt.x + Math.cos(baseAngle) * (length * 0.44) + Math.cos(tipAngle) * (length * 0.62);
  const tipY = butt.y + Math.sin(baseAngle) * (length * 0.44) + Math.sin(tipAngle) * (length * 0.62);

  return { buttX: butt.x, buttY: butt.y, ctrlX, ctrlY, tipX, tipY, bend };
}
