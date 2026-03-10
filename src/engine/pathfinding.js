import { isWallCell } from "./collision.js";

const KEY_SCALE = 1000;

function toKey(tx, ty) {
  return ty * KEY_SCALE + tx;
}

function fromKey(key) {
  return {
    tx: key % KEY_SCALE,
    ty: Math.floor(key / KEY_SCALE),
  };
}

export function findPath(grid, start, goal, limit = 800) {
  if (isWallCell(grid, start.tx, start.ty) || isWallCell(grid, goal.tx, goal.ty)) {
    return [];
  }

  const q = [];
  const visited = new Set();
  const parent = new Map();
  const startKey = toKey(start.tx, start.ty);
  const goalKey = toKey(goal.tx, goal.ty);

  q.push(startKey);
  visited.add(startKey);

  let head = 0;
  let nodes = 0;
  let found = false;

  while (head < q.length && nodes < limit) {
    const currentKey = q[head++];
    nodes += 1;

    if (currentKey === goalKey) {
      found = true;
      break;
    }

    const { tx, ty } = fromKey(currentKey);
    const neighbors = [
      { tx: tx + 1, ty },
      { tx: tx - 1, ty },
      { tx, ty: ty + 1 },
      { tx, ty: ty - 1 },
    ];

    for (const n of neighbors) {
      if (isWallCell(grid, n.tx, n.ty)) {
        continue;
      }
      const key = toKey(n.tx, n.ty);
      if (visited.has(key)) {
        continue;
      }
      visited.add(key);
      parent.set(key, currentKey);
      q.push(key);
    }
  }

  if (!found) {
    return [];
  }

  const path = [];
  let key = goalKey;
  while (key !== startKey) {
    const p = fromKey(key);
    path.push(p);
    key = parent.get(key);
    if (key == null) {
      return [];
    }
  }

  path.reverse();
  return path;
}