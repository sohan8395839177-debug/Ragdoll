import React, { useState } from 'react';
import {
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Coins,
  Crosshair,
  Crown,
  Flame,
  Hammer,
  Heart,
  Lock,
  Pause,
  Shield,
  Skull,
  Snowflake,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { ArrowType, GameSnapshot } from '../game/types';
import { ARROW_ORDER, ARROW_SPECS } from '../game/weapons';
import { PLAYER_AVATAR_URL } from './TopProfileBar';

interface GameHUDProps {
  snap: GameSnapshot;
  onSelectArrow: (type: ArrowType) => void;
  onPause: () => void;
  onMobileMove: (dir: number) => void;
  onMobileJump: () => void;
  onQuickShoot: () => void;
  onCycleSpecial: () => void;
}

function getArrowIcon(type: ArrowType) {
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
    case ArrowType.TRIPLE:
      return <Sparkles className="w-4 h-4 text-amber-300" />;
    case ArrowType.NORMAL:
    default:
      return <Target className="w-4 h-4 text-stone-200" />;
  }
}

export const GameHUD: React.FC<GameHUDProps> = ({
  snap,
  onSelectArrow,
  onPause,
  onMobileMove,
  onMobileJump,
  onQuickShoot,
  onCycleSpecial,
}) => {
  const [dockOpen, setDockOpen] = useState(true);
  const hpPct = Math.max(0, Math.min(100, (snap.playerHp / Math.max(1, snap.playerMaxHp)) * 100));
  const stamPct = Math.max(0, Math.min(100, (snap.playerStamina / Math.max(1, snap.playerMaxStamina)) * 100));
  const foesDefeated = Math.max(0, snap.totalEnemies - snap.enemiesRemaining);
  const wavePct = snap.totalEnemies > 0 ? Math.round((foesDefeated / snap.totalEnemies) * 100) : 0;
  const hasBoss = Boolean(snap.bossName);
  const bossPct = Math.max(0, Math.min(100, (snap.bossHp / Math.max(1, snap.bossMaxHp)) * 100));

  const totalEnemyHp = snap.enemyTags.reduce((s, e) => s + Math.max(0, Math.ceil(e.hp)), 0);
  const totalEnemyMaxHp = Math.max(1, snap.enemyTags.reduce((s, e) => s + e.maxHp, 0));
  const enemyHealthPct = Math.max(0, Math.min(100, (totalEnemyHp / totalEnemyMaxHp) * 100));

  const mobileControlsClass =
    snap.mobileControlsMode === 'off'
      ? 'hidden'
      : snap.mobileControlsMode === 'always'
        ? 'flex'
        : 'flex lg:hidden';

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {/* Screen hit flash vignette */}
      {snap.hitFlashKey > 0 && (
        <div
          key={snap.hitFlashKey}
          className="hit-vignette pointer-events-none absolute inset-0"
          style={{
            boxShadow: 'inset 0 0 120px 36px rgba(214, 42, 32, 0.88)',
          }}
        />
      )}

      {/* Projected enemy mini health bars */}
      {snap.enemyTags.map((tag) => {
        if (tag.isBoss) return null;
        const pct = Math.max(0, Math.min(100, (tag.hp / Math.max(1, tag.maxHp)) * 100));
        return (
          <div
            key={tag.id}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
            style={{ left: `${tag.x}%`, top: `${tag.y}%` }}
          >
            <div className="text-[10px] font-semibold tracking-wide text-stone-100 text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] whitespace-nowrap mb-0.5">
              {tag.name}
            </div>
            <div className="hud-well w-16 h-1.5 rounded-xs overflow-hidden">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${pct}%`,
                  background: tag.shocked
                    ? 'linear-gradient(90deg, #06b6d4, #67e8f9)'
                    : tag.frozen
                      ? 'linear-gradient(90deg, #0ea5e9, #7dd3fc)'
                      : tag.burning
                        ? 'linear-gradient(90deg, #ea580c, #fb923c)'
                        : tag.poisoned
                          ? 'linear-gradient(90deg, #65a30d, #a3e635)'
                          : 'linear-gradient(90deg, #991b1b, #ef4444)',
                }}
              />
            </div>
          </div>
        );
      })}

      {/* Floating damage numbers & headshot labels */}
      {snap.floatingDamages.map((fd) => (
        <div
          key={fd.id}
          className="damage-pop pointer-events-none absolute flex flex-col items-center whitespace-nowrap"
          style={{ left: `${fd.x}%`, top: `${fd.y}%`, color: fd.color }}
        >
          {fd.label && (
            <span className="font-display text-[10px] font-bold tracking-[0.14em] uppercase drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]">
              {fd.label}
            </span>
          )}
          <span
            className={`font-mono-num font-bold drop-shadow-[0_2px_5px_rgba(0,0,0,0.95)] ${
              fd.isCrit ? 'text-2xl' : 'text-lg'
            }`}
          >
            {fd.text}
          </span>
        </div>
      ))}

      {/* ===== TOP BAR ===== */}
      <div className="absolute top-0 left-0 right-0 flex items-start justify-between gap-2 sm:gap-3 p-2 sm:p-3.5">
        {/* TOP LEFT: Player Portrait + Health + Stamina + Armor */}
        <div className="pointer-events-auto glass-gold flex items-center gap-2 sm:gap-2.5 px-2.5 py-2 rounded-xl min-w-[178px] sm:min-w-[260px]">
          <div className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-lg overflow-hidden border border-amber-300/60 bg-stone-900 shrink-0">
            <img
              src={PLAYER_AVATAR_URL}
              alt="Player portrait"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
            <div className="absolute bottom-0 right-0 px-1 py-px bg-stone-950/90 border-t border-l border-amber-300/45 text-[9px] font-mono-num font-bold text-amber-300 inline-flex items-center gap-0.5 leading-none">
              <Shield className="w-2.5 h-2.5 text-amber-300" />
              {snap.playerArmor}
            </div>
          </div>

          <div className="flex-1 min-w-0">
            {/* HP Bar */}
            <div className="mb-1.5">
              <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-mono-num text-stone-100 mb-0.5">
                <span className="inline-flex items-center gap-1 font-semibold text-red-200">
                  <Heart className="w-2.5 h-2.5 text-red-400 fill-red-400/80" />
                  HP
                </span>
                <span>
                  {snap.playerHp}/{snap.playerMaxHp}
                </span>
              </div>
              <div className="hud-well h-2.5 w-full rounded-xs overflow-hidden">
                <div
                  className="h-full transition-all duration-150"
                  style={{
                    width: `${hpPct}%`,
                    background:
                      hpPct > 35
                        ? 'linear-gradient(90deg, #9f251b 0%, #db4233 65%, #f97316 100%)'
                        : 'linear-gradient(90deg, #7f1d1d 0%, #ef4444 100%)',
                  }}
                />
              </div>
            </div>

            {/* Stamina Bar */}
            <div>
              <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-mono-num text-stone-300 mb-0.5">
                <span className="inline-flex items-center gap-1 font-semibold text-amber-200">
                  <Zap className="w-2.5 h-2.5 text-amber-300" />
                  STAM
                </span>
                <span>
                  {snap.playerStamina}/{snap.playerMaxStamina}
                </span>
              </div>
              <div className="hud-well h-1.5 w-full rounded-xs overflow-hidden">
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${stamPct}%`,
                    background: 'linear-gradient(90deg, #b45309 0%, #f59e0b 70%, #fde047 100%)',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* TOP CENTER: Level Name + Objective + Wave Progress */}
        <div className="hidden md:flex flex-col items-center glass-gold min-w-[270px] max-w-[430px] flex-1 px-4 py-2 rounded-xl text-center">
          <div className="font-display text-xs sm:text-sm font-bold text-amber-200 tracking-wide truncate max-w-full">
            Stage {snap.levelId} · {snap.levelName}
          </div>
          <div className="text-[10px] text-stone-300 truncate max-w-full mt-0.5">
            {snap.levelObjective}
          </div>
          <div className="w-full flex items-center gap-2 mt-1.5">
            <div className="hud-well h-1.5 flex-1 rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-300 rounded-full"
                style={{
                  width: `${wavePct}%`,
                  background: 'linear-gradient(90deg, #d97706 0%, #f59e0b 55%, #fde047 100%)',
                }}
              />
            </div>
            <span className="font-mono-num text-[10px] text-amber-200 shrink-0">
              {foesDefeated}/{snap.totalEnemies}
            </span>
          </div>
        </div>

        {/* TOP RIGHT: Enemy Health + Score + Coins + Pause */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <div className="glass-gold flex items-center gap-2 sm:gap-3 px-2.5 sm:px-3.5 py-2 rounded-xl text-[10px] sm:text-xs">
            <div className="hidden sm:flex flex-col items-end min-w-[54px]">
              <span className="text-[9px] uppercase tracking-wider text-stone-400">Foes HP</span>
              <div className="hud-well w-14 h-1.5 rounded-xs overflow-hidden mt-0.5">
                <div
                  className="h-full transition-all duration-150"
                  style={{
                    width: `${snap.enemiesRemaining > 0 ? enemyHealthPct : 0}%`,
                    background: 'linear-gradient(90deg, #991b1b, #f97316)',
                  }}
                />
              </div>
              <span className="font-mono-num text-[9px] text-red-200 mt-0.5">
                {snap.enemiesRemaining}/{snap.totalEnemies}
              </span>
            </div>
            <span className="hidden sm:inline h-7 w-px bg-amber-300/20" />
            <div className="flex flex-col items-end">
              <span className="text-[9px] uppercase tracking-wider text-stone-400">Score</span>
              <span className="font-mono-num font-bold text-stone-100 leading-tight">{snap.score}</span>
            </div>
            <span className="h-6 w-px bg-amber-300/20" />
            <div className="flex flex-col items-end">
              <span className="text-[9px] uppercase tracking-wider text-stone-400 inline-flex items-center gap-0.5">
                <Coins className="w-3 h-3 text-amber-400" />
                <span className="hidden sm:inline">Gold</span>
              </span>
              <span className="font-mono-num font-bold text-amber-300 leading-tight">{snap.coins}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="btn-slate h-10 w-10 rounded-xl flex items-center justify-center cursor-pointer shrink-0"
          >
            <Pause className="w-4 h-4 text-amber-200" />
          </button>
        </div>
      </div>

      {/* Boss Health Bar (cleanly stacked below top center HUD) */}
      {hasBoss && (
        <div className="pointer-events-none absolute top-[88px] md:top-[84px] left-1/2 -translate-x-1/2 w-[86vw] max-w-md panel-crimson px-3.5 py-2 rounded-xl">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 font-display text-xs sm:text-sm font-bold text-amber-200 truncate">
              <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
              {snap.bossName}
            </span>
            <span className="font-mono-num text-[10px] font-bold tracking-wider uppercase text-red-200 whitespace-nowrap">
              {snap.bossPhase === 3
                ? 'Phase III · Wrath'
                : snap.bossPhase === 2
                  ? 'Phase II · Enraged'
                  : 'Phase I'}
            </span>
          </div>
          <div className="relative hud-well w-full h-3 rounded-xs overflow-hidden border-red-400/35">
            <div
              className="h-full transition-all duration-150"
              style={{
                width: `${bossPct}%`,
                background: 'linear-gradient(90deg, #7f1d1d 0%, #dc2626 58%, #f59e0b 100%)',
              }}
            />
            <div className="absolute inset-y-0 left-1/3 w-px bg-black/55" />
            <div className="absolute inset-y-0 left-2/3 w-px bg-black/55" />
          </div>
          <div className="text-center font-mono-num text-[10px] text-stone-200 mt-0.5">
            {snap.bossHp} / {snap.bossMaxHp}
          </div>
        </div>
      )}

      {/* Hit Streak Callout */}
      {snap.comboCount >= 2 && (
        <div className="pointer-events-none absolute top-20 sm:top-24 right-3 sm:right-4 text-right">
          <div className="font-display text-lg sm:text-2xl font-extrabold text-amber-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] tracking-wide">
            {snap.comboCount}× Streak
          </div>
        </div>
      )}

      {/* Transient Objective / Event Notice */}
      {snap.noticeText && (
        <div
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 glass-gold px-4 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium text-amber-100 whitespace-nowrap max-w-[92vw] truncate ${
            hasBoss ? 'top-[162px] md:top-[158px]' : 'top-[90px] md:top-[88px]'
          }`}
        >
          {snap.noticeText}
        </div>
      )}

      {/* Bow Charge Meter */}
      {snap.isDrawing && (
        <div className="pointer-events-none absolute bottom-[108px] sm:bottom-28 left-1/2 -translate-x-1/2 glass-gold w-48 px-3 py-1.5 rounded-xl">
          <div className="flex justify-between text-[10px] font-mono-num mb-1">
            <span className="font-display tracking-wider uppercase text-amber-200">Bow Charge</span>
            <span className={snap.drawCharge > 0.85 ? 'text-orange-300 font-bold' : 'text-stone-200'}>
              {Math.round(snap.drawCharge * 100)}%
            </span>
          </div>
          <div className="hud-well h-2 w-full rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${snap.drawCharge * 100}%`,
                background:
                  snap.drawCharge > 0.82
                    ? 'linear-gradient(90deg, #f59e0b 0%, #ef4444 100%)'
                    : 'linear-gradient(90deg, #b45309 0%, #fde047 100%)',
              }}
            />
          </div>
        </div>
      )}

      {/* BOTTOM LEFT: Mobile Movement Controls */}
      <div className={`pointer-events-auto absolute bottom-20 left-3 items-center gap-2.5 ${mobileControlsClass}`}>
        <button
          type="button"
          onPointerDown={() => onMobileMove(-1)}
          onPointerUp={() => onMobileMove(0)}
          onPointerLeave={() => onMobileMove(0)}
          onPointerCancel={() => onMobileMove(0)}
          className="btn-slate w-13 h-13 rounded-xl flex items-center justify-center text-stone-100 active:brightness-125"
          aria-label="Move Left"
        >
          <ChevronLeft className="w-7 h-7" />
        </button>
        <button
          type="button"
          onPointerDown={() => onMobileMove(1)}
          onPointerUp={() => onMobileMove(0)}
          onPointerLeave={() => onMobileMove(0)}
          onPointerCancel={() => onMobileMove(0)}
          className="btn-slate w-13 h-13 rounded-xl flex items-center justify-center text-stone-100 active:brightness-125"
          aria-label="Move Right"
        >
          <ChevronRight className="w-7 h-7" />
        </button>
      </div>

      {/* BOTTOM RIGHT: Jump, Shoot & Special Ability Buttons */}
      <div className={`pointer-events-auto absolute bottom-20 right-3 items-end gap-2 ${mobileControlsClass}`}>
        <button
          type="button"
          onClick={onCycleSpecial}
          className="btn-slate h-12 w-12 rounded-xl flex flex-col items-center justify-center text-amber-300 active:brightness-125"
          aria-label="Switch Special Arrow"
        >
          <Sparkles className="w-5 h-5" />
          <span className="text-[8px] font-bold uppercase tracking-wider mt-0.5">Spec</span>
        </button>
        <button
          type="button"
          onPointerDown={onQuickShoot}
          className="btn-brass h-14 w-14 rounded-xl flex flex-col items-center justify-center active:scale-95"
          aria-label="Quick Shoot"
        >
          <Crosshair className="w-6 h-6" />
          <span className="text-[8px] font-extrabold uppercase tracking-wider mt-0.5">Shoot</span>
        </button>
        <button
          type="button"
          onPointerDown={onMobileJump}
          className="btn-slate h-12 w-12 rounded-xl flex flex-col items-center justify-center text-amber-200 active:brightness-125"
          aria-label="Jump"
        >
          <ArrowUp className="w-5 h-5" />
          <span className="text-[8px] font-bold uppercase tracking-wider mt-0.5">Jump</span>
        </button>
      </div>

      {/* BOTTOM CENTER: Collapsible Weapon & Arrow Selection Dock */}
      <div
        className={`pointer-events-auto absolute left-1/2 -translate-x-1/2 bottom-2.5 flex flex-col items-center transition-transform duration-200 ${
          dockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-26px)]'
        }`}
        style={{ maxWidth: 'min(980px, 96vw)' }}
      >
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="glass-gold border-b-0 px-3.5 py-0.5 text-[10px] font-medium text-amber-100 rounded-t-lg flex items-center gap-1 cursor-pointer hover:text-amber-300"
        >
          {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          <span>{dockOpen ? 'Hide Quiver' : 'Show Quiver'}</span>
        </button>

        <div className="glass-gold px-2 py-1.5 sm:px-2.5 sm:py-2 rounded-xl flex flex-col items-center gap-1.5">
          <div className="game-scroll-x flex items-center gap-1 sm:gap-1.5 overflow-x-auto max-w-[92vw]">
            {ARROW_ORDER.map((type, idx) => {
              const spec = ARROW_SPECS[type];
              const isUnlocked = spec.infinite || snap.unlockedArrows.includes(type);
              const count = snap.ammo[type] ?? 0;
              const isSelected = snap.selectedArrow === type;
              const isDisabled = !isUnlocked || (!spec.infinite && count <= 0);
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => onSelectArrow(type)}
                  disabled={isDisabled}
                  title={isUnlocked ? spec.description : `Unlocks after Stage ${spec.unlockLevel} or in Armory`}
                  className={`relative px-2 sm:px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                    isSelected
                      ? 'border-amber-300 bg-gradient-to-b from-amber-500/35 to-orange-700/25 text-amber-100 shadow-[0_0_14px_rgba(245,166,35,0.28)] cursor-pointer'
                      : isDisabled
                        ? 'border-stone-800/80 bg-stone-950/60 text-stone-600 cursor-not-allowed'
                        : 'border-amber-200/20 bg-stone-900/75 text-stone-200 hover:border-amber-300/60 cursor-pointer'
                  }`}
                >
                  {isUnlocked ? getArrowIcon(type) : <Lock className="w-3.5 h-3.5 text-stone-600" />}
                  <span className="text-[11px] sm:text-xs font-semibold">{spec.shortLabel}</span>
                  <span
                    className={`font-mono-num text-[10px] sm:text-[11px] ${
                      isSelected ? 'text-amber-200 font-bold' : 'text-stone-400'
                    }`}
                  >
                    {!isUnlocked ? '—' : spec.infinite ? '∞' : count}
                  </span>
                  <span className="hidden lg:inline-flex items-center justify-center w-4 h-4 rounded bg-black/45 border border-white/10 text-[9px] font-mono-num text-stone-400">
                    {idx + 1}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="hidden sm:flex items-center gap-2 text-[10px] text-stone-400 whitespace-nowrap">
            <span>Hold LMB to draw</span>
            <span aria-hidden="true" className="text-amber-400/45">·</span>
            <span>Move mouse to aim</span>
            <span aria-hidden="true" className="text-amber-400/45">·</span>
            <span>Release to shoot</span>
            <span aria-hidden="true" className="text-amber-400/45">·</span>
            <span>A/D move</span>
            <span aria-hidden="true" className="text-amber-400/45">·</span>
            <span>Space jump</span>
            <span aria-hidden="true" className="text-amber-400/45">·</span>
            <span>Q/E switch</span>
          </div>
        </div>
      </div>
    </div>
  );
};
