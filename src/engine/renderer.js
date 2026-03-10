function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getLevelPalette(level, maxLevel) {
  const t = clamp((level - 1) / Math.max(1, maxLevel - 1), 0, 1);
  const hue = 204 - t * 26;

  return {
    floorA: `hsl(${hue}, 34%, ${20 - t * 2}%)`,
    floorB: `hsl(${hue - 10}, 32%, ${14 - t * 2}%)`,
    tileLight: `hsla(${hue + 8}, 28%, 70%, 0.08)`,
    wallA: `hsl(${hue - 18}, 30%, ${26 - t * 2}%)`,
    wallB: `hsl(${hue - 26}, 28%, ${18 - t * 2}%)`,
    wallStroke: `hsla(${hue + 12}, 38%, 8%, 0.45)`,
    accent: `hsla(${hue + 18}, 70%, 68%, 0.08)`,
  };
}

function drawAgent(ctx, x, y, angle, team) {
  const suitColor = team === "player" ? "#60745b" : "#73584f";
  const armorColor = team === "player" ? "#38473c" : "#4c3933";
  const visorColor = team === "player" ? "#51b8ff" : "#ff925f";
  const gunColor = "#26323d";

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 17, 17.5, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = suitColor;
  ctx.beginPath();
  ctx.roundRect(-14.5, -15.5, 29, 32, 9);
  ctx.fill();

  ctx.fillStyle = armorColor;
  ctx.beginPath();
  ctx.roundRect(-10.5, -10.5, 21, 24, 7);
  ctx.fill();

  ctx.fillStyle = suitColor;
  ctx.beginPath();
  ctx.roundRect(-6.2, 9.5, 4.7, 8.5, 2.2);
  ctx.roundRect(1.5, 9.5, 4.7, 8.5, 2.2);
  ctx.fill();

  ctx.fillStyle = armorColor;
  ctx.beginPath();
  ctx.arc(-13.5, -3.5, 5, 0, Math.PI * 2);
  ctx.arc(13.5, -3.5, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = armorColor;
  ctx.fillRect(-7.5, 14.2, 5.8, 3.8);
  ctx.fillRect(1.8, 14.2, 5.8, 3.8);

  ctx.fillStyle = gunColor;
  ctx.beginPath();
  ctx.roundRect(1, -4.5, 22, 5.2, 2);
  ctx.fill();

  ctx.fillStyle = "#18212a";
  ctx.fillRect(19, -3, 5, 2.7);
  ctx.fillStyle = "#94a4b8";
  ctx.fillRect(4, -3.2, 10, 2.7);

  ctx.fillStyle = "#2a3641";
  ctx.beginPath();
  ctx.arc(0, -8.8, 8.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = visorColor;
  ctx.beginPath();
  ctx.roundRect(-5.2, -9.5, 10.4, 4.8, 2.4);
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-8.5, -13.5);
  ctx.lineTo(8.5, -13.5);
  ctx.moveTo(-12.2, 6.3);
  ctx.lineTo(12.2, 6.3);
  ctx.stroke();

  ctx.restore();
}

export function renderGame(ctx, game) {
  const { canvas } = ctx;
  const cam = game.camera;
  const offset = game.viewOffset;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(offset.x - cam.x, offset.y - cam.y);

  drawMaze(ctx, game);

  for (const pickup of game.maze.pickups || []) {
    if (!pickup.collected) {
      drawPickup(ctx, pickup, game.now);
    }
  }

  drawGridMist(ctx, cam.x - offset.x, cam.y - offset.y, canvas.width, canvas.height);

  for (const bullet of game.bullets) {
    ctx.shadowColor = bullet.owner === "player" ? "#9fe9ff" : "#ff8f98";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.fillStyle = bullet.owner === "player" ? "#b9f0ff" : "#ff949a";
    ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  for (const bomb of game.plantedBombs) {
    drawPlantedBomb(ctx, bomb, game.now);
  }

  for (const exp of game.explosions) {
    drawExplosion(ctx, exp, game.now);
  }

  for (const enemy of game.enemies) {
    if (enemy.dead) {
      continue;
    }
    drawAgent(ctx, enemy.x, enemy.y, enemy.angle, "enemy");
    drawLaserSight(ctx, enemy, game.maze, game.tileSize, false);

    const hpRatio = Math.max(0, enemy.hp / enemy.maxHp);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fillRect(enemy.x - 16, enemy.y - 30, 32, 5);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(enemy.x - 16, enemy.y - 30, 32 * hpRatio, 5);
  }

  drawAgent(ctx, game.player.x, game.player.y, game.player.angle, "player");
  drawLaserSight(ctx, game.player, game.maze, game.tileSize, true);

  if (game.now < game.player.shieldUntil) {
    ctx.beginPath();
    ctx.strokeStyle = "rgba(103, 232, 249, 0.85)";
    ctx.lineWidth = 2;
    ctx.arc(game.player.x, game.player.y, game.player.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
  drawEdgeVignette(ctx, canvas.width, canvas.height);
}

function drawMaze(ctx, game) {
  const maze = game.maze;
  const tileSize = game.tileSize;
  const rows = maze.grid.length;
  const cols = maze.grid[0].length;
  const palette = getLevelPalette(game.level, game.cfg.gameplay.maxLevel);

  const baseFloor = ctx.createLinearGradient(0, 0, cols * tileSize, rows * tileSize);
  baseFloor.addColorStop(0, palette.floorA);
  baseFloor.addColorStop(1, palette.floorB);
  ctx.fillStyle = baseFloor;
  ctx.fillRect(0, 0, cols * tileSize, rows * tileSize);

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const px = x * tileSize;
      const py = y * tileSize;

      if (maze.grid[y][x] === 1) {
        const wall = ctx.createLinearGradient(px, py, px + tileSize, py + tileSize);
        wall.addColorStop(0, palette.wallA);
        wall.addColorStop(1, palette.wallB);
        ctx.fillStyle = wall;
        ctx.fillRect(px, py, tileSize, tileSize);

        ctx.strokeStyle = palette.wallStroke;
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 1, py + 1, tileSize - 2, tileSize - 2);
      } else {
        const light = (x + y) % 2 === 0 ? palette.tileLight : "rgba(255,255,255,0.07)";
        ctx.fillStyle = light;
        ctx.fillRect(px + 1, py + 1, tileSize - 2, tileSize - 2);

        const noise = hash2(x, y, game.level);
        if (noise > 0.74) {
          ctx.fillStyle = "rgba(119, 184, 197, 0.12)";
          ctx.beginPath();
          ctx.ellipse(px + 14 + (noise * 8) % 10, py + 16 + (noise * 10) % 10, 8, 5, 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        if (noise < 0.2) {
          ctx.strokeStyle = "rgba(60, 73, 88, 0.33)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(px + 8, py + 9);
          ctx.lineTo(px + 20, py + 17);
          ctx.lineTo(px + 31, py + 12);
          ctx.stroke();
        }

        ctx.strokeStyle = "rgba(33, 48, 62, 0.28)";
        ctx.lineWidth = 1;
        ctx.strokeRect(px, py, tileSize, tileSize);
      }
    }
  }

  ctx.fillStyle = palette.accent;
  ctx.fillRect(0, 0, cols * tileSize, rows * tileSize);
}

function drawPickup(ctx, pickup, now) {
  const bob = Math.sin(now * 0.004 + pickup.x * 0.01) * 2;
  const y = pickup.y + bob;

  ctx.save();
  ctx.translate(pickup.x, y);

  ctx.fillStyle = "rgba(12, 25, 35, 0.4)";
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = "18px Segoe UI Emoji";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  const emoji = pickup.type === "health" ? "\u2764\uFE0F" : pickup.type === "ammo" ? "\u{1F52B}" : "\u{1F9E8}";
  ctx.fillText(emoji, 0, 0);

  ctx.restore();
}

function drawPlantedBomb(ctx, bomb, now) {
  ctx.save();
  ctx.translate(bomb.x, bomb.y);
  ctx.fillStyle = "#3f4a55";
  ctx.beginPath();
  ctx.roundRect(-9.5, -7.5, 19, 15, 3);
  ctx.fill();
  ctx.fillStyle = "#1a222b";
  ctx.fillRect(-5.8, -4.2, 11.6, 8.4);
  ctx.strokeStyle = "#9fb2c4";
  ctx.lineWidth = 1;
  ctx.strokeRect(-4.6, -2.8, 9.2, 5.6);
  ctx.strokeStyle = "#f7a15f";
  ctx.beginPath();
  ctx.moveTo(9.5, -2);
  ctx.lineTo(13.5, -6);
  ctx.stroke();

  if (bomb.armed) {
    const left = Math.max(0, bomb.detonateAt - now);
    const t = left / 5000;
    ctx.strokeStyle = "rgba(255, 125, 75, 0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * t);
    ctx.stroke();
  }

  ctx.restore();
}

function drawLaserSight(ctx, actor, maze, tileSize, isPlayer) {
  const maxDist = 880;
  const step = 6;
  let x = actor.x;
  let y = actor.y;
  const dx = Math.cos(actor.angle);
  const dy = Math.sin(actor.angle);
  let endX = x + dx * maxDist;
  let endY = y + dy * maxDist;

  for (let d = 0; d <= maxDist; d += step) {
    x = actor.x + dx * d;
    y = actor.y + dy * d;
    const tx = Math.floor(x / tileSize);
    const ty = Math.floor(y / tileSize);
    if (ty < 0 || tx < 0 || ty >= maze.grid.length || tx >= maze.grid[0].length || maze.grid[ty][tx] === 1) {
      endX = x;
      endY = y;
      break;
    }
  }

  ctx.save();
  ctx.strokeStyle = isPlayer ? "rgba(89, 208, 255, 0.98)" : "rgba(255, 86, 86, 0.98)";
  ctx.lineWidth = 1.2;
  ctx.lineCap = "round";
  ctx.shadowColor = isPlayer ? "rgba(89, 208, 255, 0.95)" : "rgba(255, 86, 86, 0.95)";
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(actor.x, actor.y);
  ctx.lineTo(endX, endY);
  ctx.stroke();
  ctx.fillStyle = isPlayer ? "rgba(157, 228, 255, 0.98)" : "rgba(255, 178, 178, 0.98)";
  ctx.beginPath();
  ctx.arc(endX, endY, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawExplosion(ctx, exp, now) {
  const life = clamp((exp.endsAt - now) / 280, 0, 1);
  const radius = (1 - life) * 90;
  const gradient = ctx.createRadialGradient(exp.x, exp.y, 0, exp.x, exp.y, radius);
  gradient.addColorStop(0, `rgba(255, 237, 168, ${0.8 * life})`);
  gradient.addColorStop(0.35, `rgba(255, 135, 66, ${0.55 * life})`);
  gradient.addColorStop(1, "rgba(255, 80, 30, 0)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(exp.x, exp.y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawGridMist(ctx, worldX, worldY, width, height) {
  const startX = Math.floor(worldX / 48) * 48;
  const endX = worldX + width;
  const startY = Math.floor(worldY / 48) * 48;
  const endY = worldY + height;

  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.strokeStyle = "#9ea7b2";
  ctx.lineWidth = 1;
  for (let x = startX; x < endX; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, worldY);
    ctx.lineTo(x, endY);
    ctx.stroke();
  }
  for (let y = startY; y < endY; y += 48) {
    ctx.beginPath();
    ctx.moveTo(worldX, y);
    ctx.lineTo(endX, y);
    ctx.stroke();
  }
  ctx.restore();
}

function hash2(x, y, seed) {
  const h = Math.sin((x * 127.1 + y * 311.7 + seed * 17.3) * 0.043) * 43758.5453;
  return h - Math.floor(h);
}

function drawEdgeVignette(ctx, width, height) {
  const vignette = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    170,
    width * 0.5,
    height * 0.5,
    width * 0.72,
  );
  vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
  vignette.addColorStop(1, "rgba(0, 0, 0, 0.36)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}
