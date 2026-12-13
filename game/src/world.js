// Unified simulation state and fixed-timestep update loop for Saltbell Sound.

import { PHASE, SIM, VIEW } from './config.js';
import { clamp, createRng, randInt, randRange } from './random.js';
import { SPOTS, WEATHERS, getSpotById, getTimeWindowForHour } from './spots.js';
import { LINES, LURES, REELS, RODS, computeRigStats } from './tackle.js';
import { SPECIES_CATALOG } from './species.js';
import { launchCast, stepCastingFlight, stepLureInWater } from './casting.js';
import { beginFishFight, spawnSchoolFish, stepFishFight, stepUnderwaterFish } from './fight.js';
import { createCatchRecord, recordCatchToLedger, sellLivewell } from './ledger.js';
import { getHudButtons } from './hud.js';
import { hitTestWharf } from './shop-ui.js';

export function createWorld(seed = 1) {
  const rng = createRng(seed);
  const state = {
    rng,
    seed,
    elapsed: 0,
    phase: PHASE.TITLE,
    day: 1,
    hour: 7.25,
    timeWindow: getTimeWindowForHour(7.25),
    spot: SPOTS[0],
    weather: WEATHERS[0],
    windDir: 1,
    coins: 90,
    dayEarnings: 0,
    lifetimeEarnings: 0,
    orderBonusToday: 0,
    totalCaught: 0,
    chefSpecialId: 'crown-salmon',
    unlockedSpots: ['kelp-jetty', 'brackish-marsh'],
    ownedRods: ['bamboo-wharf'],
    ownedReels: ['brass-spool'],
    ownedLines: ['mono-6'],
    ownedLures: ['cork-popper', 'brass-spoon'],
    equipped: {
      rod: 'bamboo-wharf',
      reel: 'brass-spool',
      line: 'mono-6',
      lure: 'brass-spoon',
    },
    livewell: [],
    dayLog: [],
    fieldGuide: {},
    claimedOrders: {},
    boatBobY: 0,
    castPower: 0,
    castPowerDir: 1,
    rodLean: 0,
    rodTipNod: 0,
    tension: 0.15,
    slackTime: 0,
    strikeTimer: 0,
    bitePulse: 0,
    biteFishId: null,
    activeFish: null,
    lastCatch: null,
    snapMessage: '',
    snapTimer: 0,
    hitstopTimer: 0,
    screenShake: 0,
    fightBanner: '',
    fightBannerTimer: 0,
    orderToast: '',
    orderToastTimer: 0,
    wharfTab: 'tackle',
    shopCategory: 'rod',
    wharfHitboxes: [],
    lure: {
      x: VIEW.boatX + 120,
      y: VIEW.waterlineY + 12,
      vx: 0,
      vy: 0,
      inWater: false,
      depthM: 0,
      lineOutM: 0,
      twitchTimer: 0,
    },
    fishPool: [],
    nextFishUid: 1,
    splashes: [],
    ripples: [],
    bubbles: [],
    pendingEvents: [],
  };

  seedAmbientParticles(state);
  populateSchool(state, 11);

  return {
    state,
    getRig() {
      return computeRigStats(state.equipped);
    },
    spawnSplash(x, y, count = 10, scale = 1) {
      spawnSplashParticles(state, x, y, count, scale);
    },
    spawnRipple(x, y, scale = 1) {
      spawnRippleRing(state, x, y, scale);
    },
    startFromTitle() {
      if (state.phase === PHASE.TITLE) {
        state.phase = PHASE.IDLE;
      }
    },
    selectSpot(spotId) {
      if (!state.unlockedSpots.includes(spotId)) return false;
      state.spot = getSpotById(spotId);
      resetCastState(state);
      populateSchool(state, 11);
      return true;
    },
    cycleSpot() {
      if (state.phase === PHASE.FIGHTING || state.phase === PHASE.BITE) return;
      const idx = state.unlockedSpots.indexOf(state.spot.id);
      const nextId = state.unlockedSpots[(idx + 1) % state.unlockedSpots.length];
      this.selectSpot(nextId);
    },
    advanceTimeWindow() {
      if (state.phase === PHASE.FIGHTING) return;
      const nextHours = [6.6, 11.5, 16.8, 19.6];
      const currentIdx = nextHours.findIndex((h) => state.hour < h - 0.1);
      const target = currentIdx === -1 ? 6.6 : nextHours[currentIdx];
      if (target < state.hour) {
        this.startNextDay();
        return;
      }
      state.hour = target;
      state.timeWindow = getTimeWindowForHour(state.hour);
      populateSchool(state, 11);
    },
    selectLureIndex(idx) {
      const lure = LURES[idx];
      if (!lure || !state.ownedLures.includes(lure.id)) return false;
      if (state.phase === PHASE.FIGHTING) return false;
      state.equipped.lure = lure.id;
      return true;
    },
    toggleWharf() {
      if (state.phase === PHASE.TITLE) {
        state.phase = PHASE.IDLE;
        return;
      }
      if (state.phase === PHASE.FIGHTING) return;
      if (state.phase === PHASE.WHARF) {
        state.phase = PHASE.IDLE;
      } else {
        resetCastState(state);
        state.phase = PHASE.WHARF;
      }
    },
    closeOverlay() {
      if (state.phase === PHASE.WHARF || state.phase === PHASE.CAUGHT || state.phase === PHASE.SNAP) {
        state.phase = PHASE.IDLE;
      }
    },
    startNextDay() {
      sellLivewell(state);
      state.day += 1;
      state.hour = SIM.dayStartHour + 0.5;
      state.timeWindow = getTimeWindowForHour(state.hour);
      state.weather = WEATHERS[randInt(state.rng, 0, WEATHERS.length - 1)];
      state.windDir = state.rng() < 0.5 ? 1 : -1;
      state.dayLog = [];
      state.livewell = [];
      state.dayEarnings = 0;
      state.orderBonusToday = 0;
      state.claimedOrders = {};
      const specialPool = SPECIES_CATALOG.filter((s) => s.rarity === 'uncommon' || s.rarity === 'rare');
      state.chefSpecialId = specialPool[randInt(state.rng, 0, specialPool.length - 1)].id;
      resetCastState(state);
      state.phase = PHASE.IDLE;
      populateSchool(state, 11);
    },
    handleCanvasClick(x, y) {
      if (state.phase === PHASE.TITLE) {
        state.phase = PHASE.IDLE;
        return true;
      }
      if (state.phase === PHASE.WHARF) {
        const hit = hitTestWharf(state, x, y);
        if (!hit) return true;
        applyWharfAction(this, state, hit);
        return true;
      }
      const btns = getHudButtons();
      if (inRect(x, y, btns.wharfBtn)) {
        this.toggleWharf();
        return true;
      }
      if (inRect(x, y, btns.spotBtn)) {
        this.cycleSpot();
        return true;
      }
      if (inRect(x, y, btns.timeBtn)) {
        this.advanceTimeWindow();
        return true;
      }
      // Lure quick slots along bottom-right
      const slotW = 54;
      const rigY = VIEW.height - 36;
      const startX = VIEW.width - 16 - LURES.length * (slotW + 5);
      if (y >= rigY && y <= rigY + 28) {
        for (let i = 0; i < LURES.length; i += 1) {
          const sx = startX + i * (slotW + 5);
          if (x >= sx && x <= sx + slotW) {
            this.selectLureIndex(i);
            return true;
          }
        }
      }
      return false;
    },
    step(dt, input) {
      return stepWorldSimulation(this, state, dt, input);
    },
  };
}

function inRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function applyWharfAction(world, state, hit) {
  if (hit.action === 'close') {
    state.phase = PHASE.IDLE;
  } else if (hit.action === 'tab') {
    state.wharfTab = hit.value;
  } else if (hit.action === 'category') {
    state.shopCategory = hit.value;
  } else if (hit.action === 'sell') {
    const res = sellLivewell(state);
    if (res.payout > 0) state.pendingEvents.push('coin');
  } else if (hit.action === 'next-day') {
    world.startNextDay();
    state.pendingEvents.push('coin');
  } else if (hit.action === 'travel') {
    world.selectSpot(hit.id);
    state.phase = PHASE.IDLE;
  } else if (hit.action === 'unlock-spot') {
    if (state.coins >= hit.price && !state.unlockedSpots.includes(hit.id)) {
      state.coins -= hit.price;
      state.unlockedSpots.push(hit.id);
      world.selectSpot(hit.id);
      state.pendingEvents.push('coin');
    }
  } else if (hit.action === 'equip') {
    state.equipped[hit.category] = hit.id;
    state.pendingEvents.push('coin');
  } else if (hit.action === 'buy') {
    const keyMap = { rod: 'ownedRods', reel: 'ownedReels', line: 'ownedLines', lure: 'ownedLures' };
    const ownedKey = keyMap[hit.category];
    if (ownedKey && state.coins >= hit.price && !state[ownedKey].includes(hit.id)) {
      state.coins -= hit.price;
      state[ownedKey].push(hit.id);
      state.equipped[hit.category] = hit.id;
      state.pendingEvents.push('coin');
    }
  }
}

export function resetCastState(state) {
  state.activeFish = null;
  state.biteFishId = null;
  state.castPower = 0;
  state.tension = 0.14;
  state.slackTime = 0;
  state.lure.inWater = false;
  state.lure.depthM = 0;
  state.lure.lineOutM = 0;
  if (state.phase !== PHASE.WHARF && state.phase !== PHASE.TITLE) {
    state.phase = PHASE.IDLE;
  }
}

export function populateSchool(state, count) {
  state.fishPool = [];
  for (let i = 0; i < count; i += 1) {
    state.fishPool.push(spawnSchoolFish(state.rng, state.spot, state.timeWindow, state.nextFishUid++, i));
  }
}

function seedAmbientParticles(state) {
  state.bubbles = [];
  for (let i = 0; i < 24; i += 1) {
    state.bubbles.push({
      x: randRange(state.rng, 90, VIEW.width - 60),
      y: randRange(state.rng, VIEW.waterlineY + 40, VIEW.height - 20),
      r: randRange(state.rng, 1.5, 4.2),
      speed: randRange(state.rng, 14, 34),
    });
  }
}

function spawnSplashParticles(state, x, y, count, scale) {
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI * 0.15 - state.rng() * Math.PI * 0.7;
    const speed = randRange(state.rng, 65, 210) * scale;
    state.splashes.push({
      x: x + randRange(state.rng, -8, 8),
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: randRange(state.rng, 2.2, 5.4) * scale,
      life: randRange(state.rng, 0.28, 0.62),
      maxLife: 0.62,
    });
  }
}

function spawnRippleRing(state, x, y, scale) {
  state.ripples.push({
    x,
    y,
    radius: 8 * scale,
    growRate: 58 * scale,
    life: 0.95,
    maxLife: 0.95,
  });
}

function stepWorldSimulation(world, state, dt, input) {
  const rig = world.getRig();
  state.pendingEvents = [];

  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return state.pendingEvents;
  }

  state.elapsed += dt;
  state.boatBobY = Math.sin(state.elapsed * 2.1) * (state.weather.waveAmp * 0.45);
  state.rodTipNod = Math.max(0, state.rodTipNod - dt * 3.8);
  state.screenShake = Math.max(0, state.screenShake - dt * 22);
  state.orderToastTimer = Math.max(0, state.orderToastTimer - dt);
  state.fightBannerTimer = Math.max(0, state.fightBannerTimer - dt);

  // Advance coastal clock gently while actively fishing
  if (state.phase !== PHASE.TITLE && state.phase !== PHASE.WHARF && state.phase !== PHASE.CAUGHT) {
    state.hour += (SIM.minutesPerSecond * dt) / 60;
    if (state.hour >= SIM.dayEndHour) {
      state.hour = SIM.dayEndHour;
      if (state.phase === PHASE.IDLE) {
        state.phase = PHASE.WHARF;
      }
    }
    state.timeWindow = getTimeWindowForHour(state.hour);
  }

  stepAmbientParticles(state, dt);

  // Maintain lively underwater school
  if (state.fishPool.length < 11) {
    state.fishPool.push(spawnSchoolFish(state.rng, state.spot, state.timeWindow, state.nextFishUid++, state.fishPool.length));
  }

  const spawnSplash = (x, y, count, scale) => spawnSplashParticles(state, x, y, count, scale);
  const spawnRipple = (x, y, scale) => spawnRippleRing(state, x, y, scale);

  if (state.phase === PHASE.TITLE) {
    stepUnderwaterFish(state, rig, dt, spawnRipple, spawnSplash);
    if (input.actionJustPressed) {
      state.phase = PHASE.IDLE;
    }
    return state.pendingEvents;
  }

  if (state.phase === PHASE.WHARF) {
    stepUnderwaterFish(state, rig, dt, spawnRipple, spawnSplash);
    return state.pendingEvents;
  }

  if (state.phase === PHASE.CAUGHT) {
    stepUnderwaterFish(state, rig, dt, spawnRipple, spawnSplash);
    if (input.actionJustPressed) {
      state.lastCatch = null;
      resetCastState(state);
    }
    return state.pendingEvents;
  }

  if (state.phase === PHASE.SNAP) {
    stepUnderwaterFish(state, rig, dt, spawnRipple, spawnSplash);
    state.snapTimer -= dt;
    if (input.actionJustPressed || state.snapTimer <= 0) {
      state.snapMessage = '';
      resetCastState(state);
    }
    return state.pendingEvents;
  }

  if (state.phase === PHASE.IDLE) {
    state.rodLean *= 0.9;
    stepUnderwaterFish(state, rig, dt, spawnRipple, spawnSplash);
    if (input.actionJustPressed) {
      state.phase = PHASE.CHARGING;
      state.castPower = 0.22;
      state.castPowerDir = 1;
    }
    return state.pendingEvents;
  }

  if (state.phase === PHASE.CHARGING) {
    stepUnderwaterFish(state, rig, dt, spawnRipple, spawnSplash);
    state.castPower += state.castPowerDir * SIM.castChargeRate * dt;
    if (state.castPower >= 1.0) {
      state.castPower = 1.0;
      state.castPowerDir = -1;
    } else if (state.castPower <= 0.18) {
      state.castPower = 0.18;
      state.castPowerDir = 1;
    }
    if (input.actionJustReleased || !input.actionHeld) {
      const aimNorm = clamp((VIEW.waterlineY - input.pointerY) / 220, -0.35, 0.45);
      launchCast(state, rig, state.castPower, aimNorm);
      state.phase = PHASE.CASTING;
      state.pendingEvents.push('cast');
    }
    return state.pendingEvents;
  }

  if (state.phase === PHASE.CASTING) {
    stepUnderwaterFish(state, rig, dt, spawnRipple, spawnSplash);
    const landedInWater = stepCastingFlight(state, dt, spawnSplash, spawnRipple);
    if (landedInWater) {
      state.phase = PHASE.SINKING;
      state.pendingEvents.push('splash');
    }
    return state.pendingEvents;
  }

  if (state.phase === PHASE.SINKING) {
    const stowed = stepLureInWater(state, rig, input, dt, spawnRipple);
    if (stowed) {
      resetCastState(state);
      return state.pendingEvents;
    }
    stepUnderwaterFish(state, rig, dt, spawnRipple, spawnSplash);
    return state.pendingEvents;
  }

  if (state.phase === PHASE.BITE) {
    const bitingFish = stepUnderwaterFish(state, rig, dt, spawnRipple, spawnSplash);
    state.strikeTimer -= dt;
    if (input.actionJustPressed || input.twitchJustPressed) {
      if (bitingFish) {
        beginFishFight(state, bitingFish, spawnSplash);
        state.pendingEvents.push('hookset');
      }
      return state.pendingEvents;
    }
    if (state.strikeTimer <= 0) {
      if (bitingFish) {
        bitingFish.aiState = 'patrol';
        bitingFish.interest = 0;
        bitingFish.nibbleCount = 0;
      }
      state.biteFishId = null;
      state.phase = PHASE.SINKING;
    }
    return state.pendingEvents;
  }

  if (state.phase === PHASE.FIGHTING) {
    stepUnderwaterFish(state, rig, dt, spawnRipple, spawnSplash);
    const outcome = stepFishFight(state, rig, input, dt, spawnSplash, spawnRipple);
    if (input.reelHeld) state.pendingEvents.push('reel');

    if (outcome === 'snap' || outcome === 'slack-lost') {
      if (state.activeFish) {
        state.activeFish.hooked = false;
        state.activeFish.aiState = 'patrol';
        state.activeFish.vx = 140;
      }
      state.activeFish = null;
      state.phase = PHASE.SNAP;
      state.snapTimer = 2.5;
      state.snapMessage = outcome === 'snap' ? 'LINE SNAPPED UNDER TENSION!' : 'HOOK THROWN ON SLACK LINE!';
      state.screenShake = 8;
      state.pendingEvents.push('snap');
    } else if (outcome === 'landed' && state.activeFish) {
      const landedFish = state.activeFish;
      const record = createCatchRecord(landedFish, state.spot, state.timeWindow, state.chefSpecialId);
      const completedOrders = recordCatchToLedger(state, record);
      state.fishPool = state.fishPool.filter((f) => f.uid !== landedFish.uid);
      state.lastCatch = record;
      state.activeFish = null;
      state.phase = PHASE.CAUGHT;
      state.hitstopTimer = SIM.hitstopLandSec;
      spawnSplash(VIEW.boatX + 104, VIEW.waterlineY, 20, 1.3);
      spawnRipple(VIEW.boatX + 104, VIEW.waterlineY + 2, 1.5);
      if (completedOrders.length > 0) {
        const ord = completedOrders[0];
        state.orderToast = `Harbor Order Complete: ${ord.title} (+$${ord.reward})`;
        state.orderToastTimer = 4.2;
      }
      state.pendingEvents.push(record.grade === 'TROPHY' || record.grade === 'GOLD' ? 'trophy' : 'landed');
    }
  }

  return state.pendingEvents;
}

function stepAmbientParticles(state, dt) {
  for (let i = 0; i < state.bubbles.length; i += 1) {
    const b = state.bubbles[i];
    b.y -= b.speed * dt;
    b.x += Math.sin(state.elapsed * 2 + i) * 6 * dt;
    if (b.y < VIEW.waterlineY + 12) {
      b.y = VIEW.height - 16;
      b.x = randRange(state.rng, 90, VIEW.width - 60);
    }
  }

  for (let i = state.splashes.length - 1; i >= 0; i -= 1) {
    const p = state.splashes[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
    p.life -= dt;
    if (p.life <= 0) state.splashes.splice(i, 1);
  }

  for (let i = state.ripples.length - 1; i >= 0; i -= 1) {
    const r = state.ripples[i];
    r.radius += r.growRate * dt;
    r.life -= dt;
    if (r.life <= 0) state.ripples.splice(i, 1);
  }
}
