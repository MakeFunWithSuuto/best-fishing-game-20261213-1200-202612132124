// Deterministic real-engine screenshot scenes behind ?shot=cover|bite|trophy|wharf.
// Each scene configures a genuine progression state and steps the live simulation rules forward
// so every screenshot is an authentic render of Saltbell Sound.

import { FIGHT_MODE, PHASE, SIM, VIEW, depthMetersToY } from './config.js';
import { SPOTS, WEATHERS, getSpotById, getTimeWindowForHour } from './spots.js';
import { getSpeciesById } from './species.js';
import { createCatchRecord, recordCatchToLedger } from './ledger.js';
import { populateSchool } from './world.js';

const NO_INPUT = Object.freeze({
  actionHeld: false,
  actionJustPressed: false,
  actionJustReleased: false,
  reelHeld: false,
  twitchJustPressed: false,
  pumpAxis: 0,
  pointerX: 640,
  pointerY: 320,
});

function logRealCatch(state, speciesId, weightKg, depthM, spotId, hour) {
  const spot = getSpotById(spotId);
  const tw = getTimeWindowForHour(hour);
  const sp = getSpeciesById(speciesId);
  const rec = createCatchRecord(
    { speciesId: sp.id, weightKg, depthM },
    spot,
    tw,
    state.chefSpecialId,
  );
  recordCatchToLedger(state, rec);
  return rec;
}

function advanceAmbient(world, seconds) {
  const frames = Math.round(seconds / SIM.step);
  for (let i = 0; i < frames; i += 1) {
    world.step(SIM.step, NO_INPUT);
  }
}

export function stageShot(name, world) {
  const state = world.state;
  state.unlockedSpots = ['kelp-jetty', 'brackish-marsh', 'bell-shoal', 'lighthouse-drop'];
  state.ownedRods = ['bamboo-wharf', 'cedar-drift', 'carbon-tidecaster'];
  state.ownedReels = ['brass-spool', 'twin-drag', 'salt-baitcaster'];
  state.ownedLines = ['mono-6', 'braid-16', 'fluoro-30'];
  state.ownedLures = ['cork-popper', 'brass-spoon', 'kelp-jig', 'salted-sardine', 'trolling-rig', 'glow-squid'];

  if (name === 'bite') {
    stageBiteScene(world, state);
  } else if (name === 'trophy') {
    stageTrophyScene(world, state);
  } else if (name === 'wharf') {
    stageWharfScene(world, state);
  } else {
    stageCoverFightScene(world, state);
  }
}

function stageCoverFightScene(world, state) {
  state.day = 4;
  state.hour = 17.45;
  state.timeWindow = getTimeWindowForHour(state.hour);
  state.spot = getSpotById('bell-shoal');
  state.weather = WEATHERS[1]; // Brisk Chop
  state.coins = 385;
  state.chefSpecialId = 'crown-salmon';
  state.equipped = {
    rod: 'carbon-tidecaster',
    reel: 'salt-baitcaster',
    line: 'fluoro-30',
    lure: 'trolling-rig',
  };

  logRealCatch(state, 'harbor-herring', 0.88, 2.4, 'kelp-jetty', 7.2);
  logRealCatch(state, 'speckled-trout', 2.65, 3.1, 'kelp-jetty', 8.1);
  logRealCatch(state, 'copper-redfish', 5.2, 6.4, 'brackish-marsh', 11.4);
  logRealCatch(state, 'striped-bass', 6.8, 7.2, 'bell-shoal', 14.3);

  populateSchool(state, 10);
  state.phase = PHASE.IDLE;
  advanceAmbient(world, 1.4);

  // Stage an unmistakable mid-fight Saltbell Crown Salmon pulling taut line from its mouth in Golden Ebb light
  const salmon = {
    uid: 901,
    speciesId: 'crown-salmon',
    name: 'Saltbell Crown Salmon',
    rarity: 'rare',
    x: 694,
    y: VIEW.waterlineY + 132,
    vx: 68,
    vy: 14,
    dir: 1,
    depthM: 6.4,
    weightKg: 12.6,
    scale: 1.9,
    swimPhase: 1.2,
    interest: 1.5,
    aiState: 'fighting',
    nibbleCount: 2,
    nibbleTimer: 0,
    stamina: 56,
    maxStamina: 118,
    fightMode: FIGHT_MODE.RUN,
    modeTimer: 1.4,
    breachTimer: 0,
    hooked: true,
  };
  state.fishPool.push(salmon);
  state.activeFish = salmon;
  state.phase = PHASE.FIGHTING;
  state.tension = 0.72;
  state.rodLean = -0.62;
  state.lure.inWater = true;

  // Step real fight frames with pumping so line kinematics settle organically
  for (let i = 0; i < 10; i += 1) {
    world.step(SIM.step, { ...NO_INPUT, reelHeld: false, pumpAxis: -1 });
  }
  state.tension = 0.72;

  // Guarantee clean negative space around the hero salmon after stepping so zero fish clutter its tail
  state.fishPool = state.fishPool.filter(
    (f) => f.uid === salmon.uid || Math.hypot(f.x - salmon.x, f.y - salmon.y) > 225,
  );
  // Clear stray splashes and spawn physically grounded spray right where the taut line slices the surface
  state.splashes = [];
  state.ripples = [];
  const entryX = 468;
  world.spawnSplash(entryX, VIEW.waterlineY, 15, 1.0);
  world.spawnRipple(entryX, VIEW.waterlineY + 2, 1.35);
  for (let i = 0; i < 4; i += 1) {
    world.step(SIM.step, { ...NO_INPUT, reelHeld: false, pumpAxis: -1 });
  }
  state.tension = 0.72;
}

function stageBiteScene(world, state) {
  state.day = 2;
  state.hour = 6.75;
  state.timeWindow = getTimeWindowForHour(state.hour);
  state.spot = getSpotById('kelp-jetty');
  state.weather = WEATHERS[2]; // Sea Fog
  state.coins = 215;
  state.equipped = {
    rod: 'cedar-drift',
    reel: 'twin-drag',
    line: 'braid-16',
    lure: 'brass-spoon',
  };

  logRealCatch(state, 'harbor-herring', 0.72, 2.2, 'kelp-jetty', 6.3);
  logRealCatch(state, 'kelp-lingcod', 4.9, 10.4, 'kelp-jetty', 6.5);

  populateSchool(state, 10);
  state.phase = PHASE.IDLE;
  advanceAmbient(world, 1.2);

  // Stage an unmistakable STRIKE! bite: isolated Speckled Sea Trout clamping the spoon nose-first
  // while the red-white bobber plunges underwater with a vertical splash jet & jolt-bent rod tip
  const trout = {
    uid: 902,
    speciesId: 'speckled-trout',
    name: 'Speckled Sea Trout',
    rarity: 'common',
    x: 716,
    y: VIEW.waterlineY + 88,
    vx: -28,
    vy: -8,
    dir: -1,
    depthM: 3.6,
    weightKg: 3.25,
    scale: 1.62,
    swimPhase: 0.7,
    interest: 1.4,
    aiState: 'inspect',
    nibbleCount: 2,
    nibbleTimer: 0,
    stamina: 58,
    maxStamina: 58,
    fightMode: FIGHT_MODE.LEAP,
    modeTimer: 1.2,
    breachTimer: 0,
    hooked: false,
  };
  state.fishPool = state.fishPool.filter(
    (f) => Math.hypot(f.x - 680, f.y - (VIEW.waterlineY + 86)) > 165,
  );
  state.fishPool.push(trout);
  state.biteFishId = trout.uid;
  state.phase = PHASE.BITE;
  state.strikeTimer = 0.82;
  state.rodTipNod = 1.0;
  state.lure.inWater = true;
  state.lure.x = 662;
  state.lure.y = VIEW.waterlineY + 82;
  state.lure.depthM = 3.4;
  state.lure.lineOutM = 16.5;
  state.splashes = [];
  state.ripples = [];
  // Plunging bobber entry lies near x = 516 along the strike line
  world.spawnSplash(516, VIEW.waterlineY, 22, 1.3);
  world.spawnRipple(516, VIEW.waterlineY + 2, 1.9);
  world.spawnRipple(516, VIEW.waterlineY + 2, 1.1);
  for (let i = 0; i < 4; i += 1) {
    world.step(SIM.step, NO_INPUT);
  }
  state.phase = PHASE.BITE;
  state.strikeTimer = 0.82;
  state.lure.x = 662;
  state.lure.y = VIEW.waterlineY + 82;
  trout.x = 716;
  trout.y = VIEW.waterlineY + 88;
}

function stageTrophyScene(world, state) {
  state.day = 4;
  state.hour = 20.25;
  state.timeWindow = getTimeWindowForHour(state.hour);
  state.spot = getSpotById('lighthouse-drop');
  state.weather = WEATHERS[0]; // Glass Calm
  state.coins = 540;
  state.chefSpecialId = 'moon-tarpon';
  state.equipped = {
    rod: 'carbon-tidecaster',
    reel: 'salt-baitcaster',
    line: 'fluoro-30',
    lure: 'glow-squid',
  };

  logRealCatch(state, 'glass-squid', 2.9, 11.2, 'lighthouse-drop', 19.3);
  logRealCatch(state, 'crimson-snapper', 5.6, 13.8, 'lighthouse-drop', 19.6);
  logRealCatch(state, 'spotted-halibut', 14.2, 17.5, 'lighthouse-drop', 19.9);
  const trophy = logRealCatch(state, 'moon-tarpon', 17.6, 5.4, 'lighthouse-drop', 20.2);

  populateSchool(state, 10);
  state.phase = PHASE.IDLE;
  advanceAmbient(world, 1.1);

  state.lastCatch = trophy;
  state.phase = PHASE.CAUGHT;
  state.lure.inWater = false;
  state.splashes = [];
  state.ripples = [];
  world.spawnSplash(VIEW.boatX + 106, VIEW.waterlineY, 18, 1.15);
  world.spawnRipple(VIEW.boatX + 106, VIEW.waterlineY + 2, 1.8);
  world.spawnRipple(VIEW.boatX + 106, VIEW.waterlineY + 2, 1.0);
  for (let i = 0; i < 6; i += 1) {
    world.step(SIM.step, NO_INPUT);
  }
  state.phase = PHASE.CAUGHT;
}

function stageWharfScene(world, state) {
  state.day = 3;
  state.hour = 18.6;
  state.timeWindow = getTimeWindowForHour(state.hour);
  state.spot = getSpotById('bell-shoal');
  state.weather = WEATHERS[0];
  state.coins = 465;
  state.chefSpecialId = 'crown-salmon';
  state.equipped = {
    rod: 'cedar-drift',
    reel: 'twin-drag',
    line: 'braid-16',
    lure: 'trolling-rig',
  };
  state.ownedRods = ['bamboo-wharf', 'cedar-drift'];

  logRealCatch(state, 'speckled-trout', 2.85, 3.0, 'kelp-jetty', 7.1);
  logRealCatch(state, 'copper-redfish', 5.4, 6.2, 'brackish-marsh', 9.3);
  logRealCatch(state, 'striped-bass', 7.9, 7.6, 'bell-shoal', 12.2);
  logRealCatch(state, 'golden-dorado', 11.4, 4.8, 'bell-shoal', 15.8);
  logRealCatch(state, 'crimson-snapper', 6.1, 12.6, 'bell-shoal', 16.9);
  logRealCatch(state, 'crown-salmon', 13.8, 8.2, 'bell-shoal', 18.1);

  populateSchool(state, 9);
  state.phase = PHASE.WHARF;
  state.wharfTab = 'tackle';
  state.shopCategory = 'rod';
  advanceAmbient(world, 0.5);
}
