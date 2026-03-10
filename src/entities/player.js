export class Player {
  constructor(x, y, cfg) {
    this.x = x;
    this.y = y;
    this.radius = cfg.radius;
    this.maxHp = cfg.maxHp;
    this.hp = cfg.maxHp;
    this.speed = cfg.speed;
    this.sprintSpeed = cfg.sprintSpeed;
    this.fireCooldownMs = cfg.fireCooldownMs;
    this.bulletSpeed = cfg.bulletSpeed;
    this.bulletDamage = cfg.bulletDamage;
    this.lastShotAt = -Infinity;
    this.lastExplosiveAt = -Infinity;
    this.angle = 0;
    this.shieldUntil = 0;
    this.ammo = cfg.startingAmmo;
    this.maxAmmo = cfg.maxAmmo;
    this.explosives = 0;
    this.explosiveDamage = cfg.explosiveDamage;
    this.explosiveRadius = cfg.explosiveRadius;
    this.explosiveCooldownMs = cfg.explosiveCooldownMs;
  }
}
