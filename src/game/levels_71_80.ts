import { ArrowType, EnemySpawnDef, EnemyType, LevelDef, PlatformDef, WaveDef } from './types';

/**
 * Helper to place a spawn cleanly within a platform's safe horizontal span.
 */
function placeOn(
  platforms: PlatformDef[],
  platformIndex: number,
  frac: number,
  def: Omit<EnemySpawnDef, 'x' | 'y' | 'platformIndex'>
): EnemySpawnDef {
  const p = platforms[platformIndex];
  const half = Math.max(0.8, p.width * 0.5 - 0.65);
  const clamped = Math.max(-0.92, Math.min(0.92, frac));
  const x = +(p.x + clamped * half).toFixed(2);
  const y = +(p.y + p.height * 0.5 + (def.isFlying ? 3.8 + Math.abs(frac) * 1.9 : 1.15)).toFixed(2);
  return {
    ...def,
    x,
    y,
    platformIndex,
  };
}

/**
 * Splits a list of enemy spawns into smooth, action-packed waves of ~maxPerWave enemies.
 */
function chunkWaves(prefix: string, items: EnemySpawnDef[], maxPerWave: number, waveNames?: string[]): WaveDef[] {
  const waves: WaveDef[] = [];
  for (let i = 0; i < items.length; i += maxPerWave) {
    const idx = waves.length;
    waves.push({
      name: waveNames?.[idx] ?? `${prefix} · Wave ${idx + 1}`,
      enemies: items.slice(i, i + maxPerWave),
    });
  }
  return waves;
}

// ---------- LEVEL 71 — SKY KINGDOM WAR ----------
const p71: PlatformDef[] = [
  { x: -12.5, y: 0.2, z: 0, width: 6.2, height: 1.2, depth: 4.0, style: 'marble' },
  { x: -4.2, y: 2.2, z: 0, width: 5.4, height: 1.1, depth: 3.8, style: 'marble', move: { axis: 'y', range: 1.6, speed: 1.35, phase: 0 } },
  { x: 3.4, y: 0.8, z: 0, width: 6.2, height: 1.2, depth: 4.0, style: 'marble', move: { axis: 'x', range: 1.5, speed: 1.15, phase: 1.2 } },
  { x: 11.2, y: 2.8, z: 0, width: 6.2, height: 1.2, depth: 4.2, style: 'marble', move: { axis: 'y', range: 1.4, speed: 1.25, phase: 2.3 } },
  { x: 17.6, y: 1.0, z: 0, width: 7.4, height: 1.4, depth: 4.8, style: 'marble' },
];
const e71: EnemySpawnDef[] = [];
const w71Arrows = [ArrowType.WIND_BLADE, ArrowType.THUNDER, ArrowType.ROCKET];
for (let i = 0; i < 35; i++) {
  const pi = 1 + (i % 4);
  e71.push(
    placeOn(p71, pi, ((i % 5) - 2) * 0.42, {
      type: i % 4 === 0 ? EnemyType.ELITE : EnemyType.FAST,
      name: `Sky Warrior ${i + 1}`,
      hpOverride: 1650 + i * 24,
      arrowOverride: w71Arrows[i % w71Arrows.length],
      aggression: 1.78,
      role: i % 9 === 0 ? 'healer' : i % 6 === 0 ? 'rusher' : 'standard',
      canBlock: i % 5 === 0,
      armorColorOverride: 0x0284c7,
      accentColorOverride: 0x34d399,
      capeColorOverride: 0x0c4a6e,
      eyeColorOverride: 0x7dd3fc,
    })
  );
}
for (let i = 0; i < 10; i++) {
  e71.push(
    placeOn(p71, 1 + (i % 4), ((i % 3) - 1) * 0.65, {
      type: EnemyType.ELITE,
      name: `Sky Flyer ${i + 1}`,
      hpOverride: 1550 + i * 28,
      arrowOverride: i % 2 === 0 ? ArrowType.WIND_BLADE : ArrowType.THUNDER,
      isFlying: true,
      aggression: 1.82,
      multiShot: 2,
      armorColorOverride: 0x0ea5e9,
      accentColorOverride: 0xfef08a,
      eyeColorOverride: 0xbae6fd,
    })
  );
}
for (let i = 0; i < 5; i++) {
  e71.push(
    placeOn(p71, 2 + (i % 3), (i - 2) * 0.35, {
      type: EnemyType.ARMORED,
      name: `Sky Shield Guard ${i + 1}`,
      hpOverride: 2600 + i * 90,
      arrowOverride: ArrowType.THUNDER,
      hasShield: true,
      canBlock: true,
      role: 'protector',
      scaleOverride: 1.24,
      aggression: 1.7,
      armorColorOverride: 0xf8fafc,
      accentColorOverride: 0x38bdf8,
      eyeColorOverride: 0xfde047,
    })
  );
}
const w71 = chunkWaves('Sky Kingdom', e71, 17, [
  'Wave 1 · Gale Vanguard',
  'Wave 2 · Cloud Raiders',
  'Wave 3 · SKY KING EMPEROR',
]);
w71[w71.length - 1].enemies.push(
  placeOn(p71, 4, 0.15, {
    type: EnemyType.BOSS,
    name: 'SKY KING EMPEROR',
    hpOverride: 95000,
    bossVariant: 'sky_king_emperor',
    isFlying: true,
    hasShield: true,
    canBlock: true,
    canTeleport: true,
    multiShot: 3,
    arrowOverride: ArrowType.WIND_BLADE,
    aggression: 1.9,
    scaleOverride: 2.32,
    armorColorOverride: 0x0284c7,
    accentColorOverride: 0xfde047,
    capeColorOverride: 0x0c4a6e,
    eyeColorOverride: 0x67e8f9,
  })
);

// ---------- LEVEL 72 — VOLCANO DOOM BATTLE ----------
const p72: PlatformDef[] = [
  { x: -12.6, y: 0.4, z: 0, width: 6.0, height: 1.4, depth: 4.2, style: 'obsidian' },
  { x: -4.4, y: 2.2, z: 0, width: 5.4, height: 1.2, depth: 4.0, style: 'obsidian', lavaVent: true },
  { x: 3.4, y: 1.0, z: 0, width: 6.2, height: 1.3, depth: 4.2, style: 'obsidian', lavaVent: true },
  { x: 11.2, y: 2.6, z: 0, width: 6.2, height: 1.3, depth: 4.2, style: 'obsidian', lavaVent: true },
  { x: 17.6, y: 1.2, z: 0, width: 7.4, height: 1.6, depth: 5.0, style: 'obsidian' },
];
const e72: EnemySpawnDef[] = [];
for (let i = 0; i < 40; i++) {
  e72.push(
    placeOn(p72, 1 + (i % 4), ((i % 5) - 2) * 0.42, {
      type: i % 4 === 0 ? EnemyType.EXPLOSIVE : EnemyType.ELITE,
      name: `Fire Demon ${i + 1}`,
      hpOverride: 1900 + i * 26,
      arrowOverride: i % 3 === 0 ? ArrowType.MAGMA : i % 2 === 0 ? ArrowType.HELLFIRE : ArrowType.ROCKET,
      fireResist: true,
      aggression: 1.82,
      role: i % 10 === 0 ? 'healer' : i % 5 === 0 ? 'rusher' : 'standard',
      armorColorOverride: 0x7f1d1d,
      accentColorOverride: 0xff4500,
      capeColorOverride: 0x450a0a,
      eyeColorOverride: 0xfde047,
    })
  );
}
for (let i = 0; i < 10; i++) {
  e72.push(
    placeOn(p72, 2 + (i % 3), ((i % 4) - 1.5) * 0.45, {
      type: EnemyType.HEAVY,
      name: `Lava Warrior ${i + 1}`,
      hpOverride: 2950 + i * 60,
      arrowOverride: ArrowType.MAGMA,
      fireResist: true,
      hasShield: i % 2 === 0,
      canBlock: true,
      role: 'protector',
      scaleOverride: 1.3,
      aggression: 1.76,
      armorColorOverride: 0x292524,
      accentColorOverride: 0xff5a1f,
      eyeColorOverride: 0xfb923c,
    })
  );
}
for (let i = 0; i < 5; i++) {
  e72.push(
    placeOn(p72, 1 + (i % 4), (i - 2) * 0.36, {
      type: EnemyType.ELITE,
      name: `Fire Sniper ${i + 1}`,
      hpOverride: 2100 + i * 45,
      arrowOverride: ArrowType.HELLFIRE,
      fireStyle: 'sniper',
      role: 'sniper',
      fireResist: true,
      aggression: 1.9,
      armorColorOverride: 0x450a0a,
      accentColorOverride: 0xfbbf24,
      eyeColorOverride: 0xff4500,
    })
  );
}
const w72 = chunkWaves('Volcano Doom', e72, 19, [
  'Wave 1 · Magma Horde',
  'Wave 2 · Cinder Legion',
  'Wave 3 · INFERNO VOLCANO TITAN',
]);
w72[w72.length - 1].enemies.push(
  placeOn(p72, 4, 0.2, {
    type: EnemyType.BOSS,
    name: 'INFERNO VOLCANO TITAN',
    hpOverride: 118000,
    bossVariant: 'inferno_volcano_titan',
    isDragonBoss: true,
    fireResist: true,
    canRegen: true,
    canBlock: true,
    multiShot: 3,
    arrowOverride: ArrowType.MAGMA,
    aggression: 1.95,
    scaleOverride: 2.42,
    armorColorOverride: 0x290707,
    accentColorOverride: 0xff4500,
    capeColorOverride: 0x7f1d1d,
    eyeColorOverride: 0xfde047,
  })
);

// ---------- LEVEL 73 — FROZEN DEATH KINGDOM ----------
const p73: PlatformDef[] = [
  { x: -12.6, y: 0.2, z: 0, width: 6.2, height: 1.3, depth: 4.0, style: 'ice', slippery: true },
  { x: -4.2, y: 2.1, z: 0, width: 5.5, height: 1.1, depth: 3.8, style: 'ice', slippery: true },
  { x: 3.4, y: 0.6, z: 0, width: 6.4, height: 1.2, depth: 4.2, style: 'ice', slippery: true },
  { x: 11.2, y: 2.7, z: 0, width: 6.2, height: 1.2, depth: 4.2, style: 'ice', slippery: true },
  { x: 17.6, y: 1.0, z: 0, width: 7.4, height: 1.4, depth: 4.8, style: 'ice', slippery: true },
];
const e73: EnemySpawnDef[] = [];
for (let i = 0; i < 45; i++) {
  e73.push(
    placeOn(p73, 1 + (i % 4), ((i % 5) - 2) * 0.42, {
      type: i % 3 === 0 ? EnemyType.ARMORED : EnemyType.ELITE,
      name: `Ice Warrior ${i + 1}`,
      hpOverride: 2150 + i * 28,
      arrowOverride: i % 3 === 0 ? ArrowType.GLACIER : ArrowType.ICE,
      aggression: 1.84,
      canBlock: i % 4 === 0,
      role: i % 10 === 0 ? 'healer' : i % 7 === 0 ? 'protector' : 'standard',
      armorColorOverride: 0x0284c7,
      accentColorOverride: 0xe0f2fe,
      capeColorOverride: 0x0c4a6e,
      eyeColorOverride: 0x7dd3fc,
    })
  );
}
for (let i = 0; i < 10; i++) {
  e73.push(
    placeOn(p73, 1 + (i % 4), ((i % 3) - 1) * 0.58, {
      type: EnemyType.ELITE,
      name: `Frozen Sniper ${i + 1}`,
      hpOverride: 2300 + i * 40,
      arrowOverride: ArrowType.GLACIER,
      fireStyle: 'sniper',
      role: 'sniper',
      aggression: 1.92,
      armorColorOverride: 0x0369a1,
      accentColorOverride: 0xbae6fd,
      eyeColorOverride: 0x38bdf8,
    })
  );
}
for (let i = 0; i < 5; i++) {
  e73.push(
    placeOn(p73, 2 + (i % 3), (i - 2) * 0.34, {
      type: EnemyType.HEAVY,
      name: `Ice Giant ${i + 1}`,
      hpOverride: 4200 + i * 150,
      arrowOverride: ArrowType.GLACIER,
      hasShield: true,
      canBlock: true,
      scaleOverride: 1.56,
      aggression: 1.78,
      armorColorOverride: 0x7dd3fc,
      accentColorOverride: 0xffffff,
      eyeColorOverride: 0x0284c7,
    })
  );
}
const w73 = chunkWaves('Frozen Death', e73, 20, [
  'Wave 1 · Blizzard Patrol',
  'Wave 2 · Glacier Legion',
  'Wave 3 · FROST DRAGON KING',
]);
w73[w73.length - 1].enemies.push(
  placeOn(p73, 4, 0.2, {
    type: EnemyType.BOSS,
    name: 'FROST DRAGON KING',
    hpOverride: 142000,
    bossVariant: 'frost_dragon_king',
    isDragonBoss: true,
    isFlying: true,
    hasShield: true,
    canBlock: true,
    multiShot: 3,
    arrowOverride: ArrowType.GLACIER,
    aggression: 1.96,
    scaleOverride: 2.45,
    armorColorOverride: 0x0369a1,
    accentColorOverride: 0xe0f2fe,
    capeColorOverride: 0x0c4a6e,
    eyeColorOverride: 0x67e8f9,
  })
);

// ---------- LEVEL 74 — CYBERPUNK DESTRUCTION CITY ----------
const p74: PlatformDef[] = [
  { x: -12.6, y: 0.2, z: 0, width: 6.2, height: 1.2, depth: 4.0, style: 'obsidian' },
  { x: -4.2, y: 2.0, z: 0, width: 5.5, height: 1.1, depth: 3.8, style: 'obsidian', move: { axis: 'y', range: 1.4, speed: 1.65, phase: 0.3 } },
  { x: 3.4, y: 0.7, z: 0, width: 6.2, height: 1.2, depth: 4.0, style: 'obsidian', move: { axis: 'x', range: 1.45, speed: 1.5, phase: 1.4 } },
  { x: 11.2, y: 2.5, z: 0, width: 6.2, height: 1.2, depth: 4.2, style: 'obsidian' },
  { x: 17.6, y: 1.0, z: 0, width: 7.4, height: 1.4, depth: 4.8, style: 'obsidian' },
];
const e74: EnemySpawnDef[] = [];
for (let i = 0; i < 50; i++) {
  e74.push(
    placeOn(p74, 1 + (i % 4), ((i % 5) - 2) * 0.44, {
      type: i % 3 === 0 ? EnemyType.ELITE : EnemyType.ARMORED,
      name: `Cyber Soldier ${i + 1}`,
      hpOverride: 2450 + i * 28,
      arrowOverride: i % 3 === 0 ? ArrowType.PLASMA : i % 2 === 0 ? ArrowType.LASER : ArrowType.ELECTRIC,
      fireStyle: i % 4 === 0 ? 'burst' : 'standard',
      role: i % 10 === 0 ? 'healer' : i % 8 === 0 ? 'protector' : 'standard',
      canBlock: i % 5 === 0,
      aggression: 1.88,
      armorColorOverride: 0x1e293b,
      accentColorOverride: i % 2 === 0 ? 0x22d3ee : 0xf43f5e,
      eyeColorOverride: 0xf43f5e,
    })
  );
}
for (let i = 0; i < 10; i++) {
  e74.push(
    placeOn(p74, 1 + (i % 4), ((i % 3) - 1) * 0.62, {
      type: EnemyType.FAST,
      name: `Combat Drone ${i + 1}`,
      hpOverride: 2150 + i * 35,
      arrowOverride: ArrowType.PLASMA,
      isFlying: true,
      aggression: 1.94,
      multiShot: 2,
      armorColorOverride: 0x334155,
      accentColorOverride: 0x22d3ee,
      eyeColorOverride: 0xff1744,
    })
  );
}
for (let i = 0; i < 5; i++) {
  e74.push(
    placeOn(p74, 2 + (i % 3), (i - 2) * 0.34, {
      type: EnemyType.HEAVY,
      name: `Battle Robot ${i + 1}`,
      hpOverride: 4900 + i * 160,
      arrowOverride: ArrowType.ROCKET,
      hasShield: true,
      canBlock: true,
      scaleOverride: 1.54,
      aggression: 1.84,
      armorColorOverride: 0x0f172a,
      accentColorOverride: 0xf43f5e,
      eyeColorOverride: 0x22d3ee,
    })
  );
}
const w74 = chunkWaves('Cyberpunk City', e74, 22, [
  'Wave 1 · Security Sweep',
  'Wave 2 · Drone Strike Wing',
  'Wave 3 · MECHA DESTRUCTION OVERLORD',
]);
w74[w74.length - 1].enemies.push(
  placeOn(p74, 4, 0.2, {
    type: EnemyType.BOSS,
    name: 'MECHA DESTRUCTION OVERLORD',
    hpOverride: 175000,
    bossVariant: 'mecha_destruction_overlord',
    hasShield: true,
    canBlock: true,
    canTeleport: true,
    multiShot: 4,
    arrowOverride: ArrowType.PLASMA,
    aggression: 2.0,
    scaleOverride: 2.48,
    armorColorOverride: 0x0f172a,
    accentColorOverride: 0x22d3ee,
    capeColorOverride: 0xf43f5e,
    eyeColorOverride: 0xff1744,
  })
);

// ---------- LEVEL 75 — HAUNTED SHADOW CASTLE ----------
const p75: PlatformDef[] = [
  { x: -12.6, y: 0.2, z: 0, width: 6.2, height: 1.2, depth: 4.0, style: 'stone' },
  { x: -4.2, y: 2.2, z: 0, width: 5.4, height: 1.1, depth: 3.8, style: 'obsidian' },
  { x: 3.4, y: 0.8, z: 0, width: 6.2, height: 1.2, depth: 4.0, style: 'stone' },
  { x: 11.2, y: 2.7, z: 0, width: 6.2, height: 1.2, depth: 4.2, style: 'obsidian' },
  { x: 17.6, y: 1.0, z: 0, width: 7.4, height: 1.4, depth: 4.8, style: 'obsidian' },
];
const e75: EnemySpawnDef[] = [];
for (let i = 0; i < 50; i++) {
  e75.push(
    placeOn(p75, 1 + (i % 4), ((i % 5) - 2) * 0.44, {
      type: i % 3 === 0 ? EnemyType.ELITE : EnemyType.FAST,
      name: `Shadow Assassin ${i + 1}`,
      hpOverride: 2700 + i * 32,
      arrowOverride: i % 2 === 0 ? ArrowType.SOUL_REAPER : ArrowType.CURSED,
      canStealth: i % 2 === 0,
      role: 'assassin',
      aggression: 1.92,
      armorColorOverride: 0x1e1b2e,
      accentColorOverride: 0xc026d3,
      eyeColorOverride: 0xe879f9,
    })
  );
}
for (let i = 0; i < 10; i++) {
  e75.push(
    placeOn(p75, 1 + (i % 4), ((i % 3) - 1) * 0.62, {
      type: EnemyType.ELITE,
      name: `Ghost Archer ${i + 1}`,
      hpOverride: 2550 + i * 40,
      arrowOverride: ArrowType.POISON,
      canStealth: true,
      isFlying: true,
      role: 'sniper',
      aggression: 1.94,
      armorColorOverride: 0x3b0764,
      accentColorOverride: 0x4ade80,
      eyeColorOverride: 0xa7f3d0,
    })
  );
}
for (let i = 0; i < 10; i++) {
  e75.push(
    placeOn(p75, 2 + (i % 3), ((i % 4) - 1.5) * 0.44, {
      type: EnemyType.ARMORED,
      name: `Dark Knight Guard ${i + 1}`,
      hpOverride: 4400 + i * 90,
      arrowOverride: ArrowType.CURSED,
      hasShield: true,
      canBlock: true,
      role: i % 2 === 0 ? 'protector' : 'healer',
      scaleOverride: 1.28,
      aggression: 1.88,
      armorColorOverride: 0x111827,
      accentColorOverride: 0xa855f7,
      eyeColorOverride: 0xff1744,
    })
  );
}
const w75 = chunkWaves('Haunted Castle', e75, 18, [
  'Wave 1 · Phantom Ambush',
  'Wave 2 · Cursed Dungeon',
  'Wave 3 · Shadow Knights',
  'Wave 4 · IMMORTAL SHADOW DEMON',
]);
w75[w75.length - 1].enemies.push(
  placeOn(p75, 4, 0.2, {
    type: EnemyType.BOSS,
    name: 'IMMORTAL SHADOW DEMON',
    hpOverride: 215000,
    bossVariant: 'immortal_shadow_demon',
    isFlying: true,
    canStealth: true,
    canRegen: true,
    canTeleport: true,
    hasShield: true,
    multiShot: 4,
    arrowOverride: ArrowType.SOUL_REAPER,
    aggression: 2.02,
    scaleOverride: 2.5,
    armorColorOverride: 0x11061e,
    accentColorOverride: 0xc026d3,
    capeColorOverride: 0x4c1d95,
    eyeColorOverride: 0xe879f9,
  })
);

// ---------- LEVEL 76 — DESERT APOCALYPSE ----------
const p76: PlatformDef[] = [
  { x: -12.6, y: 0.2, z: 0, width: 6.2, height: 1.2, depth: 4.0, style: 'sand' },
  { x: -4.2, y: 1.9, z: 0, width: 5.5, height: 1.1, depth: 3.8, style: 'sand', move: { axis: 'x', range: 1.35, speed: 1.25, phase: 0 } },
  { x: 3.4, y: 0.7, z: 0, width: 6.2, height: 1.2, depth: 4.0, style: 'temple' },
  { x: 11.2, y: 2.4, z: 0, width: 6.2, height: 1.2, depth: 4.2, style: 'sand', move: { axis: 'y', range: 1.25, speed: 1.2, phase: 1.8 } },
  { x: 17.6, y: 1.0, z: 0, width: 7.4, height: 1.4, depth: 4.8, style: 'temple' },
];
const e76: EnemySpawnDef[] = [];
for (let i = 0; i < 55; i++) {
  e76.push(
    placeOn(p76, 1 + (i % 4), ((i % 5) - 2) * 0.44, {
      type: i % 3 === 0 ? EnemyType.ELITE : EnemyType.FAST,
      name: `Desert Raider ${i + 1}`,
      hpOverride: 3000 + i * 32,
      arrowOverride: i % 3 === 0 ? ArrowType.SANDSTORM : i % 2 === 0 ? ArrowType.ACID : ArrowType.GOLDEN_DRAGON,
      aggression: 1.94,
      role: i % 11 === 0 ? 'healer' : i % 7 === 0 ? 'rusher' : 'standard',
      armorColorOverride: 0xb45309,
      accentColorOverride: 0xfde047,
      eyeColorOverride: 0xfbbf24,
    })
  );
}
for (let i = 0; i < 10; i++) {
  e76.push(
    placeOn(p76, 1 + (i % 4), ((i % 3) - 1) * 0.62, {
      type: EnemyType.ELITE,
      name: `Sand Sniper ${i + 1}`,
      hpOverride: 3150 + i * 45,
      arrowOverride: ArrowType.SANDSTORM,
      fireStyle: 'sniper',
      role: 'sniper',
      aggression: 1.98,
      armorColorOverride: 0x78350f,
      accentColorOverride: 0xfde68a,
      eyeColorOverride: 0xfbbf24,
    })
  );
}
for (let i = 0; i < 5; i++) {
  e76.push(
    placeOn(p76, 2 + (i % 3), (i - 2) * 0.34, {
      type: EnemyType.HEAVY,
      name: `Scorpion Monster ${i + 1}`,
      hpOverride: 6200 + i * 200,
      arrowOverride: ArrowType.ACID,
      hasShield: true,
      canBlock: true,
      scaleOverride: 1.56,
      aggression: 1.9,
      armorColorOverride: 0x451a03,
      accentColorOverride: 0xa3e635,
      eyeColorOverride: 0x84cc16,
    })
  );
}
const w76 = chunkWaves('Desert Apocalypse', e76, 18, [
  'Wave 1 · Dune Swarm',
  'Wave 2 · Sandstorm Raiders',
  'Wave 3 · Pyramid Guardians',
  'Wave 4 · ANCIENT DESERT GOD',
]);
w76[w76.length - 1].enemies.push(
  placeOn(p76, 4, 0.2, {
    type: EnemyType.BOSS,
    name: 'ANCIENT DESERT GOD',
    hpOverride: 265000,
    bossVariant: 'ancient_desert_god',
    hasShield: true,
    canBlock: true,
    canTeleport: true,
    multiShot: 4,
    arrowOverride: ArrowType.SANDSTORM,
    aggression: 2.04,
    scaleOverride: 2.52,
    armorColorOverride: 0x78350f,
    accentColorOverride: 0xffd700,
    capeColorOverride: 0x451a03,
    eyeColorOverride: 0xfef08a,
  })
);

// ---------- LEVEL 77 — UNDERWATER ATLANTIS WAR ----------
const p77: PlatformDef[] = [
  { x: -12.6, y: 0.2, z: 0, width: 6.2, height: 1.2, depth: 4.0, style: 'marble' },
  { x: -4.2, y: 2.1, z: 0, width: 5.5, height: 1.1, depth: 3.8, style: 'marble', move: { axis: 'y', range: 1.35, speed: 1.0, phase: 0.5 } },
  { x: 3.4, y: 0.7, z: 0, width: 6.2, height: 1.2, depth: 4.0, style: 'marble' },
  { x: 11.2, y: 2.5, z: 0, width: 6.2, height: 1.2, depth: 4.2, style: 'temple', move: { axis: 'y', range: 1.2, speed: 1.1, phase: 2.1 } },
  { x: 17.6, y: 1.0, z: 0, width: 7.4, height: 1.4, depth: 4.8, style: 'marble' },
];
const e77: EnemySpawnDef[] = [];
for (let i = 0; i < 55; i++) {
  e77.push(
    placeOn(p77, 1 + (i % 4), ((i % 5) - 2) * 0.44, {
      type: i % 3 === 0 ? EnemyType.ARMORED : EnemyType.ELITE,
      name: `Ocean Warrior ${i + 1}`,
      hpOverride: 3400 + i * 35,
      arrowOverride: i % 2 === 0 ? ArrowType.AQUA_TRIDENT : ArrowType.ELECTRIC,
      role: i % 10 === 0 ? 'healer' : i % 8 === 0 ? 'protector' : 'standard',
      canBlock: i % 5 === 0,
      aggression: 1.95,
      armorColorOverride: 0x0e7490,
      accentColorOverride: 0x22d3ee,
      eyeColorOverride: 0x67e8f9,
    })
  );
}
for (let i = 0; i < 10; i++) {
  e77.push(
    placeOn(p77, 1 + (i % 4), ((i % 3) - 1) * 0.62, {
      type: EnemyType.ELITE,
      name: `Trident Archer ${i + 1}`,
      hpOverride: 3550 + i * 45,
      arrowOverride: ArrowType.AQUA_TRIDENT,
      fireStyle: 'burst',
      isFlying: true,
      aggression: 1.98,
      armorColorOverride: 0x155e75,
      accentColorOverride: 0x5eead4,
      eyeColorOverride: 0x22d3ee,
    })
  );
}
for (let i = 0; i < 10; i++) {
  e77.push(
    placeOn(p77, 2 + (i % 3), ((i % 4) - 1.5) * 0.44, {
      type: EnemyType.HEAVY,
      name: `Sea Monster ${i + 1}`,
      hpOverride: 6800 + i * 180,
      arrowOverride: ArrowType.ROCKET,
      hasShield: i % 2 === 0,
      canBlock: true,
      scaleOverride: 1.5,
      aggression: 1.92,
      armorColorOverride: 0x083344,
      accentColorOverride: 0x38bdf8,
      eyeColorOverride: 0x2dd4bf,
    })
  );
}
const w77 = chunkWaves('Atlantis War', e77, 19, [
  'Wave 1 · Trench Vanguard',
  'Wave 2 · Coral Legion',
  'Wave 3 · Abyssal Beasts',
  'Wave 4 · ATLANTIS SEA DESTROYER',
]);
w77[w77.length - 1].enemies.push(
  placeOn(p77, 4, 0.2, {
    type: EnemyType.BOSS,
    name: 'ATLANTIS SEA DESTROYER',
    hpOverride: 330000,
    bossVariant: 'atlantis_sea_destroyer',
    isFlying: true,
    hasShield: true,
    canBlock: true,
    canRegen: true,
    multiShot: 4,
    arrowOverride: ArrowType.AQUA_TRIDENT,
    aggression: 2.06,
    scaleOverride: 2.55,
    armorColorOverride: 0x083344,
    accentColorOverride: 0x22d3ee,
    capeColorOverride: 0x0e7490,
    eyeColorOverride: 0x5eead4,
  })
);

// ---------- LEVEL 78 — SPACE INVASION WAR ----------
const p78: PlatformDef[] = [
  { x: -12.6, y: 0.2, z: 0, width: 6.2, height: 1.2, depth: 4.0, style: 'obsidian' },
  { x: -4.2, y: 2.2, z: 0, width: 5.5, height: 1.1, depth: 3.8, style: 'obsidian', move: { axis: 'y', range: 1.5, speed: 1.15, phase: 0.2 } },
  { x: 3.4, y: 0.9, z: 0, width: 6.2, height: 1.2, depth: 4.0, style: 'obsidian' },
  { x: 11.2, y: 2.7, z: 0, width: 6.2, height: 1.2, depth: 4.2, style: 'obsidian', move: { axis: 'x', range: 1.4, speed: 1.35, phase: 1.6 } },
  { x: 17.6, y: 1.0, z: 0, width: 7.4, height: 1.4, depth: 4.8, style: 'obsidian' },
];
const e78: EnemySpawnDef[] = [];
for (let i = 0; i < 60; i++) {
  e78.push(
    placeOn(p78, 1 + (i % 4), ((i % 5) - 2) * 0.44, {
      type: i % 3 === 0 ? EnemyType.ELITE : EnemyType.FAST,
      name: `Alien Soldier ${i + 1}`,
      hpOverride: 3900 + i * 38,
      arrowOverride: i % 3 === 0 ? ArrowType.PLASMA : i % 2 === 0 ? ArrowType.DIVINE_LASER : ArrowType.COSMIC,
      canTeleport: i % 3 === 0,
      role: i % 10 === 0 ? 'healer' : i % 7 === 0 ? 'rusher' : 'standard',
      aggression: 2.0,
      armorColorOverride: 0x312e81,
      accentColorOverride: 0x38bdf8,
      eyeColorOverride: 0x4ade80,
    })
  );
}
for (let i = 0; i < 15; i++) {
  e78.push(
    placeOn(p78, 1 + (i % 4), ((i % 3) - 1) * 0.62, {
      type: EnemyType.ELITE,
      name: `Alien Flyer ${i + 1}`,
      hpOverride: 3800 + i * 45,
      arrowOverride: ArrowType.PLASMA,
      isFlying: true,
      canTeleport: i % 2 === 0,
      aggression: 2.02,
      multiShot: 2,
      armorColorOverride: 0x1e1b4b,
      accentColorOverride: 0xa855f7,
      eyeColorOverride: 0x22d3ee,
    })
  );
}
for (let i = 0; i < 5; i++) {
  e78.push(
    placeOn(p78, 2 + (i % 3), (i - 2) * 0.34, {
      type: EnemyType.HEAVY,
      name: `Alien Machine ${i + 1}`,
      hpOverride: 8400 + i * 260,
      arrowOverride: ArrowType.ROCKET,
      hasShield: true,
      canBlock: true,
      scaleOverride: 1.6,
      aggression: 1.96,
      armorColorOverride: 0x0f172a,
      accentColorOverride: 0x38bdf8,
      eyeColorOverride: 0xf43f5e,
    })
  );
}
const w78 = chunkWaves('Space Invasion', e78, 20, [
  'Wave 1 · Orbital Drop',
  'Wave 2 · Warp Troopers',
  'Wave 3 · Star Fleet Wing',
  'Wave 4 · GALAXY INVASION COMMANDER',
]);
w78[w78.length - 1].enemies.push(
  placeOn(p78, 4, 0.2, {
    type: EnemyType.BOSS,
    name: 'GALAXY INVASION COMMANDER',
    hpOverride: 420000,
    bossVariant: 'galaxy_invasion_commander',
    isFlying: true,
    hasShield: true,
    canTeleport: true,
    canBlock: true,
    multiShot: 4,
    arrowOverride: ArrowType.DIVINE_LASER,
    aggression: 2.1,
    scaleOverride: 2.58,
    armorColorOverride: 0x1e1b4b,
    accentColorOverride: 0x38bdf8,
    capeColorOverride: 0x4338ca,
    eyeColorOverride: 0x4ade80,
  })
);

// ---------- LEVEL 79 — MULTIVERSE CHAOS WAR ----------
const p79: PlatformDef[] = [
  { x: -12.6, y: 0.2, z: 0, width: 6.2, height: 1.2, depth: 4.0, style: 'obsidian' },
  { x: -4.2, y: 2.2, z: 0, width: 5.5, height: 1.1, depth: 3.8, style: 'temple', move: { axis: 'y', range: 1.8, speed: 1.45, phase: 0 } },
  { x: 3.4, y: 0.8, z: 0, width: 6.2, height: 1.2, depth: 4.0, style: 'obsidian', move: { axis: 'x', range: 1.65, speed: 1.35, phase: 1.3 } },
  { x: 11.2, y: 2.7, z: 0, width: 6.2, height: 1.2, depth: 4.2, style: 'temple', move: { axis: 'y', range: 1.6, speed: 1.55, phase: 2.5 } },
  { x: 17.6, y: 1.0, z: 0, width: 7.4, height: 1.4, depth: 4.8, style: 'obsidian' },
];
const e79: EnemySpawnDef[] = [];
for (let i = 0; i < 65; i++) {
  e79.push(
    placeOn(p79, 1 + (i % 4), ((i % 5) - 2) * 0.44, {
      type: i % 3 === 0 ? EnemyType.ELITE : EnemyType.ARMORED,
      name: `Multiverse Warrior ${i + 1}`,
      hpOverride: 4400 + i * 42,
      arrowOverride: i % 4 === 0 ? ArrowType.BLACK_HOLE : i % 3 === 0 ? ArrowType.DIVINE_LASER : ArrowType.ICE,
      canTeleport: i % 4 === 0,
      canBlock: i % 4 === 0,
      role: i % 9 === 0 ? 'healer' : i % 7 === 0 ? 'protector' : 'standard',
      aggression: 2.04,
      armorColorOverride: 0x2e1065,
      accentColorOverride: 0xc084fc,
      eyeColorOverride: 0x38bdf8,
    })
  );
}
for (let i = 0; i < 15; i++) {
  e79.push(
    placeOn(p79, 1 + (i % 4), ((i % 3) - 1) * 0.62, {
      type: EnemyType.ELITE,
      name: `Dimension Sniper ${i + 1}`,
      hpOverride: 4600 + i * 50,
      arrowOverride: ArrowType.BLACK_HOLE,
      fireStyle: 'sniper',
      role: 'sniper',
      canTeleport: true,
      aggression: 2.08,
      armorColorOverride: 0x172554,
      accentColorOverride: 0x38bdf8,
      eyeColorOverride: 0xe879f9,
    })
  );
}
for (let i = 0; i < 10; i++) {
  e79.push(
    placeOn(p79, 2 + (i % 3), ((i % 4) - 1.5) * 0.44, {
      type: EnemyType.FAST,
      name: `Time-Warp Assassin ${i + 1}`,
      hpOverride: 4500 + i * 55,
      arrowOverride: ArrowType.SOUL_REAPER,
      canStealth: true,
      canTeleport: true,
      role: 'assassin',
      aggression: 2.1,
      armorColorOverride: 0x4c1d95,
      accentColorOverride: 0xf472b6,
      eyeColorOverride: 0xfef08a,
    })
  );
}
const w79 = chunkWaves('Multiverse Chaos', e79, 18, [
  'Wave 1 · Rift Breach',
  'Wave 2 · Echo Legions',
  'Wave 3 · Paradox Snipers',
  'Wave 4 · Time-Warp Ambush',
  'Wave 5 · MULTIVERSE DESTROYER GOD',
]);
w79[w79.length - 1].enemies.push(
  placeOn(p79, 4, 0.2, {
    type: EnemyType.BOSS,
    name: 'MULTIVERSE DESTROYER GOD',
    hpOverride: 620000,
    bossVariant: 'multiverse_destroyer_god',
    isFlying: true,
    hasShield: true,
    canTeleport: true,
    canBlock: true,
    canRegen: true,
    multiShot: 5,
    arrowOverride: ArrowType.BLACK_HOLE,
    aggression: 2.14,
    scaleOverride: 2.65,
    armorColorOverride: 0x1e0936,
    accentColorOverride: 0xc084fc,
    capeColorOverride: 0x0ea5e9,
    eyeColorOverride: 0xf472b6,
  })
);

// ---------- LEVEL 80 — THE ULTIMATE GOD APOCALYPSE (120 ENEMIES + FINAL BOSS) ----------
const p80: PlatformDef[] = [
  { x: -13.0, y: 0.4, z: 0, width: 6.4, height: 1.4, depth: 4.4, style: 'obsidian' },
  { x: -4.4, y: 2.4, z: 0, width: 5.8, height: 1.2, depth: 4.0, style: 'obsidian', move: { axis: 'y', range: 1.5, speed: 1.35, phase: 0 } },
  { x: 3.4, y: 1.0, z: 0, width: 6.6, height: 1.4, depth: 4.4, style: 'obsidian', lavaVent: true },
  { x: 11.4, y: 2.8, z: 0, width: 6.6, height: 1.3, depth: 4.4, style: 'obsidian', move: { axis: 'x', range: 1.45, speed: 1.35, phase: 1.6 } },
  { x: 18.2, y: 1.2, z: 0, width: 8.6, height: 1.7, depth: 5.4, style: 'obsidian' },
];
const e80: EnemySpawnDef[] = [];
const w80Arrows = [
  ArrowType.INFINITY_GOD,
  ArrowType.THUNDER,
  ArrowType.BLACK_HOLE,
  ArrowType.ULTIMATE_DRAGON,
  ArrowType.DIVINE_LASER,
  ArrowType.GLACIER,
  ArrowType.ROCKET,
];
// 70 Elite God Warriors
for (let i = 0; i < 70; i++) {
  e80.push(
    placeOn(p80, 1 + (i % 4), ((i % 5) - 2) * 0.44, {
      type: EnemyType.ELITE,
      name: `Elite God Warrior ${i + 1}`,
      hpOverride: 5400 + i * 48,
      arrowOverride: w80Arrows[i % w80Arrows.length],
      canBlock: i % 3 === 0,
      canTeleport: i % 6 === 0,
      role: i % 10 === 0 ? 'healer' : i % 8 === 0 ? 'protector' : 'standard',
      aggression: 2.12,
      armorColorOverride: 0x180710,
      accentColorOverride: 0xffd700,
      capeColorOverride: 0x7f1d1d,
      eyeColorOverride: 0xff2d55,
    })
  );
}
// 20 Legendary Snipers
for (let i = 0; i < 20; i++) {
  e80.push(
    placeOn(p80, 1 + (i % 4), ((i % 3) - 1) * 0.62, {
      type: EnemyType.ELITE,
      name: `Legendary Sniper ${i + 1}`,
      hpOverride: 5800 + i * 60,
      arrowOverride: i % 2 === 0 ? ArrowType.DIVINE_LASER : ArrowType.BLACK_HOLE,
      fireStyle: 'sniper',
      role: 'sniper',
      canTeleport: i % 3 === 0,
      aggression: 2.16,
      armorColorOverride: 0x1e1b4b,
      accentColorOverride: 0xfef08a,
      eyeColorOverride: 0x38bdf8,
    })
  );
}
// 10 Giant Titan Monsters
for (let i = 0; i < 10; i++) {
  e80.push(
    placeOn(p80, 2 + (i % 3), ((i % 4) - 1.5) * 0.44, {
      type: EnemyType.HEAVY,
      name: `Titan Monster ${i + 1}`,
      hpOverride: 12500 + i * 350,
      arrowOverride: i % 2 === 0 ? ArrowType.BLACK_HOLE : ArrowType.MAGMA,
      fireResist: true,
      canRegen: true,
      scaleOverride: 1.68,
      aggression: 2.04,
      armorColorOverride: 0x290707,
      accentColorOverride: 0xff4500,
      eyeColorOverride: 0xfde047,
    })
  );
}
// 10 Flying Dragon Attackers
for (let i = 0; i < 10; i++) {
  e80.push(
    placeOn(p80, 1 + (i % 4), ((i % 3) - 1) * 0.6, {
      type: EnemyType.ELITE,
      name: `Dragon Attacker ${i + 1}`,
      hpOverride: 8800 + i * 180,
      arrowOverride: i % 2 === 0 ? ArrowType.ULTIMATE_DRAGON : ArrowType.HELLFIRE,
      isFlying: true,
      fireResist: true,
      multiShot: 2,
      aggression: 2.14,
      armorColorOverride: 0x7f1d1d,
      accentColorOverride: 0xffd700,
      eyeColorOverride: 0xff4500,
    })
  );
}
// 10 Heavy Shield Guardians
for (let i = 0; i < 10; i++) {
  e80.push(
    placeOn(p80, 2 + (i % 3), ((i % 4) - 1.5) * 0.42, {
      type: EnemyType.ARMORED,
      name: `God Shield Guard ${i + 1}`,
      hpOverride: 10500 + i * 240,
      arrowOverride: ArrowType.THUNDER,
      hasShield: true,
      canBlock: true,
      role: 'protector',
      scaleOverride: 1.38,
      aggression: 2.0,
      armorColorOverride: 0x1c1917,
      accentColorOverride: 0x38bdf8,
      eyeColorOverride: 0xffd700,
    })
  );
}
const w80 = chunkWaves('God Apocalypse', e80, 20, [
  'Wave 1 · God Vanguard',
  'Wave 2 · Divine Phalanx',
  'Wave 3 · Sovereign Legion',
  'Wave 4 · Legendary Snipers',
  'Wave 5 · Titans & Dragons',
  'Wave 6 · THE INFINITY DARK GOD EMPEROR',
]);
w80[w80.length - 1].enemies.push(
  placeOn(p80, 4, 0.2, {
    type: EnemyType.BOSS,
    name: 'THE INFINITY DARK GOD EMPEROR',
    hpOverride: 1250000,
    bossVariant: 'infinity_dark_god_emperor',
    isDragonBoss: true,
    isFlying: true,
    hasShield: true,
    canBlock: true,
    canRegen: true,
    canTeleport: true,
    fireResist: true,
    multiShot: 5,
    arrowOverride: ArrowType.INFINITY_GOD,
    aggression: 2.24,
    scaleOverride: 2.75,
    armorColorOverride: 0x0b020c,
    accentColorOverride: 0xffd700,
    capeColorOverride: 0x7f1d1d,
    eyeColorOverride: 0xff2d55,
  })
);

export const LEVELS_71_80: LevelDef[] = [
  {
    id: 71,
    worldId: 15,
    name: 'SKY KINGDOM WAR',
    subtitle: 'Floating Sky Islands & Flying Castles',
    difficulty: 'Godlike',
    biome: 'sky_kingdom_war',
    objective: 'Brave howling sky winds & defeat the SKY KING EMPEROR.',
    playerSpawn: { x: -12.5, y: 1.5 },
    platforms: p71,
    enemies: [],
    waves: w71,
    traps: [
      { x: -1.0, y: 4.5, axis: 'y', range: 2.4, speed: 2.1, radius: 0.78, phase: 0, kind: 'electric' },
      { x: 7.4, y: 3.6, axis: 'x', range: 2.2, speed: 1.9, radius: 0.78, phase: 1.4, kind: 'blade' },
    ],
    coinReward: 65000,
    skullReward: 165,
    unlockArrowReward: ArrowType.WIND_BLADE,
    skyTop: '#0c4a6e',
    skyBottom: '#bae6fd',
    fogColor: '#93c5fd',
    fogNear: 30,
    fogFar: 112,
    sunColor: '#fff7ed',
    sunIntensity: 2.65,
    sunPos: [16, 26, 16],
    hemiSky: '#e0f2fe',
    hemiGround: '#38bdf8',
    hemiIntensity: 1.15,
    hasHazards: 'abyss',
    windForce: -4.2,
    ambientParticles: 'dust',
  },
  {
    id: 72,
    worldId: 15,
    name: 'VOLCANO DOOM BATTLE',
    subtitle: 'Giant Active Volcano & Lava Fortress',
    difficulty: 'Godlike',
    biome: 'volcano_doom',
    objective: 'Survive rising lava & volcanic boulders to slay the INFERNO VOLCANO TITAN.',
    playerSpawn: { x: -12.6, y: 1.8 },
    platforms: p72,
    enemies: [],
    waves: w72,
    traps: [
      { x: -0.6, y: 3.8, axis: 'y', range: 2.2, speed: 2.4, radius: 0.85, phase: 0.4, kind: 'fire_orb' },
      { x: 7.6, y: 4.2, axis: 'x', range: 2.4, speed: 2.2, radius: 0.85, phase: 1.9, kind: 'fire_orb' },
    ],
    coinReward: 74000,
    skullReward: 185,
    unlockArrowReward: ArrowType.MAGMA,
    skyTop: '#240507',
    skyBottom: '#b91c1c',
    fogColor: '#5c140e',
    fogNear: 25,
    fogFar: 98,
    sunColor: '#ff7033',
    sunIntensity: 2.75,
    sunPos: [14, 22, 16],
    hemiSky: '#fb923c',
    hemiGround: '#290707',
    hemiIntensity: 1.05,
    hasHazards: 'lava',
    risingLava: true,
    hasFallingHazards: true,
    explosiveBoulders: true,
    ambientParticles: 'embers',
  },
  {
    id: 73,
    worldId: 15,
    name: 'FROZEN DEATH KINGDOM',
    subtitle: 'Frozen Mountain, Ice Castle & Snowstorm',
    difficulty: 'Godlike',
    biome: 'frozen_death',
    objective: 'Endure blinding snowstorms & shatter the FROST DRAGON KING.',
    playerSpawn: { x: -12.6, y: 1.6 },
    platforms: p73,
    enemies: [],
    waves: w73,
    traps: [
      { x: -0.8, y: 3.6, axis: 'x', range: 2.3, speed: 2.2, radius: 0.82, phase: 0, kind: 'spike' },
      { x: 7.4, y: 4.0, axis: 'y', range: 2.4, speed: 2.3, radius: 0.82, phase: 1.5, kind: 'spike' },
    ],
    coinReward: 84000,
    skullReward: 205,
    unlockArrowReward: ArrowType.GLACIER,
    skyTop: '#0b2545',
    skyBottom: '#cfe9f7',
    fogColor: '#b6d8eb',
    fogNear: 22,
    fogFar: 82,
    sunColor: '#e0f2fe',
    sunIntensity: 2.4,
    sunPos: [-12, 24, 18],
    hemiSky: '#bae6fd',
    hemiGround: '#1e3a5f',
    hemiIntensity: 1.15,
    hasHazards: 'abyss',
    windForce: -3.2,
    weatherOverlay: 'snowstorm',
    ambientParticles: 'snow',
  },
  {
    id: 74,
    worldId: 15,
    name: 'CYBERPUNK DESTRUCTION CITY',
    subtitle: 'Futuristic Neon City & Robot Factories',
    difficulty: 'Godlike',
    biome: 'cyberpunk_city',
    objective: 'Bypass laser traps & destroy the MECHA DESTRUCTION OVERLORD.',
    playerSpawn: { x: -12.6, y: 1.5 },
    platforms: p74,
    enemies: [],
    waves: w74,
    traps: [
      { x: -0.4, y: 3.8, axis: 'y', range: 2.6, speed: 2.6, radius: 0.85, phase: 0, kind: 'laser' },
      { x: 7.2, y: 3.5, axis: 'x', range: 2.6, speed: 2.4, radius: 0.85, phase: 1.2, kind: 'laser' },
      { x: 14.0, y: 4.4, axis: 'y', range: 2.2, speed: 2.7, radius: 0.78, phase: 2.4, kind: 'electric' },
    ],
    coinReward: 95000,
    skullReward: 225,
    skyTop: '#0a041f',
    skyBottom: '#2d0c4e',
    fogColor: '#1a0a36',
    fogNear: 26,
    fogFar: 100,
    sunColor: '#22d3ee',
    sunIntensity: 2.4,
    sunPos: [10, 22, 18],
    hemiSky: '#f43f5e',
    hemiGround: '#0a0d1c',
    hemiIntensity: 1.05,
    hasHazards: 'abyss',
    hasLightningStorm: true,
    ambientParticles: 'sparks',
  },
  {
    id: 75,
    worldId: 15,
    name: 'HAUNTED SHADOW CASTLE',
    subtitle: 'Haunted Castle, Dark Forest & Dungeon',
    difficulty: 'Supreme',
    biome: 'haunted_shadow',
    objective: 'Strike down stealthy phantoms & defeat the IMMORTAL SHADOW DEMON.',
    playerSpawn: { x: -12.6, y: 1.5 },
    platforms: p75,
    enemies: [],
    waves: w75,
    traps: [
      { x: -0.8, y: 3.6, axis: 'y', range: 2.5, speed: 2.3, radius: 0.86, phase: 0.2, kind: 'dark_magic' },
      { x: 7.4, y: 4.2, axis: 'x', range: 2.5, speed: 2.2, radius: 0.86, phase: 1.7, kind: 'dark_magic' },
    ],
    coinReward: 108000,
    skullReward: 250,
    unlockArrowReward: ArrowType.SOUL_REAPER,
    skyTop: '#0c041a',
    skyBottom: '#3b0764',
    fogColor: '#1d0a33',
    fogNear: 24,
    fogFar: 90,
    sunColor: '#e879f9',
    sunIntensity: 2.15,
    sunPos: [-10, 24, 18],
    hemiSky: '#a855f7',
    hemiGround: '#0d0914',
    hemiIntensity: 0.95,
    hasHazards: 'abyss',
    ambientParticles: 'dust',
  },
  {
    id: 76,
    worldId: 16,
    name: 'DESERT APOCALYPSE',
    subtitle: 'Giant Desert, Ancient Pyramid & Sandstorm',
    difficulty: 'Supreme',
    biome: 'desert_apocalypse',
    objective: 'Fight through fierce sandstorms & overthrow the ANCIENT DESERT GOD.',
    playerSpawn: { x: -12.6, y: 1.5 },
    platforms: p76,
    enemies: [],
    waves: w76,
    traps: [
      { x: -0.6, y: 3.8, axis: 'x', range: 2.4, speed: 2.2, radius: 0.84, phase: 0, kind: 'spike' },
      { x: 7.4, y: 3.8, axis: 'y', range: 2.5, speed: 2.4, radius: 0.84, phase: 1.3, kind: 'blade' },
    ],
    coinReward: 122000,
    skullReward: 280,
    unlockArrowReward: ArrowType.SANDSTORM,
    skyTop: '#78350f',
    skyBottom: '#f59e0b',
    fogColor: '#d99b52',
    fogNear: 24,
    fogFar: 88,
    sunColor: '#fde68a',
    sunIntensity: 2.75,
    sunPos: [18, 22, 14],
    hemiSky: '#fde047',
    hemiGround: '#78350f',
    hemiIntensity: 1.1,
    hasHazards: 'abyss',
    hasFallingHazards: true,
    windForce: -4.8,
    weatherOverlay: 'sandstorm',
    ambientParticles: 'dust',
  },
  {
    id: 77,
    worldId: 16,
    name: 'UNDERWATER ATLANTIS WAR',
    subtitle: 'Underwater Kingdom & Deep Sea Temple',
    difficulty: 'Supreme',
    biome: 'underwater_atlantis',
    objective: 'Master buoyant currents & defeat the ATLANTIS SEA DESTROYER.',
    playerSpawn: { x: -12.6, y: 1.6 },
    platforms: p77,
    enemies: [],
    waves: w77,
    traps: [
      { x: -0.8, y: 3.6, axis: 'y', range: 2.4, speed: 1.9, radius: 0.84, phase: 0.3, kind: 'electric' },
      { x: 7.4, y: 4.0, axis: 'x', range: 2.4, speed: 1.8, radius: 0.84, phase: 1.9, kind: 'electric' },
    ],
    coinReward: 138000,
    skullReward: 310,
    unlockArrowReward: ArrowType.AQUA_TRIDENT,
    skyTop: '#042f2e',
    skyBottom: '#0891b2',
    fogColor: '#0e7490',
    fogNear: 24,
    fogFar: 92,
    sunColor: '#67e8f9',
    sunIntensity: 2.25,
    sunPos: [8, 28, 16],
    hemiSky: '#22d3ee',
    hemiGround: '#083344',
    hemiIntensity: 1.05,
    hasHazards: 'abyss',
    windForce: 2.4,
    gravityScale: 0.56,
    weatherOverlay: 'underwater',
    ambientParticles: 'sparks',
  },
  {
    id: 78,
    worldId: 16,
    name: 'SPACE INVASION WAR',
    subtitle: 'Alien Planet, Space Station & Moon Battlefield',
    difficulty: 'Supreme',
    biome: 'space_invasion',
    objective: 'Fight in low gravity amidst meteor showers & stop the GALAXY INVASION COMMANDER.',
    playerSpawn: { x: -12.6, y: 1.6 },
    platforms: p78,
    enemies: [],
    waves: w78,
    traps: [
      { x: -0.6, y: 4.0, axis: 'y', range: 2.8, speed: 2.3, radius: 0.85, phase: 0, kind: 'laser' },
      { x: 7.6, y: 3.8, axis: 'x', range: 2.5, speed: 2.1, radius: 0.85, phase: 1.4, kind: 'electric' },
    ],
    coinReward: 158000,
    skullReward: 350,
    skyTop: '#020617',
    skyBottom: '#1e1b4b',
    fogColor: '#0f172a',
    fogNear: 32,
    fogFar: 118,
    sunColor: '#38bdf8',
    sunIntensity: 2.45,
    sunPos: [16, 24, 18],
    hemiSky: '#818cf8',
    hemiGround: '#020617',
    hemiIntensity: 1.0,
    hasHazards: 'abyss',
    hasFallingHazards: true,
    explosiveBoulders: true,
    gravityScale: 0.48,
    ambientParticles: 'sparks',
  },
  {
    id: 79,
    worldId: 16,
    name: 'MULTIVERSE CHAOS WAR',
    subtitle: 'Multiple Dimensions & Time-Warp Arena',
    difficulty: 'Supreme',
    biome: 'multiverse_chaos',
    objective: 'Survive shifting dimensions & vanquish the MULTIVERSE DESTROYER GOD.',
    playerSpawn: { x: -12.6, y: 1.6 },
    platforms: p79,
    enemies: [],
    waves: w79,
    traps: [
      { x: -0.8, y: 4.2, axis: 'y', range: 2.6, speed: 2.5, radius: 0.86, phase: 0, kind: 'dark_magic' },
      { x: 7.4, y: 3.8, axis: 'x', range: 2.6, speed: 2.4, radius: 0.86, phase: 1.5, kind: 'laser' },
      { x: 14.2, y: 4.6, axis: 'y', range: 2.2, speed: 2.6, radius: 0.82, phase: 2.6, kind: 'electric' },
    ],
    coinReward: 185000,
    skullReward: 400,
    unlockArrowReward: ArrowType.BLACK_HOLE,
    skyTop: '#1e0936',
    skyBottom: '#0284c7',
    fogColor: '#2e1065',
    fogNear: 28,
    fogFar: 108,
    sunColor: '#e879f9',
    sunIntensity: 2.7,
    sunPos: [-12, 24, 18],
    hemiSky: '#c084fc',
    hemiGround: '#0c4a6e',
    hemiIntensity: 1.1,
    hasHazards: 'abyss',
    hasLightningStorm: true,
    hasFallingHazards: true,
    weatherOverlay: 'multiverse',
    ambientParticles: 'sparks',
  },
  {
    id: 80,
    worldId: 16,
    name: 'THE ULTIMATE GOD APOCALYPSE',
    subtitle: '120 Enemies · THE INFINITY DARK GOD EMPEROR',
    difficulty: 'Supreme',
    biome: 'ultimate_god_apocalypse',
    objective: 'Defeat all 120 god-tier foes & shatter THE INFINITY DARK GOD EMPEROR.',
    playerSpawn: { x: -13.0, y: 1.8 },
    platforms: p80,
    enemies: [],
    waves: w80,
    traps: [
      { x: -1.0, y: 4.0, axis: 'y', range: 2.8, speed: 2.7, radius: 0.9, phase: 0, kind: 'laser' },
      { x: 7.4, y: 4.4, axis: 'x', range: 2.8, speed: 2.5, radius: 0.9, phase: 1.2, kind: 'dark_magic' },
      { x: 14.4, y: 3.8, axis: 'y', range: 2.5, speed: 2.8, radius: 0.88, phase: 2.5, kind: 'fire_orb' },
    ],
    coinReward: 350000,
    skullReward: 700,
    unlockArrowRewards: [ArrowType.INFINITY_GOD, ArrowType.BLACK_HOLE],
    skinReward: 'god_emperor',
    championTitle: 'Infinity God Emperor',
    skyTop: '#08010c',
    skyBottom: '#881337',
    fogColor: '#2a0814',
    fogNear: 30,
    fogFar: 118,
    sunColor: '#ffd700',
    sunIntensity: 3.4,
    sunPos: [8, 26, 20],
    hemiSky: '#fde047',
    hemiGround: '#1a040a',
    hemiIntensity: 1.2,
    hasHazards: 'lava',
    hasFallingHazards: true,
    hasLightningStorm: true,
    explosiveBoulders: true,
    weatherOverlay: 'multiverse',
    ambientParticles: 'embers',
  },
];
