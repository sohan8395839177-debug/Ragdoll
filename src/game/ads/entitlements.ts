import { AD_STORAGE_KEYS } from './config';
import { EntitlementProvider } from './types';

type AdsRemovedListener = (removed: boolean) => void;

const listeners = new Set<AdsRemovedListener>();
let cachedAdsRemoved: boolean | null = null;

function readLocalAdsRemoved(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(AD_STORAGE_KEYS.adsRemoved) === 'true';
  } catch {
    return false;
  }
}

function writeLocalAdsRemoved(removed: boolean): void {
  cachedAdsRemoved = removed;
  try {
    localStorage.setItem(AD_STORAGE_KEYS.adsRemoved, removed ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
  listeners.forEach((fn) => fn(removed));
}

/**
 * Default local-only stub entitlement provider for development / preview.
 * Replace via `setEntitlementProvider(...)` when wiring Stripe, Google Play
 * Billing, Apple IAP, or a backend entitlement service.
 */
class LocalStubEntitlementProvider implements EntitlementProvider {
  public readonly id = 'local_stub';

  public async checkAdsRemoved(): Promise<boolean> {
    return readLocalAdsRemoved();
  }

  public async purchaseRemoveAds(): Promise<{
    ok: boolean;
    adsRemoved: boolean;
    message: string;
  }> {
    // Non-production mock checkout delay
    await new Promise((r) => window.setTimeout(r, 350));
    writeLocalAdsRemoved(true);
    return {
      ok: true,
      adsRemoved: true,
      message: 'Preview upgrade activated! Level-end and banner ads are now suppressed.',
    };
  }

  public async restorePurchases(): Promise<{
    ok: boolean;
    adsRemoved: boolean;
    message: string;
  }> {
    await new Promise((r) => window.setTimeout(r, 250));
    const owned = readLocalAdsRemoved();
    return {
      ok: true,
      adsRemoved: owned,
      message: owned
        ? 'Remove Ads entitlement restored on this device.'
        : 'No previous Remove Ads purchase found on this device.',
    };
  }
}

let activeProvider: EntitlementProvider = new LocalStubEntitlementProvider();

export function setEntitlementProvider(provider: EntitlementProvider): void {
  activeProvider = provider;
}

export function getEntitlementProviderId(): string {
  return activeProvider.id;
}

/** Centralized synchronous entitlement check used across ad gates and banner slots. */
export function isAdsRemoved(): boolean {
  if (cachedAdsRemoved === null) {
    cachedAdsRemoved = readLocalAdsRemoved();
  }
  return cachedAdsRemoved;
}

export async function refreshAdsRemovedEntitlement(): Promise<boolean> {
  try {
    const owned = await activeProvider.checkAdsRemoved();
    if (owned !== isAdsRemoved()) {
      writeLocalAdsRemoved(owned);
    }
    return owned;
  } catch {
    return isAdsRemoved();
  }
}

export async function purchaseRemoveAdsUpgrade(): Promise<{
  ok: boolean;
  adsRemoved: boolean;
  message: string;
}> {
  return activeProvider.purchaseRemoveAds();
}

export async function restoreRemoveAdsPurchases(): Promise<{
  ok: boolean;
  adsRemoved: boolean;
  message: string;
}> {
  return activeProvider.restorePurchases();
}

/** Dev/testing helper to toggle off the mock entitlement stub. */
export function resetRemoveAdsStub(): void {
  writeLocalAdsRemoved(false);
}

export function subscribeAdsRemoved(listener: AdsRemovedListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
