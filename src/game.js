import { CONFIG } from "./config.js";
import { Loop } from "./engine/loop.js";
import { InputManager } from "./engine/input.js";
import { renderGame } from "./engine/renderer.js";
import { moveWithWallSlide } from "./engine/collision.js";
import { Bullet } from "./entities/bullet.js";
import { updateEnemies } from "./systems/aiSystem.js";
import { updateBullets } from "./systems/combatSystem.js";
import { updateHud } from "./systems/hudSystem.js";
import { PauseMenu } from "./ui/pauseMenu.js";
import { MobileControls } from "./ui/mobileControls.js";
import { buildLevel } from "./systems/levelManager.js";

function normalize(dx, dy) {
  const len = Math.hypot(dx, dy);
  if (len < 0.0001) {
    return { x: 1, y: 0 };
  }
  return { x: dx / len, y: dy / len };
}

function titleCase(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export class Game {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.cfg = CONFIG;
    this.ui = ui;
    this.tileSize = this.cfg.maze.tileSize;

    this.input = new InputManager(canvas);
    this.mobileControls = new MobileControls(this.input, ui.mobileControls, () => this.togglePause());
    this.menu = new PauseMenu(ui.overlay, ui.overlayTitle, ui.overlayText, ui.primaryBtn, ui.secondaryBtn);

    this.level = 1;
    this.now = 0;
    this.state = "playing";
    this.maze = null;
    this.player = null;
    this.enemies = [];
    this.bullets = [];
    this.camera = { x: 0, y: 0 };
    this.viewOffset = { x: 0, y: 0 };
    this.crosshair = { x: this.canvas.width / 2, y: this.canvas.height / 2 };
    this.levelTimeLeftMs = this.cfg.gameplay.levelTimerMs;
    this.nextLevelAt = 0;
    this.explosions = [];
    this.plantedBombs = [];
    this.stats = { score: 0, kills: 0, deaths: 0 };

    this.loop = new Loop((dt, now) => this.update(dt, now), () => this.render());

    this.restart();
  }

  start() {
    this.loop.start();
  }

  restart() {
    this.level = 1;
    this.state = "playing";
    this.bullets = [];
    this.explosions = [];
    this.plantedBombs = [];
    this.stats = { score: 0, kills: 0, deaths: 0 };
    this.loadLevel(1, false);
    this.menu.hide();
    this.updateHud();
  }

  loadLevel(level, keepPlayer) {
    const existing = keepPlayer ? this.player : null;
    const levelData = buildLevel(level, this.cfg, existing);

    this.maze = levelData.maze;
    this.player = levelData.player;
    this.enemies = levelData.enemies;
    this.bullets = [];
    this.plantedBombs = [];
    this.levelTimeLeftMs = this.cfg.gameplay.levelTimerMs;

    if (!keepPlayer) {
      this.player.hp = this.player.maxHp;
      this.player.ammo = this.player.maxAmmo > 0 ? this.cfg.player.startingAmmo : 30;
      this.player.explosives = 3;
    } else {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + this.cfg.gameplay.playerHealOnLevel);
      this.player.ammo = Math.min(this.player.maxAmmo, this.player.ammo + 12);
    }

    this.player.lastShotAt = -Infinity;
    this.player.shieldUntil = this.now + this.cfg.gameplay.spawnShieldMs;
    this.updateCamera(true);
  }

  togglePause() {
    if (this.state === "gameover" || this.state === "victory" || this.state === "transition") {
      return;
    }
    if (this.state === "paused") {
      this.resume();
      return;
    }
    if (this.state === "playing") {
      this.pause();
    }
  }

  pause() {
    this.state = "paused";
    this.menu.show({
      title: "Paused",
      text: "Press resume to continue.",
      primaryLabel: "Resume",
      secondaryLabel: "Level 1",
      onPrimary: () => this.resume(),
      onSecondary: () => this.restart(),
    });
    this.updateHud();
  }

  resume() {
    this.state = "playing";
    this.menu.hide();
    this.updateHud();
  }

  update(dt, now) {
    this.now = now;

    if (this.state === "transition") {
      if (now >= this.nextLevelAt) {
        this.level += 1;
        this.loadLevel(this.level, true);
        this.state = "playing";
      }
      this.updateHud();
      return;
    }

    if (this.input.consumePauseToggle()) {
      this.togglePause();
    }

    if (this.state !== "playing") {
      this.updateHud();
      return;
    }

    const move = this.input.getMoveVector();
    const speed = this.input.isSprinting() ? this.player.sprintSpeed : this.player.speed;
    moveWithWallSlide(this.player, move.x * speed, move.y * speed, dt, this.maze.grid, this.tileSize);
    this.updateCamera(false);
    this.levelTimeLeftMs = Math.max(0, this.levelTimeLeftMs - dt * 1000);

    const aim = this.input.getAimData(
      this.player.x,
      this.player.y,
      this.camera.x,
      this.camera.y,
      this.canvas.width,
      this.canvas.height,
      this.viewOffset.x,
      this.viewOffset.y,
    );
    if (aim.hasAim) {
      this.player.angle = Math.atan2(aim.dy, aim.dx);
    }
    this.crosshair.x = aim.crosshairX;
    this.crosshair.y = aim.crosshairY;

    if (this.input.consumePlantBomb() && this.player.explosives > 0) {
      this.plantBomb();
    }
    if (this.input.consumeArmBomb()) {
      this.armNearestBomb(now);
    }

    updateEnemies(this, dt, now);

    if (this.input.isFiring() && this.player.ammo > 0 && now - this.player.lastShotAt >= this.player.fireCooldownMs) {
      this.spawnBullet(this.player, Math.cos(this.player.angle), Math.sin(this.player.angle), "player", now);
      this.player.lastShotAt = now;
      this.player.ammo -= 1;
    }

    updateBullets(this, dt, now);
    this.updatePickups();
    this.updateExplosions(now);
    this.updateBombs(now);
    this.countEnemyEliminations();

    if (this.levelTimeLeftMs <= 0 && this.state === "playing") {
      this.loseGame("Time up. Start again from Level 1.");
      return;
    }

    if (this.player.hp <= 0) {
      this.player.hp = 0;
      this.loseGame(`You reached level ${this.level}. Start again from Level 1.`);
      return;
    }

    const alive = this.enemies.filter((e) => !e.dead).length;
    if (alive === 0 && this.state === "playing") {
      if (this.level >= this.cfg.gameplay.maxLevel) {
        this.state = "victory";
        this.menu.show({
          title: "Victory",
          text: `Total Score: ${this.stats.score}\nKills: ${this.stats.kills}\nDeaths: ${this.stats.deaths}\nK/D: ${(this.stats.kills / Math.max(1, this.stats.deaths)).toFixed(2)}`,
          primaryLabel: "Start Level 1",
          secondaryLabel: "",
          onPrimary: () => this.restart(),
          onSecondary: null,
          hideSecondary: true,
        });
      } else {
        this.state = "transition";
        this.nextLevelAt = now + this.cfg.gameplay.transitionDelayMs;
        this.stats.score += 300 + Math.floor(this.levelTimeLeftMs / 100);
      }
    }

    this.updateHud();
  }

  spawnBullet(shooter, dirX, dirY, owner, now) {
    const dir = normalize(dirX, dirY);
    const speed = owner === "player" ? shooter.bulletSpeed : shooter.bulletSpeed;
    const damage = owner === "player" ? shooter.bulletDamage : shooter.bulletDamage;
    const spawnDist = shooter.radius + 9;
    if (typeof shooter.shotSide !== "number") {
      shooter.shotSide = 1;
    }
    const sideOffset = (owner === "player" ? 6 : 4) * shooter.shotSide;
    shooter.shotSide *= -1;
    const perpX = -dir.y;
    const perpY = dir.x;

    this.bullets.push(
      new Bullet({
        x: shooter.x + dir.x * spawnDist + perpX * sideOffset,
        y: shooter.y + dir.y * spawnDist + perpY * sideOffset,
        vx: dir.x * speed,
        vy: dir.y * speed,
        radius: this.cfg.bullets.radius,
        damage,
        owner,
        bornAt: now,
        lifeMs: this.cfg.bullets.lifeMs,
      }),
    );
  }

  updateHud() {
    updateHud(this, {
      level: this.ui.levelLabel,
      enemies: this.ui.enemiesLabel,
      hp: this.ui.hpLabel,
      ammo: this.ui.ammoLabel,
      explosive: this.ui.explosiveLabel,
      kd: this.ui.kdLabel,
      score: this.ui.scoreLabel,
      timer: this.ui.timerLabel,
      status: this.ui.statusLabel,
    });
    this.ui.statusLabel.textContent = titleCase(this.state);
  }

  updatePickups() {
    if (!this.maze.pickups) {
      return;
    }
    for (const item of this.maze.pickups) {
      if (item.collected) {
        continue;
      }
      const dx = this.player.x - item.x;
      const dy = this.player.y - item.y;
      const range = this.player.radius + item.radius;
      if (dx * dx + dy * dy > range * range) {
        continue;
      }
      item.collected = true;
      if (item.type === "health") {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + this.cfg.pickups.healthValue);
      } else if (item.type === "ammo") {
        this.player.ammo = Math.min(this.player.maxAmmo, this.player.ammo + this.cfg.pickups.ammoValue);
      } else if (item.type === "explosive") {
        this.player.explosives += this.cfg.pickups.explosiveValue;
      }
    }
  }

  updateExplosions(now) {
    this.explosions = this.explosions.filter((e) => now < e.endsAt);
  }

  loseGame(text) {
    this.state = "gameover";
    this.stats.deaths += 1;
    this.menu.show({
      title: "Game Over",
      text: `${text}\nScore: ${this.stats.score}\nKills: ${this.stats.kills}\nDeaths: ${this.stats.deaths}\nK/D: ${(this.stats.kills / Math.max(1, this.stats.deaths)).toFixed(2)}`,
      primaryLabel: "Start Level 1",
      secondaryLabel: "",
      onPrimary: () => this.restart(),
      onSecondary: null,
      hideSecondary: true,
    });
  }

  plantBomb() {
    this.player.explosives -= 1;
    this.plantedBombs.push({
      x: this.player.x,
      y: this.player.y,
      armed: false,
      detonateAt: 0,
      blastTiles: 1,
    });
  }

  armNearestBomb(now) {
    if (this.plantedBombs.length === 0) {
      return;
    }
    let best = null;
    let bestDist = Infinity;
    for (const bomb of this.plantedBombs) {
      if (bomb.armed) {
        continue;
      }
      const d = Math.hypot(this.player.x - bomb.x, this.player.y - bomb.y);
      if (d < bestDist) {
        bestDist = d;
        best = bomb;
      }
    }
    if (!best) {
      return;
    }
    best.armed = true;
    best.detonateAt = now + this.cfg.gameplay.bombArmMs;
  }

  updateBombs(now) {
    const alive = [];
    for (const bomb of this.plantedBombs) {
      if (!bomb.armed || now < bomb.detonateAt) {
        alive.push(bomb);
        continue;
      }

      const tileSpan = this.tileSize * (bomb.blastTiles + 0.5);
      for (const enemy of this.enemies) {
        if (enemy.dead) {
          continue;
        }
        const dx = Math.abs(enemy.x - bomb.x);
        const dy = Math.abs(enemy.y - bomb.y);
        if (dx <= tileSpan && dy <= tileSpan) {
          enemy.dead = true;
          enemy.hp = 0;
        }
      }

      this.explosions.push({ x: bomb.x, y: bomb.y, endsAt: now + 360 });
    }
    this.plantedBombs = alive;
  }

  countEnemyEliminations() {
    for (const enemy of this.enemies) {
      if (!enemy.dead || enemy.scored) {
        continue;
      }
      enemy.scored = true;
      this.stats.kills += 1;
      this.stats.score += 100;
    }
  }

  updateCamera(forceSnap) {
    const maxX = Math.max(0, this.maze.width - this.canvas.width);
    const maxY = Math.max(0, this.maze.height - this.canvas.height);
    this.viewOffset.x = maxX === 0 ? (this.canvas.width - this.maze.width) * 0.5 : 0;
    this.viewOffset.y = maxY === 0 ? (this.canvas.height - this.maze.height) * 0.5 : 0;

    const targetX = Math.max(0, Math.min(maxX, this.player.x + this.viewOffset.x - this.canvas.width / 2));
    const targetY = Math.max(0, Math.min(maxY, this.player.y + this.viewOffset.y - this.canvas.height / 2));

    if (forceSnap) {
      this.camera.x = targetX;
      this.camera.y = targetY;
      return;
    }

    this.camera.x += (targetX - this.camera.x) * 0.14;
    this.camera.y += (targetY - this.camera.y) * 0.14;
  }

  render() {
    renderGame(this.ctx, this);
  }
}
