import * as THREE from 'three';
import { ArrowType } from './types';

export interface ArrowSpec {
  type: ArrowType;
  label: string;
  shortLabel: string;
  damageMultiplier: number;
  knockbackMultiplier: number;
  speedMultiplier: number;
  gravityMultiplier: number;
  armorPierce: number;
  color: number;
  glowHex: string;
  trailColor: number;
  costCoins: number; // cost for bundle of 5 in Armory
  costSkulls: number; // cost for bundle of 8 in Armory (using Skulls)
  unlockSkulls: number; // early unlock cost in Skulls (also unlocked via level reward)
  unlockLevel: number; // level completion that rewards/unlocks this arrow (0 = unlocked)
  infinite?: boolean;
  shotCount?: number;
  spreadStep?: number;
  pierces?: boolean;
  homing?: boolean;
  rapid?: boolean;
  legendary?: boolean;
  spin?: boolean;
  rainbow?: boolean;
  blastRadius?: number;
  chainBlasts?: number;
  description: string;
}

export const ARROW_SPECS: Record<ArrowType, ArrowSpec> = {
  [ArrowType.NORMAL]: {
    type: ArrowType.NORMAL,
    label: 'Normal Arrow',
    shortLabel: 'Normal',
    damageMultiplier: 1.0,
    knockbackMultiplier: 1.0,
    speedMultiplier: 1.0,
    gravityMultiplier: 1.0,
    armorPierce: 0,
    color: 0xd9d2c5,
    glowHex: '#d9d2c5',
    trailColor: 0xf4eee0,
    costCoins: 0,
    costSkulls: 0,
    unlockSkulls: 0,
    unlockLevel: 0,
    infinite: true,
    description: 'Balanced steel broadhead with crisp velocity.',
  },
  [ArrowType.FIRE]: {
    type: ArrowType.FIRE,
    label: 'Fire Arrow',
    shortLabel: 'Fire',
    damageMultiplier: 1.25,
    knockbackMultiplier: 1.15,
    speedMultiplier: 0.98,
    gravityMultiplier: 1.0,
    armorPierce: 4,
    color: 0xff6b22,
    glowHex: '#ff6b22',
    trailColor: 0xff8c2a,
    costCoins: 35,
    costSkulls: 2,
    unlockSkulls: 0,
    unlockLevel: 0,
    description: 'Ignites targets for burning damage over time.',
  },
  [ArrowType.ICE]: {
    type: ArrowType.ICE,
    label: 'Ice Arrow',
    shortLabel: 'Ice',
    damageMultiplier: 1.1,
    knockbackMultiplier: 0.9,
    speedMultiplier: 1.06,
    gravityMultiplier: 0.94,
    armorPierce: 4,
    color: 0x5cd1ff,
    glowHex: '#5cd1ff',
    trailColor: 0x9be6ff,
    costCoins: 40,
    costSkulls: 2,
    unlockSkulls: 0,
    unlockLevel: 0,
    description: 'Temporarily freezes and slows enemies on impact.',
  },
  [ArrowType.ELECTRIC]: {
    type: ArrowType.ELECTRIC,
    label: 'Electric Arrow',
    shortLabel: 'Volt',
    damageMultiplier: 1.32,
    knockbackMultiplier: 1.2,
    speedMultiplier: 1.14,
    gravityMultiplier: 0.85,
    armorPierce: 14,
    color: 0x45f3ff,
    glowHex: '#45f3ff',
    trailColor: 0x8ef9ff,
    costCoins: 55,
    costSkulls: 3,
    unlockSkulls: 6,
    unlockLevel: 3,
    description: 'High-speed bolt that arcs lightning to nearby foes.',
  },
  [ArrowType.EXPLOSIVE]: {
    type: ArrowType.EXPLOSIVE,
    label: 'Explosive Arrow',
    shortLabel: 'Blast',
    damageMultiplier: 1.65,
    knockbackMultiplier: 2.35,
    speedMultiplier: 0.88,
    gravityMultiplier: 1.08,
    armorPierce: 20,
    color: 0xff3b2f,
    glowHex: '#ff3b2f',
    trailColor: 0xffb347,
    costCoins: 65,
    costSkulls: 4,
    unlockSkulls: 8,
    unlockLevel: 5,
    description: 'Detonates on impact, launching ragdolls skyward.',
  },
  [ArrowType.POISON]: {
    type: ArrowType.POISON,
    label: 'Poison Arrow',
    shortLabel: 'Poison',
    damageMultiplier: 0.95,
    knockbackMultiplier: 0.85,
    speedMultiplier: 1.02,
    gravityMultiplier: 0.98,
    armorPierce: 10,
    color: 0x70e052,
    glowHex: '#70e052',
    trailColor: 0x8ef264,
    costCoins: 45,
    costSkulls: 2,
    unlockSkulls: 4,
    unlockLevel: 1,
    description: 'Releases toxic poison clouds and drains health over time.',
  },
  [ArrowType.HEAVY]: {
    type: ArrowType.HEAVY,
    label: 'Heavy Arrow',
    shortLabel: 'Heavy',
    damageMultiplier: 1.52,
    knockbackMultiplier: 2.55,
    speedMultiplier: 0.84,
    gravityMultiplier: 1.32,
    armorPierce: 28,
    color: 0xb8b2a6,
    glowHex: '#c7b89c',
    trailColor: 0xd6cab4,
    costCoins: 50,
    costSkulls: 3,
    unlockSkulls: 5,
    unlockLevel: 2,
    description: 'Weighted siege bolt with huge knockback and armor pierce.',
  },
  [ArrowType.DOUBLE]: {
    type: ArrowType.DOUBLE,
    label: 'Double Arrow Shot',
    shortLabel: 'Double',
    damageMultiplier: 0.86,
    knockbackMultiplier: 1.05,
    speedMultiplier: 1.04,
    gravityMultiplier: 0.98,
    armorPierce: 6,
    color: 0xf59e0b,
    glowHex: '#f59e0b',
    trailColor: 0xfcd34d,
    costCoins: 60,
    costSkulls: 3,
    unlockSkulls: 7,
    unlockLevel: 11,
    shotCount: 2,
    spreadStep: 0.048,
    legendary: true,
    description: 'Twin precision arrows released simultaneously.',
  },
  [ArrowType.TRIPLE]: {
    type: ArrowType.TRIPLE,
    label: 'Triple Arrow Shot',
    shortLabel: 'Triple',
    damageMultiplier: 0.78,
    knockbackMultiplier: 0.95,
    speedMultiplier: 1.02,
    gravityMultiplier: 1.0,
    armorPierce: 4,
    color: 0xf2c94c,
    glowHex: '#f2c94c',
    trailColor: 0xffe07d,
    costCoins: 58,
    costSkulls: 3,
    unlockSkulls: 7,
    unlockLevel: 4,
    shotCount: 3,
    spreadStep: 0.088,
    description: 'Fires a spread fan of three golden arrows at once.',
  },
  [ArrowType.FIVE_SPREAD]: {
    type: ArrowType.FIVE_SPREAD,
    label: 'Five Arrow Spread',
    shortLabel: '5-Shot',
    damageMultiplier: 0.72,
    knockbackMultiplier: 1.05,
    speedMultiplier: 1.06,
    gravityMultiplier: 0.96,
    armorPierce: 10,
    color: 0xff4f6d,
    glowHex: '#ff4f6d',
    trailColor: 0xff9a62,
    costCoins: 95,
    costSkulls: 5,
    unlockSkulls: 12,
    unlockLevel: 12,
    shotCount: 5,
    spreadStep: 0.082,
    legendary: true,
    description: 'Legendary wide volley unleashing five blazing arrows.',
  },
  [ArrowType.RAPID]: {
    type: ArrowType.RAPID,
    label: 'Rapid Fire Bow',
    shortLabel: 'Rapid',
    damageMultiplier: 0.88,
    knockbackMultiplier: 0.82,
    speedMultiplier: 1.18,
    gravityMultiplier: 0.88,
    armorPierce: 8,
    color: 0x34d399,
    glowHex: '#34d399',
    trailColor: 0x6ee7b7,
    costCoins: 75,
    costSkulls: 4,
    unlockSkulls: 9,
    unlockLevel: 11,
    rapid: true,
    legendary: true,
    description: 'Blistering draw speed for relentless rapid volleys.',
  },
  [ArrowType.PIERCING]: {
    type: ArrowType.PIERCING,
    label: 'Piercing Arrow',
    shortLabel: 'Pierce',
    damageMultiplier: 1.42,
    knockbackMultiplier: 1.5,
    speedMultiplier: 1.24,
    gravityMultiplier: 0.78,
    armorPierce: 45,
    color: 0x60a5fa,
    glowHex: '#60a5fa',
    trailColor: 0xbfdbfe,
    costCoins: 85,
    costSkulls: 4,
    unlockSkulls: 10,
    unlockLevel: 11,
    pierces: true,
    legendary: true,
    description: 'High-velocity lance that punches through shields and foes.',
  },
  [ArrowType.HOMING]: {
    type: ArrowType.HOMING,
    label: 'Homing Arrow',
    shortLabel: 'Homing',
    damageMultiplier: 1.38,
    knockbackMultiplier: 1.28,
    speedMultiplier: 1.12,
    gravityMultiplier: 0.35,
    armorPierce: 24,
    color: 0xc084fc,
    glowHex: '#c084fc',
    trailColor: 0xe879f9,
    costCoins: 110,
    costSkulls: 5,
    unlockSkulls: 14,
    unlockLevel: 12,
    homing: true,
    legendary: true,
    description: 'Legendary seeker bolt that bends mid-flight toward enemies.',
  },
  [ArrowType.EMPEROR]: {
    type: ArrowType.EMPEROR,
    label: 'Legendary Emperor Bow',
    shortLabel: 'Emperor',
    damageMultiplier: 1.85,
    knockbackMultiplier: 2.2,
    speedMultiplier: 1.26,
    gravityMultiplier: 0.45,
    armorPierce: 55,
    color: 0xffd700,
    glowHex: '#ffd700',
    trailColor: 0xff5a26,
    costCoins: 160,
    costSkulls: 8,
    unlockSkulls: 25,
    unlockLevel: 20,
    shotCount: 3,
    spreadStep: 0.065,
    pierces: true,
    homing: true,
    rapid: true,
    legendary: true,
    description: 'Supreme golden-black imperial volley: homing, piercing, rapid & explosive.',
  },
  [ArrowType.RAINBOW]: {
    type: ArrowType.RAINBOW,
    label: 'Rainbow Prism Arrow',
    shortLabel: 'Color',
    damageMultiplier: 1.38,
    knockbackMultiplier: 1.35,
    speedMultiplier: 1.15,
    gravityMultiplier: 0.85,
    armorPierce: 18,
    color: 0xf472b6,
    glowHex: '#f472b6',
    trailColor: 0x38bdf8,
    costCoins: 0,
    costSkulls: 0,
    unlockSkulls: 0,
    unlockLevel: 0,
    infinite: true,
    rainbow: true,
    shotCount: 3,
    spreadStep: 0.055,
    description: 'Infinite multi-color prismatic volley cycling through fire, ice, shock & arcane trails.',
  },
  [ArrowType.KNIFE]: {
    type: ArrowType.KNIFE,
    label: 'Throwing Knife',
    shortLabel: 'Knife',
    damageMultiplier: 1.35,
    knockbackMultiplier: 1.05,
    speedMultiplier: 1.32,
    gravityMultiplier: 0.72,
    armorPierce: 26,
    color: 0xe2e8f0,
    glowHex: '#ef4444',
    trailColor: 0xf87171,
    costCoins: 45,
    costSkulls: 2,
    unlockSkulls: 0,
    unlockLevel: 0,
    spin: true,
    rapid: true,
    pierces: true,
    shotCount: 2,
    spreadStep: 0.05,
    description: 'Twin razor-sharp spinning steel knives that slice straight through enemies.',
  },
  [ArrowType.BULLET]: {
    type: ArrowType.BULLET,
    label: 'Blaster Gun',
    shortLabel: 'Gun',
    damageMultiplier: 0.92,
    knockbackMultiplier: 0.95,
    speedMultiplier: 1.65,
    gravityMultiplier: 0.12,
    armorPierce: 22,
    color: 0xfacc15,
    glowHex: '#facc15',
    trailColor: 0xfef08a,
    costCoins: 55,
    costSkulls: 3,
    unlockSkulls: 0,
    unlockLevel: 0,
    rapid: true,
    shotCount: 3,
    spreadStep: 0.032,
    description: 'Rapid 3-round golden blaster burst with blazing speed and laser-flat arc.',
  },
  [ArrowType.SWORD]: {
    type: ArrowType.SWORD,
    label: 'Royal Greatsword',
    shortLabel: 'Sword',
    damageMultiplier: 1.95,
    knockbackMultiplier: 2.0,
    speedMultiplier: 1.08,
    gravityMultiplier: 0.85,
    armorPierce: 35,
    color: 0x60a5fa,
    glowHex: '#60a5fa',
    trailColor: 0x93c5fd,
    costCoins: 65,
    costSkulls: 3,
    unlockSkulls: 0,
    unlockLevel: 0,
    spin: true,
    pierces: true,
    legendary: true,
    description: 'Hurled spinning broadsword that cleaves cleanly through armored enemies.',
  },
  [ArrowType.BOMB]: {
    type: ArrowType.BOMB,
    label: 'Iron Bomb',
    shortLabel: 'Bomb',
    damageMultiplier: 2.15,
    knockbackMultiplier: 2.8,
    speedMultiplier: 0.78,
    gravityMultiplier: 1.18,
    armorPierce: 30,
    color: 0xff5a1f,
    glowHex: '#ff5a1f',
    trailColor: 0xfb923c,
    costCoins: 70,
    costSkulls: 3,
    unlockSkulls: 0,
    unlockLevel: 0,
    spin: true,
    blastRadius: 4.9,
    description: 'Heavy lobbed iron bomb causing a massive fiery shockwave explosion.',
  },
  [ArrowType.DYNAMITE]: {
    type: ArrowType.DYNAMITE,
    label: 'Dynamite TNT',
    shortLabel: 'TNT',
    damageMultiplier: 1.9,
    knockbackMultiplier: 2.6,
    speedMultiplier: 0.84,
    gravityMultiplier: 1.12,
    armorPierce: 28,
    color: 0xef4444,
    glowHex: '#ef4444',
    trailColor: 0xfde047,
    costCoins: 80,
    costSkulls: 4,
    unlockSkulls: 0,
    unlockLevel: 0,
    spin: true,
    blastRadius: 4.2,
    chainBlasts: 3,
    legendary: true,
    description: 'Strapped TNT dynamite bundle that unleashes triple chain explosions!',
  },
  [ArrowType.AXE]: {
    type: ArrowType.AXE,
    label: 'Battle Axe',
    shortLabel: 'Axe',
    damageMultiplier: 2.25,
    knockbackMultiplier: 3.1,
    speedMultiplier: 0.94,
    gravityMultiplier: 1.04,
    armorPierce: 42,
    color: 0xf97316,
    glowHex: '#fb923c',
    trailColor: 0xfdba74,
    costCoins: 75,
    costSkulls: 3,
    unlockSkulls: 0,
    unlockLevel: 0,
    spin: true,
    pierces: true,
    legendary: true,
    description: 'Massive spinning double-headed war axe with devastating armor shred.',
  },
  [ArrowType.DRAGON]: {
    type: ArrowType.DRAGON,
    label: 'Dragon Bow',
    shortLabel: 'Dragon',
    damageMultiplier: 1.72,
    knockbackMultiplier: 2.2,
    speedMultiplier: 1.18,
    gravityMultiplier: 0.72,
    armorPierce: 38,
    color: 0xff5a1f,
    glowHex: '#ff5a1f',
    trailColor: 0xff8c2a,
    costCoins: 140,
    costSkulls: 6,
    unlockSkulls: 20,
    unlockLevel: 30,
    shotCount: 3,
    spreadStep: 0.072,
    blastRadius: 3.6,
    legendary: true,
    description: 'Unleashes three scorching dragon-fang arrows that ignite and detonate on impact.',
  },
  [ArrowType.LASER]: {
    type: ArrowType.LASER,
    label: 'Laser Bow',
    shortLabel: 'Laser',
    damageMultiplier: 1.62,
    knockbackMultiplier: 1.55,
    speedMultiplier: 1.92,
    gravityMultiplier: 0.05,
    armorPierce: 60,
    color: 0x22d3ee,
    glowHex: '#22d3ee',
    trailColor: 0x67e8f9,
    costCoins: 150,
    costSkulls: 6,
    unlockSkulls: 22,
    unlockLevel: 35,
    rapid: true,
    pierces: true,
    shotCount: 2,
    spreadStep: 0.032,
    legendary: true,
    description: 'Blazing twin neon beam bolts with near-zero drop that pierce armor and chain shock.',
  },
  [ArrowType.SHADOW]: {
    type: ArrowType.SHADOW,
    label: 'Shadow Bow',
    shortLabel: 'Shadow',
    damageMultiplier: 1.82,
    knockbackMultiplier: 1.95,
    speedMultiplier: 1.32,
    gravityMultiplier: 0.3,
    armorPierce: 55,
    color: 0xa855f7,
    glowHex: '#a855f7',
    trailColor: 0xc084fc,
    costCoins: 165,
    costSkulls: 7,
    unlockSkulls: 26,
    unlockLevel: 40,
    homing: true,
    pierces: true,
    shotCount: 2,
    spreadStep: 0.068,
    legendary: true,
    description: 'Twin dark-realm seeker arrows that bend toward targets and slice straight through shields.',
  },
  [ArrowType.COSMIC]: {
    type: ArrowType.COSMIC,
    label: 'Cosmic Bow',
    shortLabel: 'Cosmic',
    damageMultiplier: 1.96,
    knockbackMultiplier: 2.35,
    speedMultiplier: 1.4,
    gravityMultiplier: 0.18,
    armorPierce: 65,
    color: 0x38bdf8,
    glowHex: '#38bdf8',
    trailColor: 0x818cf8,
    costCoins: 185,
    costSkulls: 8,
    unlockSkulls: 30,
    unlockLevel: 45,
    homing: true,
    rapid: true,
    shotCount: 3,
    spreadStep: 0.065,
    blastRadius: 3.9,
    legendary: true,
    description: 'Starfall triple volley of homing cosmic lances that trigger lightning and stardust blasts.',
  },
  [ArrowType.GOD]: {
    type: ArrowType.GOD,
    label: 'Legendary God Bow',
    shortLabel: 'God',
    damageMultiplier: 2.35,
    knockbackMultiplier: 2.9,
    speedMultiplier: 1.55,
    gravityMultiplier: 0.12,
    armorPierce: 85,
    color: 0xffd700,
    glowHex: '#ffd700',
    trailColor: 0xfef08a,
    costCoins: 240,
    costSkulls: 10,
    unlockSkulls: 45,
    unlockLevel: 50,
    shotCount: 5,
    spreadStep: 0.072,
    homing: true,
    pierces: true,
    rapid: true,
    blastRadius: 4.4,
    legendary: true,
    description: 'Ultimate five-arrow golden divine volley combining homing, piercing, lightning & explosions.',
  },
};

export const ARROW_ORDER: ArrowType[] = [
  ArrowType.NORMAL,
  ArrowType.RAINBOW,
  ArrowType.KNIFE,
  ArrowType.BULLET,
  ArrowType.SWORD,
  ArrowType.BOMB,
  ArrowType.DYNAMITE,
  ArrowType.AXE,
  ArrowType.FIRE,
  ArrowType.ICE,
  ArrowType.ELECTRIC,
  ArrowType.EXPLOSIVE,
  ArrowType.POISON,
  ArrowType.HEAVY,
  ArrowType.DOUBLE,
  ArrowType.TRIPLE,
  ArrowType.FIVE_SPREAD,
  ArrowType.RAPID,
  ArrowType.PIERCING,
  ArrowType.HOMING,
  ArrowType.EMPEROR,
  ArrowType.DRAGON,
  ArrowType.LASER,
  ArrowType.SHADOW,
  ArrowType.COSMIC,
  ArrowType.GOD,
];

/**
 * Creates a detailed composite 3D arrow aligned along +X (tip at +0.68, nock at -0.58).
 */
export function buildArrowMesh(type: ArrowType, scale = 1): THREE.Group {
  const spec = ARROW_SPECS[type];
  const group = new THREE.Group();

  // Bespoke 3D weapon silhouettes (Knife, Bullet, Sword, Bomb, Dynamite, Battle Axe)
  if (type === ArrowType.KNIFE) {
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x334155, emissiveIntensity: 0.2, roughness: 0.14, metalness: 0.96 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.72 });
    const guardMat = new THREE.MeshStandardMaterial({ color: 0xd9a841, roughness: 0.25, metalness: 0.9 });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.032), bladeMat);
    blade.position.x = 0.2;
    group.add(blade);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 4).rotateZ(-Math.PI / 2), bladeMat);
    tip.scale.set(1, 0.9, 0.3);
    tip.position.x = 0.65;
    group.add(tip);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.09), guardMat);
    guard.position.x = -0.15;
    group.add(guard);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.36, 8).rotateZ(Math.PI / 2), gripMat);
    handle.position.x = -0.35;
    group.add(handle);
    group.scale.setScalar(scale * 1.15);
    return group;
  }

  if (type === ArrowType.BULLET) {
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.85, roughness: 0.18, metalness: 0.94 });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.34, 10).rotateZ(Math.PI / 2), brassMat);
    casing.position.x = -0.08;
    group.add(casing);
    const slug = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.28, 10).rotateZ(-Math.PI / 2), brassMat);
    slug.position.x = 0.22;
    group.add(slug);
    const tracer = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.04), coreMat);
    tracer.position.x = -0.35;
    group.add(tracer);
    group.scale.setScalar(scale * 1.25);
    return group;
  }

  if (type === ArrowType.SWORD) {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, emissive: 0x3b82f6, emissiveIntensity: 0.45, roughness: 0.12, metalness: 0.98 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.92 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.17, 0.042), steelMat);
    blade.position.x = 0.22;
    group.add(blade);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.32, 4).rotateZ(-Math.PI / 2), steelMat);
    tip.scale.set(1, 0.95, 0.35);
    tip.position.x = 0.9;
    group.add(tip);
    const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.52, 0.12), goldMat);
    crossguard.position.x = -0.31;
    group.add(crossguard);
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.048, 0.36, 8).rotateZ(Math.PI / 2), gripMat);
    hilt.position.x = -0.52;
    group.add(hilt);
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), goldMat);
    pommel.position.x = -0.73;
    group.add(pommel);
    group.scale.setScalar(scale * 1.05);
    return group;
  }

  if (type === ArrowType.BOMB) {
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.35, metalness: 0.85 });
    const glowMat = new THREE.MeshStandardMaterial({ color: 0xff5a1f, emissive: 0xff3b00, emissiveIntensity: 1.85, roughness: 0.2 });
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), ironMat);
    group.add(sphere);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 8, 18), glowMat);
    group.add(band);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.14, 10), ironMat);
    cap.position.y = 0.32;
    group.add(cap);
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 6), new THREE.MeshStandardMaterial({ color: 0xc29c6d, roughness: 0.9 }));
    fuse.position.set(0.05, 0.45, 0);
    fuse.rotation.z = -0.45;
    group.add(fuse);
    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), sparkMat);
    spark.position.set(0.11, 0.56, 0);
    group.add(spark);
    group.scale.setScalar(scale * 1.05);
    return group;
  }

  if (type === ArrowType.DYNAMITE) {
    const tntMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.45, roughness: 0.52 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35, metalness: 0.85 });
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (const [oy, oz] of [[0.08, 0], [-0.06, 0.08], [-0.06, -0.08]] as const) {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.72, 10).rotateZ(Math.PI / 2), tntMat);
      stick.position.set(0, oy, oz);
      group.add(stick);
    }
    for (const bx of [-0.18, 0.18]) {
      const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.06, 12).rotateZ(Math.PI / 2), bandMat);
      strap.position.x = bx;
      group.add(strap);
    }
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 6).rotateZ(-0.9), new THREE.MeshStandardMaterial({ color: 0xd6d3d1 }));
    fuse.position.set(-0.44, 0.12, 0);
    group.add(fuse);
    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), sparkMat);
    spark.position.set(-0.55, 0.22, 0);
    group.add(spark);
    group.scale.setScalar(scale * 1.12);
    return group;
  }

  if (type === ArrowType.AXE) {
    const haftMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.78 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0xf97316, emissiveIntensity: 0.28, roughness: 0.2, metalness: 0.94 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.9 });
    const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 1.24, 8), haftMat);
    haft.position.y = -0.04;
    group.add(haft);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.12), goldMat);
    collar.position.y = 0.34;
    group.add(collar);
    for (const sx of [-1, 1]) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.045), steelMat);
      blade.position.set(sx * 0.26, 0.34, 0);
      group.add(blade);
      const edge = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.036, 12, 1, false, 0, Math.PI).rotateX(Math.PI / 2), steelMat);
      edge.position.set(sx * 0.42, 0.34, 0);
      edge.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
      group.add(edge);
    }
    group.scale.setScalar(scale * 1.05);
    return group;
  }

  if (type === ArrowType.RAINBOW) {
    const rainbowColors = [0xff3b30, 0xff9500, 0xffea00, 0x34d399, 0x38bdf8, 0xc084fc];
    const segLen = 1.14 / rainbowColors.length;
    rainbowColors.forEach((col, idx) => {
      const segGeo = new THREE.CylinderGeometry(0.028, 0.026, segLen + 0.01, 7).rotateZ(Math.PI / 2);
      const segMat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.72,
        roughness: 0.25,
        metalness: 0.45,
      });
      const seg = new THREE.Mesh(segGeo, segMat);
      seg.position.x = -0.52 + idx * segLen + segLen * 0.5;
      group.add(seg);
    });
    const tipMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xec4899,
      emissiveIntensity: 1.5,
      roughness: 0.12,
      metalness: 0.85,
    });
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.28, 5).rotateZ(-Math.PI / 2), tipMat);
    tip.position.x = 0.68;
    group.add(tip);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.016, 6, 16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    halo.rotation.y = Math.PI / 2;
    halo.position.x = 0.48;
    group.add(halo);
    const vaneColors = [0xff3b30, 0x34d399, 0x38bdf8];
    const vaneGeo = new THREE.BoxGeometry(0.26, 0.088, 0.014);
    for (let i = 0; i < 3; i++) {
      const vane = new THREE.Mesh(vaneGeo, new THREE.MeshBasicMaterial({ color: vaneColors[i] }));
      const ang = (i * Math.PI * 2) / 3;
      vane.position.set(-0.44, Math.cos(ang) * 0.052, Math.sin(ang) * 0.052);
      vane.rotation.x = ang;
      group.add(vane);
    }
    group.scale.setScalar(scale * 1.06);
    return group;
  }

  if (type === ArrowType.DRAGON) {
    const scaleMat = new THREE.MeshStandardMaterial({ color: 0x3b0f0c, emissive: 0xff3b00, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.72 });
    const fireMat = new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff5a1f, emissiveIntensity: 1.9, roughness: 0.15 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 1.2, 6).rotateZ(Math.PI / 2), scaleMat);
    group.add(shaft);
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 5).rotateZ(-Math.PI / 2), fireMat);
    fang.position.x = 0.68;
    group.add(fang);
    for (const sy of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.075, 0.022), fireMat);
      wing.position.set(0.42, sy * 0.11, 0);
      wing.rotation.z = sy * -0.58;
      group.add(wing);
    }
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.11, 0.018), fireMat);
    tail.position.x = -0.46;
    group.add(tail);
    group.scale.setScalar(scale * 1.12);
    return group;
  }

  if (type === ArrowType.LASER) {
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    const glowMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 2.2, transparent: true, opacity: 0.85, roughness: 0.1 });
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.55, 8).rotateZ(Math.PI / 2), coreMat);
    group.add(core);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 1.48, 8).rotateZ(Math.PI / 2), glowMat);
    group.add(beam);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.28, 8).rotateZ(-Math.PI / 2), coreMat);
    tip.position.x = 0.78;
    group.add(tip);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 16), glowMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = 0.36;
    group.add(ring);
    group.scale.setScalar(scale * 1.14);
    return group;
  }

  if (type === ArrowType.SHADOW) {
    const voidMat = new THREE.MeshStandardMaterial({ color: 0x0f071f, emissive: 0x581c87, emissiveIntensity: 0.65, roughness: 0.2, metalness: 0.9 });
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0xa855f7, emissiveIntensity: 2.0, roughness: 0.14 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 1.24, 6).rotateZ(Math.PI / 2), voidMat);
    group.add(shaft);
    const blade = new THREE.Mesh(new THREE.OctahedronGeometry(0.125, 0), edgeMat);
    blade.scale.set(2.0, 0.72, 0.45);
    blade.position.x = 0.64;
    group.add(blade);
    for (const sy of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.016), edgeMat);
      fin.position.set(-0.38, sy * 0.085, 0);
      fin.rotation.z = sy * 0.32;
      group.add(fin);
    }
    group.scale.setScalar(scale * 1.1);
    return group;
  }

  if (type === ArrowType.COSMIC) {
    const starMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 2.1, roughness: 0.1 });
    const nebulaMat = new THREE.MeshStandardMaterial({ color: 0x818cf8, emissive: 0x6366f1, emissiveIntensity: 1.5, roughness: 0.18 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, 1.28, 8).rotateZ(Math.PI / 2), nebulaMat);
    group.add(shaft);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), starMat);
    crystal.scale.set(1.65, 0.85, 0.85);
    crystal.position.x = 0.68;
    group.add(crystal);
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.016, 6, 18), starMat);
    ringA.rotation.set(0.6, Math.PI / 2, 0);
    ringA.position.x = 0.42;
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.016, 6, 18), nebulaMat);
    ringB.rotation.set(-0.6, Math.PI / 2, 0.8);
    ringB.position.x = 0.42;
    group.add(ringA, ringB);
    group.scale.setScalar(scale * 1.14);
    return group;
  }

  if (type === ArrowType.GOD) {
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xf59e0b, emissiveIntensity: 1.9, roughness: 0.1, metalness: 0.96 });
    const onyxMat = new THREE.MeshStandardMaterial({ color: 0x110c0a, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.2, metalness: 0.92 });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfffef0 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 1.4, 8).rotateZ(Math.PI / 2), onyxMat);
    group.add(shaft);
    const spear = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.44, 4).rotateZ(-Math.PI / 2), goldMat);
    spear.position.x = 0.78;
    group.add(spear);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), coreMat);
    core.position.x = 0.52;
    group.add(core);
    for (const sy of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.068, 0.024), goldMat);
      wing.position.set(0.42, sy * 0.14, 0);
      wing.rotation.z = sy * -0.52;
      group.add(wing);
    }
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 8, 22), goldMat);
    halo.rotation.y = Math.PI / 2;
    halo.position.x = 0.32;
    group.add(halo);
    group.scale.setScalar(scale * 1.18);
    return group;
  }

  const isHeavy = type === ArrowType.HEAVY;
  const shaftRadius = isHeavy ? 0.036 : 0.022;
  const shaftGeo = new THREE.CylinderGeometry(shaftRadius, shaftRadius * 0.92, 1.12, 6);
  shaftGeo.rotateZ(Math.PI / 2);
  const shaftMat = new THREE.MeshStandardMaterial({
    color:
      type === ArrowType.TRIPLE
        ? 0x6f5023
        : isHeavy
          ? 0x2b2420
          : type === ArrowType.ELECTRIC
            ? 0x223847
            : 0x5c3c22,
    roughness: isHeavy ? 0.55 : 0.78,
    metalness: isHeavy || type === ArrowType.ELECTRIC ? 0.35 : 0.05,
  });
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  shaft.castShadow = true;
  group.add(shaft);

  // Brass / steel ferrule collar near tip
  const collarGeo = new THREE.CylinderGeometry(isHeavy ? 0.05 : 0.032, isHeavy ? 0.044 : 0.026, 0.1, 8);
  collarGeo.rotateZ(Math.PI / 2);
  const collarMat = new THREE.MeshStandardMaterial({
    color:
      type === ArrowType.TRIPLE
        ? 0xd9ad42
        : type === ArrowType.ELECTRIC
          ? 0x45f3ff
          : isHeavy
            ? 0x6c6e73
            : 0x8d8f94,
    roughness: 0.28,
    metalness: 0.85,
  });
  const collar = new THREE.Mesh(collarGeo, collarMat);
  collar.position.x = 0.52;
  group.add(collar);

  // Arrowhead (distinct silhouettes per type)
  if (type === ArrowType.EXPLOSIVE) {
    const bulbGeo = new THREE.SphereGeometry(0.09, 10, 8);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0x382a26,
      emissive: 0xff4414,
      emissiveIntensity: 1.45,
      roughness: 0.45,
      metalness: 0.4,
    });
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.x = 0.6;
    group.add(bulb);

    const fuseGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.1, 5);
    fuseGeo.rotateZ(Math.PI / 2);
    const fuseMat = new THREE.MeshBasicMaterial({ color: 0xffd15c });
    const fuse = new THREE.Mesh(fuseGeo, fuseMat);
    fuse.position.x = 0.69;
    group.add(fuse);
  } else if (type === ArrowType.ELECTRIC) {
    // Charged twin-prong tesla tip + glowing rings
    const tipGeo = new THREE.ConeGeometry(0.072, 0.26, 6);
    tipGeo.rotateZ(-Math.PI / 2);
    const tipMat = new THREE.MeshStandardMaterial({
      color: 0x88f8ff,
      emissive: 0x1ee6ff,
      emissiveIntensity: 1.8,
      roughness: 0.15,
      metalness: 0.65,
    });
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.x = 0.65;
    group.add(tip);

    for (const rx of [0.34, 0.44]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.011, 6, 12), tipMat);
      coil.rotation.y = Math.PI / 2;
      coil.position.x = rx;
      group.add(coil);
    }
  } else if (type === ArrowType.HEAVY) {
    // Oversized flanged iron siege head
    const headGeo = new THREE.ConeGeometry(0.115, 0.28, 4);
    headGeo.rotateZ(-Math.PI / 2);
    const headMat = new THREE.MeshStandardMaterial({
      color: 0x8e9299,
      roughness: 0.32,
      metalness: 0.92,
    });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.x = 0.65;
    head.castShadow = true;
    group.add(head);

    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.08), headMat);
    guard.position.x = 0.51;
    group.add(guard);
  } else if (type === ArrowType.PIERCING) {
    // Sleek elongated needle-lance with swept armor-piercing wings
    const lanceGeo = new THREE.ConeGeometry(0.058, 0.36, 4);
    lanceGeo.rotateZ(-Math.PI / 2);
    const lanceMat = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      emissive: 0x3b82f6,
      emissiveIntensity: 1.25,
      roughness: 0.14,
      metalness: 0.95,
    });
    const lance = new THREE.Mesh(lanceGeo, lanceMat);
    lance.position.x = 0.72;
    group.add(lance);
    for (const sy of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.015), lanceMat);
      wing.position.set(0.49, sy * 0.075, 0);
      wing.rotation.z = sy * -0.45;
      group.add(wing);
    }
  } else if (type === ArrowType.HOMING) {
    // Arcane violet seeker crystal + orbiting halo ring
    const crystalGeo = new THREE.OctahedronGeometry(0.095, 0);
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xe879f9,
      emissive: 0xa855f7,
      emissiveIntensity: 1.9,
      roughness: 0.12,
      metalness: 0.45,
    });
    const crystal = new THREE.Mesh(crystalGeo, crystalMat);
    crystal.scale.set(1.5, 0.85, 0.85);
    crystal.position.x = 0.64;
    group.add(crystal);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.014, 6, 14), crystalMat);
    halo.rotation.y = Math.PI / 2;
    halo.position.x = 0.46;
    group.add(halo);
  } else if (type === ArrowType.FIVE_SPREAD) {
    // Legendary crimson-gold phoenix broadhead
    const tipGeo = new THREE.ConeGeometry(0.09, 0.28, 5);
    tipGeo.rotateZ(-Math.PI / 2);
    const tipMat = new THREE.MeshStandardMaterial({
      color: 0xff6b81,
      emissive: 0xff3b1f,
      emissiveIntensity: 1.5,
      roughness: 0.18,
      metalness: 0.78,
    });
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.x = 0.66;
    group.add(tip);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.025), tipMat);
    crest.position.x = 0.5;
    group.add(crest);
  } else if (type === ArrowType.EMPEROR) {
    // Imperial golden-black crown broadhead with glowing crimson core
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      emissive: 0xd97706,
      emissiveIntensity: 1.55,
      roughness: 0.14,
      metalness: 0.96,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xff2d2d,
      emissive: 0xff1e1e,
      emissiveIntensity: 2.2,
      roughness: 0.12,
    });
    const spear = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.38, 4).rotateZ(-Math.PI / 2), goldMat);
    spear.position.x = 0.72;
    group.add(spear);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), coreMat);
    core.position.x = 0.5;
    group.add(core);
    for (const sy of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.02), goldMat);
      wing.position.set(0.46, sy * 0.1, 0);
      wing.rotation.z = sy * -0.5;
      group.add(wing);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.015, 6, 16), goldMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = 0.36;
    group.add(ring);
  } else {
    const headGeo = new THREE.ConeGeometry(0.068, 0.22, 4);
    headGeo.rotateZ(-Math.PI / 2);
    const isElemental = type !== ArrowType.NORMAL;
    const headMat = new THREE.MeshStandardMaterial({
      color: isElemental ? spec.color : 0xc8ccd2,
      emissive: isElemental ? spec.color : 0x000000,
      emissiveIntensity: isElemental ? 0.9 : 0,
      roughness: 0.2,
      metalness: type === ArrowType.ICE ? 0.15 : 0.9,
    });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.x = 0.63;
    head.castShadow = true;
    group.add(head);
  }

  // Fletching feathers (3 vanes)
  const vaneGeo = new THREE.BoxGeometry(isHeavy ? 0.28 : 0.24, isHeavy ? 0.095 : 0.075, 0.012);
  const vaneMat = new THREE.MeshStandardMaterial({
    color: type === ArrowType.NORMAL ? 0xefe9dc : spec.color,
    roughness: 0.85,
    metalness: 0,
  });
  for (let i = 0; i < 3; i++) {
    const vane = new THREE.Mesh(vaneGeo, vaneMat);
    const ang = (i * Math.PI * 2) / 3;
    vane.position.set(-0.44, Math.cos(ang) * (isHeavy ? 0.058 : 0.042), Math.sin(ang) * (isHeavy ? 0.058 : 0.042));
    vane.rotation.x = ang;
    group.add(vane);
  }

  // Nock cap
  const nockGeo = new THREE.CylinderGeometry(shaftRadius * 1.1, shaftRadius * 0.8, 0.05, 6);
  nockGeo.rotateZ(Math.PI / 2);
  const nock = new THREE.Mesh(nockGeo, new THREE.MeshStandardMaterial({ color: 0x2a1c11, roughness: 0.6 }));
  nock.position.x = -0.56;
  group.add(nock);

  group.scale.setScalar(scale);
  return group;
}

export interface BowRig {
  group: THREE.Group;
  stringLine: THREE.Line;
  loadedArrowAnchor: THREE.Group;
  updateDraw: (charge: number, recoil?: number) => void;
  setArrowType: (type: ArrowType) => void;
  currentArrowType: ArrowType;
}

/**
 * Builds a stylized recurve composite 3D bow facing +X with animated string & nocked arrow.
 */
export function buildBowRig(woodColor = 0x6f4321, trimColor = 0xd6a648, scale = 1): BowRig {
  const group = new THREE.Group();

  // Curved recurve limbs using TubeGeometry
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, -0.82, 0),
    new THREE.Vector3(-0.08, -0.62, 0),
    new THREE.Vector3(0.06, -0.35, 0),
    new THREE.Vector3(0.11, 0, 0),
    new THREE.Vector3(0.06, 0.35, 0),
    new THREE.Vector3(-0.08, 0.62, 0),
    new THREE.Vector3(-0.22, 0.82, 0),
  ]);
  const limbGeo = new THREE.TubeGeometry(curve, 22, 0.036, 7, false);
  const limbMat = new THREE.MeshStandardMaterial({
    color: woodColor,
    roughness: 0.55,
    metalness: 0.12,
  });
  const limbMesh = new THREE.Mesh(limbGeo, limbMat);
  limbMesh.castShadow = true;
  limbMesh.userData.bowRole = 'wood';
  group.add(limbMesh);

  // Leather grip riser
  const gripGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.28, 8);
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.88, metalness: 0.02 });
  const grip = new THREE.Mesh(gripGeo, gripMat);
  grip.position.x = 0.11;
  group.add(grip);

  // Metallic limb tips & riser guards
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.26,
    metalness: 0.88,
  });
  for (const sy of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.12, 6), trimMat);
    tip.position.set(-0.23, sy * 0.84, 0);
    tip.rotation.z = sy > 0 ? 0.55 : Math.PI - 0.55;
    tip.userData.bowRole = 'trim';
    group.add(tip);

    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.05, 8), trimMat);
    guard.position.set(0.105, sy * 0.16, 0);
    guard.userData.bowRole = 'trim';
    group.add(guard);
  }

  // Dynamic bowstring line (3 vertices: top tip, pull nock, bottom tip)
  const stringPositions = new Float32Array([
    -0.21, 0.8, 0,
    -0.21, 0, 0,
    -0.21, -0.8, 0,
  ]);
  const stringGeo = new THREE.BufferGeometry();
  stringGeo.setAttribute('position', new THREE.BufferAttribute(stringPositions, 3));
  const stringMat = new THREE.LineBasicMaterial({ color: 0xf0ead6 });
  const stringLine = new THREE.Line(stringGeo, stringMat);
  group.add(stringLine);

  // Nocked arrow container
  const loadedArrowAnchor = new THREE.Group();
  let currentArrowType = ArrowType.NORMAL;
  let loadedArrowMesh = buildArrowMesh(currentArrowType, 1);
  loadedArrowAnchor.add(loadedArrowMesh);
  loadedArrowAnchor.position.set(0.32, 0, 0);
  loadedArrowAnchor.visible = false;
  group.add(loadedArrowAnchor);

  const updateDraw = (charge: number, recoil = 0) => {
    const pull = Math.max(0, Math.min(1, charge));
    const released = pull <= 0.02 && recoil > 0;
    const twang = released ? Math.sin(recoil * Math.PI * 5.5) * recoil * 0.22 : 0;
    const pullX = -0.21 - pull * 0.56 + twang;
    const tipBendX = -0.21 - pull * 0.11 + twang * 0.22;
    const tipBendY = 0.8 - pull * 0.06;

    const attr = stringGeo.getAttribute('position') as THREE.BufferAttribute;
    attr.setXYZ(0, tipBendX, tipBendY, 0);
    attr.setXYZ(1, pullX, 0, 0);
    attr.setXYZ(2, tipBendX, -tipBendY, 0);
    attr.needsUpdate = true;

    // Slight bow flex on draw & snap-recoil right after release
    const recoilSnap = released ? recoil * 0.08 : 0;
    limbMesh.scale.set(1 + pull * 0.12 - recoilSnap, 1 - pull * 0.05 + recoilSnap * 0.5, 1);

    // Position nocked arrow so nock meets string pullX
    loadedArrowAnchor.visible = pull > 0.02;
    loadedArrowAnchor.position.set(pullX + 0.55, 0, 0);
  };

  const setArrowType = (type: ArrowType) => {
    if (type === currentArrowType) return;
    currentArrowType = type;
    loadedArrowAnchor.remove(loadedArrowMesh);
    loadedArrowMesh.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry.dispose();
        const m = (obj as THREE.Mesh).material;
        if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
        else m.dispose();
      }
    });
    loadedArrowMesh = buildArrowMesh(type, 1);
    loadedArrowAnchor.add(loadedArrowMesh);
  };

  group.scale.setScalar(scale);
  return {
    group,
    stringLine,
    loadedArrowAnchor,
    updateDraw,
    setArrowType,
    get currentArrowType() {
      return currentArrowType;
    },
  };
}
