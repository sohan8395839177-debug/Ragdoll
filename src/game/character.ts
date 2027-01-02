import * as THREE from 'three';
import { NodeIdx, RagdollBody } from './physics';
import { EnemyType, ArrowType } from './types';
import { BowRig, buildBowRig } from './weapons';

export interface CharacterTheme {
  bodyColor: number;
  jointColor: number;
  armorColor: number;
  accentColor: number;
  helmStyle: 'hero' | 'archer' | 'fast' | 'knight' | 'heavy' | 'explosive' | 'elite' | 'boss';
  capeColor?: number;
  bowWoodColor: number;
  bowTrimColor: number;
  emissiveEye?: number;
  hasShoulderPads?: boolean;
  hasBreastplate?: boolean;
  scale: number;
}

export const HERO_THEME: CharacterTheme = {
  bodyColor: 0x22262f,
  jointColor: 0x3b4252,
  armorColor: 0x2e6eb5,
  accentColor: 0xe6b64c,
  helmStyle: 'hero',
  capeColor: 0x1d4d88,
  bowWoodColor: 0x7c4924,
  bowTrimColor: 0xe6b64c,
  hasShoulderPads: true,
  hasBreastplate: true,
  scale: 1.02,
};

export const ENEMY_THEMES: Record<EnemyType, CharacterTheme> = {
  [EnemyType.BASIC]: {
    bodyColor: 0x2a2422,
    jointColor: 0x3e3531,
    armorColor: 0x8f3a2e,
    accentColor: 0xc29b61,
    helmStyle: 'archer',
    bowWoodColor: 0x5c3c22,
    bowTrimColor: 0x8e867a,
    scale: 1.0,
  },
  [EnemyType.FAST]: {
    bodyColor: 0x232924,
    jointColor: 0x364038,
    armorColor: 0x3d7a47,
    accentColor: 0x99d96f,
    helmStyle: 'fast',
    capeColor: 0x2d5e35,
    bowWoodColor: 0x4f3823,
    bowTrimColor: 0x99d96f,
    scale: 0.94,
  },
  [EnemyType.ARMORED]: {
    bodyColor: 0x292d34,
    jointColor: 0x4c5360,
    armorColor: 0x8b95a3,
    accentColor: 0xc84632,
    helmStyle: 'knight',
    bowWoodColor: 0x423026,
    bowTrimColor: 0xbac4d1,
    hasShoulderPads: true,
    hasBreastplate: true,
    scale: 1.08,
  },
  [EnemyType.HEAVY]: {
    bodyColor: 0x262121,
    jointColor: 0x3f3636,
    armorColor: 0x524844,
    accentColor: 0xd98a2b,
    helmStyle: 'heavy',
    bowWoodColor: 0x36241b,
    bowTrimColor: 0xd98a2b,
    hasShoulderPads: true,
    hasBreastplate: true,
    scale: 1.24,
  },
  [EnemyType.EXPLOSIVE]: {
    bodyColor: 0x281e1c,
    jointColor: 0x40302c,
    armorColor: 0xb83c1c,
    accentColor: 0xffa732,
    helmStyle: 'explosive',
    capeColor: 0x6b1e0e,
    bowWoodColor: 0x3d2219,
    bowTrimColor: 0xff6b22,
    emissiveEye: 0xff7b1f,
    hasShoulderPads: true,
    scale: 1.04,
  },
  [EnemyType.ELITE]: {
    bodyColor: 0x1e1d26,
    jointColor: 0x383647,
    armorColor: 0x5c3682,
    accentColor: 0xf0c154,
    helmStyle: 'elite',
    capeColor: 0x3b1f57,
    bowWoodColor: 0x2b2236,
    bowTrimColor: 0xf0c154,
    emissiveEye: 0xc58aff,
    hasShoulderPads: true,
    hasBreastplate: true,
    scale: 1.12,
  },
  [EnemyType.BOSS]: {
    bodyColor: 0x181518,
    jointColor: 0x332b2f,
    armorColor: 0x3c2b30,
    accentColor: 0xff5a26,
    helmStyle: 'boss',
    capeColor: 0x6b1014,
    bowWoodColor: 0x241614,
    bowTrimColor: 0xff5a26,
    emissiveEye: 0xff421a,
    hasShoulderPads: true,
    hasBreastplate: true,
    scale: 1.85,
  },
};

const _up = new THREE.Vector3(0, 1, 0);
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _quat = new THREE.Quaternion();

interface LimbMesh {
  mesh: THREE.Mesh;
  a: number;
  b: number;
  baseLength: number;
}

export class RagdollVisual {
  public group: THREE.Group;
  public headGroup: THREE.Group;
  public torsoGroup: THREE.Group;
  public bowRig: BowRig;
  public contactShadow: THREE.Mesh;
  public capeMesh: THREE.Mesh | null = null;
  public stuckArrows: THREE.Object3D[] = [];
  private shieldDome: THREE.Mesh;

  private limbs: LimbMesh[] = [];
  private joints: Array<{ mesh: THREE.Mesh; idx: number }> = [];
  private statusMaterials: THREE.MeshStandardMaterial[] = [];
  private originalColors: number[] = [];
  private accentMat!: THREE.MeshStandardMaterial;
  private eyeMat!: THREE.MeshBasicMaterial;
  private capeMat: THREE.MeshStandardMaterial | null = null;
  private featherMats: THREE.MeshStandardMaterial[] = [];

  constructor(theme: CharacterTheme, shadowTex: THREE.CanvasTexture, scaleOverride?: number) {
    this.group = new THREE.Group();
    const s = scaleOverride ?? theme.scale;

    const bodyMat = new THREE.MeshStandardMaterial({
      color: theme.bodyColor,
      roughness: 0.62,
      metalness: 0.18,
    });
    const jointMat = new THREE.MeshStandardMaterial({
      color: theme.jointColor,
      roughness: 0.48,
      metalness: 0.45,
    });
    const armorMat = new THREE.MeshStandardMaterial({
      color: theme.armorColor,
      roughness: 0.34,
      metalness: theme.helmStyle === 'knight' || theme.helmStyle === 'heavy' || theme.helmStyle === 'boss' ? 0.78 : 0.35,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: theme.accentColor,
      roughness: 0.25,
      metalness: 0.82,
    });
    this.accentMat = accentMat;

    this.statusMaterials = [bodyMat, armorMat];
    this.originalColors = [theme.bodyColor, theme.armorColor];

    // Helper for tapered limb cylinders
    const addLimb = (a: number, b: number, rTop: number, rBot: number, mat: THREE.Material) => {
      const geo = new THREE.CylinderGeometry(rTop * s, rBot * s, 1, 8);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.limbs.push({ mesh, a, b, baseLength: 1 });
    };

    // Arms & Legs
    addLimb(NodeIdx.PELVIS, NodeIdx.CHEST, 0.14, 0.11, bodyMat);
    addLimb(NodeIdx.CHEST, NodeIdx.NECK, 0.08, 0.09, bodyMat);
    addLimb(NodeIdx.L_SHOULDER, NodeIdx.L_ELBOW, 0.072, 0.064, bodyMat);
    addLimb(NodeIdx.L_ELBOW, NodeIdx.L_HAND, 0.064, 0.054, theme.hasShoulderPads ? armorMat : bodyMat);
    addLimb(NodeIdx.R_SHOULDER, NodeIdx.R_ELBOW, 0.072, 0.064, bodyMat);
    addLimb(NodeIdx.R_ELBOW, NodeIdx.R_HAND, 0.064, 0.054, theme.hasShoulderPads ? armorMat : bodyMat);
    addLimb(NodeIdx.PELVIS, NodeIdx.L_KNEE, 0.09, 0.074, bodyMat);
    addLimb(NodeIdx.L_KNEE, NodeIdx.L_FOOT, 0.074, 0.058, theme.hasBreastplate ? armorMat : bodyMat);
    addLimb(NodeIdx.PELVIS, NodeIdx.R_KNEE, 0.09, 0.074, bodyMat);
    addLimb(NodeIdx.R_KNEE, NodeIdx.R_FOOT, 0.074, 0.058, theme.hasBreastplate ? armorMat : bodyMat);

    // Spherical joints at elbows, knees, shoulders, hands, feet
    const jointNodes = [
      { idx: NodeIdx.PELVIS, r: 0.125 },
      { idx: NodeIdx.L_SHOULDER, r: theme.hasShoulderPads ? 0.145 : 0.085 },
      { idx: NodeIdx.R_SHOULDER, r: theme.hasShoulderPads ? 0.145 : 0.085 },
      { idx: NodeIdx.L_ELBOW, r: 0.068 },
      { idx: NodeIdx.R_ELBOW, r: 0.068 },
      { idx: NodeIdx.L_HAND, r: 0.065 },
      { idx: NodeIdx.R_HAND, r: 0.065 },
      { idx: NodeIdx.L_KNEE, r: 0.078 },
      { idx: NodeIdx.R_KNEE, r: 0.078 },
      { idx: NodeIdx.L_FOOT, r: 0.082 },
      { idx: NodeIdx.R_FOOT, r: 0.082 },
    ];
    for (const jn of jointNodes) {
      const isPauldron =
        theme.hasShoulderPads && (jn.idx === NodeIdx.L_SHOULDER || jn.idx === NodeIdx.R_SHOULDER);
      const geo = isPauldron
        ? new THREE.SphereGeometry(jn.r * s, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.72)
        : new THREE.SphereGeometry(jn.r * s, 8, 7);
      const mesh = new THREE.Mesh(geo, isPauldron ? armorMat : jointMat);
      mesh.castShadow = true;
      this.group.add(mesh);
      this.joints.push({ mesh, idx: jn.idx });
    }

    // Detailed torso group (breastplate, belt, quiver, optional cape)
    this.torsoGroup = new THREE.Group();
    if (theme.hasBreastplate) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.32 * s, 0.44 * s, 0.44 * s), armorMat);
      plate.position.y = 0.06 * s;
      plate.castShadow = true;
      this.torsoGroup.add(plate);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.34 * s, 0.06 * s, 0.46 * s), accentMat);
      trim.position.y = 0.24 * s;
      this.torsoGroup.add(trim);
    } else {
      // Leather tunic sash
      const sash = new THREE.Mesh(new THREE.BoxGeometry(0.28 * s, 0.42 * s, 0.36 * s), armorMat);
      sash.position.y = 0.04 * s;
      sash.castShadow = true;
      this.torsoGroup.add(sash);
    }
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.32 * s, 0.08 * s, 0.4 * s), accentMat);
    belt.position.y = -0.18 * s;
    this.torsoGroup.add(belt);

    // Quiver with arrow fletching peeking out
    const quiver = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06 * s, 0.05 * s, 0.44 * s, 7),
      new THREE.MeshStandardMaterial({ color: 0x4b2f19, roughness: 0.85 })
    );
    quiver.position.set(-0.2 * s, 0.1 * s, 0.06 * s);
    quiver.rotation.z = 0.35;
    this.torsoGroup.add(quiver);
    for (let i = 0; i < 3; i++) {
      const fMat = new THREE.MeshStandardMaterial({ color: theme.accentColor, roughness: 0.65 });
      this.featherMats.push(fMat);
      const feather = new THREE.Mesh(
        new THREE.BoxGeometry(0.03 * s, 0.12 * s, 0.03 * s),
        fMat
      );
      feather.position.set((-0.27 - i * 0.02) * s, 0.35 * s, (0.04 + i * 0.025) * s);
      feather.rotation.z = 0.35;
      this.torsoGroup.add(feather);
    }

    // Optional flowing cape
    if (theme.capeColor !== undefined) {
      const capeGeo = new THREE.PlaneGeometry(0.46 * s, 0.88 * s, 1, 3);
      const capeMat = new THREE.MeshStandardMaterial({
        color: theme.capeColor,
        roughness: 0.88,
        side: THREE.DoubleSide,
      });
      this.capeMat = capeMat;
      this.capeMesh = new THREE.Mesh(capeGeo, capeMat);
      this.capeMesh.position.set(-0.24 * s, -0.16 * s, 0);
      this.capeMesh.rotation.y = Math.PI / 2;
      this.capeMesh.rotation.x = 0.2;
      this.capeMesh.castShadow = true;
      this.torsoGroup.add(this.capeMesh);
    }
    this.group.add(this.torsoGroup);

    // Composite Head & Custom Helmet
    this.headGroup = new THREE.Group();
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22 * s, 14, 12), bodyMat);
    skull.castShadow = true;
    this.headGroup.add(skull);

    // Glowing or expressive eyes facing +X
    const eyeColor = theme.emissiveEye ?? 0xf4eee0;
    const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor });
    this.eyeMat = eyeMat;
    for (const sz of [-0.075, 0.075]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03 * s, 6, 6), eyeMat);
      eye.position.set(0.19 * s, 0.03 * s, sz * s);
      this.headGroup.add(eye);
    }

    this.buildHelmet(theme, armorMat, accentMat, s);
    this.group.add(this.headGroup);

    // Composite Bow rig
    this.bowRig = buildBowRig(theme.bowWoodColor, theme.bowTrimColor, 0.92 * s);
    this.group.add(this.bowRig.group);

    // Contact shadow plane grounded under character
    const shGeo = new THREE.PlaneGeometry(1.5 * s, 1.5 * s);
    shGeo.rotateX(-Math.PI / 2);
    const shMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    this.contactShadow = new THREE.Mesh(shGeo, shMat);
    this.contactShadow.renderOrder = 1;
    this.group.add(this.contactShadow);

    // Energy shield dome (used by bosses during defensive / invulnerable phases)
    const domeGeo = new THREE.SphereGeometry(1.18 * s, 18, 14);
    const domeMat = new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.24,
      wireframe: false,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.shieldDome = new THREE.Mesh(domeGeo, domeMat);
    this.shieldDome.visible = false;
    this.group.add(this.shieldDome);
  }

  private buildHelmet(
    theme: CharacterTheme,
    armorMat: THREE.Material,
    accentMat: THREE.Material,
    s: number
  ): void {
    switch (theme.helmStyle) {
      case 'hero': {
        // Sleek fantasy ranger hood/helm with golden crest plume
        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(0.245 * s, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
          armorMat
        );
        cap.position.y = 0.02 * s;
        cap.castShadow = true;
        this.headGroup.add(cap);

        const brow = new THREE.Mesh(new THREE.TorusGeometry(0.23 * s, 0.025 * s, 6, 16), accentMat);
        brow.rotation.x = Math.PI / 2;
        brow.position.y = 0.06 * s;
        this.headGroup.add(brow);

        const plume = new THREE.Mesh(new THREE.ConeGeometry(0.065 * s, 0.34 * s, 6), accentMat);
        plume.position.set(-0.1 * s, 0.28 * s, 0);
        plume.rotation.z = 0.72;
        this.headGroup.add(plume);
        break;
      }
      case 'archer': {
        const brim = new THREE.Mesh(new THREE.ConeGeometry(0.29 * s, 0.22 * s, 8), armorMat);
        brim.position.y = 0.16 * s;
        this.headGroup.add(brim);
        break;
      }
      case 'fast': {
        const bandana = new THREE.Mesh(new THREE.TorusGeometry(0.225 * s, 0.032 * s, 6, 14), accentMat);
        bandana.rotation.x = Math.PI / 2;
        bandana.position.y = 0.07 * s;
        this.headGroup.add(bandana);

        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.26 * s, 0.06 * s, 0.04 * s), accentMat);
        tail.position.set(-0.3 * s, 0.02 * s, 0);
        tail.rotation.z = -0.3;
        this.headGroup.add(tail);
        break;
      }
      case 'knight': {
        const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * s, 0.25 * s, 0.34 * s, 10), armorMat);
        helm.position.y = 0.06 * s;
        this.headGroup.add(helm);

        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.1 * s, 0.06 * s, 0.3 * s), new THREE.MeshBasicMaterial({ color: 0x111111 }));
        visor.position.set(0.21 * s, 0.03 * s, 0);
        this.headGroup.add(visor);

        const crest = new THREE.Mesh(new THREE.BoxGeometry(0.32 * s, 0.12 * s, 0.05 * s), accentMat);
        crest.position.set(-0.02 * s, 0.25 * s, 0);
        this.headGroup.add(crest);
        break;
      }
      case 'heavy': {
        const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.21 * s, 0.28 * s, 0.32 * s, 8), armorMat);
        dome.position.y = 0.08 * s;
        this.headGroup.add(dome);
        for (const sz of [-1, 1]) {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055 * s, 0.24 * s, 6), accentMat);
          horn.position.set(0, 0.18 * s, sz * 0.25 * s);
          horn.rotation.x = sz * 0.85;
          this.headGroup.add(horn);
        }
        break;
      }
      case 'explosive': {
        const cowl = new THREE.Mesh(new THREE.ConeGeometry(0.26 * s, 0.34 * s, 7), armorMat);
        cowl.position.set(-0.05 * s, 0.2 * s, 0);
        cowl.rotation.z = 0.25;
        this.headGroup.add(cowl);
        break;
      }
      case 'elite': {
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * s, 0.23 * s, 0.2 * s, 6), armorMat);
        crown.position.y = 0.16 * s;
        this.headGroup.add(crown);
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.045 * s, 0.22 * s, 5), accentMat);
          spike.position.set(Math.cos(a) * 0.2 * s, 0.31 * s, Math.sin(a) * 0.2 * s);
          this.headGroup.add(spike);
        }
        break;
      }
      case 'boss': {
        const helm = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 * s, 0), armorMat);
        helm.position.y = 0.06 * s;
        this.headGroup.add(helm);
        // Massive curved obsidian-gold boss horns
        for (const sz of [-1, 1]) {
          const h1 = new THREE.Mesh(new THREE.ConeGeometry(0.075 * s, 0.42 * s, 6), accentMat);
          h1.position.set(0.02 * s, 0.24 * s, sz * 0.28 * s);
          h1.rotation.x = sz * 0.95;
          h1.rotation.z = -0.35;
          this.headGroup.add(h1);
        }
        // Crown halo spike
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08 * s, 0.35 * s, 5), accentMat);
        spike.position.set(0.04 * s, 0.38 * s, 0);
        this.headGroup.add(spike);
        break;
      }
    }
  }

  public syncFromRagdoll(
    body: RagdollBody,
    groundY: number,
    status: {
      frozen?: boolean;
      burning?: boolean;
      poisoned?: boolean;
      hitFlash?: number;
      bossGlowColor?: number | null;
      bossGlowIntensity?: number;
      shieldActive?: boolean;
      shieldColor?: number;
      stealthAlpha?: number;
    } = {}
  ): void {
    const nodes = body.nodes;

    // Update limb cylinders between paired particles
    for (const limb of this.limbs) {
      const na = nodes[limb.a];
      const nb = nodes[limb.b];
      _pA.set(na.x, na.y, na.z);
      _pB.set(nb.x, nb.y, nb.z);
      _mid.addVectors(_pA, _pB).multiplyScalar(0.5);
      _dir.subVectors(_pB, _pA);
      const len = _dir.length() || 0.001;
      _dir.multiplyScalar(1 / len);

      limb.mesh.position.copy(_mid);
      limb.mesh.scale.set(1, len, 1);
      _quat.setFromUnitVectors(_up, _dir);
      limb.mesh.quaternion.copy(_quat);
    }

    // Update joints
    for (const j of this.joints) {
      const n = nodes[j.idx];
      j.mesh.position.set(n.x, n.y, n.z);
    }

    // Orient torso group from pelvis -> chest
    const pel = nodes[NodeIdx.PELVIS];
    const ch = nodes[NodeIdx.CHEST];
    const nk = nodes[NodeIdx.NECK];
    const hd = nodes[NodeIdx.HEAD];

    _pA.set(pel.x, pel.y, pel.z);
    _pB.set(ch.x, ch.y, ch.z);
    _mid.addVectors(_pA, _pB).multiplyScalar(0.5);
    _dir.subVectors(_pB, _pA).normalize();
    this.torsoGroup.position.copy(_mid);
    _quat.setFromUnitVectors(_up, _dir);
    this.torsoGroup.quaternion.copy(_quat);
    if (body.facing < 0 && !body.isRagdoll) {
      this.torsoGroup.rotateY(Math.PI);
    }

    // Billow cape subtly
    if (this.capeMesh) {
      const flutter = Math.sin(body.animTime * 6) * 0.14 + Math.abs(body.rootVx) * 0.05;
      this.capeMesh.rotation.z = Math.min(0.65, flutter + (body.isRagdoll ? 0.35 : 0.12));
    }

    // Orient head group from neck -> head
    this.headGroup.position.set(hd.x, hd.y, hd.z);
    _pA.set(nk.x, nk.y, nk.z);
    _pB.set(hd.x, hd.y, hd.z);
    _dir.subVectors(_pB, _pA).normalize();
    _quat.setFromUnitVectors(_up, _dir);
    this.headGroup.quaternion.copy(_quat);
    if (!body.isRagdoll) {
      this.headGroup.rotateY(body.facing < 0 ? Math.PI : 0);
      const localPitch =
        body.facing > 0
          ? body.aimAngle
          : -Math.atan2(Math.sin(Math.PI - body.aimAngle), Math.cos(Math.PI - body.aimAngle));
      this.headGroup.rotateZ(Math.max(-0.45, Math.min(0.45, localPitch * 0.35)));
    }

    // Position and rotate bow at left hand (with subtle recoil kickback on release)
    const lh = nodes[NodeIdx.L_HAND];
    const recoil = body.isRagdoll ? 0 : body.bowRecoil;
    const kick = recoil * 0.14 * body.scale;
    this.bowRig.group.position.set(
      lh.x - Math.cos(body.aimAngle) * kick,
      lh.y - Math.sin(body.aimAngle) * kick,
      lh.z + 0.08
    );
    this.bowRig.group.rotation.set(0, 0, body.aimAngle);
    this.bowRig.updateDraw(body.isRagdoll ? 0 : body.drawCharge, recoil);

    // Update contact shadow on surface directly beneath pelvis
    const heightAbove = Math.max(0, pel.y - groundY);
    this.contactShadow.position.set(pel.x, groundY + 0.03, pel.z);
    const shScale = Math.max(0.35, 1.05 - heightAbove * 0.14);
    this.contactShadow.scale.setScalar(shScale);
    (this.contactShadow.material as THREE.MeshBasicMaterial).opacity =
      groundY > -10 ? Math.max(0, 0.55 - heightAbove * 0.1) : 0;

    // Boss defensive / invulnerability shield dome
    if (status.shieldActive && !body.isRagdoll) {
      this.shieldDome.visible = true;
      this.shieldDome.position.set(pel.x, pel.y + 0.38 * body.scale, pel.z);
      const dm = this.shieldDome.material as THREE.MeshBasicMaterial;
      dm.color.setHex(status.shieldColor ?? 0xc084fc);
      dm.opacity = 0.2 + Math.sin(body.animTime * 10) * 0.08;
      this.shieldDome.rotation.y += 0.03;
    } else {
      this.shieldDome.visible = false;
    }

    // Status tint / hit flash / boss phase glow feedback
    const tint =
      status.hitFlash && status.hitFlash > 0
        ? 0xffffff
        : status.frozen
          ? 0x7fd8ff
          : status.burning
            ? 0xff7426
            : status.poisoned
              ? 0x74e05a
              : null;

    for (let i = 0; i < this.statusMaterials.length; i++) {
      const m = this.statusMaterials[i];
      if (tint !== null) {
        m.color.setHex(tint);
        m.emissive.setHex(status.hitFlash && status.hitFlash > 0 ? 0xff4422 : tint);
        m.emissiveIntensity = status.hitFlash && status.hitFlash > 0 ? 0.55 : 0.28;
      } else if (status.bossGlowColor !== undefined && status.bossGlowColor !== null) {
        m.color.setHex(this.originalColors[i]);
        m.emissive.setHex(status.bossGlowColor);
        m.emissiveIntensity = status.bossGlowIntensity ?? 0.35;
      } else {
        m.color.setHex(this.originalColors[i]);
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
      }
      if (status.stealthAlpha !== undefined && status.stealthAlpha < 0.99) {
        m.transparent = true;
        m.opacity = Math.max(0.14, status.stealthAlpha);
      } else if (m.transparent) {
        m.opacity = 1;
        m.transparent = false;
      }
    }
    this.bowRig.group.visible = (status.stealthAlpha ?? 1) > 0.25;
  }

  public setBowArrowType(type: ArrowType): void {
    this.bowRig.setArrowType(type);
  }

  public applySkinColors(colors: {
    armorColor: number;
    accentColor: number;
    capeColor: number;
    eyeColor: number;
    bowWoodColor: number;
    bowTrimColor: number;
  }): void {
    this.originalColors[1] = colors.armorColor;
    if (this.statusMaterials[1]) {
      this.statusMaterials[1].color.setHex(colors.armorColor);
    }
    this.accentMat.color.setHex(colors.accentColor);
    if (this.capeMat) this.capeMat.color.setHex(colors.capeColor);
    this.eyeMat.color.setHex(colors.eyeColor);
    for (const fm of this.featherMats) fm.color.setHex(colors.accentColor);
    // Re-tint bow rig wood/trim if exposed on the group
    this.bowRig.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.userData?.bowRole === 'wood' && (mesh.material as THREE.MeshStandardMaterial).color) {
          (mesh.material as THREE.MeshStandardMaterial).color.setHex(colors.bowWoodColor);
        } else if (mesh.userData?.bowRole === 'trim' && (mesh.material as THREE.MeshStandardMaterial).color) {
          (mesh.material as THREE.MeshStandardMaterial).color.setHex(colors.bowTrimColor);
        }
      }
    });
  }

  private disposeMeshTree(root: THREE.Object3D): void {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) geos.add(mesh.geometry);
        const m = mesh.material;
        if (Array.isArray(m)) m.forEach((mm) => mats.add(mm));
        else if (m) mats.add(m);
      }
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  }

  public attachStuckArrow(arrowMesh: THREE.Object3D, zone: 'head' | 'torso' | 'limb', worldPos: THREE.Vector3, worldQuat: THREE.Quaternion): void {
    const parent = zone === 'head' ? this.headGroup : this.torsoGroup;
    parent.updateMatrixWorld(true);
    parent.attach(arrowMesh);
    // Re-sync slightly tighter into the body so it feels truly embedded
    arrowMesh.position.multiplyScalar(0.88);
    void worldPos;
    void worldQuat;
    this.stuckArrows.push(arrowMesh);
    if (this.stuckArrows.length > 10) {
      const old = this.stuckArrows.shift();
      if (old) {
        old.parent?.remove(old);
        this.disposeMeshTree(old);
      }
    }
  }

  public clearStuckArrows(): void {
    for (const a of this.stuckArrows) {
      a.parent?.remove(a);
      this.disposeMeshTree(a);
    }
    this.stuckArrows = [];
  }

  public dispose(): void {
    this.clearStuckArrows();
    this.disposeMeshTree(this.group);
  }
}
