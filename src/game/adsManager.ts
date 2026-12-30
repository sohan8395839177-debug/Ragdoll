/**
 * Backward-compatible re-export barrel pointing to the modular `/src/game/ads/` service.
 */
export {
  AD_CONFIG,
  adManager,
  adManager as adsManager,
  BONUS_AD_COOLDOWN_SEC,
  getBonusAdRemainingCooldown,
  getConsentStatus,
  hasAdConsent,
  hasValidClientId,
  isAdsRemoved,
  markBonusAdClaimed,
  purchaseRemoveAdsUpgrade,
  resetRemoveAdsStub,
  restoreRemoveAdsPurchases,
  subscribeAdsRemoved,
  subscribeConsent,
} from './ads/adManager';
export type {
  AdEligibilityResult,
  AdProvider,
  AdRequest,
  ConsentStatus,
  RewardedPlacement,
} from './ads/adManager';
