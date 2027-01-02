import { BoneSegment, PlatformDef } from './types';

/**
 * Node indices for the 14-particle articulated humanoid ragdoll.
 */
export const NodeIdx = {
  PELVIS: 0,
  CHEST: 1,
  NECK: 2,
  HEAD: 3,
  L_ELBOW: 4,
  L_HAND: 5,
  R_ELBOW: 6,
  R_HAND: 7,
  L_KNEE: 8,
  L_FOOT: 9,
  R_KNEE: 10,
  R_FOOT: 11,
  L_SHOULDER: 12,
  R_SHOULDER: 13,
} as const;

export const NODE_COUNT = 14;

export interface RagdollNode {
  x: number;
  y: number;
  z: number;
  px: number;
  py: number;
  pz: number;
  mass: number;
  radius: number;
}

export interface HitZoneInfo {
  zone: 'head' | 'torso' | 'limb';
  multiplier: number;
  nodeIndex: number;
  dist: number;
  hitX: number;
  hitY: number;
  hitZ: number;
}

export const GRAVITY = -28; // m/s^2 tuned for crisp archery arcs & snappy ragdoll falls
const MAX_STEP_VEL = 0.72; // Hard per-substep clamp prevents explosions
const CONSTRAINT_ITERS = 6;

export class RagdollBody {
  public nodes: RagdollNode[] = [];
  public bones: BoneSegment[] = [];
  public scale: number;
  public facing = 1; // +1 right, -1 left
  public isRagdoll = false; // true when knocked down / dead
  public stunTimer = 0; // temporary loss of balance after heavy hit
  public grounded = false;
  public platformIndex = -1;
  public animTime = Math.random() * 10;
  public moveInput = 0; // -1..1 horizontal walk intent
  public crouching = false; // down mode: crouch on ground, fast-drop in air
  public aimAngle = 0; // world aim angle in XY plane (radians)
  public drawCharge = 0; // 0..1
  public bowRecoil = 0; // 1 -> 0 kickback & string twang impulse after firing
  public frozenFactor = 1; // 1 = normal, 0.35 = frozen
  public gravityScale = 1; // 1 = normal, <1 = underwater / moon low gravity
  public fellOutOfWorld = false;

  // Root target position used for active balancing & movement while standing
  public rootX: number;
  public rootY: number;
  public rootZ = 0;
  public rootVx = 0;
  public rootVy = 0;
  public currentPlatform: PlatformDef | null = null;

  constructor(spawnX: number, spawnY: number, scale = 1, facing = 1) {
    this.scale = scale;
    this.facing = facing;
    this.rootX = spawnX;
    this.rootY = spawnY;
    this.buildSkeleton(spawnX, spawnY);
  }

  private addNode(x: number, y: number, z: number, mass: number, radius: number): number {
    this.nodes.push({ x, y, z, px: x, py: y, pz: z, mass, radius: radius * this.scale });
    return this.nodes.length - 1;
  }

  private addBone(a: number, b: number): void {
    const na = this.nodes[a];
    const nb = this.nodes[b];
    const dx = nb.x - na.x;
    const dy = nb.y - na.y;
    const dz = nb.z - na.z;
    this.bones.push({ a, b, restLength: Math.sqrt(dx * dx + dy * dy + dz * dz) });
  }

  private buildSkeleton(bx: number, by: number): void {
    const s = this.scale;
    const f = this.facing;
    this.nodes = [];
    this.bones = [];

    // Standing height approx 2.15 * scale above foot sole (by)
    this.addNode(bx, by + 1.0 * s, 0, 2.2, 0.17); // 0 PELVIS
    this.addNode(bx, by + 1.56 * s, 0, 2.6, 0.21); // 1 CHEST
    this.addNode(bx, by + 1.78 * s, 0, 1.0, 0.1); // 2 NECK
    this.addNode(bx, by + 2.04 * s, 0, 1.35, 0.24); // 3 HEAD

    // Left arm (bow arm forward)
    this.addNode(bx + f * 0.34 * s, by + 1.5 * s, 0.22 * s, 0.7, 0.08); // 4 L_ELBOW
    this.addNode(bx + f * 0.66 * s, by + 1.52 * s, 0.22 * s, 0.6, 0.08); // 5 L_HAND

    // Right arm (draw arm)
    this.addNode(bx - f * 0.12 * s, by + 1.44 * s, -0.22 * s, 0.7, 0.08); // 6 R_ELBOW
    this.addNode(bx + f * 0.15 * s, by + 1.5 * s, -0.18 * s, 0.6, 0.08); // 7 R_HAND

    // Left leg
    this.addNode(bx + f * 0.14 * s, by + 0.56 * s, 0.16 * s, 1.1, 0.1); // 8 L_KNEE
    this.addNode(bx + f * 0.16 * s, by + 0.08 * s, 0.18 * s, 1.0, 0.1); // 9 L_FOOT

    // Right leg
    this.addNode(bx - f * 0.14 * s, by + 0.56 * s, -0.16 * s, 1.1, 0.1); // 10 R_KNEE
    this.addNode(bx - f * 0.16 * s, by + 0.08 * s, -0.18 * s, 1.0, 0.1); // 11 R_FOOT

    // Shoulders
    this.addNode(bx, by + 1.62 * s, 0.24 * s, 0.9, 0.11); // 12 L_SHOULDER
    this.addNode(bx, by + 1.62 * s, -0.24 * s, 0.9, 0.11); // 13 R_SHOULDER

    // Structural bones
    this.addBone(NodeIdx.PELVIS, NodeIdx.CHEST);
    this.addBone(NodeIdx.CHEST, NodeIdx.NECK);
    this.addBone(NodeIdx.NECK, NodeIdx.HEAD);

    this.addBone(NodeIdx.CHEST, NodeIdx.L_SHOULDER);
    this.addBone(NodeIdx.CHEST, NodeIdx.R_SHOULDER);
    this.addBone(NodeIdx.L_SHOULDER, NodeIdx.R_SHOULDER);

    this.addBone(NodeIdx.L_SHOULDER, NodeIdx.L_ELBOW);
    this.addBone(NodeIdx.L_ELBOW, NodeIdx.L_HAND);
    this.addBone(NodeIdx.R_SHOULDER, NodeIdx.R_ELBOW);
    this.addBone(NodeIdx.R_ELBOW, NodeIdx.R_HAND);

    this.addBone(NodeIdx.PELVIS, NodeIdx.L_KNEE);
    this.addBone(NodeIdx.L_KNEE, NodeIdx.L_FOOT);
    this.addBone(NodeIdx.PELVIS, NodeIdx.R_KNEE);
    this.addBone(NodeIdx.R_KNEE, NodeIdx.R_FOOT);
  }

  public reset(spawnX: number, spawnY: number, facing = this.facing): void {
    this.facing = facing;
    this.isRagdoll = false;
    this.stunTimer = 0;
    this.grounded = false;
    this.fellOutOfWorld = false;
    this.platformIndex = -1;
    this.currentPlatform = null;
    this.rootX = spawnX;
    this.rootY = spawnY;
    this.rootZ = 0;
    this.rootVx = 0;
    this.rootVy = 0;
    this.drawCharge = 0;
    this.bowRecoil = 0;
    this.crouching = false;
    this.frozenFactor = 1;
    this.buildSkeleton(spawnX, spawnY);
  }

  public jump(power: number, allowAir = false): boolean {
    if ((!this.grounded && !allowAir) || this.isRagdoll || this.stunTimer > 0.35) return false;
    this.rootVy = power * this.frozenFactor;
    this.grounded = false;
    this.stunTimer = Math.min(this.stunTimer, 0.08);
    // Give legs and torso a crisp upward impulse for a punchy high jump feel
    const kick = power * 0.02;
    for (const n of this.nodes) {
      n.py = n.y + kick;
    }
    return true;
  }

  public applyImpulse(nodeIndex: number, fx: number, fy: number, fz: number, spread = 0.35): void {
    const target = this.nodes[nodeIndex];
    if (!target) return;
    const impulseScale = 0.0165 / Math.max(0.65, target.mass * (this.isRagdoll ? 0.85 : 1.0));
    const ix = Math.max(-0.48, Math.min(0.48, fx * impulseScale));
    const iy = Math.max(-0.45, Math.min(0.45, fy * impulseScale));
    const iz = Math.max(-0.28, Math.min(0.28, fz * impulseScale));

    target.px -= ix;
    target.py -= iy;
    target.pz -= iz;

    // Transfer knockback smoothly into neighboring body parts so whole body reacts
    if (!this.isRagdoll) {
      this.rootVx += fx * 0.065;
      this.rootVy += Math.max(0, fy * 0.035);
      // Slight recoil stumble when hit hard
      const mag = Math.sqrt(fx * fx + fy * fy);
      if (mag > 14) {
        this.stunTimer = Math.max(this.stunTimer, Math.min(0.42, mag * 0.012));
      }
    }

    for (let i = 0; i < this.nodes.length; i++) {
      if (i === nodeIndex) continue;
      const n = this.nodes[i];
      n.px -= ix * spread * (0.4 / Math.max(0.6, n.mass));
      n.py -= iy * spread * 0.5;
      n.pz -= iz * spread * 0.4;
    }
  }

  public applyRadialExplosion(ex: number, ey: number, ez: number, radius: number, strength: number): void {
    const pelvis = this.nodes[NodeIdx.PELVIS];
    const dx = pelvis.x - ex;
    const dy = pelvis.y - ey;
    const dz = pelvis.z - ez;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist > radius) return;

    const falloff = 1 - dist / radius;
    const nx = dist > 0.01 ? dx / dist : 0;
    const ny = dist > 0.01 ? (dy / dist) * 0.65 + 0.55 : 1;
    const nz = dist > 0.01 ? dz / dist : (Math.random() - 0.5) * 0.3;

    const force = strength * falloff;
    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      const jitter = 0.8 + Math.random() * 0.35;
      const imp = Math.min(0.55, (force * jitter * 0.017) / Math.max(0.8, n.mass));
      n.px -= nx * imp;
      n.py -= Math.abs(ny) * imp * 1.1;
      n.pz -= nz * imp * 0.45;
    }

    if (!this.isRagdoll) {
      this.rootVx += nx * force * 0.25;
      this.rootVy = Math.max(this.rootVy, force * 0.28);
      this.grounded = false;
      this.stunTimer = Math.max(this.stunTimer, 0.48 * falloff);
    }
  }

  public triggerDeathRagdoll(dirX: number, dirY: number, force: number): void {
    if (this.isRagdoll) return;
    this.isRagdoll = true;
    this.grounded = false;
    const len = Math.max(0.01, Math.sqrt(dirX * dirX + dirY * dirY));
    const nx = dirX / len;
    const ny = dirY / len;
    const f = Math.min(28, force);

    // Give a dramatic spin and fling!
    this.nodes[NodeIdx.CHEST].px -= nx * f * 0.012;
    this.nodes[NodeIdx.CHEST].py -= (ny * 0.5 + 0.45) * f * 0.012;
    this.nodes[NodeIdx.HEAD].px -= nx * f * 0.016;
    this.nodes[NodeIdx.HEAD].pz -= (Math.random() - 0.5) * 0.16;
    this.nodes[NodeIdx.PELVIS].px -= nx * f * 0.008;
    this.nodes[NodeIdx.L_FOOT].px += nx * 0.06;
    this.nodes[NodeIdx.R_FOOT].px += nx * 0.04;
  }

  public step(dt: number, platforms: PlatformDef[], moveSpeed = 6.2): void {
    this.animTime += dt * this.frozenFactor;
    if (this.stunTimer > 0) this.stunTimer = Math.max(0, this.stunTimer - dt);
    if (this.bowRecoil > 0) this.bowRecoil = Math.max(0, this.bowRecoil - dt * 4.5);

    const gStep = GRAVITY * this.gravityScale * dt * dt;
    const damping = this.isRagdoll ? 0.988 : 0.96;

    // 1. Update active character controller root (if alive)
    if (!this.isRagdoll) {
      const onIce = Boolean(this.grounded && this.currentPlatform?.slippery);
      const crouchSpeedMult = this.grounded && this.crouching ? 0.52 : 1.0;
      const targetVx = this.moveInput * moveSpeed * crouchSpeedMult * this.frozenFactor * (onIce ? 1.18 : 1.0);
      const accel = this.grounded ? (onIce ? 2.1 : 14) : 6;
      const blend = 1 - Math.exp(-accel * dt);
      if (this.stunTimer < 0.05) {
        this.rootVx += (targetVx - this.rootVx) * blend;
      } else {
        this.rootVx *= Math.pow(onIce ? 0.72 : 0.25, dt);
      }
      const fastDropMult = !this.grounded && this.crouching ? 2.2 : 1.0;
      this.rootVy = Math.max(-28, this.rootVy + GRAVITY * this.gravityScale * fastDropMult * dt);
      this.rootX += this.rootVx * dt;
      this.rootY += this.rootVy * dt;

      // Ground check on platforms for root controller
      let hitGround = false;
      this.currentPlatform = null;
      const footHalfW = 0.35 * this.scale;
      for (let i = 0; i < platforms.length; i++) {
        const p = platforms[i];
        const topY = p.y + p.height * 0.5;
        const left = p.x - p.width * 0.5 - footHalfW;
        const right = p.x + p.width * 0.5 + footHalfW;
        if (this.rootX >= left && this.rootX <= right && this.rootZ >= p.z - p.depth * 0.5 && this.rootZ <= p.z + p.depth * 0.5) {
          if (this.rootVy <= 0 && this.rootY <= topY + 0.14 && this.rootY >= topY - 0.85) {
            this.rootY = topY;
            this.rootVy = 0;
            hitGround = true;
            this.platformIndex = i;
            this.currentPlatform = p;
            break;
          }
        }
      }
      this.grounded = hitGround;

      if (this.rootY < -20) {
        this.fellOutOfWorld = true;
        this.isRagdoll = true;
      }
    }

    // 2. Verlet integration for all 14 particles
    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      let vx = (n.x - n.px) * damping;
      let vy = (n.y - n.py) * damping;
      let vz = (n.z - n.pz) * damping;

      // Hard clamp prevents numerical blowups
      vx = Math.max(-MAX_STEP_VEL, Math.min(MAX_STEP_VEL, vx));
      vy = Math.max(-MAX_STEP_VEL, Math.min(MAX_STEP_VEL, vy));
      vz = Math.max(-MAX_STEP_VEL * 0.6, Math.min(MAX_STEP_VEL * 0.6, vz));

      n.px = n.x;
      n.py = n.y;
      n.pz = n.z;

      n.x += vx;
      n.y += vy + (this.isRagdoll ? gStep : gStep * 0.4);
      n.z += vz;

      // Keep ragdolls near the 2.5D combat plane so limbs stay clearly visible
      if (!this.isRagdoll) {
        n.z *= 0.9;
      } else {
        n.z = Math.max(-2.2, Math.min(2.2, n.z));
      }
    }

    // 3. Active balance / pose springs while alive
    if (!this.isRagdoll) {
      this.applyActivePoseSprings(dt);
    }

    // 4. Constraint solver & platform collision
    for (let iter = 0; iter < CONSTRAINT_ITERS; iter++) {
      for (let i = 0; i < this.bones.length; i++) {
        const b = this.bones[i];
        const na = this.nodes[b.a];
        const nb = this.nodes[b.b];
        const dx = nb.x - na.x;
        const dy = nb.y - na.y;
        const dz = nb.z - na.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.0001;
        const diff = (dist - b.restLength) / dist;

        const invA = 1 / na.mass;
        const invB = 1 / nb.mass;
        const invSum = invA + invB;

        const corX = dx * diff;
        const corY = dy * diff;
        const corZ = dz * diff;

        na.x += corX * (invA / invSum);
        na.y += corY * (invA / invSum);
        na.z += corZ * (invA / invSum);
        nb.x -= corX * (invB / invSum);
        nb.y -= corY * (invB / invSum);
        nb.z -= corZ * (invB / invSum);
      }

      // Platform AABB collisions
      for (let i = 0; i < this.nodes.length; i++) {
        const n = this.nodes[i];
        for (let j = 0; j < platforms.length; j++) {
          const p = platforms[j];
          const minX = p.x - p.width * 0.5 - n.radius;
          const maxX = p.x + p.width * 0.5 + n.radius;
          const minY = p.y - p.height * 0.5 - n.radius;
          const maxY = p.y + p.height * 0.5 + n.radius;
          const minZ = p.z - p.depth * 0.5;
          const maxZ = p.z + p.depth * 0.5;

          if (n.x > minX && n.x < maxX && n.y > minY && n.y < maxY && n.z >= minZ && n.z <= maxZ) {
            const penTop = maxY - n.y;
            const penBottom = n.y - minY;
            const penLeft = n.x - minX;
            const penRight = maxX - n.x;
            const minPen = Math.min(penTop, penBottom, penLeft, penRight);

            if (minPen === penTop) {
              n.y = maxY;
              // Friction + soft bounce
              const vx = n.x - n.px;
              const vz = n.z - n.pz;
              const friction = this.isRagdoll ? 0.72 : 0.85;
              n.px = n.x - vx * friction;
              n.pz = n.z - vz * friction;
              const vy = n.y - n.py;
              if (vy < -0.05) {
                n.py = n.y + vy * (this.isRagdoll ? 0.25 : 0.05);
              } else {
                n.py = n.y;
              }
            } else if (minPen === penBottom) {
              n.y = minY;
              n.py = n.y;
            } else if (minPen === penLeft) {
              n.x = minX;
              n.px = n.x;
            } else {
              n.x = maxX;
              n.px = n.x;
            }
          }
        }
      }
    }

    // Track if dead ragdoll falls into the abyss
    if (this.isRagdoll && this.nodes[NodeIdx.PELVIS].y < -28) {
      this.fellOutOfWorld = true;
    }
  }

  private pullToward(idx: number, tx: number, ty: number, tz: number, stiffness: number): void {
    const n = this.nodes[idx];
    const s = Math.min(1, stiffness);
    n.x += (tx - n.x) * s;
    n.y += (ty - n.y) * s;
    n.z += (tz - n.z) * s;
  }

  private applyActivePoseSprings(_dt: number): void {
    const s = this.scale;
    const f = this.facing;
    const bx = this.rootX;
    const by = this.rootY;
    const stunDamp = this.stunTimer > 0 ? Math.max(0.18, 1 - this.stunTimer * 1.9) : 1.0;

    // Breathing + walking bob
    const isMoving = Math.abs(this.moveInput) > 0.1 && this.grounded;
    const isCrouchingGround = this.crouching && this.grounded;
    const walkPhase = this.animTime * (isCrouchingGround ? 7.2 : 9.5);
    const bob = isMoving
      ? Math.abs(Math.sin(walkPhase)) * (isCrouchingGround ? 0.04 : 0.07) * s
      : Math.sin(this.animTime * 2.5) * 0.025 * s;
    const stride = isMoving ? Math.sin(walkPhase) * (isCrouchingGround ? 0.22 : 0.34) * s : 0;

    // Aim direction unit vector
    const aimX = Math.cos(this.aimAngle);
    const aimY = Math.sin(this.aimAngle);
    // Subtle torso lean while drawing (forward tuck when crouching)
    const crouchDrop = isCrouchingGround ? 0.44 * s : 0;
    const crouchForward = isCrouchingGround ? f * 0.1 * s : 0;
    const leanX = -aimX * 0.06 * this.drawCharge * s + crouchForward;

    this.pullToward(NodeIdx.PELVIS, bx, by + (1.0 * s - crouchDrop * 0.86) + bob, 0, 0.42 * stunDamp);
    this.pullToward(NodeIdx.CHEST, bx + leanX, by + (1.54 * s - crouchDrop) + bob, 0, 0.36 * stunDamp);
    this.pullToward(NodeIdx.NECK, bx + leanX * 1.2, by + (1.78 * s - crouchDrop * 1.06) + bob, 0, 0.32 * stunDamp);
    this.pullToward(
      NodeIdx.HEAD,
      bx + leanX * 1.3 + aimX * 0.06 * s,
      by + (2.04 * s - crouchDrop * 1.12) + bob + aimY * 0.04 * s,
      0,
      0.28 * stunDamp
    );

    // Shoulders
    const shoulderY = by + (1.62 * s - crouchDrop) + bob;
    this.pullToward(NodeIdx.L_SHOULDER, bx + leanX, shoulderY, 0.24 * s, 0.36 * stunDamp);
    this.pullToward(NodeIdx.R_SHOULDER, bx + leanX, shoulderY, -0.24 * s, 0.36 * stunDamp);

    // Bow arm (Left hand aims directly along aimAngle)
    const bowDist = 0.72 * s;
    const shX = bx + leanX;
    this.pullToward(
      NodeIdx.L_HAND,
      shX + aimX * bowDist,
      shoulderY + aimY * bowDist,
      0.16 * s,
      0.55 * stunDamp
    );
    this.pullToward(
      NodeIdx.L_ELBOW,
      shX + aimX * bowDist * 0.52,
      shoulderY + aimY * bowDist * 0.52 - 0.08 * s,
      0.24 * s,
      0.35 * stunDamp
    );

    // Draw arm (Right hand pulls straight back opposite aimAngle when charging!)
    const pullBack = 0.05 + this.drawCharge * 0.62;
    const rhX = shX + aimX * (0.24 - pullBack) * s;
    const rhY = shoulderY + aimY * (0.24 - pullBack) * s;
    this.pullToward(NodeIdx.R_HAND, rhX, rhY, -0.14 * s, 0.55 * stunDamp);
    this.pullToward(
      NodeIdx.R_ELBOW,
      shX - aimX * (0.2 + this.drawCharge * 0.3) * s,
      shoulderY - aimY * 0.14 * s + 0.06 * this.drawCharge * s,
      -0.3 * s,
      0.38 * stunDamp
    );

    // Legs (crouched low stance, walk stride, airborne tuck, or athletic stance)
    if (!this.grounded) {
      const dropTuck = this.crouching ? 0.1 * s : 0;
      this.pullToward(NodeIdx.L_KNEE, bx + f * 0.28 * s, by + (0.72 - dropTuck) * s, 0.16 * s, 0.32 * stunDamp);
      this.pullToward(NodeIdx.L_FOOT, bx + f * 0.12 * s, by + (0.34 - dropTuck * 0.5) * s, 0.16 * s, 0.28 * stunDamp);
      this.pullToward(NodeIdx.R_KNEE, bx - f * 0.1 * s, by + (0.64 - dropTuck) * s, -0.16 * s, 0.32 * stunDamp);
      this.pullToward(NodeIdx.R_FOOT, bx - f * 0.26 * s, by + (0.24 - dropTuck * 0.5) * s, -0.16 * s, 0.28 * stunDamp);
    } else if (isCrouchingGround) {
      const lLift = isMoving ? Math.max(0, Math.cos(walkPhase)) * 0.1 * s : 0;
      const rLift = isMoving ? Math.max(0, -Math.cos(walkPhase)) * 0.1 * s : 0;
      this.pullToward(NodeIdx.L_KNEE, bx + stride * 0.45 + f * 0.36 * s, by + 0.38 * s + lLift * 0.4, 0.2 * s, 0.4 * stunDamp);
      this.pullToward(NodeIdx.L_FOOT, bx + stride + f * 0.28 * s, by + 0.08 * s + lLift, 0.2 * s, 0.46 * stunDamp);
      this.pullToward(NodeIdx.R_KNEE, bx - stride * 0.45 - f * 0.18 * s, by + 0.34 * s + rLift * 0.4, -0.2 * s, 0.4 * stunDamp);
      this.pullToward(NodeIdx.R_FOOT, bx - stride - f * 0.32 * s, by + 0.08 * s + rLift, -0.2 * s, 0.46 * stunDamp);
    } else if (isMoving) {
      const lLift = Math.max(0, Math.cos(walkPhase)) * 0.22 * s;
      const rLift = Math.max(0, -Math.cos(walkPhase)) * 0.22 * s;
      this.pullToward(NodeIdx.L_KNEE, bx + stride * 0.6 + f * 0.08 * s, by + 0.56 * s + lLift * 0.6, 0.16 * s, 0.35 * stunDamp);
      this.pullToward(NodeIdx.L_FOOT, bx + stride, by + 0.08 * s + lLift, 0.16 * s, 0.42 * stunDamp);
      this.pullToward(NodeIdx.R_KNEE, bx - stride * 0.6 + f * 0.08 * s, by + 0.56 * s + rLift * 0.6, -0.16 * s, 0.35 * stunDamp);
      this.pullToward(NodeIdx.R_FOOT, bx - stride, by + 0.08 * s + rLift, -0.16 * s, 0.42 * stunDamp);
    } else {
      this.pullToward(NodeIdx.L_KNEE, bx + f * 0.22 * s, by + 0.56 * s, 0.16 * s, 0.34 * stunDamp);
      this.pullToward(NodeIdx.L_FOOT, bx + f * 0.26 * s, by + 0.08 * s, 0.18 * s, 0.42 * stunDamp);
      this.pullToward(NodeIdx.R_KNEE, bx - f * 0.16 * s, by + 0.56 * s, -0.16 * s, 0.34 * stunDamp);
      this.pullToward(NodeIdx.R_FOOT, bx - f * 0.22 * s, by + 0.08 * s, -0.18 * s, 0.42 * stunDamp);
    }
  }

  /**
   * Returns the world position of the bow hand (arrow spawn point).
   */
  public getBowOrigin(): { x: number; y: number; z: number } {
    const lh = this.nodes[NodeIdx.L_HAND];
    return { x: lh.x, y: lh.y, z: 0 };
  }

  /**
   * Returns the world position of the bow's front arrow-rest / tip along the aim direction.
   */
  public getBowTipOrigin(angle = this.aimAngle): { x: number; y: number; z: number } {
    const lh = this.nodes[NodeIdx.L_HAND];
    const dist = 0.58 * this.scale;
    return {
      x: lh.x + Math.cos(angle) * dist,
      y: lh.y + Math.sin(angle) * dist,
      z: 0,
    };
  }

  public getHeadPosition(): { x: number; y: number; z: number } {
    const h = this.nodes[NodeIdx.HEAD];
    return { x: h.x, y: h.y, z: h.z };
  }

  public getCenterPosition(): { x: number; y: number; z: number } {
    const p = this.nodes[NodeIdx.CHEST];
    return { x: p.x, y: p.y, z: p.z };
  }

  /**
   * Checks whether a line segment (arrow previous pos -> next pos) hits any bone/head capsule.
   * Returns exact hit zone ('head', 'torso', 'limb') and closest node index.
   */
  public checkSegmentHit(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    extraRadius = 0.08
  ): HitZoneInfo | null {
    const s = this.scale;
    const hitParts: Array<{ a: number; b: number; radius: number; zone: 'head' | 'torso' | 'limb'; mult: number }> = [
      { a: NodeIdx.HEAD, b: NodeIdx.HEAD, radius: 0.32 * s, zone: 'head', mult: 2.5 },
      { a: NodeIdx.PELVIS, b: NodeIdx.NECK, radius: 0.3 * s, zone: 'torso', mult: 1.0 },
      { a: NodeIdx.L_SHOULDER, b: NodeIdx.L_HAND, radius: 0.16 * s, zone: 'limb', mult: 0.65 },
      { a: NodeIdx.R_SHOULDER, b: NodeIdx.R_HAND, radius: 0.16 * s, zone: 'limb', mult: 0.65 },
      { a: NodeIdx.PELVIS, b: NodeIdx.L_FOOT, radius: 0.18 * s, zone: 'limb', mult: 0.65 },
      { a: NodeIdx.PELVIS, b: NodeIdx.R_FOOT, radius: 0.18 * s, zone: 'limb', mult: 0.65 },
    ];

    let best: HitZoneInfo | null = null;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dz = z1 - z0;
    const segLenSq = dx * dx + dy * dy + dz * dz;

    for (const part of hitParts) {
      const na = this.nodes[part.a];
      const nb = this.nodes[part.b];

      // Sample along arrow segment against capsule segment (fast & exact for 2.5D combat)
      const samples = 4;
      for (let k = 0; k <= samples; k++) {
        const t = k / samples;
        const px = x0 + dx * t;
        const py = y0 + dy * t;
        const pz = z0 + dz * t;

        let cx = na.x;
        let cy = na.y;
        let cz = na.z;
        if (part.a !== part.b) {
          const bx = nb.x - na.x;
          const by = nb.y - na.y;
          const bz = nb.z - na.z;
          const blenSq = bx * bx + by * by + bz * bz || 0.0001;
          const u = Math.max(0, Math.min(1, ((px - na.x) * bx + (py - na.y) * by + (pz - na.z) * bz) / blenSq));
          cx = na.x + bx * u;
          cy = na.y + by * u;
          cz = na.z + bz * u;
        }

        const rx = px - cx;
        const ry = py - cy;
        // Relax Z check slightly since arrows fly on z=0 while arms offset slightly in Z
        const rz = (pz - cz) * 0.45;
        const dist = Math.sqrt(rx * rx + ry * ry + rz * rz);
        const hitR = part.radius + extraRadius;

        if (dist <= hitR) {
          const along = segLenSq > 0 ? t : 0;
          if (!best || part.zone === 'head' || (best.zone !== 'head' && along < best.dist)) {
            best = {
              zone: part.zone,
              multiplier: part.mult,
              nodeIndex: part.a,
              dist: along,
              hitX: px,
              hitY: py,
              hitZ: pz,
            };
          }
          break;
        }
      }
    }

    return best;
  }
}
