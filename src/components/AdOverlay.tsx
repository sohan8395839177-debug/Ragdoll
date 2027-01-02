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
  AD_CONFIG,
  adManager,
  AdRequest,
  hasValidClientId,
  subscribeAdsRemoved,
  subscribeConsent,
} from '../game/ads/adManager';

interface AdOverlayProps {
  request: AdRequest | null;
  onDismiss: () => void;
}

const SPONSOR_CARDS = [
  {
    eyebrow: 'Ad placeholder (Test Mode)',
    title: 'Mythic Dragon Arsenal',
    desc: 'Preview creative shown while AdSense is in Test Mode or blocked by an ad blocker.',
    accent: '#FF6B2B',
    glow: 'rgba(255,107,43,0.34)',
    icon: Sparkles,
  },
  {
    eyebrow: 'Ad placeholder (Test Mode)',
    title: 'Supreme Archer Upgrades',
    desc: 'In production, a live Google AdSense placement fills this safe level-end break.',
    accent: '#F5C451',
    glow: 'rgba(245,196,81,0.34)',
    icon: Crown,
  },
  {
    eyebrow: 'Ad placeholder (Test Mode)',
    title: '80-Stage Epic Campaign',
    desc: 'Gameplay and audio pause cleanly during this break and resume automatically.',
    accent: '#38BDF8',
    glow: 'rgba(56,189,248,0.34)',
    icon: Shield,
  },
];

export const AdOverlay: React.FC<AdOverlayProps> = ({ request, onDismiss }) => {
  const [remaining, setRemaining] = useState(4);
  const [adMuted, setAdMuted] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const totalSecRef = useRef(4);
  const finishedRef = useRef(false);
  const liveSlotPushedRef = useRef<number | null>(null);

  useEffect(() => {
    if (!request) return;
    const duration = request.allowImmediateClose ? 0 : Math.max(0, request.durationSec);
    totalSecRef.current = Math.max(1, duration);
    finishedRef.current = false;
    setRemaining(duration);
    setClaimed(false);

    if (duration <= 0) return;

    const start = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - start) / 1000;
      const left = Math.max(0, duration - elapsed);
      setRemaining(left);
      if (left <= 0) {
        window.clearInterval(timer);
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [request]);

  useEffect(() => {
    if (!request?.adSlot || request.isTestPlaceholder || !hasValidClientId) return;
    if (liveSlotPushedRef.current === request.id) return;
    liveSlotPushedRef.current = request.id;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Allow immediate close gracefully if live push throws
    }
  }, [request]);

  if (!request) return null;

  const isRewarded = request.kind === 'rewarded';
  const showLiveSlot = Boolean(request.adSlot && !request.isTestPlaceholder && hasValidClientId);
  const total = Math.max(1, totalSecRef.current);
  const progress = request.allowImmediateClose
    ? 1
    : Math.max(0, Math.min(1, 1 - remaining / total));
  const secondsLeft = Math.ceil(remaining);
  const canProceed = Boolean(request.allowImmediateClose) || remaining <= 0.05;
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
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-2.5 sm:p-4 lg:p-6 overflow-y-auto backdrop-blur-md"
      style={{
        background:
          'radial-gradient(circle at 50% 35%, rgba(20,34,62,0.96) 0%, rgba(5,9,18,0.98) 72%)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label={request.isTestPlaceholder ? 'Ad placeholder (Test Mode)' : 'Advertisement'}
    >
      <div className="w-full max-w-2xl flex flex-col max-h-[calc(100dvh-1rem)] my-auto">
        {/* Top Disclosure Bar */}
        <div className="w-full flex items-center justify-between mb-1.5 sm:mb-2.5 px-1 shrink-0">
          <div className="inline-flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-[#F5C451] text-[#1F0F03] font-mono-num text-[10px] font-extrabold uppercase tracking-wider">
              Ad
            </span>
            <span className="text-[11px] sm:text-xs font-semibold text-slate-300 tracking-wide">
              {request.isTestPlaceholder ? 'Ad placeholder (Test Mode)' : 'Google AdSense'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setAdMuted((m) => !m)}
              className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-slate-200 hover:bg-white/15 cursor-pointer"
              aria-label={adMuted ? 'Unmute ad' : 'Mute ad'}
            >
              {adMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#38BDF8]" />}
            </button>

            {(canProceed || isRewarded) && (
              <button
                type="button"
                onClick={() => handleFinish(canProceed && !isRewarded ? true : canProceed)}
                className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-slate-200 hover:text-white hover:bg-white/20 cursor-pointer"
                aria-label="Close ad"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Main Ad Stage Card — compact horizontal split on 16:9 screens so footer controls never clip */}
        <div className="game-panel clip-game-md w-full overflow-hidden border border-[#F5C451]/45 shadow-[0_24px_80px_rgba(0,0,0,0.85)] flex flex-col">
          {showLiveSlot ? (
            <div className="p-3 sm:p-5 min-h-[180px] sm:min-h-[220px] flex flex-col items-center justify-center bg-[#0B1120]">
              <ins
                className="adsbygoogle"
                style={{ display: 'block', width: '100%', minHeight: '180px' }}
                data-ad-client={AD_CONFIG.clientId}
                data-ad-slot={request.adSlot}
                data-ad-format="auto"
                data-full-width-responsive="true"
              />
            </div>
          ) : (
            <div
              className="relative px-4 py-5 sm:px-7 sm:py-6 lg:py-9 flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-left gap-3.5 sm:gap-6 overflow-hidden"
              style={{
                background: `radial-gradient(circle at 30% 45%, ${card.glow} 0%, rgba(11,17,32,0.96) 72%)`,
              }}
            >
              <div
                className="pointer-events-none absolute -top-16 left-1/4 w-56 h-56 rounded-full blur-3xl opacity-45"
                style={{ backgroundColor: card.accent }}
              />

              <div className="relative inline-flex items-center justify-center w-14 h-14 sm:w-20 sm:h-20 rounded-2xl bg-black/50 border border-white/25 shadow-[0_12px_32px_rgba(0,0,0,0.6)] shrink-0">
                {isRewarded ? (
                  request.placement === 'revive' ? (
                    <Heart className="w-7 h-7 sm:w-10 sm:h-10 text-rose-400 fill-rose-400/30" />
                  ) : request.placement === 'double_victory' ? (
                    <Coins className="w-7 h-7 sm:w-10 sm:h-10 text-[#FFE07D]" />
                  ) : (
                    <Gift className="w-7 h-7 sm:w-10 sm:h-10 text-[#F5C451]" />
                  )
                ) : (
                  <CardIcon className="w-7 h-7 sm:w-10 sm:h-10" style={{ color: card.accent }} />
                )}
              </div>

              <div className="relative min-w-0 flex-1">
                <div
                  className="text-[9px] sm:text-[10px] font-mono-num font-bold uppercase tracking-[0.24em] mb-1"
                  style={{ color: card.accent }}
                >
                  {isRewarded ? 'Rewarded Ad · Test Mode' : card.eyebrow}
                </div>

                <h3 className="font-display text-xl sm:text-3xl lg:text-4xl font-bold uppercase text-white leading-tight drop-shadow">
                  {isRewarded ? request.label : card.title}
                </h3>

                <p className="text-[11px] sm:text-xs lg:text-sm text-slate-300 mt-1.5 leading-relaxed">
                  {isRewarded
                    ? `Short preview break to unlock: ${request.rewardSummary ?? 'Bonus Reward'}.`
                    : card.desc}
                </p>

                {isRewarded && request.rewardSummary && (
                  <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-[#F5C451]/70 text-[#FFE07D] font-mono-num text-[11px] font-bold">
                    <Gift className="w-3.5 h-3.5" />
                    <span>Reward: {request.rewardSummary}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Progress Bar */}
          <div className="h-1.5 w-full bg-black/80 overflow-hidden shrink-0">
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

          {/* Bottom Action Footer — Always visible inside 16:9 viewport */}
          <div className="px-4 py-2.5 sm:px-5 sm:py-3.5 bg-[#070B14]/95 border-t border-white/10 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="relative w-9 h-9 sm:w-11 sm:h-11 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 44 44" className="w-full h-full -rotate-90">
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
                <span className="absolute font-mono-num text-[10px] sm:text-xs font-bold text-white">
                  {canProceed ? <Check className="w-4 h-4 text-emerald-400" /> : `${secondsLeft}s`}
                </span>
              </div>

              <div className="text-left leading-tight min-w-0">
                <div className="text-[11px] sm:text-xs font-bold text-white truncate">
                  {canProceed
                    ? isRewarded
                      ? 'Reward Ready'
                      : 'Ready to continue'
                    : isRewarded
                      ? `Reward unlocks in ${secondsLeft}s`
                      : `Skip available in ${secondsLeft}s`}
                </div>
                <div className="text-[9px] sm:text-[10px] font-mono-num text-slate-400 truncate">
                  {request.label}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isRewarded && !canProceed && (
                <button
                  type="button"
                  onClick={() => handleFinish(false)}
                  className="btn-steel rounded-xl px-3 py-2 text-[11px] sm:text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              )}

              <button
                type="button"
                disabled={!canProceed}
                onClick={() => handleFinish(true)}
                className={`clip-game-sm px-4 sm:px-6 py-2 sm:py-2.5 font-display font-bold text-[11px] sm:text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  canProceed
                    ? 'btn-ember cursor-pointer'
                    : 'bg-slate-800/80 border border-slate-700 text-slate-500 cursor-not-allowed'
                }`}
              >
                {isRewarded ? (
                  <>
                    <Gift className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>{canProceed ? 'Claim Reward' : `Wait ${secondsLeft}s`}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
                    <span>{canProceed ? 'Skip / Continue' : `Skip in ${secondsLeft}s`}</span>
                    {canProceed && <ChevronRight className="w-4 h-4" />}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="landscape-hide-short mt-2.5 text-[10px] font-mono-num text-slate-500 text-center">
          Remove Ads anytime in Settings for an uninterrupted experience
        </div>
      </div>
    </div>
  );
};

/**
 * Subtle, zero-CLS footer banner slot for menu/summary screens.
 * - Completely collapses (`null`) when `isAdsRemoved()` is true.
 * - Completely collapses when unfilled (`data-ad-status="unfilled"`) or blocked.
 * - Never overlaps active canvas gameplay controls.
 */
export const GoogleAdBanner: React.FC<{
  className?: string;
  showTestPlaceholder?: boolean;
}> = ({ className = '', showTestPlaceholder = false }) => {
  const [adsRemoved, setAdsRemoved] = useState(() => adManager.isAdsRemoved());
  const [unfilled, setUnfilled] = useState(false);
  const [, setConsentTick] = useState(0);
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedRef = useRef(false);

  useEffect(() => {
    const unsubRemove = subscribeAdsRemoved((removed) => setAdsRemoved(removed));
    const unsubConsent = subscribeConsent(() => setConsentTick((t) => t + 1));
    return () => {
      unsubRemove();
      unsubConsent();
    };
  }, []);

  const canRenderLive =
    !adsRemoved &&
    !AD_CONFIG.testMode &&
    hasValidClientId &&
    AD_CONFIG.slotBannerFooter.length > 0 &&
    adManager.canShowBanner();

  useEffect(() => {
    if (!canRenderLive || pushedRef.current || !insRef.current) return;
    pushedRef.current = true;

    const el = insRef.current;
    const observer = new MutationObserver(() => {
      if (el.getAttribute('data-ad-status') === 'unfilled') {
        setUnfilled(true);
      }
    });
    observer.observe(el, { attributes: true, attributeFilter: ['data-ad-status'] });

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      setUnfilled(true);
    }

    return () => observer.disconnect();
  }, [canRenderLive]);

  if (adsRemoved || unfilled) return null;

  if (!canRenderLive) {
    if (!showTestPlaceholder || !AD_CONFIG.testMode) return null;
    return (
      <div
        className={`w-full rounded-xl border border-dashed border-slate-700/75 bg-slate-950/55 px-3 py-2 flex items-center justify-between gap-2 text-[10px] font-mono-num text-slate-400 ${className}`}
        aria-label="Ad placeholder (Test Mode)"
      >
        <span className="inline-flex items-center gap-2">
          <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[9px] font-bold uppercase text-slate-300">
            Ad
          </span>
          <span>Ad placeholder (Test Mode) · Footer Banner Slot</span>
        </span>
      </div>
    );
  }

  return (
    <div
      className={`w-full overflow-hidden rounded-xl border border-white/10 bg-black/45 p-1.5 text-center ${className}`}
    >
      <div className="text-[9px] font-mono-num uppercase tracking-[0.2em] text-slate-500 mb-0.5">
        Advertisement
      </div>
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={AD_CONFIG.clientId}
        data-ad-slot={AD_CONFIG.slotBannerFooter}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
};

interface AdConsentPromptProps {
  visible: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

/**
 * Minimal, non-blocking CMP/TCF-ready consent notice.
 * Shown only in live AdSense mode before the user has set a preference.
 */
export const AdConsentPrompt: React.FC<AdConsentPromptProps> = ({
  visible,
  onAccept,
  onDecline,
}) => {
  if (!visible) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-40 max-w-sm w-[calc(100%-2rem)] game-panel clip-game-sm p-4 border border-[#F5C451]/40 shadow-[0_18px_48px_rgba(0,0,0,0.8)]"
      role="dialog"
      aria-label="Privacy and Ad Preferences"
    >
      <div className="font-display text-xs font-bold uppercase tracking-[0.2em] text-[#FFE07D] mb-1">
        Privacy & Ad Preferences
      </div>
      <p className="text-[11px] text-slate-300 leading-relaxed mb-3">
        Allow Google AdSense to serve ads between stages to help keep this game free? You can change this anytime in Settings.
      </p>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onDecline}
          className="btn-steel rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
        >
          Decline
        </button>
        <button
          type="button"
          onClick={onAccept}
          className="btn-ember clip-game-sm px-4 py-1.5 text-xs font-display font-bold uppercase cursor-pointer"
        >
          Allow Ads
        </button>
      </div>
    </div>
  );
};
