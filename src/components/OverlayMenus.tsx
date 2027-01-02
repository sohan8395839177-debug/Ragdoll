import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  Axe,
  Bomb,
  Check,
  ChevronRight,
  Coins,
  Crosshair,
  Crown,
  Eye,
  FastForward,
  FileText,
  Flame,
  Gauge,
  Gift,
  Hammer,
  Heart,
  Lock,
  Maximize2,
  Minimize2,
  Monitor,
  Music,
  Navigation,
  Package,
  Palette,
  Play,
  RotateCcw,
  Settings,
  Shield,
  Skull,
  Smartphone,
  Snowflake,
  Sparkles,
  Star,
  Sword,
  Target,
  Trash2,
  Trophy,
  Video,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  Orbit,
  X,
  Zap,
} from 'lucide-react';
import {
  ArrowType,
  GamePhase,
  GameSnapshot,
  GraphicsQuality,
  MobileControlsMode,
  PlayerSkinId,
  UpgradeState,
} from '../game/types';
import { LEVELS } from '../game/levels';
import { ARROW_ORDER, ARROW_SPECS } from '../game/weapons';
import { DAILY_REWARDS, getUpgradeCost } from '../game/engine';
import { getSkinSpec, getWorldForLevel, PLAYER_SKINS, WORLDS } from '../game/worlds';
import { TopProfileBar } from './TopProfileBar';
import { WeaponPreview3D } from './WeaponPreview3D';
import { GoogleAdBanner } from './AdOverlay';
import { PWAInstallButton } from './PWAControls';
import { ConsentStatus } from '../game/adsManager';
import thumbTrainingForest from '../assets/images/thumb_training_forest_1798431973050.jpg';
import thumbDesertTemple from '../assets/images/thumb_desert_temple_1798431973946.jpg';
import thumbCastleDark from '../assets/images/thumb_castle_dark_1798431973394.jpg';
import thumbFrozenSky from '../assets/images/thumb_frozen_sky_1798431973422.jpg';
import thumbLavaDragon from '../assets/images/thumb_lava_dragon_1798431974554.jpg';

interface OverlayMenusProps {
  snap: GameSnapshot;
  isFullscreen: boolean;
  onStartLevel: (id: number) => void;
  onSetPhase: (phase: GamePhase) => void;
  onSelectArrow: (type: ArrowType) => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onBuyUpgrade: (key: keyof UpgradeState) => void;
  onBuyArrows: (type: ArrowType) => void;
  onBuyArrowsWithSkulls: (type: ArrowType) => void;
  onToggleMute: () => void;
  onToggleTrajectory: () => void;
  onToggleFullscreen: () => void;
  onSetSfxVolume: (v: number) => void;
  onSetMusicVolume: (v: number) => void;
  onSetGraphicsQuality: (q: GraphicsQuality) => void;
  onSetCameraSensitivity: (v: number) => void;
  onSetControlSensitivity: (v: number) => void;
  onSetMobileControlsMode: (m: MobileControlsMode) => void;
  onToggleDamageNumbers: () => void;
  onToggleCameraShake: () => void;
  onSetMobileButtonScale: (v: number) => void;
  onSetUiScale: (v: number) => void;
  onRestoreDefaults: () => void;
  onRenamePlayer: (name: string) => void;
  onClaimDaily: () => void;
  onResetProgress: () => void;
  onSelectSkin: (skinId: PlayerSkinId) => void;
  bonusAdCooldown: number;
  onWatchDoubleVictoryAd: () => void;
  onWatchReviveAd: () => void;
  onWatchBonusGoldAd: () => void;
  onWatchDailyBonusAd: () => void;
  adsRemoved: boolean;
  consentStatus: ConsentStatus;
  onPurchaseRemoveAds: () => Promise<string>;
  onRestorePurchases: () => Promise<string>;
  onResetRemoveAdsStub: () => void;
  onSetAdConsent: (status: 'granted' | 'denied') => void;
}

const THUMB_BY_BIOME: Record<string, string> = {
  training: thumbTrainingForest,
  forest: thumbTrainingForest,
  desert: thumbDesertTemple,
  temple: thumbDesertTemple,
  castle: thumbCastleDark,
  dark_castle: thumbCastleDark,
  snow: thumbFrozenSky,
  sky: thumbFrozenSky,
  lava: thumbLavaDragon,
  titan: thumbLavaDragon,
  towers: thumbCastleDark,
  hellfire: thumbLavaDragon,
  apocalypse: thumbLavaDragon,
  cursed_forest: thumbTrainingForest,
  lost_kingdom: thumbDesertTemple,
  ice_dragon: thumbFrozenSky,
  robot: thumbCastleDark,
  demon: thumbLavaDragon,
  titan_war: thumbCastleDark,
  sky_apocalypse: thumbFrozenSky,
  emperor: thumbLavaDragon,
  monster_forest: thumbTrainingForest,
  skeleton_empire: thumbCastleDark,
  venom_valley: thumbTrainingForest,
  blood_castle: thumbCastleDark,
  monster_apocalypse: thumbLavaDragon,
  dragon_mountain: thumbLavaDragon,
  shadow_realm: thumbCastleDark,
  dragon_kingdom: thumbLavaDragon,
  dragon_apocalypse: thumbLavaDragon,
  robot_city: thumbCastleDark,
  cyber_battlefield: thumbCastleDark,
  machine_empire: thumbCastleDark,
  alien_invasion: thumbTrainingForest,
  cyber_apocalypse: thumbLavaDragon,
  fallen_heaven: thumbDesertTemple,
  chaos_realm: thumbLavaDragon,
  apocalypse_realm: thumbLavaDragon,
  sky_kingdom: thumbFrozenSky,
  space_battlefield: thumbCastleDark,
  infinite_dragons: thumbLavaDragon,
  shadow_apocalypse: thumbCastleDark,
  world_destroyer: thumbLavaDragon,
  legendary_arena: thumbDesertTemple,
  immortal_kingdom: thumbDesertTemple,
  dragon_god_realm: thumbLavaDragon,
  infinite_darkness: thumbCastleDark,
  final_apocalypse: thumbLavaDragon,
};

const THUMB_FILTER_BY_LEVEL: Record<number, string> = {
  1: 'brightness(1.06) saturate(1.1)',
  2: 'brightness(0.96) hue-rotate(8deg) saturate(1.22)',
  3: 'brightness(1.04) saturate(1.15)',
  4: 'brightness(1.06) contrast(1.08) sepia(0.08)',
  5: 'brightness(1.1) hue-rotate(-10deg) saturate(1.2)',
  6: 'brightness(1.02) saturate(1.18)',
  7: 'brightness(1.06) hue-rotate(16deg) saturate(1.12)',
  8: 'brightness(0.96) contrast(1.12) saturate(1.28)',
  9: 'brightness(0.86) contrast(1.18) hue-rotate(-18deg)',
  10: 'brightness(1.08) contrast(1.16) saturate(1.34)',
  11: 'brightness(0.96) contrast(1.24) saturate(1.65) hue-rotate(-12deg)',
  12: 'brightness(0.84) contrast(1.34) saturate(1.55) hue-rotate(-42deg)',
  13: 'brightness(0.8) contrast(1.24) saturate(1.28) hue-rotate(55deg)',
  14: 'brightness(0.96) contrast(1.16) saturate(1.35) hue-rotate(145deg)',
  15: 'brightness(1.08) contrast(1.18) saturate(1.42) hue-rotate(-15deg)',
  16: 'brightness(0.9) contrast(1.32) saturate(1.65) hue-rotate(135deg)',
  17: 'brightness(0.88) contrast(1.34) saturate(1.78) hue-rotate(-24deg)',
  18: 'brightness(0.84) contrast(1.28) saturate(0.88) sepia(0.26)',
  19: 'brightness(0.98) contrast(1.28) saturate(1.46) hue-rotate(28deg)',
  20: 'brightness(0.92) contrast(1.42) saturate(1.58) sepia(0.32)',
  21: 'brightness(0.8) contrast(1.22) saturate(1.35) hue-rotate(65deg)',
  22: 'brightness(0.84) contrast(1.28) grayscale(0.45)',
  23: 'brightness(0.86) contrast(1.25) saturate(1.65) hue-rotate(78deg)',
  24: 'brightness(0.76) contrast(1.32) saturate(1.7) hue-rotate(-18deg)',
  25: 'brightness(0.82) contrast(1.38) saturate(1.75) hue-rotate(-28deg)',
  26: 'brightness(0.94) contrast(1.28) saturate(1.6) hue-rotate(-10deg)',
  27: 'brightness(1.06) contrast(1.2) saturate(1.5) hue-rotate(-18deg)',
  28: 'brightness(0.74) contrast(1.38) saturate(1.55) hue-rotate(225deg)',
  29: 'brightness(0.96) contrast(1.3) saturate(1.7) hue-rotate(8deg)',
  30: 'brightness(0.88) contrast(1.42) saturate(1.85) hue-rotate(-22deg)',
  31: 'brightness(0.88) contrast(1.35) saturate(1.6) hue-rotate(140deg)',
  32: 'brightness(0.86) contrast(1.38) saturate(1.7) hue-rotate(210deg)',
  33: 'brightness(0.82) contrast(1.4) saturate(1.45) hue-rotate(165deg)',
  34: 'brightness(0.9) contrast(1.25) saturate(1.35) sepia(0.25)',
  35: 'brightness(0.84) contrast(1.42) saturate(1.8) hue-rotate(-32deg)',
  36: 'brightness(0.72) contrast(1.36) saturate(1.5) hue-rotate(235deg)',
  37: 'brightness(0.7) contrast(1.4) saturate(1.35) hue-rotate(215deg)',
  38: 'brightness(0.8) contrast(1.42) saturate(1.8) hue-rotate(-40deg)',
  39: 'brightness(0.66) contrast(1.48) saturate(1.4) hue-rotate(195deg)',
  40: 'brightness(0.86) contrast(1.44) saturate(1.75) sepia(0.22)',
  41: 'brightness(1.1) contrast(1.22) saturate(1.55) hue-rotate(-8deg)',
  42: 'brightness(0.98) contrast(1.32) saturate(1.65) hue-rotate(155deg)',
  43: 'brightness(0.94) contrast(1.26) saturate(1.4) sepia(0.35)',
  44: 'brightness(0.78) contrast(1.4) saturate(1.75) hue-rotate(220deg)',
  45: 'brightness(0.84) contrast(1.46) saturate(1.85) hue-rotate(245deg)',
  46: 'brightness(0.96) contrast(1.36) saturate(1.55) sepia(0.28)',
  47: 'brightness(1.0) contrast(1.38) saturate(1.65) sepia(0.38)',
  48: 'brightness(0.82) contrast(1.42) saturate(1.7) hue-rotate(230deg)',
  49: 'brightness(0.88) contrast(1.45) saturate(1.9) hue-rotate(-14deg)',
  50: 'brightness(1.02) contrast(1.52) saturate(1.75) sepia(0.42)',
};

const BOW_DISPLAY_NAMES: Record<ArrowType, string> = {
  [ArrowType.NORMAL]: 'Normal Bow',
  [ArrowType.RAINBOW]: 'Multi-Color Rainbow Bow',
  [ArrowType.KNIFE]: 'Throwing Knife',
  [ArrowType.BULLET]: 'Blaster Gun',
  [ArrowType.SWORD]: 'Flying Sword',
  [ArrowType.BOMB]: 'Iron Bomb',
  [ArrowType.DYNAMITE]: 'TNT Dynamite',
  [ArrowType.AXE]: 'Battle Axe',
  [ArrowType.FIRE]: 'Fire Bow',
  [ArrowType.ICE]: 'Ice Bow',
  [ArrowType.ELECTRIC]: 'Electric Bow',
  [ArrowType.EXPLOSIVE]: 'Explosive Bow',
  [ArrowType.POISON]: 'Poison Bow',
  [ArrowType.HEAVY]: 'Heavy Bow',
  [ArrowType.DOUBLE]: 'Double Arrow Bow',
  [ArrowType.TRIPLE]: 'Triple Arrow',
  [ArrowType.FIVE_SPREAD]: 'Five-Spread Phoenix',
  [ArrowType.RAPID]: 'Rapid Fire Bow',
  [ArrowType.PIERCING]: 'Piercing Lance',
  [ArrowType.HOMING]: 'Homing Soul Bow',
  [ArrowType.EMPEROR]: 'Legendary Emperor Bow',
  [ArrowType.DRAGON]: 'Dragon Fire Bow',
  [ArrowType.LASER]: 'Cyber Laser Bow',
  [ArrowType.SHADOW]: 'Shadow Void Bow',
  [ArrowType.COSMIC]: 'Cosmic Star Bow',
  [ArrowType.GOD]: 'Supreme God Bow',
  [ArrowType.SNIPER]: 'Long-Range Sniper Bow',
  [ArrowType.ROCKET]: 'Ultimate Rocket Bow',
  [ArrowType.ACID]: 'Toxic Acid Launcher',
  [ArrowType.THUNDER]: 'Thunder Crossbow',
  [ArrowType.GOLDEN_DRAGON]: 'Legendary Golden Bow',
  [ArrowType.PLASMA]: 'Plasma Bow',
  [ArrowType.HELLFIRE]: 'Hellfire Bow',
  [ArrowType.CURSED]: 'Cursed Shadow Bow',
  [ArrowType.DIVINE_LASER]: 'Divine Laser Bow',
  [ArrowType.ULTIMATE_DRAGON]: 'Ultimate Dragon God Bow',
  [ArrowType.WIND_BLADE]: 'Wind Blade Bow',
  [ArrowType.MAGMA]: 'Magma Doom Bow',
  [ArrowType.GLACIER]: 'Glacier Storm Bow',
  [ArrowType.SOUL_REAPER]: 'Soul Reaper Bow',
  [ArrowType.SANDSTORM]: 'Sandstorm Fury Bow',
  [ArrowType.AQUA_TRIDENT]: 'Atlantis Trident Bow',
  [ArrowType.BLACK_HOLE]: 'Black Hole Singularity Bow',
  [ArrowType.INFINITY_GOD]: 'Infinity God Bow',
};

const UPGRADE_META: Array<{
  key: keyof UpgradeState;
  label: string;
  desc: string;
  bonus: string;
  accent: string;
  icon: React.ReactNode;
}> = [
  {
    key: 'healthLevel',
    label: 'Health',
    desc: 'Increases maximum hero vitality',
    bonus: '+20 Max HP',
    accent: '#22C55E',
    icon: <Heart className="w-5 h-5 text-emerald-400" />,
  },
  {
    key: 'staminaLevel',
    label: 'Stamina',
    desc: 'More endurance for jumps & bow hold',
    bonus: '+15 Stamina',
    accent: '#38BDF8',
    icon: <Zap className="w-5 h-5 text-[#38BDF8]" />,
  },
  {
    key: 'powerLevel',
    label: 'Bow Power',
    desc: 'Faster arrow speed & flatter arc',
    bonus: '+8% Velocity',
    accent: '#60A5FA',
    icon: <Target className="w-5 h-5 text-sky-400" />,
  },
  {
    key: 'damageLevel',
    label: 'Arrow Damage',
    desc: 'Boosts base impact damage',
    bonus: '+7 Damage',
    accent: '#FF6B2B',
    icon: <Sword className="w-5 h-5 text-orange-400" />,
  },
  {
    key: 'armorLevel',
    label: 'Armor',
    desc: 'Reduces incoming arrow damage',
    bonus: '+5 Armor',
    accent: '#CBD5E1',
    icon: <Shield className="w-5 h-5 text-slate-200" />,
  },
  {
    key: 'drawSpeedLevel',
    label: 'Shooting Speed',
    desc: 'Charges bow draw faster per shot',
    bonus: '+16% Draw',
    accent: '#34D399',
    icon: <Gauge className="w-5 h-5 text-emerald-300" />,
  },
  {
    key: 'capacityLevel',
    label: 'Arrow Capacity',
    desc: 'Expands special arrow quiver & +2 refill',
    bonus: '+6 Quiver',
    accent: '#F5C451',
    icon: <Package className="w-5 h-5 text-[#F5C451]" />,
  },
];

const EMBER_PARTICLES = Array.from({ length: 20 }, (_, i) => ({
  left: `${(i * 17 + 5) % 97}%`,
  top: `${(i * 21 + 14) % 92}%`,
  size: 2.5 + (i % 4),
  duration: `${6.5 + (i % 6) * 1.2}s`,
  delay: `-${(i * 0.9) % 8}s`,
}));

const VICTORY_CONFETTI = Array.from({ length: 34 }, (_, i) => ({
  left: `${(i * 11 + 3) % 98}%`,
  size: 6 + (i % 5),
  duration: `${2.8 + (i % 5) * 0.6}s`,
  delay: `-${(i * 0.3) % 4}s`,
  color: i % 4 === 0 ? '#FFE07D' : i % 4 === 1 ? '#FF6B2B' : i % 4 === 2 ? '#38BDF8' : '#F5C451',
}));

function renderArrowGlyph(type: ArrowType) {
  switch (type) {
    case ArrowType.FIRE:
      return <Flame className="w-4 h-4 text-orange-400" />;
    case ArrowType.ICE:
      return <Snowflake className="w-4 h-4 text-sky-300" />;
    case ArrowType.ELECTRIC:
      return <Zap className="w-4 h-4 text-cyan-300" />;
    case ArrowType.EXPLOSIVE:
      return <Flame className="w-4 h-4 text-red-400" />;
    case ArrowType.POISON:
      return <Skull className="w-4 h-4 text-lime-400" />;
    case ArrowType.HEAVY:
      return <Hammer className="w-4 h-4 text-slate-300" />;
    case ArrowType.DOUBLE:
      return <Target className="w-4 h-4 text-amber-300" />;
    case ArrowType.FIVE_SPREAD:
      return <Crown className="w-4 h-4 text-rose-300" />;
    case ArrowType.RAPID:
      return <FastForward className="w-4 h-4 text-yellow-300" />;
    case ArrowType.PIERCING:
      return <Navigation className="w-4 h-4 text-sky-400 rotate-45" />;
    case ArrowType.HOMING:
      return <Sparkles className="w-4 h-4 text-fuchsia-300" />;
    case ArrowType.EMPEROR:
      return <Crown className="w-4 h-4 text-[#FFE07D]" />;
    case ArrowType.RAINBOW:
      return <Palette className="w-4 h-4 text-pink-300" />;
    case ArrowType.KNIFE:
      return <Sword className="w-4 h-4 text-slate-200 rotate-45" />;
    case ArrowType.BULLET:
      return <Crosshair className="w-4 h-4 text-amber-300" />;
    case ArrowType.SWORD:
      return <Sword className="w-4 h-4 text-sky-300" />;
    case ArrowType.BOMB:
      return <Bomb className="w-4 h-4 text-orange-400" />;
    case ArrowType.DYNAMITE:
      return <Flame className="w-4 h-4 text-red-400" />;
    case ArrowType.AXE:
      return <Axe className="w-4 h-4 text-orange-400" />;
    case ArrowType.DRAGON:
      return <Flame className="w-4 h-4 text-rose-400" />;
    case ArrowType.LASER:
      return <Zap className="w-4 h-4 text-cyan-300" />;
    case ArrowType.SHADOW:
      return <Skull className="w-4 h-4 text-purple-300" />;
    case ArrowType.COSMIC:
      return <Sparkles className="w-4 h-4 text-sky-300" />;
    case ArrowType.GOD:
      return <Crown className="w-4 h-4 text-[#FFE07D]" />;
    case ArrowType.SNIPER:
      return <Crosshair className="w-4 h-4 text-rose-300" />;
    case ArrowType.ROCKET:
      return <Bomb className="w-4 h-4 text-orange-300" />;
    case ArrowType.ACID:
      return <Skull className="w-4 h-4 text-lime-300" />;
    case ArrowType.THUNDER:
      return <Zap className="w-4 h-4 text-yellow-200" />;
    case ArrowType.GOLDEN_DRAGON:
      return <Crown className="w-4 h-4 text-[#FFD700]" />;
    case ArrowType.PLASMA:
      return <Zap className="w-4 h-4 text-cyan-300" />;
    case ArrowType.HELLFIRE:
      return <Flame className="w-4 h-4 text-orange-400" />;
    case ArrowType.CURSED:
      return <Skull className="w-4 h-4 text-fuchsia-300" />;
    case ArrowType.DIVINE_LASER:
      return <Sparkles className="w-4 h-4 text-yellow-200" />;
    case ArrowType.ULTIMATE_DRAGON:
      return <Crown className="w-4 h-4 text-amber-200" />;
    case ArrowType.WIND_BLADE:
      return <Wind className="w-4 h-4 text-sky-200" />;
    case ArrowType.MAGMA:
      return <Flame className="w-4 h-4 text-orange-500" />;
    case ArrowType.GLACIER:
      return <Snowflake className="w-4 h-4 text-cyan-100" />;
    case ArrowType.SOUL_REAPER:
      return <Skull className="w-4 h-4 text-violet-300" />;
    case ArrowType.SANDSTORM:
      return <Wind className="w-4 h-4 text-amber-300" />;
    case ArrowType.AQUA_TRIDENT:
      return <Waves className="w-4 h-4 text-cyan-300" />;
    case ArrowType.BLACK_HOLE:
      return <Orbit className="w-4 h-4 text-purple-300" />;
    case ArrowType.INFINITY_GOD:
      return <Sparkles className="w-4 h-4 text-yellow-100" />;
    default:
      return <Sparkles className="w-4 h-4 text-[#38BDF8]" />;
  }
}

const ToggleSwitch: React.FC<{ on: boolean }> = ({ on }) => (
  <span
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
      on
        ? 'bg-gradient-to-r from-[#F5A623] to-[#FF6B2B] border-[#FFF2BE]'
        : 'bg-slate-900 border-slate-600'
    }`}
  >
    <span
      className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
        on ? 'translate-x-5.5' : 'translate-x-1'
      }`}
    />
  </span>
);

function getDifficultyColor(diff: string): string {
  switch (diff) {
    case 'Supreme':
    case 'Godlike':
      return 'bg-[#F5C451]/25 text-[#FFE07D] border-[#F5C451]/80';
    case 'Cosmic':
    case 'Mythic':
      return 'bg-sky-500/25 text-sky-200 border-sky-400/75';
    case 'Ultimate':
      return 'bg-amber-500/25 text-amber-200 border-amber-400/75';
    case 'Nightmare':
      return 'bg-rose-500/25 text-rose-200 border-rose-400/75';
    case 'Apocalypse':
      return 'bg-fuchsia-500/25 text-fuchsia-200 border-fuchsia-400/75';
    case 'Extreme':
      return 'bg-orange-500/25 text-orange-200 border-orange-400/75';
    case 'Boss':
      return 'bg-red-500/25 text-red-200 border-red-400/75';
    default:
      return 'bg-slate-950/75 text-slate-100 border-white/25';
  }
}

interface AchievementItem {
  id: string;
  title: string;
  desc: string;
  current: number;
  target: number;
  icon: React.ReactNode;
}

function buildAchievements(snap: GameSnapshot): AchievementItem[] {
  const completed = snap.saveData.completedLevels;
  const levelsCleared = Object.keys(completed).length;
  const totalStars = Object.values(completed).reduce((sum, p) => sum + (p?.stars ?? 0), 0);
  const worldsCleared = WORLDS.filter((w) => {
    for (let id = w.levelStart; id <= w.levelEnd; id++) {
      if (!completed[id]) return false;
    }
    return true;
  }).length;
  const weaponsOwned = snap.unlockedArrows.length;
  const skinsOwned = (snap.unlockedSkins ?? ['classic']).length;
  const maxUpgradeLv = Math.max(0, ...Object.values(snap.saveData.upgrades));
  const bestStreak = snap.dailyStreak;

  return [
    { id: 'first_win', title: 'First Blood', desc: 'Clear Stage 1 to ignite your legend.', current: Math.min(1, levelsCleared), target: 1, icon: <Play className="w-5 h-5 text-[#38BDF8]" /> },
    { id: 'veteran_10', title: 'Seasoned Archer', desc: 'Conquer 10 unique stages.', current: Math.min(10, levelsCleared), target: 10, icon: <Target className="w-5 h-5 text-emerald-400" /> },
    { id: 'hero_25', title: 'Realm Conqueror', desc: 'Conquer 25 unique stages.', current: Math.min(25, levelsCleared), target: 25, icon: <Shield className="w-5 h-5 text-[#38BDF8]" /> },
    { id: 'champion_50', title: 'Supreme Legend', desc: 'Conquer 50 stages across the realms.', current: Math.min(50, levelsCleared), target: 50, icon: <Trophy className="w-5 h-5 text-[#F5C451]" /> },
    { id: 'champion_60', title: 'Dark Dragon Slayer', desc: 'Conquer 60 levels & defeat THE DARK DRAGON KING.', current: Math.min(60, levelsCleared), target: 60, icon: <Crown className="w-5 h-5 text-[#FFD700]" /> },
    { id: 'champion_70', title: 'Apocalypse Godslayer', desc: 'Conquer 70 levels & defeat THE IMMORTAL DARK DRAGON GOD.', current: Math.min(70, levelsCleared), target: 70, icon: <Crown className="w-5 h-5 text-amber-300" /> },
    { id: 'champion_80', title: 'Infinity God Emperor', desc: 'Conquer all 80 levels & defeat THE INFINITY DARK GOD EMPEROR.', current: Math.min(80, levelsCleared), target: 80, icon: <Crown className="w-5 h-5 text-yellow-200" /> },
    { id: 'stars_30', title: 'Rising Star', desc: 'Earn 30 total stars across stages.', current: Math.min(30, totalStars), target: 30, icon: <Star className="w-5 h-5 text-[#F5C451] fill-[#F5C451]" /> },
    { id: 'stars_90', title: 'Golden Precision', desc: 'Earn 90 total stars.', current: Math.min(90, totalStars), target: 90, icon: <Star className="w-5 h-5 text-amber-300 fill-amber-300" /> },
    { id: 'worlds_1', title: 'World Liberator', desc: 'Fully clear any 1 complete world.', current: Math.min(1, worldsCleared), target: 1, icon: <Crown className="w-5 h-5 text-[#38BDF8]" /> },
    { id: 'worlds_10', title: 'Sovereign of Sixteen', desc: 'Clear all 16 fantasy worlds.', current: Math.min(16, worldsCleared), target: 16, icon: <Crown className="w-5 h-5 text-[#F5C451]" /> },
    { id: 'arsenal_16', title: 'Weapon Collector', desc: 'Unlock 16 weapons in the Forge.', current: Math.min(16, weaponsOwned), target: 16, icon: <Sword className="w-5 h-5 text-orange-400" /> },
    { id: 'arsenal_all', title: 'Master of Arms', desc: `Unlock all ${ARROW_ORDER.length} bows & weapons.`, current: Math.min(ARROW_ORDER.length, weaponsOwned), target: ARROW_ORDER.length, icon: <Sparkles className="w-5 h-5 text-fuchsia-400" /> },
    { id: 'skins_all', title: 'Royal Armory', desc: `Unlock all ${PLAYER_SKINS.length} 3D hero armor skins.`, current: Math.min(PLAYER_SKINS.length, skinsOwned), target: PLAYER_SKINS.length, icon: <Award className="w-5 h-5 text-[#38BDF8]" /> },
    { id: 'upgrade_max', title: 'Peak Power', desc: 'Upgrade any hero stat to level 14.', current: Math.min(14, maxUpgradeLv), target: 14, icon: <Zap className="w-5 h-5 text-emerald-400" /> },
    { id: 'gold_hoarder', title: 'Warlord Treasury', desc: 'Hold 1,000 gold coins at once.', current: Math.min(1000, snap.coins), target: 1000, icon: <Coins className="w-5 h-5 text-[#F5C451]" /> },
    { id: 'daily_7', title: 'Iron Streak', desc: 'Reach a 7-day daily reward streak.', current: Math.min(7, bestStreak), target: 7, icon: <Gift className="w-5 h-5 text-rose-400" /> },
  ];
}

export const OverlayMenus: React.FC<OverlayMenusProps> = ({
  snap,
  isFullscreen,
  onStartLevel,
  onSetPhase,
  onSelectArrow,
  onRestart,
  onNextLevel,
  onBuyUpgrade,
  onBuyArrows,
  onBuyArrowsWithSkulls,
  onToggleMute,
  onToggleTrajectory,
  onToggleFullscreen,
  onSetSfxVolume,
  onSetMusicVolume,
  onSetGraphicsQuality,
  onSetCameraSensitivity,
  onSetControlSensitivity,
  onSetMobileControlsMode,
  onToggleDamageNumbers,
  onToggleCameraShake,
  onSetMobileButtonScale,
  onSetUiScale,
  onRestoreDefaults,
  onRenamePlayer,
  onClaimDaily,
  onResetProgress,
  onSelectSkin,
  bonusAdCooldown,
  onWatchDoubleVictoryAd,
  onWatchReviveAd,
  onWatchBonusGoldAd,
  onWatchDailyBonusAd,
  adsRemoved,
  consentStatus,
  onPurchaseRemoveAds,
  onRestorePurchases,
  onResetRemoveAdsStub,
  onSetAdConsent,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [adBusy, setAdBusy] = useState(false);
  const [adMessage, setAdMessage] = useState<string | null>(null);
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);
  const [selectedArmoryType, setSelectedArmoryType] = useState<ArrowType>(snap.selectedArrow);
  const [selectedWorldId, setSelectedWorldId] = useState<number>(() => getWorldForLevel(snap.saveData.unlockedLevel).id);

  const renderEmbers = () => (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {EMBER_PARTICLES.map((p, idx) => (
        <span
          key={idx}
          className="ember-mote"
          style={{
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height: `${p.size}px`,
            animationDuration: p.duration,
            animationDelay: p.delay,
          }}
        />
      ))}
    </div>
  );

  // ===== MAIN MENU — PROFESSIONAL 3D STUDIO LAYOUT =====
  if (snap.phase === GamePhase.MENU) {
    const achievements = buildAchievements(snap);
    const unlockedAchCount = achievements.filter((a) => a.current >= a.target).length;
    const totalCleared = Object.keys(snap.saveData.completedLevels).length;
    const totalStars = Object.values(snap.saveData.completedLevels).reduce((sum, p) => sum + (p?.stars ?? 0), 0);
    const worldPct = Math.round((totalCleared / Math.max(1, LEVELS.length)) * 100);
    const activeWorld = getWorldForLevel(snap.saveData.unlockedLevel);

    return (
      <div
        className="absolute inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4 lg:p-6 overflow-hidden pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 32% 46%, rgba(30,58,138,0.14) 0%, rgba(12,24,48,0.34) 48%, rgba(5,10,22,0.78) 100%)',
        }}
      >
        {renderEmbers()}

        {/* Subtle Top-Edge Cool Rim Light */}
        <div
          className="pointer-events-none absolute -top-24 left-1/4 w-[520px] h-[220px] rounded-full blur-3xl opacity-35"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.55) 0%, transparent 72%)' }}
        />

        {/* Top Commander Bar */}
        <div className="relative z-10 max-w-7xl w-full mx-auto shrink-0">
          <TopProfileBar
            snap={snap}
            onOpenSettings={() => {
              setConfirmReset(false);
              onSetPhase(GamePhase.SETTINGS);
            }}
            onToggleMute={onToggleMute}
            onRenamePlayer={onRenamePlayer}
          />
        </div>

        {/* Asymmetric 3D Showcase Grid — Side-by-side on all 16:9 landscape viewports (sm: 640px+) */}
        <div className="relative z-10 max-w-7xl w-full mx-auto my-auto grid grid-cols-1 sm:grid-cols-12 items-center gap-3 sm:gap-5 lg:gap-8 py-1">
          {/* LEFT / CENTER: Floating 3D Extruded Game Logo + Live Arena Window */}
          <div className="sm:col-span-6 lg:col-span-7 flex flex-col items-center sm:items-start text-center sm:text-left pointer-events-none min-w-0">
            <div className="float-3d inline-flex items-center gap-2 px-3 py-1 lg:px-4 lg:py-1.5 rounded-full bg-gradient-to-r from-[#1E3A8A]/90 via-[#1D4ED8]/85 to-[#0F172A]/90 border border-[#7DD3FC]/55 shadow-[0_4px_0_rgba(12,26,64,0.9),0_10px_22px_rgba(0,0,0,0.55)] mb-2 lg:mb-4">
              <span className="w-2 h-2 lg:w-2.5 lg:h-2.5 rounded-full bg-[#FFE07D] shadow-[0_0_10px_#F5C451]" />
              <span className="font-mono-num text-[9px] lg:text-[11px] font-bold uppercase tracking-[0.2em] lg:tracking-[0.26em] text-sky-100 whitespace-nowrap">
                80 Levels · 16 Worlds · 3D Edition
              </span>
            </div>

            <h1 className="font-display font-bold uppercase leading-[0.88] tracking-wide select-none">
              <span
                className="logo-3d-chrome block"
                style={{ fontSize: 'clamp(1.95rem, min(5.4vw, 13vh), 5.6rem)' }}
              >
                RAGDOLL
              </span>
              <span
                className="logo-3d-gold block -mt-0.5 lg:-mt-1"
                style={{ fontSize: 'clamp(2.1rem, min(5.8vw, 14vh), 6.0rem)' }}
              >
                ARCHERS
              </span>
            </h1>

            <div className="mt-2 lg:mt-4 inline-flex items-center gap-2.5 lg:gap-3">
              <span className="h-[2px] lg:h-[3px] w-7 lg:w-10 rounded-full bg-gradient-to-r from-transparent to-[#38BDF8] shadow-[0_0_10px_#38BDF8]" />
              <span className="font-display text-xs lg:text-base font-bold uppercase tracking-[0.28em] lg:tracking-[0.34em] text-[#BAE6FD] drop-shadow-[0_3px_10px_rgba(0,0,0,0.95)]">
                Epic Battle
              </span>
              <span className="h-[2px] lg:h-[3px] w-7 lg:w-10 rounded-full bg-gradient-to-l from-transparent to-[#F5C451] shadow-[0_0_10px_#F5C451]" />
            </div>

            {/* Bottom-Left 3D Floating Stat Capsule (all landscape screens sm+) */}
            <div className="hidden sm:flex items-center gap-3.5 lg:gap-5 mt-3 lg:mt-8 px-3.5 py-2 lg:px-5 lg:py-3.5 stat-capsule-3d pointer-events-auto">
              <div>
                <div className="text-[8px] lg:text-[9px] font-mono-num uppercase tracking-[0.18em] text-sky-300/85">
                  Current Stage
                </div>
                <div className="font-display text-xs lg:text-lg font-bold text-white leading-tight whitespace-nowrap">
                  #{snap.saveData.unlockedLevel} · <span className="text-[#FFE07D]">{activeWorld.shortName}</span>
                </div>
              </div>
              <span className="h-6 lg:h-8 w-px bg-white/15" />
              <div>
                <div className="text-[8px] lg:text-[9px] font-mono-num uppercase tracking-[0.18em] text-sky-300/85">
                  Progress
                </div>
                <div className="font-display text-xs lg:text-lg font-bold text-white leading-tight whitespace-nowrap">
                  {totalCleared}/{LEVELS.length} <span className="text-emerald-400 text-[10px] lg:text-sm">({worldPct}%)</span>
                </div>
              </div>
              <span className="h-6 lg:h-8 w-px bg-white/15" />
              <div>
                <div className="text-[8px] lg:text-[9px] font-mono-num uppercase tracking-[0.18em] text-sky-300/85">
                  Stars
                </div>
                <div className="font-display text-xs lg:text-lg font-bold text-[#FFE07D] leading-tight inline-flex items-center gap-1 whitespace-nowrap">
                  <Star className="w-3.5 h-3.5 lg:w-4 lg:h-4 fill-[#F5C451] text-[#F5C451]" />
                  {totalStars}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Sculpted 3D Sapphire-Titanium Command Console */}
          <div className="sm:col-span-6 lg:col-span-5 console-3d-stage w-full max-w-md mx-auto sm:ml-auto sm:mr-0 pointer-events-auto min-w-0">
            <div className="console-3d panel-enter p-3.5 sm:p-4 lg:p-5 flex flex-col gap-2 sm:gap-2.5 lg:gap-3.5">
              {/* Top Console Header */}
              <div className="flex items-center justify-between px-1">
                <span className="font-display text-[11px] font-bold uppercase tracking-[0.26em] text-sky-200">
                  Battle Hub
                </span>
                <span className="font-mono-num text-[10px] font-bold text-[#FFE07D]">
                  {totalCleared}/{LEVELS.length} Cleared
                </span>
              </div>

              {/* Sculpted 3D PLAY Slab */}
              <button
                type="button"
                onClick={() => onStartLevel(snap.saveData.unlockedLevel)}
                className="play-slab-3d w-full px-4 py-2.5 lg:px-5 lg:py-4 flex items-center justify-between gap-2.5 lg:gap-3 cursor-pointer"
              >
                <div className="relative z-10 flex items-center gap-2.5 lg:gap-3.5 min-w-0">
                  <div className="w-9 h-9 lg:w-12 lg:h-12 rounded-xl lg:rounded-2xl bg-[#1F0F03]/16 border border-white/55 flex items-center justify-center shadow-inner shrink-0">
                    <Play className="w-4 h-4 lg:w-6 lg:h-6 fill-current" />
                  </div>
                  <div className="text-left leading-tight min-w-0">
                    <div className="font-display font-bold text-lg lg:text-2xl tracking-[0.08em] uppercase truncate">
                      Play Now
                    </div>
                    <div className="font-mono-num text-[9px] lg:text-[10px] font-bold uppercase tracking-wider opacity-85 truncate">
                      Stage {snap.saveData.unlockedLevel} · {activeWorld.name}
                    </div>
                  </div>
                </div>
                <ChevronRight className="relative z-10 w-5 h-5 lg:w-7 lg:h-7 stroke-[2.5] shrink-0" />
              </button>

              {/* 2x3 Raised 3D Navigation Tiles */}
              <div className="grid grid-cols-2 gap-1.5 lg:gap-2.5 pt-0.5 lg:pt-1">
                <button
                  type="button"
                  onClick={() => onSetPhase(GamePhase.LEVEL_SELECT)}
                  className="tile-3d p-2.5 lg:p-3 flex items-center gap-2 lg:gap-3 text-left cursor-pointer"
                >
                  <div className="medallion-3d w-9 h-9 lg:w-10 lg:h-10 rounded-xl bg-gradient-to-br from-[#38BDF8] via-[#2563EB] to-[#1E3A8A] flex items-center justify-center shrink-0">
                    <Crown className="w-4 h-4 lg:w-5 lg:h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-xs lg:text-sm uppercase text-white leading-tight truncate">
                      Worlds
                    </div>
                    <div className="font-mono-num text-[9px] lg:text-[10px] text-sky-300 font-semibold truncate">
                      {totalCleared}/80 Maps
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedArmoryType(snap.selectedArrow);
                    onSetPhase(GamePhase.ARMORY);
                  }}
                  className="tile-3d p-2.5 lg:p-3 flex items-center gap-2 lg:gap-3 text-left cursor-pointer"
                >
                  <div className="medallion-3d w-9 h-9 lg:w-10 lg:h-10 rounded-xl bg-gradient-to-br from-[#FB923C] via-[#EA580C] to-[#9A3412] flex items-center justify-center shrink-0">
                    <Sword className="w-4 h-4 lg:w-5 lg:h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-xs lg:text-sm uppercase text-white leading-tight truncate">
                      Armory
                    </div>
                    <div className="font-mono-num text-[9px] lg:text-[10px] text-orange-300 font-semibold truncate">
                      {snap.unlockedArrows.length}/{ARROW_ORDER.length} Gear
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onSetPhase(GamePhase.UPGRADES)}
                  className="tile-3d p-2.5 lg:p-3 flex items-center gap-2 lg:gap-3 text-left cursor-pointer"
                >
                  <div className="medallion-3d w-9 h-9 lg:w-10 lg:h-10 rounded-xl bg-gradient-to-br from-[#4ADE80] via-[#16A34A] to-[#14532D] flex items-center justify-center shrink-0">
                    <Shield className="w-4 h-4 lg:w-5 lg:h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-xs lg:text-sm uppercase text-white leading-tight truncate">
                      Upgrades
                    </div>
                    <div className="font-mono-num text-[9px] lg:text-[10px] text-emerald-300 font-semibold truncate">
                      Power Up
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onSetPhase(GamePhase.DAILY_REWARDS)}
                  className={`tile-3d p-2.5 lg:p-3 flex items-center gap-2 lg:gap-3 text-left cursor-pointer ${
                    snap.canClaimDaily ? 'border-[#F5C451] shadow-[0_5px_0_rgba(122,50,8,0.9),0_0_22px_rgba(245,196,81,0.4)]' : ''
                  }`}
                >
                  {snap.canClaimDaily && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 lg:w-2.5 lg:h-2.5 rounded-full bg-[#FFE07D] shadow-[0_0_10px_#F5C451]" />
                  )}
                  <div className="medallion-3d w-9 h-9 lg:w-10 lg:h-10 rounded-xl bg-gradient-to-br from-[#FDE047] via-[#D97706] to-[#92400E] flex items-center justify-center shrink-0">
                    <Gift className="w-4 h-4 lg:w-5 lg:h-5 text-[#1F0F03]" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-xs lg:text-sm uppercase text-white leading-tight truncate">
                      Daily
                    </div>
                    <div className="font-mono-num text-[9px] lg:text-[10px] text-[#FFE07D] font-semibold truncate">
                      {snap.canClaimDaily ? 'Claim Gift' : `Day ${snap.dailyStreak}`}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onSetPhase(GamePhase.ACHIEVEMENTS)}
                  className="tile-3d p-2.5 lg:p-3 flex items-center gap-2 lg:gap-3 text-left cursor-pointer"
                >
                  <div className="medallion-3d w-9 h-9 lg:w-10 lg:h-10 rounded-xl bg-gradient-to-br from-[#67E8F9] via-[#0284C7] to-[#0C4A6E] flex items-center justify-center shrink-0">
                    <Trophy className="w-4 h-4 lg:w-5 lg:h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-xs lg:text-sm uppercase text-white leading-tight truncate">
                      Badges
                    </div>
                    <div className="font-mono-num text-[9px] lg:text-[10px] text-cyan-300 font-semibold truncate">
                      {unlockedAchCount}/{achievements.length} Done
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onSetPhase(GamePhase.SETTINGS);
                  }}
                  className="tile-3d p-2.5 lg:p-3 flex items-center gap-2 lg:gap-3 text-left cursor-pointer"
                >
                  <div className="medallion-3d w-9 h-9 lg:w-10 lg:h-10 rounded-xl bg-gradient-to-br from-[#CBD5E1] via-[#64748B] to-[#1E293B] flex items-center justify-center shrink-0">
                    <Settings className="w-4 h-4 lg:w-5 lg:h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-xs lg:text-sm uppercase text-white leading-tight truncate">
                      Settings
                    </div>
                    <div className="font-mono-num text-[9px] lg:text-[10px] text-slate-300 font-semibold truncate">
                      Options
                    </div>
                  </div>
                </button>
              </div>

              {/* Compact 3D Progress Bar Inside Console */}
              <div className="pt-0.5 lg:pt-1.5 px-1">
                <div className="flex justify-between text-[9px] lg:text-[10px] font-mono-num font-bold text-slate-300 mb-0.5 lg:mb-1">
                  <span>CAMPAIGN</span>
                  <span className="text-[#FFE07D]">{worldPct}%</span>
                </div>
                <div className="game-well h-1.5 lg:h-2 w-full rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${worldPct}%`,
                      background: 'linear-gradient(90deg, #2563EB 0%, #38BDF8 55%, #F5C451 100%)',
                      boxShadow: '0 0 10px rgba(56,189,248,0.65)',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Bottom Margin */}
        <div className="landscape-hide-short relative z-10 flex items-center justify-center sm:justify-start max-w-7xl w-full mx-auto shrink-0">
          <div className="text-[11px] font-mono-num font-semibold text-slate-300/90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
            Hold Left Click or Touch to aim · Release to fire
          </div>
        </div>
      </div>
    );
  }

  // ===== 10-WORLD WAR MAP / LEVEL SELECT =====
  if (snap.phase === GamePhase.LEVEL_SELECT) {
    const activeWorld = WORLDS.find((w) => w.id === selectedWorldId) ?? WORLDS[0];
    const worldLevels = LEVELS.filter((l) => l.id >= activeWorld.levelStart && l.id <= activeWorld.levelEnd);
    const totalClearedAll = Object.keys(snap.saveData.completedLevels).length;
    const totalStarsAll = Object.values(snap.saveData.completedLevels).reduce((sum, p) => sum + (p?.stars ?? 0), 0);
    const activeClearedCount = worldLevels.filter((l) => Boolean(snap.saveData.completedLevels[l.id])).length;
    const activeWorldPct = Math.round((activeClearedCount / Math.max(1, worldLevels.length)) * 100);
    const activeWorldBonusClaimed = (snap.saveData.rewardedWorlds ?? []).includes(activeWorld.id);

    return (
      <div
        className="absolute inset-0 z-20 flex flex-col p-3.5 sm:p-6"
        style={{ background: 'radial-gradient(circle at 50% 10%, rgba(22,32,56,0.95) 0%, rgba(7,11,20,0.97) 100%)' }}
      >
        <div className="max-w-7xl w-full mx-auto mb-3">
          <TopProfileBar
            snap={snap}
            onOpenSettings={() => {
              setConfirmReset(false);
              onSetPhase(GamePhase.SETTINGS);
            }}
            onToggleMute={onToggleMute}
            onRenamePlayer={onRenamePlayer}
          />
        </div>

        <div className="flex items-center justify-between gap-3 max-w-7xl w-full mx-auto mb-3">
          <button
            type="button"
            onClick={() => onSetPhase(GamePhase.MENU)}
            className="btn-steel clip-game-sm flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-display font-bold uppercase tracking-wider cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#F5C451]" />
            <span>Menu</span>
          </button>

          <h2 className="font-display text-xl sm:text-3xl font-bold uppercase tracking-wider text-white">
            16 Worlds · <span className="text-[#FFE07D]">80 Levels</span>
          </h2>

          <div className="text-xs font-mono-num font-bold text-slate-200 hidden sm:flex items-center gap-3 game-glass px-3.5 py-2 rounded-lg">
            <span>{totalClearedAll}/{LEVELS.length} Cleared</span>
            <span className="inline-flex items-center gap-1 text-[#FFE07D]">
              <Star className="w-3.5 h-3.5 fill-[#F5C451] text-[#F5C451]" />
              {totalStarsAll}/{LEVELS.length * 3}
            </span>
          </div>
        </div>

        <div className="ember-divider max-w-7xl w-full mx-auto mb-3.5" />

        <div className="game-scroll flex-1 overflow-y-auto max-w-7xl w-full mx-auto flex flex-col gap-4 pb-6 pr-1">
          {/* 10 Vivid World Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-1.5 sm:gap-2">
            {WORLDS.map((w) => {
              const wLevels = LEVELS.filter((l) => l.id >= w.levelStart && l.id <= w.levelEnd);
              const wCleared = wLevels.filter((l) => Boolean(snap.saveData.completedLevels[l.id])).length;
              const wPct = Math.round((wCleared / Math.max(1, wLevels.length)) * 100);
              const wUnlocked = w.levelStart <= snap.saveData.unlockedLevel;
              const isSelected = w.id === activeWorld.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedWorldId(w.id)}
                  className={`relative rounded-xl border p-2.5 text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                    isSelected
                      ? 'scale-[1.03] border-[#F5C451]'
                      : 'border-slate-700/65 bg-slate-900/75 hover:border-[#F5C451]/45'
                  }`}
                  style={
                    isSelected
                      ? { background: w.gradientCss, boxShadow: `0 0 24px ${w.glowRgba}` }
                      : undefined
                  }
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className={`font-mono-num text-[10px] font-bold uppercase ${isSelected ? w.badgeTextClass : 'text-slate-400'}`}>
                      {w.shortName}
                    </span>
                    {!wUnlocked ? (
                      <Lock className="w-3 h-3 text-slate-500" />
                    ) : wCleared === wLevels.length ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <span className="font-mono-num text-[10px] text-[#FFE07D]">
                        {wCleared}/{wLevels.length}
                      </span>
                    )}
                  </div>
                  <div className="font-display text-xs font-bold text-white leading-tight truncate">
                    {w.name}
                  </div>
                  <div className="h-1 w-full rounded-full bg-black/55 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${wPct}%`, backgroundColor: w.accentHex }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active World Banner */}
          <div
            className="clip-game-md border border-[#F5C451]/45 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ background: activeWorld.gradientCss, boxShadow: `0 12px 36px ${activeWorld.glowRgba}` }}
          >
            <div>
              <div className={`text-[10px] font-mono-num font-bold uppercase tracking-[0.26em] ${activeWorld.badgeTextClass}`}>
                {activeWorld.shortName} · Stages {activeWorld.levelStart}–{activeWorld.levelEnd}
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white mt-0.5 drop-shadow">
                {activeWorld.name}
              </h3>
              <p className="text-xs text-slate-100/90 mt-0.5">{activeWorld.tagline}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end shrink-0 text-xs">
              <div className="font-mono-num font-bold text-[#FFE07D]">
                {activeClearedCount}/{worldLevels.length} Cleared ({activeWorldPct}%)
              </div>
              <div
                className={`font-mono-num text-[11px] font-bold px-3 py-1 rounded-lg border ${
                  activeWorldBonusClaimed
                    ? 'border-emerald-400/55 bg-emerald-950/65 text-emerald-300'
                    : 'border-[#F5C451]/60 bg-black/50 text-[#FFE07D]'
                }`}
              >
                {activeWorldBonusClaimed ? (
                  'World Bonus Claimed'
                ) : (
                  `Bonus: +${activeWorld.completionCoins}g · +${activeWorld.completionSkulls}S${
                    activeWorld.completionSkin ? ' · Skin' : ''
                  }${activeWorld.completionWeapon ? ` · ${ARROW_SPECS[activeWorld.completionWeapon].shortLabel}` : ''}`
                )}
              </div>
            </div>
          </div>

          {/* Full-Bleed Poster Level Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
            {worldLevels.map((lvl) => {
              const unlocked = lvl.id <= snap.saveData.unlockedLevel;
              const prog = snap.saveData.completedLevels[lvl.id];
              const isCleared = Boolean(prog);
              const waveEnemies = lvl.waves ? lvl.waves.flatMap((w) => w.enemies) : lvl.enemies;
              const bossEnemies = waveEnemies.filter((e) => e.type === 'boss');
              const bossEnemy = bossEnemies[0];
              const isDualBoss = bossEnemies.length > 1;
              const thumb = THUMB_BY_BIOME[lvl.biome] ?? THUMB_BY_BIOME.training;

              return (
                <button
                  key={lvl.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onStartLevel(lvl.id)}
                  className={`poster-card group relative rounded-2xl border overflow-hidden text-left min-h-[268px] flex flex-col justify-between ${
                    unlocked
                      ? isCleared
                        ? 'border-[#F5C451]/75 shadow-[0_12px_28px_rgba(245,196,81,0.2)] cursor-pointer'
                        : 'border-slate-600/80 hover:border-[#F5C451] shadow-[0_12px_26px_rgba(0,0,0,0.55)] cursor-pointer'
                      : 'border-slate-800 opacity-65 cursor-not-allowed'
                  }`}
                >
                  {/* Full-Bleed Arena Poster Art */}
                  <img
                    src={thumb}
                    alt={`${lvl.name} arena`}
                    referrerPolicy="no-referrer"
                    className={`absolute inset-0 w-full h-full object-cover transition-transform duration-500 ${
                      unlocked ? 'group-hover:scale-110' : 'grayscale brightness-40'
                    }`}
                    style={unlocked ? { filter: THUMB_FILTER_BY_LEVEL[lvl.id] } : undefined}
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(6,9,16,0.58) 0%, rgba(6,9,16,0.18) 38%, rgba(6,9,16,0.92) 86%, rgba(6,9,16,0.98) 100%)',
                    }}
                  />

                  {/* Top Badges */}
                  <div className="relative z-10 p-3 flex items-center justify-between gap-2">
                    <span className="font-mono-num text-xs font-bold text-[#FFE07D] bg-black/65 border border-[#F5C451]/45 px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                      #{lvl.id}
                      {isCleared && <Check className="w-3 h-3 text-emerald-400" />}
                    </span>
                    <span
                      className={`text-[10px] font-display font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${getDifficultyColor(
                        lvl.difficulty,
                      )}`}
                    >
                      {lvl.difficulty}
                    </span>
                  </div>

                  {!unlocked && (
                    <div className="relative z-10 flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-black/65 border border-white/20 flex items-center justify-center">
                        <Lock className="w-6 h-6 text-slate-300" />
                      </div>
                    </div>
                  )}

                  {/* Bottom Poster Details */}
                  <div className="relative z-10 p-3.5">
                    <div className="font-display font-bold text-base text-white uppercase leading-tight drop-shadow">
                      {lvl.name}
                    </div>
                    <div className="text-[11px] text-slate-200/85 mt-1 leading-snug">
                      {lvl.waves
                        ? `${lvl.waves.length} Waves · `
                        : `${waveEnemies.length} ${waveEnemies.length === 1 ? 'Foe' : 'Foes'} · `}
                      {isDualBoss ? 'Twin Titans' : bossEnemy?.name ?? waveEnemies[0]?.name ?? 'Archer'}
                    </div>
                    {lvl.unlockArrowReward && (
                      <div className="text-[10px] text-[#FFE07D] font-bold mt-1 truncate">
                        Unlocks {ARROW_SPECS[lvl.unlockArrowReward].shortLabel} Bow
                      </div>
                    )}

                    <div className="mt-2.5 pt-2 border-t border-white/15 flex items-center justify-between">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              (prog?.stars ?? 0) >= s
                                ? 'text-[#F5C451] fill-[#F5C451]'
                                : 'text-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="font-mono-num text-[10px] font-bold text-[#FFE07D]">
                        {!unlocked
                          ? `Clear #${lvl.id - 1}`
                          : isCleared
                            ? 'REPLAY'
                            : `+${lvl.coinReward}g · +${lvl.skullReward}S`}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <GoogleAdBanner className="mt-2" showTestPlaceholder />
        </div>
      </div>
    );
  }

  // ===== WEAPON FORGE / ARMORY =====
  if (snap.phase === GamePhase.ARMORY) {
    const spec = ARROW_SPECS[selectedArmoryType];
    const isUnlocked = spec.infinite || snap.unlockedArrows.includes(selectedArmoryType);
    const ammoCount = snap.ammo[selectedArmoryType] ?? 0;
    const isFull = ammoCount >= snap.maxArrowCapacity;
    const canBuyCoins = isUnlocked && !spec.infinite && !isFull && snap.coins >= spec.costCoins;
    const skullCost = isUnlocked ? spec.costSkulls : spec.unlockSkulls;
    const canBuySkulls = !spec.infinite && (!isUnlocked || !isFull) && snap.skulls >= skullCost;
    const isEquipped = snap.selectedArrow === selectedArmoryType;

    const dmgScore = Math.min(100, Math.round(spec.damageMultiplier * 58));
    const powerScore = Math.min(100, Math.round(spec.speedMultiplier * 80));
    const knockScore = Math.min(100, Math.round(spec.knockbackMultiplier * 38));

    return (
      <div
        className="absolute inset-0 z-20 flex flex-col p-3.5 sm:p-6"
        style={{ background: 'radial-gradient(circle at 65% 40%, rgba(30,22,18,0.94) 0%, rgba(7,11,20,0.97) 100%)' }}
      >
        <div className="max-w-6xl w-full mx-auto mb-3">
          <TopProfileBar
            snap={snap}
            onOpenSettings={() => {
              setConfirmReset(false);
              onSetPhase(GamePhase.SETTINGS);
            }}
            onToggleMute={onToggleMute}
            onRenamePlayer={onRenamePlayer}
          />
        </div>

        <div className="flex items-center justify-between gap-3 max-w-6xl w-full mx-auto mb-3">
          <button
            type="button"
            onClick={() => onSetPhase(GamePhase.MENU)}
            className="btn-steel clip-game-sm flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-display font-bold uppercase cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#F5C451]" />
            <span>Menu</span>
          </button>
          <h2 className="font-display text-xl sm:text-3xl font-bold uppercase tracking-wider text-white">
            Weapon <span className="text-[#FFE07D]">Armory</span>
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={bonusAdCooldown > 0}
              onClick={onWatchBonusGoldAd}
              className={`clip-game-sm px-3 py-2 text-xs font-mono-num font-bold flex items-center gap-1.5 whitespace-nowrap ${
                bonusAdCooldown > 0
                  ? 'bg-slate-900 border border-slate-700 text-slate-500 cursor-not-allowed'
                  : 'btn-ember cursor-pointer'
              }`}
              title="Watch a short ad for +250 Gold"
            >
              <Video className="w-3.5 h-3.5" />
              <span>{bonusAdCooldown > 0 ? `${bonusAdCooldown}s` : '+250g Ad'}</span>
            </button>
            <button
              type="button"
              onClick={() => onSetPhase(GamePhase.UPGRADES)}
              className="btn-steel clip-game-sm px-3.5 py-2 text-xs font-display font-bold uppercase flex items-center gap-1.5 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Upgrades</span>
            </button>
          </div>
        </div>

        <div className="ember-divider max-w-6xl w-full mx-auto mb-4" />

        <div className="game-scroll flex-1 overflow-y-auto max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 pb-6 pr-1">
          <div className="lg:col-span-5 flex flex-col gap-2">
            {ARROW_ORDER.map((type) => {
              const s = ARROW_SPECS[type];
              const unlocked = s.infinite || snap.unlockedArrows.includes(type);
              const active = type === selectedArmoryType;
              const equipped = snap.selectedArrow === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSelectedArmoryType(type)}
                  className={`p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                    active
                      ? s.legendary
                        ? 'bg-gradient-to-r from-amber-500/20 to-fuchsia-500/15 border-[#F5C451] shadow-[0_0_20px_rgba(245,196,81,0.28)]'
                        : 'bg-slate-800/85 border-[#38BDF8] shadow-[0_0_18px_rgba(56,189,248,0.22)]'
                      : 'bg-slate-900/75 border-slate-700/60 hover:border-[#F5C451]/45'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-black/55 border border-white/15 flex items-center justify-center shrink-0">
                      {unlocked ? renderArrowGlyph(type) : <Lock className="w-4 h-4 text-slate-500" />}
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm text-white truncate flex items-center gap-1.5">
                        <span className="truncate">{BOW_DISPLAY_NAMES[type]}</span>
                        {s.legendary && <Crown className="w-3.5 h-3.5 text-[#F5C451] shrink-0" />}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {unlocked
                          ? s.infinite
                            ? 'Infinite Ammo'
                            : `${snap.ammo[type] ?? 0}/${snap.maxArrowCapacity} in quiver`
                          : `Unlock Stage ${s.unlockLevel} · ${s.unlockSkulls} Skulls`}
                      </div>
                    </div>
                  </div>
                  {equipped && (
                    <span className="text-[10px] font-display font-bold uppercase tracking-wider text-[#FFE07D] shrink-0">
                      Equipped
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 game-panel clip-game-md panel-enter p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div
                  className="text-[10px] tracking-[0.26em] uppercase font-bold flex flex-wrap items-center gap-1.5"
                  style={{ color: spec.legendary ? '#F5C451' : '#38BDF8' }}
                >
                  <span>{spec.legendary ? 'Legendary Weapon' : '3D Forge Inspection'}</span>
                  {spec.shotCount && spec.shotCount > 1 && <span>· {spec.shotCount}× Volley</span>}
                  {spec.pierces && <span>· Piercing</span>}
                  {spec.homing && <span>· Homing</span>}
                  {spec.rapid && <span>· Rapid Fire</span>}
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white mt-0.5">
                  {BOW_DISPLAY_NAMES[selectedArmoryType]}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">{spec.description}</p>
              </div>
              <div className="text-right font-mono-num shrink-0 bg-black/45 border border-white/15 px-3 py-1.5 rounded-xl">
                <div className="text-slate-400 text-[10px] uppercase">Ammo</div>
                <div className="text-lg font-bold text-[#FFE07D]">
                  {!isUnlocked ? 'LOCKED' : spec.infinite ? '∞' : `${ammoCount}/${snap.maxArrowCapacity}`}
                </div>
              </div>
            </div>

            <div
              className="relative h-56 sm:h-64 w-full rounded-2xl overflow-hidden border border-white/15"
              style={{
                background: `radial-gradient(circle at 50% 52%, ${spec.glowHex}32 0%, rgba(8,12,22,0.96) 72%)`,
              }}
            >
              <WeaponPreview3D arrowType={selectedArmoryType} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-black/35 border border-white/10 rounded-xl p-2.5">
                <div className="flex justify-between font-mono-num mb-1.5">
                  <span className="text-slate-300">Damage</span>
                  <span className="text-[#FF6B2B] font-bold">×{spec.damageMultiplier.toFixed(2)}</span>
                </div>
                <div className="game-well h-2 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${dmgScore}%`, background: 'linear-gradient(90deg, #DC2626, #FF6B2B, #FFE07D)' }} />
                </div>
              </div>
              <div className="bg-black/35 border border-white/10 rounded-xl p-2.5">
                <div className="flex justify-between font-mono-num mb-1.5">
                  <span className="text-slate-300">Velocity</span>
                  <span className="text-[#38BDF8] font-bold">×{spec.speedMultiplier.toFixed(2)}</span>
                </div>
                <div className="game-well h-2 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${powerScore}%`, background: 'linear-gradient(90deg, #2563EB, #38BDF8, #BAE6FD)' }} />
                </div>
              </div>
              <div className="bg-black/35 border border-white/10 rounded-xl p-2.5">
                <div className="flex justify-between font-mono-num mb-1.5">
                  <span className="text-slate-300">Impact</span>
                  <span className="text-[#F5C451] font-bold">+{spec.armorPierce} AP</span>
                </div>
                <div className="game-well h-2 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${knockScore}%`, background: 'linear-gradient(90deg, #D97706, #F5C451, #FFF2BE)' }} />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-white/10">
              {isUnlocked && (
                <button
                  type="button"
                  disabled={isEquipped || (!spec.infinite && ammoCount <= 0)}
                  onClick={() => onSelectArrow(selectedArmoryType)}
                  className={`px-5 py-2.5 rounded-xl font-display font-bold text-xs tracking-wider uppercase flex items-center gap-1.5 ${
                    isEquipped ? 'bg-slate-800 border border-[#F5C451]/50 text-[#FFE07D] cursor-default' : 'btn-arcane cursor-pointer'
                  }`}
                >
                  {isEquipped && <Check className="w-4 h-4 text-[#FFE07D]" />}
                  <span>{isEquipped ? 'Equipped' : 'Equip'}</span>
                </button>
              )}

              {!spec.infinite && isUnlocked && (
                <button
                  type="button"
                  disabled={!canBuyCoins}
                  onClick={() => onBuyArrows(selectedArmoryType)}
                  className={`px-5 py-2.5 rounded-xl font-mono-num font-bold text-xs whitespace-nowrap ${
                    canBuyCoins ? 'btn-ember cursor-pointer' : 'bg-slate-900 border border-slate-700 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {isFull ? 'Quiver Full' : `Buy +5 · ${spec.costCoins}g`}
                </button>
              )}

              {!spec.infinite && (
                <button
                  type="button"
                  disabled={!canBuySkulls}
                  onClick={() => onBuyArrowsWithSkulls(selectedArmoryType)}
                  className={`px-5 py-2.5 rounded-xl font-mono-num font-bold text-xs inline-flex items-center gap-1.5 whitespace-nowrap ${
                    canBuySkulls ? 'btn-ruby cursor-pointer' : 'bg-slate-900 border border-slate-700 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {isUnlocked ? (isFull ? 'Quiver Full' : <><span>+8 · {skullCost}</span><Skull className="w-3.5 h-3.5" /></>) : <><span>Unlock · {skullCost}</span><Skull className="w-3.5 h-3.5" /></>}
                </button>
              )}
            </div>

            <div className="pt-3 border-t border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-display font-bold uppercase tracking-[0.22em] text-[#FFE07D]">
                  3D Hero Armor Skins
                </span>
                <span className="text-[10px] font-mono-num text-slate-400">
                  {(snap.unlockedSkins ?? ['classic']).length}/{PLAYER_SKINS.length} Unlocked
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {PLAYER_SKINS.map((skin) => {
                  const owned = (snap.unlockedSkins ?? ['classic']).includes(skin.id);
                  const equipped = (snap.selectedSkin ?? 'classic') === skin.id;
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      disabled={!owned}
                      onClick={() => onSelectSkin(skin.id)}
                      className={`rounded-lg border p-2 text-left transition-all flex flex-col gap-1 ${
                        equipped
                          ? 'border-[#F5C451] bg-amber-500/20 cursor-pointer'
                          : owned
                            ? 'border-slate-700 bg-black/45 hover:border-[#F5C451]/60 cursor-pointer'
                            : 'border-slate-800 bg-black/30 opacity-50 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-0.5">
                          <span className="w-3 h-3 rounded-full border border-white/30" style={{ backgroundColor: skin.armorHex }} />
                          <span className="w-3 h-3 rounded-full border border-white/30" style={{ backgroundColor: skin.accentHex }} />
                          <span className="w-3 h-3 rounded-full border border-white/30" style={{ backgroundColor: skin.capeHex }} />
                        </div>
                        {!owned ? <Lock className="w-2.5 h-2.5 text-slate-500" /> : equipped ? <Check className="w-3 h-3 text-[#FFE07D]" /> : null}
                      </div>
                      <div className="text-[10px] font-bold text-white truncate">{skin.name}</div>
                      <div className="text-[9px] text-slate-400 truncate">{owned ? (equipped ? 'Active' : 'Equip') : skin.unlockHint}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===== UPGRADE FORGE =====
  if (snap.phase === GamePhase.UPGRADES) {
    return (
      <div
        className="absolute inset-0 z-20 flex flex-col p-3.5 sm:p-6"
        style={{ background: 'radial-gradient(circle at 50% 10%, rgba(22,32,56,0.95) 0%, rgba(7,11,20,0.97) 100%)' }}
      >
        <div className="max-w-5xl w-full mx-auto mb-3">
          <TopProfileBar snap={snap} onOpenSettings={() => { setConfirmReset(false); onSetPhase(GamePhase.SETTINGS); }} onToggleMute={onToggleMute} onRenamePlayer={onRenamePlayer} />
        </div>
        <div className="flex items-center justify-between gap-3 max-w-5xl w-full mx-auto mb-3">
          <button type="button" onClick={() => onSetPhase(GamePhase.MENU)} className="btn-steel clip-game-sm flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-display font-bold uppercase cursor-pointer">
            <ArrowLeft className="w-4 h-4 text-[#F5C451]" />
            <span>Menu</span>
          </button>
          <h2 className="font-display text-xl sm:text-3xl font-bold uppercase tracking-wider text-white">
            Hero <span className="text-[#FFE07D]">Upgrades</span>
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={bonusAdCooldown > 0}
              onClick={onWatchBonusGoldAd}
              className={`clip-game-sm px-3 py-2 text-xs font-mono-num font-bold flex items-center gap-1.5 whitespace-nowrap ${
                bonusAdCooldown > 0
                  ? 'bg-slate-900 border border-slate-700 text-slate-500 cursor-not-allowed'
                  : 'btn-ember cursor-pointer'
              }`}
              title="Watch a short ad for +250 Gold"
            >
              <Video className="w-3.5 h-3.5" />
              <span>{bonusAdCooldown > 0 ? `${bonusAdCooldown}s` : '+250g Ad'}</span>
            </button>
            <button type="button" onClick={() => onSetPhase(GamePhase.ARMORY)} className="btn-steel clip-game-sm px-3.5 py-2 text-xs font-display font-bold uppercase flex items-center gap-1.5 cursor-pointer">
              <Sword className="w-3.5 h-3.5 text-[#FF6B2B]" />
              <span className="hidden sm:inline">Armory</span>
            </button>
          </div>
        </div>
        <div className="ember-divider max-w-5xl w-full mx-auto mb-5" />

        <div className="game-scroll flex-1 overflow-y-auto max-w-5xl w-full mx-auto grid grid-cols-1 md:grid-cols-2 gap-3.5 pb-6 pr-1">
          {UPGRADE_META.map((u) => {
            const lv = snap.saveData.upgrades[u.key];
            const maxed = lv >= 14;
            const cost = getUpgradeCost(lv);
            const canAfford = snap.coins >= cost;
            const pct = (lv / 14) * 100;

            return (
              <div key={u.key} className="game-glass clip-game-sm panel-enter p-4 flex flex-col justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-black/50 border border-white/15 flex items-center justify-center shrink-0">
                    {u.icon}
                  </div>
                  <div>
                    <div className="font-display font-bold text-base uppercase text-white">{u.label}</div>
                    <div className="text-xs text-slate-300 mt-0.5">{u.desc}</div>
                    <div className="text-[11px] font-mono-num font-bold mt-1" style={{ color: u.accent }}>
                      Lv {lv} → {maxed ? 'MAX' : `Lv ${lv + 1}`} · {u.bonus}
                    </div>
                  </div>
                </div>
                <div>
                  <div className="game-well h-2 w-full rounded-full overflow-hidden mb-3">
                    <div className="h-full transition-all duration-300 rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${u.accent}, #FFE07D)` }} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-xs text-slate-400">{lv}/14 Upgrades</span>
                    <button
                      type="button"
                      disabled={maxed || !canAfford}
                      onClick={() => onBuyUpgrade(u.key)}
                      className={`px-5 py-2 rounded-xl font-mono-num font-bold text-xs whitespace-nowrap ${
                        maxed ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 cursor-default' : canAfford ? 'btn-ember cursor-pointer' : 'bg-slate-900 border border-slate-700 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {maxed ? 'MAX LEVEL' : `Upgrade · ${cost}g`}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          <GoogleAdBanner className="md:col-span-2 mt-1" showTestPlaceholder />
        </div>
      </div>
    );
  }

  // ===== DAILY REWARDS =====
  if (snap.phase === GamePhase.DAILY_REWARDS) {
    const nextDay = snap.dailyStreak >= DAILY_REWARDS.length ? 1 : snap.dailyStreak + 1;
    return (
      <div
        className="absolute inset-0 z-20 flex flex-col p-3.5 sm:p-6"
        style={{ background: 'radial-gradient(circle at 50% 25%, rgba(46,28,14,0.92) 0%, rgba(7,11,20,0.97) 100%)' }}
      >
        <div className="max-w-5xl w-full mx-auto mb-3">
          <TopProfileBar snap={snap} onOpenSettings={() => { setConfirmReset(false); onSetPhase(GamePhase.SETTINGS); }} onToggleMute={onToggleMute} onRenamePlayer={onRenamePlayer} />
        </div>
        <div className="flex items-center justify-between gap-3 max-w-5xl w-full mx-auto mb-3">
          <button type="button" onClick={() => onSetPhase(GamePhase.MENU)} className="btn-steel clip-game-sm flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-display font-bold uppercase cursor-pointer">
            <ArrowLeft className="w-4 h-4 text-[#F5C451]" />
            <span>Menu</span>
          </button>
          <h2 className="font-display text-xl sm:text-3xl font-bold uppercase tracking-wider text-white">
            Daily <span className="text-[#FFE07D]">Rewards</span>
          </h2>
          <div className="font-mono-num text-xs font-bold text-[#FFE07D] game-glass px-3 py-1.5 rounded-lg">
            Streak {snap.dailyStreak}/{DAILY_REWARDS.length}
          </div>
        </div>
        <div className="ember-divider max-w-5xl w-full mx-auto mb-5" />

        <div className="game-scroll flex-1 overflow-y-auto max-w-5xl w-full mx-auto flex flex-col items-center justify-center gap-6 pb-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 w-full">
            {DAILY_REWARDS.map((r) => {
              const claimed = r.day <= snap.dailyStreak && !(snap.canClaimDaily && snap.dailyStreak >= DAILY_REWARDS.length);
              const isToday = snap.canClaimDaily && r.day === nextDay;
              return (
                <div
                  key={r.day}
                  className={`clip-game-sm border p-4 text-center flex flex-col items-center justify-between min-h-[160px] transition-all ${
                    isToday
                      ? 'bg-gradient-to-b from-amber-500/30 to-orange-950/85 border-[#F5C451] shadow-[0_0_28px_rgba(245,196,81,0.38)] scale-[1.04]'
                      : claimed
                        ? 'bg-emerald-950/55 border-emerald-400/45'
                        : 'bg-slate-900/80 border-slate-700/70'
                  }`}
                >
                  <div className={`font-display text-xs font-bold uppercase tracking-widest ${isToday ? 'text-[#FFE07D]' : 'text-slate-300'}`}>
                    Day {r.day}
                  </div>
                  <div className="my-2">
                    {claimed ? <Check className="w-8 h-8 text-emerald-400 mx-auto" /> : <Gift className={`w-8 h-8 mx-auto ${isToday ? 'text-[#FFE07D] drop-shadow-[0_0_10px_#F5C451]' : 'text-slate-400'}`} />}
                  </div>
                  <div className="text-xs font-mono-num font-bold text-[#FFE07D]">+{r.coins}g</div>
                  <div className="text-[11px] font-mono-num font-bold text-rose-300 inline-flex items-center gap-0.5">+{r.skulls}<Skull className="w-3 h-3" /></div>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={!snap.canClaimDaily}
              onClick={onClaimDaily}
              className={`clip-game-sm px-10 py-3.5 font-display font-bold text-sm uppercase tracking-wider ${
                snap.canClaimDaily ? 'btn-ember cursor-pointer' : 'bg-slate-900 border border-slate-700 text-slate-500 cursor-not-allowed'
              }`}
            >
              {snap.canClaimDaily ? `Claim Day ${nextDay} Reward` : 'Claimed Today'}
            </button>
            <button
              type="button"
              disabled={bonusAdCooldown > 0}
              onClick={onWatchDailyBonusAd}
              className={`clip-game-sm px-6 py-3.5 font-display font-bold text-sm uppercase tracking-wider flex items-center gap-2 ${
                bonusAdCooldown > 0
                  ? 'bg-slate-900 border border-slate-700 text-slate-500 cursor-not-allowed'
                  : 'btn-arcane cursor-pointer'
              }`}
            >
              <Video className="w-4 h-4" />
              <span>{bonusAdCooldown > 0 ? `Bonus in ${bonusAdCooldown}s` : 'Watch Ad · +150g +2S'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ===== ACHIEVEMENTS =====
  if (snap.phase === GamePhase.ACHIEVEMENTS) {
    const achievements = buildAchievements(snap);
    const completedCount = achievements.filter((a) => a.current >= a.target).length;
    const totalPct = Math.round((completedCount / Math.max(1, achievements.length)) * 100);

    return (
      <div
        className="absolute inset-0 z-20 flex flex-col p-3.5 sm:p-6"
        style={{ background: 'radial-gradient(circle at 50% 10%, rgba(22,32,56,0.95) 0%, rgba(7,11,20,0.97) 100%)' }}
      >
        <div className="max-w-5xl w-full mx-auto mb-3">
          <TopProfileBar snap={snap} onOpenSettings={() => { setConfirmReset(false); onSetPhase(GamePhase.SETTINGS); }} onToggleMute={onToggleMute} onRenamePlayer={onRenamePlayer} />
        </div>
        <div className="flex items-center justify-between gap-3 max-w-5xl w-full mx-auto mb-3">
          <button type="button" onClick={() => onSetPhase(GamePhase.MENU)} className="btn-steel clip-game-sm flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-display font-bold uppercase cursor-pointer">
            <ArrowLeft className="w-4 h-4 text-[#F5C451]" />
            <span>Menu</span>
          </button>
          <h2 className="font-display text-xl sm:text-3xl font-bold uppercase tracking-wider text-white">
            Battle <span className="text-[#FFE07D]">Badges</span>
          </h2>
          <div className="font-mono-num text-xs font-bold text-[#FFE07D] game-glass px-3 py-1.5 rounded-lg">
            {completedCount}/{achievements.length} ({totalPct}%)
          </div>
        </div>
        <div className="ember-divider max-w-5xl w-full mx-auto mb-4" />

        <div className="game-scroll flex-1 overflow-y-auto max-w-5xl w-full mx-auto grid grid-cols-1 md:grid-cols-2 gap-3 pb-6 pr-1">
          {achievements.map((ach) => {
            const done = ach.current >= ach.target;
            const pct = Math.max(0, Math.min(100, Math.round((ach.current / Math.max(1, ach.target)) * 100)));
            return (
              <div
                key={ach.id}
                className={`clip-game-sm border p-4 flex items-center gap-3.5 ${
                  done ? 'bg-gradient-to-r from-amber-500/20 to-slate-900/90 border-[#F5C451]/70 shadow-[0_0_20px_rgba(245,196,81,0.16)]' : 'bg-slate-900/75 border-slate-700/65'
                }`}
              >
                <div className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${done ? 'bg-amber-500/20 border-[#F5C451]' : 'bg-black/45 border-white/15'}`}>
                  {ach.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm uppercase text-white truncate">{ach.title}</span>
                    <span className={`font-mono-num text-[10px] font-bold uppercase shrink-0 ${done ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {done ? 'Unlocked' : `${ach.current}/${ach.target}`}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5 truncate">{ach.desc}</div>
                  <div className="game-well h-1.5 w-full rounded-full overflow-hidden mt-2">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        background: done ? 'linear-gradient(90deg, #F5A623, #FFE07D)' : 'linear-gradient(90deg, #2563EB, #38BDF8)',
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ===== SETTINGS DECK =====
  if (snap.phase === GamePhase.SETTINGS) {
    const qualities: GraphicsQuality[] = ['low', 'medium', 'high'];
    const mobileModes: Array<{ value: MobileControlsMode; label: string }> = [
      { value: 'auto', label: 'Auto' },
      { value: 'always', label: 'Always On' },
      { value: 'off', label: 'Off' },
    ];

    return (
      <div
        className="absolute inset-0 z-20 flex items-center justify-center p-3.5 sm:p-6 backdrop-blur-sm"
        style={{ background: 'rgba(6, 9, 16, 0.85)' }}
      >
        <div className="game-panel clip-game-md panel-enter w-full max-w-2xl max-h-[92vh] game-scroll overflow-y-auto p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[10px] tracking-[0.26em] uppercase text-[#38BDF8] font-bold">System Deck</div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">Settings</h2>
            </div>
            <button type="button" onClick={() => onSetPhase(GamePhase.MENU)} className="btn-steel clip-game-sm flex items-center gap-1.5 px-4 py-2 text-xs font-display font-bold uppercase cursor-pointer">
              <ArrowLeft className="w-3.5 h-3.5 text-[#F5C451]" />
              <span>Back</span>
            </button>
          </div>
          <div className="ember-divider" />

          <section className="rounded-xl bg-black/35 border border-white/10 p-4 space-y-3.5">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-[#FFE07D] flex items-center gap-2">
              <Volume2 className="w-4 h-4" /> Audio
            </h3>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs"><span className="inline-flex items-center gap-2 font-semibold text-white"><Music className="w-4 h-4 text-[#38BDF8]" /> Music Volume</span><span className="font-mono-num text-[#FFE07D]">{Math.round(snap.musicVolume * 100)}%</span></div>
              <input type="range" min={0} max={100} value={Math.round(snap.musicVolume * 100)} onChange={(e) => onSetMusicVolume(Number(e.target.value) / 100)} className="game-slider w-full" />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs"><span className="inline-flex items-center gap-2 font-semibold text-white"><Volume2 className="w-4 h-4 text-[#38BDF8]" /> Sound Effects</span><span className="font-mono-num text-[#FFE07D]">{Math.round(snap.sfxVolume * 100)}%</span></div>
              <input type="range" min={0} max={100} value={Math.round(snap.sfxVolume * 100)} onChange={(e) => onSetSfxVolume(Number(e.target.value) / 100)} className="game-slider w-full" />
            </div>
            <button type="button" onClick={onToggleMute} className="btn-steel w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-xs font-semibold cursor-pointer">
              <span className="inline-flex items-center gap-2">{snap.muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-[#38BDF8]" />} Mute All Audio</span>
              <ToggleSwitch on={snap.muted} />
            </button>
          </section>

          <section className="rounded-xl bg-black/35 border border-white/10 p-4 space-y-3.5">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-[#FFE07D] flex items-center gap-2">
              <Monitor className="w-4 h-4" /> Graphics & Display
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {qualities.map((q) => (
                <button key={q} type="button" onClick={() => onSetGraphicsQuality(q)} className={`py-2 rounded-xl text-xs font-display font-bold uppercase tracking-wider cursor-pointer ${snap.graphicsQuality === q ? 'btn-ember' : 'btn-steel'}`}>
                  {q}
                </button>
              ))}
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs"><span className="font-semibold text-white">UI Scale</span><span className="font-mono-num text-[#FFE07D]">{Math.round((snap.uiScale ?? 1) * 100)}%</span></div>
              <input type="range" min={90} max={115} value={Math.round((snap.uiScale ?? 1) * 100)} onChange={(e) => onSetUiScale(Number(e.target.value) / 100)} className="game-slider w-full" />
            </div>
            <button type="button" onClick={onToggleFullscreen} className="btn-steel w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-xs font-semibold cursor-pointer">
              <span className="inline-flex items-center gap-2">{isFullscreen ? <Minimize2 className="w-4 h-4 text-[#38BDF8]" /> : <Maximize2 className="w-4 h-4 text-[#38BDF8]" />} Fullscreen Mode</span>
              <ToggleSwitch on={isFullscreen} />
            </button>
          </section>

          <section className="rounded-xl bg-black/35 border border-white/10 p-4 space-y-3.5">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-[#FFE07D] flex items-center gap-2">
              <Smartphone className="w-4 h-4" /> Controls
            </h3>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs"><span className="font-semibold text-white">Camera Sensitivity</span><span className="font-mono-num text-[#FFE07D]">{snap.cameraSensitivity.toFixed(1)}×</span></div>
              <input type="range" min={5} max={18} value={Math.round(snap.cameraSensitivity * 10)} onChange={(e) => onSetCameraSensitivity(Number(e.target.value) / 10)} className="game-slider w-full" />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs"><span className="font-semibold text-white">Control Sensitivity</span><span className="font-mono-num text-[#FFE07D]">{snap.controlSensitivity.toFixed(1)}×</span></div>
              <input type="range" min={6} max={18} value={Math.round(snap.controlSensitivity * 10)} onChange={(e) => onSetControlSensitivity(Number(e.target.value) / 10)} className="game-slider w-full" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              {mobileModes.map((m) => (
                <button key={m.value} type="button" onClick={() => onSetMobileControlsMode(m.value)} className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${snap.mobileControlsMode === m.value ? 'btn-ember' : 'btn-steel'}`}>
                  {m.label}
                </button>
              ))}
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs"><span className="font-semibold text-white">Mobile Button Size</span><span className="font-mono-num text-[#FFE07D]">{Math.round((snap.mobileButtonScale ?? 1) * 100)}%</span></div>
              <input type="range" min={85} max={125} value={Math.round((snap.mobileButtonScale ?? 1) * 100)} onChange={(e) => onSetMobileButtonScale(Number(e.target.value) / 100)} className="game-slider w-full" />
            </div>
          </section>

          <section className="rounded-xl bg-black/35 border border-white/10 p-4 space-y-2.5">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-[#FFE07D] flex items-center gap-2">
              <Eye className="w-4 h-4" /> Gameplay
            </h3>
            <button type="button" onClick={onToggleTrajectory} className="btn-steel w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-xs font-semibold cursor-pointer">
              <span className="inline-flex items-center gap-2"><Sparkles className="w-4 h-4 text-[#F5C451]" /> Aim Trajectory Arc</span>
              <ToggleSwitch on={snap.showTrajectory} />
            </button>
            <button type="button" onClick={onToggleDamageNumbers} className="btn-steel w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-xs font-semibold cursor-pointer">
              <span className="inline-flex items-center gap-2"><Target className="w-4 h-4 text-[#38BDF8]" /> Show Damage Numbers</span>
              <ToggleSwitch on={snap.showDamageNumbers} />
            </button>
            <button type="button" onClick={onToggleCameraShake} className="btn-steel w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-xs font-semibold cursor-pointer">
              <span className="inline-flex items-center gap-2"><Gauge className="w-4 h-4 text-[#FF6B2B]" /> Camera Shake</span>
              <ToggleSwitch on={snap.cameraShakeEnabled} />
            </button>
          </section>

          <section className="rounded-xl bg-black/35 border border-[#F5C451]/30 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-[#FFE07D] flex items-center gap-2">
                <Crown className="w-4 h-4" /> Remove Ads & Privacy
              </h3>
              <span className="text-[10px] font-mono-num text-slate-400">
                {adsRemoved ? 'Ads Removed' : 'Ad-Supported'}
              </span>
            </div>

            {adsRemoved ? (
              <div className="rounded-xl border border-emerald-400/45 bg-emerald-950/35 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="text-xs text-emerald-200 flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Level-end and banner ads are disabled on this device.</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onResetRemoveAdsStub();
                    setAdMessage('Dev stub reset: ads re-enabled for local testing.');
                  }}
                  className="btn-steel rounded-lg px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap cursor-pointer"
                >
                  Reset Stub (Dev)
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  One-time upgrade removes all level-end interstitials and footer banners permanently.
                  <span className="block text-[10px] text-slate-400 mt-0.5">
                    Dev preview only — uses a local stub checkout until real billing is connected.
                  </span>
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={adBusy}
                    onClick={async () => {
                      setAdBusy(true);
                      const msg = await onPurchaseRemoveAds();
                      setAdMessage(msg);
                      setAdBusy(false);
                    }}
                    className="btn-ember clip-game-sm px-4 py-2 text-xs font-display font-bold uppercase flex items-center gap-1.5 cursor-pointer"
                  >
                    <Crown className="w-3.5 h-3.5" />
                    <span>{adBusy ? 'Processing…' : 'Remove Ads (One-Time Upgrade)'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={adBusy}
                    onClick={async () => {
                      setAdBusy(true);
                      const msg = await onRestorePurchases();
                      setAdMessage(msg);
                      setAdBusy(false);
                    }}
                    className="btn-steel rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Restore Purchase
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => onSetAdConsent(consentStatus === 'granted' ? 'denied' : 'granted')}
              className="btn-steel w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-xs font-semibold cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#38BDF8]" /> Ad Consent ({consentStatus === 'granted' ? 'Allowed' : consentStatus === 'denied' ? 'Declined' : 'Not Set'})
              </span>
              <ToggleSwitch on={consentStatus === 'granted'} />
            </button>

            {adMessage && (
              <div className="text-[11px] font-mono-num text-[#FFE07D] bg-amber-500/10 border border-[#F5C451]/30 rounded-lg px-3 py-1.5">
                {adMessage}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/10">
              <button
                type="button"
                onClick={() => setLegalDoc('privacy')}
                className="btn-steel rounded-lg px-3 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#38BDF8]" /> Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setLegalDoc('terms')}
                className="btn-steel rounded-lg px-3 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#F5C451]" /> Terms of Service
              </button>
              <PWAInstallButton />
            </div>

            <div className="text-[10px] font-mono-num text-slate-500">
              Ragdoll Archers 3D · v1.0.0 · Support: arthixcn@gmail.com
            </div>
          </section>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button type="button" onClick={onRestoreDefaults} className="btn-steel flex-1 py-2.5 rounded-xl text-xs font-display font-bold uppercase flex items-center justify-center gap-2 cursor-pointer">
              <RotateCcw className="w-4 h-4 text-[#38BDF8]" /> Restore Defaults
            </button>
            {!confirmReset ? (
              <button type="button" onClick={() => setConfirmReset(true)} className="flex-1 py-2.5 rounded-xl border border-red-500/45 bg-red-950/35 text-red-300 hover:bg-red-500/20 text-xs font-display font-bold uppercase flex items-center justify-center gap-2 cursor-pointer">
                <Trash2 className="w-4 h-4" /> Reset Progress
              </button>
            ) : (
              <div className="flex-1 game-panel-crimson p-3 rounded-xl flex flex-col gap-2 text-center">
                <p className="text-[11px] text-red-100">Erase all unlocked stages, weapons, upgrades, and coins?</p>
                <div className="flex items-center justify-center gap-2">
                  <button type="button" onClick={() => { setConfirmReset(false); onResetProgress(); }} className="btn-ruby px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer">Yes, Reset</button>
                  <button type="button" onClick={() => setConfirmReset(false)} className="btn-steel px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer">Cancel</button>
                </div>
              </div>
            )}
          </div>
        </div>

        {legalDoc && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={legalDoc === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}>
            <div className="game-panel clip-game-md w-full max-w-lg max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden">
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
                <h3 className="font-display text-base font-bold uppercase text-[#FFE07D]">
                  {legalDoc === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
                </h3>
                <button
                  type="button"
                  onClick={() => setLegalDoc(null)}
                  className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 overflow-y-auto game-scroll text-xs text-slate-300 leading-relaxed space-y-2.5">
                {legalDoc === 'privacy' ? (
                  <>
                    <p><strong>Local Save Only:</strong> No account, contacts, camera, microphone, or location data is collected. Progress, nickname, upgrades, and preferences stay in local device storage.</p>
                    <p><strong>Ads &amp; Consent:</strong> Optional Google AdSense/AdMob ads may run between levels when enabled in production. Where required, ad scripts wait for your consent and can be toggled anytime in Settings.</p>
                    <p><strong>Data Deletion:</strong> Tap <em>Reset Progress</em> in Settings or uninstall/clear app data to remove all saved progress immediately.</p>
                    <p><strong>Contact:</strong> arthixcn@gmail.com</p>
                  </>
                ) : (
                  <>
                    <p><strong>Personal Use:</strong> Ragdoll Archers 3D is provided for personal entertainment as-is. Do not redistribute modified builds or exploit bugs.</p>
                    <p><strong>Virtual Items:</strong> In-game coins, skulls, weapons, skins, and level unlocks have no real-world cash value and are saved locally on your device.</p>
                    <p><strong>Third-Party Ads:</strong> The free version may display advertisements between stages or optional rewarded ads.</p>
                    <p><strong>Contact:</strong> arthixcn@gmail.com</p>
                  </>
                )}
              </div>
              <div className="px-4 py-3 border-t border-white/10 flex items-center justify-between gap-2 shrink-0">
                <a
                  href={legalDoc === 'privacy' ? '/privacy-policy.html' : '/terms-of-service.html'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-mono-num text-[#38BDF8] hover:underline"
                >
                  Open Full Page ↗
                </a>
                <button
                  type="button"
                  onClick={() => setLegalDoc(null)}
                  className="btn-ember clip-game-sm px-4 py-1.5 text-xs font-display font-bold uppercase cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ===== PAUSED =====
  if (snap.phase === GamePhase.PAUSED) {
    return (
      <div className="absolute inset-0 z-20 flex items-center justify-center p-3 sm:p-6 backdrop-blur-sm" style={{ background: 'rgba(6, 9, 16, 0.72)' }}>
        <div className="game-panel clip-game-md panel-enter w-full max-w-xs max-h-[calc(100dvh-1.5rem)] overflow-y-auto game-scroll p-4 sm:p-6 flex flex-col items-center gap-2 sm:gap-3 text-center">
          <div className="text-[10px] tracking-[0.26em] uppercase text-[#38BDF8] font-bold">
            Stage {snap.levelId} · {snap.levelName}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">Paused</h2>
          <div className="ember-divider w-full my-0.5" />
          <button type="button" onClick={() => onSetPhase(GamePhase.PLAYING)} className="btn-ember clip-game-sm w-full py-2.5 sm:py-3 font-display font-bold text-sm uppercase tracking-wider cursor-pointer">
            Resume Battle
          </button>
          <button type="button" onClick={onRestart} className="btn-steel w-full py-2 sm:py-2.5 rounded-xl text-sm font-semibold cursor-pointer">
            Restart Level
          </button>
          <button type="button" onClick={() => onSetPhase(GamePhase.LEVEL_SELECT)} className="btn-steel w-full py-2 sm:py-2.5 rounded-xl text-sm font-semibold cursor-pointer">
            Select Level
          </button>
          <button type="button" onClick={() => onSetPhase(GamePhase.MENU)} className="w-full py-1 text-xs text-slate-400 hover:text-[#FFE07D] cursor-pointer">
            Main Menu
          </button>
        </div>
      </div>
    );
  }

  // ===== VICTORY / DEFEAT =====
  if (snap.phase !== GamePhase.VICTORY && snap.phase !== GamePhase.DEFEAT) {
    return null;
  }
  const isVictory = snap.phase === GamePhase.VICTORY;
  const accuracy = snap.arrowsFired > 0 ? Math.round((snap.arrowsHit / snap.arrowsFired) * 100) : 0;
  const isFinalLevel = snap.levelId >= LEVELS.length;

  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center p-2.5 sm:p-4 lg:p-6 pointer-events-none overflow-hidden backdrop-blur-xs"
      style={{
        background: isVictory
          ? 'radial-gradient(circle at 50% 40%, rgba(245,196,81,0.22) 0%, rgba(6,9,16,0.78) 100%)'
          : 'radial-gradient(circle at 50% 40%, rgba(220,38,38,0.26) 0%, rgba(6,9,16,0.88) 100%)',
      }}
    >
      {isVictory && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {VICTORY_CONFETTI.map((c, idx) => (
            <span
              key={idx}
              className="gold-confetti"
              style={{ left: c.left, width: `${c.size}px`, height: `${c.size * 1.4}px`, backgroundColor: c.color, animationDuration: c.duration, animationDelay: c.delay }}
            />
          ))}
        </div>
      )}

      {/* Wide 2-column 16:9 landscape layout so title, stars, unlocks, stats, and buttons all fit with zero clipping */}
      <div
        className={`relative z-10 pointer-events-auto clip-game-md panel-enter w-full max-w-md sm:max-w-3xl lg:max-w-4xl max-h-[calc(100dvh-1rem)] overflow-y-auto game-scroll p-4 sm:p-5 lg:p-6 text-center ${
          isVictory ? 'game-panel' : 'game-panel-crimson'
        }`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3 sm:gap-5">
          {/* LEFT: Title, Stars & Unlocks */}
          <div className="sm:col-span-5 flex flex-col items-center justify-center sm:border-r sm:border-white/10 sm:pr-4">
            <div className="text-[10px] lg:text-[11px] tracking-[0.24em] uppercase font-bold mb-0.5" style={{ color: isVictory ? '#FFE07D' : '#FCA5A5' }}>
              Stage {snap.levelId} · {snap.levelName}
            </div>
            <h2
              className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold uppercase flex items-center justify-center gap-2 leading-none"
              style={{
                background: isVictory
                  ? 'linear-gradient(180deg, #FFFFFF 0%, #FFE07D 58%, #FF6B2B 100%)'
                  : 'linear-gradient(180deg, #FFFFFF 0%, #FCA5A5 60%, #DC2626 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {isVictory && isFinalLevel && <Trophy className="w-7 h-7 lg:w-9 lg:h-9 text-[#F5C451]" />}
              <span>{isVictory ? (isFinalLevel ? 'Champion!' : 'Victory!') : 'Defeated'}</span>
            </h2>

            {isVictory && isFinalLevel && (
              <div className="mt-1.5 flex flex-col items-center gap-1.5">
                <p className="text-[11px] text-[#FFE07D] font-bold">
                  THE INFINITY DARK GOD EMPEROR DEFEATED! All 80 levels conquered!
                </p>
                <div className="px-2.5 py-1 rounded-full border border-[#FFD700]/80 bg-gradient-to-r from-amber-500/25 via-yellow-400/20 to-orange-500/25 text-[10px] font-display font-bold uppercase tracking-wider text-[#FFF3B0] shadow-[0_0_16px_rgba(255,215,0,0.35)]">
                  ★ Level 81 Unlocked · Infinity Weapon &amp; God Emperor Armor ★
                </div>
              </div>
            )}
            {isVictory && !snap.isFirstClear && (
              <p className="mt-1 text-[10px] text-slate-400">Replay clear · Reduced replay coins</p>
            )}

            {isVictory && (
              <div className="flex items-center justify-center gap-2.5 my-2.5 sm:my-3">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-8 h-8 sm:w-9 sm:h-9 lg:w-11 lg:h-11 ${
                      snap.starsEarned >= s
                        ? 'text-[#F5C451] fill-[#FFE07D] drop-shadow-[0_0_16px_rgba(245,196,81,0.75)]'
                        : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>
            )}

            <div className="w-full flex flex-col gap-1.5 mt-1">
              {isVictory && snap.newlyCompletedWorldName && (
                <div className="px-2.5 py-1.5 rounded-lg border border-[#F5C451]/75 bg-amber-500/20 flex items-center justify-center gap-1.5 text-[11px] font-display font-bold uppercase text-[#FFE07D]">
                  <Trophy className="w-3.5 h-3.5 text-[#F5C451] shrink-0" />
                  <span className="truncate">World Cleared: {snap.newlyCompletedWorldName}!</span>
                </div>
              )}
              {isVictory && snap.newlyUnlockedTitle && (
                <div className="px-2.5 py-1 rounded-lg border border-[#F5C451]/60 bg-amber-500/15 flex items-center justify-center gap-1.5 text-[11px] font-display font-bold uppercase text-[#FFE07D]">
                  <Crown className="w-3.5 h-3.5 text-[#F5C451] shrink-0" />
                  <span className="truncate">Title: {snap.newlyUnlockedTitle}</span>
                </div>
              )}
              {isVictory && snap.newlyUnlockedSkin && (
                <div className="px-2.5 py-1 rounded-lg border border-sky-400/60 bg-sky-500/15 flex items-center justify-center gap-1.5 text-[11px] font-display font-bold text-sky-200">
                  <Shield className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span className="truncate">Skin: {getSkinSpec(snap.newlyUnlockedSkin).name}</span>
                </div>
              )}
              {isVictory && snap.newlyUnlockedArrows.length > 0 && (
                <div className="px-2.5 py-1.5 rounded-lg border border-sky-400/45 bg-sky-500/12 flex flex-col items-center gap-1 text-[11px] text-white font-semibold">
                  <div className="text-[9px] uppercase tracking-widest text-sky-300">
                    {snap.newlyUnlockedArrows.length > 1 ? 'Arsenal Unlocked' : 'New Weapon Unlocked'}
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5">
                    {snap.newlyUnlockedArrows.map((arrowType) => (
                      <span key={arrowType} className="inline-flex items-center gap-1">
                        {renderArrowGlyph(arrowType)}
                        <span>{ARROW_SPECS[arrowType].label} (+6)</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Stats, Ad Reward, Action Buttons & Collapsible Banner */}
          <div className="sm:col-span-7 flex flex-col gap-2.5 lg:gap-3.5">
            <div className="game-well grid grid-cols-5 gap-1.5 sm:gap-2 p-2.5 sm:p-3 rounded-xl text-xs">
              <div><div className="text-[9px] sm:text-[10px] uppercase text-slate-400">Score</div><div className="font-mono-num text-xs sm:text-sm font-bold text-white mt-0.5">{snap.score}</div></div>
              <div><div className="text-[9px] sm:text-[10px] uppercase text-slate-400">Coins</div><div className="font-mono-num text-xs sm:text-sm font-bold text-[#FFE07D] mt-0.5">+{snap.levelCoinsEarned}</div></div>
              <div><div className="text-[9px] sm:text-[10px] uppercase text-slate-400">Skulls</div><div className="font-mono-num text-xs sm:text-sm font-bold text-rose-300 mt-0.5">+{snap.levelSkullsEarned}</div></div>
              <div><div className="text-[9px] sm:text-[10px] uppercase text-slate-400">Heads</div><div className="font-mono-num text-xs sm:text-sm font-bold text-white mt-0.5">{snap.headshots}</div></div>
              <div><div className="text-[9px] sm:text-[10px] uppercase text-slate-400">Acc</div><div className="font-mono-num text-xs sm:text-sm font-bold text-[#38BDF8] mt-0.5">{accuracy}%</div></div>
            </div>

            {isVictory && (
              <div>
                {snap.victoryDoubleClaimed ? (
                  <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/55 text-emerald-300 font-mono-num text-[11px] font-bold">
                    <Check className="w-3.5 h-3.5" />
                    <span>2× Reward Claimed</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={onWatchDoubleVictoryAd}
                    className="w-full py-2 sm:py-2.5 px-3 rounded-xl border border-[#F5C451]/80 bg-gradient-to-r from-amber-500/25 via-yellow-500/20 to-orange-500/25 hover:from-amber-500/35 hover:to-orange-500/35 text-[#FFE07D] font-display font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(245,196,81,0.22)] cursor-pointer transition-all"
                  >
                    <Video className="w-4 h-4 text-[#FFE07D] shrink-0" />
                    <span className="truncate">
                      Watch Ad · 2× Loot (+{Math.max(50, snap.levelCoinsEarned)}g · +{Math.max(1, snap.levelSkullsEarned)}S)
                    </span>
                  </button>
                )}
              </div>
            )}

            {!isVictory && !snap.reviveUsedThisLevel && (
              <div>
                <button
                  type="button"
                  onClick={onWatchReviveAd}
                  className="w-full py-2 sm:py-2.5 px-3 rounded-xl border border-sky-400/80 bg-gradient-to-r from-sky-500/25 via-cyan-500/20 to-emerald-500/25 hover:from-sky-500/35 hover:to-emerald-500/35 text-sky-100 font-display font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_22px_rgba(56,189,248,0.28)] cursor-pointer transition-all"
                >
                  <Video className="w-4 h-4 text-[#38BDF8] shrink-0" />
                  <span>Watch Ad · Free Revive + Shield</span>
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2">
              {isVictory && !isFinalLevel && (
                <button type="button" onClick={onNextLevel} className="btn-ember clip-game-sm px-5 py-2 sm:py-2.5 font-display font-bold text-xs sm:text-sm uppercase flex items-center gap-1.5 cursor-pointer">
                  <span>Next Level</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onRestart}
                className={`${!isVictory ? 'btn-ember clip-game-sm font-display font-bold uppercase' : 'btn-arcane rounded-xl font-bold'} px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer`}
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isVictory ? 'Replay' : 'Retry'}</span>
              </button>
              <button type="button" onClick={() => onSetPhase(GamePhase.MENU)} className="btn-steel rounded-xl px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold cursor-pointer">
                Menu
              </button>
            </div>

            <GoogleAdBanner showTestPlaceholder />
          </div>
        </div>
      </div>
    </div>
  );
};
