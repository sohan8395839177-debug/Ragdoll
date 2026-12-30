import * as THREE from 'three';

interface RefMaterial {
  mat: THREE.MeshBasicMaterial;
  refs: number;
}

interface Particle {
  mesh: THREE.Mesh;
  matRef: RefMaterial;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
  scale0: number;
  scaleEnd: number;
  rotSpeed: number;
}

interface Shockwave {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxRadius: number;
}

interface LightningBolt {
  line: THREE.Line;
  life: number;
  maxLife: number;
}

const MAX_PARTICLES = 280;
const MAX_SHOCKWAVES = 16;
const MAX_LIGHTNING_BOLTS = 12;

export class ParticleSystem {
  public group = new THREE.Group();
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private lightningBolts: LightningBolt[] = [];
  private ambientPoints: THREE.Points | null = null;
  private ambientType: 'leaves' | 'snow' | 'embers' | 'dust' | 'sparks' | null = null;
  private sharedBox = new THREE.BoxGeometry(1, 1, 1);
  private sharedRing = new THREE.RingGeometry(0.75, 1.0, 24);
  private qualityScale = 1.0;

  public setQualityScale(scale: number): void {
    this.qualityScale = Math.max(0.45, Math.min(1.0, scale));
  }

  private releaseParticle(p: Particle): void {
    this.group.remove(p.mesh);
    p.matRef.refs--;
    if (p.matRef.refs <= 0) {
      p.matRef.mat.dispose();
    }
  }

  public spawnBurst(
    x: number,
    y: number,
    z: number,
    color: number,
    count = 12,
    speed = 7,
    size = 0.14,
    gravity = -16,
    life = 0.55
  ): void {
    const budget = Math.floor(MAX_PARTICLES * this.qualityScale);
    const available = budget - this.particles.length;
    if (available <= 0) return;
    const scaledCount = Math.max(1, Math.min(available, Math.round(count * this.qualityScale)));

    const matRef: RefMaterial = {
      mat: new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 }),
      refs: 0,
    };
    for (let i = 0; i < scaledCount; i++) {
      const mesh = new THREE.Mesh(this.sharedBox, matRef.mat);
      mesh.position.set(x, y, z);
      const s = size * (0.65 + Math.random() * 0.7);
      mesh.scale.setScalar(s);
      const ang = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.25) * Math.PI;
      const spd = speed * (0.4 + Math.random() * 0.85);
      this.group.add(mesh);
      matRef.refs++;
      this.particles.push({
        mesh,
        matRef,
        vx: Math.cos(ang) * Math.cos(elev) * spd,
        vy: Math.sin(elev) * spd + 1.8,
        vz: Math.sin(ang) * Math.cos(elev) * spd * 0.5,
        life: life * (0.7 + Math.random() * 0.5),
        maxLife: life,
        gravity,
        scale0: s,
        scaleEnd: 0.01,
        rotSpeed: (Math.random() - 0.5) * 10,
      });
    }
  }

  public spawnTrailDot(x: number, y: number, z: number, color: number, size = 0.075): void {
    const budget = Math.floor(MAX_PARTICLES * this.qualityScale * 0.88);
    if (this.particles.length >= budget) return;
    const matRef: RefMaterial = {
      mat: new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 }),
      refs: 1,
    };
    const mesh = new THREE.Mesh(this.sharedBox, matRef.mat);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(size);
    this.group.add(mesh);
    this.particles.push({
      mesh,
      matRef,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      vz: 0,
      life: 0.26,
      maxLife: 0.26,
      gravity: 0,
      scale0: size,
      scaleEnd: 0.01,
      rotSpeed: 2,
    });
  }

  public spawnShockwaveRing(x: number, y: number, z: number, radius = 3.2, color = 0xffa63b, duration = 0.42): void {
    if (this.shockwaves.length >= MAX_SHOCKWAVES) {
      const oldest = this.shockwaves.shift()!;
      this.group.remove(oldest.mesh);
      (oldest.mesh.material as THREE.Material).dispose();
    }
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(this.sharedRing, mat);
    ring.position.set(x, y, z + 0.1);
    this.group.add(ring);
    this.shockwaves.push({
      mesh: ring,
      life: duration,
      maxLife: duration,
      maxRadius: radius * 1.15,
    });
  }

  public spawnExplosion(x: number, y: number, z: number, radius = 3.2): void {
    this.spawnBurst(x, y, z, 0xffd24c, 14, 10, 0.36, -6, 0.5);
    this.spawnBurst(x, y, z, 0xff5a1f, 18, 13, 0.42, -10, 0.65);
    this.spawnBurst(x, y, z, 0x3b2d29, 10, 8, 0.38, 3.5, 0.85);
    this.spawnShockwaveRing(x, y, z, radius, 0xffa63b, 0.42);
  }

  public spawnConfetti(x: number, y: number): void {
    const colors = [0xf2c94c, 0x56ccf2, 0xeb5757, 0x6fcf97, 0xbb6bd9];
    for (let i = 0; i < 40; i++) {
      this.spawnBurst(
        x + (Math.random() - 0.5) * 14,
        y + 4 + Math.random() * 6,
        (Math.random() - 0.5) * 4,
        colors[i % colors.length],
        1,
        5,
        0.2,
        -6,
        2.2
      );
    }
  }

  public spawnLightningBolt(x1: number, y1: number, x2: number, y2: number, color = 0x56f5ff): void {
    if (this.lightningBolts.length >= MAX_LIGHTNING_BOLTS) {
      const oldest = this.lightningBolts.shift()!;
      this.group.remove(oldest.line);
      oldest.line.geometry.dispose();
      (oldest.line.material as THREE.Material).dispose();
    }
    const segments = 9;
    const pts = new Float32Array((segments + 1) * 3);
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const jitter = i === 0 || i === segments ? 0 : 0.45;
      pts[i * 3] = x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter;
      pts[i * 3 + 1] = y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter;
      pts[i * 3 + 2] = 0.22 + (Math.random() - 0.5) * jitter * 0.4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1 });
    const line = new THREE.Line(geo, mat);
    this.group.add(line);
    this.lightningBolts.push({ line, life: 0.22, maxLife: 0.22 });
    this.spawnBurst(x2, y2, 0.1, color, 8, 6.5, 0.09, -6, 0.3);
  }

  public spawnFireworks(x: number, y: number): void {
    const palette = [0xffd24c, 0xff5e4d, 0x45f3ff, 0x9b6bff, 0x6fcf97];
    for (let b = 0; b < 4; b++) {
      const fx = x + (Math.random() - 0.5) * 18;
      const fy = y + 3 + Math.random() * 6;
      const col = palette[b % palette.length];
      this.spawnBurst(fx, fy, (Math.random() - 0.5) * 3, col, 18, 11, 0.22, -7.5, 1.35);
      this.spawnShockwaveRing(fx, fy, -1, 2.2, col, 0.45);
    }
  }

  public setupAmbient(type: 'leaves' | 'snow' | 'embers' | 'dust' | 'sparks' | null): void {
    if (this.ambientPoints) {
      this.group.remove(this.ambientPoints);
      this.ambientPoints.geometry.dispose();
      (this.ambientPoints.material as THREE.Material).dispose();
      this.ambientPoints = null;
    }
    this.ambientType = type;
    if (!type) return;

    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 52;
      positions[i * 3 + 1] = Math.random() * 20 - 4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 20 - 3;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const color =
      type === 'leaves'
        ? 0x7cb342
        : type === 'snow'
          ? 0xf0f8ff
          : type === 'embers'
            ? 0xff7b29
            : type === 'sparks'
              ? 0xffdf7d
              : 0xe6cda0;

    const mat = new THREE.PointsMaterial({
      color,
      size: type === 'snow' ? 0.22 : type === 'leaves' ? 0.26 : 0.16,
      transparent: true,
      opacity: type === 'embers' || type === 'sparks' ? 0.9 : 0.65,
      depthWrite: false,
    });
    this.ambientPoints = new THREE.Points(geo, mat);
    this.group.add(this.ambientPoints);
  }

  public update(dt: number, elapsed: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.releaseParticle(p);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.rotSpeed * dt;
      p.mesh.rotation.y += p.rotSpeed * dt;

      const t = 1 - p.life / p.maxLife;
      const sc = p.scale0 + (p.scaleEnd - p.scale0) * t;
      p.mesh.scale.setScalar(Math.max(0.001, sc));
      p.matRef.mat.opacity = Math.max(0, 1 - t);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.group.remove(sw.mesh);
        (sw.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const t = 1 - sw.life / sw.maxLife;
      const r = 0.2 + sw.maxRadius * (1 - Math.pow(1 - t, 3));
      sw.mesh.scale.setScalar(r);
      (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
    }

    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      const lb = this.lightningBolts[i];
      lb.life -= dt;
      if (lb.life <= 0) {
        this.group.remove(lb.line);
        lb.line.geometry.dispose();
        (lb.line.material as THREE.Material).dispose();
        this.lightningBolts.splice(i, 1);
        continue;
      }
      (lb.line.material as THREE.LineBasicMaterial).opacity = Math.max(0, lb.life / lb.maxLife);
    }

    if (this.ambientPoints && this.ambientType) {
      const pos = this.ambientPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i);
        let y = pos.getY(i);
        if (this.ambientType === 'embers' || this.ambientType === 'sparks') {
          y += dt * (1.8 + (i % 4) * 0.4);
          x += Math.sin(elapsed * 1.4 + i) * dt * 0.8;
          if (y > 16) y = -5;
        } else if (this.ambientType === 'snow') {
          y -= dt * (1.5 + (i % 3) * 0.5);
          x += Math.sin(elapsed * 1.1 + i) * dt * 1.1;
          if (y < -6) y = 16;
        } else if (this.ambientType === 'leaves') {
          y -= dt * (0.9 + (i % 3) * 0.3);
          x += Math.cos(elapsed * 1.2 + i) * dt * 1.5;
          if (y < -6) y = 16;
        } else {
          x += dt * 1.1;
          if (x > 26) x = -26;
        }
        pos.setXY(i, x, y);
      }
      pos.needsUpdate = true;
    }
  }

  public clearBursts(): void {
    for (const p of this.particles) this.releaseParticle(p);
    this.particles = [];
    for (const s of this.shockwaves) {
      this.group.remove(s.mesh);
      (s.mesh.material as THREE.Material).dispose();
    }
    this.shockwaves = [];
    for (const lb of this.lightningBolts) {
      this.group.remove(lb.line);
      lb.line.geometry.dispose();
      (lb.line.material as THREE.Material).dispose();
    }
    this.lightningBolts = [];
  }

  public dispose(): void {
    this.clearBursts();
    this.setupAmbient(null);
    this.sharedBox.dispose();
    this.sharedRing.dispose();
  }
}
