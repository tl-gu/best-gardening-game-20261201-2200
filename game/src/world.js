// Verdant Vale — world: beds, crops, seasons, weather, pests and weeds.
// The world owns the garden state; the player acts on it and the day's end
// advances it.
import { CONFIG, CROPS, CROP_KEYS } from './config.js';
import { pick } from './random.js';

export function seasonOfDay(day) {
  const index = Math.floor((day - 1) / CONFIG.daysPerSeason) % CONFIG.seasons.length;
  return CONFIG.seasons[index];
}

export function dayInSeason(day) {
  return ((day - 1) % CONFIG.daysPerSeason) + 1;
}

export function seasonIndexOfDay(day) {
  return Math.floor((day - 1) / CONFIG.daysPerSeason) % CONFIG.seasons.length;
}

function makePlot(col, row) {
  const x = CONFIG.gardenX + col * (CONFIG.plotW + CONFIG.plotGapX);
  const y = CONFIG.gardenY + row * (CONFIG.plotH + CONFIG.plotGapY);
  return {
    col, row, x, y,
    w: CONFIG.plotW, h: CONFIG.plotH,
    cx: x + CONFIG.plotW / 2, cy: y + CONFIG.plotH / 2,
    crop: null,      // crop key or null
    stage: 0,        // 0 empty .. 4 mature
    watered: false,
    weed: false,
    growth: 0,       // watered days banked toward the next stage
    nibbled: 0,      // pest damage: 2 nibbles kills the crop
  };
}

export function createWorld(rng) {
  const plots = [];
  for (let row = 0; row < CONFIG.plotRows; row++) {
    for (let col = 0; col < CONFIG.plotCols; col++) plots.push(makePlot(col, row));
  }
  return {
    rng,
    plots,
    day: 1,
    timeOfDay: 0.08,      // 0 dawn .. 1 dusk
    season: 'Spring',
    rainToday: false,
    rained: false,
    pests: [],
    pestTimer: CONFIG.pestSpawnEverySec,
    particles: [],
    floats: [],           // floating "+1" texts
    weather: 'sunny',     // sunny | rain | cloudy
    dayLog: [],
  };
}

export function plotAt(world, x, y) {
  return world.plots.find((p) => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) || null;
}

export function nearestPlot(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const p of world.plots) {
    const d = Math.hypot(p.cx - x, p.cy - y);
    if (d < bestD) { best = p; bestD = d; }
  }
  return best;
}

// How many watered days one stage costs for this crop, this season.
export function stageCost(cropKey, season) {
  const crop = CROPS[cropKey];
  let cost = 1;
  if (!crop.seasons.includes(season)) cost += 1;
  if (season === 'Winter') cost += 1;
  return cost;
}

export function plantSeed(world, plot, cropKey) {
  if (!plot || plot.crop || plot.weed) return false;
  plot.crop = cropKey;
  plot.stage = 1;
  plot.growth = 0;
  plot.watered = false;
  plot.nibbled = 0;
  return true;
}

export function waterPlot(world, plot) {
  if (!plot || !plot.crop || plot.stage >= 4) return false;
  if (plot.watered) return false;
  plot.watered = true;
  spawnDrops(world, plot.cx, plot.cy - 10, 8);
  return true;
}

export function harvestPlot(world, plot) {
  if (!plot || !plot.crop || plot.stage < 4) return null;
  const crop = plot.crop;
  plot.crop = null;
  plot.stage = 0;
  plot.watered = false;
  plot.growth = 0;
  plot.nibbled = 0;
  return crop;
}

export function clearWeed(world, plot) {
  if (!plot || !plot.weed) return false;
  plot.weed = false;
  return true;
}

export function spawnDrops(world, x, y, n) {
  for (let i = 0; i < n; i++) {
    world.particles.push({
      kind: 'drop',
      x: x + (world.rng() - 0.5) * 44,
      y: y + (world.rng() - 0.5) * 10,
      vx: (world.rng() - 0.5) * 20,
      vy: 60 + world.rng() * 60,
      life: 0.5,
      max: 0.5,
    });
  }
}

export function spawnSparkle(world, x, y, color) {
  for (let i = 0; i < 10; i++) {
    const a = world.rng() * Math.PI * 2;
    world.particles.push({
      kind: 'spark',
      x, y,
      vx: Math.cos(a) * (30 + world.rng() * 50),
      vy: Math.sin(a) * (30 + world.rng() * 50) - 30,
      life: 0.6,
      max: 0.6,
      color,
    });
  }
}

export function addFloat(world, x, y, text, color) {
  world.floats.push({ x, y, text, color: color || '#ffffff', life: 1.1, max: 1.1 });
}

function spawnPest(world) {
  const edge = Math.floor(world.rng() * 4);
  const m = 40;
  let x, y;
  if (edge === 0) { x = m + world.rng() * (CONFIG.worldWidth - 2 * m); y = m; }
  else if (edge === 1) { x = m + world.rng() * (CONFIG.worldWidth - 2 * m); y = CONFIG.worldHeight - m; }
  else if (edge === 2) { x = m; y = m + world.rng() * (CONFIG.worldHeight - 2 * m); }
  else { x = CONFIG.worldWidth - m; y = m + world.rng() * (CONFIG.worldHeight - 2 * m); }
  // Pests hunt the ripest crop they can find.
  const targets = world.plots.filter((p) => p.crop && p.stage >= 2);
  const target = targets.length ? pick(world.rng, targets) : pick(world.rng, world.plots);
  world.pests.push({
    x, y, target, speed: 42 + world.rng() * 18,
    nibble: 0, wobble: world.rng() * Math.PI * 2, state: 'walk',
  });
}

function growCrops(world) {
  for (const p of world.plots) {
    if (!p.crop || p.stage >= 4) continue;
    if (p.watered || world.rainToday) {
      p.growth += 1;
      if (p.growth >= stageCost(p.crop, world.season)) {
        p.growth = 0;
        p.stage += 1;
      }
    }
    p.watered = false;
  }
}

function sproutWeeds(world) {
  for (const p of world.plots) {
    if (!p.crop && !p.weed && world.rng() < CONFIG.weedChancePerDay) p.weed = true;
  }
}

// Roll tomorrow's weather. Rain waters everything for free.
function rollWeather(world) {
  world.rainToday = world.rng() < CONFIG.rainChancePerDay;
  world.weather = world.rainToday ? 'rain' : (world.rng() < 0.3 ? 'cloudy' : 'sunny');
  if (world.rainToday) {
    for (const p of world.plots) p.watered = true;
  }
}

// Advance to the next morning: crops grow, weeds sprout, weather rolls,
// pests leave, energy refills. Returns 'festival' when the 20 days are done.
export function endDay(world, player) {
  growCrops(world);
  sproutWeeds(world);
  world.day += 1;
  world.timeOfDay = 0.08;
  world.pests = [];
  world.pestTimer = CONFIG.pestSpawnEverySec;
  world.season = seasonOfDay(world.day);
  rollWeather(world);
  player.energy = CONFIG.maxEnergy;
  player.water = CONFIG.canCapacity;
  if (world.day > CONFIG.daysPerSeason * CONFIG.seasons.length) return 'festival';
  return 'morning';
}

export function updateWorld(world, dt, player) {
  // Day clock: 0 dawn, 1 dusk. Dusk ends the day.
  world.timeOfDay += dt / CONFIG.dayLengthSec;
  if (world.timeOfDay >= 1) return 'dusk';

  // Pests wander in from day 2.
  if (world.day >= CONFIG.pestFirstDay) {
    world.pestTimer -= dt;
    if (world.pestTimer <= 0) {
      world.pestTimer = CONFIG.pestSpawnEverySec;
      if (world.pests.length < 2 + Math.floor(world.day / 4)) spawnPest(world);
    }
  }
  for (const pest of world.pests) {
    pest.wobble += dt * 6;
    if (pest.state === 'walk') {
      const dx = pest.target.cx - pest.x;
      const dy = pest.target.cy - pest.y;
      const d = Math.hypot(dx, dy);
      if (d < 26) { pest.state = 'eat'; pest.nibble = 0; }
      else {
        pest.x += (dx / d) * pest.speed * dt;
        pest.y += (dy / d) * pest.speed * dt + Math.sin(pest.wobble) * 6 * dt;
      }
    } else {
      pest.nibble += dt;
      if (pest.nibble >= CONFIG.pestNibbleSec) {
        pest.nibble = 0;
        const p = pest.target;
        if (p.crop) {
          p.nibbled += 1;
          addFloat(world, p.cx, p.cy - 30, 'nibbled!', '#ff6b6b');
          if (p.nibbled >= 2) {
            addFloat(world, p.cx, p.cy - 30, p.crop ? `${CROPS[p.crop].name} lost!` : '', '#ff6b6b');
            p.crop = null; p.stage = 0; p.growth = 0; p.watered = false; p.nibbled = 0;
          }
        }
        // Fed pest wanders off to find a new crop.
        const targets = world.plots.filter((q) => q.crop && q.stage >= 2 && q !== p);
        pest.target = targets.length ? pick(world.rng, targets) : pick(world.rng, world.plots);
        pest.state = 'walk';
      }
    }
  }

  // Particles and floating texts age out.
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const f of world.floats) { f.y -= 26 * dt; f.life -= dt; }
  world.floats = world.floats.filter((f) => f.life > 0);
  return 'play';
}

export function totalPlots(world) {
  return world.plots.length;
}

export function matureCount(world) {
  return world.plots.filter((p) => p.stage === 4).length;
}

export function growingCount(world) {
  return world.plots.filter((p) => p.crop && p.stage < 4).length;
}
