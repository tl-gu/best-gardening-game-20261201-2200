// Verdant Vale — main: the game loop, input, actions and state machine.
// States: start (title) -> play -> pause -> over | win. The day ends at
// dusk or when you sleep at the cottage; the festival scores you on day 21.
import { CONFIG, CROPS, CROP_KEYS } from './config.js';
import { mulberry32, hashSeed } from './random.js';
import { createWorld, seasonOfDay, nearestPlot, plantSeed, waterPlot, harvestPlot, clearWeed, endDay, updateWorld, spawnSparkle, addFloat, matureCount, growingCount } from './world.js';
import { createPlayer, selectNextSeed, selectSeed, sellHarvest, buySeed, movePlayer, nearPond, nearStall, nearCottage, nearestPest } from './entities.js';
import { createSounds } from './audio.js';
import { drawWorld, drawHUD, drawOverlay } from './render.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seedText = params.get('seed') || String(Date.now() % 100000);
const rng = mulberry32(hashSeed(seedText));

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const world = createWorld(rng);
const player = createPlayer(CONFIG.worldWidth / 2, CONFIG.gardenY + 460);
const sounds = createSounds();

const input = { left: false, right: false, up: false, down: false };
let state = 'start';
let toast = '';
let toastTimer = 0;
let elapsed = 0;
let lastTs = 0;

function showToast(text, seconds) {
  toast = text;
  toastTimer = seconds || 2.2;
}

function camera() {
  const x = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, player.x - CONFIG.viewWidth / 2));
  const y = Math.max(0, Math.min(CONFIG.worldHeight - CONFIG.viewHeight, player.y - CONFIG.viewHeight / 2));
  return { x, y };
}

function spendEnergy(cost) {
  if (player.energy < cost) {
    showToast('Too tired — sleep at the cottage (T) to rest.');
    return false;
  }
  player.energy -= cost;
  return true;
}

function doPlant() {
  const plot = nearestPlot(world, player.x, player.y, 80);
  if (!plot) { showToast('Step closer to a bed to plant.'); return; }
  if (plot.weed) { showToast('Clear the weeds first (F).'); return; }
  if (plot.crop) { showToast('Something is already growing here.'); return; }
  if (player.seeds[player.selected] <= 0) {
    showToast(`No ${CROPS[player.selected].name} seeds — buy more at the market (C).`);
    return;
  }
  if (!spendEnergy(CONFIG.costPlant)) return;
  if (plantSeed(world, plot, player.selected)) {
    player.seeds[player.selected] -= 1;
    sounds.plant();
    spawnSparkle(world, plot.cx, plot.cy, '#c8f7a5');
    addFloat(world, plot.cx, plot.cy - 24, CROPS[player.selected].name + ' planted', '#e8f5e0');
  }
}

function doWater() {
  if (nearPond(player)) {
    if (player.water >= CONFIG.canCapacity) { showToast('The can is already full.'); return; }
    player.water = CONFIG.canCapacity;
    sounds.refill();
    showToast('Can refilled at the pond.');
    return;
  }
  const plot = nearestPlot(world, player.x, player.y, 80);
  if (!plot) { showToast('Step closer to a bed to water.'); return; }
  if (!plot.crop) { showToast('Nothing planted here yet.'); return; }
  if (plot.stage >= 4) { showToast('Already ripe — harvest it (F).'); return; }
  if (plot.watered) { showToast('Already watered today.'); return; }
  if (player.water <= 0) {
    showToast('Can is empty — refill at the pond.');
    return;
  }
  if (!spendEnergy(CONFIG.costWater)) return;
  if (waterPlot(world, plot)) {
    player.water -= 1;
    player.watering = 0.5;
    sounds.water();
  }
}

function doHarvest() {
  const plot = nearestPlot(world, player.x, player.y, 80);
  if (!plot) return;
  if (plot.weed) {
    if (!spendEnergy(CONFIG.costClear)) return;
    if (clearWeed(world, plot)) {
      sounds.weed();
      addFloat(world, plot.cx, plot.cy - 24, 'weeds cleared', '#c8f7a5');
    }
    return;
  }
  if (!plot.crop) { showToast('Nothing to harvest here.'); return; }
  if (plot.stage < 4) {
    showToast(`${CROPS[plot.crop].name} is not ripe yet — water it and wait.`);
    return;
  }
  if (!spendEnergy(CONFIG.costHarvest)) return;
  const crop = harvestPlot(world, plot);
  if (crop) {
    player.harvest[crop] += 1;
    sounds.harvest();
    spawnSparkle(world, plot.cx, plot.cy, CROPS[crop].color);
    addFloat(world, plot.cx, plot.cy - 24, `+1 ${CROPS[crop].name}`, '#ffd700');
  }
}

function doShoo() {
  const pest = nearestPest(world, player.x, player.y, 120);
  if (!pest) { showToast('No pests nearby.'); return; }
  if (!spendEnergy(CONFIG.costShoo)) return;
  world.pests = world.pests.filter((p) => p !== pest);
  player.swing = 0.4;
  sounds.shoo();
  addFloat(world, pest.x, pest.y - 20, 'shooed!', '#ffffff');
}

function doSell() {
  if (!nearStall(player)) {
    showToast('Go to the market stall to sell your harvest.');
    return;
  }
  const value = sellHarvest(player);
  if (value <= 0) {
    showToast('Your basket is empty — harvest ripe crops first (F).');
    return;
  }
  sounds.coin();
  showToast(`Sold the harvest for ${value} coins!`);
  if (player.coins >= CONFIG.goalCoins) winGame();
}

function doBuy() {
  if (!nearStall(player)) return;
  if (buySeed(player, player.selected)) {
    sounds.coin();
    showToast(`Bought 1 ${CROPS[player.selected].name} seed.`);
  } else {
    showToast('Not enough coins for that seed.');
  }
}

function doSleep() {
  if (!nearCottage(player)) {
    showToast('Go to the cottage to sleep and end the day.');
    return;
  }
  finishDay();
}

function finishDay() {
  const prevSeason = world.season;
  const result = endDay(world, player);
  if (result === 'festival') {
    if (player.coins >= CONFIG.goalCoins) winGame();
    else { state = 'over'; sounds.season(); }
    return;
  }
  if (world.season !== prevSeason) {
    sounds.season();
    showToast(`${world.season} has come to the vale.`);
  } else {
    showToast(world.rainToday ? `Day ${world.day} — rain! The crops drink for free.` : `Day ${world.day} — ${world.season}.`);
  }
}

function winGame() {
  if (state !== 'play') return;
  state = 'win';
  sounds.festival();
}

function startGame() {
  state = 'play';
  sounds.click();
  showToast('Plant your first seeds! (E near a bed)');
}

function resetGame() {
  const fresh = createWorld(mulberry32(hashSeed(seedText + ':' + Math.floor(Math.random() * 1e9))));
  Object.keys(world).forEach((k) => { world[k] = fresh[k]; });
  const p = createPlayer(CONFIG.worldWidth / 2, CONFIG.gardenY + 460);
  Object.keys(player).forEach((k) => { player[k] = p[k]; });
  state = 'play';
  showToast('A new season begins!');
}

function press(key) {
  const k = key.toLowerCase();
  if (k === 'enter' && state === 'start') { startGame(); return; }
  if (k === 'r' && (state === 'over' || state === 'win')) { resetGame(); return; }
  if (k === 'p' && (state === 'play' || state === 'pause')) {
    state = state === 'play' ? 'pause' : 'play';
    sounds.click();
    return;
  }
  if (k === 'm') { sounds.toggleMute(); showToast(sounds.muted ? 'Muted.' : 'Sound on.'); return; }
  if (state !== 'play') return;
  if (k === 'e') doPlant();
  else if (k === ' ') doWater();
  else if (k === 'f') doHarvest();
  else if (k === 'x') doShoo();
  else if (k === 'c') doSell();
  else if (k === 'b') doBuy();
  else if (k === 't') doSleep();
  else if (k === 'q') selectNextSeed(player, -1);
  else if (k >= '1' && k <= '5') selectSeed(player, CROP_KEYS[Number(k) - 1]);
  else if (k === 'tab') { selectNextSeed(player, 1); }
}

const KEYMAP = {
  arrowleft: 'left', a: 'left',
  arrowright: 'right', d: 'right',
  arrowup: 'up', w: 'up',
  arrowdown: 'down', s: 'down',
};

window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (KEYMAP[k]) { input[KEYMAP[k]] = true; ev.preventDefault(); return; }
  if (k === ' ' || k === 'tab') ev.preventDefault();
  if (!ev.repeat) press(ev.key);
});
window.addEventListener('keyup', (ev) => {
  const k = ev.key.toLowerCase();
  if (KEYMAP[k]) input[KEYMAP[k]] = false;
});
canvas.addEventListener('mousedown', (ev) => {
  if (state !== 'play') { if (state === 'start') startGame(); return; }
  const rect = canvas.getBoundingClientRect();
  const scaleX = CONFIG.viewWidth / rect.width;
  const wx = (ev.clientX - rect.left) * scaleX + camera().x;
  const wy = (ev.clientY - rect.top) * scaleX + camera().y;
  const plot = nearestPlot(world, wx, wy, 80);
  if (plot) {
    player.x = plot.cx;
    player.y = plot.cy + 90;
    if (plot.crop && plot.stage >= 4) doHarvest();
    else if (plot.crop && !plot.watered) doWater();
    else if (!plot.crop) doPlant();
  } else {
    const pest = nearestPest(world, wx, wy, 90);
    if (pest) doShoo();
  }
});

function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;
  elapsed += dt;
  if (toastTimer > 0) toastTimer -= dt;
  if (state === 'play') {
    movePlayer(player, dt, input, world);
    const result = updateWorld(world, dt, player);
    if (result === 'dusk') finishDay();
  }
  const cam = camera();
  drawWorld(ctx, world, player, cam, elapsed, state);
  drawHUD(ctx, world, player);
  if (toastTimer > 0) {
    ctx.fillStyle = 'rgba(20,40,20,0.85)';
    ctx.font = '15px sans-serif';
    const w = ctx.measureText(toast).width + 28;
    ctx.beginPath();
    ctx.roundRect((CONFIG.viewWidth - w) / 2, 74, w, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(toast, CONFIG.viewWidth / 2, 94);
    ctx.textAlign = 'left';
  }
  if (state === 'start') drawOverlay(ctx, 'start', null, world, player);
  else if (state === 'pause') drawOverlay(ctx, 'pause', null, world, player);
  else if (state === 'over') drawOverlay(ctx, 'over', null, world, player);
  else if (state === 'win') drawOverlay(ctx, 'win', null, world, player);
}

// Deterministic screenshot scenes (?shot=start|spring|summer|autumn).
const shot = params.get('shot');
if (shot) {
  state = applyShot(shot, world, player, sounds);
  if (state === 'play') {
    // Keep the scene still for the shot: freeze the clock.
    world.timeOfDay = { spring: 0.3, summer: 0.45, autumn: 0.6 }[shot] ?? 0.4;
  }
}

window.GAME = {
  get state() { return state; },
  world, player,
  start: startGame,
  press,
  counts: () => ({ mature: matureCount(world), growing: growingCount(world), pests: world.pests.length }),
  reset: resetGame,
};

requestAnimationFrame(frame);
