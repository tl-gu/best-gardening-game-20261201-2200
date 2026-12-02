// Verdant Vale — shots: deterministic scene setups for the screenshots.
// ?shot=start shows the title screen over a spring morning; ?shot=spring a
// fresh planting morning; ?shot=summer a busy midday with beds at every
// stage and the gardener watering; ?shot=autumn a ripe harvest afternoon
// with a full basket and coins at the market stall. Each scene is a real
// moment of the running game, not a mock-up: the beds, the can, the seed
// and harvest inventory and the season calendar are all live.
import { CONFIG } from './config.js';

function setPlot(world, index, crop, stage, watered) {
  const p = world.plots[index];
  p.crop = crop;
  p.stage = stage;
  p.watered = !!watered;
  p.growth = 0;
  p.weed = false;
  p.nibbled = 0;
}

function stageGarden(world) {
  // Row 1: seeds and sprouts. Row 2: growing. Row 3: mixed growing.
  // Row 4: ripe and ready. A few weeds and one thirsty bed for texture.
  const plan = [
    ['tomato', 1, false], ['carrot', 2, true], ['pumpkin', 1, false], ['sunflower', 2, true], ['strawberry', 1, false],
    ['tomato', 3, true], ['carrot', 3, false], ['pumpkin', 2, true], ['sunflower', 3, true], ['strawberry', 3, false],
    ['tomato', 3, true], ['carrot', 4, false], ['pumpkin', 3, true], ['sunflower', 4, false], ['strawberry', 3, true],
    ['tomato', 4, false], ['carrot', 4, false], ['pumpkin', 4, false], ['sunflower', 4, false], ['strawberry', 4, false],
  ];
  plan.forEach(([crop, stage, watered], i) => setPlot(world, i, crop, stage, watered));
  world.plots[7].weed = false;
  world.plots[12].weed = false;
  world.plots[2].weed = false;
  // One weedy empty corner plot so the weed mechanic is visible.
  world.plots[19].crop = null;
  world.plots[19].stage = 0;
  world.plots[19].weed = true;
}

function placePests(world, player, count) {
  for (let i = 0; i < count; i++) {
    const target = world.plots[15 + i] || world.plots[0];
    world.pests.push({
      x: target.cx + 60 + i * 30,
      y: target.cy - 40,
      target, speed: 40, nibble: 0,
      wobble: i * 1.7, state: 'walk',
    });
  }
}

export function applyShot(shot, world, player, sounds) {
  const gardenCenterX = CONFIG.gardenX + (CONFIG.plotCols * (CONFIG.plotW + CONFIG.plotGapX)) / 2;
  const gardenCenterY = CONFIG.gardenY + (CONFIG.plotRows * (CONFIG.plotH + CONFIG.plotGapY)) / 2;
  if (shot === 'start') {
    // Title screen over a spring morning; a few sprouts already in.
    world.day = 1;
    world.season = 'Spring';
    world.timeOfDay = 0.12;
    world.weather = 'sunny';
    setPlot(world, 0, 'tomato', 2, true);
    setPlot(world, 1, 'carrot', 2, false);
    setPlot(world, 5, 'pumpkin', 1, false);
    setPlot(world, 6, 'sunflower', 2, true);
    player.x = gardenCenterX - 40;
    player.y = gardenCenterY + 40;
    player.coins = 0;
    return 'start';
  }
  if (shot === 'spring') {
    world.day = 2;
    world.season = 'Spring';
    world.timeOfDay = 0.3;
    world.weather = 'sunny';
    setPlot(world, 0, 'tomato', 1, false);
    setPlot(world, 1, 'carrot', 2, true);
    setPlot(world, 2, 'pumpkin', 1, false);
    setPlot(world, 5, 'sunflower', 2, true);
    setPlot(world, 6, 'strawberry', 1, false);
    setPlot(world, 10, 'tomato', 3, true);
    player.x = gardenCenterX - 120;
    player.y = gardenCenterY + 40;
    player.coins = 12;
    player.seeds = { tomato: 5, carrot: 6, pumpkin: 3, sunflower: 3, strawberry: 2 };
    player.selected = 'tomato';
    return 'play';
  }
  if (shot === 'summer') {
    world.day = 8;
    world.season = 'Summer';
    world.timeOfDay = 0.45;
    world.weather = 'sunny';
    stageGarden(world);
    placePests(world, player, 2);
    player.x = gardenCenterX - 60;
    player.y = gardenCenterY + 40;
    player.watering = 0.5;
    player.coins = 48;
    player.seeds = { tomato: 3, carrot: 4, pumpkin: 2, sunflower: 2, strawberry: 1 };
    player.harvest = { tomato: 2, carrot: 3, pumpkin: 0, sunflower: 1, strawberry: 0 };
    player.selected = 'carrot';
    player.energy = 76;
    player.water = 6;
    return 'play';
  }
  if (shot === 'autumn') {
    world.day = 13;
    world.season = 'Autumn';
    world.timeOfDay = 0.62;
    world.weather = 'cloudy';
    stageGarden(world);
    player.x = CONFIG.stall.x - 120;
    player.y = CONFIG.stall.y + 190;
    player.coins = 214;
    player.seeds = { tomato: 2, carrot: 2, pumpkin: 1, sunflower: 1, strawberry: 0 };
    player.harvest = { tomato: 6, carrot: 8, pumpkin: 3, sunflower: 4, strawberry: 2 };
    player.selected = 'pumpkin';
    player.energy = 58;
    player.water = 9;
    return 'play';
  }
  return 'play';
}
