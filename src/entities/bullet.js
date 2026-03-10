export class Bullet {
  constructor({ x, y, vx, vy, radius, damage, owner, bornAt, lifeMs }) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = radius;
    this.damage = damage;
    this.owner = owner;
    this.bornAt = bornAt;
    this.lifeMs = lifeMs;
    this.dead = false;
  }
}