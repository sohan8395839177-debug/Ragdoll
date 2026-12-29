import * as THREE from 'three';
import { RagdollBody } from './physics';
import { HERO_THEME, RagdollVisual } from './character';
import { ArrowType, PlatformDef, UpgradeState } from './types';
import { ARROW_ORDER, ARROW_SPECS } from './weapons';

export class PlayerHero {
  public body: RagdollBody;
  public visual: RagdollVisual;

  public hp = 100;
  public maxHp = 100;
  public stamina = 100;
  public maxStamina = 100;
  public baseDamage = 34;
  public armor = 8;
  public shootingPower = 36;
  public jumpPower = 14.8;
  public moveSpeed = 6.8;
  public drawSpeed = 1.45;
  public maxArrowCapacity = 15;

  public selectedArrow: ArrowType = ArrowType.NORMAL;
  public isDrawing = false;
  public drawCharge = 0; // 0..1
  public aimAngle = 0.2;
  public hitFlash = 0;
  public coyoteTimer = 0;
  public reloadCooldown = 0;
  public burnTimer = 0;
  public poisonTimer = 0;
  public freezeTimer = 0;

  constructor(spawnX: number, spawnY: number, shadowTex: THREE.CanvasTexture, upgrades: UpgradeState) {
    this.body = new RagdollBody(spawnX, spawnY, HERO_THEME.scale, 1);
    this.visual = new RagdollVisual(HERO_THEME, shadowTex);
    this.applyUpgrades(upgrades);
  }

  public applyUpgrades(u: UpgradeState): void {
    this.maxHp = 100 + u.healthLevel * 20;
    this.maxStamina = 100 + u.staminaLevel * 15;
    this.baseDamage = 34 + u.damageLevel * 7;
    this.shootingPower = 35 + u.powerLevel * 2.6;
    this.armor = 6 + u.armorLevel * 5;
    this.drawSpeed = 1.45 + u.drawSpeedLevel * 0.24;
    this.maxArrowCapacity = 15 + u.capacityLevel * 6;
  }

  public reset(spawnX: number, spawnY: number, upgrades: UpgradeState): void {
    this.applyUpgrades(upgrades);
    this.hp = this.maxHp;
    this.stamina = this.maxStamina;
    this.isDrawing = false;
    this.drawCharge = 0;
    this.aimAngle = 0.18;
    this.hitFlash = 0;
    this.burnTimer = 0;
    this.poisonTimer = 0;
    this.freezeTimer = 0;
    this.reloadCooldown = 0;
    this.body.reset(spawnX, spawnY, 1);
    this.visual.clearStuckArrows();
    this.visual.setBowArrowType(this.selectedArrow);
  }

  public selectArrow(type: ArrowType): void {
    this.selectedArrow = type;
    this.visual.setBowArrowType(type);
  }

  public cycleArrow(dir: number, ammo: Record<ArrowType, number>, unlockedArrows: ArrowType[]): ArrowType {
    const idx = ARROW_ORDER.indexOf(this.selectedArrow);
    for (let step = 1; step <= ARROW_ORDER.length; step++) {
      const next = ARROW_ORDER[(idx + dir * step + ARROW_ORDER.length) % ARROW_ORDER.length];
      if (ARROW_SPECS[next].infinite || (unlockedArrows.includes(next) && (ammo[next] ?? 0) > 0)) {
        this.selectArrow(next);
        return next;
      }
    }
    return this.selectedArrow;
  }

  public getLaunchVelocity(): { vx: number; vy: number } {
    const spec = ARROW_SPECS[this.selectedArrow];
    const minSpeed = this.shootingPower * 0.42;
    const speed = (minSpeed + (this.shootingPower - minSpeed) * this.drawCharge) * spec.speedMultiplier;
    return {
      vx: Math.cos(this.aimAngle) * speed,
      vy: Math.sin(this.aimAngle) * speed,
    };
  }

  public takeDamage(rawDamage: number, hitZoneMultiplier: number): number {
    if (this.hp <= 0) return 0;
    // Slight reduction from player armor
    const mitigation = Math.max(0.45, 1 - this.armor / 100);
    const dmg = Math.max(4, Math.round(rawDamage * hitZoneMultiplier * mitigation));
    this.hp = Math.max(0, this.hp - dmg);
    this.hitFlash = 0.22;
    return dmg;
  }

  public update(dt: number, platforms: PlatformDef[], moveDir: number, jumpRequested: boolean): boolean {
    let jumped = false;

    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.reloadCooldown > 0) this.reloadCooldown = Math.max(0, this.reloadCooldown - dt);

    // Elemental DoT on player
    if (this.burnTimer > 0) {
      this.burnTimer = Math.max(0, this.burnTimer - dt);
      this.hp = Math.max(0, this.hp - dt * 5);
    }
    if (this.poisonTimer > 0) {
      this.poisonTimer = Math.max(0, this.poisonTimer - dt);
      this.hp = Math.max(0, this.hp - dt * 3.5);
    }
    if (this.freezeTimer > 0) {
      this.freezeTimer = Math.max(0, this.freezeTimer - dt);
      this.body.frozenFactor = 0.55;
    } else {
      this.body.frozenFactor = 1.0;
    }

    // Coyote time makes jumping across floating platforms feel super forgiving
    if (this.body.grounded) this.coyoteTimer = 0.14;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    if (!this.body.isRagdoll) {
      this.body.moveInput = moveDir;
      this.body.facing = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
      this.body.aimAngle = this.aimAngle;

      if (jumpRequested && this.coyoteTimer > 0 && this.stamina >= 18) {
        this.body.grounded = true; // allow jump during coyote window
        if (this.body.jump(this.jumpPower)) {
          this.stamina -= 18;
          this.coyoteTimer = 0;
          jumped = true;
        }
      }

      // Charging bow drains a tiny bit of stamina at full draw, otherwise regens smoothly
      if (this.isDrawing) {
        const spec = ARROW_SPECS[this.selectedArrow];
        const drawMult = spec.rapid ? 1.85 : 1.0;
        this.drawCharge = Math.min(1, this.drawCharge + dt * this.drawSpeed * drawMult);
        if (this.drawCharge >= 0.99 && !spec.rapid) {
          this.stamina = Math.max(0, this.stamina - dt * 6);
        }
      } else {
        this.stamina = Math.min(this.maxStamina, this.stamina + dt * 26);
      }
      this.body.drawCharge = this.drawCharge;
    }

    this.body.step(dt, platforms, this.moveSpeed);

    // Find ground Y directly under pelvis for crisp contact shadow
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
      hitFlash: this.hitFlash,
    });

    return jumped;
  }

  public dispose(): void {
    this.visual.dispose();
  }
}
