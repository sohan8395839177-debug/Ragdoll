/**
 * Google Ads / AdSense H5 Games Ad Placement API integration manager.
 *
 * Uses official `window.adsbygoogle` + `window.adBreak` / `window.adConfig`
 * whenever `VITE_ADSENSE_CLIENT_ID` is configured. In preview environments
 * without a publisher ID (or when ad blockers / iframes prevent fill),
 * seamlessly delegates to the in-game AdOverlay preview runner so every
 * placement can be tested end-to-end.
 */

export type AdKind = 'interstitial' | 'rewarded';

export type RewardedPlacement =
  | 'double_victory'
  | 'revive'
  | 'bonus_gold'
  | 'daily_bonus';

export interface AdRequest {
  id: number;
  kind: AdKind;
  placement: string;
  label: string;
  rewardSummary?: string;
  durationSec: number;
  onPauseGame: () => void;
  onResumeGame: () => void;
  onReward?: () => void;
  onComplete: (completed: boolean) => void;
}

interface AdBreakConfig {
  type: 'next' | 'start' | 'browse' | 'reward';
  name: string;
  beforeAd?: () => void;
  afterAd?: () => void;
  beforeReward?: (showAdFn: () => void) => void;
  adDismissed?: () => void;
  adViewed?: () => void;
  adBreakDone?: (placementInfo: {
    breakType: string;
    breakName: string;
    breakFormat: string;
    breakStatus: string;
  }) => void;
}

declare global {
  interface Window {
    adsbygoogle?: Array<unknown>;
    adBreak?: (config: AdBreakConfig) => void;
    adConfig?: (config: {
      preloadAdBreaks?: 'on' | 'auto';
      sound?: 'on' | 'off';
      onReady?: () => void;
    }) => void;
  }
}

const ADSENSE_CLIENT_ID = (import.meta.env.VITE_ADSENSE_CLIENT_ID ?? '').trim();
const ADSENSE_SLOT_BANNER = (import.meta.env.VITE_ADSENSE_SLOT_BANNER ?? '').trim();
const ADSENSE_TEST_MODE =
  String(import.meta.env.VITE_ADSENSE_TEST_MODE ?? '').toLowerCase() === 'true';

const SCRIPT_ID = 'google-adsense-h5-sdk';
const BONUS_AD_COOLDOWN_KEY = 'ragdoll_archers_bonus_ad_ts_v1';
export const BONUS_AD_COOLDOWN_SEC = 20;

export function hasLiveAdSenseClient(): boolean {
  return /^ca-pub-\d{8,}$/.test(ADSENSE_CLIENT_ID);
}

export function getAdSenseClientId(): string {
  return ADSENSE_CLIENT_ID;
}

export function getAdSenseBannerSlot(): string {
  return ADSENSE_SLOT_BANNER;
}

export function isAdTestMode(): boolean {
  return ADSENSE_TEST_MODE || !hasLiveAdSenseClient();
}

export function getBonusAdRemainingCooldown(): number {
  try {
    const raw = localStorage.getItem(BONUS_AD_COOLDOWN_KEY);
    if (!raw) return 0;
    const elapsedSec = (Date.now() - Number(raw)) / 1000;
    if (!Number.isFinite(elapsedSec) || elapsedSec >= BONUS_AD_COOLDOWN_SEC) return 0;
    return Math.ceil(BONUS_AD_COOLDOWN_SEC - elapsedSec);
  } catch {
    return 0;
  }
}

export function markBonusAdClaimed(): void {
  try {
    localStorage.setItem(BONUS_AD_COOLDOWN_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }
}

type FallbackListener = (req: AdRequest | null) => void;

class GoogleAdsManager {
  private initialized = false;
  private sdkReady = false;
  private nextReqId = 1;
  private fallbackListener: FallbackListener | null = null;
  private muted = false;

  public setFallbackListener(listener: FallbackListener | null): void {
    this.fallbackListener = listener;
  }

  public init(muted: boolean): void {
    this.muted = muted;
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    window.adsbygoogle = window.adsbygoogle || [];
    window.adBreak =
      window.adBreak ||
      function (config: AdBreakConfig) {
        window.adsbygoogle?.push(config);
      };
    window.adConfig =
      window.adConfig ||
      function (config) {
        window.adsbygoogle?.push(config);
      };

    if (!hasLiveAdSenseClient()) {
      return;
    }

    if (!document.getElementById(SCRIPT_ID)) {
      const script = document.createElement('script');
      script.id = SCRIPT_ID;
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        ADSENSE_CLIENT_ID,
      )}`;
      if (ADSENSE_TEST_MODE) {
        script.setAttribute('data-adbreak-test', 'on');
      }
      script.onload = () => {
        this.sdkReady = true;
        try {
          window.adConfig?.({
            preloadAdBreaks: 'on',
            sound: this.muted ? 'off' : 'on',
          });
        } catch {
          // ignore third-party init error
        }
      };
      script.onerror = () => {
        this.sdkReady = false;
      };
      document.head.appendChild(script);
    }
  }

  public syncSound(muted: boolean): void {
    this.muted = muted;
    if (!this.sdkReady || !hasLiveAdSenseClient()) return;
    try {
      window.adConfig?.({ sound: muted ? 'off' : 'on' });
    } catch {
      // ignore
    }
  }

  /**
   * Interstitial ad triggered on every Next Level transition.
   */
  public showNextLevelAd(opts: {
    nextLevelId: number;
    onPauseGame: () => void;
    onResumeGame: () => void;
    onComplete: () => void;
  }): void {
    const placement = `next-level-${opts.nextLevelId}`;
    const showFallback = () => {
      this.openFallback({
        kind: 'interstitial',
        placement,
        label: `Loading Stage ${opts.nextLevelId}`,
        durationSec: 5,
        onPauseGame: opts.onPauseGame,
        onResumeGame: opts.onResumeGame,
        onComplete: () => opts.onComplete(),
      });
    };

    if (!hasLiveAdSenseClient() || !this.sdkReady || !window.adBreak) {
      showFallback();
      return;
    }

    let settled = false;
    let adShown = false;

    const safetyTimer = window.setTimeout(() => {
      if (!settled && !adShown) {
        settled = true;
        showFallback();
      }
    }, 2200);

    try {
      window.adBreak({
        type: 'next',
        name: placement,
        beforeAd: () => {
          adShown = true;
          window.clearTimeout(safetyTimer);
          opts.onPauseGame();
        },
        afterAd: () => {
          opts.onResumeGame();
        },
        adBreakDone: (info) => {
          window.clearTimeout(safetyTimer);
          if (settled) return;
          settled = true;
          if (!adShown || info.breakStatus !== 'viewed') {
            if (!adShown) {
              showFallback();
              return;
            }
          }
          opts.onResumeGame();
          opts.onComplete();
        },
      });
    } catch {
      window.clearTimeout(safetyTimer);
      if (!settled) {
        settled = true;
        showFallback();
      }
    }
  }

  /**
   * Rewarded video ad for bonus gold, 2x victory loot, or revive.
   */
  public showRewardedAd(opts: {
    placement: RewardedPlacement;
    label: string;
    rewardSummary: string;
    onPauseGame: () => void;
    onResumeGame: () => void;
    onReward: () => void;
    onComplete?: (rewarded: boolean) => void;
  }): void {
    const showFallback = () => {
      this.openFallback({
        kind: 'rewarded',
        placement: opts.placement,
        label: opts.label,
        rewardSummary: opts.rewardSummary,
        durationSec: 6,
        onPauseGame: opts.onPauseGame,
        onResumeGame: opts.onResumeGame,
        onReward: opts.onReward,
        onComplete: (ok) => opts.onComplete?.(ok),
      });
    };

    if (!hasLiveAdSenseClient() || !this.sdkReady || !window.adBreak) {
      showFallback();
      return;
    }

    let settled = false;
    let rewardGranted = false;
    let adShown = false;

    const safetyTimer = window.setTimeout(() => {
      if (!settled && !adShown) {
        settled = true;
        showFallback();
      }
    }, 2200);

    try {
      window.adBreak({
        type: 'reward',
        name: opts.placement,
        beforeAd: () => {
          adShown = true;
          window.clearTimeout(safetyTimer);
          opts.onPauseGame();
        },
        beforeReward: (showAdFn) => {
          adShown = true;
          window.clearTimeout(safetyTimer);
          showAdFn();
        },
        adViewed: () => {
          rewardGranted = true;
          opts.onReward();
        },
        adDismissed: () => {
          rewardGranted = false;
        },
        afterAd: () => {
          opts.onResumeGame();
        },
        adBreakDone: () => {
          window.clearTimeout(safetyTimer);
          if (settled) return;
          settled = true;
          if (!adShown) {
            showFallback();
            return;
          }
          opts.onResumeGame();
          opts.onComplete?.(rewardGranted);
        },
      });
    } catch {
      window.clearTimeout(safetyTimer);
      if (!settled) {
        settled = true;
        showFallback();
      }
    }
  }

  private openFallback(partial: Omit<AdRequest, 'id'>): void {
    if (!this.fallbackListener) {
      partial.onResumeGame();
      if (partial.kind === 'rewarded') {
        partial.onReward?.();
      }
      partial.onComplete(true);
      return;
    }
    const req: AdRequest = {
      ...partial,
      id: this.nextReqId++,
    };
    partial.onPauseGame();
    this.fallbackListener(req);
  }

  public closeFallback(): void {
    this.fallbackListener?.(null);
  }
}

export const adsManager = new GoogleAdsManager();
