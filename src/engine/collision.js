export function isWallCell(grid, tx, ty) {
  if (ty < 0 || ty >= grid.length || tx < 0 || tx >= grid[0].length) {
    return true;
  }
  return grid[ty][tx] === 1;
}

export function worldToTile(x, y, tileSize) {
  return {
    tx: Math.floor(x / tileSize),
    ty: Math.floor(y / tileSize),
  };
}

export function collidesCircleWithWalls(x, y, r, grid, tileSize) {
  const minTx = Math.floor((x - r) / tileSize);
  const maxTx = Math.floor((x + r) / tileSize);
  const minTy = Math.floor((y - r) / tileSize);
  const maxTy = Math.floor((y + r) / tileSize);

  for (let ty = minTy; ty <= maxTy; ty += 1) {
    for (let tx = minTx; tx <= maxTx; tx += 1) {
      if (!isWallCell(grid, tx, ty)) {
        continue;
      }

      const left = tx * tileSize;
      const top = ty * tileSize;
      const nearestX = Math.max(left, Math.min(x, left + tileSize));
      const nearestY = Math.max(top, Math.min(y, top + tileSize));
      const dx = x - nearestX;
      const dy = y - nearestY;
      if (dx * dx + dy * dy < r * r) {
        return true;
      }
    }
  }

  return false;
}

export function moveWithWallSlide(entity, vx, vy, dt, grid, tileSize) {
  const nextX = entity.x + vx * dt;
  const nextY = entity.y + vy * dt;

  if (!collidesCircleWithWalls(nextX, entity.y, entity.radius, grid, tileSize)) {
    entity.x = nextX;
  }
  if (!collidesCircleWithWalls(entity.x, nextY, entity.radius, grid, tileSize)) {
    entity.y = nextY;
  }
}

export function hasLineOfSight(x1, y1, x2, y2, grid, tileSize) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const distance = Math.hypot(dx, dy);
  const step = 8;
  const steps = Math.max(1, Math.ceil(distance / step));

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = x1 + dx * t;
    const y = y1 + dy * t;
    const tx = Math.floor(x / tileSize);
    const ty = Math.floor(y / tileSize);
    if (isWallCell(grid, tx, ty)) {
      return false;
    }
  }

  return true;
}

export function circlesOverlap(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const minDist = a.radius + b.radius;
  return dx * dx + dy * dy <= minDist * minDist;
}