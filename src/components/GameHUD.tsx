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
  FastForward,
  Flame,
  Hammer,
  Heart,
  Lock,
  Navigation,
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

const SteeringWheel: React.FC<{ onMove: (dir: number) => void }> = ({ onMove }) => {
  const [angle, setAngle] = useState(0); // -75..75 degrees
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const wheelRef = React.useRef<HTMLDivElement | null>(null);
  const pointerIdRef = React.useRef<number | null>(null);
  const centerRef = React.useRef({ x: 0, y: 0, r: 44 });

  const applyFromPoint = (clientX: number, clientY: number) => {
    const { x: cx, y: cy, r } = centerRef.current;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const maxShift = Math.max(18, r * 0.52);
    const dist = Math.hypot(dx, dy);
    const clampedX = dist > maxShift ? (dx / dist) * maxShift : dx;
    const clampedY = dist > maxShift ? (dy / dist) * maxShift : dy;

    // Horizontal analog steering value in [-1, 1] with tiny neutral deadzone
    const raw = Math.max(-1, Math.min(1, clampedX / maxShift));
    const norm = Math.abs(raw) < 0.12 ? 0 : raw;

    setKnobOffset({ x: clampedX, y: clampedY * 0.35 });
    setAngle(raw * 72);
    onMove(norm);
  };

  const resetWheel = () => {
    pointerIdRef.current = null;
    setActive(false);
    setAngle(0);
    setKnobOffset({ x: 0, y: 0 });
    onMove(0);
  };

  return (
    <div className="flex flex-col items-center gap-1 select-none touch-none">
      <div
        ref={wheelRef}
        role="slider"
        aria-label="Steering wheel movement control"
        aria-valuemin={-100}
        aria-valuemax={100}
        aria-valuenow={Math.round((angle / 72) * 100)}
        tabIndex={0}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.preventDefault();
          const el = wheelRef.current;
          if (!el || pointerIdRef.current !== null) return;
          const rect = el.getBoundingClientRect();
          centerRef.current = {
            x: rect.left + rect.width * 0.5,
            y: rect.top + rect.height * 0.5,
            r: rect.width * 0.5,
          };
          pointerIdRef.current = e.pointerId;
          el.setPointerCapture?.(e.pointerId);
          setActive(true);
          applyFromPoint(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          e.stopPropagation();
          if (pointerIdRef.current !== e.pointerId) return;
          applyFromPoint(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          if (pointerIdRef.current !== e.pointerId) return;
          resetWheel();
        }}
        onPointerCancel={(e) => {
          e.stopPropagation();
          if (pointerIdRef.current !== e.pointerId) return;
          resetWheel();
        }}
        onLostPointerCapture={() => {
          if (pointerIdRef.current !== null) resetWheel();
        }}
        className={`relative w-28 h-28 sm:w-30 sm:h-30 rounded-full flex items-center justify-center touch-none cursor-grab active:cursor-grabbing transition-shadow ${
          active
            ? 'shadow-[0_0_26px_rgba(245,166,35,0.45),inset_0_0_18px_rgba(0,0,0,0.85)]'
            : 'shadow-[0_6px_18px_rgba(0,0,0,0.7),inset_0_0_16px_rgba(0,0,0,0.8)]'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(36,28,20,0.86) 0%, rgba(16,12,9,0.92) 62%, rgba(10,8,6,0.96) 100%)',
          border: active ? '2px solid rgba(252,211,77,0.9)' : '2px solid rgba(245,190,82,0.52)',
        }}
      >
        {/* Left & Right glowing directional indicators */}
        <ChevronLeft
          className={`absolute left-1.5 w-4 h-4 pointer-events-none transition-all ${
            angle < -12 ? 'text-amber-300 scale-110 drop-shadow-[0_0_6px_rgba(251,191,36,0.9)]' : 'text-amber-200/40'
          }`}
        />
        <ChevronRight
          className={`absolute right-1.5 w-4 h-4 pointer-events-none transition-all ${
            angle > 12 ? 'text-amber-300 scale-110 drop-shadow-[0_0_6px_rgba(251,191,36,0.9)]' : 'text-amber-200/40'
          }`}
        />

        {/* Rotating Steering Wheel Ring + Spokes */}
        <div
          className="relative w-[82px] h-[82px] rounded-full border-[5px] border-amber-400/80 flex items-center justify-center pointer-events-none"
          style={{
            transform: `rotate(${angle}deg)`,
            transition: active ? 'none' : 'transform 160ms ease-out',
            boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.85), 0 0 8px rgba(245,158,11,0.35)',
          }}
        >
          {/* Top grip marker */}
          <span className="absolute -top-[5px] w-3 h-[5px] rounded-full bg-orange-400 shadow-[0_0_6px_rgba(251,146,60,0.9)]" />
          {/* Three steering wheel spokes */}
          <span className="absolute w-full h-[5px] bg-gradient-to-r from-amber-700 via-amber-300 to-amber-700 rounded-full" />
          <span className="absolute top-1/2 left-1/2 -translate-x-1/2 w-[5px] h-1/2 bg-gradient-to-b from-amber-300 to-amber-700 rounded-full" />
          {/* Outer grip notches */}
          <span className="absolute -left-[5px] w-[5px] h-4 rounded-full bg-stone-900 border border-amber-300/60" />
          <span className="absolute -right-[5px] w-[5px] h-4 rounded-full bg-stone-900 border border-amber-300/60" />
        </div>

        {/* Center Draggable Gold Hub Knob */}
        <div
          className="absolute w-10 h-10 rounded-full border-2 border-amber-200 flex items-center justify-center pointer-events-none"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            transition: active ? 'none' : 'transform 160ms ease-out',
            background: 'radial-gradient(circle at 35% 30%, #fde68a 0%, #d97706 58%, #78350f 100%)',
            boxShadow: '0 3px 10px rgba(0,0,0,0.8), 0 0 10px rgba(245,158,11,0.45)',
          }}
        >
          <span className="w-3.5 h-3.5 rounded-full bg-stone-950/75 border border-amber-200/70" />
        </div>
      </div>
      <span className="text-[9px] font-display font-bold tracking-[0.2em] uppercase text-amber-200/80 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] pointer-events-none">
        Steer
      </span>
    </div>
  );
};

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
    case ArrowType.DOUBLE:
      return <Crosshair className="w-4 h-4 text-amber-200" />;
    case ArrowType.TRIPLE:
      return <Sparkles className="w-4 h-4 text-amber-300" />;
    case ArrowType.FIVE_SPREAD:
      return <Crown className="w-4 h-4 text-rose-300" />;
    case ArrowType.RAPID:
      return <FastForward className="w-4 h-4 text-yellow-300" />;
    case ArrowType.PIERCING:
      return <Navigation className="w-4 h-4 text-sky-400 rotate-45" />;
    case ArrowType.HOMING:
      return <Sparkles className="w-4 h-4 text-fuchsia-300" />;
    case ArrowType.EMPEROR:
      return <Crown className="w-4 h-4 text-amber-300 drop-shadow-[0_0_6px_rgba(255,215,0,0.8)]" />;
    case ArrowType.NORMAL:
    default:
      return <Target className="w-4 h-4 text-stone-200" />;
  }
}

const ARROW_HOTKEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'B', 'N'];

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
  const bosses = snap.bosses ?? [];
  const hasBoss = bosses.length > 0;
  const hasDualBoss = bosses.length > 1;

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
          key={`hit-${snap.hitFlashKey}`}
          className="hit-vignette pointer-events-none absolute inset-0"
          style={{
            boxShadow: 'inset 0 0 120px 36px rgba(214, 42, 32, 0.88)',
          }}
        />
      )}

      {/* Critical hit / slow-mo golden pulse */}
      {snap.critFlashKey > 0 && (
        <div
          key={`crit-${snap.critFlashKey}`}
          className="crit-vignette pointer-events-none absolute inset-0"
          style={{
            boxShadow: 'inset 0 0 110px 28px rgba(250, 204, 21, 0.65)',
          }}
        />
      )}

      {/* Apocalypse lightning sky flash */}
      {snap.lightningFlashKey > 0 && (
        <div
          key={`bolt-${snap.lightningFlashKey}`}
          className="lightning-flash pointer-events-none absolute inset-0"
          style={{
            background: 'radial-gradient(circle at 50% 18%, rgba(216, 180, 254, 0.48), rgba(14, 165, 233, 0.08) 65%, transparent 100%)',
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
            <div className="text-[10px] font-semibold tracking-wide text-stone-100 text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] whitespace-nowrap mb-0.5 inline-flex items-center gap-0.5">
              {tag.shielded && <Shield className="w-2.5 h-2.5 text-fuchsia-300" />}
              <span>{tag.name}</span>
            </div>
            <div className="hud-well w-16 h-1.5 rounded-xs overflow-hidden">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${pct}%`,
                  background: tag.shielded
                    ? 'linear-gradient(90deg, #9333ea, #e879f9)'
                    : tag.shocked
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
        <div className="hidden md:flex flex-col items-center glass-gold min-w-[270px] max-w-[440px] flex-1 px-4 py-2 rounded-xl text-center">
          <div className="flex items-center justify-center gap-2 max-w-full">
            <span className="font-display text-xs sm:text-sm font-bold text-amber-200 tracking-wide truncate">
              Stage {snap.levelId} · {snap.levelName}
            </span>
            {snap.totalWaves > 1 && (
              <span className="font-mono-num text-[10px] font-bold uppercase tracking-wider text-orange-300 bg-orange-950/65 border border-orange-400/35 px-1.5 py-0.5 rounded shrink-0">
                Wave {snap.currentWave}/{snap.totalWaves}
              </span>
            )}
          </div>
          <div className="text-[10px] text-stone-300 truncate max-w-full mt-0.5">
            {snap.waveLabel ?? snap.levelObjective}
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

      {/* Mobile Compact Wave & Stage Pill */}
      {snap.totalWaves > 1 && (
        <div className="pointer-events-none md:hidden absolute top-[72px] left-2.5 glass-gold px-2.5 py-0.5 rounded-full flex items-center gap-1.5 text-[10px] font-mono-num">
          <span className="text-amber-200 font-bold">S{snap.levelId}</span>
          <span className="text-amber-300/40">·</span>
          <span className="text-orange-300 font-bold uppercase tracking-wider">
            Wave {snap.currentWave}/{snap.totalWaves}
          </span>
        </div>
      )}

      {/* Boss Health Bar(s) — supports Twin Titans on Level 18 */}
      {hasBoss && (
        <div
          className={`pointer-events-none absolute top-[94px] md:top-[84px] left-1/2 -translate-x-1/2 grid gap-2 ${
            hasDualBoss
              ? 'w-[94vw] max-w-4xl grid-cols-1 sm:grid-cols-2'
              : 'w-[88vw] max-w-md grid-cols-1'
          }`}
        >
          {bosses.map((boss) => {
            const pct = Math.max(0, Math.min(100, (boss.hp / Math.max(1, boss.maxHp)) * 100));
            const v = boss.variant;
            const panelStyle =
              v === 'ultimate_emperor'
                ? 'border border-amber-300/80 bg-stone-950/92 shadow-[0_0_28px_rgba(255,215,0,0.3)]'
                : v === 'apocalypse'
                  ? 'border border-fuchsia-400/65 bg-stone-950/90 shadow-[0_0_28px_rgba(192,132,252,0.32)]'
                  : v === 'ice_dragon'
                    ? 'border border-sky-300/70 bg-slate-950/90 shadow-[0_0_24px_rgba(56,189,248,0.28)]'
                    : v === 'combat_robot'
                      ? 'border border-cyan-400/70 bg-slate-950/90 shadow-[0_0_24px_rgba(34,211,238,0.28)]'
                      : v === 'undead_king'
                        ? 'border border-emerald-400/65 bg-stone-950/90 shadow-[0_0_24px_rgba(74,222,128,0.26)]'
                        : v === 'guardian_king'
                          ? 'border border-teal-300/65 bg-slate-950/90 shadow-[0_0_24px_rgba(45,212,191,0.26)]'
                          : v === 'sky_emperor'
                            ? 'border border-indigo-300/70 bg-slate-950/90 shadow-[0_0_24px_rgba(129,140,248,0.3)]'
                            : 'panel-crimson';
            const crownColor =
              v === 'ultimate_emperor'
                ? 'text-amber-300'
                : v === 'apocalypse'
                  ? 'text-fuchsia-400'
                  : v === 'ice_dragon'
                    ? 'text-sky-300'
                    : v === 'combat_robot'
                      ? 'text-cyan-300'
                      : v === 'undead_king'
                        ? 'text-emerald-400'
                        : v === 'guardian_king'
                          ? 'text-teal-300'
                          : v === 'sky_emperor'
                            ? 'text-indigo-300'
                            : 'text-amber-400';
            const barGrad = boss.invulnerable
              ? 'linear-gradient(90deg, #b45309 0%, #fde047 100%)'
              : v === 'ultimate_emperor'
                ? boss.phase >= 4
                  ? 'linear-gradient(90deg, #7f1d1d 0%, #f59e0b 48%, #fef08a 100%)'
                  : 'linear-gradient(90deg, #451a03 0%, #d97706 55%, #fde047 100%)'
                : v === 'apocalypse'
                  ? boss.phase >= 3
                    ? 'linear-gradient(90deg, #7e22ce 0%, #db2777 55%, #f97316 100%)'
                    : 'linear-gradient(90deg, #581c87 0%, #c084fc 55%, #ef4444 100%)'
                  : v === 'ice_dragon'
                    ? 'linear-gradient(90deg, #0369a1 0%, #38bdf8 58%, #e0f2fe 100%)'
                    : v === 'combat_robot'
                      ? 'linear-gradient(90deg, #0e7490 0%, #22d3ee 58%, #fb7185 100%)'
                      : v === 'undead_king'
                        ? 'linear-gradient(90deg, #14532d 0%, #22c55e 58%, #bef264 100%)'
                        : v === 'guardian_king'
                          ? 'linear-gradient(90deg, #115e59 0%, #14b8a6 58%, #fde047 100%)'
                          : v === 'sky_emperor'
                            ? 'linear-gradient(90deg, #312e81 0%, #6366f1 55%, #38bdf8 100%)'
                            : 'linear-gradient(90deg, #7f1d1d 0%, #dc2626 58%, #f59e0b 100%)';
            const phaseLabel =
              boss.phase === 4
                ? 'Phase IV · Emperor'
                : boss.phase === 3
                  ? 'Phase III · Wrath'
                  : boss.phase === 2
                    ? 'Phase II · Enraged'
                    : 'Phase I';
            const isFourPhase = v === 'ultimate_emperor';

            return (
              <div
                key={boss.id}
                className={`px-3.5 py-2 rounded-xl ${panelStyle}`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="inline-flex items-center gap-1.5 font-display text-xs sm:text-sm font-bold text-amber-200 truncate">
                    <Crown className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${crownColor}`} />
                    <span className="truncate">{boss.name}</span>
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(boss.invulnerable || boss.shieldActive) && (
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono-num text-[9px] font-bold uppercase tracking-wider border ${
                          boss.invulnerable
                            ? 'bg-amber-500/25 border-amber-300 text-amber-200'
                            : 'bg-fuchsia-500/25 border-fuchsia-300 text-fuchsia-200'
                        }`}
                      >
                        <Shield className="w-2.5 h-2.5" />
                        {boss.invulnerable ? 'Immune' : 'Shield'}
                      </span>
                    )}
                    <span className="font-mono-num text-[10px] font-bold tracking-wider uppercase text-red-200 whitespace-nowrap">
                      {phaseLabel}
                    </span>
                  </div>
                </div>
                <div className="relative hud-well w-full h-3 rounded-xs overflow-hidden border-red-400/35">
                  <div
                    className="h-full transition-all duration-150"
                    style={{ width: `${pct}%`, background: barGrad }}
                  />
                  {isFourPhase ? (
                    <>
                      <div className="absolute inset-y-0 left-1/4 w-px bg-black/55" />
                      <div className="absolute inset-y-0 left-1/2 w-px bg-black/55" />
                      <div className="absolute inset-y-0 left-3/4 w-px bg-black/55" />
                    </>
                  ) : (
                    <>
                      <div className="absolute inset-y-0 left-1/3 w-px bg-black/55" />
                      <div className="absolute inset-y-0 left-2/3 w-px bg-black/55" />
                    </>
                  )}
                </div>
                <div className="text-center font-mono-num text-[10px] text-stone-200 mt-0.5">
                  {boss.hp} / {boss.maxHp}
                </div>
              </div>
            );
          })}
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
            hasDualBoss
              ? 'top-[244px] sm:top-[164px]'
              : hasBoss
                ? 'top-[168px] md:top-[158px]'
                : snap.totalWaves > 1
                  ? 'top-[102px] md:top-[88px]'
                  : 'top-[90px] md:top-[88px]'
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

      {/* BOTTOM LEFT: Round Steering Wheel Movement Control */}
      <div className={`pointer-events-auto absolute bottom-20 left-3 items-center ${mobileControlsClass}`}>
        <SteeringWheel onMove={onMobileMove} />
      </div>

      {/* BOTTOM RIGHT: Jump, Shoot & Special Ability Buttons */}
      <div
        className={`pointer-events-auto absolute bottom-20 right-3 items-end gap-2 touch-none ${mobileControlsClass}`}
        onPointerDown={(e) => e.stopPropagation()}
        onPointerMove={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onCycleSpecial}
          className="btn-slate h-12 w-12 rounded-xl flex flex-col items-center justify-center text-amber-300 active:brightness-125 touch-none"
          aria-label="Switch Special Arrow"
        >
          <Sparkles className="w-5 h-5" />
          <span className="text-[8px] font-bold uppercase tracking-wider mt-0.5">Spec</span>
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onQuickShoot();
          }}
          className="btn-brass h-14 w-14 rounded-xl flex flex-col items-center justify-center active:scale-95 touch-none"
          aria-label="Quick Shoot"
        >
          <Crosshair className="w-6 h-6" />
          <span className="text-[8px] font-extrabold uppercase tracking-wider mt-0.5">Shoot</span>
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onMobileJump();
          }}
          className="btn-slate h-12 w-12 rounded-xl flex flex-col items-center justify-center text-amber-200 active:brightness-125 touch-none"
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
                    {ARROW_HOTKEYS[idx] ?? ''}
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
