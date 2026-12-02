// Verdant Vale — entities: the gardener and the pests.
// The gardener carries a watering can everywhere; pests are the only other
// moving thing in the vale.
import { CONFIG, CROPS, CROP_KEYS } from './config.js';

export function createPlayer(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    face: 1,              // 1 right, -1 left
    moving: false,
    energy: CONFIG.maxEnergy,
    water: CONFIG.canCapacity,
    coins: 0,
    seeds: { tomato: 4, carrot: 4, pumpkin: 2, sunflower: 2, strawberry: 2 },
    harvest: { tomato: 0, carrot: 0, pumpkin: 0, sunflower: 0, strawberry: 0 },
    selected: 'tomato',
    watering: 0,          // seconds left of the watering animation
    swing: 0,             // seconds left of the shoo/spray swing
    walkPhase: 0,
  };
}

export function selectNextSeed(player, dir) {
  const i = CROP_KEYS.indexOf(player.selected);
  const next = (i + dir + CROP_KEYS.length) % CROP_KEYS.length;
  player.selected = CROP_KEYS[next];
}

export function selectSeed(player, key) {
  if (CROPS[key]) player.selected = key;
}

export function totalSeeds(player) {
  return CROP_KEYS.reduce((n, k) => n + player.seeds[k], 0);
}

export function totalHarvest(player) {
  return CROP_KEYS.reduce((n, k) => n + player.harvest[k], 0);
}

export function harvestValue(player) {
  return CROP_KEYS.reduce((n, k) => n + player.harvest[k] * CROPS[k].sellPrice, 0);
}

// Sell everything in the harvest basket at the market stall.
export function sellHarvest(player) {
  const value = harvestValue(player);
  if (value <= 0) return 0;
  for (const k of CROP_KEYS) player.harvest[k] = 0;
  player.coins += value;
  return value;
}

// Buy one packet of a seed at the market stall.
export function buySeed(player, key) {
  const crop = CROPS[key];
  if (!crop || player.coins < crop.seedPrice) return false;
  player.coins -= crop.seedPrice;
  player.seeds[key] += 1;
  return true;
}

export function movePlayer(player, dt, input, world) {
  let dx = 0;
  let dy = 0;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  if (dx || dy) {
    const len = Math.hypot(dx, dy);
    dx /= len; dy /= len;
    player.x += dx * CONFIG.playerSpeed * dt;
    player.y += dy * CONFIG.playerSpeed * dt;
    player.face = dx !== 0 ? Math.sign(dx) : player.face;
    player.moving = true;
    player.walkPhase += dt * 10;
  } else {
    player.moving = false;
  }
  // Keep the gardener inside the vale, out of the pond and the stall.
  player.x = Math.max(30, Math.min(CONFIG.worldWidth - 30, player.x));
  player.y = Math.max(90, Math.min(CONFIG.worldHeight - 30, player.y));
  const pond = CONFIG.pond;
  if (player.x > pond.x - 20 && player.x < pond.x + pond.w + 20 &&
      player.y > pond.y - 20 && player.y < pond.y + pond.h + 20) {
    // Slide around the pond instead of walking through it.
    if (player.y < pond.y + pond.h / 2) player.y = pond.y - 20;
    else player.y = pond.y + pond.h + 20;
  }
  const stall = CONFIG.stall;
  if (player.x > stall.x - 20 && player.x < stall.x + stall.w + 20 &&
      player.y > stall.y - 20 && player.y < stall.y + stall.h + 20) {
    if (player.y < stall.y + stall.h / 2) player.y = stall.y - 20;
    else player.y = stall.y + stall.h + 20;
  }
  if (player.watering > 0) player.watering -= dt;
  if (player.swing > 0) player.swing -= dt;
}

export function nearPond(player) {
  const p = CONFIG.pond;
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  return Math.hypot(player.x - cx, player.y - cy) < 190;
}

export function nearStall(player) {
  const s = CONFIG.stall;
  const cx = s.x + s.w / 2;
  const cy = s.y + s.h / 2;
  return Math.hypot(player.x - cx, player.y - cy) < 210;
}

export function nearCottage(player) {
  const c = CONFIG.cottage;
  const cx = c.x + c.w / 2;
  const cy = c.y + c.h / 2;
  return Math.hypot(player.x - cx, player.y - cy) < 210;
}

export function nearestPest(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const pest of world.pests) {
    const d = Math.hypot(pest.x - x, pest.y - y);
    if (d < bestD) { best = pest; bestD = d; }
  }
  return best;
}
