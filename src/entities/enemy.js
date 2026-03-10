export class Enemy {
  constructor(x, y, cfg, level) {
    this.x = x;
    this.y = y;
    this.radius = cfg.radius;
    this.maxHp = cfg.hp;
    this.hp = cfg.hp;
    this.speed = cfg.baseSpeed + level * cfg.speedPerLevel;
    this.viewRange = cfg.viewRange;
    this.attackRange = cfg.attackRange;
    this.bulletSpeed = cfg.bulletSpeed;
    this.bulletDamage = cfg.bulletDamage;
    this.fireCooldownMs = Math.max(cfg.minFireCooldownMs, cfg.fireCooldownMs - level * cfg.fireCooldownStepMs);
    this.reactionMs = Math.max(70, cfg.reactionMs - level * 12);
    this.lastShotAt = -Infinity;
    this.state = "patrol";
    this.angle = Math.random() * Math.PI * 2;
    this.lastSeenPlayerAt = -Infinity;
    this.lastKnownPlayer = null;
    this.path = [];
    this.pathIndex = 0;
    this.nextRepathAt = 0;
    this.nextPatrolPickAt = 0;
    this.patrolTarget = null;
    this.dead = false;
  }
}