import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronRight,
  Coins,
  Crown,
  Gift,
  Heart,
  Play,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AdRequest,
  getAdSenseBannerSlot,
  getAdSenseClientId,
  hasLiveAdSenseClient,
} from '../game/adsManager';

interface AdOverlayProps {
  request: AdRequest | null;
  onDismiss: () => void;
}

const SPONSOR_CARDS = [
  {
    eyebrow: 'Featured Battle Gear',
    title: 'Mythic Dragon Arsenal',
    desc: 'Unlock blazing arrows, rapid-fire bows, and legendary 3D armor across 10 worlds.',
    cta: 'Explore Armory',
    accent: '#FF6B2B',
    glow: 'rgba(255,107,43,0.38)',
    icon: Sparkles,
  },
  {
    eyebrow: 'Champion Pack',
    title: 'Supreme Archer Upgrades',
    desc: 'Boost bow velocity, armor plating, and double-jump stamina to conquer boss waves.',
    cta: 'Power Up Hero',
    accent: '#F5C451',
    glow: 'rgba(245,196,81,0.38)',
    icon: Crown,
  },
  {
    eyebrow: 'Next Arena Spotlight',
    title: '50-Stage Epic Campaign',
    desc: 'Face 40+ unique bosses from the Ice Dragon to the Supreme God in full 3D physics.',
    cta: 'Ready for Battle',
    accent: '#38BDF8',
    glow: 'rgba(56,189,248,0.38)',
    icon: Shield,
  },
];

export const AdOverlay: React.FC<AdOverlayProps> = ({ request, onDismiss }) => {
  const [remaining, setRemaining] = useState(5);
  const [adMuted, setAdMuted] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const totalSecRef = useRef(5);
  const finishedRef = useRef(false);

  useEffect(() => {
    if (!request) return;
    totalSecRef.current = Math.max(1, request.durationSec);
    finishedRef.current = false;
    setRemaining(request.durationSec);
    setClaimed(false);

    const start = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - start) / 1000;
      const left = Math.max(0, request.durationSec - elapsed);
      setRemaining(left);
      if (left <= 0) {
        window.clearInterval(timer);
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [request]);

  if (!request) return null;

  const isRewarded = request.kind === 'rewarded';
  const total = Math.max(1, totalSecRef.current);
  const progress = Math.max(0, Math.min(1, 1 - remaining / total));
  const secondsLeft = Math.ceil(remaining);
  const canProceed = remaining <= 0.05;
  const card = SPONSOR_CARDS[request.id % SPONSOR_CARDS.length];
  const CardIcon = card.icon;

  const ringRadius = 18;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - progress);

  const handleFinish = (granted: boolean) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (granted && isRewarded && !claimed) {
      setClaimed(true);
      request.onReward?.();
    }
    request.onResumeGame();
    request.onComplete(granted);
    onDismiss();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 sm:p-6 backdrop-blur-md"
      style={{
        background:
          'radial-gradient(circle at 50% 35%, rgba(20,34,62,0.96) 0%, rgba(5,9,18,0.98) 72%)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Google Sponsored Ad"
    >
      {/* Subtle Ambient Top Bar */}
      <div className="w-full max-w-xl flex items-center justify-between mb-3 px-1">
        <div className="inline-flex items-center gap-2">
          <span className="px-2 py-0.5 rounded bg-[#F5C451] text-[#1F0F03] font-mono-num text-[10px] font-extrabold uppercase tracking-wider">
            Ad
          </span>
          <span className="text-xs font-semibold text-slate-300 tracking-wide">
            Google Ads · Sponsored Break
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAdMuted((m) => !m)}
            className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-slate-200 hover:bg-white/15 cursor-pointer"
            aria-label={adMuted ? 'Unmute ad' : 'Mute ad'}
          >
            {adMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#38BDF8]" />}
          </button>

          {isRewarded && !canProceed && (
            <button
              type="button"
              onClick={() => handleFinish(false)}
              className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-slate-300 hover:text-white hover:bg-red-500/30 cursor-pointer"
              aria-label="Close ad without reward"
              title="Close (no reward)"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Ad Stage Card */}
      <div className="game-panel clip-game-md w-full max-w-xl overflow-hidden border border-[#F5C451]/45 shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
        {/* Visual Creative Showcase */}
        <div
          className="relative px-6 py-10 sm:py-12 text-center overflow-hidden"
          style={{
            background: `radial-gradient(circle at 50% 35%, ${card.glow} 0%, rgba(11,17,32,0.96) 68%)`,
          }}
        >
          {/* Animated subtle glow ring */}
          <div
            className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full blur-3xl opacity-50"
            style={{ backgroundColor: card.accent }}
          />

          {/* Brand Emblem */}
          <div className="relative inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-black/50 border border-white/25 shadow-[0_12px_32px_rgba(0,0,0,0.6)] mb-5">
            {isRewarded ? (
              request.placement === 'revive' ? (
                <Heart className="w-10 h-10 text-rose-400 fill-rose-400/30" />
              ) : request.placement === 'double_victory' ? (
                <Coins className="w-10 h-10 text-[#FFE07D]" />
              ) : (
                <Gift className="w-10 h-10 text-[#F5C451]" />
              )
            ) : (
              <CardIcon className="w-10 h-10" style={{ color: card.accent }} />
            )}
          </div>

          <div
            className="relative text-[10px] font-mono-num font-bold uppercase tracking-[0.28em] mb-1.5"
            style={{ color: card.accent }}
          >
            {isRewarded ? 'Rewarded Video Ad' : card.eyebrow}
          </div>

          <h3 className="relative font-display text-2xl sm:text-4xl font-bold uppercase text-white leading-tight drop-shadow">
            {isRewarded ? request.label : card.title}
          </h3>

          <p className="relative text-xs sm:text-sm text-slate-300 mt-2.5 max-w-md mx-auto leading-relaxed">
            {isRewarded
              ? `Watch this short sponsor break to instantly unlock: ${request.rewardSummary ?? 'Bonus Reward'}.`
              : card.desc}
          </p>

          {isRewarded && request.rewardSummary && (
            <div className="relative mt-5 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/20 border border-[#F5C451]/70 text-[#FFE07D] font-mono-num text-xs font-bold">
              <Gift className="w-3.5 h-3.5" />
              <span>Reward: {request.rewardSummary}</span>
            </div>
          )}
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full bg-black/80 overflow-hidden">
          <div
            className="h-full transition-all duration-100 ease-linear"
            style={{
              width: `${Math.round(progress * 100)}%`,
              background: isRewarded
                ? 'linear-gradient(90deg, #22C55E 0%, #38BDF8 50%, #F5C451 100%)'
                : 'linear-gradient(90deg, #2563EB 0%, #38BDF8 55%, #F5C451 100%)',
            }}
          />
        </div>

        {/* Bottom Action Footer */}
        <div className="px-5 py-4 bg-[#070B14]/95 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* Circular Countdown Ring */}
            <div className="relative w-11 h-11 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 44 44" className="w-11 h-11 -rotate-90">
                <circle
                  cx="22"
                  cy="22"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="3.5"
                />
                <circle
                  cx="22"
                  cy="22"
                  r={ringRadius}
                  fill="none"
                  stroke={canProceed ? '#22C55E' : '#F5C451'}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <span className="absolute font-mono-num text-xs font-bold text-white">
                {canProceed ? <Check className="w-4 h-4 text-emerald-400" /> : `${secondsLeft}s`}
              </span>
            </div>

            <div className="text-left leading-tight">
              <div className="text-xs font-bold text-white">
                {canProceed
                  ? isRewarded
                    ? 'Reward Ready!'
                    : request.label
                  : isRewarded
                    ? `Reward unlocks in ${secondsLeft}s`
                    : `Skip available in ${secondsLeft}s`}
              </div>
              <div className="text-[10px] font-mono-num text-slate-400">
                {isRewarded ? 'Stay until timer finishes' : 'Auto-continues smoothly after break'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            {isRewarded && !canProceed && (
              <button
                type="button"
                onClick={() => handleFinish(false)}
                className="btn-steel rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            )}

            <button
              type="button"
              disabled={!canProceed}
              onClick={() => handleFinish(true)}
              className={`clip-game-sm px-6 py-2.5 font-display font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 w-full sm:w-auto ${
                canProceed
                  ? 'btn-ember cursor-pointer'
                  : 'bg-slate-800/80 border border-slate-700 text-slate-500 cursor-not-allowed'
              }`}
            >
              {isRewarded ? (
                <>
                  <Gift className="w-4 h-4" />
                  <span>{canProceed ? 'Claim Reward' : `Wait ${secondsLeft}s`}</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{canProceed ? 'Continue' : `Skip in ${secondsLeft}s`}</span>
                  {canProceed && <ChevronRight className="w-4 h-4" />}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-3 text-[10px] font-mono-num text-slate-500 text-center max-w-md">
        Sponsored break supports free updates across all 50 levels
      </div>
    </div>
  );
};

/**
 * Optional responsive banner slot for menu sub-screens (Level Select / Armory / Upgrades).
 * Renders a real `<ins class="adsbygoogle">` element when `VITE_ADSENSE_CLIENT_ID` and
 * `VITE_ADSENSE_SLOT_BANNER` are provided; stays compact & clean otherwise.
 */
export const GoogleAdBanner: React.FC<{ className?: string }> = ({ className = '' }) => {
  const pushedRef = useRef(false);
  const client = getAdSenseClientId();
  const slot = getAdSenseBannerSlot();
  const isLive = hasLiveAdSenseClient() && slot.length > 0;

  useEffect(() => {
    if (!isLive || pushedRef.current) return;
    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // ignore ad script timing errors
    }
  }, [isLive]);

  if (!isLive) return null;

  return (
    <div
      className={`w-full overflow-hidden rounded-xl border border-white/10 bg-black/45 p-1.5 text-center ${className}`}
    >
      <div className="text-[9px] font-mono-num uppercase tracking-[0.2em] text-slate-500 mb-0.5">
        Advertisement
      </div>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
};
