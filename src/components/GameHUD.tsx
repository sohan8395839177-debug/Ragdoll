import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Axe,
  Bomb,
  ChevronDown,
  ChevronUp,
  Coins,
  Crosshair,
  Crown,
  Droplets,
  FastForward,
  Flame,
  Gem,
  Hammer,
  Heart,
  Lock,
  Navigation,
  Palette,
  Pause,
  Shield,
  Skull,
  Snowflake,
  Sparkles,
  Sword,
  Target,
  Waves,
  Wind,
  Orbit,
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
  onMobileDown: (active: boolean) => void;
  onMobileJump: () => void;
  onQuickShoot: () => void;
  onCycleSpecial: () => void;
  onTriggerUltimate: () => void;
}

interface SteeringWheelProps {
  onMove: (dir: number) => void;
  onJump: () => void;
  onDownChange: (active: boolean) => void;
}

const SteeringWheel: React.FC<SteeringWheelProps> = ({ onMove, onJump, onDownChange }) => {
  const [angle, setAngle] = useState(0);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const [upActive, setUpActive] = useState(false);
  const [downActive, setDownActive] = useState(false);
  const [leftActive, setLeftActive] = useState(false);
  const [rightActive, setRightActive] = useState(false);
  const wheelRef = React.useRef<HTMLDivElement | null>(null);
  const pointerIdRef = React.useRef<number | null>(null);
  const centerRef = React.useRef({ x: 0, y: 0, r: 64 });
  const jumpLatchedRef = React.useRef(false);
  const downRef = React.useRef(false);
  const onMoveRef = React.useRef(onMove);
  const onDownRef = React.useRef(onDownChange);
  const onJumpRef = React.useRef(onJump);

  onMoveRef.current = onMove;
  onDownRef.current = onDownChange;
  onJumpRef.current = onJump;

  React.useEffect(() => {
    return () => {
      onMoveRef.current(0);
      if (downRef.current) {
        downRef.current = false;
        onDownRef.current(false);
      }
    };
  }, []);

  const setDown = (next: boolean) => {
    if (downRef.current === next) return;
    downRef.current = next;
    setDownActive(next);
    onDownRef.current(next);
  };

  const applyFromPoint = (clientX: number, clientY: number) => {
    const { x: cx, y: cy, r } = centerRef.current;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const maxShift = Math.max(22, r * 0.48);
    const dist = Math.hypot(dx, dy);
    const clampedX = dist > maxShift ? (dx / dist) * maxShift : dx;
    const clampedY = dist > maxShift ? (dy / dist) * maxShift : dy;

    const rawX = Math.max(-1, Math.min(1, clampedX / maxShift));
    const rawY = Math.max(-1, Math.min(1, clampedY / maxShift));
    const pureVertical = Math.abs(rawY) > 0.85 && Math.abs(rawX) < 0.38;
    const normX = pureVertical || Math.abs(rawX) < 0.14 ? 0 : rawX;

    // Top green zone: tap or push UP to trigger Jump (latched until returned near center)
    const isUpZone = rawY < -0.46;
    if (isUpZone) {
      setUpActive(true);
      if (!jumpLatchedRef.current) {
        jumpLatchedRef.current = true;
        onJumpRef.current();
      }
    } else if (rawY > -0.26) {
      setUpActive(false);
      jumpLatchedRef.current = false;
    }

    // Bottom blue zone: tap-hold or push DOWN to crouch / fast-drop
    const isDownZone = rawY > 0.42;
    setDown(isDownZone);

    // Left / Right zones: BACK & FWD steering indicators
    setLeftActive(normX < -0.14);
    setRightActive(normX > 0.14);

    setKnobOffset({ x: clampedX, y: clampedY });
    setAngle(rawX * 64);
    onMoveRef.current(normX);
  };

  const resetWheel = () => {
    pointerIdRef.current = null;
    jumpLatchedRef.current = false;
    setActive(false);
    setUpActive(false);
    setDown(false);
    setLeftActive(false);
    setRightActive(false);
    setAngle(0);
    setKnobOffset({ x: 0, y: 0 });
    onMoveRef.current(0);
  };

  return (
    <div className="relative flex flex-col items-center select-none touch-none">
      <div
        ref={wheelRef}
        role="application"
        aria-label="4-way movement wheel with jump, down, back, and forward buttons"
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
        className={`relative w-[132px] h-[132px] sm:w-[138px] sm:h-[138px] rounded-full flex items-center justify-center touch-none cursor-grab active:cursor-grabbing transition-shadow backdrop-blur-md ${
          upActive
            ? 'shadow-[0_0_28px_rgba(34,197,94,0.65),inset_0_0_20px_rgba(0,0,0,0.8)]'
            : downActive
              ? 'shadow-[0_0_28px_rgba(56,189,248,0.68),inset_0_0_20px_rgba(0,0,0,0.8)]'
              : leftActive
                ? 'shadow-[0_0_28px_rgba(245,196,81,0.65),inset_0_0_20px_rgba(0,0,0,0.8)]'
                : rightActive
                  ? 'shadow-[0_0_28px_rgba(251,146,60,0.65),inset_0_0_20px_rgba(0,0,0,0.8)]'
                  : active
                    ? 'shadow-[0_0_26px_rgba(245,196,81,0.52),inset_0_0_20px_rgba(0,0,0,0.8)]'
                    : 'shadow-[0_10px_26px_rgba(0,0,0,0.75),inset_0_0_16px_rgba(0,0,0,0.75)]'
        }`}
        style={{
          background:
            'radial-gradient(circle at 42% 30%, rgba(30,41,59,0.88) 0%, rgba(15,23,42,0.92) 64%, rgba(6,9,16,0.96) 100%)',
          border: upActive
            ? '2.5px solid #4ADE80'
            : downActive
              ? '2.5px solid #38BDF8'
              : leftActive
                ? '2.5px solid #FCD34D'
                : rightActive
                  ? '2.5px solid #FB923C'
                  : active
                    ? '2.5px solid #F5C451'
                    : '2px solid rgba(245,196,81,0.58)',
        }}
      >
        {/* TOP GREEN ARROW: Integrated JUMP zone */}
        <div
          className={`pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center justify-center w-10 h-6 rounded-full border transition-all duration-100 ${
            upActive
              ? 'bg-emerald-400 border-emerald-100 text-[#052E16] scale-110 shadow-[0_0_14px_rgba(74,222,128,0.95)]'
              : 'bg-emerald-500/25 border-emerald-400/75 text-emerald-300 shadow-[0_0_8px_rgba(34,197,94,0.35)]'
          }`}
        >
          <ArrowUp className="w-3.5 h-3.5 stroke-[3]" />
          <span className="text-[6px] font-display font-bold uppercase leading-none tracking-wider -mt-0.5">
            Jump
          </span>
        </div>

        {/* BOTTOM BLUE ARROW: Integrated DOWN / Crouch mode zone */}
        <div
          className={`pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center justify-center w-10 h-6 rounded-full border transition-all duration-100 ${
            downActive
              ? 'bg-sky-400 border-sky-100 text-[#082F49] scale-110 shadow-[0_0_14px_rgba(56,189,248,0.95)]'
              : 'bg-sky-500/25 border-sky-400/75 text-sky-300 shadow-[0_0_8px_rgba(56,189,248,0.35)]'
          }`}
        >
          <span className="text-[6px] font-display font-bold uppercase leading-none tracking-wider -mb-0.5">
            Down
          </span>
          <ArrowDown className="w-3.5 h-3.5 stroke-[3]" />
        </div>

        {/* LEFT AMBER ARROW: Integrated BACK button */}
        <div
          className={`pointer-events-none absolute left-1 top-1/2 -translate-y-1/2 z-10 flex flex-col items-center justify-center w-8 h-7 rounded-full border transition-all duration-100 ${
            leftActive
              ? 'bg-amber-400 border-amber-100 text-[#451A03] scale-110 shadow-[0_0_14px_rgba(251,191,36,0.95)]'
              : 'bg-amber-500/22 border-amber-400/75 text-amber-200 shadow-[0_0_8px_rgba(245,196,81,0.32)]'
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5 stroke-[3]" />
          <span className="text-[5.5px] font-display font-bold uppercase leading-none tracking-wider -mt-0.5">
            Back
          </span>
        </div>

        {/* RIGHT ORANGE ARROW: Integrated FWD (straight) button */}
        <div
          className={`pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 z-10 flex flex-col items-center justify-center w-8 h-7 rounded-full border transition-all duration-100 ${
            rightActive
              ? 'bg-orange-400 border-orange-100 text-[#431407] scale-110 shadow-[0_0_14px_rgba(251,146,60,0.95)]'
              : 'bg-orange-500/22 border-orange-400/75 text-orange-200 shadow-[0_0_8px_rgba(251,146,60,0.32)]'
          }`}
        >
          <ArrowRight className="w-3.5 h-3.5 stroke-[3]" />
          <span className="text-[5.5px] font-display font-bold uppercase leading-none tracking-wider -mt-0.5">
            Fwd
          </span>
        </div>

        {/* Rotating Machined Gold & Chrome Inner Wheel */}
        <div
          className="relative w-[68px] h-[68px] sm:w-[72px] sm:h-[72px] rounded-full border-[4px] border-[#F5C451]/75 flex items-center justify-center pointer-events-none"
          style={{
            transform: `rotate(${angle}deg)`,
            transition: active ? 'none' : 'transform 160ms ease-out',
            boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.85), 0 0 10px rgba(245,196,81,0.25)',
          }}
        >
          <span className="absolute -top-[4px] w-3 h-[4px] rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(74,222,128,0.9)]" />
          <span className="absolute -bottom-[4px] w-3 h-[4px] rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.9)]" />
          <span className="absolute w-full h-[4px] bg-gradient-to-r from-[#92400E] via-[#FFE07D] to-[#92400E] rounded-full" />
          <span className="absolute top-1/2 left-1/2 -translate-x-1/2 w-[4px] h-1/2 bg-gradient-to-b from-[#FFE07D] to-[#92400E] rounded-full" />
          <span className="absolute -left-[4px] w-[4px] h-3 rounded-full bg-amber-300 shadow-[0_0_6px_rgba(251,191,36,0.8)]" />
          <span className="absolute -right-[4px] w-[4px] h-3 rounded-full bg-orange-400 shadow-[0_0_6px_rgba(251,146,60,0.8)]" />
        </div>

        {/* Center Draggable Ember-Gold Hub */}
        <div
          className="absolute w-9 h-9 rounded-full border-2 flex items-center justify-center pointer-events-none"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            transition: active ? 'none' : 'transform 140ms ease-out',
            borderColor: upActive
              ? '#BBF7D0'
              : downActive
                ? '#BAE6FD'
                : leftActive
                  ? '#FEF08A'
                  : rightActive
                    ? '#FED7AA'
                    : '#FFF2BE',
            background: upActive
              ? 'radial-gradient(circle at 35% 28%, #DCFCE7 0%, #22C55E 56%, #15803D 100%)'
              : downActive
                ? 'radial-gradient(circle at 35% 28%, #E0F2FE 0%, #0EA5E9 56%, #0369A1 100%)'
                : leftActive
                  ? 'radial-gradient(circle at 35% 28%, #FEF9C3 0%, #F59E0B 56%, #B45309 100%)'
                  : rightActive
                    ? 'radial-gradient(circle at 35% 28%, #FFEDD5 0%, #F97316 56%, #C2410C 100%)'
                    : 'radial-gradient(circle at 35% 28%, #FFF2BE 0%, #F5A623 52%, #B45309 100%)',
            boxShadow: upActive
              ? '0 4px 12px rgba(0,0,0,0.8), 0 0 16px rgba(74,222,128,0.65)'
              : downActive
                ? '0 4px 12px rgba(0,0,0,0.8), 0 0 16px rgba(56,189,248,0.65)'
                : leftActive
                  ? '0 4px 12px rgba(0,0,0,0.8), 0 0 16px rgba(251,191,36,0.65)'
                  : rightActive
                    ? '0 4px 12px rgba(0,0,0,0.8), 0 0 16px rgba(251,146,60,0.65)'
                    : '0 4px 12px rgba(0,0,0,0.8), 0 0 14px rgba(245,166,35,0.55)',
          }}
        >
          <span className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-slate-950/85 border border-white/40" />
        </div>
      </div>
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
      return <Hammer className="w-4 h-4 text-slate-300" />;
    case ArrowType.DOUBLE:
      return <Crosshair className="w-4 h-4 text-amber-300" />;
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
      return <Crown className="w-4 h-4 text-[#FFE07D] drop-shadow-[0_0_6px_rgba(245,196,81,0.85)]" />;
    case ArrowType.RAINBOW:
      return <Palette className="w-4 h-4 text-pink-300 drop-shadow-[0_0_6px_rgba(244,114,182,0.85)]" />;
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
      return <Flame className="w-4 h-4 text-rose-400 drop-shadow-[0_0_6px_rgba(251,113,133,0.9)]" />;
    case ArrowType.LASER:
      return <Zap className="w-4 h-4 text-cyan-300 drop-shadow-[0_0_6px_rgba(34,211,238,0.9)]" />;
    case ArrowType.SHADOW:
      return <Skull className="w-4 h-4 text-purple-300 drop-shadow-[0_0_6px_rgba(192,132,252,0.9)]" />;
    case ArrowType.COSMIC:
      return <Sparkles className="w-4 h-4 text-sky-300 drop-shadow-[0_0_6px_rgba(56,189,248,0.9)]" />;
    case ArrowType.GOD:
      return <Crown className="w-4 h-4 text-yellow-200 drop-shadow-[0_0_8px_rgba(255,224,125,0.95)]" />;
    case ArrowType.SNIPER:
      return <Crosshair className="w-4 h-4 text-rose-300 drop-shadow-[0_0_6px_rgba(251,113,133,0.9)]" />;
    case ArrowType.ROCKET:
      return <Bomb className="w-4 h-4 text-orange-300 drop-shadow-[0_0_6px_rgba(251,146,60,0.9)]" />;
    case ArrowType.ACID:
      return <Skull className="w-4 h-4 text-lime-300 drop-shadow-[0_0_6px_rgba(163,230,53,0.9)]" />;
    case ArrowType.THUNDER:
      return <Zap className="w-4 h-4 text-yellow-200 drop-shadow-[0_0_7px_rgba(253,224,71,0.95)]" />;
    case ArrowType.GOLDEN_DRAGON:
      return <Crown className="w-4 h-4 text-amber-200 drop-shadow-[0_0_9px_rgba(255,215,0,0.95)]" />;
    case ArrowType.PLASMA:
      return <Zap className="w-4 h-4 text-cyan-300 drop-shadow-[0_0_8px_rgba(6,182,212,0.95)]" />;
    case ArrowType.HELLFIRE:
      return <Flame className="w-4 h-4 text-orange-400 drop-shadow-[0_0_8px_rgba(255,69,0,0.95)]" />;
    case ArrowType.CURSED:
      return <Skull className="w-4 h-4 text-fuchsia-300 drop-shadow-[0_0_8px_rgba(192,38,211,0.95)]" />;
    case ArrowType.DIVINE_LASER:
      return <Sparkles className="w-4 h-4 text-yellow-200 drop-shadow-[0_0_9px_rgba(254,240,138,0.95)]" />;
    case ArrowType.ULTIMATE_DRAGON:
      return <Crown className="w-4 h-4 text-amber-100 drop-shadow-[0_0_10px_rgba(255,140,0,0.95)]" />;
    case ArrowType.WIND_BLADE:
      return <Wind className="w-4 h-4 text-sky-200 drop-shadow-[0_0_8px_rgba(186,230,253,0.9)]" />;
    case ArrowType.MAGMA:
      return <Flame className="w-4 h-4 text-orange-500 drop-shadow-[0_0_9px_rgba(249,115,22,0.95)]" />;
    case ArrowType.GLACIER:
      return <Snowflake className="w-4 h-4 text-cyan-100 drop-shadow-[0_0_9px_rgba(125,211,252,0.95)]" />;
    case ArrowType.SOUL_REAPER:
      return <Skull className="w-4 h-4 text-violet-300 drop-shadow-[0_0_9px_rgba(139,92,246,0.95)]" />;
    case ArrowType.SANDSTORM:
      return <Wind className="w-4 h-4 text-amber-300 drop-shadow-[0_0_8px_rgba(245,158,11,0.9)]" />;
    case ArrowType.AQUA_TRIDENT:
      return <Waves className="w-4 h-4 text-cyan-300 drop-shadow-[0_0_9px_rgba(6,182,212,0.95)]" />;
    case ArrowType.BLACK_HOLE:
      return <Orbit className="w-4 h-4 text-purple-300 drop-shadow-[0_0_10px_rgba(126,34,206,0.95)]" />;
    case ArrowType.INFINITY_GOD:
      return <Sparkles className="w-4 h-4 text-yellow-100 drop-shadow-[0_0_12px_rgba(253,224,71,0.98)]" />;
    case ArrowType.NORMAL:
    default:
      return <Target className="w-4 h-4 text-slate-200" />;
  }
}

const ARROW_HOTKEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'B', 'N'];

export const GameHUD: React.FC<GameHUDProps> = ({
  snap,
  onSelectArrow,
  onPause,
  onMobileMove,
  onMobileDown,
  onMobileJump,
  onQuickShoot,
  onCycleSpecial,
  onTriggerUltimate,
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

  const btnScale = snap.mobileButtonScale ?? 1.0;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {/* Screen hit flash vignette */}
      {snap.hitFlashKey > 0 && (
        <div
          key={`hit-${snap.hitFlashKey}`}
          className="hit-vignette pointer-events-none absolute inset-0"
          style={{ boxShadow: 'inset 0 0 130px 42px rgba(239, 68, 68, 0.88)' }}
        />
      )}

      {/* Critical hit / slow-mo golden pulse */}
      {snap.critFlashKey > 0 && (
        <div
          key={`crit-${snap.critFlashKey}`}
          className="crit-vignette pointer-events-none absolute inset-0"
          style={{ boxShadow: 'inset 0 0 110px 30px rgba(245, 196, 81, 0.72)' }}
        />
      )}

      {/* Apocalypse lightning sky flash */}
      {snap.lightningFlashKey > 0 && (
        <div
          key={`bolt-${snap.lightningFlashKey}`}
          className="lightning-flash pointer-events-none absolute inset-0"
          style={{
            background: 'radial-gradient(circle at 50% 18%, rgba(216, 180, 254, 0.5), rgba(56, 189, 248, 0.12) 65%, transparent 100%)',
          }}
        />
      )}

      {/* Subtle Biome Weather Overlays (Snowstorm, Sandstorm, Underwater, Multiverse) */}
      {snap.weatherOverlay === 'snowstorm' && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 42%, rgba(226,242,255,0.28) 100%), linear-gradient(180deg, rgba(240,249,255,0.16) 0%, transparent 45%, rgba(224,242,254,0.18) 100%)',
          }}
        />
      )}
      {snap.weatherOverlay === 'sandstorm' && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 38%, rgba(217,119,6,0.28) 100%), linear-gradient(90deg, rgba(245,158,11,0.18) 0%, rgba(251,191,36,0.06) 50%, rgba(180,83,9,0.18) 100%)',
          }}
        />
      )}
      {snap.weatherOverlay === 'underwater' && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(6,182,212,0.08) 40%, rgba(8,51,68,0.42) 100%), linear-gradient(180deg, rgba(34,211,238,0.16) 0%, transparent 40%, rgba(12,74,110,0.28) 100%)',
          }}
        />
      )}
      {snap.weatherOverlay === 'multiverse' && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 48%, rgba(147,51,234,0.26) 85%, rgba(6,182,212,0.22) 100%)',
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
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full transition-opacity duration-200"
            style={{ left: `${tag.x}%`, top: `${tag.y}%`, opacity: tag.stealthed ? 0.28 : 1 }}
          >
            <div className="text-[10px] font-bold tracking-wide text-white text-center drop-shadow-[0_1px_3px_rgba(0,0,0,0.98)] whitespace-nowrap mb-0.5 inline-flex items-center gap-0.5">
              {tag.shielded && <Shield className="w-2.5 h-2.5 text-fuchsia-300" />}
              {tag.role === 'healer' && <span className="text-emerald-300 font-black">+</span>}
              {tag.role === 'protector' && <span className="text-sky-300 font-black">◆</span>}
              <span>{tag.name}</span>
            </div>
            <div className="game-well w-16 h-1.5 rounded-xs overflow-hidden">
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
                            : 'linear-gradient(90deg, #b91c1c, #ef4444)',
                }}
              />
            </div>
          </div>
        );
      })}

      {/* Floating damage numbers */}
      {snap.showDamageNumbers &&
        snap.floatingDamages.map((fd) => (
          <div
            key={fd.id}
            className="damage-pop pointer-events-none absolute flex flex-col items-center whitespace-nowrap"
            style={{ left: `${fd.x}%`, top: `${fd.y}%`, color: fd.color }}
          >
            {fd.label && (
              <span className="font-display text-[10px] font-bold tracking-[0.16em] uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.98)]">
                {fd.label}
              </span>
            )}
            <span
              className={`font-mono-num font-bold drop-shadow-[0_2px_6px_rgba(0,0,0,0.98)] ${
                fd.isCrit ? 'text-2xl' : 'text-lg'
              }`}
            >
              {fd.text}
            </span>
          </div>
        ))}

      {/* ===== TOP BAR ===== */}
      <div className="absolute top-0 left-0 right-0 flex items-start justify-between gap-1.5 lg:gap-3 p-1.5 lg:p-3.5">
        {/* TOP LEFT: Player Portrait + Vibrant Emerald HP + Electric Cyan Stamina */}
        <div className="pointer-events-auto game-glass clip-game-sm flex items-center gap-1.5 lg:gap-2.5 px-1.5 py-1 lg:px-2.5 lg:py-2 min-w-[136px] sm:min-w-[168px] lg:min-w-[272px]">
          <div className="relative w-7 h-7 sm:w-8 sm:h-8 lg:w-12 lg:h-12 rounded-md lg:rounded-lg overflow-hidden border border-[#F5C451] lg:border-2 bg-slate-900 shrink-0 shadow-[0_0_10px_rgba(245,196,81,0.28)]">
            <img
              src={PLAYER_AVATAR_URL}
              alt="Player portrait"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
            <div className="absolute bottom-0 right-0 px-0.5 lg:px-1 py-px bg-slate-950/92 border-t border-l border-[#F5C451]/50 text-[7px] lg:text-[9px] font-mono-num font-bold text-[#FFE07D] inline-flex items-center gap-px lg:gap-0.5 leading-none lg:leading-tight">
              <Shield className="w-2 h-2 lg:w-2.5 lg:h-2.5 text-[#F5C451]" />
              {snap.playerArmor}
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="mb-0.5 lg:mb-1.5">
              <div className="flex items-center justify-between text-[8px] lg:text-[10px] font-mono-num font-bold text-white leading-none mb-0.5">
                <span className="inline-flex items-center gap-0.5 lg:gap-1 text-emerald-400">
                  <Heart className="w-2 h-2 lg:w-2.5 lg:h-2.5 fill-emerald-400" />
                  HP
                </span>
                <span>
                  {snap.playerHp}/{snap.playerMaxHp}
                </span>
              </div>
              <div className="game-well h-1.5 lg:h-2.5 w-full rounded-xs overflow-hidden">
                <div
                  className="h-full transition-all duration-150"
                  style={{
                    width: `${hpPct}%`,
                    background:
                      hpPct > 30
                        ? 'linear-gradient(90deg, #16A34A 0%, #22C55E 65%, #86EFAC 100%)'
                        : 'linear-gradient(90deg, #991B1B 0%, #EF4444 100%)',
                    boxShadow: hpPct > 30 ? '0 0 8px rgba(34,197,94,0.45)' : '0 0 8px rgba(239,68,68,0.6)',
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[8px] lg:text-[10px] font-mono-num font-semibold text-slate-300 leading-none mb-0.5">
                <span className="inline-flex items-center gap-0.5 lg:gap-1 text-[#38BDF8]">
                  <Zap className="w-2 h-2 lg:w-2.5 lg:h-2.5" />
                  <span className="hidden lg:inline">STAM</span>
                  <span className="lg:hidden">ST</span>
                </span>
                <span>
                  {snap.playerStamina}/{snap.playerMaxStamina}
                </span>
              </div>
              <div className="game-well h-1 lg:h-1.5 w-full rounded-xs overflow-hidden">
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${stamPct}%`,
                    background: 'linear-gradient(90deg, #0284C7 0%, #38BDF8 70%, #BAE6FD 100%)',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* TOP CENTER: Stage & Wave Crest */}
        <div className="hidden md:flex flex-col items-center game-glass clip-game-sm min-w-0 max-w-[236px] lg:min-w-[270px] lg:max-w-[440px] flex-1 px-2.5 py-1 lg:px-4 lg:py-2 text-center">
          <div className="flex items-center justify-center gap-1.5 lg:gap-2 max-w-full">
            <span className="font-display text-[10px] lg:text-sm font-bold text-[#FFE07D] tracking-wider uppercase truncate leading-tight">
              <span className="lg:hidden">S{snap.levelId} · {snap.levelName}</span>
              <span className="hidden lg:inline">Stage {snap.levelId} · {snap.levelName}</span>
            </span>
            {snap.totalWaves > 1 && (
              <span className="font-mono-num text-[8px] lg:text-[10px] font-bold uppercase tracking-wider text-orange-200 bg-orange-500/20 border border-orange-400/50 px-1 lg:px-1.5 py-px lg:py-0.5 rounded shrink-0 leading-none">
                W{snap.currentWave}/{snap.totalWaves}
              </span>
            )}
          </div>
          <div className="hidden lg:block landscape-hide-short text-[10px] text-slate-300 truncate max-w-full mt-0.5">
            {snap.waveLabel ?? snap.levelObjective}
          </div>
          <div className="w-full flex items-center gap-1.5 lg:gap-2 mt-1 lg:mt-1.5">
            <div className="game-well h-1 lg:h-1.5 flex-1 rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-300 rounded-full"
                style={{
                  width: `${wavePct}%`,
                  background: 'linear-gradient(90deg, #FF6B2B 0%, #F5C451 65%, #38BDF8 100%)',
                }}
              />
            </div>
            <span className="font-mono-num text-[8px] lg:text-[10px] font-bold text-[#FFE07D] shrink-0 leading-none">
              {foesDefeated}/{snap.totalEnemies}
            </span>
          </div>
        </div>

        {/* TOP RIGHT: Foes + Score + Gold + Chrome Pause */}
        <div className="pointer-events-auto flex items-center gap-1 lg:gap-2">
          <div className="game-glass clip-game-sm flex items-center gap-1.5 lg:gap-3 px-2 lg:px-3.5 py-1 lg:py-2 text-[9px] lg:text-xs">
            <div className="hidden sm:flex flex-col items-end min-w-[38px] lg:min-w-[56px]">
              <span className="text-[7px] lg:text-[9px] uppercase tracking-wider text-slate-400 leading-none">Foes</span>
              <div className="game-well w-9 lg:w-14 h-1 lg:h-1.5 rounded-xs overflow-hidden mt-0.5">
                <div
                  className="h-full transition-all duration-150"
                  style={{
                    width: `${snap.enemiesRemaining > 0 ? enemyHealthPct : 0}%`,
                    background: 'linear-gradient(90deg, #DC2626, #FF6B2B)',
                  }}
                />
              </div>
              <span className="font-mono-num text-[8px] lg:text-[9px] font-bold text-rose-300 leading-none mt-0.5">
                {snap.enemiesRemaining}/{snap.totalEnemies}
              </span>
            </div>
            <span className="hidden sm:inline h-5 lg:h-7 w-px bg-white/15" />
            <div className="flex flex-col items-end">
              <span className="text-[7px] lg:text-[9px] uppercase tracking-wider text-slate-400 leading-none">Score</span>
              <span className="font-mono-num text-[10px] lg:text-xs font-bold text-white leading-tight">{snap.score}</span>
            </div>
            <span className="h-4 lg:h-6 w-px bg-white/15" />
            <div className="flex flex-col items-end">
              <span className="text-[7px] lg:text-[9px] uppercase tracking-wider text-slate-400 inline-flex items-center gap-0.5 leading-none">
                <Coins className="w-2.5 h-2.5 lg:w-3 lg:h-3 text-[#F5C451]" />
                <span className="hidden lg:inline">Gold</span>
              </span>
              <span className="font-mono-num text-[10px] lg:text-xs font-bold text-[#FFE07D] leading-tight">{snap.coins}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="btn-steel h-8 w-8 lg:h-11 lg:w-11 rounded-full flex items-center justify-center cursor-pointer shrink-0"
          >
            <Pause className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-[#FFE07D]" />
          </button>
        </div>
      </div>

      {/* Mobile Compact Wave & Stage Label */}
      {snap.totalWaves > 1 && (
        <div className="pointer-events-none md:hidden absolute top-[44px] left-1.5 game-glass px-2 py-0.5 rounded flex items-center gap-1 text-[9px] font-mono-num">
          <span className="text-[#FFE07D] font-bold">S{snap.levelId}</span>
          <span className="text-white/30">·</span>
          <span className="text-orange-300 font-bold uppercase tracking-wider">
            W{snap.currentWave}/{snap.totalWaves}
          </span>
        </div>
      )}

      {/* Elemental Boss Health Bar(s) */}
      {hasBoss && (
        <div
          className={`pointer-events-none absolute top-[46px] lg:top-[84px] left-1/2 -translate-x-1/2 grid gap-1 lg:gap-2 ${
            hasDualBoss
              ? 'w-[86vw] max-w-[580px] lg:w-[94vw] lg:max-w-4xl grid-cols-1 sm:grid-cols-2'
              : 'w-[56vw] max-w-[310px] lg:w-[88vw] lg:max-w-md grid-cols-1'
          }`}
        >
          {bosses.map((boss) => {
            const pct = Math.max(0, Math.min(100, (boss.hp / Math.max(1, boss.maxHp)) * 100));
            const v = boss.variant;
            const isFourPhase =
              v === 'ultimate_emperor' ||
              v === 'supreme_god' ||
              v === 'dark_god_emperor' ||
              v === 'world_eater';
            const isGoldGod = v === 'supreme_god' || v === 'ultimate_emperor' || v === 'war_god' || v === 'immortal_king' || v === 'dragon_god';
            const isCosmic = v === 'world_eater' || v === 'cosmic_titan' || v === 'stone_titan';
            const isRobot = v === 'combat_robot' || v === 'metal_warrior' || v === 'laser_titan' || v === 'mega_mech' || v === 'alien_commander' || v === 'ultimate_robot';
            const isShadow = v === 'apocalypse' || v === 'dark_angel' || v === 'shadow_emperor' || v === 'dark_god_emperor' || v === 'chaos_god' || v === 'destroyer_god' || v === 'vampire_lord';
            const isPoison = v === 'undead_king' || v === 'spider_king' || v === 'poison_hydra' || v === 'bone_emperor';

            const borderColor = isGoldGod
              ? 'border-[#F5C451] shadow-[0_0_20px_rgba(245,196,81,0.35)]'
              : isCosmic
                ? 'border-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.3)]'
                : isShadow
                  ? 'border-fuchsia-400 shadow-[0_0_20px_rgba(192,132,252,0.3)]'
                  : isRobot
                    ? 'border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.3)]'
                    : isPoison
                      ? 'border-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.28)]'
                      : 'border-red-500/80 shadow-[0_0_20px_rgba(239,68,68,0.3)]';
            const barGrad = boss.invulnerable
              ? 'linear-gradient(90deg, #D97706 0%, #FFE07D 100%)'
              : isGoldGod
                ? 'linear-gradient(90deg, #991B1B 0%, #F59E0B 48%, #FEF08A 100%)'
                : isCosmic
                  ? 'linear-gradient(90deg, #1E3A8A 0%, #38BDF8 55%, #C084FC 100%)'
                  : isShadow
                    ? 'linear-gradient(90deg, #581C87 0%, #DB2777 55%, #FF6B2B 100%)'
                    : isRobot
                      ? 'linear-gradient(90deg, #0E7490 0%, #22D3EE 58%, #FB7185 100%)'
                      : isPoison
                        ? 'linear-gradient(90deg, #14532D 0%, #22C55E 58%, #BEF264 100%)'
                        : 'linear-gradient(90deg, #7F1D1D 0%, #EF4444 58%, #F5A623 100%)';
            const phaseLabel =
              boss.phase === 4
                ? v === 'supreme_god'
                  ? 'Phase IV · Supreme'
                  : 'Phase IV · Ascended'
                : boss.phase === 3
                  ? 'Phase III · Wrath'
                  : boss.phase === 2
                    ? 'Phase II · Enraged'
                    : 'Phase I';
            const shortPhase = `P${boss.phase}`;

            return (
              <div
                key={boss.id}
                className={`clip-game-sm px-2 py-1 lg:px-3.5 lg:py-2.5 bg-[#0B101D]/78 lg:bg-[#0B101D]/92 backdrop-blur-md border ${borderColor}`}
              >
                <div className="flex items-center justify-between gap-1.5 lg:gap-2 mb-0.5 lg:mb-1">
                  <span className="inline-flex items-center gap-1 lg:gap-1.5 font-display text-[10px] lg:text-sm font-bold text-[#FFE07D] uppercase tracking-wide truncate leading-tight">
                    <Crown className="w-3 h-3 lg:w-4 lg:h-4 shrink-0 text-[#F5C451]" />
                    <span className="truncate">{boss.name}</span>
                  </span>
                  <div className="flex items-center gap-1 lg:gap-1.5 shrink-0">
                    {(boss.invulnerable || boss.shieldActive) && (
                      <span
                        className={`inline-flex items-center gap-0.5 px-1 py-px lg:px-1.5 lg:py-0.5 rounded font-mono-num text-[7px] lg:text-[9px] font-bold uppercase tracking-wider border ${
                          boss.invulnerable
                            ? 'bg-amber-500/25 border-amber-300 text-amber-200'
                            : 'bg-fuchsia-500/25 border-fuchsia-300 text-fuchsia-200'
                        }`}
                      >
                        <Shield className="w-2 h-2 lg:w-2.5 lg:h-2.5" />
                        {boss.invulnerable ? 'Immune' : 'Shield'}
                      </span>
                    )}
                    <span className="lg:hidden font-mono-num text-[9px] font-semibold text-slate-200 whitespace-nowrap leading-none">
                      {boss.hp}/{boss.maxHp}
                    </span>
                    <span className="font-mono-num text-[8px] lg:text-[10px] font-bold tracking-wider uppercase text-rose-300 whitespace-nowrap leading-none">
                      <span className="lg:hidden">{shortPhase}</span>
                      <span className="hidden lg:inline">{phaseLabel}</span>
                    </span>
                  </div>
                </div>
                <div className="relative game-well w-full h-1.5 lg:h-3 rounded-xs overflow-hidden">
                  <div
                    className="h-full transition-all duration-150"
                    style={{ width: `${pct}%`, background: barGrad }}
                  />
                  {isFourPhase ? (
                    <>
                      <div className="absolute inset-y-0 left-1/4 w-px bg-black/70" />
                      <div className="absolute inset-y-0 left-1/2 w-px bg-black/70" />
                      <div className="absolute inset-y-0 left-3/4 w-px bg-black/70" />
                    </>
                  ) : (
                    <>
                      <div className="absolute inset-y-0 left-1/3 w-px bg-black/70" />
                      <div className="absolute inset-y-0 left-2/3 w-px bg-black/70" />
                    </>
                  )}
                </div>
                <div className="hidden lg:block text-center font-mono-num text-[10px] font-semibold text-slate-200 mt-0.5">
                  {boss.hp} / {boss.maxHp}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Hit Streak Callout */}
      {snap.comboCount >= 2 && (
        <div className="pointer-events-none absolute top-12 lg:top-24 right-2.5 lg:right-4 text-right">
          <div className="font-display text-sm lg:text-2xl font-bold uppercase text-[#FFE07D] drop-shadow-[0_2px_10px_rgba(255,107,43,0.9)] tracking-wider">
            {snap.comboCount}× Combo
          </div>
        </div>
      )}

      {/* Transient Event Notice */}
      {snap.noticeText && (
        <div
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 clip-game-sm bg-[#0B101D]/70 lg:bg-[#0B101D]/86 backdrop-blur-md border border-[#F5C451]/35 px-2.5 py-0.5 lg:px-4 lg:py-1.5 text-[9px] lg:text-xs font-bold text-[#FFE07D] uppercase tracking-wide lg:tracking-wider whitespace-nowrap max-w-[78vw] lg:max-w-[92vw] truncate shadow-[0_4px_14px_rgba(0,0,0,0.45)] ${
            hasDualBoss
              ? 'top-[110px] sm:top-[78px] lg:top-[164px]'
              : hasBoss
                ? 'top-[78px] lg:top-[164px]'
                : snap.totalWaves > 1
                  ? 'top-[68px] md:top-[48px] lg:top-[88px]'
                  : 'top-[48px] lg:top-[88px]'
          }`}
        >
          {snap.noticeText}
        </div>
      )}

      {/* Active Battle Energy Buff & Environment Readouts */}
      {(snap.diamondShieldTimer > 0 ||
        snap.rainStormTimer > 0 ||
        (snap.windForce ?? 0) !== 0 ||
        ((snap.gravityScale ?? 1) !== 1)) && (
        <div
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 flex items-center gap-1.5 lg:gap-2 flex-wrap justify-center ${
            snap.noticeText
              ? hasDualBoss
                ? 'top-[132px] sm:top-[100px] lg:top-[198px]'
                : hasBoss
                  ? 'top-[100px] lg:top-[198px]'
                  : 'top-[70px] lg:top-[124px]'
              : hasDualBoss
                ? 'top-[110px] sm:top-[78px] lg:top-[164px]'
                : hasBoss
                  ? 'top-[78px] lg:top-[164px]'
                  : 'top-[48px] lg:top-[90px]'
          }`}
        >
          {snap.diamondShieldTimer > 0 && (
            <div className="flex items-center gap-1 lg:gap-1.5 px-2 py-0.5 lg:px-3 lg:py-1 rounded-full bg-sky-950/85 border border-sky-300/80 text-sky-100 text-[9px] lg:text-[11px] font-mono-num font-bold shadow-[0_0_12px_rgba(56,189,248,0.4)]">
              <Gem className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-cyan-300" />
              <span>Shield {snap.diamondShieldTimer.toFixed(1)}s</span>
            </div>
          )}
          {snap.rainStormTimer > 0 && (
            <div className="flex items-center gap-1 lg:gap-1.5 px-2 py-0.5 lg:px-3 lg:py-1 rounded-full bg-indigo-950/85 border border-cyan-300/80 text-cyan-100 text-[9px] lg:text-[11px] font-mono-num font-bold shadow-[0_0_12px_rgba(34,211,238,0.38)]">
              <Droplets className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-sky-300" />
              <span>Rain {snap.rainStormTimer.toFixed(1)}s</span>
            </div>
          )}
          {(snap.windForce ?? 0) !== 0 && (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-950/80 border border-sky-200/60 text-sky-100 text-[9px] lg:text-[11px] font-mono-num font-bold">
              <Wind className="w-3 h-3 text-sky-300" />
              <span>
                {(snap.windForce ?? 0) < 0 ? '←' : '→'} Wind {Math.abs(snap.windForce ?? 0).toFixed(1)}
              </span>
            </div>
          )}
          {(snap.gravityScale ?? 1) !== 1 && (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-950/80 border border-cyan-300/60 text-cyan-100 text-[9px] lg:text-[11px] font-mono-num font-bold">
              {snap.weatherOverlay === 'underwater' ? (
                <Waves className="w-3 h-3 text-cyan-300" />
              ) : (
                <Orbit className="w-3 h-3 text-purple-300" />
              )}
              <span>
                {snap.weatherOverlay === 'underwater'
                  ? 'Underwater'
                  : `Low-G ${Math.round((snap.gravityScale ?? 1) * 100)}%`}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Bow Charge Meter */}
      {snap.isDrawing && (
        <div className="pointer-events-none absolute bottom-[108px] sm:bottom-28 left-1/2 -translate-x-1/2 game-glass clip-game-sm w-50 px-3.5 py-2">
          <div className="flex justify-between text-[10px] font-mono-num mb-1">
            <span className="font-display font-bold tracking-widest uppercase text-[#FFE07D]">
              Draw Power
            </span>
            <span className={snap.drawCharge > 0.85 ? 'text-[#FF6B2B] font-bold' : 'text-sky-300 font-bold'}>
              {Math.round(snap.drawCharge * 100)}%
            </span>
          </div>
          <div className="game-well h-2 w-full rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${snap.drawCharge * 100}%`,
                background:
                  snap.drawCharge > 0.82
                    ? 'linear-gradient(90deg, #F5A623 0%, #FF6B2B 60%, #EF4444 100%)'
                    : 'linear-gradient(90deg, #2563EB 0%, #38BDF8 55%, #FFE07D 100%)',
              }}
            />
          </div>
        </div>
      )}

      {/* BOTTOM LEFT: Unified 4-Way Movement Wheel (Jump · Down · Back · Fwd) */}
      <div
        className={`pointer-events-auto absolute bottom-[88px] left-5 sm:bottom-[88px] sm:left-12 items-center origin-bottom-left ${mobileControlsClass}`}
        style={{ transform: `scale(${btnScale})` }}
      >
        <SteeringWheel
          onMove={onMobileMove}
          onJump={onMobileJump}
          onDownChange={onMobileDown}
        />
      </div>

      {/* BOTTOM RIGHT: Spec & Fire Buttons Aligned Symmetrically with the Raised Wheel */}
      <div
        className={`pointer-events-auto absolute bottom-[112px] right-4 sm:bottom-[115px] sm:right-12 items-center gap-3 touch-none origin-bottom-right ${mobileControlsClass}`}
        style={{ transform: `scale(${btnScale})` }}
        onPointerDown={(e) => e.stopPropagation()}
        onPointerMove={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          disabled={snap.ultimateCharge < 100}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onTriggerUltimate();
          }}
          className={`relative h-12 w-12 rounded-full flex flex-col items-center justify-center border transition-all touch-none ${
            snap.ultimateCharge >= 100
              ? 'bg-gradient-to-br from-amber-300 via-orange-500 to-rose-600 border-yellow-100 text-white shadow-[0_0_20px_rgba(255,215,0,0.85)] animate-pulse cursor-pointer active:translate-y-0.5'
              : 'bg-slate-950/75 border-amber-400/35 text-slate-400 cursor-not-allowed'
          }`}
          aria-label="Ultimate Attack (U)"
          title="Ultimate Barrage (U)"
        >
          <Crown className="w-4 h-4" />
          <span className="text-[7px] font-display font-bold uppercase tracking-wider leading-none mt-0.5">
            {snap.ultimateCharge >= 100 ? 'ULT' : `${snap.ultimateCharge}%`}
          </span>
        </button>
        <button
          type="button"
          onClick={onCycleSpecial}
          className="btn-steel h-13 w-13 rounded-full flex flex-col items-center justify-center text-[#38BDF8] active:translate-y-0.5 touch-none cursor-pointer"
          aria-label="Switch Special Arrow"
        >
          <Sparkles className="w-5 h-5" />
          <span className="text-[8px] font-bold uppercase tracking-wider mt-0.5 text-white">Spec</span>
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onQuickShoot();
          }}
          className="btn-arcane h-[76px] w-[76px] sm:h-[84px] sm:w-[84px] rounded-full flex flex-col items-center justify-center active:translate-y-1 touch-none cursor-pointer"
          aria-label="Quick Shoot"
        >
          <Crosshair className="w-7 h-7 sm:w-8 sm:h-8 stroke-[2.5]" />
          <span className="font-display text-[10px] font-bold uppercase tracking-[0.14em] mt-0.5">Fire</span>
        </button>
      </div>

      {/* BOTTOM CENTER: Collapsible Obsidian Quiver Dock */}
      <div
        className={`pointer-events-auto absolute left-1/2 -translate-x-1/2 bottom-2.5 flex flex-col items-center transition-transform duration-200 ${
          dockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-26px)]'
        }`}
        style={{ maxWidth: 'min(980px, 96vw)' }}
      >
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="game-glass border-b-0 px-4 py-0.5 text-[10px] font-display font-bold uppercase tracking-wider text-[#FFE07D] rounded-t-lg flex items-center gap-1 cursor-pointer hover:text-white"
        >
          {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          <span>{dockOpen ? 'Hide Quiver' : 'Show Quiver'}</span>
        </button>

        <div className="game-glass clip-game-sm px-2 py-1.5 sm:px-2.5 sm:py-2 flex flex-col items-center gap-1.5">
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
                  className={`relative px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                    isSelected
                      ? type === ArrowType.RAINBOW
                        ? 'border-pink-300 bg-gradient-to-r from-rose-600/40 via-amber-500/35 to-cyan-500/40 text-white shadow-[0_0_16px_rgba(244,114,182,0.45)] cursor-pointer'
                        : 'border-[#F5C451] bg-gradient-to-b from-amber-500/35 to-orange-700/25 text-[#FFF2BE] shadow-[0_0_14px_rgba(245,196,81,0.35)] cursor-pointer'
                      : isDisabled
                        ? 'border-slate-800 bg-slate-950/65 text-slate-600 cursor-not-allowed'
                        : 'border-slate-700/70 bg-slate-900/78 text-slate-200 hover:border-[#F5C451]/65 cursor-pointer'
                  }`}
                >
                  {isUnlocked ? getArrowIcon(type) : <Lock className="w-3.5 h-3.5 text-slate-600" />}
                  <span className="text-[11px] sm:text-xs font-semibold">{spec.shortLabel}</span>
                  <span
                    className={`font-mono-num text-[10px] sm:text-[11px] font-bold ${
                      isSelected ? 'text-[#FFE07D]' : 'text-slate-400'
                    }`}
                  >
                    {!isUnlocked ? '—' : spec.infinite ? '∞' : count}
                  </span>
                  <span className="hidden lg:inline-flex items-center justify-center w-4 h-4 rounded bg-black/55 border border-white/10 text-[9px] font-mono-num text-slate-400">
                    {ARROW_HOTKEYS[idx] ?? ''}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="hidden lg:flex landscape-hide-short items-center gap-2 text-[10px] text-slate-400 whitespace-nowrap">
            <span>Hold LMB to draw</span>
            <span aria-hidden="true" className="text-[#F5C451]/60">·</span>
            <span>Move mouse to aim</span>
            <span aria-hidden="true" className="text-[#F5C451]/60">·</span>
            <span>Release to shoot</span>
            <span aria-hidden="true" className="text-[#F5C451]/60">·</span>
            <span>A/D move</span>
            <span aria-hidden="true" className="text-[#F5C451]/60">·</span>
            <span>Space/W jump</span>
            <span aria-hidden="true" className="text-[#F5C451]/60">·</span>
            <span>S/↓ duck</span>
            <span aria-hidden="true" className="text-[#F5C451]/60">·</span>
            <span>Q/E switch</span>
          </div>
        </div>
      </div>
    </div>
  );
};
