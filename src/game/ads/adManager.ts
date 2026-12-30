import { AD_CONFIG, AD_STORAGE_KEYS, BONUS_AD_COOLDOWN_SEC, hasValidClientId } from './config';
import { AdSenseProvider } from './adsenseProvider';
import {
  getConsentStatus,
  hasAdConsent,
  setAdConsent,
  subscribeConsent,
  syncExternalCmpConsent,
} from './consent';
import {
  isAdsRemoved,
  purchaseRemoveAdsUpgrade,
  refreshAdsRemovedEntitlement,
  resetRemoveAdsStub,
  restoreRemoveAdsPurchases,
  subscribeAdsRemoved,
} from './entitlements';
import {
  AdEligibilityResult,
  AdProvider,
  AdRequest,
  ConsentStatus,
  RewardedPlacement,
} from './types';

type FallbackListener = (req: AdRequest | null) => void;

export function getBonusAdRemainingCooldown(): number {
  try {
    const raw = localStorage.getItem(AD_STORAGE_KEYS.bonusCooldown);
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
    localStorage.setItem(AD_STORAGE_KEYS.bonusCooldown, String(Date.now()));
  } catch {
    // ignore storage errors
  }
}

function readNum(key: string): number {
  try {
    const v = Number(localStorage.getItem(key));
    return Number.isFinite(v) && v >= 0 ? v : 0;
  } catch {
    return 0;
  }
}

function writeNum(key: string, value: number): void {
  try {
    localStorage.setItem(key, String(Math.max(0, Math.floor(value))));
  } catch {
    // ignore storage errors
  }
}

/**
 * Modular AdManager facade used by the game engine and UI.
 *
 * Enforces:
 * - Centralized `isAdsRemoved()` suppression
 * - CMP/TCF-ready consent gating before initializing live AdSense scripts
 * - UX-safe level-end frequency capping (skip Level 1, 2-min onboarding grace,
 *   every N completed levels, and minimum cooldown timer)
 * - Clean audio/timer pause & resume callbacks
 * - Swappable `AdProvider` (default: `AdSenseProvider`)
 */
export class AdManager {
  private provider: AdProvider;
  private initialized = false;
  private muted = false;
  private sessionStartMs = Date.now();
  private nextReqId = 1;
  private fallbackListener: FallbackListener | null = null;
  private completedSinceAd = 0;
  private lastInterstitialAt = 0;
  private lastRecordedVictoryKey: string | null = null;

  constructor(provider: AdProvider = new AdSenseProvider()) {
    this.provider = provider;
    if (typeof window !== 'undefined') {
      this.completedSinceAd = readNum(AD_STORAGE_KEYS.completedCountSinceAd);
      this.lastInterstitialAt = readNum(AD_STORAGE_KEYS.lastInterstitialAt);
    }
  }

  /** Swap the underlying ad SDK (e.g. AdMob plugin for Capacitor mobile builds). */
  public setProvider(provider: AdProvider): void {
    this.provider.dispose?.();
    this.provider = provider;
    if (this.initialized && !isAdsRemoved() && hasAdConsent()) {
      this.provider.init(this.muted);
    }
  }

  public getProviderId(): string {
    return this.provider.id;
  }

  public setFallbackListener(listener: FallbackListener | null): void {
    this.fallbackListener = listener;
  }

  public init(muted: boolean): void {
    this.muted = muted;
    if (this.initialized) return;
    this.initialized = true;
    this.sessionStartMs = Date.now();

    // Refresh backend/stub entitlement asynchronously without blocking boot.
    void refreshAdsRemovedEntitlement();
    void syncExternalCmpConsent().then((status) => {
      if (status === 'granted' && !isAdsRemoved()) {
        this.provider.init(this.muted);
      }
    });

    if (!isAdsRemoved() && (AD_CONFIG.testMode || hasAdConsent())) {
      this.provider.init(muted);
    }
  }

  public syncSound(muted: boolean): void {
    this.muted = muted;
    this.provider.syncSound(muted);
  }

  public applyConsent(status: 'granted' | 'denied'): void {
    setAdConsent(status);
    if (status === 'granted' && !isAdsRemoved()) {
      this.provider.init(this.muted);
    }
  }

  public shouldShowConsentPrompt(): boolean {
    return hasValidClientId && !AD_CONFIG.testMode && !isAdsRemoved() && getConsentStatus() === 'unknown';
  }

  public getConsentStatus(): ConsentStatus {
    return getConsentStatus();
  }

  public isAdsRemoved(): boolean {
    return isAdsRemoved();
  }

  public canShowBanner(): boolean {
    if (isAdsRemoved()) return false;
    if (!hasValidClientId || !AD_CONFIG.slotBannerFooter) return false;
    if (AD_CONFIG.testMode) return true;
    return hasAdConsent();
  }

  /**
   * Call once whenever a level reaches the Victory / Complete screen.
   * Deduplicates repeated snapshots for the same completion event.
   */
  public recordLevelCompleted(levelId: number, completionToken: string): void {
    const key = `${levelId}:${completionToken}`;
    if (this.lastRecordedVictoryKey === key) return;
    this.lastRecordedVictoryKey = key;
    this.completedSinceAd += 1;
    writeNum(AD_STORAGE_KEYS.completedCountSinceAd, this.completedSinceAd);
  }

  /** Reset completion token when a new level begins or restarts. */
  public resetCurrentVictoryToken(): void {
    this.lastRecordedVictoryKey = null;
  }

  public checkLevelEndEligibility(completedLevelId: number): AdEligibilityResult {
    if (isAdsRemoved()) {
      return { allowed: false, reason: 'ads_removed' };
    }
    if (AD_CONFIG.skipLevelOne && completedLevelId <= 1) {
      return { allowed: false, reason: 'level_one_grace' };
    }
    const sessionElapsedMs = Date.now() - this.sessionStartMs;
    if (!AD_CONFIG.testMode && sessionElapsedMs < AD_CONFIG.onboardingGraceMs) {
      return { allowed: false, reason: 'onboarding_grace' };
    }
    if (!AD_CONFIG.testMode && !hasAdConsent()) {
      return { allowed: false, reason: 'no_consent' };
    }
    if (this.completedSinceAd < AD_CONFIG.levelsBetweenAds) {
      return {
        allowed: false,
        reason: 'frequency_cap',
        levelsRemaining: Math.max(0, AD_CONFIG.levelsBetweenAds - this.completedSinceAd),
      };
    }
    const sinceLastMs = Date.now() - this.lastInterstitialAt;
    if (this.lastInterstitialAt > 0 && sinceLastMs < AD_CONFIG.minCooldownMs) {
      return {
        allowed: false,
        reason: 'cooldown',
        remainingCooldownSec: Math.ceil((AD_CONFIG.minCooldownMs - sinceLastMs) / 1000),
      };
    }
    return { allowed: true, reason: 'ok' };
  }

  /**
   * Attempts to show a UX-safe interstitial ONLY on level-complete transitions.
   * Always invokes `opts.onComplete()` cleanly so progression is never blocked.
   */
  public showLevelEndAdIfEligible(opts: {
    completedLevelId: number;
    nextLevelId: number;
    onPauseGame: () => void;
    onResumeGame: () => void;
    onComplete: () => void;
  }): AdEligibilityResult {
    const eligibility = this.checkLevelEndEligibility(opts.completedLevelId);
    if (!eligibility.allowed) {
      opts.onComplete();
      return eligibility;
    }

    const markShown = () => {
      this.completedSinceAd = 0;
      this.lastInterstitialAt = Date.now();
      writeNum(AD_STORAGE_KEYS.completedCountSinceAd, 0);
      writeNum(AD_STORAGE_KEYS.lastInterstitialAt, this.lastInterstitialAt);
    };

    this.provider.showInterstitial({
      placement: `level-end-${opts.completedLevelId}-to-${opts.nextLevelId}`,
      label: `Stage ${opts.completedLevelId} Complete · Next: Stage ${opts.nextLevelId}`,
      onPauseGame: opts.onPauseGame,
      onResumeGame: opts.onResumeGame,
      onComplete: (shown) => {
        if (shown) markShown();
        opts.onComplete();
      },
      onFallback: (req) => {
        markShown();
        this.openFallback(req);
      },
    });

    return eligibility;
  }

  /**
   * Optional user-initiated rewarded video ad (2× loot, free revive, bonus gold).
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
    this.provider.showRewarded({
      ...opts,
      onFallback: (req) => this.openFallback(req),
    });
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

export const adManager = new AdManager();

export {
  AD_CONFIG,
  BONUS_AD_COOLDOWN_SEC,
  hasValidClientId,
  isAdsRemoved,
  purchaseRemoveAdsUpgrade,
  restoreRemoveAdsPurchases,
  resetRemoveAdsStub,
  subscribeAdsRemoved,
  subscribeConsent,
  getConsentStatus,
  hasAdConsent,
};

export type { AdEligibilityResult, AdProvider, AdRequest, ConsentStatus, RewardedPlacement };
