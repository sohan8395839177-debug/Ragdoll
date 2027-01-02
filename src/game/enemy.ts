import * as THREE from 'three';
import { GRAVITY, RagdollBody } from './physics';
import { ENEMY_THEMES, RagdollVisual } from './character';
import { ArrowType, BossVariant, EnemySpawnDef, EnemyType, PlatformDef } from './types';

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

export type BossSpecialKind =
  | 'frost_nova'
  | 'dragon_breath'
  | 'poison_mist'
  | 'laser_sweep'
  | 'lightning_barrage'
  | 'shadow_blink'
  | 'meteor_rain'
  | 'cosmic_nova'
  | 'divine_judgment'
  | 'shockwave_slam';

export const BOSS_SPECIAL_BY_VARIANT: Record<BossVariant, BossSpecialKind> = {
  frost_warlord: 'frost_nova',
  dark_knight: 'shockwave_slam',
  dragon: 'dragon_breath',
  hellfire: 'meteor_rain',
  apocalypse: 'meteor_rain',
  undead_king: 'poison_mist',
  guardian_king: 'lightning_barrage',
  ice_dragon: 'frost_nova',
  combat_robot: 'laser_sweep',
  demon_king: 'meteor_rain',
  twin_titan: 'shockwave_slam',
  sky_emperor: 'lightning_barrage',
  ultimate_emperor: 'divine_judgment',
  spider_king: 'poison_mist',
  bone_emperor: 'poison_mist',
  poison_hydra: 'poison_mist',
  vampire_lord: 'shadow_blink',
  mega_monster: 'shockwave_slam',
  fire_dragon: 'dragon_breath',
  shadow_dragon: 'shadow_blink',
  dragon_lord: 'dragon_breath',
  ancient_dragon_god: 'dragon_breath',
  metal_warrior: 'laser_sweep',
  laser_titan: 'laser_sweep',
  mega_mech: 'laser_sweep',
  alien_commander: 'cosmic_nova',
  ultimate_robot: 'laser_sweep',
  stone_titan: 'shockwave_slam',
  dark_angel: 'shadow_blink',
  chaos_god: 'meteor_rain',
  destroyer_god: 'meteor_rain',
  cosmic_titan: 'cosmic_nova',
  three_headed_dragon: 'dragon_breath',
  shadow_emperor: 'shadow_blink',
  world_eater: 'cosmic_nova',
  war_god: 'lightning_barrage',
  immortal_king: 'divine_judgment',
  dragon_god: 'divine_judgment',
  dark_god_emperor: 'shadow_blink',
  supreme_god: 'divine_judgment',
  shadow_captain: 'shadow_blink',
  fire_dragon_archer: 'dragon_breath',
  ice_warrior_king: 'frost_nova',
  sniper_commander: 'shadow_blink',
  giant_robot_archer: 'laser_sweep',
  dark_knight_commander: 'shockwave_slam',
  three_headed_monster: 'poison_mist',
  arena_destroyer: 'shockwave_slam',
  ultimate_war_commander: 'lightning_barrage',
  dark_dragon_king: 'divine_judgment',
  ultra_shadow_commander: 'shadow_blink',
  thunder_god_warrior: 'lightning_barrage',
  inferno_demon_king: 'meteor_rain',
  cyber_titan: 'laser_sweep',
  immortal_warrior_king: 'divine_judgment',
  colossal_titan_monster: 'shockwave_slam',
  invisible_death_assassin: 'shadow_blink',
  five_kingdoms_supreme_king: 'cosmic_nova',
  destroyer_god_ultra: 'meteor_rain',
  immortal_dark_dragon_god: 'divine_judgment',
  sky_king_emperor: 'lightning_barrage',
  inferno_volcano_titan: 'meteor_rain',
  frost_dragon_king: 'frost_nova',
  mecha_destruction_overlord: 'laser_sweep',
  immortal_shadow_demon: 'shadow_blink',
  ancient_desert_god: 'shockwave_slam',
  atlantis_sea_destroyer: 'lightning_barrage',
  galaxy_invasion_commander: 'cosmic_nova',
  multiverse_destroyer_god: 'divine_judgment',
  infinity_dark_god_emperor: 'divine_judgment',
};

export interface BossSpecialEvent {
  kind: BossSpecialKind;
  x: number;
  y: number;
  phase: number;
}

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
 * Returns true if a ballistic trajectory intersects any obstacle platform before reaching target X.
 */
function isTrajectoryBlocked(
  sx: number,
  sy: number,
  speed: number,
  angle: number,
  tx: number,
  platforms: PlatformDef[],
  ignorePlatformIndex: number
): boolean {
  const vx = Math.cos(angle) * speed;
  const vy = Math.sin(angle) * speed;
  if (Math.abs(vx) < 0.4) return false;
  const flightT = Math.abs(tx - sx) / Math.abs(vx);
  if (flightT <= 0.12) return false;
  const g = GRAVITY;
  const steps = Math.max(12, Math.min(36, Math.ceil(flightT / 0.045)));
  const maxT = flightT * 0.94;
  for (let i = 1; i <= steps; i++) {
    const t = (i / steps) * maxT;
    const x = sx + vx * t;
    const y = sy + vy * t + 0.5 * g * t * t;
    for (let j = 0; j < platforms.length; j++) {
      if (j === ignorePlatformIndex) continue;
      const p = platforms[j];
      // Skip the platform the target is likely standing right on once we're close to target X
      const halfW = p.width * 0.5 + 0.18;
      const topY = p.y + p.height * 0.5 + 0.24;
      const botY = p.y - p.height * 0.5 - 0.15;
      const targetOnThis = Math.abs(tx - p.x) <= p.width * 0.5 + 0.6;
      if (targetOnThis && Math.abs(x - tx) < 1.2) continue;
      if (x >= p.x - halfW && x <= p.x + halfW && y <= topY && y >= botY) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Solves ballistic launch angle to hit (tx, ty) from (sx, sy) with launch speed v.
 * Automatically picks the high arc or a lofted clearance arc if intermediate platforms block the low shot.
 */
function solveBallisticAngle(
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  speed: number,
  platforms?: PlatformDef[],
  ignorePlatformIndex = -1
): number {
  const dx = tx - sx;
  const dy = ty - sy;
  const g = Math.abs(GRAVITY);
  const absX = Math.max(0.5, Math.abs(dx));
  const v2 = speed * speed;
  const v4 = v2 * v2;
  const disc = v4 - g * (g * absX * absX + 2 * dy * v2);
  const toWorld = (elev: number) => (dx >= 0 ? elev : Math.PI - elev);

  if (disc < 0) {
    // Target out of flat range: pick optimal loft or slightly higher arc if blocked
    const baseLoft = 0.73;
    if (platforms && isTrajectoryBlocked(sx, sy, speed, toWorld(baseLoft), tx, platforms, ignorePlatformIndex)) {
      for (const alt of [0.88, 1.02, 1.15]) {
        const ang = toWorld(alt);
        if (!isTrajectoryBlocked(sx, sy, speed, ang, tx, platforms, ignorePlatformIndex)) {
          return ang;
        }
      }
    }
    return toWorld(baseLoft);
  }

  const sqrtDisc = Math.sqrt(disc);
  const lowElev = Math.atan((v2 - sqrtDisc) / (g * absX));
  const highElev = Math.min(1.28, Math.atan((v2 + sqrtDisc) / (g * absX)));
  const lowAngle = toWorld(lowElev);

  if (!platforms || !isTrajectoryBlocked(sx, sy, speed, lowAngle, tx, platforms, ignorePlatformIndex)) {
    return lowAngle;
  }

  // Low flat shot hits a platform in between: try the exact high arc first
  const highAngle = toWorld(highElev);
  if (!isTrajectoryBlocked(sx, sy, speed, highAngle, tx, platforms, ignorePlatformIndex)) {
    return highAngle;
  }

  // Fallback lofted clearance sweep so archers never repeatedly shoot into walls/ledges
  for (const alt of [Math.max(lowElev + 0.18, 0.58), 0.75, 0.92, 1.08, 1.22]) {
    if (alt >= 1.32) continue;
    const ang = toWorld(alt);
    if (!isTrajectoryBlocked(sx, sy, speed, ang, tx, platforms, ignorePlatformIndex)) {
      return ang;
    }
  }
  return highAngle;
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
  public bossVariant: BossVariant = 'dark_knight';
  public aggression = 1.0;
  public multiShot = 1;
  public arrowOverride: ArrowType | null = null;
  public shieldActive = false;
  public invulnerable = false;
  public isFlying = false;
  public hasPermanentShield = false;
  public fireStyle: 'standard' | 'sniper' | 'burst' | 'heavy_lob' = 'standard';
  public role: 'standard' | 'healer' | 'protector' | 'sniper' | 'rusher' | 'assassin' = 'standard';
  public fireResist = false;
  public canRegen = false;
  public canBlock = false;
  public canStealth = false;
  public canTeleport = false;
  public stealthed = false;
  private stealthCycle = Math.random() * 6.0;
  private stealthAlpha = 1.0;
  private teleportCooldown = 4.2 + Math.random() * 2.5;
  private pendingTeleportBurst = false;
  private roleCooldown = 3.2 + Math.random() * 2.0;
  private pendingHealPulse = false;
  private pendingProtectPulse = false;
  private blockCooldown = 0;
  private hoverBaseY = 0;
  private hoverPhase = Math.random() * Math.PI * 2;
  private hoverCenterX = 0;
  private hoverMinX = -4;
  private hoverMaxX = 18;
  public bossShieldTimer = 0;
  private bossShieldCooldown = 8.0;
  private bossAttackPattern = 0;
  private summonTriggered = false;
  private slamCooldown = 7.5;
  private specialCooldown = 5.4;
  private entranceTimer = 0;
  private pendingPhaseChange = false;
  private pendingSummon = false;
  private pendingSummonKind: 'undead' | 'demon' | 'imperial' | 'apocalypse' | null = null;
  private pendingGroundSlam = false;
  private pendingSpecial: BossSpecialEvent | null = null;
  private prevPlayerX = 0;
  private hasPrevPlayer = false;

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

    const baseTheme = ENEMY_THEMES[def.type];
    const theme =
      def.armorColorOverride !== undefined ||
      def.accentColorOverride !== undefined ||
      def.capeColorOverride !== undefined ||
      def.eyeColorOverride !== undefined
        ? {
            ...baseTheme,
            armorColor: def.armorColorOverride ?? baseTheme.armorColor,
            accentColor: def.accentColorOverride ?? baseTheme.accentColor,
            capeColor: def.capeColorOverride ?? baseTheme.capeColor,
            emissiveEye: def.eyeColorOverride ?? baseTheme.emissiveEye,
            bowTrimColor: def.accentColorOverride ?? baseTheme.bowTrimColor,
          }
        : baseTheme;
    const scale = def.scaleOverride ?? theme.scale;
    this.body = new RagdollBody(def.x, def.y, scale, -1);
    this.visual = new RagdollVisual(theme, shadowTex, scale);
    this.arrowOverride = def.arrowOverride ?? null;
    this.visual.setBowArrowType(this.arrowOverride ?? this.stats.arrowType);

    this.isDragonBoss = Boolean(def.isDragonBoss);
    this.bossVariant = def.bossVariant ?? (this.isDragonBoss ? 'dragon' : 'dark_knight');
    this.aggression = def.aggression ?? 1.0;
    this.multiShot = def.multiShot ?? 1;
    this.isFlying = Boolean(def.isFlying);
    this.fireStyle = def.fireStyle ?? 'standard';
    this.role = def.role ?? 'standard';
    this.fireResist = Boolean(def.fireResist);
    this.canRegen = Boolean(def.canRegen);
    this.canBlock = Boolean(def.canBlock);
    this.canStealth = Boolean(def.canStealth);
    this.canTeleport = Boolean(def.canTeleport);
    if (def.hasShield) {
      this.hasPermanentShield = true;
      this.shieldActive = true;
    }
    if (this.isFlying) {
      this.hoverBaseY = def.y + 1.1;
      this.hoverCenterX = def.x;
      this.hoverMinX = Math.max(-5.5, def.x - 4.2);
      this.hoverMaxX = Math.min(18.5, def.x + 4.2);
      this.body.rootY = this.hoverBaseY;
      for (const n of this.body.nodes) {
        n.y += 1.1;
        n.py += 1.1;
      }
    }
    this.hp = def.hpOverride ?? this.stats.hp;
    this.maxHp = def.hpOverride ?? this.stats.hp;
    this.fireTimer = (0.45 + Math.random() * 0.65 + (def.delay ?? 0)) / Math.max(1, this.aggression * 0.9);

    // Unique boss entrance drop for finale & god/cosmic/dragon-god bosses
    const isGrandEntrance =
      this.bossVariant === 'apocalypse' ||
      this.bossVariant === 'ultimate_emperor' ||
      this.bossVariant === 'ancient_dragon_god' ||
      this.bossVariant === 'ultimate_robot' ||
      this.bossVariant === 'dark_god_emperor' ||
      this.bossVariant === 'world_eater' ||
      this.bossVariant === 'supreme_god' ||
      this.bossVariant === 'chaos_god' ||
      this.bossVariant === 'destroyer_god' ||
      this.bossVariant === 'dragon_god' ||
      this.bossVariant === 'giant_robot_archer' ||
      this.bossVariant === 'ultimate_war_commander' ||
      this.bossVariant === 'dark_dragon_king' ||
      this.bossVariant === 'cyber_titan' ||
      this.bossVariant === 'immortal_warrior_king' ||
      this.bossVariant === 'colossal_titan_monster' ||
      this.bossVariant === 'five_kingdoms_supreme_king' ||
      this.bossVariant === 'destroyer_god_ultra' ||
      this.bossVariant === 'immortal_dark_dragon_god' ||
      this.bossVariant === 'infinity_dark_god_emperor';
    if (isGrandEntrance) {
      this.entranceTimer =
        this.bossVariant === 'infinity_dark_god_emperor'
          ? 2.8
          : this.bossVariant === 'immortal_dark_dragon_god'
            ? 2.6
            : this.bossVariant === 'dark_dragon_king'
            ? 2.4
            : this.bossVariant === 'supreme_god'
              ? 2.2
              : this.bossVariant === 'ultimate_emperor'
                ? 2.0
                : 1.65;
      this.invulnerable = true;
      this.shieldActive = true;
      this.body.rootY += 6.8;
      for (const n of this.body.nodes) {
        n.y += 6.8;
        n.py += 6.8;
      }
    }
  }

  public triggerCounterattack(): void {
    if (!this.alive) return;
    this.fireTimer = Math.min(this.fireTimer, 0.28);
    if (this.body.grounded && !this.isFlying && Math.random() < 0.35 && this.dodgeCooldown <= 0) {
      this.body.jump(12.6);
      this.dodgeCooldown = 1.4;
    }
  }

  public takeDamage(
    rawDamage: number,
    hitZoneMult: number,
    armorPierce = 0
  ): { dmg: number; killed: boolean; blocked: boolean } {
    if (!this.alive) return { dmg: 0, killed: false, blocked: false };
    if (this.invulnerable) {
      this.hitFlash = 0.08;
      return { dmg: 0, killed: false, blocked: true };
    }
    if (this.canBlock && this.blockCooldown <= 0 && armorPierce < 85 && Math.random() < (this.type === EnemyType.BOSS ? 0.14 : 0.18)) {
      this.blockCooldown = this.type === EnemyType.BOSS ? 3.0 : 2.6;
      this.hitFlash = 0.14;
      return { dmg: 0, killed: false, blocked: true };
    }
    const effectiveArmor = Math.max(0, this.stats.armor - armorPierce);
    let mitigation = Math.max(0.35, 1 - effectiveArmor / 100);
    if (this.shieldActive) {
      if (this.type !== EnemyType.BOSS && armorPierce >= 45) {
        this.shieldActive = false;
        this.hasPermanentShield = false;
      } else {
        mitigation *= 0.3; // Defensive shield absorbs 70% damage
      }
    }
    const dmg = Math.max(2, Math.round(rawDamage * hitZoneMult * mitigation));
    this.hp = Math.max(0, this.hp - dmg);
    this.hitFlash = 0.2;

    if (this.type !== EnemyType.BOSS && this.hasPermanentShield && this.hp <= this.maxHp * 0.5) {
      this.shieldActive = false;
      this.hasPermanentShield = false;
    }

    if (this.type === EnemyType.BOSS) {
      const ratio = this.hp / Math.max(1, this.maxHp);
      const isFivePhase =
        this.bossVariant === 'immortal_dark_dragon_god' ||
        this.bossVariant === 'infinity_dark_god_emperor';
      const isFourPhase =
        this.bossVariant === 'ultimate_emperor' ||
        this.bossVariant === 'supreme_god' ||
        this.bossVariant === 'dark_god_emperor' ||
        this.bossVariant === 'world_eater' ||
        this.bossVariant === 'destroyer_god_ultra' ||
        this.bossVariant === 'multiverse_destroyer_god';
      const isSummoner =
        this.bossVariant === 'undead_king' ||
        this.bossVariant === 'demon_king' ||
        this.bossVariant === 'apocalypse' ||
        this.bossVariant === 'spider_king' ||
        this.bossVariant === 'bone_emperor' ||
        this.bossVariant === 'vampire_lord' ||
        this.bossVariant === 'mega_monster' ||
        this.bossVariant === 'alien_commander' ||
        this.bossVariant === 'supreme_god' ||
        this.bossVariant === 'immortal_king' ||
        this.bossVariant === 'dark_knight_commander' ||
        this.bossVariant === 'ultimate_war_commander' ||
        this.bossVariant === 'dark_dragon_king' ||
        this.bossVariant === 'five_kingdoms_supreme_king' ||
        this.bossVariant === 'destroyer_god_ultra' ||
        this.bossVariant === 'immortal_dark_dragon_god' ||
        this.bossVariant === 'multiverse_destroyer_god' ||
        this.bossVariant === 'infinity_dark_god_emperor';
      if (isFivePhase) {
        if (ratio <= 0.2 && this.bossPhase < 5) {
          this.bossPhase = 5;
          this.pendingPhaseChange = true;
          this.invulnerable = true;
          this.shieldActive = true;
          this.bossShieldTimer = 3.5;
          this.slamCooldown = 1.4;
        } else if (ratio <= 0.4 && this.bossPhase < 4) {
          this.bossPhase = 4;
          this.pendingPhaseChange = true;
          this.shieldActive = true;
          this.bossShieldTimer = 2.8;
          this.pendingSummon = true;
          this.pendingSummonKind = 'apocalypse';
        } else if (ratio <= 0.6 && this.bossPhase < 3) {
          this.bossPhase = 3;
          this.pendingPhaseChange = true;
          this.invulnerable = true;
          this.shieldActive = true;
          this.bossShieldTimer = 2.8;
        } else if (ratio <= 0.8 && this.bossPhase < 2) {
          this.bossPhase = 2;
          this.pendingPhaseChange = true;
          this.shieldActive = true;
          this.bossShieldTimer = 2.4;
          if (!this.summonTriggered) {
            this.summonTriggered = true;
            this.pendingSummon = true;
            this.pendingSummonKind = 'demon';
          }
        }
      } else if (isFourPhase) {
        if (ratio <= 0.25 && this.bossPhase < 4) {
          this.bossPhase = 4;
          this.pendingPhaseChange = true;
          this.invulnerable = true;
          this.shieldActive = true;
          this.bossShieldTimer = this.bossVariant === 'supreme_god' || this.bossVariant === 'destroyer_god_ultra' ? 3.8 : 3.4;
          this.slamCooldown = 1.6;
        } else if (ratio <= 0.5 && this.bossPhase < 3) {
          this.bossPhase = 3;
          this.pendingPhaseChange = true;
          if (!this.summonTriggered) {
            this.summonTriggered = true;
            this.pendingSummon = true;
            this.pendingSummonKind =
              this.bossVariant === 'supreme_god' || this.bossVariant === 'world_eater' || this.bossVariant === 'destroyer_god_ultra'
                ? 'apocalypse'
                : this.bossVariant === 'dark_god_emperor'
                  ? 'demon'
                  : 'imperial';
          }
        } else if (ratio <= 0.75 && this.bossPhase < 2) {
          this.bossPhase = 2;
          this.pendingPhaseChange = true;
        }
      } else if (this.bossVariant === 'dark_dragon_king') {
        if (ratio <= 0.33 && this.bossPhase < 3) {
          this.bossPhase = 3;
          this.pendingPhaseChange = true;
          this.invulnerable = true;
          this.shieldActive = true;
          this.bossShieldTimer = 3.4;
          this.slamCooldown = 1.5;
        } else if (ratio <= 0.66 && this.bossPhase < 2) {
          this.bossPhase = 2;
          this.pendingPhaseChange = true;
          this.shieldActive = true;
          this.bossShieldTimer = 2.6;
          if (!this.summonTriggered) {
            this.summonTriggered = true;
            this.pendingSummon = true;
            this.pendingSummonKind = 'apocalypse';
          }
        }
      } else if (ratio <= 0.34 && this.bossPhase < 3) {
        this.bossPhase = 3;
        this.pendingPhaseChange = true;
        if (
          this.bossVariant === 'apocalypse' ||
          this.bossVariant === 'ancient_dragon_god' ||
          this.bossVariant === 'ultimate_robot' ||
          this.bossVariant === 'destroyer_god' ||
          this.bossVariant === 'dragon_god' ||
          this.bossVariant === 'arena_destroyer' ||
          this.bossVariant === 'ultimate_war_commander' ||
          this.bossVariant === 'dark_knight_commander'
        ) {
          this.invulnerable = true;
          this.shieldActive = true;
          this.bossShieldTimer = 3.0;
          this.slamCooldown = 1.9;
        } else if (this.bossVariant === 'demon_king' && !this.summonTriggered) {
          this.summonTriggered = true;
          this.pendingSummon = true;
          this.pendingSummonKind = 'demon';
        }
      } else if (ratio <= 0.67 && this.bossPhase < 2) {
        this.bossPhase = 2;
        this.pendingPhaseChange = true;
        if (isSummoner && !this.summonTriggered) {
          this.summonTriggered = true;
          this.pendingSummon = true;
          this.pendingSummonKind =
            this.bossVariant === 'undead_king' || this.bossVariant === 'bone_emperor' || this.bossVariant === 'spider_king'
              ? 'undead'
              : this.bossVariant === 'demon_king' || this.bossVariant === 'vampire_lord' || this.bossVariant === 'dark_knight_commander'
                ? 'demon'
                : this.bossVariant === 'alien_commander'
                  ? 'imperial'
                  : 'apocalypse';
        }
      }
    }

    const killed = this.hp <= 0;
    if (killed) {
      this.alive = false;
      this.shieldActive = false;
      this.invulnerable = false;
    }
    return { dmg, killed, blocked: false };
  }

  public alertIncomingArrow(arrowX: number, arrowY: number, arrowVx: number): void {
    if (!this.alive || this.dodgeCooldown > 0 || !this.body.grounded) return;
    const me = this.body.getCenterPosition();
    const dx = me.x - arrowX;
    // Arrow traveling toward me and within dodge distance
    if (Math.sign(arrowVx) === Math.sign(dx) && Math.abs(dx) < 9.5 && Math.abs(arrowY - me.y) < 2.8) {
      const dodgeMult = this.aggression > 1.2 ? 1.28 : 1.0;
      if (Math.random() < Math.min(0.75, this.stats.dodgeChance * dodgeMult)) {
        this.body.jump(this.type === EnemyType.BOSS ? 12.6 : 13.8);
        this.dodgeCooldown = this.aggression > 1.2 ? 1.15 : 1.6;
      }
    }
  }

  public update(
    dt: number,
    platforms: PlatformDef[],
    playerPos: { x: number; y: number },
    allowAttack: boolean
  ): {
    shots: EnemyShotEvent[];
    dotDamage: number;
    fellOff: boolean;
    phaseChanged: boolean;
    summonTriggered: boolean;
    summonKind: 'undead' | 'demon' | 'imperial' | 'apocalypse' | null;
    groundSlamTriggered: boolean;
    bossSpecial: BossSpecialEvent | null;
    healPulse: boolean;
    protectPulse: boolean;
    teleportBurst: { x: number; y: number } | null;
  } {
    const shots: EnemyShotEvent[] = [];
    let dotDamage = 0;
    const phaseChanged = this.pendingPhaseChange;
    this.pendingPhaseChange = false;
    const summonTriggered = this.pendingSummon;
    const summonKind = this.pendingSummonKind;
    this.pendingSummon = false;
    this.pendingSummonKind = null;
    const groundSlamTriggered = this.pendingGroundSlam;
    this.pendingGroundSlam = false;
    const bossSpecial = this.pendingSpecial;
    this.pendingSpecial = null;

    const playerVx = this.hasPrevPlayer ? (playerPos.x - this.prevPlayerX) / Math.max(0.016, dt) : 0;
    this.prevPlayerX = playerPos.x;
    this.hasPrevPlayer = true;

    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.dodgeCooldown > 0) this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);

    // Boss entrance countdown
    if (this.entranceTimer > 0) {
      this.entranceTimer = Math.max(0, this.entranceTimer - dt);
      if (this.entranceTimer <= 0) {
        this.invulnerable = false;
        this.shieldActive = false;
        this.pendingGroundSlam = true;
      }
    }

    // Boss shields & slam timers
    if (this.alive && this.type === EnemyType.BOSS && this.entranceTimer <= 0) {
      if (this.bossShieldTimer > 0) {
        this.bossShieldTimer = Math.max(0, this.bossShieldTimer - dt);
        if (this.bossShieldTimer <= 0) {
          this.shieldActive = false;
          this.invulnerable = false;
        }
      } else if (
        this.bossVariant === 'apocalypse' ||
        this.bossVariant === 'ultimate_emperor' ||
        this.bossVariant === 'supreme_god' ||
        this.bossVariant === 'dark_god_emperor' ||
        this.bossVariant === 'world_eater' ||
        this.bossVariant === 'chaos_god' ||
        this.bossVariant === 'destroyer_god' ||
        this.bossVariant === 'dragon_god' ||
        this.bossVariant === 'dark_knight_commander' ||
        this.bossVariant === 'arena_destroyer' ||
        this.bossVariant === 'ultimate_war_commander' ||
        this.bossVariant === 'dark_dragon_king'
      ) {
        this.bossShieldCooldown -= dt;
        if (this.bossShieldCooldown <= 0) {
          if ((this.bossVariant === 'ultimate_emperor' || this.bossVariant === 'supreme_god' || this.bossVariant === 'dark_dragon_king') && this.bossPhase >= 3) {
            this.shieldActive = true;
            this.invulnerable = Math.random() < 0.4;
            this.bossShieldTimer = 2.6;
            this.bossShieldCooldown = 9.0;
          } else if (this.bossPhase === 1) {
            this.shieldActive = true;
            this.invulnerable = false;
            this.bossShieldTimer = 2.6;
            this.bossShieldCooldown = 10.5;
          } else if (this.bossPhase === 3) {
            this.shieldActive = true;
            this.invulnerable = true;
            this.bossShieldTimer = 2.4;
            this.bossShieldCooldown = 11.2;
          } else {
            this.bossShieldCooldown = 9.0;
          }
        }
      }

      const canSlam =
        ((this.bossVariant === 'apocalypse' ||
          this.bossVariant === 'ultimate_emperor' ||
          this.bossVariant === 'supreme_god' ||
          this.bossVariant === 'world_eater' ||
          this.bossVariant === 'dark_god_emperor' ||
          this.bossVariant === 'dark_dragon_king') &&
          this.bossPhase >= 3) ||
        this.bossVariant === 'twin_titan' ||
        this.bossVariant === 'demon_king' ||
        this.bossVariant === 'guardian_king' ||
        this.bossVariant === 'mega_monster' ||
        this.bossVariant === 'ancient_dragon_god' ||
        this.bossVariant === 'stone_titan' ||
        this.bossVariant === 'cosmic_titan' ||
        this.bossVariant === 'war_god' ||
        this.bossVariant === 'arena_destroyer' ||
        this.bossVariant === 'three_headed_monster';
      if (canSlam) {
        this.slamCooldown -= dt;
        if (this.slamCooldown <= 0 && this.body.grounded) {
          this.slamCooldown = this.bossVariant === 'supreme_god' || this.bossVariant === 'dark_dragon_king' ? 5.2 : this.bossVariant === 'ultimate_emperor' ? 5.6 : 6.8;
          this.body.jump(14.0);
          this.pendingGroundSlam = true;
        }
      }

      // Signature unique boss special attack cycle (every boss variant has a real mechanic)
      if (allowAttack) {
        this.specialCooldown -= dt * (this.bossPhase >= 3 ? 1.35 : this.bossPhase === 2 ? 1.15 : 1.0);
        if (this.specialCooldown <= 0) {
          const bc = this.body.getCenterPosition();
          this.pendingSpecial = {
            kind: BOSS_SPECIAL_BY_VARIANT[this.bossVariant],
            x: bc.x,
            y: bc.y,
            phase: this.bossPhase,
          };
          this.specialCooldown = this.bossVariant === 'frost_warlord' ? 7.2 : 5.6 + Math.random() * 2.2;
        }
      }
    }

    // Status effects & L61–70 advanced traits (block cooldown, stealth, healer/protector, regen, fire resist)
    if (this.blockCooldown > 0) this.blockCooldown = Math.max(0, this.blockCooldown - dt);
    if (this.alive) {
      if (this.canStealth) {
        this.stealthCycle += dt;
        const mod = this.stealthCycle % 6.2;
        this.stealthed = mod > 3.6 && !this.isDrawing;
        const targetAlpha = this.stealthed ? 0.18 : 1.0;
        this.stealthAlpha += (targetAlpha - this.stealthAlpha) * Math.min(1, dt * 8);
      } else {
        this.stealthed = false;
        this.stealthAlpha = 1.0;
      }

      if (this.canTeleport && allowAttack && !this.isDrawing) {
        this.teleportCooldown -= dt * (this.type === EnemyType.BOSS ? 1.25 : 1.0);
        if (this.teleportCooldown <= 0 && platforms.length > 1) {
          this.teleportCooldown = this.type === EnemyType.BOSS ? 5.2 + Math.random() * 2.0 : 6.0 + Math.random() * 3.0;
          const targetIdx = 1 + Math.floor(Math.random() * Math.max(1, platforms.length - 1));
          const tp = platforms[Math.min(targetIdx, platforms.length - 1)];
          if (tp) {
            const half = Math.max(0.8, tp.width * 0.5 - 0.8);
            const nx = tp.x + (Math.random() - 0.5) * 2 * half;
            const ny = tp.y + tp.height * 0.5 + (this.isFlying ? 3.8 + Math.random() * 1.4 : 1.05);
            this.body.rootX = nx;
            this.body.rootY = ny;
            this.body.platformIndex = Math.min(targetIdx, platforms.length - 1);
            this.hoverCenterX = nx;
            this.hoverBaseY = ny;
            for (const nd of this.body.nodes) {
              nd.x = nx;
              nd.px = nx;
              nd.y = ny + 1.0;
              nd.py = ny + 1.0;
            }
            this.pendingTeleportBurst = true;
          }
        }
      }

      if (allowAttack && (this.role === 'healer' || this.role === 'protector')) {
        this.roleCooldown -= dt;
        if (this.roleCooldown <= 0) {
          if (this.role === 'healer') {
            this.pendingHealPulse = true;
            this.roleCooldown = 4.6;
          } else {
            this.pendingProtectPulse = true;
            this.roleCooldown = 5.4;
          }
        }
      }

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
        if (this.canRegen && this.hp < this.maxHp) {
          const heal = Math.round(this.maxHp * (this.type === EnemyType.BOSS ? 0.008 : 0.015));
          this.hp = Math.min(this.maxHp, this.hp + Math.max(6, heal));
        }
        if (this.burnTimer > 0) {
          this.burnTimer = Math.max(0, this.burnTimer - 0.45);
          const d = this.fireResist ? 2 : 5;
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

      // Flying drone hovering strafe vs grounded platform strafe
      if (this.isFlying) {
        this.hoverPhase += dt * 2.4;
        this.strafeTimer -= dt;
        if (this.strafeTimer <= 0) {
          this.strafeTimer = 1.2 + Math.random() * 1.4;
          this.strafeDir = Math.random() > 0.5 ? 1 : -1;
        }
        if (this.body.rootX <= this.hoverMinX) this.strafeDir = 1;
        if (this.body.rootX >= this.hoverMaxX) this.strafeDir = -1;
        this.body.moveInput = this.strafeDir * 0.9;
      } else {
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
      }

      // Predictive ballistic aim calculation from bow height, automatically clearing intermediate platforms
      const bowAnchor = this.body.getBowOrigin();
      const leadFactor = this.fireStyle === 'sniper' ? 0.82 : this.aggression > 1.2 ? 0.55 : 0;
      const leadTime = leadFactor > 0 ? Math.min(0.55, Math.abs(dx) / Math.max(18, this.stats.arrowSpeed)) * leadFactor : 0;
      const aimX = playerPos.x + Math.max(-4.0, Math.min(4.0, playerVx * leadTime));
      const rangeDist = Math.abs(aimX - bowAnchor.x);
      const heightDiff = playerPos.y + 0.25 - bowAnchor.y;
      const styleSpeedBonus = this.fireStyle === 'sniper' ? 10 : this.fireStyle === 'heavy_lob' ? -3 : 0;
      const minReachSpeed = Math.sqrt(Math.max(0, Math.abs(GRAVITY) * (rangeDist * 1.06 + Math.max(0, heightDiff))));
      const effectiveSpeed = Math.min(42, Math.max(this.stats.arrowSpeed + styleSpeedBonus, minReachSpeed));
      const baseAngle =
        solveBallisticAngle(
          bowAnchor.x,
          bowAnchor.y,
          aimX,
          playerPos.y + 0.25,
          effectiveSpeed,
          platforms,
          this.isFlying ? -1 : this.homePlatformIndex
        ) + (this.fireStyle === 'heavy_lob' ? 0.08 : 0);
      this.body.aimAngle = baseAngle;

      // Attack cycle with visible bow draw telegraphing
      if (allowAttack && this.entranceTimer <= 0) {
        const isDragonGroup =
          this.bossVariant === 'fire_dragon' ||
          this.bossVariant === 'shadow_dragon' ||
          this.bossVariant === 'dragon_lord' ||
          this.bossVariant === 'ancient_dragon_god' ||
          this.bossVariant === 'three_headed_dragon' ||
          this.bossVariant === 'dragon_god';
        const isRobotGroup =
          this.bossVariant === 'metal_warrior' ||
          this.bossVariant === 'laser_titan' ||
          this.bossVariant === 'mega_mech' ||
          this.bossVariant === 'alien_commander' ||
          this.bossVariant === 'ultimate_robot';
        const isGodGroup =
          this.bossVariant === 'dark_god_emperor' ||
          this.bossVariant === 'world_eater' ||
          this.bossVariant === 'chaos_god' ||
          this.bossVariant === 'destroyer_god' ||
          this.bossVariant === 'war_god' ||
          this.bossVariant === 'immortal_king' ||
          this.bossVariant === 'supreme_god';

        const bossRate =
          this.bossVariant === 'dark_dragon_king'
            ? this.bossPhase === 3 ? 2.65 : this.bossPhase === 2 ? 2.15 : 1.5
            : this.bossVariant === 'supreme_god'
              ? this.bossPhase === 4 ? 2.55 : this.bossPhase === 3 ? 2.15 : this.bossPhase === 2 ? 1.78 : 1.35
              : this.bossVariant === 'ultimate_emperor' || this.bossVariant === 'ultimate_war_commander' || isGodGroup
                ? this.bossPhase === 4 ? 2.38 : this.bossPhase === 3 ? 2.0 : this.bossPhase === 2 ? 1.65 : 1.25
                : this.bossVariant === 'combat_robot' || this.bossVariant === 'giant_robot_archer' || isRobotGroup
                  ? 2.05
                  : this.bossVariant === 'sky_emperor' || this.bossVariant === 'fire_dragon_archer' || isDragonGroup
                    ? this.bossPhase >= 3 ? 2.15 : 1.65
                    : this.bossVariant === 'apocalypse' || this.bossVariant === 'arena_destroyer'
                      ? this.bossPhase === 3 ? 2.15 : this.bossPhase === 2 ? 1.68 : 1.22
                      : this.bossVariant === 'hellfire'
                        ? this.bossPhase === 3 ? 1.98 : this.bossPhase === 2 ? 1.5 : 1.15
                        : this.bossPhase === 3 ? 1.8 : this.bossPhase === 2 ? 1.38 : 1.0;
        const rateMult = (this.type === EnemyType.BOSS ? bossRate : this.aggression) * this.body.frozenFactor;
        if (!this.isDrawing) {
          this.fireTimer -= dt * rateMult;
          this.body.drawCharge = Math.max(0, this.body.drawCharge - dt * 4);
          if (this.fireTimer <= 0) {
            this.isDrawing = true;
            this.drawTimer = 0;
            // Boss leaps dramatically during Phase 2 & 3 volleys
            if (
              this.type === EnemyType.BOSS &&
              this.body.grounded &&
              ((this.bossPhase >= 2 && Math.random() < 0.48) ||
                ((this.bossVariant === 'apocalypse' || this.bossVariant === 'dark_dragon_king' || isDragonGroup || isGodGroup) && Math.random() < 0.38))
            ) {
              this.body.jump(13.2);
            }
            // Aggressive enemies occasionally jump-strafe across their platform
            if (!this.isFlying && this.type !== EnemyType.BOSS && this.aggression >= 1.3 && this.body.grounded && Math.random() < 0.16) {
              this.body.jump(12.2);
            }
          }
        } else {
          const drawRate =
            (this.fireStyle === 'sniper'
              ? 0.85
              : this.fireStyle === 'burst'
                ? 2.0
                : this.type === EnemyType.FAST
                  ? 1.65
                  : this.type === EnemyType.BOSS && this.bossPhase >= 3
                    ? 1.58
                    : 1.12) *
            Math.min(1.35, this.aggression) *
            this.body.frozenFactor;
          this.drawTimer += dt * drawRate;
          this.body.drawCharge = Math.min(1, this.drawTimer);
          if (this.drawTimer >= 1.0) {
            this.isDrawing = false;
            this.body.drawCharge = 0;
            const styleIntervalMult = this.fireStyle === 'burst' ? 0.65 : this.fireStyle === 'sniper' ? 1.18 : 1.0;
            this.fireTimer = this.stats.fireInterval * styleIntervalMult * (0.8 + Math.random() * 0.35);
            this.body.bowRecoil = 1.0;
            this.body.applyImpulse(1, -Math.cos(baseAngle) * 3.5, -Math.sin(baseAngle) * 1.5, 0, 0.22);

            if (this.type === EnemyType.BOSS) {
              this.bossAttackPattern = (this.bossAttackPattern + 1) % 3;
              const dmgBonus = this.bossPhase >= 4 ? 1.42 : this.bossPhase === 3 ? 1.32 : this.bossPhase === 2 ? 1.16 : 1.0;

              let count = 2;
              let spread = 0.11;
              let spdBonus = this.bossPhase * 1.6;
              if (this.bossVariant === 'immortal_dark_dragon_god' || this.bossVariant === 'infinity_dark_god_emperor') {
                count = this.bossPhase >= 5 ? 6 : this.bossPhase >= 3 ? 5 : 4;
                spread = 0.08;
                spdBonus += 5.8;
              } else if (
                this.bossVariant === 'destroyer_god_ultra' ||
                this.bossVariant === 'five_kingdoms_supreme_king' ||
                this.bossVariant === 'multiverse_destroyer_god' ||
                this.bossVariant === 'galaxy_invasion_commander'
              ) {
                count = this.bossPhase >= 4 ? 5 : this.bossPhase >= 2 ? 4 : 3;
                spread = 0.085;
                spdBonus += 5.0;
              } else if (this.bossVariant === 'dark_dragon_king') {
                count = this.bossPhase === 3 ? 5 : this.bossPhase === 2 ? 4 : 3;
                spread = 0.088;
                spdBonus += 4.8;
              } else if (this.bossVariant === 'supreme_god') {
                count = this.bossPhase >= 4 ? 5 : this.bossPhase === 3 ? 4 : this.bossAttackPattern === 0 ? 4 : 3;
                spread = 0.09;
                spdBonus += 4.6;
              } else if (this.bossVariant === 'ultimate_emperor' || this.bossVariant === 'ultimate_war_commander' || isGodGroup) {
                if (this.bossPhase === 1) {
                  count = this.bossAttackPattern === 0 ? 1 : 2;
                  spread = 0.09;
                } else if (this.bossPhase === 2) {
                  count = this.bossAttackPattern === 2 ? 5 : 3;
                  spread = 0.088;
                  spdBonus += 2.6;
                } else if (this.bossPhase === 3) {
                  count = this.bossAttackPattern === 0 ? 4 : 3;
                  spread = 0.095;
                  spdBonus += 3.6;
                } else {
                  count = this.bossAttackPattern === 0 ? 5 : 4;
                  spread = 0.092;
                  spdBonus += 4.8;
                }
              } else if (this.bossVariant === 'apocalypse') {
                if (this.bossPhase === 1) {
                  count = this.bossAttackPattern === 0 ? 1 : 2;
                  spread = 0.095;
                } else if (this.bossPhase === 2) {
                  count = this.bossAttackPattern === 2 ? 4 : 3;
                  spread = 0.1;
                  spdBonus += 2.2;
                } else {
                  count = this.bossAttackPattern === 0 ? 5 : 3;
                  spread = count === 5 ? 0.088 : 0.095;
                  spdBonus += 3.8;
                }
              } else if (this.bossVariant === 'ice_dragon' || isDragonGroup) {
                count = this.bossPhase === 3 ? 5 : 3;
                spread = 0.095;
              } else if (this.bossVariant === 'combat_robot' || isRobotGroup) {
                count = this.bossAttackPattern === 0 ? 3 : 2;
                spread = 0.075;
                spdBonus += 3.4;
              } else if (this.bossVariant === 'sky_emperor') {
                count = this.bossPhase === 3 ? 5 : 4;
                spread = 0.11;
                spdBonus += 3.0;
              } else if (this.bossVariant === 'twin_titan') {
                count = this.bossPhase === 3 ? 3 : 2;
                spread = 0.12;
              } else if (this.bossVariant === 'hellfire') {
                if (this.bossAttackPattern === 0) {
                  count = this.bossPhase === 3 ? 4 : 3;
                  spread = 0.082;
                } else if (this.bossAttackPattern === 1) {
                  count = 2;
                  spread = 0.12;
                  spdBonus += 2.0;
                } else {
                  count = this.bossPhase === 3 ? 5 : 3;
                  spread = 0.105;
                }
              } else {
                count = this.bossPhase === 3 ? (this.isDragonBoss ? 5 : 4) : this.bossPhase === 2 ? 3 : 2;
                spread = this.bossPhase === 3 ? 0.085 : 0.11;
              }

              for (let k = 0; k < count; k++) {
                const spreadOffset = (k - (count - 1) / 2) * spread;
                const ang = baseAngle + spreadOffset + (Math.random() - 0.5) * this.stats.accuracySpread;
                let arrowType: ArrowType = ArrowType.FIRE;
                if (this.bossVariant === 'infinity_dark_god_emperor') {
                  const pool = [ArrowType.INFINITY_GOD, ArrowType.BLACK_HOLE, ArrowType.DIVINE_LASER, ArrowType.ULTIMATE_DRAGON, ArrowType.THUNDER, ArrowType.GLACIER];
                  arrowType = k === Math.floor(count / 2) ? ArrowType.INFINITY_GOD : pool[(k + this.bossPhase + this.bossAttackPattern) % pool.length];
                } else if (this.bossVariant === 'multiverse_destroyer_god') {
                  arrowType = k % 2 === 0 ? ArrowType.BLACK_HOLE : ArrowType.DIVINE_LASER;
                } else if (this.bossVariant === 'galaxy_invasion_commander') {
                  arrowType = k % 2 === 0 ? ArrowType.PLASMA : ArrowType.COSMIC;
                } else if (this.bossVariant === 'atlantis_sea_destroyer') {
                  arrowType = k % 2 === 0 ? ArrowType.AQUA_TRIDENT : ArrowType.ELECTRIC;
                } else if (this.bossVariant === 'ancient_desert_god') {
                  arrowType = k % 2 === 0 ? ArrowType.SANDSTORM : ArrowType.ACID;
                } else if (this.bossVariant === 'immortal_shadow_demon') {
                  arrowType = k % 2 === 0 ? ArrowType.SOUL_REAPER : ArrowType.CURSED;
                } else if (this.bossVariant === 'mecha_destruction_overlord') {
                  arrowType = k % 2 === 0 ? ArrowType.PLASMA : ArrowType.ROCKET;
                } else if (this.bossVariant === 'frost_dragon_king') {
                  arrowType = k % 2 === 0 ? ArrowType.GLACIER : ArrowType.ICE;
                } else if (this.bossVariant === 'inferno_volcano_titan') {
                  arrowType = k % 2 === 0 ? ArrowType.MAGMA : ArrowType.HELLFIRE;
                } else if (this.bossVariant === 'sky_king_emperor') {
                  arrowType = k % 2 === 0 ? ArrowType.WIND_BLADE : ArrowType.THUNDER;
                } else if (this.bossVariant === 'immortal_dark_dragon_god') {
                  arrowType =
                    k === Math.floor(count / 2)
                      ? ArrowType.ULTIMATE_DRAGON
                      : this.bossPhase >= 4
                        ? k % 2 === 0 ? ArrowType.DIVINE_LASER : ArrowType.HELLFIRE
                        : this.bossPhase >= 2
                          ? k % 2 === 0 ? ArrowType.GOLDEN_DRAGON : ArrowType.THUNDER
                          : k % 2 === 0 ? ArrowType.CURSED : ArrowType.ROCKET;
                } else if (this.bossVariant === 'destroyer_god_ultra') {
                  arrowType = k === Math.floor(count / 2) ? ArrowType.DIVINE_LASER : k % 2 === 0 ? ArrowType.HELLFIRE : ArrowType.THUNDER;
                } else if (this.bossVariant === 'five_kingdoms_supreme_king') {
                  const cycle = [ArrowType.DRAGON, ArrowType.ICE, ArrowType.THUNDER, ArrowType.PLASMA, ArrowType.CURSED];
                  arrowType = cycle[(k + this.bossAttackPattern) % cycle.length];
                } else if (this.bossVariant === 'invisible_death_assassin') {
                  arrowType = k % 2 === 0 ? ArrowType.CURSED : ArrowType.SNIPER;
                } else if (this.bossVariant === 'colossal_titan_monster') {
                  arrowType = k % 2 === 0 ? ArrowType.ROCKET : ArrowType.ACID;
                } else if (this.bossVariant === 'immortal_warrior_king') {
                  arrowType = k % 2 === 0 ? ArrowType.GOLDEN_DRAGON : ArrowType.CURSED;
                } else if (this.bossVariant === 'cyber_titan') {
                  arrowType = k % 2 === 0 ? ArrowType.PLASMA : ArrowType.ROCKET;
                } else if (this.bossVariant === 'inferno_demon_king') {
                  arrowType = k % 2 === 0 ? ArrowType.HELLFIRE : ArrowType.BOMB;
                } else if (this.bossVariant === 'thunder_god_warrior') {
                  arrowType = k % 2 === 0 ? ArrowType.THUNDER : ArrowType.ROCKET;
                } else if (this.bossVariant === 'ultra_shadow_commander') {
                  arrowType = k % 2 === 0 ? ArrowType.SNIPER : ArrowType.EXPLOSIVE;
                } else if (this.bossVariant === 'dark_dragon_king') {
                  arrowType =
                    k === Math.floor(count / 2)
                      ? ArrowType.GOLDEN_DRAGON
                      : this.bossPhase === 3
                        ? k % 2 === 0 ? ArrowType.THUNDER : ArrowType.ROCKET
                        : this.bossPhase === 2
                          ? k % 2 === 0 ? ArrowType.DRAGON : ArrowType.THUNDER
                          : k % 2 === 0 ? ArrowType.DRAGON : ArrowType.ICE;
                } else if (this.bossVariant === 'ultimate_war_commander') {
                  arrowType = k === Math.floor(count / 2) ? ArrowType.ROCKET : k % 2 === 0 ? ArrowType.LASER : ArrowType.THUNDER;
                } else if (this.bossVariant === 'arena_destroyer') {
                  arrowType = k % 2 === 0 ? ArrowType.EXPLOSIVE : ArrowType.THUNDER;
                } else if (this.bossVariant === 'three_headed_monster') {
                  arrowType = k % 2 === 0 ? ArrowType.ACID : ArrowType.POISON;
                } else if (this.bossVariant === 'dark_knight_commander') {
                  arrowType = k === 0 ? ArrowType.AXE : k % 2 === 0 ? ArrowType.EXPLOSIVE : ArrowType.POISON;
                } else if (this.bossVariant === 'giant_robot_archer') {
                  arrowType = this.bossAttackPattern === 1 ? ArrowType.ROCKET : ArrowType.LASER;
                } else if (this.bossVariant === 'sniper_commander') {
                  arrowType = k === Math.floor(count / 2) ? ArrowType.SNIPER : ArrowType.PIERCING;
                } else if (this.bossVariant === 'ice_warrior_king') {
                  arrowType = k === Math.floor(count / 2) && this.bossPhase >= 2 ? ArrowType.HEAVY : ArrowType.ICE;
                } else if (this.bossVariant === 'fire_dragon_archer') {
                  arrowType = k === Math.floor(count / 2) ? ArrowType.DRAGON : k % 2 === 0 ? ArrowType.BOMB : ArrowType.EXPLOSIVE;
                } else if (this.bossVariant === 'shadow_captain') {
                  arrowType = k % 2 === 0 ? ArrowType.POISON : ArrowType.FIRE;
                } else if (this.bossVariant === 'supreme_god') {
                  arrowType =
                    k === Math.floor(count / 2)
                      ? ArrowType.GOD
                      : this.bossPhase >= 3
                        ? k % 2 === 0 ? ArrowType.COSMIC : ArrowType.EMPEROR
                        : k % 2 === 0 ? ArrowType.DRAGON : ArrowType.ELECTRIC;
                } else if (isGodGroup) {
                  arrowType =
                    this.bossPhase >= 3 && k === Math.floor(count / 2)
                      ? ArrowType.COSMIC
                      : k % 2 === 0
                        ? ArrowType.SHADOW
                        : ArrowType.ELECTRIC;
                } else if (isRobotGroup) {
                  arrowType = this.bossAttackPattern === 1 ? ArrowType.EXPLOSIVE : ArrowType.LASER;
                } else if (isDragonGroup) {
                  arrowType =
                    this.bossVariant === 'shadow_dragon'
                      ? k % 2 === 0 ? ArrowType.SHADOW : ArrowType.DRAGON
                      : k % 2 === 0 ? ArrowType.DRAGON : ArrowType.FIRE;
                } else if (this.bossVariant === 'ultimate_emperor') {
                  if (this.bossPhase === 1) arrowType = k === 0 ? ArrowType.NORMAL : ArrowType.FIRE;
                  else if (this.bossPhase === 2) arrowType = k % 2 === 0 ? ArrowType.EXPLOSIVE : ArrowType.FIRE;
                  else if (this.bossPhase === 3) arrowType = k % 2 === 0 ? ArrowType.ELECTRIC : ArrowType.HEAVY;
                  else arrowType = k === Math.floor(count / 2) ? ArrowType.EMPEROR : k % 2 === 0 ? ArrowType.EXPLOSIVE : ArrowType.ELECTRIC;
                } else if (this.bossVariant === 'undead_king' || this.bossVariant === 'poison_hydra' || this.bossVariant === 'spider_king' || this.bossVariant === 'bone_emperor') {
                  arrowType = k % 2 === 0 ? ArrowType.POISON : ArrowType.NORMAL;
                } else if (this.bossVariant === 'vampire_lord' || this.bossVariant === 'dark_angel' || this.bossVariant === 'shadow_emperor') {
                  arrowType = k % 2 === 0 ? ArrowType.SHADOW : ArrowType.EXPLOSIVE;
                } else if (this.bossVariant === 'cosmic_titan' || this.bossVariant === 'stone_titan') {
                  arrowType = k % 2 === 0 ? ArrowType.COSMIC : ArrowType.LASER;
                } else if (this.bossVariant === 'guardian_king') {
                  arrowType = k % 2 === 0 ? ArrowType.ELECTRIC : ArrowType.EXPLOSIVE;
                } else if (this.bossVariant === 'frost_warlord') {
                  arrowType = k === Math.floor(count / 2) && this.bossPhase >= 3 ? ArrowType.EXPLOSIVE : ArrowType.ICE;
                } else if (this.bossVariant === 'ice_dragon') {
                  arrowType = k === Math.floor(count / 2) && this.bossPhase >= 2 ? ArrowType.EXPLOSIVE : ArrowType.ICE;
                } else if (this.bossVariant === 'combat_robot') {
                  arrowType = this.bossAttackPattern === 1 ? ArrowType.EXPLOSIVE : ArrowType.ELECTRIC;
                } else if (this.bossVariant === 'demon_king') {
                  arrowType = k % 2 === 0 ? ArrowType.EXPLOSIVE : ArrowType.FIRE;
                } else if (this.bossVariant === 'twin_titan') {
                  arrowType = k === 0 ? ArrowType.HEAVY : ArrowType.EXPLOSIVE;
                } else if (this.bossVariant === 'sky_emperor') {
                  arrowType = k % 2 === 0 ? ArrowType.ELECTRIC : ArrowType.FIRE;
                } else if (this.bossVariant === 'apocalypse') {
                  if (this.bossPhase === 1) {
                    arrowType = k === 0 ? ArrowType.NORMAL : ArrowType.FIRE;
                  } else if (this.bossPhase === 2) {
                    arrowType = k % 2 === 0 ? ArrowType.EXPLOSIVE : ArrowType.FIRE;
                  } else {
                    arrowType =
                      k === Math.floor(count / 2)
                        ? ArrowType.ELECTRIC
                        : k % 2 === 0
                          ? ArrowType.EXPLOSIVE
                          : ArrowType.FIRE;
                  }
                } else if (this.bossVariant === 'hellfire') {
                  arrowType =
                    this.bossAttackPattern === 1
                      ? k === 0
                        ? ArrowType.EXPLOSIVE
                        : ArrowType.HEAVY
                      : k % 2 === 0
                        ? ArrowType.FIRE
                        : ArrowType.EXPLOSIVE;
                } else {
                  arrowType =
                    this.isDragonBoss && this.bossPhase === 3
                      ? k === 2
                        ? ArrowType.ELECTRIC
                        : k % 2 === 0
                          ? ArrowType.EXPLOSIVE
                          : ArrowType.FIRE
                      : k % 2 === 0 || this.bossPhase === 3
                        ? ArrowType.EXPLOSIVE
                        : ArrowType.FIRE;
                }

                const tip = this.body.getBowTipOrigin(ang);
                shots.push({
                  x: tip.x,
                  y: tip.y,
                  vx: Math.cos(ang) * (effectiveSpeed + spdBonus),
                  vy: Math.sin(ang) * (effectiveSpeed + spdBonus),
                  damage: Math.round(this.stats.damage * dmgBonus),
                  arrowType,
                  isBoss: true,
                });
              }
            } else {
              const count = this.fireStyle === 'burst' ? Math.max(2, this.multiShot) : this.multiShot;
              const aType = this.arrowOverride ?? this.stats.arrowType;
              const spreadBase = this.fireStyle === 'sniper' ? 0.015 : 0.085;
              const accuracyMult = this.fireStyle === 'sniper' ? 0.25 : 1.0;
              for (let k = 0; k < count; k++) {
                const spreadOff = count > 1 ? (k - (count - 1) / 2) * spreadBase : 0;
                const ang = baseAngle + spreadOff + (Math.random() - 0.5) * this.stats.accuracySpread * accuracyMult;
                const tip = this.body.getBowTipOrigin(ang);
                shots.push({
                  x: tip.x,
                  y: tip.y,
                  vx: Math.cos(ang) * effectiveSpeed,
                  vy: Math.sin(ang) * effectiveSpeed,
                  damage: count > 1 ? Math.round(this.stats.damage * 0.85) : this.stats.damage,
                  arrowType: aType,
                  isBoss: false,
                });
              }
            }
          }
        }
      }
    } else {
      this.deathTimer += dt;
      this.body.drawCharge = 0;
    }

    const speedBoost = this.type === EnemyType.BOSS && this.bossPhase >= 2 ? (this.bossPhase >= 3 ? 1.55 : 1.32) : 1.0;
    if (this.isFlying && this.alive && !this.body.isRagdoll) {
      const targetY = this.hoverBaseY + Math.sin(this.hoverPhase) * 0.72;
      const dy = targetY - this.body.rootY;
      this.body.rootY += dy * Math.min(1, dt * 8);
      for (const n of this.body.nodes) {
        n.y += dy * Math.min(1, dt * 8);
        n.py = n.y;
      }
      this.body.grounded = false;
      this.body.fellOutOfWorld = false;
    }
    this.body.step(dt, platforms, this.stats.speed * speedBoost * Math.min(1.25, this.aggression));

    // Check if enemy got knocked off the arena!
    const fellOff = this.isFlying && this.alive ? false : this.body.fellOutOfWorld;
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

    // Visual boss phase armor glow
    let bossGlowColor: number | null = null;
    let bossGlowIntensity = 0;
    if (this.type === EnemyType.BOSS && this.alive) {
      if (this.bossVariant === 'immortal_dark_dragon_god') {
        bossGlowColor = this.bossPhase >= 5 ? 0xffd700 : this.bossPhase >= 3 ? 0xff2d55 : 0xa855f7;
        bossGlowIntensity = this.bossPhase >= 5 ? 1.3 : this.bossPhase >= 3 ? 0.95 : 0.58;
      } else if (this.bossVariant === 'dark_dragon_king' || this.bossVariant === 'destroyer_god_ultra') {
        bossGlowColor = this.bossPhase >= 3 ? 0xffd700 : this.bossPhase === 2 ? 0xff2d2d : 0xa855f7;
        bossGlowIntensity = this.bossPhase >= 3 ? 1.15 : this.bossPhase === 2 ? 0.88 : 0.5;
      } else if (this.bossVariant === 'supreme_god' || this.bossVariant === 'dragon_god' || this.bossVariant === 'war_god' || this.bossVariant === 'arena_destroyer' || this.bossVariant === 'immortal_warrior_king' || this.bossVariant === 'five_kingdoms_supreme_king') {
        bossGlowColor = this.bossPhase >= 4 ? 0xfef08a : this.bossPhase === 3 ? 0xffd700 : 0xf59e0b;
        bossGlowIntensity = this.bossPhase >= 4 ? 1.05 : this.bossPhase === 3 ? 0.78 : 0.45;
      } else if (this.bossVariant === 'ultimate_emperor' || this.bossVariant === 'immortal_king' || this.bossVariant === 'ultimate_war_commander') {
        bossGlowColor = this.bossPhase >= 4 ? 0xff2d2d : this.bossPhase === 3 ? 0xffd700 : this.bossPhase === 2 ? 0xf59e0b : 0xb45309;
        bossGlowIntensity = this.bossPhase >= 4 ? 0.95 : this.bossPhase === 3 ? 0.72 : this.bossPhase === 2 ? 0.48 : 0.25;
      } else if (this.bossVariant === 'undead_king' || this.bossVariant === 'spider_king' || this.bossVariant === 'poison_hydra' || this.bossVariant === 'three_headed_monster' || this.bossVariant === 'colossal_titan_monster') {
        bossGlowColor = this.bossVariant === 'three_headed_monster' || this.bossVariant === 'colossal_titan_monster' ? 0xa3e635 : 0x4ade80;
        bossGlowIntensity = this.bossPhase >= 2 ? 0.65 : 0.3;
      } else if (this.bossVariant === 'ice_dragon' || this.bossVariant === 'frost_warlord' || this.bossVariant === 'ice_warrior_king' || this.bossVariant === 'cosmic_titan' || this.bossVariant === 'thunder_god_warrior') {
        bossGlowColor = this.bossVariant === 'thunder_god_warrior' ? 0xfde047 : 0x38bdf8;
        bossGlowIntensity = this.bossPhase >= 2 ? 0.72 : 0.35;
      } else if (this.bossVariant === 'combat_robot' || this.bossVariant === 'giant_robot_archer' || this.bossVariant === 'cyber_titan' || this.bossVariant === 'metal_warrior' || this.bossVariant === 'laser_titan' || this.bossVariant === 'mega_mech' || this.bossVariant === 'alien_commander' || this.bossVariant === 'ultimate_robot') {
        bossGlowColor = this.bossPhase >= 2 ? 0xf43f5e : 0x22d3ee;
        bossGlowIntensity = this.bossPhase >= 2 ? 0.75 : 0.38;
      } else if (this.bossVariant === 'shadow_dragon' || this.bossVariant === 'shadow_captain' || this.bossVariant === 'ultra_shadow_commander' || this.bossVariant === 'invisible_death_assassin' || this.bossVariant === 'dark_angel' || this.bossVariant === 'shadow_emperor' || this.bossVariant === 'dark_god_emperor' || this.bossVariant === 'world_eater' || this.bossVariant === 'vampire_lord') {
        bossGlowColor = this.bossPhase >= 3 ? 0xf472b6 : 0xa855f7;
        bossGlowIntensity = this.bossPhase >= 2 ? 0.8 : 0.4;
      } else if (this.bossVariant === 'sky_emperor') {
        bossGlowColor = this.bossPhase >= 3 ? 0xfde047 : 0x818cf8;
        bossGlowIntensity = this.bossPhase >= 2 ? 0.75 : 0.35;
      } else if (this.bossVariant === 'apocalypse' || this.bossVariant === 'chaos_god' || this.bossVariant === 'destroyer_god' || this.bossVariant === 'dark_knight_commander' || this.bossVariant === 'sniper_commander') {
        bossGlowColor = this.bossPhase === 3 ? 0xe879f9 : this.bossPhase === 2 ? 0xff4d1a : 0xe11d48;
        bossGlowIntensity = this.bossPhase === 3 ? 0.85 : this.bossPhase === 2 ? 0.55 : 0.28;
      } else if (this.bossVariant === 'hellfire' || this.bossVariant === 'demon_king' || this.bossVariant === 'inferno_demon_king' || this.bossVariant === 'fire_dragon' || this.bossVariant === 'fire_dragon_archer' || this.bossVariant === 'dragon_lord' || this.bossVariant === 'ancient_dragon_god' || this.bossVariant === 'three_headed_dragon') {
        bossGlowColor = this.bossPhase === 3 ? 0xffb347 : this.bossPhase === 2 ? 0xff4500 : 0x9a3412;
        bossGlowIntensity = this.bossPhase === 3 ? 0.75 : this.bossPhase === 2 ? 0.5 : 0.24;
      } else if (this.bossPhase >= 2) {
        bossGlowColor = this.bossPhase === 3 ? 0xff5a26 : 0x991b1b;
        bossGlowIntensity = this.bossPhase === 3 ? 0.55 : 0.28;
      }
    }

    this.visual.syncFromRagdoll(this.body, groundY, {
      frozen: this.freezeTimer > 0,
      burning: this.burnTimer > 0,
      poisoned: this.poisonTimer > 0,
      hitFlash: this.shockTimer > 0 && Math.floor(this.shockTimer * 24) % 2 === 0 ? 0.2 : this.hitFlash,
      bossGlowColor,
      bossGlowIntensity,
      shieldActive: this.shieldActive,
      stealthAlpha: this.stealthAlpha,
      shieldColor: this.invulnerable
        ? 0xfde047
        : this.bossVariant === 'ultimate_emperor' || this.bossVariant === 'supreme_god' || this.bossVariant === 'immortal_warrior_king'
          ? 0xffd700
          : this.bossVariant === 'ice_dragon' || this.bossVariant === 'frost_warlord' || this.bossVariant === 'cosmic_titan' || this.bossVariant === 'cyber_titan'
            ? 0x38bdf8
            : this.bossVariant === 'apocalypse' || this.bossVariant === 'dark_god_emperor' || this.bossVariant === 'immortal_dark_dragon_god'
              ? 0xff2d55
              : 0xff6b22,
    });

    const healPulse = this.pendingHealPulse;
    const protectPulse = this.pendingProtectPulse;
    const teleportBurst = this.pendingTeleportBurst
      ? { x: this.body.rootX, y: this.body.rootY }
      : null;
    this.pendingHealPulse = false;
    this.pendingProtectPulse = false;
    this.pendingTeleportBurst = false;

    return { shots, dotDamage, fellOff, phaseChanged, summonTriggered, summonKind, groundSlamTriggered, bossSpecial, healPulse, protectPulse, teleportBurst };
  }

  public dispose(): void {
    this.visual.dispose();
  }
}
