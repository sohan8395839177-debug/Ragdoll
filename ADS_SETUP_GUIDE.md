# Google Ads Monetization Setup Guide

This game uses a modular, policy-compliant Google AdSense integration located in `src/game/ads/` with UI components in `src/components/AdOverlay.tsx`.

## 1. Environment Variables

Copy the variables from `.env.example` into your deployment environment (or local `.env` file, never committed with private keys):

```env
# Your Google AdSense publisher ID
VITE_AD_CLIENT_ID="ca-pub-XXXXXXXXXXXXXXXX"

# Optional display slot IDs from your AdSense dashboard
VITE_SLOT_INTERSTITIAL_LEVEL_END="1234567890"
VITE_SLOT_BANNER_FOOTER="0987654321"

# Set to "false" in production once your site is approved by AdSense
VITE_TEST_MODE="false"

# Optional UX-safe frequency capping overrides
VITE_AD_LEVELS_BETWEEN="2"    # Show level-end ad every N completed levels
VITE_AD_COOLDOWN_SEC="75"     # Minimum seconds between interstitial ads
VITE_AD_ONBOARDING_SEC="120"  # Skip live ads for the first 2 minutes of play
```

Legacy variable names (`VITE_ADSENSE_CLIENT_ID`, `VITE_ADSENSE_SLOT_BANNER`, `VITE_ADSENSE_TEST_MODE`) are still accepted as fallbacks.

## 2. `ads.txt` Placement

After creating your Google AdSense account, create a file at:

```
public/ads.txt
```

Paste the exact line provided in your AdSense console (replace the placeholder publisher ID with your own):

```
google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
```

Vite automatically copies everything inside `public/` to the root of the production build (`https://yourdomain.com/ads.txt`).

## 3. Swapping Ad Providers (AdMob / Other Networks)

All game screens talk only to `adManager` (`src/game/ads/adManager.ts`). To switch to Capacitor AdMob, Poki, CrazyGames, or a custom SDK without rewriting game code:

1. Implement the `AdProvider` interface from `src/game/ads/types.ts`.
2. Call `adManager.setProvider(new MyCustomProvider())` at startup in `src/App.tsx`.

## 4. Wiring Real "Remove Ads" Billing

The current **Remove Ads (One-Time Upgrade)** button in **Settings → Remove Ads & Privacy** uses a clearly labeled local development stub (`LocalStubEntitlementProvider` in `src/game/ads/entitlements.ts`).

To connect Stripe, Google Play Billing, Apple IAP, or a backend server:

1. Implement the `EntitlementProvider` interface from `src/game/ads/types.ts` (`checkAdsRemoved`, `purchaseRemoveAds`, `restorePurchases`).
2. Call `setEntitlementProvider(new MyBillingProvider())` during app startup.

When `isAdsRemoved()` returns `true`, all level-end interstitials are skipped and all footer banner slots collapse completely.

## 5. Consent / Privacy (CMP & TCF v2)

In live mode (`VITE_TEST_MODE="false"` with a valid `ca-pub-...` ID), `AdSenseProvider` will **not** inject `adsbygoogle.js` until consent is granted.

- If your site mounts a certified IAB TCF v2 CMP exposing `window.__tcfapi`, `syncExternalCmpConsent()` automatically reads the player's consent status.
- Otherwise, players see a non-blocking **Privacy & Ad Preferences** prompt and can toggle consent anytime under **Settings → Remove Ads & Privacy**.

## 6. Testing Fallback Behavior Locally

- **Test Mode (default when `VITE_AD_CLIENT_ID` is empty or `VITE_TEST_MODE="true"`):**
  - Clear Level 1 → ad is skipped automatically (Level 1 onboarding grace).
  - Clear Level 2 → click **Next Level** → you will see the clean **Ad placeholder (Test Mode)** modal with a 4-second countdown and **Skip / Continue** button. Audio and simulation pause cleanly while open and resume on close.
  - Clear Level 3 immediately after → skipped due to frequency cap (`VITE_AD_LEVELS_BETWEEN=2`) and cooldown (`VITE_AD_COOLDOWN_SEC=75`).
- **Footer Banners:**
  - Appear discreetly in **Level Select**, **Upgrades**, and the **Victory/Defeat** summary card.
  - Collapse to zero height (`null`) when unfilled (`data-ad-status="unfilled"`), blocked, or when **Remove Ads** is active.
- **Remove Ads Stub:**
  - Open **Settings → Remove Ads & Privacy**, click **Remove Ads (One-Time Upgrade)**, and confirm banners disappear and level-end ads are suppressed. Use **Reset Stub (Dev)** to re-enable ads for testing.
- **Ad Blocker Simulation:**
  - Block `googlesyndication.com` in browser DevTools Network tab in live mode: level progression never blocks or throws errors, and unfilled banner slots collapse cleanly.
