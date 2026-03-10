import { collidesCircleWithWalls, circlesOverlap } from "../engine/collision.js";

export function updateBullets(game, dt, now) {
  const { bullets, maze, tileSize, player, enemies } = game;

  for (const bullet of bullets) {
    if (bullet.dead) {
      continue;
    }

    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;

    if (now - bullet.bornAt > bullet.lifeMs) {
      bullet.dead = true;
      continue;
    }

    if (collidesCircleWithWalls(bullet.x, bullet.y, bullet.radius, maze.grid, tileSize)) {
      bullet.dead = true;
      continue;
    }

    if (bullet.owner === "player") {
      for (const enemy of enemies) {
        if (enemy.dead) {
          continue;
        }
        if (!circlesOverlap(bullet, enemy)) {
          continue;
        }
        enemy.hp -= bullet.damage;
        bullet.dead = true;
        if (enemy.hp <= 0) {
          enemy.dead = true;
        }
        break;
      }
    } else {
      if (circlesOverlap(bullet, player)) {
        if (now >= player.shieldUntil) {
          player.hp -= bullet.damage;
        }
        bullet.dead = true;
      }
    }
  }

  game.bullets = bullets.filter((b) => !b.dead);
}