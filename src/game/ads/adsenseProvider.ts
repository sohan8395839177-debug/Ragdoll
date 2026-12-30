import { AD_CONFIG, hasValidClientId } from './config';
import { hasAdConsent } from './consent';
import { AdProvider, InterstitialOptions, RewardedOptions } from './types';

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

const SCRIPT_ID = 'google-adsense-h5-sdk';

/**
 * Google AdSense (H5 Games Ad Placement API + display slot fallback) provider.
 *
 * Strictly honors consent gating and fails gracefully if blocked by ad blockers,
 * sandboxed iframes, or missing publisher configuration.
 */
export class AdSenseProvider implements AdProvider {
  public readonly id = 'google_adsense';
  private scriptInjected = false;
  private sdkReady = false;
  private scriptFailed = false;
  private muted = false;

  public init(muted: boolean): void {
    this.muted = muted;
    if (typeof window === 'undefined') return;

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

    // Never inject third-party ad scripts without a valid client ID or consent.
    if (!hasValidClientId || !hasAdConsent() || this.scriptInjected) {
      return;
    }

    this.scriptInjected = true;
    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      this.sdkReady = true;
      this.syncSound(muted);
      return;
    }

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
      AD_CONFIG.clientId,
    )}`;
    if (AD_CONFIG.testMode) {
      script.setAttribute('data-adbreak-test', 'on');
    }

    script.onload = () => {
      this.sdkReady = true;
      this.scriptFailed = false;
      try {
        window.adConfig?.({
          preloadAdBreaks: 'on',
          sound: this.muted ? 'off' : 'on',
        });
      } catch {
        // Never block gameplay on third-party init issues.
      }
    };

    script.onerror = () => {
      this.sdkReady = false;
      this.scriptFailed = true;
    };

    document.head.appendChild(script);
  }

  public syncSound(muted: boolean): void {
    this.muted = muted;
    if (!this.sdkReady || !hasValidClientId || !hasAdConsent()) return;
    try {
      window.adConfig?.({ sound: muted ? 'off' : 'on' });
    } catch {
      // ignore
    }
  }

  public isReady(): boolean {
    return hasValidClientId && hasAdConsent() && this.sdkReady && !this.scriptFailed;
  }

  public showInterstitial(opts: InterstitialOptions): void {
    const useTestPlaceholder = AD_CONFIG.testMode || !hasValidClientId || !hasAdConsent();
    const openDisplayFallback = (allowImmediateClose: boolean) => {
      opts.onFallback({
        kind: 'interstitial',
        placement: opts.placement,
        label: opts.label,
        durationSec: allowImmediateClose ? 0 : AD_CONFIG.interstitialCountdownSec,
        isTestPlaceholder: useTestPlaceholder || allowImmediateClose,
        allowImmediateClose,
        adSlot: !useTestPlaceholder ? AD_CONFIG.slotInterstitialLevelEnd || undefined : undefined,
        onPauseGame: opts.onPauseGame,
        onResumeGame: opts.onResumeGame,
        onComplete: (ok) => opts.onComplete(ok),
      });
    };

    // If running in test/preview mode, without consent, or script blocked -> non-blocking placeholder or silent pass.
    if (useTestPlaceholder || !this.isReady() || !window.adBreak) {
      if (useTestPlaceholder) {
        openDisplayFallback(false);
      } else {
        // Ad blocker / failed load in live mode: silently continue without blocking progression.
        opts.onComplete(false);
      }
      return;
    }

    let settled = false;
    let adShown = false;

    const safetyTimer = window.setTimeout(() => {
      if (!settled && !adShown) {
        settled = true;
        // Timed out waiting for AdSense fill -> never trap player.
        opts.onComplete(false);
      }
    }, 2200);

    try {
      window.adBreak({
        type: 'next',
        name: opts.placement,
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
          opts.onResumeGame();
          if (!adShown && info.breakStatus !== 'viewed') {
            // Optional display-slot fallback only if explicitly configured
            if (AD_CONFIG.slotInterstitialLevelEnd) {
              openDisplayFallback(true);
              return;
            }
            opts.onComplete(false);
            return;
          }
          opts.onComplete(info.breakStatus === 'viewed');
        },
      });
    } catch {
      window.clearTimeout(safetyTimer);
      if (!settled) {
        settled = true;
        opts.onResumeGame();
        opts.onComplete(false);
      }
    }
  }

  public showRewarded(opts: RewardedOptions): void {
    const useTestPlaceholder = AD_CONFIG.testMode || !hasValidClientId || !hasAdConsent();
    const openPreview = () => {
      opts.onFallback({
        kind: 'rewarded',
        placement: opts.placement,
        label: opts.label,
        rewardSummary: opts.rewardSummary,
        durationSec: AD_CONFIG.rewardedCountdownSec,
        isTestPlaceholder: true,
        onPauseGame: opts.onPauseGame,
        onResumeGame: opts.onResumeGame,
        onReward: opts.onReward,
        onComplete: (ok) => opts.onComplete?.(ok),
      });
    };

    if (useTestPlaceholder || !this.isReady() || !window.adBreak) {
      openPreview();
      return;
    }

    let settled = false;
    let rewardGranted = false;
    let adShown = false;

    const safetyTimer = window.setTimeout(() => {
      if (!settled && !adShown) {
        settled = true;
        openPreview();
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
          opts.onResumeGame();
          if (!adShown) {
            openPreview();
            return;
          }
          opts.onComplete?.(rewardGranted);
        },
      });
    } catch {
      window.clearTimeout(safetyTimer);
      if (!settled) {
        settled = true;
        opts.onResumeGame();
        openPreview();
      }
    }
  }
}
