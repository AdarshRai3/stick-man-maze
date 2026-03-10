import { generateMaze, pickEnemySpawns } from "./mazeGenerator.js";
import { Player } from "../entities/player.js";
import { Enemy } from "../entities/enemy.js";

function getLevelMazeSize(level, cfg) {
  const t = (level - 1) / (cfg.gameplay.maxLevel - 1);
  return Math.round(cfg.maze.minSize + (cfg.maze.maxSize - cfg.maze.minSize) * t);
}

function toOdd(n) {
  return n % 2 === 0 ? n + 1 : n;
}

function isMobileLayout() {
  if (typeof window === "undefined") {
    return false;
  }
  const coarse = window.matchMedia ? window.matchMedia("(pointer: coarse)").matches : false;
  return coarse || window.innerWidth <= 900;
}

export function buildLevel(level, cfg, existingPlayer = null) {
  const t = (level - 1) / (cfg.gameplay.maxLevel - 1);
  const desktopSize = getLevelMazeSize(level, cfg);
  const mobile = isMobileLayout();
  const cols = mobile ? toOdd(Math.round(15 + (27 - 15) * t)) : desktopSize;
  const rows = mobile ? toOdd(Math.round(11 + (17 - 11) * t)) : desktopSize;

  const maze = generateMaze(
    cols,
    rows,
    cfg.maze.tileSize,
    cfg.maze.extraOpeningsBase + level * cfg.maze.extraOpeningsPerLevel,
    cfg.maze.decorDensity,
    level,
  );

  let player;
  if (existingPlayer) {
    player = existingPlayer;
    player.x = maze.playerSpawn.x;
    player.y = maze.playerSpawn.y;
  } else {
    player = new Player(maze.playerSpawn.x, maze.playerSpawn.y, cfg.player);
  }

  const enemyTiles = pickEnemySpawns(maze.floorTiles, maze.playerSpawn, level, 7);
  const enemies = enemyTiles.map((t) => new Enemy((t.tx + 0.5) * cfg.maze.tileSize, (t.ty + 0.5) * cfg.maze.tileSize, cfg.enemy, level));

  return { maze, player, enemies };
}
