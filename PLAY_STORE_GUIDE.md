# Google Play Store Publishing Guide — Ragdoll Archers 3D

Is game ko Google Play Store par publish karne ke liye app-side saari tayyari complete hai:
- **PWA Manifest & Icons**: 192×192, 512×512, maskable 512×512, iOS 180×180, favicon & vector SVG (`public/`)
- **Offline Service Worker**: `vite-plugin-pwa` offline support + subtle Offline Mode indicator
- **Privacy Policy & Terms**: Standalone pages (`/privacy-policy.html`, `/terms-of-service.html`) + in-app viewer inside **Settings → Remove Ads & Privacy**
- **Ad Verification Files**: `public/ads.txt`, `public/app-ads.txt`, and `public/.well-known/assetlinks.json`
- **Crash & Mobile Lifecycle Protection**: React ErrorBoundary, Android background auto-pause & audio mute (`visibilitychange`), and hardware Back button pause handling
- **Signed AAB Build Pipeline**: `.github/workflows/build-apk.yml` supports both testing `.apk` and Play Store `.aab`

---

## Option A: Capacitor Android Build (Recommended for `.aab`)

### 1. Apna Upload Keystore Banayein (sirf ek baar)
Apne PC par terminal mein run karein:
```bash
keytool -genkey -v -keystore release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias ragdoll
```
Base64 encode karein:
- **Linux/macOS**: `base64 -w 0 release.jks`
- **Windows PowerShell**: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("release.jks"))`

### 2. GitHub Repository Secrets Add Karein
**Settings → Secrets and variables → Actions → New repository secret**:
- `KEYSTORE_BASE64`: encoded `release.jks` text
- `KEYSTORE_PASSWORD`: keystore password
- `KEY_ALIAS`: `ragdoll`
- `KEY_PASSWORD`: key password

Code push karte hi GitHub Actions **`ragdoll-archers-3d-playstore-aab`** (`app-release.aab`) bana dega.

### 3. Google Play Console Setup
1. Developer account ($25 one-time) par **Create App** → Game → Free.
2. **Store Listing**:
   - **App Icon**: `public/pwa-512x512.png`
   - **Feature Graphic**: 1024×500 landscape banner screenshot
   - **Phone Screenshots**: 2–8 screenshots (16:9 landscape)
3. **App Content**:
   - **Privacy Policy URL**: `https://<your-domain>/privacy-policy.html`
   - **Ads**: Select **"Yes, my app contains ads"** (if live ads enabled)
   - **Data Safety**:
     - Game progress is saved locally only (`localStorage`) — no account/login required.
     - If AdSense/AdMob live ads are enabled, disclose *Device or other IDs* for Advertising/Marketing (handled by Google Ad SDK).
   - **Content Rating (IARC)**: Fantasy/cartoon ragdoll archery violence → usually **Everyone 10+ / PEGI 7–12**.
4. **Production / Closed Testing**:
   - Upload `app-release.aab` (Google Play requires target API level & signed `.aab`).
   - Note: New personal developer accounts need 12 testers opted in for 14 days in Closed Testing before Production access.

---

## Option B: PWABuilder / TWA (No Android Studio Needed)
1. Deploy your built app (`https://yourdomain.com`).
2. Paste the URL into **https://www.pwabuilder.com** → Package for Google Play.
3. Copy your Play Console **SHA-256 fingerprint** into `public/.well-known/assetlinks.json` and redeploy so the app opens fullscreen without a browser URL bar.

---

## Before Going Live Checklist
- [ ] Replace placeholder in `public/ads.txt` and `public/app-ads.txt` with your real `pub-XXXXXXXXXXXXXXXX` ID.
- [ ] Set real `VITE_AD_CLIENT_ID` and `VITE_TEST_MODE="false"` only after AdSense/AdMob approval.
- [ ] Connect real Google Play Billing / Stripe before charging for **Remove Ads** (currently clearly labeled as a local dev preview stub).
- [ ] Verify contact email in `public/privacy-policy.html` and `public/terms-of-service.html`.
