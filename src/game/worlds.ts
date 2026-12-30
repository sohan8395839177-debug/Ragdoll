import { ArrowType, PlayerSkinId } from './types';

export interface WorldDef {
  id: number;
  name: string;
  shortName: string;
  tagline: string;
  levelStart: number;
  levelEnd: number;
  accentHex: string;
  glowRgba: string;
  gradientCss: string;
  borderClass: string;
  badgeTextClass: string;
  completionCoins: number;
  completionSkulls: number;
  completionSkin?: PlayerSkinId;
  completionTitle?: string;
  completionWeapon?: ArrowType;
}

/**
 * Exactly 10 Worlds of 5 Levels each — every 5 levels introduces a new world,
 * fresh visual environment, escalated enemy roster, and a signature boss battle.
 */
export const WORLDS: WorldDef[] = [
  {
    id: 1,
    name: 'Classic Realms',
    shortName: 'World 1',
    tagline: 'Training Grounds to the Frost Warlord',
    levelStart: 1,
    levelEnd: 5,
    accentHex: '#38bdf8',
    glowRgba: 'rgba(56, 189, 248, 0.25)',
    gradientCss: 'linear-gradient(135deg, rgba(12,74,110,0.48) 0%, rgba(20,24,28,0.92) 100%)',
    borderClass: 'border-sky-400/55',
    badgeTextClass: 'text-sky-300',
    completionCoins: 400,
    completionSkulls: 8,
    completionTitle: 'Frostbreaker',
  },
  {
    id: 2,
    name: 'Elemental Citadel',
    shortName: 'World 2',
    tagline: 'Lava, Sky & Temple to Dragon Warrior Ignis',
    levelStart: 6,
    levelEnd: 10,
    accentHex: '#f59e0b',
    glowRgba: 'rgba(245, 158, 11, 0.28)',
    gradientCss: 'linear-gradient(135deg, rgba(120,53,15,0.48) 0%, rgba(24,18,16,0.94) 100%)',
    borderClass: 'border-amber-400/60',
    badgeTextClass: 'text-amber-300',
    completionCoins: 750,
    completionSkulls: 12,
    completionTitle: 'Realm Guardian',
  },
  {
    id: 3,
    name: 'Cataclysm Saga',
    shortName: 'World 3',
    tagline: 'Hellfire War through the Massive Ice Dragon',
    levelStart: 11,
    levelEnd: 15,
    accentHex: '#f97316',
    glowRgba: 'rgba(249, 115, 22, 0.3)',
    gradientCss: 'linear-gradient(135deg, rgba(124,45,18,0.5) 0%, rgba(20,10,18,0.94) 100%)',
    borderClass: 'border-orange-400/60',
    badgeTextClass: 'text-orange-300',
    completionCoins: 1400,
    completionSkulls: 16,
    completionTitle: 'Cataclysm Victor',
  },
  {
    id: 4,
    name: 'Cyber & Titan War',
    shortName: 'World 4',
    tagline: 'Robot Invasion to the Ultimate Emperor',
    levelStart: 16,
    levelEnd: 20,
    accentHex: '#eab308',
    glowRgba: 'rgba(234, 179, 8, 0.3)',
    gradientCss: 'linear-gradient(135deg, rgba(113,63,18,0.5) 0%, rgba(16,14,26,0.94) 100%)',
    borderClass: 'border-yellow-400/60',
    badgeTextClass: 'text-yellow-300',
    completionCoins: 2100,
    completionSkulls: 20,
    completionTitle: 'Imperial Challenger',
  },
  {
    id: 5,
    name: 'Monster Kingdom',
    shortName: 'World 5',
    tagline: 'Spider King, Bone Emperor & Mega Monster',
    levelStart: 21,
    levelEnd: 25,
    accentHex: '#4ade80',
    glowRgba: 'rgba(74, 222, 128, 0.28)',
    gradientCss: 'linear-gradient(135deg, rgba(20,83,45,0.52) 0%, rgba(12,18,14,0.94) 100%)',
    borderClass: 'border-emerald-400/60',
    badgeTextClass: 'text-emerald-300',
    completionCoins: 2800,
    completionSkulls: 22,
    completionSkin: 'monster_slayer',
    completionTitle: 'Monster Slayer',
  },
  {
    id: 6,
    name: 'Dragon Universe',
    shortName: 'World 6',
    tagline: 'Fire, Ice, Shadow & Ancient Dragon God',
    levelStart: 26,
    levelEnd: 30,
    accentHex: '#fb7185',
    glowRgba: 'rgba(251, 113, 133, 0.3)',
    gradientCss: 'linear-gradient(135deg, rgba(136,19,55,0.5) 0%, rgba(18,12,24,0.94) 100%)',
    borderClass: 'border-rose-400/65',
    badgeTextClass: 'text-rose-300',
    completionCoins: 4200,
    completionSkulls: 28,
    completionSkin: 'dragon_knight',
    completionTitle: 'Dragon Sovereign',
    completionWeapon: ArrowType.DRAGON,
  },
  {
    id: 7,
    name: 'Robot War',
    shortName: 'World 7',
    tagline: 'Neon Cities, Alien Fleet & Ultimate Robot',
    levelStart: 31,
    levelEnd: 35,
    accentHex: '#22d3ee',
    glowRgba: 'rgba(34, 211, 238, 0.3)',
    gradientCss: 'linear-gradient(135deg, rgba(22,78,99,0.55) 0%, rgba(8,15,32,0.94) 100%)',
    borderClass: 'border-cyan-400/65',
    badgeTextClass: 'text-cyan-300',
    completionCoins: 5600,
    completionSkulls: 34,
    completionSkin: 'cyber_sentinel',
    completionTitle: 'Cyber Breaker',
    completionWeapon: ArrowType.LASER,
  },
  {
    id: 8,
    name: 'Dark Gods',
    shortName: 'World 8',
    tagline: 'Demon Fortress, Chaos God & Destroyer God',
    levelStart: 36,
    levelEnd: 40,
    accentHex: '#c084fc',
    glowRgba: 'rgba(192, 132, 252, 0.32)',
    gradientCss: 'linear-gradient(135deg, rgba(88,28,135,0.55) 0%, rgba(18,8,20,0.95) 100%)',
    borderClass: 'border-purple-400/65',
    badgeTextClass: 'text-purple-300',
    completionCoins: 7500,
    completionSkulls: 42,
    completionSkin: 'dark_god',
    completionTitle: 'God Slayer',
    completionWeapon: ArrowType.SHADOW,
  },
  {
    id: 9,
    name: 'Ultimate Universe',
    shortName: 'World 9',
    tagline: 'Space Arenas, Cosmic Titan & World Eater',
    levelStart: 41,
    levelEnd: 45,
    accentHex: '#38bdf8',
    glowRgba: 'rgba(56, 189, 248, 0.34)',
    gradientCss: 'linear-gradient(135deg, rgba(49,46,129,0.6) 0%, rgba(9,9,24,0.95) 100%)',
    borderClass: 'border-sky-400/70',
    badgeTextClass: 'text-sky-300',
    completionCoins: 9800,
    completionSkulls: 52,
    completionSkin: 'cosmic_ranger',
    completionTitle: 'Cosmic Conqueror',
    completionWeapon: ArrowType.COSMIC,
  },
  {
    id: 10,
    name: 'Legendary Final Battles',
    shortName: 'World 10',
    tagline: 'War God to the ULTIMATE SUPREME GOD',
    levelStart: 46,
    levelEnd: 50,
    accentHex: '#ffd700',
    glowRgba: 'rgba(255, 215, 0, 0.38)',
    gradientCss: 'linear-gradient(135deg, rgba(161,98,7,0.56) 0%, rgba(14,8,6,0.96) 100%)',
    borderClass: 'border-amber-300/85',
    badgeTextClass: 'text-amber-200',
    completionCoins: 20000,
    completionSkulls: 80,
    completionSkin: 'supreme_gold',
    completionTitle: 'Supreme Godslayer',
    completionWeapon: ArrowType.GOD,
  },
];

export function getWorldForLevel(levelId: number): WorldDef {
  return WORLDS.find((w) => levelId >= w.levelStart && levelId <= w.levelEnd) ?? WORLDS[0];
}

export interface PlayerSkinSpec {
  id: PlayerSkinId;
  name: string;
  unlockHint: string;
  armorHex: string;
  accentHex: string;
  capeHex: string;
  armorColor: number;
  accentColor: number;
  capeColor: number;
  eyeColor: number;
  bowWoodColor: number;
  bowTrimColor: number;
}

export const PLAYER_SKINS: PlayerSkinSpec[] = [
  {
    id: 'classic',
    name: 'Ironbow',
    unlockHint: 'Starter Hero',
    armorHex: '#334155',
    accentHex: '#f59e0b',
    capeHex: '#991b1b',
    armorColor: 0x3a4a5e,
    accentColor: 0xd9a841,
    capeColor: 0x9e251d,
    eyeColor: 0x7ec8ff,
    bowWoodColor: 0x6f4321,
    bowTrimColor: 0xd6a648,
  },
  {
    id: 'monster_slayer',
    name: 'Venom Hunter',
    unlockHint: 'Clear World 5',
    armorHex: '#14532d',
    accentHex: '#4ade80',
    capeHex: '#1e293b',
    armorColor: 0x1e3a2f,
    accentColor: 0x4ade80,
    capeColor: 0x14261c,
    eyeColor: 0x86efac,
    bowWoodColor: 0x1f3622,
    bowTrimColor: 0x4ade80,
  },
  {
    id: 'dragon_knight',
    name: 'Dragon Knight',
    unlockHint: 'Clear World 6',
    armorHex: '#7f1d1d',
    accentHex: '#fb923c',
    capeHex: '#450a0a',
    armorColor: 0x4a1616,
    accentColor: 0xff6b22,
    capeColor: 0x7f1d1d,
    eyeColor: 0xfde047,
    bowWoodColor: 0x3b1212,
    bowTrimColor: 0xff8c2a,
  },
  {
    id: 'cyber_sentinel',
    name: 'Cyber Sentinel',
    unlockHint: 'Clear World 7',
    armorHex: '#0f172a',
    accentHex: '#22d3ee',
    capeHex: '#1e3a8a',
    armorColor: 0x1e293b,
    accentColor: 0x22d3ee,
    capeColor: 0x0e7490,
    eyeColor: 0x67e8f9,
    bowWoodColor: 0x0f172a,
    bowTrimColor: 0x22d3ee,
  },
  {
    id: 'dark_god',
    name: 'Chaos Warden',
    unlockHint: 'Clear World 8',
    armorHex: '#2e1065',
    accentHex: '#c084fc',
    capeHex: '#581c87',
    armorColor: 0x1f1133,
    accentColor: 0xc084fc,
    capeColor: 0x4c1d95,
    eyeColor: 0xf472b6,
    bowWoodColor: 0x1d0f2e,
    bowTrimColor: 0xe879f9,
  },
  {
    id: 'cosmic_ranger',
    name: 'Star Strider',
    unlockHint: 'Clear World 9',
    armorHex: '#1e1b4b',
    accentHex: '#38bdf8',
    capeHex: '#0c4a6e',
    armorColor: 0x172554,
    accentColor: 0x38bdf8,
    capeColor: 0x312e81,
    eyeColor: 0xe0f2fe,
    bowWoodColor: 0x172554,
    bowTrimColor: 0x7dd3fc,
  },
  {
    id: 'supreme_gold',
    name: 'Supreme Sovereign',
    unlockHint: 'Clear Level 50',
    armorHex: '#1c1917',
    accentHex: '#ffd700',
    capeHex: '#991b1b',
    armorColor: 0x14110f,
    accentColor: 0xffd700,
    capeColor: 0x991b1b,
    eyeColor: 0xffef47,
    bowWoodColor: 0x1c140a,
    bowTrimColor: 0xffd700,
  },
];

export function getSkinSpec(id: PlayerSkinId | undefined): PlayerSkinSpec {
  return PLAYER_SKINS.find((s) => s.id === id) ?? PLAYER_SKINS[0];
}
