// Verdant Vale — render: everything the player sees, drawn on canvas.
// Grass, pond, market stall, cottage, the 20 beds with crops at five
// stages, the gardener with her watering can, pests, rain, and the HUD:
// the season calendar on top, seed and harvest inventory along the bottom.
import { CONFIG, CROPS, CROP_KEYS, STAGE_NAMES } from './config.js';
import { seasonIndexOfDay, dayInSeason, nearestPlot } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrop(ctx, cropKey, stage, cx, cy, t) {
  const crop = CROPS[cropKey];
  if (stage === 1) {
    // Seeds: three little dots in the soil.
    ctx.fillStyle = '#f5e6c8';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(cx + i * 12, cy + 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 2) {
    // Sprout: two small leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 8);
    ctx.quadraticCurveTo(cx - 8, cy - 6, cx - 14, cy - 12);
    ctx.moveTo(cx, cy + 8);
    ctx.quadraticCurveTo(cx + 8, cy - 6, cx + 14, cy - 12);
    ctx.stroke();
    return;
  }
  const sway = Math.sin(t * 2 + cx * 0.05) * 2;
  if (stage === 3) {
    // Growing: a bushy plant, not yet fruiting.
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(cx - 10 + sway, cy - 4, 11, 0, Math.PI * 2);
    ctx.arc(cx + 10 + sway, cy - 4, 11, 0, Math.PI * 2);
    ctx.arc(cx + sway, cy - 14, 12, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Mature: full plant with fruit, gently glowing.
  ctx.fillStyle = crop.leaf;
  ctx.beginPath();
  ctx.arc(cx - 12 + sway, cy - 2, 13, 0, Math.PI * 2);
  ctx.arc(cx + 12 + sway, cy - 2, 13, 0, Math.PI * 2);
  ctx.arc(cx + sway, cy - 16, 14, 0, Math.PI * 2);
  ctx.fill();
  if (cropKey === 'tomato' || cropKey === 'strawberry') {
    ctx.fillStyle = crop.color;
    for (const [ox, oy] of [[-10, -6], [8, -12], [2, 2], [14, 2]]) {
      ctx.beginPath();
      ctx.arc(cx + ox + sway, cy + oy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cropKey === 'carrot') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.moveTo(cx - 6 + sway, cy + 2);
    ctx.lineTo(cx + 6 + sway, cy + 2);
    ctx.lineTo(cx + sway, cy + 16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + sway, cy + 2);
    ctx.lineTo(cx - 6 + sway, cy - 12);
    ctx.moveTo(cx + sway, cy + 2);
    ctx.lineTo(cx + 6 + sway, cy - 12);
    ctx.stroke();
  } else if (cropKey === 'pumpkin') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.ellipse(cx + sway, cy + 6, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b95c14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + sway, cy - 4);
    ctx.quadraticCurveTo(cx + 4 + sway, cy - 12, cx + 8 + sway, cy - 14);
    ctx.stroke();
  } else if (cropKey === 'sunflower') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 10);
    ctx.lineTo(cx + sway, cy - 22);
    ctx.stroke();
    ctx.fillStyle = crop.color;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + sway + Math.cos(a) * 11, cy - 26 + Math.sin(a) * 11, 6, 3.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.arc(cx + sway, cy - 26, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ready ring so a mature crop reads at a glance.
  ctx.strokeStyle = 'rgba(255, 215, 0, 0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawPlayer(ctx, player, t) {
  const bob = player.moving ? Math.sin(player.walkPhase) * 2 : 0;
  const x = player.x;
  const y = player.y + bob * 0.4;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(x, player.y + 22, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: green apron over a shirt.
  ctx.fillStyle = '#3f7d4e';
  roundRect(ctx, x - 13, y - 6, 26, 26, 9);
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(x, y - 16, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(x, y - 24, 19, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d4a017';
  ctx.beginPath();
  ctx.arc(x, y - 25, 9, Math.PI, 0);
  ctx.fill();
  // The watering can, always in hand: grey can with a spout, tilted while
  // watering so the drops read as watering.
  const canX = x + player.face * 20;
  const canY = y + 4;
  const tilt = player.watering > 0 ? -0.55 * player.face : -0.12 * player.face;
  ctx.save();
  ctx.translate(canX, canY);
  ctx.rotate(tilt);
  ctx.fillStyle = '#8a97a5';
  roundRect(ctx, -9, -8, 18, 14, 4);
  ctx.fill();
  ctx.fillStyle = '#6e7b8a';
  ctx.beginPath();
  ctx.moveTo(9 * player.face, -4);
  ctx.lineTo(20 * player.face, 2);
  ctx.lineTo(20 * player.face, 6);
  ctx.lineTo(9 * player.face, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d6b7a';
  ctx.beginPath();
  ctx.arc(-11, -2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (player.watering > 0) {
    ctx.fillStyle = '#5fb8e8';
    for (let i = 0; i < 5; i++) {
      const dx = (i * 7 + (t * 90) % 20) % 34;
      ctx.beginPath();
      ctx.arc(canX + player.face * (16 + dx), canY + 10 + (i % 3) * 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPest(ctx, pest, t) {
  const wob = Math.sin(pest.wobble) * 2;
  ctx.fillStyle = '#3a2b2b';
  ctx.beginPath();
  ctx.ellipse(pest.x, pest.y + wob, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2b2b';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(pest.x + i * 5, pest.y - 5 + wob);
    ctx.lineTo(pest.x + i * 7, pest.y - 12 + wob);
    ctx.moveTo(pest.x + i * 5, pest.y + 5 + wob);
    ctx.lineTo(pest.x + i * 7, pest.y + 12 + wob);
    ctx.stroke();
  }
  ctx.fillStyle = '#ff6b6b';
  ctx.beginPath();
  ctx.arc(pest.x + 7, pest.y - 3 + wob, 2, 0, Math.PI * 2);
  ctx.fill();
  if (pest.state === 'eat') {
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', pest.x, pest.y - 18 + wob);
  }
}

export function drawWorld(ctx, world, player, cam, t, state) {
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  // Grass with a soft mow pattern and speckles.
  ctx.fillStyle = '#69a84f';
  ctx.fillRect(cam.x - 20, cam.y - 20, CONFIG.viewWidth + 40, CONFIG.viewHeight + 40);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let gx = 0; gx < CONFIG.worldWidth; gx += 120) {
    ctx.fillRect(gx, 0, 60, CONFIG.worldHeight);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 90; i++) {
    const sx = (i * 173) % CONFIG.worldWidth;
    const sy = (i * 311) % CONFIG.worldHeight;
    ctx.fillRect(sx, sy, 4, 4);
  }
  // Dirt paths.
  ctx.fillStyle = '#c9a86a';
  ctx.fillRect(CONFIG.gardenX - 60, CONFIG.gardenY - 60, CONFIG.plotCols * (CONFIG.plotW + CONFIG.plotGapX) + 60, CONFIG.plotRows * (CONFIG.plotH + CONFIG.plotGapY) + 120);
  ctx.fillRect(0, CONFIG.pond.y + CONFIG.pond.h + 20, CONFIG.worldWidth, 46);

  // Pond.
  const pond = CONFIG.pond;
  ctx.fillStyle = '#4da6d8';
  roundRect(ctx, pond.x, pond.y, pond.w, pond.h, 40);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(pond.x + 60, pond.y + 40, 40, 10, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b6cb0';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POND — refill can', pond.x + pond.w / 2, pond.y + pond.h - 12);

  // Market stall.
  const stall = CONFIG.stall;
  ctx.fillStyle = '#8b5e3c';
  roundRect(ctx, stall.x, stall.y + 40, stall.w, 90, 8);
  ctx.fill();
  ctx.fillStyle = '#e74c3c';
  ctx.beginPath();
  ctx.moveTo(stall.x - 8, stall.y + 46);
  ctx.lineTo(stall.x + stall.w + 8, stall.y + 46);
  ctx.lineTo(stall.x + stall.w - 6, stall.y);
  ctx.lineTo(stall.x + 6, stall.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(stall.x + 14 + i * 36, stall.y + 8, 18, 30);
  }
  ctx.fillStyle = '#2b6cb0';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('MARKET — sell harvest (C)', stall.x + stall.w / 2, stall.y + stall.h + 18);

  // Cottage.
  const cot = CONFIG.cottage;
  ctx.fillStyle = '#d9c1a3';
  roundRect(ctx, cot.x, cot.y + 40, cot.w, 100, 8);
  ctx.fill();
  ctx.fillStyle = '#a34d2d';
  ctx.beginPath();
  ctx.moveTo(cot.x - 10, cot.y + 48);
  ctx.lineTo(cot.x + cot.w / 2, cot.y);
  ctx.lineTo(cot.x + cot.w + 10, cot.y + 48);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5b3a1e';
  ctx.fillRect(cot.x + cot.w / 2 - 16, cot.y + 80, 32, 60);
  ctx.fillStyle = '#2b6cb0';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('COTTAGE — sleep (T)', cot.x + cot.w / 2, cot.y + cot.h + 18);

  // Beds.
  for (const plot of world.plots) {
    ctx.fillStyle = plot.watered ? '#5a3d24' : '#7a5230';
    roundRect(ctx, plot.x, plot.y, plot.w, plot.h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    for (let fy = plot.y + 18; fy < plot.y + plot.h; fy += 18) {
      ctx.moveTo(plot.x + 8, fy);
      ctx.lineTo(plot.x + plot.w - 8, fy);
    }
    ctx.stroke();
    if (plot.crop) drawCrop(ctx, plot.crop, plot.stage, plot.cx, plot.cy + 6, t);
    if (plot.watered && plot.crop && plot.stage < 4) {
      ctx.fillStyle = '#5fb8e8';
      ctx.beginPath();
      ctx.arc(plot.x + plot.w - 12, plot.y + 12, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('~', plot.x + plot.w - 12, plot.y + 15);
    }
    if (plot.weed) {
      ctx.strokeStyle = '#2f7d32';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(plot.cx - 8, plot.cy + 12);
      ctx.lineTo(plot.cx - 12, plot.cy - 8);
      ctx.moveTo(plot.cx, plot.cy + 12);
      ctx.lineTo(plot.cx, plot.cy - 12);
      ctx.moveTo(plot.cx + 8, plot.cy + 12);
      ctx.lineTo(plot.cx + 12, plot.cy - 8);
      ctx.stroke();
    }
    if (plot.crop && plot.nibbled > 0) {
      ctx.fillStyle = '#ff6b6b';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', plot.cx, plot.y - 6);
    }
  }

  for (const pest of world.pests) drawPest(ctx, pest, t);
  drawPlayer(ctx, player, t);

  // Highlight the bed the gardener would act on, so planting and
  // watering never feel like a guess.
  if (state === 'play') {
    const target = nearestPlot(world, player.x, player.y, 80);
    if (target) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 5]);
      roundRect(ctx, target.x - 4, target.y - 4, target.w + 8, target.h + 8, 12);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Particles.
  for (const pt of world.particles) {
    const a = pt.life / pt.max;
    if (pt.kind === 'drop') {
      ctx.fillStyle = `rgba(95,184,232,${a})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = pt.color || '#ffe066';
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  // Floating texts.
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  for (const f of world.floats) {
    ctx.globalAlpha = Math.min(1, f.life / f.max);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  // Rain streaks.
  if (world.weather === 'rain') {
    ctx.strokeStyle = 'rgba(174,214,241,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 60; i++) {
      const rx = ((i * 97 + t * 400) % (CONFIG.worldWidth + 100));
      const ry = ((i * 211 + t * 900) % (CONFIG.worldHeight + 100));
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 22);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Dusk tint over the world.
  const tod = world.timeOfDay;
  if (tod > 0.72) {
    ctx.fillStyle = `rgba(30,20,60,${(tod - 0.72) * 0.9})`;
    ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  }
}

function drawBar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    roundRect(ctx, x + 2, y + 2, Math.max(4, (w - 4) * frac), h - 4, (h - 4) / 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 4);
  ctx.textAlign = 'left';
}

export function drawHUD(ctx, world, player, game) {
  // Top bar.
  ctx.fillStyle = 'rgba(20,40,20,0.82)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, 62);
  // Season calendar: four season cells, each with five day dots; the
  // current day's dot is filled gold, the current season is framed.
  const calX = 16;
  const calW = 470;
  const cellW = calW / 4;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SEASON', calX, 16);
  for (let s = 0; s < 4; s++) {
    const x = calX + s * cellW;
    const isCurrent = s === seasonIndexOfDay(world.day);
    ctx.fillStyle = isCurrent ? 'rgba(255,215,0,0.25)' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, x + 2, 22, cellW - 4, 34, 6);
    ctx.fill();
    if (isCurrent) {
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = CONFIG.seasonColors[s];
    ctx.beginPath();
    ctx.arc(x + 12, 33, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(CONFIG.seasons[s].slice(0, 3).toUpperCase(), x + 22, 37);
    for (let d = 0; d < CONFIG.daysPerSeason; d++) {
      const dotX = x + 14 + d * 12;
      const done = s < seasonIndexOfDay(world.day) || (isCurrent && d < dayInSeason(world.day) - 1);
      const isToday = isCurrent && d === dayInSeason(world.day) - 1;
      ctx.fillStyle = isToday ? '#ffd700' : (done ? '#ffffff' : 'rgba(255,255,255,0.35)');
      ctx.beginPath();
      ctx.arc(dotX, 48, isToday ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Day + time.
  const dayX = 510;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Day ${world.day} · ${world.season}`, dayX, 26);
  const tod = world.timeOfDay;
  const hour = 6 + Math.floor(tod * 14);
  const mins = Math.floor((tod * 14 % 1) * 60);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#d5e8d0';
  ctx.fillText(`${hour}:${String(mins).padStart(2, '0')}  ${world.weather === 'rain' ? '🌧 rain — crops watered!' : world.weather}`, dayX, 46);
  // Coins, energy, water.
  const rightX = 1010;
  ctx.fillStyle = '#ffd700';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`🪙 ${player.coins}`, rightX, 26);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#d5e8d0';
  ctx.font = '12px sans-serif';
  ctx.fillText(`goal ${CONFIG.goalCoins} by Day 20`, rightX + 12, 26);
  drawBar(ctx, 1010, 34, 120, 16, player.energy / CONFIG.maxEnergy, '#7ed957', `Energy ${Math.round(player.energy)}`);
  drawBar(ctx, 1140, 34, 120, 16, player.water / CONFIG.canCapacity, '#5fb8e8', `Water ${player.water}/${CONFIG.canCapacity}`);

  // Bottom bar: seed inventory, then harvest inventory.
  ctx.fillStyle = 'rgba(20,40,20,0.82)';
  ctx.fillRect(0, CONFIG.viewHeight - 64, CONFIG.viewWidth, 64);
  let x = 16;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('SEEDS', x, CONFIG.viewHeight - 44);
  x += 52;
  for (const key of CROP_KEYS) {
    const crop = CROPS[key];
    const selected = player.selected === key;
    ctx.fillStyle = selected ? 'rgba(255,215,0,0.3)' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, x, CONFIG.viewHeight - 56, 92, 48, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(x + 14, CONFIG.viewHeight - 32, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(crop.name, x + 26, CONFIG.viewHeight - 36);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#d5e8d0';
    ctx.fillText(`x${player.seeds[key]} · $${crop.seedPrice}`, x + 26, CONFIG.viewHeight - 20);
    x += 100;
  }
  x += 8;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('HARVEST', x, CONFIG.viewHeight - 44);
  x += 62;
  for (const key of CROP_KEYS) {
    const crop = CROPS[key];
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, x, CONFIG.viewHeight - 56, 78, 48, 8);
    ctx.fill();
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(x + 13, CONFIG.viewHeight - 32, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(crop.name, x + 24, CONFIG.viewHeight - 36);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#ffd700';
    ctx.fillText(`x${player.harvest[key]}`, x + 24, CONFIG.viewHeight - 20);
    x += 86;
  }
  ctx.fillStyle = '#d5e8d0';
  ctx.font = '12px sans-serif';
  ctx.fillText('WASD move · E plant · Space water · F harvest · X shoo pests · C sell at stall · 1-5 seeds · T sleep · P pause', 16, CONFIG.viewHeight - 4);
}

export function drawOverlay(ctx, kind, game, world, player) {
  ctx.fillStyle = 'rgba(10,25,10,0.55)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.textAlign = 'center';
  if (kind === 'start') {
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('Verdant Vale', CONFIG.viewWidth / 2, 190);
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px Georgia, serif';
    ctx.fillText('A little garden, four seasons, one harvest festival.', CONFIG.viewWidth / 2, 235);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = '#e8f5e0';
    ctx.fillText('Plant seeds, water them, chase off the aphids, and sell your harvest', CONFIG.viewWidth / 2, 285);
    ctx.fillText('at the market stall. Earn 600 coins before the end of Winter to win.', CONFIG.viewWidth / 2, 312);
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Press ENTER to start  ·  WASD move  ·  E plant  ·  Space water  ·  F harvest', CONFIG.viewWidth / 2, 380);
    ctx.fillStyle = '#d5e8d0';
    ctx.font = '15px sans-serif';
    ctx.fillText('Water runs out — refill the can at the pond. Rain waters everything for free.', CONFIG.viewWidth / 2, 415);
    ctx.fillText('Pests nibble your crops: press X nearby to shoo them away.', CONFIG.viewWidth / 2, 440);
  } else if (kind === 'pause') {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px Georgia, serif';
    ctx.fillText('Paused', CONFIG.viewWidth / 2, 330);
    ctx.font = '18px sans-serif';
    ctx.fillText('Press P to keep gardening', CONFIG.viewWidth / 2, 375);
  } else if (kind === 'over') {
    ctx.fillStyle = '#ff8a80';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText('The festival has passed', CONFIG.viewWidth / 2, 280);
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px sans-serif';
    ctx.fillText(`You earned ${player.coins} coins — the festival needed ${CONFIG.goalCoins}.`, CONFIG.viewWidth / 2, 335);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#e8f5e0';
    ctx.fillText('The vale keeps growing, though. Press R to plant again.', CONFIG.viewWidth / 2, 380);
  } else if (kind === 'win') {
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText('Harvest Festival!', CONFIG.viewWidth / 2, 270);
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px sans-serif';
    ctx.fillText(`You earned ${player.coins} coins in ${world.day - 1} days — the vale feasts!`, CONFIG.viewWidth / 2, 325);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#e8f5e0';
    ctx.fillText('Press R to start a new season.', CONFIG.viewWidth / 2, 370);
  }
}
