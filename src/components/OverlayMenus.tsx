import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Coins,
  Crown,
  FastForward,
  Flame,
  Gauge,
  Gift,
  Hammer,
  Heart,
  Lock,
  Maximize2,
  Minimize2,
  Music,
  Navigation,
  Package,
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
  Volume2,
  Zap,
} from 'lucide-react';
import {
  ArrowType,
  GamePhase,
  GameSnapshot,
  GraphicsQuality,
  MobileControlsMode,
  UpgradeState,
} from '../game/types';
import { LEVELS } from '../game/levels';
import { ARROW_ORDER, ARROW_SPECS } from '../game/weapons';
import { DAILY_REWARDS, getUpgradeCost } from '../game/engine';
import { TopProfileBar } from './TopProfileBar';
import { WeaponPreview3D } from './WeaponPreview3D';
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
  onRenamePlayer: (name: string) => void;
  onClaimDaily: () => void;
  onResetProgress: () => void;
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
};

const THUMB_FILTER_BY_LEVEL: Record<number, string> = {
  1: 'brightness(1.02) saturate(1.05)',
  2: 'brightness(0.95) hue-rotate(8deg) saturate(1.2)',
  3: 'brightness(1.02) saturate(1.12)',
  4: 'brightness(1.05) contrast(1.05) sepia(0.1)',
  5: 'brightness(1.08) hue-rotate(-10deg) saturate(1.15)',
  6: 'brightness(1.0) saturate(1.15)',
  7: 'brightness(1.05) hue-rotate(16deg) saturate(1.1)',
  8: 'brightness(0.96) contrast(1.08) saturate(1.25)',
  9: 'brightness(0.84) contrast(1.16) hue-rotate(-18deg)',
  10: 'brightness(1.06) contrast(1.12) saturate(1.3)',
  11: 'brightness(0.95) contrast(1.22) saturate(1.65) hue-rotate(-12deg)',
  12: 'brightness(0.82) contrast(1.34) saturate(1.55) hue-rotate(-42deg)',
  13: 'brightness(0.76) contrast(1.22) saturate(1.25) hue-rotate(55deg)',
  14: 'brightness(0.94) contrast(1.15) saturate(1.35) hue-rotate(145deg)',
  15: 'brightness(1.08) contrast(1.18) saturate(1.42) hue-rotate(-15deg)',
  16: 'brightness(0.88) contrast(1.32) saturate(1.65) hue-rotate(135deg)',
  17: 'brightness(0.86) contrast(1.35) saturate(1.8) hue-rotate(-24deg)',
  18: 'brightness(0.82) contrast(1.28) saturate(0.85) sepia(0.28)',
  19: 'brightness(0.96) contrast(1.28) saturate(1.45) hue-rotate(28deg)',
  20: 'brightness(0.92) contrast(1.42) saturate(1.58) sepia(0.32)',
};

const BOW_DISPLAY_NAMES: Record<ArrowType, string> = {
  [ArrowType.NORMAL]: 'Normal Bow',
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
};

const UPGRADE_META: Array<{
  key: keyof UpgradeState;
  label: string;
  desc: string;
  bonus: string;
  icon: React.ReactNode;
}> = [
  {
    key: 'healthLevel',
    label: 'Health',
    desc: 'Increases maximum hero vitality',
    bonus: '+20 Max HP',
    icon: <Heart className="w-5 h-5 text-red-400" />,
  },
  {
    key: 'staminaLevel',
    label: 'Stamina',
    desc: 'More endurance for jumps & bow hold',
    bonus: '+15 Stamina',
    icon: <Zap className="w-5 h-5 text-amber-300" />,
  },
  {
    key: 'powerLevel',
    label: 'Bow Power',
    desc: 'Faster arrow speed & flatter arc',
    bonus: '+8% Velocity',
    icon: <Target className="w-5 h-5 text-sky-300" />,
  },
  {
    key: 'damageLevel',
    label: 'Arrow Damage',
    desc: 'Boosts base impact damage',
    bonus: '+7 Damage',
    icon: <Sword className="w-5 h-5 text-orange-300" />,
  },
  {
    key: 'armorLevel',
    label: 'Armor',
    desc: 'Reduces incoming arrow damage',
    bonus: '+5 Armor',
    icon: <Shield className="w-5 h-5 text-stone-200" />,
  },
  {
    key: 'drawSpeedLevel',
    label: 'Shooting Speed',
    desc: 'Charges bow draw faster per shot',
    bonus: '+16% Draw',
    icon: <Gauge className="w-5 h-5 text-emerald-300" />,
  },
  {
    key: 'capacityLevel',
    label: 'Arrow Capacity',
    desc: 'Expands special arrow quiver & +2 refill',
    bonus: '+6 Quiver',
    icon: <Package className="w-5 h-5 text-amber-200" />,
  },
];

const DUST_PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  left: `${(i * 19 + 7) % 96}%`,
  top: `${(i * 23 + 11) % 90}%`,
  size: 2 + (i % 4),
  duration: `${7 + (i % 6) * 1.4}s`,
  delay: `-${(i * 1.1) % 8}s`,
}));

const VICTORY_CONFETTI = Array.from({ length: 28 }, (_, i) => ({
  left: `${(i * 13 + 3) % 98}%`,
  size: 5 + (i % 5),
  duration: `${3.2 + (i % 5) * 0.7}s`,
  delay: `-${(i * 0.35) % 4}s`,
  color: i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#f59e0b' : '#fb923c',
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
      return <Hammer className="w-4 h-4 text-stone-300" />;
    case ArrowType.DOUBLE:
      return <Target className="w-4 h-4 text-amber-200" />;
    case ArrowType.FIVE_SPREAD:
      return <Crown className="w-4 h-4 text-rose-300" />;
    case ArrowType.RAPID:
      return <FastForward className="w-4 h-4 text-yellow-300" />;
    case ArrowType.PIERCING:
      return <Navigation className="w-4 h-4 text-sky-400 rotate-45" />;
    case ArrowType.HOMING:
      return <Sparkles className="w-4 h-4 text-fuchsia-300" />;
    case ArrowType.EMPEROR:
      return <Crown className="w-4 h-4 text-amber-300 drop-shadow-[0_0_6px_rgba(255,215,0,0.85)]" />;
    default:
      return <Sparkles className="w-4 h-4 text-amber-300" />;
  }
}

const ToggleSwitch: React.FC<{ on: boolean }> = ({ on }) => (
  <span
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
      on ? 'bg-amber-500/85 border-amber-200/80' : 'bg-stone-900 border-stone-600'
    }`}
  >
    <span
      className={`inline-block h-4 w-4 rounded-full bg-stone-100 shadow transition-transform ${
        on ? 'translate-x-5' : 'translate-x-1'
      }`}
    />
  </span>
);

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
  onRenamePlayer,
  onClaimDaily,
  onResetProgress,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [selectedArmoryType, setSelectedArmoryType] = useState<ArrowType>(snap.selectedArrow);

  const renderFloatingDust = () => (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {DUST_PARTICLES.map((p, idx) => (
        <span
          key={idx}
          className="dust-mote"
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

  // ===== MAIN MENU =====
  if (snap.phase === GamePhase.MENU) {
    return (
      <div
        className="absolute inset-0 z-20 flex flex-col justify-between p-3.5 sm:p-6 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(16,12,8,0.08) 0%, rgba(10,8,6,0.52) 60%, rgba(8,6,5,0.86) 100%)',
        }}
      >
        {renderFloatingDust()}

        {/* Top Player Profile Bar */}
        <div className="relative z-10">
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

        {/* Center Hero Title & 6 Premium Menu Buttons */}
        <div className="relative z-10 panel-enter flex flex-col items-center text-center my-auto px-2 pointer-events-auto">
          <h1
            className="font-display font-extrabold leading-[0.98] tracking-tight drop-shadow-[0_10px_30px_rgba(0,0,0,0.95)]"
            style={{
              fontSize: 'clamp(2.35rem, 6.2vw, 5.1rem)',
              background: 'linear-gradient(180deg, #fff9e6 0%, #f5cf76 58%, #c9851e 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            RAGDOLL ARCHERS
          </h1>

          <div className="flex items-center gap-3 w-64 sm:w-80 mt-2 mb-6">
            <span className="ornament-rule flex-1" />
            <span className="font-display text-xs sm:text-sm tracking-[0.38em] uppercase text-amber-300 font-bold whitespace-nowrap drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
              EPIC BATTLE
            </span>
            <span className="ornament-rule flex-1" />
          </div>

          {/* Primary Play Action */}
          <button
            type="button"
            onClick={() => onStartLevel(snap.saveData.unlockedLevel)}
            className="btn-brass w-full max-w-xs px-8 py-4 rounded-xl font-display font-extrabold text-base sm:text-lg tracking-[0.14em] uppercase flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Play Game</span>
          </button>

          {/* Secondary Gold-Outlined Action Grid */}
          <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-3 gap-2.5 w-full max-w-xl">
            <button
              type="button"
              onClick={() => onSetPhase(GamePhase.LEVEL_SELECT)}
              className="btn-slate px-4 py-3 rounded-xl font-display font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Crown className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Level Select</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedArmoryType(snap.selectedArrow);
                onSetPhase(GamePhase.ARMORY);
              }}
              className="btn-slate px-4 py-3 rounded-xl font-display font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Sword className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Armory</span>
            </button>

            <button
              type="button"
              onClick={() => onSetPhase(GamePhase.UPGRADES)}
              className="btn-slate px-4 py-3 rounded-xl font-display font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Shield className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Upgrades</span>
            </button>

            <button
              type="button"
              onClick={() => onSetPhase(GamePhase.DAILY_REWARDS)}
              className={`btn-slate px-4 py-3 rounded-xl font-display font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                snap.canClaimDaily ? 'border-amber-300 text-amber-100 shadow-[0_0_16px_rgba(245,179,66,0.28)]' : ''
              }`}
            >
              <Gift className="w-4 h-4 text-orange-300 shrink-0" />
              <span>Daily Rewards</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                onSetPhase(GamePhase.SETTINGS);
              }}
              className="btn-slate px-4 py-3 rounded-xl font-display font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer col-span-2 sm:col-span-2"
            >
              <Settings className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Settings</span>
            </button>
          </div>
        </div>

        {/* Quiet Control Footer */}
        <div className="relative z-10 flex items-center justify-center">
          <div className="text-[11px] text-stone-300/85 text-center drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
            Stage {snap.saveData.unlockedLevel} of {LEVELS.length} · Hold Left Click or Touch to aim · Release to shoot
          </div>
        </div>
      </div>
    );
  }

  // ===== LEVEL SELECT =====
  if (snap.phase === GamePhase.LEVEL_SELECT) {
    return (
      <div
        className="absolute inset-0 z-20 flex flex-col p-3.5 sm:p-6"
        style={{ background: 'rgba(8, 6, 5, 0.88)' }}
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
            className="btn-slate flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-amber-300" />
            <span>Menu</span>
          </button>

          <div className="text-center">
            <h2 className="font-display text-xl sm:text-3xl font-extrabold text-amber-100">
              Level Select
            </h2>
          </div>

          <div className="text-xs font-mono-num text-amber-200/85 hidden sm:block">
            {snap.saveData.unlockedLevel}/{LEVELS.length} Unlocked
          </div>
        </div>

        <div className="ornament-rule max-w-7xl w-full mx-auto mb-4" />

        <div className="game-scroll flex-1 overflow-y-auto max-w-7xl w-full mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 pb-6 pr-1">
          {LEVELS.map((lvl) => {
            const unlocked = lvl.id <= snap.saveData.unlockedLevel;
            const prog = snap.saveData.completedLevels[lvl.id];
            const waveEnemies = lvl.waves
              ? lvl.waves.flatMap((w) => w.enemies)
              : lvl.enemies;
            const bossEnemies = waveEnemies.filter((e) => e.type === 'boss');
            const bossEnemy = bossEnemies[0];
            const isBoss = bossEnemies.length > 0;
            const isDualBoss = bossEnemies.length > 1;
            const isUltimate = lvl.difficulty === 'Ultimate';
            const isNightmare = lvl.difficulty === 'Nightmare';
            const isApocalypse = lvl.difficulty === 'Apocalypse';
            const isExtreme = lvl.difficulty === 'Extreme';
            const thumb = THUMB_BY_BIOME[lvl.biome] ?? THUMB_BY_BIOME.training;

            return (
              <button
                key={lvl.id}
                type="button"
                disabled={!unlocked}
                onClick={() => onStartLevel(lvl.id)}
                className={`level-card-3d relative rounded-xl border text-left flex flex-col overflow-hidden min-h-[234px] ${
                  unlocked
                    ? isUltimate
                      ? 'border-amber-300/85 bg-stone-950/95 hover:border-amber-200 shadow-[0_0_26px_rgba(255,215,0,0.28)] cursor-pointer'
                      : isNightmare
                        ? 'border-rose-400/65 bg-stone-950/95 hover:border-rose-300 shadow-[0_0_22px_rgba(244,63,94,0.22)] cursor-pointer'
                        : isApocalypse
                          ? 'border-fuchsia-400/65 bg-stone-950/95 hover:border-fuchsia-300 shadow-[0_0_24px_rgba(192,132,252,0.2)] cursor-pointer'
                          : isExtreme
                            ? 'border-orange-500/65 bg-stone-950/95 hover:border-orange-300 shadow-[0_0_20px_rgba(249,115,22,0.2)] cursor-pointer'
                            : 'border-amber-300/40 bg-stone-950/90 hover:border-amber-200 cursor-pointer'
                    : 'border-stone-800/80 bg-stone-950/85 opacity-60 cursor-not-allowed'
                }`}
              >
                {/* Environment Thumbnail */}
                <div className="relative h-28 w-full overflow-hidden bg-stone-900 shrink-0">
                  <img
                    src={thumb}
                    alt={`${lvl.name} arena`}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${!unlocked ? 'grayscale brightness-50' : ''}`}
                    style={unlocked ? { filter: THUMB_FILTER_BY_LEVEL[lvl.id] } : undefined}
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(10,8,6,0.28) 0%, rgba(10,8,6,0.12) 45%, rgba(10,8,6,0.92) 100%)',
                    }}
                  />
                  <div className="absolute top-2 left-2 font-mono-num text-[11px] font-bold text-amber-200 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                    #{lvl.id}
                  </div>
                  <div className="absolute top-2 right-2 text-[10px] font-bold uppercase tracking-wider drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                    {isUltimate ? (
                      <span className="inline-flex items-center gap-1 text-amber-300">
                        <Crown className="w-3 h-3 text-amber-300" />
                        Ultimate
                      </span>
                    ) : isNightmare ? (
                      <span className="inline-flex items-center gap-1 text-rose-300">
                        <Skull className="w-3 h-3 text-rose-400" />
                        Nightmare
                      </span>
                    ) : isApocalypse ? (
                      <span className="inline-flex items-center gap-1 text-fuchsia-300">
                        <Crown className="w-3 h-3 text-fuchsia-400" />
                        Apocalypse
                      </span>
                    ) : isExtreme ? (
                      <span className="inline-flex items-center gap-1 text-orange-300">
                        <Flame className="w-3 h-3 text-orange-400" />
                        Extreme
                      </span>
                    ) : isBoss ? (
                      <span className="inline-flex items-center gap-1 text-orange-300">
                        <Crown className="w-3 h-3 text-amber-400" />
                        Boss
                      </span>
                    ) : (
                      <span className="text-stone-100">{lvl.difficulty}</span>
                    )}
                  </div>
                  {!unlocked && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                      <Lock className="w-7 h-7 text-stone-300 drop-shadow" />
                    </div>
                  )}
                </div>

                {/* Card Body */}
                <div className="flex-1 p-3 flex flex-col justify-between">
                  <div>
                    <div
                      className={`font-display font-bold text-sm leading-snug ${
                        isUltimate
                          ? 'text-amber-300'
                          : isNightmare
                            ? 'text-rose-200'
                            : isApocalypse
                              ? 'text-fuchsia-200'
                              : isExtreme
                                ? 'text-orange-200'
                                : 'text-amber-100'
                      }`}
                    >
                      {lvl.name}
                    </div>
                    <div className="text-[11px] text-stone-300/85 mt-1 leading-snug">
                      {lvl.waves
                        ? `${lvl.waves.length} Waves · ${waveEnemies.length} Foes`
                        : `${waveEnemies.length} ${waveEnemies.length === 1 ? 'Enemy' : 'Enemies'}`}{' '}
                      · {isDualBoss ? 'Twin Titans' : bossEnemy?.name ?? waveEnemies[0]?.name ?? 'Archer'}
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-t border-amber-200/15 flex items-center justify-between">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            (prog?.stars ?? 0) >= s
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-stone-700'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-mono-num text-[10px] text-amber-200 font-semibold">
                      {unlocked ? `+${lvl.coinReward}g · +${lvl.skullReward}S` : `Clear #${lvl.id - 1}`}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ===== PREMIUM 3D WEAPON ARMORY =====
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
        style={{ background: 'rgba(8, 6, 5, 0.9)' }}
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
            className="btn-slate flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-amber-300" />
            <span>Menu</span>
          </button>
          <h2 className="font-display text-xl sm:text-3xl font-extrabold text-amber-100">
            Weapon Armory
          </h2>
          <button
            type="button"
            onClick={() => onSetPhase(GamePhase.UPGRADES)}
            className="btn-slate px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden sm:inline">Upgrades</span>
          </button>
        </div>

        <div className="ornament-rule max-w-6xl w-full mx-auto mb-4" />

        <div className="game-scroll flex-1 overflow-y-auto max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 pb-6 pr-1">
          {/* Left Weapon Selector List */}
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
                      ? 'glass-gold border-amber-300 shadow-[0_0_20px_rgba(245,166,35,0.22)]'
                      : 'panel-obsidian-soft border-amber-200/15 hover:border-amber-300/45'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-black/50 border border-amber-200/20 flex items-center justify-center shrink-0">
                      {unlocked ? renderArrowGlyph(type) : <Lock className="w-4 h-4 text-stone-500" />}
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm text-amber-100 truncate flex items-center gap-1.5">
                        <span className="truncate">{BOW_DISPLAY_NAMES[type]}</span>
                        {s.legendary && <Crown className="w-3 h-3 text-fuchsia-300 shrink-0" />}
                      </div>
                      <div className="text-[11px] text-stone-400 truncate">
                        {unlocked
                          ? s.infinite
                            ? 'Infinite Ammo'
                            : `${snap.ammo[type] ?? 0}/${snap.maxArrowCapacity} in quiver`
                          : `Unlock Stage ${s.unlockLevel} · ${s.unlockSkulls} Skulls`}
                      </div>
                    </div>
                  </div>
                  {equipped && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 shrink-0">
                      Equipped
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Live 3D Showcase & Stats */}
          <div className="lg:col-span-7 panel-obsidian panel-enter rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[10px] tracking-[0.26em] uppercase font-semibold flex items-center gap-1.5" style={{ color: spec.legendary ? '#e879f9' : '#fcd34d' }}>
                  <span>{spec.legendary ? 'Legendary Weapon' : '3D Weapon Inspection'}</span>
                  {spec.shotCount && spec.shotCount > 1 && <span>· {spec.shotCount}× Volley</span>}
                  {spec.pierces && <span>· Armor Piercing</span>}
                  {spec.homing && <span>· Homing</span>}
                  {spec.rapid && <span>· Rapid Draw</span>}
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-amber-100 mt-0.5">
                  {BOW_DISPLAY_NAMES[selectedArmoryType]}
                </h3>
                <p className="text-xs sm:text-sm text-stone-300 mt-1">{spec.description}</p>
              </div>
              <div className="text-right font-mono-num text-xs shrink-0">
                <div className="text-stone-400">Ammo</div>
                <div className="text-lg font-bold text-amber-300">
                  {!isUnlocked ? 'LOCKED' : spec.infinite ? '∞' : `${ammoCount}/${snap.maxArrowCapacity}`}
                </div>
              </div>
            </div>

            {/* Real Rotating Three.js Preview */}
            <div
              className="relative h-56 sm:h-64 w-full rounded-xl overflow-hidden border border-amber-200/20"
              style={{
                background: `radial-gradient(circle at 50% 52%, ${spec.glowHex}26 0%, rgba(12,9,7,0.92) 70%)`,
              }}
            >
              <WeaponPreview3D arrowType={selectedArmoryType} />
            </div>

            {/* Stat Bars */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <div className="flex justify-between font-mono-num mb-1">
                  <span className="text-stone-300">Damage</span>
                  <span className="text-amber-300 font-bold">×{spec.damageMultiplier.toFixed(2)}</span>
                </div>
                <div className="hud-well h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${dmgScore}%`,
                      background: 'linear-gradient(90deg, #dc2626, #f59e0b)',
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between font-mono-num mb-1">
                  <span className="text-stone-300">Power</span>
                  <span className="text-sky-300 font-bold">×{spec.speedMultiplier.toFixed(2)}</span>
                </div>
                <div className="hud-well h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${powerScore}%`,
                      background: 'linear-gradient(90deg, #0284c7, #38bdf8)',
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between font-mono-num mb-1">
                  <span className="text-stone-300">Impact Force</span>
                  <span className="text-orange-300 font-bold">+{spec.armorPierce} AP</span>
                </div>
                <div className="hud-well h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${knockScore}%`,
                      background: 'linear-gradient(90deg, #ea580c, #fde047)',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Real Action Buttons */}
            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-amber-200/15">
              {isUnlocked && (
                <button
                  type="button"
                  disabled={isEquipped || (!spec.infinite && ammoCount <= 0)}
                  onClick={() => onSelectArrow(selectedArmoryType)}
                  className={`px-5 py-2.5 rounded-xl font-display font-bold text-xs tracking-wider uppercase flex items-center gap-1.5 ${
                    isEquipped
                      ? 'bg-stone-900 border border-amber-300/35 text-amber-200 cursor-default'
                      : 'btn-slate cursor-pointer'
                  }`}
                >
                  {isEquipped && <Check className="w-4 h-4 text-amber-300" />}
                  <span>{isEquipped ? 'Equipped' : 'Equip'}</span>
                </button>
              )}

              {!spec.infinite && isUnlocked && (
                <button
                  type="button"
                  disabled={!canBuyCoins}
                  onClick={() => onBuyArrows(selectedArmoryType)}
                  className={`px-5 py-2.5 rounded-xl font-mono-num font-bold text-xs whitespace-nowrap ${
                    canBuyCoins
                      ? 'btn-brass cursor-pointer'
                      : 'bg-stone-900 border border-stone-800 text-stone-500 cursor-not-allowed'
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
                    canBuySkulls
                      ? 'btn-crimson cursor-pointer'
                      : 'bg-stone-900 border border-stone-800 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  {isUnlocked ? (
                    isFull ? (
                      'Quiver Full'
                    ) : (
                      <>
                        <span>+8 · {skullCost}</span>
                        <Skull className="w-3.5 h-3.5" />
                      </>
                    )
                  ) : (
                    <>
                      <span>Unlock · {skullCost}</span>
                      <Skull className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => onSetPhase(GamePhase.UPGRADES)}
                className="btn-slate px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Upgrade Stats
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===== UPGRADE SHOP =====
  if (snap.phase === GamePhase.UPGRADES) {
    return (
      <div
        className="absolute inset-0 z-20 flex flex-col p-3.5 sm:p-6"
        style={{ background: 'rgba(8, 6, 5, 0.9)' }}
      >
        <div className="max-w-5xl w-full mx-auto mb-3">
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

        <div className="flex items-center justify-between gap-3 max-w-5xl w-full mx-auto mb-3">
          <button
            type="button"
            onClick={() => onSetPhase(GamePhase.MENU)}
            className="btn-slate flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-amber-300" />
            <span>Menu</span>
          </button>
          <h2 className="font-display text-xl sm:text-3xl font-extrabold text-amber-100">
            Upgrade Shop
          </h2>
          <button
            type="button"
            onClick={() => onSetPhase(GamePhase.ARMORY)}
            className="btn-slate px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Sword className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden sm:inline">Armory</span>
          </button>
        </div>

        <div className="ornament-rule max-w-5xl w-full mx-auto mb-5" />

        <div className="game-scroll flex-1 overflow-y-auto max-w-5xl w-full mx-auto grid grid-cols-1 md:grid-cols-2 gap-3.5 pb-6 pr-1">
          {UPGRADE_META.map((u) => {
            const lv = snap.saveData.upgrades[u.key];
            const maxed = lv >= 6;
            const cost = getUpgradeCost(lv);
            const canAfford = snap.coins >= cost;
            const pct = (lv / 6) * 100;

            return (
              <div
                key={u.key}
                className="glass-gold panel-enter rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-black/50 border border-amber-200/25 flex items-center justify-center shrink-0">
                      {u.icon}
                    </div>
                    <div>
                      <div className="font-display font-bold text-base text-amber-100">
                        {u.label}
                      </div>
                      <div className="text-xs text-stone-300 mt-0.5">{u.desc}</div>
                      <div className="text-[11px] font-mono-num text-amber-300 mt-1">
                        Level {lv} → {maxed ? 'MAX' : `Level ${lv + 1}`} · {u.bonus}
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="hud-well h-2 w-full rounded-full overflow-hidden mb-3">
                    <div
                      className="h-full transition-all duration-300 rounded-full"
                      style={{
                        width: `${pct}%`,
                        background: 'linear-gradient(90deg, #b45309 0%, #f59e0b 55%, #fde047 100%)',
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-xs text-stone-400">
                      {lv}/6 Upgrades
                    </span>
                    <button
                      type="button"
                      disabled={maxed || !canAfford}
                      onClick={() => onBuyUpgrade(u.key)}
                      className={`px-5 py-2 rounded-xl font-mono-num font-bold text-xs whitespace-nowrap ${
                        maxed
                          ? 'bg-stone-900 border border-amber-300/25 text-amber-200/80 cursor-default'
                          : canAfford
                            ? 'btn-brass cursor-pointer'
                            : 'bg-stone-900 border border-stone-800 text-stone-500 cursor-not-allowed'
                      }`}
                    >
                      {maxed ? 'MAX LEVEL' : `Upgrade · ${cost}g`}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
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
        style={{ background: 'rgba(8, 6, 5, 0.9)' }}
      >
        <div className="max-w-5xl w-full mx-auto mb-3">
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

        <div className="flex items-center justify-between gap-3 max-w-5xl w-full mx-auto mb-3">
          <button
            type="button"
            onClick={() => onSetPhase(GamePhase.MENU)}
            className="btn-slate flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-amber-300" />
            <span>Menu</span>
          </button>
          <h2 className="font-display text-xl sm:text-3xl font-extrabold text-amber-100">
            Daily Rewards
          </h2>
          <div className="font-mono-num text-xs text-amber-300">
            Streak: {snap.dailyStreak}/{DAILY_REWARDS.length}
          </div>
        </div>

        <div className="ornament-rule max-w-5xl w-full mx-auto mb-5" />

        <div className="game-scroll flex-1 overflow-y-auto max-w-5xl w-full mx-auto flex flex-col items-center justify-center gap-5 pb-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 w-full">
            {DAILY_REWARDS.map((r) => {
              const claimed = r.day <= snap.dailyStreak && !(snap.canClaimDaily && snap.dailyStreak >= DAILY_REWARDS.length);
              const isToday = snap.canClaimDaily && r.day === nextDay;
              return (
                <div
                  key={r.day}
                  className={`rounded-xl border p-3.5 text-center flex flex-col items-center justify-between min-h-[148px] ${
                    isToday
                      ? 'glass-gold border-amber-300 shadow-[0_0_24px_rgba(245,166,35,0.3)]'
                      : claimed
                        ? 'bg-stone-950/75 border-emerald-500/35 opacity-80'
                        : 'panel-obsidian-soft border-amber-200/15'
                  }`}
                >
                  <div className="font-display text-xs font-bold tracking-wider uppercase text-amber-200">
                    Day {r.day}
                  </div>
                  <div className="my-2">
                    {claimed ? (
                      <Check className="w-7 h-7 text-emerald-400 mx-auto" />
                    ) : (
                      <Gift className={`w-7 h-7 mx-auto ${isToday ? 'text-amber-300' : 'text-stone-400'}`} />
                    )}
                  </div>
                  <div className="text-[11px] font-mono-num font-bold text-amber-300">
                    +{r.coins}g
                  </div>
                  <div className="text-[10px] font-mono-num text-rose-300 inline-flex items-center gap-0.5">
                    +{r.skulls}
                    <Skull className="w-2.5 h-2.5" />
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!snap.canClaimDaily}
            onClick={onClaimDaily}
            className={`px-9 py-3.5 rounded-xl font-display font-extrabold text-sm tracking-wider uppercase ${
              snap.canClaimDaily
                ? 'btn-brass cursor-pointer'
                : 'bg-stone-900 border border-stone-800 text-stone-500 cursor-not-allowed'
            }`}
          >
            {snap.canClaimDaily ? `Claim Day ${nextDay} Reward` : 'Already Claimed Today'}
          </button>
        </div>
      </div>
    );
  }

  // ===== SETTINGS SCREEN =====
  if (snap.phase === GamePhase.SETTINGS) {
    const qualities: GraphicsQuality[] = ['low', 'medium', 'high'];
    const mobileModes: Array<{ value: MobileControlsMode; label: string }> = [
      { value: 'auto', label: 'Auto' },
      { value: 'always', label: 'Always On' },
      { value: 'off', label: 'Off' },
    ];

    return (
      <div
        className="absolute inset-0 z-20 flex items-center justify-center p-4 sm:p-6"
        style={{ background: 'rgba(8, 6, 5, 0.9)' }}
      >
        <div className="panel-obsidian panel-enter w-full max-w-lg max-h-[92vh] game-scroll overflow-y-auto p-6 rounded-2xl flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] tracking-[0.26em] uppercase text-amber-300 font-semibold">
                System Configuration
              </div>
              <h2 className="font-display text-2xl font-bold text-amber-100">Settings</h2>
            </div>
            <button
              type="button"
              onClick={() => onSetPhase(GamePhase.MENU)}
              className="btn-slate flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-amber-300" />
              <span>Back</span>
            </button>
          </div>

          <div className="ornament-rule" />

          {/* Music Volume */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 font-semibold text-stone-100">
                <Music className="w-4 h-4 text-amber-300" />
                Music Volume
              </span>
              <span className="font-mono-num text-amber-300">{Math.round(snap.musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(snap.musicVolume * 100)}
              onChange={(e) => onSetMusicVolume(Number(e.target.value) / 100)}
              className="gold-slider w-full"
            />
          </div>

          {/* Sound Effects Volume */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 font-semibold text-stone-100">
                <Volume2 className="w-4 h-4 text-amber-300" />
                Sound Effects
              </span>
              <span className="font-mono-num text-amber-300">{Math.round(snap.sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(snap.sfxVolume * 100)}
              onChange={(e) => onSetSfxVolume(Number(e.target.value) / 100)}
              className="gold-slider w-full"
            />
          </div>

          {/* Camera Sensitivity */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 font-semibold text-stone-100">
                <Target className="w-4 h-4 text-amber-300" />
                Camera Sensitivity
              </span>
              <span className="font-mono-num text-amber-300">{snap.cameraSensitivity.toFixed(1)}×</span>
            </div>
            <input
              type="range"
              min={5}
              max={18}
              value={Math.round(snap.cameraSensitivity * 10)}
              onChange={(e) => onSetCameraSensitivity(Number(e.target.value) / 10)}
              className="gold-slider w-full"
            />
          </div>

          {/* Control Sensitivity */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 font-semibold text-stone-100">
                <Gauge className="w-4 h-4 text-amber-300" />
                Control Sensitivity
              </span>
              <span className="font-mono-num text-amber-300">{snap.controlSensitivity.toFixed(1)}×</span>
            </div>
            <input
              type="range"
              min={6}
              max={18}
              value={Math.round(snap.controlSensitivity * 10)}
              onChange={(e) => onSetControlSensitivity(Number(e.target.value) / 10)}
              className="gold-slider w-full"
            />
          </div>

          {/* Graphics Quality */}
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-stone-100">Graphics Quality</div>
            <div className="grid grid-cols-3 gap-2">
              {qualities.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onSetGraphicsQuality(q)}
                  className={`py-2 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer ${
                    snap.graphicsQuality === q ? 'btn-brass' : 'btn-slate'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile Controls Mode */}
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-stone-100 inline-flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-amber-300" />
              Mobile Touch Controls
            </div>
            <div className="grid grid-cols-3 gap-2">
              {mobileModes.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => onSetMobileControlsMode(m.value)}
                  className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    snap.mobileControlsMode === m.value ? 'btn-brass' : 'btn-slate'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onToggleTrajectory}
              className="btn-slate w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-xs font-semibold cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300" />
                Aim Trajectory Arc
              </span>
              <ToggleSwitch on={snap.showTrajectory} />
            </button>

            <button
              type="button"
              onClick={onToggleFullscreen}
              className="btn-slate w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-xs font-semibold cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4 text-amber-300" />
                ) : (
                  <Maximize2 className="w-4 h-4 text-amber-300" />
                )}
                Fullscreen Mode
              </span>
              <ToggleSwitch on={isFullscreen} />
            </button>
          </div>

          {/* Reset Progress */}
          <div className="pt-2 border-t border-amber-200/15">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full py-2.5 rounded-xl border border-red-500/40 bg-red-950/25 text-red-300 hover:bg-red-500/15 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Reset Saved Progress</span>
              </button>
            ) : (
              <div className="panel-crimson p-3.5 rounded-xl flex flex-col gap-3 text-center">
                <p className="text-xs text-red-100">
                  Erase all unlocked stages, arrows, upgrades, coins, skulls, and XP?
                </p>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      onResetProgress();
                    }}
                    className="btn-crimson px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                  >
                    Yes, Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="btn-slate px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ===== PAUSED =====
  if (snap.phase === GamePhase.PAUSED) {
    return (
      <div
        className="absolute inset-0 z-20 flex items-center justify-center p-6"
        style={{ background: 'rgba(8, 6, 5, 0.72)' }}
      >
        <div className="panel-obsidian panel-enter w-full max-w-xs p-6 rounded-2xl flex flex-col items-center gap-3 text-center">
          <div className="text-[10px] tracking-[0.26em] uppercase text-amber-300 font-semibold">
            Stage {snap.levelId} · {snap.levelName}
          </div>
          <h2 className="font-display text-3xl font-extrabold text-amber-100">Paused</h2>
          <div className="ornament-rule w-full my-0.5" />
          <button
            type="button"
            onClick={() => onSetPhase(GamePhase.PLAYING)}
            className="btn-brass w-full py-3 rounded-xl font-display font-bold text-sm tracking-wider uppercase cursor-pointer"
          >
            Resume Battle
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="btn-slate w-full py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
          >
            Restart Level
          </button>
          <button
            type="button"
            onClick={() => onSetPhase(GamePhase.LEVEL_SELECT)}
            className="btn-slate w-full py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
          >
            Select Level
          </button>
          <button
            type="button"
            onClick={() => onSetPhase(GamePhase.MENU)}
            className="w-full py-1.5 text-xs text-stone-400 hover:text-amber-200 transition-colors cursor-pointer"
          >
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
      className="absolute inset-0 z-20 flex items-center justify-center p-4 sm:p-6 pointer-events-none overflow-hidden"
      style={{
        background: isVictory
          ? 'linear-gradient(180deg, rgba(16,12,8,0.28) 0%, rgba(10,8,6,0.72) 100%)'
          : 'linear-gradient(180deg, rgba(28,6,6,0.52) 0%, rgba(8,4,4,0.88) 100%)',
      }}
    >
      {/* Gold Particle Confetti on Victory */}
      {isVictory && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {VICTORY_CONFETTI.map((c, idx) => (
            <span
              key={idx}
              className="gold-confetti"
              style={{
                left: c.left,
                width: `${c.size}px`,
                height: `${c.size * 1.4}px`,
                backgroundColor: c.color,
                animationDuration: c.duration,
                animationDelay: c.delay,
              }}
            />
          ))}
        </div>
      )}

      <div
        className={`relative z-10 pointer-events-auto panel-enter w-full max-w-md p-6 sm:p-7 rounded-2xl text-center ${
          isVictory ? 'panel-obsidian' : 'panel-crimson'
        }`}
      >
        <div
          className="text-[11px] tracking-[0.28em] uppercase font-bold mb-1"
          style={{ color: isVictory ? '#f5cf76' : '#f07167' }}
        >
          Stage {snap.levelId} · {snap.levelName}
        </div>
        <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-stone-100 flex items-center justify-center gap-2.5 drop-shadow-[0_3px_12px_rgba(0,0,0,0.85)]">
          {isVictory && isFinalLevel && <Trophy className="w-8 h-8 text-amber-400" />}
          <span>{isVictory ? (isFinalLevel ? 'Champion!' : 'Victory!') : 'Defeated'}</span>
        </h2>

        {isVictory && isFinalLevel && (
          <p className="mt-1.5 text-xs text-amber-200 font-semibold">
            The Ultimate Emperor has fallen! All 20 realms are liberated!
          </p>
        )}

        {isVictory && snap.levelId === 10 && (
          <p className="mt-1.5 text-xs text-amber-200">
            Dragon Warrior Ignis has fallen! Enter the HELLFIRE WAR in Stage 11!
          </p>
        )}

        {isVictory && snap.levelId === 11 && (
          <p className="mt-1.5 text-xs text-orange-200">
            The Hellfire Overlord is defeated! Prepare for the APOCALYPSE FINAL WAR!
          </p>
        )}

        {isVictory && snap.levelId === 12 && (
          <p className="mt-1.5 text-xs text-fuchsia-200">
            Apocalypse Warlord has fallen! Enter the CURSED FOREST in Stage 13!
          </p>
        )}

        {isVictory && snap.levelId === 19 && (
          <p className="mt-1.5 text-xs text-sky-200">
            Sky Dragon Emperor defeated! Face THE ULTIMATE EMPEROR in Stage 20!
          </p>
        )}

        {isVictory && (
          <div className="flex items-center justify-center gap-3 my-4">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`w-10 h-10 drop-shadow-[0_4px_10px_rgba(0,0,0,0.75)] ${
                  snap.starsEarned >= s
                    ? 'text-amber-400 fill-amber-400'
                    : 'text-stone-700/90'
                }`}
              />
            ))}
          </div>
        )}

        {isVictory && snap.newlyUnlockedTitle && (
          <div
            className={`mb-3 px-3.5 py-2 rounded-xl border flex items-center justify-center gap-2 text-xs font-display font-bold tracking-wider uppercase ${
              isFinalLevel
                ? 'border-amber-300/80 bg-amber-500/20 text-amber-100 shadow-[0_0_20px_rgba(255,215,0,0.22)]'
                : 'border-fuchsia-400/60 bg-fuchsia-500/20 text-fuchsia-100'
            }`}
          >
            <Crown className={`w-4 h-4 ${isFinalLevel ? 'text-amber-300' : 'text-fuchsia-300'}`} />
            <span>Title Unlocked: {snap.newlyUnlockedTitle}</span>
          </div>
        )}

        {isVictory && snap.newlyUnlockedArrows.length > 0 && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl border border-amber-300/45 bg-amber-500/15 flex flex-col items-center justify-center gap-1.5 text-xs text-amber-100 font-semibold">
            <div className="text-[10px] uppercase tracking-widest text-amber-300">
              {snap.newlyUnlockedArrows.length > 1 ? 'Legendary Arsenal Unlocked' : 'New Weapon Unlocked'}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              {snap.newlyUnlockedArrows.map((arrowType) => (
                <span key={arrowType} className="inline-flex items-center gap-1.5">
                  {renderArrowGlyph(arrowType)}
                  <span>{ARROW_SPECS[arrowType].label} (+6)</span>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="hud-well grid grid-cols-3 sm:grid-cols-5 gap-2 my-4 p-3 rounded-xl text-xs">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-stone-400">Score</div>
            <div className="font-mono-num text-sm font-bold text-stone-100 mt-0.5">{snap.score}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-stone-400">Coins</div>
            <div className="font-mono-num text-sm font-bold text-amber-300 mt-0.5">
              +{snap.levelCoinsEarned}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-stone-400">Skulls</div>
            <div className="font-mono-num text-sm font-bold text-rose-300 mt-0.5">
              +{snap.levelSkullsEarned}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-stone-400">Heads</div>
            <div className="font-mono-num text-sm font-bold text-stone-100 mt-0.5">
              {snap.headshots}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-stone-400">Acc</div>
            <div className="font-mono-num text-sm font-bold text-stone-100 mt-0.5">{accuracy}%</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {isVictory && !isFinalLevel && (
            <button
              type="button"
              onClick={onNextLevel}
              className="btn-brass px-6 py-2.5 rounded-xl font-display font-bold text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <span>Next Level</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onRestart}
            className={`${
              !isVictory ? 'btn-brass font-display font-bold' : 'btn-slate font-semibold'
            } px-5 py-2.5 rounded-xl text-sm flex items-center gap-1.5 cursor-pointer`}
          >
            <RotateCcw className="w-4 h-4" />
            <span>{isVictory ? 'Replay' : 'Retry'}</span>
          </button>
          <button
            type="button"
            onClick={() => onSetPhase(GamePhase.MENU)}
            className="btn-slate px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
