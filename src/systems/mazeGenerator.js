function randInt(max) {
  return Math.floor(Math.random() * max);
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = randInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateMaze(cols, rows, tileSize, extraOpenings = 16, decorDensity = 0.1, level = 1) {
  const grid = Array.from({ length: rows }, () => Array(cols).fill(1));
  const stack = [{ x: 1, y: 1 }];
  grid[1][1] = 0;

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const dirs = shuffle([
      { dx: 2, dy: 0 },
      { dx: -2, dy: 0 },
      { dx: 0, dy: 2 },
      { dx: 0, dy: -2 },
    ]);

    let carved = false;
    for (const d of dirs) {
      const nx = current.x + d.dx;
      const ny = current.y + d.dy;

      if (nx <= 0 || ny <= 0 || nx >= cols - 1 || ny >= rows - 1) {
        continue;
      }
      if (grid[ny][nx] === 0) {
        continue;
      }

      grid[current.y + d.dy / 2][current.x + d.dx / 2] = 0;
      grid[ny][nx] = 0;
      stack.push({ x: nx, y: ny });
      carved = true;
      break;
    }

    if (!carved) {
      stack.pop();
    }
  }

  for (let i = 0; i < extraOpenings; i += 1) {
    const tx = randInt(cols - 2) + 1;
    const ty = randInt(rows - 2) + 1;
    if ((tx + ty) % 2 === 1) {
      grid[ty][tx] = 0;
    }
  }

  const floorTiles = [];
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      if (grid[y][x] === 0) {
        floorTiles.push({ tx: x, ty: y });
      }
    }
  }

  const playerTile = floorTiles[randInt(floorTiles.length)];
  const props = [];
  const pickups = buildPickups(floorTiles, playerTile, tileSize, level);

  const playerSpawn = {
    x: (playerTile.tx + 0.5) * tileSize,
    y: (playerTile.ty + 0.5) * tileSize,
    tx: playerTile.tx,
    ty: playerTile.ty,
  };

  return {
    grid,
    floorTiles,
    props,
    pickups,
    playerSpawn,
    width: cols * tileSize,
    height: rows * tileSize,
  };
}

function buildPickups(floorTiles, playerTile, tileSize, level) {
  const allowed = floorTiles.filter((t) => Math.abs(t.tx - playerTile.tx) + Math.abs(t.ty - playerTile.ty) >= 3);
  const used = new Set();
  const pickups = [];

  const target = Math.max(3, 2 + Math.floor(level / 2));
  const typePool = ["health", "ammo", "ammo", "explosive"];

  for (let i = 0; i < target && used.size < allowed.length; i += 1) {
    let idx = randInt(allowed.length);
    while (used.has(idx) && used.size < allowed.length) {
      idx = randInt(allowed.length);
    }
    if (used.has(idx)) {
      break;
    }
    used.add(idx);
    const tile = allowed[idx];

    pickups.push({
      type: typePool[randInt(typePool.length)],
      x: (tile.tx + 0.5) * tileSize + (Math.random() - 0.5) * 8,
      y: (tile.ty + 0.5) * tileSize + (Math.random() - 0.5) * 8,
      radius: 11,
      collected: false,
    });
  }

  return pickups;
}

export function pickEnemySpawns(floorTiles, playerTile, count, minManhattan = 8) {
  const candidates = floorTiles.filter((t) => Math.abs(t.tx - playerTile.tx) + Math.abs(t.ty - playerTile.ty) >= minManhattan);
  const pool = candidates.length >= count ? candidates : floorTiles;

  const chosen = [];
  const used = new Set();
  while (chosen.length < count && used.size < pool.length) {
    const idx = randInt(pool.length);
    if (used.has(idx)) {
      continue;
    }
    used.add(idx);
    chosen.push(pool[idx]);
  }

  return chosen;
}
