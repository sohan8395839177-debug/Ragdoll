import * as THREE from 'three';
import { GRAVITY, RagdollBody } from './physics';
import { ENEMY_THEMES, RagdollVisual } from './character';
import { ArrowType, EnemySpawnDef, EnemyType, PlatformDef } from './types';

interface EnemyStats {
  hp: number;
  damage: number;
  armor: number;
  speed: number;
  fireInterval: number;
  accuracySpread: number;
  arrowSpeed: number;
  dodgeChance: number;
  scoreValue: number;
  coinValue: number;
  arrowType: ArrowType;
  label: string;
}

export const ENEMY_STATS: Record<EnemyType, EnemyStats> = {
  [EnemyType.BASIC]: {
    hp: 60,
    damage: 11,
    armor: 0,
    speed: 2.6,
    fireInterval: 2.8,
    accuracySpread: 0.14,
    arrowSpeed: 24,
    dodgeChance: 0.08,
    scoreValue: 100,
    coinValue: 15,
    arrowType: ArrowType.NORMAL,
    label: 'Archer',
  },
  [EnemyType.FAST]: {
    hp: 48,
    damage: 9,
    armor: 0,
    speed: 5.2,
    fireInterval: 1.85,
    accuracySpread: 0.12,
    arrowSpeed: 28,
    dodgeChance: 0.42,
    scoreValue: 140,
    coinValue: 22,
    arrowType: ArrowType.NORMAL,
    label: 'Swift Scout',
  },
  [EnemyType.ARMORED]: {
    hp: 115,
    damage: 14,
    armor: 32,
    speed: 2.4,
    fireInterval: 2.6,
    accuracySpread: 0.11,
    arrowSpeed: 26,
    dodgeChance: 0.15,
    scoreValue: 185,
    coinValue: 28,
    arrowType: ArrowType.NORMAL,
    label: 'Armored Guard',
  },
  [EnemyType.HEAVY]: {
    hp: 175,
    damage: 20,
    armor: 42,
    speed: 1.8,
    fireInterval: 3.1,
    accuracySpread: 0.1,
    arrowSpeed: 25,
    dodgeChance: 0.08,
    scoreValue: 240,
    coinValue: 38,
    arrowType: ArrowType.NORMAL,
    label: 'Heavy Brute',
  },
  [EnemyType.EXPLOSIVE]: {
    hp: 78,
    damage: 15,
    armor: 12,
    speed: 3.2,
    fireInterval: 3.3,
    accuracySpread: 0.12,
    arrowSpeed: 24,
    dodgeChance: 0.25,
    scoreValue: 220,
    coinValue: 35,
    arrowType: ArrowType.EXPLOSIVE,
    label: 'Pyre Bomber',
  },
  [EnemyType.ELITE]: {
    hp: 130,
    damage: 17,
    armor: 26,
    speed: 4.5,
    fireInterval: 2.0,
    accuracySpread: 0.055,
    arrowSpeed: 31,
    dodgeChance: 0.55,
    scoreValue: 300,
    coinValue: 48,
    arrowType: ArrowType.FIRE,
    label: 'Elite Marksman',
  },
  [EnemyType.BOSS]: {
    hp: 480,
    damage: 24,
    armor: 30,
    speed: 2.8,
    fireInterval: 2.35,
    accuracySpread: 0.06,
    arrowSpeed: 29,
    dodgeChance: 0.28,
    scoreValue: 1200,
    coinValue: 250,
    arrowType: ArrowType.EXPLOSIVE,
    label: 'Titan Boss',
  },
};

export interface EnemyShotEvent {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  arrowType: ArrowType;
  isBoss: boolean;
}

/**
 * Solves low-arc ballistic launch angle to hit target (tx, ty) from (sx, sy) with launch speed v.
 */
function solveBallisticAngle(sx: number, sy: number, tx: number, ty: number, speed: number): number {
  const dx = tx - sx;
  const dy = ty - sy;
  const g = Math.abs(GRAVITY);
  const absX = Math.max(0.5, Math.abs(dx));
  const v2 = speed * speed;
  const v4 = v2 * v2;
  const disc = v4 - g * (g * absX * absX + 2 * dy * v2);

  let elev: number;
  if (disc < 0) {
    // Target out of flat range: shoot at optimal 42° loft
    elev = 0.73;
  } else {
    const tanTheta = (v2 - Math.sqrt(disc)) / (g * absX);
    elev = Math.atan(tanTheta);
  }
  return dx >= 0 ? elev : Math.PI - elev;
}

let nextEnemyId = 1;

export class EnemyAI {
  public id: number;
  public type: EnemyType;
  public name: string;
  public stats: EnemyStats;
  public body: RagdollBody;
  public visual: RagdollVisual;
  public homePlatformIndex: number;

  public hp: number;
  public maxHp: number;
  public alive = true;
  public countedDead = false;
  public deathTimer = 0;

  public hitFlash = 0;
  public burnTimer = 0;
  public poisonTimer = 0;
  public freezeTimer = 0;
  public shockTimer = 0;
  public bossPhase = 1;
  public isDragonBoss = false;
  private pendingPhaseChange = false;

  private fireTimer: number;
  private drawTimer = 0;
  private isDrawing = false;
  private strafeDir = Math.random() > 0.5 ? 1 : -1;
  private strafeTimer = 1 + Math.random() * 2;
  private dodgeCooldown = 0;
  private dotAccum = 0;

  constructor(def: EnemySpawnDef, shadowTex: THREE.CanvasTexture) {
    this.id = nextEnemyId++;
    this.type = def.type;
    this.stats = ENEMY_STATS[def.type];
    this.name = def.name || this.stats.label;
    this.homePlatformIndex = def.platformIndex;

    const theme = ENEMY_THEMES[def.type];
    this.body = new RagdollBody(def.x, def.y, theme.scale, -1);
    this.visual = new RagdollVisual(theme, shadowTex);
    this.visual.setBowArrowType(this.stats.arrowType);

    this.isDragonBoss = Boolean(def.isDragonBoss);
    this.hp = def.hpOverride ?? this.stats.hp;
    this.maxHp = def.hpOverride ?? this.stats.hp;
    this.fireTimer = 1.2 + Math.random() * 1.4 + (def.delay ?? 0);
  }

  public takeDamage(rawDamage: number, hitZoneMult: number, armorPierce = 0): { dmg: number; killed: boolean } {
    if (!this.alive) return { dmg: 0, killed: false };
    const effectiveArmor = Math.max(0, this.stats.armor - armorPierce);
    const mitigation = Math.max(0.35, 1 - effectiveArmor / 100);
    const dmg = Math.max(4, Math.round(rawDamage * hitZoneMult * mitigation));
    this.hp = Math.max(0, this.hp - dmg);
    this.hitFlash = 0.2;

    if (this.type === EnemyType.BOSS) {
      const ratio = this.hp / Math.max(1, this.maxHp);
      if (ratio <= 0.34 && this.bossPhase < 3) {
        this.bossPhase = 3;
        this.pendingPhaseChange = true;
      } else if (ratio <= 0.68 && this.bossPhase < 2) {
        this.bossPhase = 2;
        this.pendingPhaseChange = true;
      }
    }

    const killed = this.hp <= 0;
    if (killed) {
      this.alive = false;
    }
    return { dmg, killed };
  }

  public alertIncomingArrow(arrowX: number, arrowY: number, arrowVx: number): void {
    if (!this.alive || this.dodgeCooldown > 0 || !this.body.grounded) return;
    const me = this.body.getCenterPosition();
    const dx = me.x - arrowX;
    // Arrow traveling toward me and within dodge distance
    if (Math.sign(arrowVx) === Math.sign(dx) && Math.abs(dx) < 8.5 && Math.abs(arrowY - me.y) < 2.6) {
      if (Math.random() < this.stats.dodgeChance) {
        this.body.jump(this.type === EnemyType.BOSS ? 12 : 13.5);
        this.dodgeCooldown = 1.6;
      }
    }
  }

  public update(
    dt: number,
    platforms: PlatformDef[],
    playerPos: { x: number; y: number },
    allowAttack: boolean
  ): { shots: EnemyShotEvent[]; dotDamage: number; fellOff: boolean; phaseChanged: boolean } {
    const shots: EnemyShotEvent[] = [];
    let dotDamage = 0;
    const phaseChanged = this.pendingPhaseChange;
    this.pendingPhaseChange = false;

    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.dodgeCooldown > 0) this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);

    // Status effects
    if (this.alive) {
      if (this.shockTimer > 0) {
        this.shockTimer = Math.max(0, this.shockTimer - dt);
      }
      if (this.freezeTimer > 0) {
        this.freezeTimer = Math.max(0, this.freezeTimer - dt);
        this.body.frozenFactor = 0.36;
      } else {
        this.body.frozenFactor = this.shockTimer > 0 ? 0.62 : 1.0;
      }

      this.dotAccum += dt;
      if (this.dotAccum >= 0.45) {
        this.dotAccum = 0;
        if (this.burnTimer > 0) {
          this.burnTimer = Math.max(0, this.burnTimer - 0.45);
          const d = 5;
          this.hp = Math.max(0, this.hp - d);
          dotDamage += d;
          this.hitFlash = 0.08;
        }
        if (this.poisonTimer > 0) {
          this.poisonTimer = Math.max(0, this.poisonTimer - 0.45);
          const d = 4;
          this.hp = Math.max(0, this.hp - d);
          dotDamage += d;
        }
        if (this.hp <= 0) {
          this.alive = false;
          this.body.triggerDeathRagdoll(1, 0.6, 10);
        }
      }
    }

    if (this.alive && !this.body.isRagdoll) {
      const me = this.body.getCenterPosition();
      const dx = playerPos.x - me.x;
      this.body.facing = dx >= 0 ? 1 : -1;

      // Stay on home platform without walking off ledges!
      const home = platforms[this.homePlatformIndex];
      if (home) {
        const margin = 0.85 * this.body.scale;
        const leftEdge = home.x - home.width * 0.5 + margin;
        const rightEdge = home.x + home.width * 0.5 - margin;

        this.strafeTimer -= dt;
        if (this.strafeTimer <= 0) {
          this.strafeTimer = (this.type === EnemyType.FAST ? 0.9 : 1.8) + Math.random() * 1.4;
          this.strafeDir = Math.random() > 0.5 ? 1 : -1;
        }
        if (this.body.rootX <= leftEdge) this.strafeDir = 1;
        if (this.body.rootX >= rightEdge) this.strafeDir = -1;

        this.body.moveInput = this.strafeDir * (this.isDrawing ? 0.35 : 0.85);
      }

      // Ballistic aim calculation
      const baseAngle = solveBallisticAngle(me.x, me.y + 0.35, playerPos.x, playerPos.y + 0.25, this.stats.arrowSpeed);
      this.body.aimAngle = baseAngle;

      // Attack cycle with visible bow draw telegraphing
      if (allowAttack) {
        const bossRate = this.bossPhase === 3 ? 1.8 : this.bossPhase === 2 ? 1.38 : 1.0;
        const rateMult = (this.type === EnemyType.BOSS ? bossRate : 1) * this.body.frozenFactor;
        if (!this.isDrawing) {
          this.fireTimer -= dt * rateMult;
          this.body.drawCharge = Math.max(0, this.body.drawCharge - dt * 4);
          if (this.fireTimer <= 0) {
            this.isDrawing = true;
            this.drawTimer = 0;
            // Boss leaps dramatically during Phase 2 & 3 volleys
            if (this.type === EnemyType.BOSS && this.bossPhase >= 2 && this.body.grounded && Math.random() < 0.45) {
              this.body.jump(12.8);
            }
          }
        } else {
          this.drawTimer += dt * (this.type === EnemyType.FAST ? 1.6 : this.type === EnemyType.BOSS && this.bossPhase === 3 ? 1.45 : 1.1) * this.body.frozenFactor;
          this.body.drawCharge = Math.min(1, this.drawTimer);
          if (this.drawTimer >= 1.0) {
            this.isDrawing = false;
            this.body.drawCharge = 0;
            this.fireTimer = this.stats.fireInterval * (0.82 + Math.random() * 0.36);

            const bow = this.body.getBowOrigin();
            if (this.type === EnemyType.BOSS) {
              // Phase 1: 2 heavy arrows; Phase 2: 3-arrow blast/fire fan; Phase 3: 4-arrow Dragon storm!
              const count = this.bossPhase === 3 ? (this.isDragonBoss ? 5 : 4) : this.bossPhase === 2 ? 3 : 2;
              const dmgBonus = this.bossPhase === 3 ? 1.25 : this.bossPhase === 2 ? 1.12 : 1.0;
              for (let k = 0; k < count; k++) {
                const spreadOffset = (k - (count - 1) / 2) * (this.bossPhase === 3 ? 0.085 : 0.11);
                const ang = baseAngle + spreadOffset + (Math.random() - 0.5) * this.stats.accuracySpread;
                const arrowType =
                  this.isDragonBoss && this.bossPhase === 3
                    ? k === 2
                      ? ArrowType.ELECTRIC
                      : k % 2 === 0
                        ? ArrowType.EXPLOSIVE
                        : ArrowType.FIRE
                    : k % 2 === 0 || this.bossPhase === 3
                      ? ArrowType.EXPLOSIVE
                      : ArrowType.FIRE;
                shots.push({
                  x: bow.x,
                  y: bow.y,
                  vx: Math.cos(ang) * (this.stats.arrowSpeed + this.bossPhase * 1.6),
                  vy: Math.sin(ang) * (this.stats.arrowSpeed + this.bossPhase * 1.6),
                  damage: Math.round(this.stats.damage * dmgBonus),
                  arrowType,
                  isBoss: true,
                });
              }
            } else {
              const ang = baseAngle + (Math.random() - 0.5) * this.stats.accuracySpread;
              shots.push({
                x: bow.x,
                y: bow.y,
                vx: Math.cos(ang) * this.stats.arrowSpeed,
                vy: Math.sin(ang) * this.stats.arrowSpeed,
                damage: this.stats.damage,
                arrowType: this.stats.arrowType,
                isBoss: false,
              });
            }
          }
        }
      }
    } else {
      this.deathTimer += dt;
      this.body.drawCharge = 0;
    }

    this.body.step(dt, platforms, this.stats.speed);

    // Check if enemy got knocked off the arena!
    const fellOff = this.body.fellOutOfWorld;
    if (fellOff && this.alive) {
      this.alive = false;
      this.hp = 0;
    }

    // Contact shadow ground Y
    let groundY = -30;
    const pel = this.body.nodes[0];
    for (const p of platforms) {
      if (pel.x >= p.x - p.width * 0.5 && pel.x <= p.x + p.width * 0.5 && pel.y >= p.y) {
        const top = p.y + p.height * 0.5;
        if (top > groundY) groundY = top;
      }
    }

    this.visual.syncFromRagdoll(this.body, groundY, {
      frozen: this.freezeTimer > 0,
      burning: this.burnTimer > 0,
      poisoned: this.poisonTimer > 0,
      hitFlash: this.shockTimer > 0 && Math.floor(this.shockTimer * 24) % 2 === 0 ? 0.2 : this.hitFlash,
    });

    return { shots, dotDamage, fellOff, phaseChanged };
  }

  public dispose(): void {
    this.visual.dispose();
  }
}
