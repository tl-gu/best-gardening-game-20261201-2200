// Verdant Vale — config: crops, seasons, world layout, tuning.
// One place for every number the game balances on, so tuning never means
// hunting through the render or logic code.
export const CONFIG = {
  worldWidth: 1680,
  worldHeight: 1080,
  viewWidth: 1280,
  viewHeight: 720,

  // A day lasts 100 seconds of play; each season is 5 days; the festival
  // scores you after Winter day 5 (day 20).
  dayLengthSec: 100,
  daysPerSeason: 5,
  seasons: ['Spring', 'Summer', 'Autumn', 'Winter'],
  seasonColors: ['#7ec850', '#f2c14e', '#e07b39', '#7fb3d5'],
  goalCoins: 600,

  // Garden beds: 5 columns x 4 rows of plots in the middle of the vale.
  plotCols: 5,
  plotRows: 4,
  plotW: 96,
  plotH: 80,
  plotGapX: 18,
  plotGapY: 16,
  gardenX: 400,
  gardenY: 260,

  // Pond (refill the can) top-left, market stall top-right, cottage
  // bottom-left where you sleep to end the day early.
  pond: { x: 90, y: 90, w: 220, h: 130 },
  stall: { x: 1360, y: 100, w: 230, h: 130 },
  cottage: { x: 90, y: 830, w: 220, h: 140 },

  playerSpeed: 235,
  playerRadius: 24,
  canCapacity: 10,
  maxEnergy: 100,

  // Action costs in energy.
  costPlant: 4,
  costWater: 3,
  costHarvest: 4,
  costClear: 3,
  costShoo: 2,

  // Pests start appearing on day 2 and get bolder as the vale grows.
  pestFirstDay: 2,
  pestSpawnEverySec: 26,
  pestNibbleSec: 9,

  // Weeds sprout on empty plots; a weedy plot cannot be planted until
  // cleared.
  weedChancePerDay: 0.22,

  // Rain waters every plot for free and skips the day's watering chore.
  rainChancePerDay: 0.25,
};

// Crops: name, colour, seed price, days to grow (watered days), sell price,
// and which seasons it thrives in. Out of season a crop needs one extra
// watered day per stage. Winter is harsh: everything needs an extra day.
export const CROPS = {
  tomato: { name: 'Tomato', color: '#e74c3c', leaf: '#2e8b57', seedPrice: 3, growDays: 3, sellPrice: 9, seasons: ['Spring', 'Summer'] },
  carrot: { name: 'Carrot', color: '#ed8936', leaf: '#3d9b4f', seedPrice: 2, growDays: 2, sellPrice: 6, seasons: ['Spring', 'Summer', 'Autumn'] },
  pumpkin: { name: 'Pumpkin', color: '#e67e22', leaf: '#2f7d32', seedPrice: 5, growDays: 4, sellPrice: 16, seasons: ['Summer', 'Autumn'] },
  sunflower: { name: 'Sunflower', color: '#f7c948', leaf: '#4c9a2a', seedPrice: 4, growDays: 3, sellPrice: 12, seasons: ['Summer'] },
  strawberry: { name: 'Strawberry', color: '#ff5d8f', leaf: '#2e8b57', seedPrice: 6, growDays: 4, sellPrice: 18, seasons: ['Spring', 'Summer'] },
};

export const CROP_KEYS = Object.keys(CROPS);

// Growth stages: 0 empty, 1 seed, 2 sprout, 3 growing, 4 mature.
export const STAGE_NAMES = ['empty', 'seed', 'sprout', 'growing', 'mature'];
