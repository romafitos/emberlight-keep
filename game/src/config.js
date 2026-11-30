// Emberlight Keep — tuning numbers and palette in one place.
// Every balance knob the playtest touches lives here, so a fix is one number.
export const CFG = {
  // World
  worldW: 1600,
  worldH: 1200,
  islandR: 560,
  campX: 800,
  campY: 600,
  // Clock (seconds)
  dayLen: 90,
  nightLen: 60,
  totalNights: 3,
  // Player
  walkSpeed: 155,
  sprintSpeed: 235,
  playerR: 16,
  staminaMax: 100,
  staminaSprintDrain: 12,
  staminaRegen: 9,
  healthMax: 100,
  hungerMax: 100,
  hungerDrain: 0.30,
  hungerStarveDps: 2.5,
  gatherRange: 52,
  chopSeconds: 0.55,
  fishSeconds: 2.4,
  // Fire (the signal fire is the safe zone)
  fuelMax: 100,
  fuelDrain: 0.62,
  fuelRainMult: 1.7,
  fuelPerWood: 30,
  relightWood: 2,
  fireBaseR: 70,
  fireFuelR: 1.5,
  torchR: 78,
  lanternR: 95,
  // Wolves
  wolfHp: 50,
  wolfSpeed: 95,
  wolfAttackDmg: 10,
  wolfAttackCd: 1.2,
  wolfOrbitGap: 42,
  // Structures
  wallR: 26,
  wallHp: 40,
  fenceR: 24,
  fenceDmg: 16,
  trapR: 22,
  trapDmg: 60,
  lanternCostStone: 2,
  // Food
  berryHunger: 12,
  cookedHunger: 42,
  cookedHeal: 12,
  // Camera / view
  viewW: 1280,
  viewH: 720,
};

export const PAL = {
  grass: '#5d8a48',
  grassDark: '#4c7439',
  forest: '#3f6b32',
  sand: '#cdb87e',
  water: '#2e6f8e',
  waterDeep: '#20536e',
  lake: '#3a7d99',
  rock: '#8d8d94',
  bark: '#6b4a2f',
  leaf: '#4e7d33',
  leafLight: '#6fa04a',
  berry: '#c0392b',
  fireCore: '#ffd76a',
  fireMid: '#ff8c2e',
  fireEdge: '#e2481e',
  night: '#0a1230',
  hudWood: '#7a5230',
  hudParch: '#e8d5a8',
  ink: '#241a12',
  wolfBody: '#232838',
  wolfEye: '#9fe8ff',
};

export const RECIPES = [
  { id: 'torch', name: 'Obor', cost: { wood: 2, stone: 1 }, desc: 'Cahaya kecil ikut kamu' },
  { id: 'wall', name: 'Dinding Kayu', cost: { wood: 4 }, desc: 'Halangi serigala' },
  { id: 'fence', name: 'Pagar Duri', cost: { wood: 3, stone: 1 }, desc: 'Lukai yang menyentuh' },
  { id: 'trap', name: 'Perangkap', cost: { wood: 2, berry: 1 }, desc: 'Umpan beri, jebak serigala' },
  { id: 'cooked', name: 'Ikan Masak', cost: { fish: 1 }, needFire: true, desc: 'Butuh api menyala' },
  { id: 'lantern', name: 'Lentera', cost: { stone: 2, wood: 1 }, desc: 'Cahaya tetap di tanah' },
  { id: 'leanto', name: 'Lean-to', cost: { wood: 4 }, desc: 'Teduh, stamina pulih cepat' },
];
