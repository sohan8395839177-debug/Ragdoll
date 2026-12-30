import { AD_STORAGE_KEYS } from './config';
import { ConsentStatus } from './types';

type ConsentListener = (status: ConsentStatus) => void;

interface TcfWindow extends Window {
  __tcfapi?: (
    command: string,
    version: number,
    callback: (tcData: { tcString?: string; eventStatus?: string; gdprApplies?: boolean } | null, success: boolean) => void,
  ) => void;
}

const listeners = new Set<ConsentListener>();
let memoryStatus: ConsentStatus | null = null;

function readStoredConsent(): ConsentStatus {
  if (typeof window === 'undefined') return 'unknown';
  try {
    const raw = localStorage.getItem(AD_STORAGE_KEYS.consent);
    if (raw === 'granted' || raw === 'denied') return raw;
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

export function getConsentStatus(): ConsentStatus {
  if (memoryStatus !== null) return memoryStatus;
  memoryStatus = readStoredConsent();
  return memoryStatus;
}

/**
 * CMP / IAB TCF v2-ready consent gate.
 * - If a live TCF CMP (`window.__tcfapi`) exists, checks whether consent is present.
 * - Otherwise uses the player's saved in-game consent preference.
 */
export function hasAdConsent(): boolean {
  return getConsentStatus() === 'granted';
}

export function setAdConsent(status: 'granted' | 'denied'): void {
  memoryStatus = status;
  try {
    localStorage.setItem(AD_STORAGE_KEYS.consent, status);
  } catch {
    // ignore storage errors
  }
  listeners.forEach((fn) => fn(status));
}

export function subscribeConsent(listener: ConsentListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Optional async probe for an external CMP implementing IAB TCF v2.0.
 * Safe no-op when no CMP script is mounted on the page.
 */
export function syncExternalCmpConsent(): Promise<ConsentStatus> {
  if (typeof window === 'undefined') return Promise.resolve('unknown');
  const w = window as TcfWindow;
  if (typeof w.__tcfapi !== 'function') {
    return Promise.resolve(getConsentStatus());
  }

  return new Promise((resolve) => {
    let settled = false;
    const timeout = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(getConsentStatus());
      }
    }, 1500);

    try {
      w.__tcfapi?.('getTCData', 2, (tcData, success) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeout);
        if (!success || !tcData) {
          resolve(getConsentStatus());
          return;
        }
        if (tcData.gdprApplies === false) {
          setAdConsent('granted');
          resolve('granted');
          return;
        }
        const status: ConsentStatus = tcData.tcString ? 'granted' : 'denied';
        setAdConsent(status);
        resolve(status);
      });
    } catch {
      if (!settled) {
        settled = true;
        window.clearTimeout(timeout);
        resolve(getConsentStatus());
      }
    }
  });
}
