export type AdKind = 'interstitial' | 'rewarded';

export type RewardedPlacement =
  | 'double_victory'
  | 'revive'
  | 'bonus_gold'
  | 'daily_bonus';

export type ConsentStatus = 'unknown' | 'granted' | 'denied';

export interface AdRequest {
  id: number;
  kind: AdKind;
  placement: string;
  label: string;
  rewardSummary?: string;
  durationSec: number;
  /** True when showing a clean Test Mode / fallback placeholder. */
  isTestPlaceholder: boolean;
  /** True if the modal should allow immediate dismiss (e.g. failed fill). */
  allowImmediateClose?: boolean;
  /** Optional AdSense slot ID when rendering a live display interstitial slot. */
  adSlot?: string;
  onPauseGame: () => void;
  onResumeGame: () => void;
  onReward?: () => void;
  onComplete: (completed: boolean) => void;
}

export interface AdEligibilityResult {
  allowed: boolean;
  reason:
    | 'ok'
    | 'ads_removed'
    | 'level_one_grace'
    | 'onboarding_grace'
    | 'frequency_cap'
    | 'cooldown'
    | 'no_consent';
  remainingCooldownSec?: number;
  levelsRemaining?: number;
}

export interface InterstitialOptions {
  placement: string;
  label: string;
  onPauseGame: () => void;
  onResumeGame: () => void;
  onComplete: (shown: boolean) => void;
  onFallback: (req: Omit<AdRequest, 'id'>) => void;
}

export interface RewardedOptions {
  placement: RewardedPlacement;
  label: string;
  rewardSummary: string;
  onPauseGame: () => void;
  onResumeGame: () => void;
  onReward: () => void;
  onComplete?: (rewarded: boolean) => void;
  onFallback: (req: Omit<AdRequest, 'id'>) => void;
}

/**
 * Provider-agnostic interface so Google AdSense, AdMob (Capacitor/mobile),
 * Poki, CrazyGames, or another ad network can be plugged in without modifying
 * gameplay code.
 */
export interface AdProvider {
  readonly id: string;
  init(muted: boolean): void;
  syncSound(muted: boolean): void;
  isReady(): boolean;
  showInterstitial(opts: InterstitialOptions): void;
  showRewarded(opts: RewardedOptions): void;
  dispose?(): void;
}

/**
 * Future-ready entitlement backend interface for Stripe, Play Billing,
 * App Store IAP, or custom account servers.
 */
export interface EntitlementProvider {
  readonly id: string;
  checkAdsRemoved(): Promise<boolean>;
  purchaseRemoveAds(): Promise<{ ok: boolean; adsRemoved: boolean; message: string }>;
  restorePurchases(): Promise<{ ok: boolean; adsRemoved: boolean; message: string }>;
}
