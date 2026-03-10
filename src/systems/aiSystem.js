import { moveWithWallSlide, hasLineOfSight, worldToTile } from "../engine/collision.js";
import { findPath } from "../engine/pathfinding.js";

function normalize(dx, dy) {
  const len = Math.hypot(dx, dy);
  if (len < 0.0001) {
    return { x: 0, y: 0 };
  }
  return { x: dx / len, y: dy / len };
}

function tileCenter(tile, tileSize) {
  return {
    x: (tile.tx + 0.5) * tileSize,
    y: (tile.ty + 0.5) * tileSize,
  };
}

function choosePatrolTarget(enemy, floorTiles, tileSize) {
  if (floorTiles.length === 0) {
    return null;
  }
  const pick = floorTiles[Math.floor(Math.random() * floorTiles.length)];
  return tileCenter(pick, tileSize);
}

function buildPath(enemy, targetX, targetY, game) {
  const { grid } = game.maze;
  const start = worldToTile(enemy.x, enemy.y, game.tileSize);
  const goal = worldToTile(targetX, targetY, game.tileSize);
  const pathTiles = findPath(grid, start, goal);
  enemy.path = pathTiles.map((t) => tileCenter(t, game.tileSize));
  enemy.pathIndex = 0;
}

function moveAlongPath(enemy, dt, game) {
  if (!enemy.path.length || enemy.pathIndex >= enemy.path.length) {
    return;
  }

  const node = enemy.path[enemy.pathIndex];
  const dx = node.x - enemy.x;
  const dy = node.y - enemy.y;
  const dist = Math.hypot(dx, dy);

  if (dist < 4) {
    enemy.pathIndex += 1;
    return;
  }

  const dir = normalize(dx, dy);
  enemy.angle = Math.atan2(dir.y, dir.x);
  moveWithWallSlide(enemy, dir.x * enemy.speed, dir.y * enemy.speed, dt, game.maze.grid, game.tileSize);
}

export function updateEnemies(game, dt, now) {
  const aliveEnemies = game.enemies.filter((e) => !e.dead);
  const player = game.player;

  for (const enemy of aliveEnemies) {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const dist = Math.hypot(dx, dy);
    const seesPlayer = dist <= enemy.viewRange && hasLineOfSight(enemy.x, enemy.y, player.x, player.y, game.maze.grid, game.tileSize);

    if (seesPlayer) {
      enemy.lastSeenPlayerAt = now;
      enemy.lastKnownPlayer = { x: player.x, y: player.y };
      if (dist <= enemy.attackRange) {
        enemy.state = "attack";
      } else {
        enemy.state = "chase";
      }
    } else if (now - enemy.lastSeenPlayerAt < game.cfg.ai.forgetPlayerMs) {
      enemy.state = "investigate";
    } else {
      enemy.state = "patrol";
      enemy.lastKnownPlayer = null;
    }

    if (enemy.state === "attack") {
      const dir = normalize(dx, dy);
      enemy.angle = Math.atan2(dir.y, dir.x);

      if (dist < enemy.attackRange * 0.65) {
        const strafe = (Math.sin(now * 0.004 + enemy.x * 0.01) > 0 ? 1 : -1) * enemy.speed * 0.7;
        moveWithWallSlide(enemy, -dir.x * enemy.speed * 0.4 - dir.y * strafe, -dir.y * enemy.speed * 0.4 + dir.x * strafe, dt, game.maze.grid, game.tileSize);
      }

      if (now - enemy.lastShotAt >= enemy.fireCooldownMs) {
        game.spawnBullet(enemy, dir.x, dir.y, "enemy", now);
        enemy.lastShotAt = now;
      }
      continue;
    }

    let target = null;
    if ((enemy.state === "chase" || enemy.state === "investigate") && enemy.lastKnownPlayer) {
      target = enemy.lastKnownPlayer;
    } else if (enemy.state === "patrol") {
      if (!enemy.patrolTarget || now >= enemy.nextPatrolPickAt) {
        enemy.patrolTarget = choosePatrolTarget(enemy, game.maze.floorTiles, game.tileSize);
        enemy.nextPatrolPickAt = now + game.cfg.ai.patrolTargetMs + Math.random() * 800;
      }
      target = enemy.patrolTarget;
    }

    if (target) {
      if (now >= enemy.nextRepathAt) {
        buildPath(enemy, target.x, target.y, game);
        enemy.nextRepathAt = now + game.cfg.ai.pathRecalcMs + Math.random() * 220;
      }
      moveAlongPath(enemy, dt, game);
    }
  }
}
