// Five coastal spots, four time-of-day atmospheric palettes, four weather conditions,
// and daily Harbor Orders that make spot and time selection matter.

export const SPOTS = Object.freeze([
  {
    id: 'kelp-jetty',
    name: 'Kelp Jetty',
    subtitle: 'Sheltered stone pier & swaying kelp beds',
    unlockCost: 0,
    maxDepth: 15,
    currentBias: 0.15,
    kelpDensity: 1.0,
    rockHeight: 56,
    landmark: 'jetty',
    waterTint: '#1f5e69',
    deepTint: '#0d2633',
    speciesHint: 'Sea Trout, Lingcod, Striped Bass',
  },
  {
    id: 'brackish-marsh',
    name: 'Brackish Marsh',
    subtitle: 'Golden reed channels & tidal flats',
    unlockCost: 0,
    maxDepth: 13,
    currentBias: -0.1,
    kelpDensity: 0.7,
    rockHeight: 34,
    landmark: 'reeds',
    waterTint: '#2c635c',
    deepTint: '#112926',
    speciesHint: 'Copper Redfish, Needle Gar, Iron Sturgeon',
  },
  {
    id: 'bell-shoal',
    name: 'Sunken Bell Shoal',
    subtitle: 'Submerged bronze bell reef & tide rips',
    unlockCost: 140,
    maxDepth: 19,
    currentBias: 0.35,
    kelpDensity: 0.55,
    rockHeight: 74,
    landmark: 'bell',
    waterTint: '#1e5872',
    deepTint: '#0c2235',
    speciesHint: 'Crown Salmon, Golden Dorado, Amberjack',
  },
  {
    id: 'lighthouse-drop',
    name: 'Lighthouse Drop-Off',
    subtitle: 'Basalt headland plunging into cobalt blue',
    unlockCost: 340,
    maxDepth: 22,
    currentBias: 0.5,
    kelpDensity: 0.3,
    rockHeight: 92,
    landmark: 'lighthouse',
    waterTint: '#1a4973',
    deepTint: '#091a30',
    speciesHint: 'Moon Tarpon, Spotted Halibut, Storm Mako',
  },
  {
    id: 'midnight-trench',
    name: 'Midnight Trench',
    subtitle: 'Cold abyssal shelf where lantern fish rise',
    unlockCost: 620,
    maxDepth: 24,
    currentBias: 0.42,
    kelpDensity: 0.12,
    rockHeight: 112,
    landmark: 'trench',
    waterTint: '#133154',
    deepTint: '#060f1f',
    speciesHint: 'Lantern Angler, Swordfish, Ribbon Oarfish',
  },
]);

export const TIME_WINDOWS = Object.freeze([
  {
    id: 'dawn',
    label: 'Dawn Mist',
    startHour: 6.0,
    endHour: 10.0,
    skyTop: '#3e5370',
    skyMid: '#948696',
    skyLow: '#ebb294',
    sunColor: '#ffe0b3',
    sunElevation: 0.16,
    waterSurface: '#3e7a8a',
    waterDeep: '#0d2336',
    shaftColor: 'rgba(255, 224, 179, 0.14)',
    lanternGlow: 0.35,
    starsAlpha: 0.12,
  },
  {
    id: 'sun',
    label: 'High Sun',
    startHour: 10.0,
    endHour: 15.5,
    skyTop: '#2a6c9e',
    skyMid: '#68a9cf',
    skyLow: '#cde6f0',
    sunColor: '#fff6d1',
    sunElevation: 0.72,
    waterSurface: '#247c96',
    waterDeep: '#0c2940',
    shaftColor: 'rgba(220, 248, 255, 0.18)',
    lanternGlow: 0.0,
    starsAlpha: 0.0,
  },
  {
    id: 'ebb',
    label: 'Golden Ebb',
    startHour: 15.5,
    endHour: 19.0,
    skyTop: '#263a5c',
    skyMid: '#a85a53',
    skyLow: '#f2ae66',
    sunColor: '#ffd47a',
    sunElevation: 0.22,
    waterSurface: '#2f6d78',
    waterDeep: '#0d2233',
    shaftColor: 'rgba(255, 206, 128, 0.16)',
    lanternGlow: 0.25,
    starsAlpha: 0.08,
  },
  {
    id: 'dusk',
    label: 'Lantern Dusk',
    startHour: 19.0,
    endHour: 22.0,
    skyTop: '#081326',
    skyMid: '#152c4d',
    skyLow: '#2b4a6e',
    sunColor: '#e8f0ff',
    sunElevation: 0.64,
    waterSurface: '#143652',
    waterDeep: '#050d1c',
    shaftColor: 'rgba(130, 205, 235, 0.11)',
    lanternGlow: 1.0,
    starsAlpha: 0.88,
  },
]);

export const WEATHERS = Object.freeze([
  { id: 'calm', label: 'Glass Calm', windKt: 4, waveAmp: 4.5, rain: 0, fog: 0.08, biteMult: 1.0 },
  { id: 'chop', label: 'Brisk Chop', windKt: 11, waveAmp: 9.5, rain: 0, fog: 0.05, biteMult: 1.12 },
  { id: 'fog', label: 'Sea Fog', windKt: 6, waveAmp: 5.5, rain: 0, fog: 0.34, biteMult: 1.18 },
  { id: 'squall', label: 'Squall Front', windKt: 16, waveAmp: 13.5, rain: 1, fog: 0.22, biteMult: 1.26 },
]);

export const HARBOR_ORDERS = Object.freeze([
  {
    id: 'morning-basket',
    title: 'Wharf Breakfast Crate',
    desc: 'Land 3 fish of any species in one day',
    reward: 85,
    check: (dayLog) => dayLog.length >= 3,
    progress: (dayLog) => `${Math.min(dayLog.length, 3)} / 3`,
  },
  {
    id: 'heavy-scale',
    title: 'Cannery Heavy Scale',
    desc: 'Haul at least 15.0 kg total in a single day',
    reward: 120,
    check: (dayLog) => dayLog.reduce((s, c) => s + c.weightKg, 0) >= 15,
    progress: (dayLog) => `${dayLog.reduce((s, c) => s + c.weightKg, 0).toFixed(1)} / 15 kg`,
  },
  {
    id: 'ebb-prize',
    title: 'Golden Ebb Charter',
    desc: 'Land a Rare+ catch at Golden Ebb or Dusk',
    reward: 165,
    check: (dayLog) =>
      dayLog.some((c) => (c.rarity === 'rare' || c.rarity === 'legendary') && (c.timeId === 'ebb' || c.timeId === 'dusk')),
    progress: (dayLog) =>
      dayLog.some((c) => (c.rarity === 'rare' || c.rarity === 'legendary') && (c.timeId === 'ebb' || c.timeId === 'dusk'))
        ? 'Complete'
        : '0 / 1',
  },
  {
    id: 'deep-specimen',
    title: 'Deep Shelf Specimen',
    desc: 'Catch a fish deeper than 10 meters',
    reward: 140,
    check: (dayLog) => dayLog.some((c) => c.depthM >= 10),
    progress: (dayLog) => (dayLog.some((c) => c.depthM >= 10) ? 'Complete' : '0 / 1'),
  },
]);

export function getSpotById(id) {
  return SPOTS.find((s) => s.id === id) ?? SPOTS[0];
}

export function getTimeWindowForHour(hour) {
  for (let i = 0; i < TIME_WINDOWS.length; i += 1) {
    const win = TIME_WINDOWS[i];
    if (hour >= win.startHour && hour < win.endHour) return win;
  }
  return TIME_WINDOWS[TIME_WINDOWS.length - 1];
}

export function formatClock(hour) {
  const clamped = Math.max(0, Math.min(23.99, hour));
  const h24 = Math.floor(clamped);
  const mins = Math.floor((clamped - h24) * 60);
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${suffix}`;
}
