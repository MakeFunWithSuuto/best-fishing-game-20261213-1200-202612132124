// Core simulation dimensions, physics constants, and phase enums for Saltbell Sound.

export const VIEW = Object.freeze({
  width: 1280,
  height: 720,
  waterlineY: 286,
  boatX: 168,
  boatY: 274,
  seafloorY: 694,
  maxDepthMeters: 24,
});

export const SIM = Object.freeze({
  step: 1 / 60,
  dayStartHour: 6.0,
  dayEndHour: 21.5,
  minutesPerSecond: 1.35,
  gravity: 690,
  waterDrag: 0.94,
  castChargeRate: 0.85,
  strikeWindowSec: 1.15,
  hitstopStrikeSec: 0.085,
  hitstopLandSec: 0.14,
  maxLineMeters: 42,
});

export const PHASE = Object.freeze({
  TITLE: 'title',
  IDLE: 'idle',
  CHARGING: 'charging',
  CASTING: 'casting',
  SINKING: 'sinking',
  BITE: 'bite',
  FIGHTING: 'fighting',
  CAUGHT: 'caught',
  SNAP: 'snap',
  WHARF: 'wharf',
});

export const FIGHT_MODE = Object.freeze({
  RUN: 'run',
  HEADSHAKE: 'headshake',
  DIVE: 'dive',
  LEAP: 'leap',
  TIRED: 'tired',
});

export const DEPTH_ZONE = Object.freeze({
  SURFACE: 'surface',
  MID: 'mid',
  DEEP: 'deep',
});

export const WATER_PALETTE = Object.freeze({
  navy: '#0F2233',
  slate: '#2B5B6C',
  brass: '#D8A852',
  cedar: '#4E3323',
  salt: '#F1EFE6',
  coral: '#E25B45',
  kelp: '#2E6E58',
});

export function depthMetersToY(meters) {
  const ratio = Math.max(0, Math.min(1, meters / VIEW.maxDepthMeters));
  return VIEW.waterlineY + 18 + ratio * (VIEW.seafloorY - VIEW.waterlineY - 34);
}

export function yToDepthMeters(y) {
  const span = VIEW.seafloorY - VIEW.waterlineY - 34;
  const ratio = Math.max(0, Math.min(1, (y - VIEW.waterlineY - 18) / span));
  return ratio * VIEW.maxDepthMeters;
}
