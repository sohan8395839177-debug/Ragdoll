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
};

export const ARROW_ORDER: ArrowType[] = [
  ArrowType.NORMAL,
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
];

/**
 * Creates a detailed composite 3D arrow aligned along +X (tip at +0.68, nock at -0.58).
 */
export function buildArrowMesh(type: ArrowType, scale = 1): THREE.Group {
  const spec = ARROW_SPECS[type];
  const group = new THREE.Group();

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
  updateDraw: (charge: number) => void;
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
    group.add(tip);

    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.05, 8), trimMat);
    guard.position.set(0.105, sy * 0.16, 0);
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

  const updateDraw = (charge: number) => {
    const pull = Math.max(0, Math.min(1, charge));
    const pullX = -0.21 - pull * 0.56;
    const tipBendX = -0.21 - pull * 0.11;
    const tipBendY = 0.8 - pull * 0.06;

    const attr = stringGeo.getAttribute('position') as THREE.BufferAttribute;
    attr.setXYZ(0, tipBendX, tipBendY, 0);
    attr.setXYZ(1, pullX, 0, 0);
    attr.setXYZ(2, tipBendX, -tipBendY, 0);
    attr.needsUpdate = true;

    // Slight bow flex
    limbMesh.scale.set(1 + pull * 0.12, 1 - pull * 0.05, 1);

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
