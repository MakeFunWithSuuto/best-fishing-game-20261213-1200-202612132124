// Catch grading, livewell accounting, daily market valuation, harbor orders, and species field guide.

import { HARBOR_ORDERS } from './spots.js';
import { getSpeciesById } from './species.js';

export function gradeCatch(species, weightKg) {
  const span = Math.max(0.1, species.maxKg - species.minKg);
  const ratio = (weightKg - species.minKg) / span;
  if (ratio >= 0.86) return { label: 'TROPHY', mult: 1.55, color: '#f5cc5d' };
  if (ratio >= 0.64) return { label: 'GOLD', mult: 1.28, color: '#e6b44c' };
  if (ratio >= 0.36) return { label: 'SILVER', mult: 1.08, color: '#b7cdd9' };
  return { label: 'BRONZE', mult: 0.92, color: '#c48358' };
}

export function estimateLengthCm(species, weightKg) {
  const base = species.shape === 'oarfish' ? 185 : species.shape === 'gar' || species.shape === 'swordfish' ? 115 : 54;
  return Math.round(base * Math.pow(Math.max(0.3, weightKg), 0.34));
}

export function createCatchRecord(fish, spot, timeWindow, chefSpecialId) {
  const species = getSpeciesById(fish.speciesId);
  const grade = gradeCatch(species, fish.weightKg);
  const lengthCm = estimateLengthCm(species, fish.weightKg);
  const weightFactor = 0.72 + (fish.weightKg / Math.max(0.5, species.maxKg)) * 0.68;
  const specialMult = species.id === chefSpecialId ? 1.35 : 1.0;
  const value = Math.round(species.basePrice * grade.mult * weightFactor * specialMult);
  return {
    speciesId: species.id,
    name: species.name,
    rarity: species.rarity,
    weightKg: Number(fish.weightKg.toFixed(2)),
    lengthCm,
    grade: grade.label,
    gradeColor: grade.color,
    depthM: Number(fish.depthM.toFixed(1)),
    spotId: spot.id,
    spotName: spot.name,
    timeId: timeWindow.id,
    timeLabel: timeWindow.label,
    chefBonus: species.id === chefSpecialId,
    value,
    sold: false,
  };
}

export function recordCatchToLedger(state, catchRecord) {
  state.livewell.push(catchRecord);
  state.dayLog.push(catchRecord);
  state.totalCaught += 1;
  const entry = state.fieldGuide[catchRecord.speciesId] ?? {
    count: 0,
    bestKg: 0,
    bestCm: 0,
    bestGrade: 'BRONZE',
  };
  entry.count += 1;
  if (catchRecord.weightKg > entry.bestKg) {
    entry.bestKg = catchRecord.weightKg;
    entry.bestCm = catchRecord.lengthCm;
    entry.bestGrade = catchRecord.grade;
  }
  state.fieldGuide[catchRecord.speciesId] = entry;
  return evaluateHarborOrders(state);
}

export function evaluateHarborOrders(state) {
  const newlyCompleted = [];
  for (let i = 0; i < HARBOR_ORDERS.length; i += 1) {
    const order = HARBOR_ORDERS[i];
    if (state.claimedOrders[order.id]) continue;
    if (order.check(state.dayLog)) {
      state.claimedOrders[order.id] = true;
      state.orderBonusToday += order.reward;
      state.coins += order.reward;
      newlyCompleted.push(order);
    }
  }
  return newlyCompleted;
}

export function sellLivewell(state) {
  let payout = 0;
  let soldCount = 0;
  let totalKg = 0;
  for (let i = 0; i < state.livewell.length; i += 1) {
    const item = state.livewell[i];
    if (!item.sold) {
      item.sold = true;
      payout += item.value;
      soldCount += 1;
      totalKg += item.weightKg;
    }
  }
  state.coins += payout;
  state.dayEarnings += payout;
  state.lifetimeEarnings += payout;
  state.livewell = [];
  return { payout, soldCount, totalKg };
}

export function summarizeDay(state) {
  const count = state.dayLog.length;
  const totalKg = state.dayLog.reduce((sum, item) => sum + item.weightKg, 0);
  const unsoldValue = state.livewell.reduce((sum, item) => sum + (item.sold ? 0 : item.value), 0);
  const totalValue = state.dayLog.reduce((sum, item) => sum + item.value, 0) + state.orderBonusToday;
  const speciesDiscovered = Object.keys(state.fieldGuide).length;
  let biggest = null;
  for (let i = 0; i < state.dayLog.length; i += 1) {
    if (!biggest || state.dayLog[i].weightKg > biggest.weightKg) biggest = state.dayLog[i];
  }
  return {
    count,
    totalKg,
    unsoldValue,
    totalValue,
    orderBonusToday: state.orderBonusToday,
    speciesDiscovered,
    biggest,
  };
}
