/**
 * Centralized Google Ads monetization configuration.
 *
 * Reads Vite client environment variables (`VITE_*`). Also accepts legacy
 * `VITE_ADSENSE_*` names so existing deployments keep working seamlessly.
 */
export interface AdConfig {
  /** Google AdSense publisher ID (e.g. "ca-pub-1234567890123456"). */
  clientId: string;
  /** Slot ID for the level-end interstitial/overlay placement. */
  slotInterstitialLevelEnd: string;
  /** Slot ID for the subtle footer banner placement. */
  slotBannerFooter: string;
  /** Enables test/placeholder mode without serving live ads. */
  testMode: boolean;
  /** Show a level-end ad once every N completed levels. Default: 2. */
  levelsBetweenAds: number;
  /** Minimum cooldown between any two level-end ads (milliseconds). Default: 75s. */
  minCooldownMs: number;
  /** Skip ads during the first N milliseconds of play (onboarding). Default: 2 min. */
  onboardingGraceMs: number;
  /** Always skip ads on Level 1 to respect first-time onboarding. */
  skipLevelOne: boolean;
  /** Countdown seconds before Skip/Close unlocks in placeholder interstitials. */
  interstitialCountdownSec: number;
  /** Countdown seconds for optional rewarded video previews. */
  rewardedCountdownSec: number;
}

const env = import.meta.env;

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

const clientId = String(env.VITE_AD_CLIENT_ID ?? env.VITE_ADSENSE_CLIENT_ID ?? '').trim();
const slotInterstitialLevelEnd = String(
  env.VITE_SLOT_INTERSTITIAL_LEVEL_END ?? env.VITE_ADSENSE_SLOT_INTERSTITIAL ?? '',
).trim();
const slotBannerFooter = String(
  env.VITE_SLOT_BANNER_FOOTER ?? env.VITE_ADSENSE_SLOT_BANNER ?? '',
).trim();
const explicitTestMode = String(env.VITE_TEST_MODE ?? env.VITE_ADSENSE_TEST_MODE ?? '')
  .trim()
  .toLowerCase();

export const hasValidClientId = /^ca-pub-\d{8,}$/.test(clientId);

export const AD_CONFIG: AdConfig = {
  clientId,
  slotInterstitialLevelEnd,
  slotBannerFooter,
  // Automatically fall back to test mode when no valid publisher ID is provided.
  testMode: explicitTestMode === 'true' || !hasValidClientId,
  levelsBetweenAds: parsePositiveInt(env.VITE_AD_LEVELS_BETWEEN, 2),
  minCooldownMs: parsePositiveInt(env.VITE_AD_COOLDOWN_SEC, 75) * 1000,
  onboardingGraceMs: parsePositiveInt(env.VITE_AD_ONBOARDING_SEC, 120) * 1000,
  skipLevelOne: true,
  interstitialCountdownSec: 4,
  rewardedCountdownSec: 6,
};

export const AD_STORAGE_KEYS = {
  consent: 'ragdoll_archers_ad_consent_v1',
  adsRemoved: 'ragdoll_archers_ads_removed_v1',
  bonusCooldown: 'ragdoll_archers_bonus_ad_ts_v1',
  lastInterstitialAt: 'ragdoll_archers_last_interstitial_ts_v1',
  completedCountSinceAd: 'ragdoll_archers_levels_since_ad_v1',
} as const;

export const BONUS_AD_COOLDOWN_SEC = 20;
