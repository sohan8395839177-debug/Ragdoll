/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useEffect, useRef, useState } from 'react';
import { RagdollArchersEngine } from './game/engine';
import {
  ArrowType,
  GamePhase,
  GameSnapshot,
  GraphicsQuality,
  MobileControlsMode,
  PlayerSkinId,
  UpgradeState,
} from './game/types';
import { GameHUD } from './components/GameHUD';
import { OverlayMenus } from './components/OverlayMenus';
import { AdConsentPrompt, AdOverlay } from './components/AdOverlay';
import { OfflineIndicator } from './components/PWAControls';
import {
  adManager,
  AdRequest,
  ConsentStatus,
  getBonusAdRemainingCooldown,
  markBonusAdClaimed,
  purchaseRemoveAdsUpgrade,
  resetRemoveAdsStub,
  restoreRemoveAdsPurchases,
  subscribeAdsRemoved,
  subscribeConsent,
} from './game/adsManager';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RagdollArchersEngine | null>(null);
  const [snap, setSnap] = useState<GameSnapshot | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showLoader, setShowLoader] = useState(true);
  const [loaderFading, setLoaderFading] = useState(false);
  const [activeAd, setActiveAd] = useState<AdRequest | null>(null);
  const [adsRemoved, setAdsRemoved] = useState<boolean>(() => adManager.isAdsRemoved());
  const [consentStatus, setConsentStatus] = useState<ConsentStatus>(() => adManager.getConsentStatus());
  const [bonusAdCooldown, setBonusAdCooldown] = useState<number>(() =>
    getBonusAdRemainingCooldown(),
  );
  const levelRunTokenRef = useRef<string>(`${Date.now()}`);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new RagdollArchersEngine(container, (nextSnap) => {
      setSnap(nextSnap);
    });
    engineRef.current = engine;

    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);

    // Keep a single history sentinel so Android Back button pauses / navigates cleanly
    try {
      window.history.pushState({ ragdollApp: true }, '');
    } catch {
      // ignore in restricted iframes
    }
    const onPopState = () => {
      const handled = engineRef.current?.handleBackAction() ?? false;
      if (handled) {
        try {
          window.history.pushState({ ragdollApp: true }, '');
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('popstate', onPopState);

    // Smooth cinematic boot screen fade once 3D world is mounted
    const fadeTimer = window.setTimeout(() => setLoaderFading(true), 550);
    const hideTimer = window.setTimeout(() => setShowLoader(false), 1080);

    adManager.setFallbackListener((req) => setActiveAd(req));
    adManager.init(false);
    const unsubAds = subscribeAdsRemoved((removed) => setAdsRemoved(removed));
    const unsubConsent = subscribeConsent((status) => setConsentStatus(status));

    return () => {
      adManager.setFallbackListener(null);
      unsubAds();
      unsubConsent();
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('popstate', onPopState);
      document.documentElement.style.fontSize = '';
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (snap) {
      adManager.syncSound(snap.muted);
    }
  }, [snap?.muted]);

  useEffect(() => {
    if (!snap) return;
    if (snap.phase === GamePhase.VICTORY) {
      adManager.recordLevelCompleted(snap.levelId, levelRunTokenRef.current);
    }
  }, [snap?.phase, snap?.levelId]);

  useEffect(() => {
    if (bonusAdCooldown <= 0) return;
    const id = window.setInterval(() => {
      setBonusAdCooldown(getBonusAdRemainingCooldown());
    }, 500);
    return () => window.clearInterval(id);
  }, [bonusAdCooldown]);

  useEffect(() => {
    const scale = snap?.uiScale ?? 1;
    document.documentElement.style.fontSize = `${Math.round(scale * 1000) / 10}%`;
  }, [snap?.uiScale]);

  const handleStartLevel = (id: number) => {
    levelRunTokenRef.current = `${id}-${Date.now()}`;
    adManager.resetCurrentVictoryToken();
    engineRef.current?.startLevel(id);
  };
  const handleSetPhase = (p: GamePhase) => engineRef.current?.setPhase(p);
  const handleRestart = () => {
    levelRunTokenRef.current = `${snap?.levelId ?? 1}-${Date.now()}`;
    adManager.resetCurrentVictoryToken();
    engineRef.current?.restartLevel();
  };
  const handleNextLevel = () => {
    const completedLevelId = snap?.levelId ?? 1;
    const nextLevelId = Math.min(80, completedLevelId + 1);
    adManager.showLevelEndAdIfEligible({
      completedLevelId,
      nextLevelId,
      onPauseGame: () => engineRef.current?.setAdPaused(true),
      onResumeGame: () => engineRef.current?.setAdPaused(false),
      onComplete: () => {
        levelRunTokenRef.current = `${nextLevelId}-${Date.now()}`;
        adManager.resetCurrentVictoryToken();
        engineRef.current?.nextLevel();
      },
    });
  };
  const handleWatchDoubleVictoryAd = () => {
    const coins = Math.max(50, snap?.levelCoinsEarned ?? 0);
    const skulls = Math.max(1, snap?.levelSkullsEarned ?? 0);
    adManager.showRewardedAd({
      placement: 'double_victory',
      label: 'Double Victory Loot',
      rewardSummary: `+${coins} Gold · +${skulls} Skulls`,
      onPauseGame: () => engineRef.current?.setAdPaused(true),
      onResumeGame: () => engineRef.current?.setAdPaused(false),
      onReward: () => engineRef.current?.doubleVictoryReward(),
    });
  };
  const handleWatchReviveAd = () => {
    adManager.showRewardedAd({
      placement: 'revive',
      label: 'Second Chance Revive',
      rewardSummary: '100% HP + 3.5s Diamond Shield',
      onPauseGame: () => engineRef.current?.setAdPaused(true),
      onResumeGame: () => engineRef.current?.setAdPaused(false),
      onReward: () => engineRef.current?.revivePlayer(),
    });
  };
  const handleWatchBonusGoldAd = () => {
    if (getBonusAdRemainingCooldown() > 0) return;
    adManager.showRewardedAd({
      placement: 'bonus_gold',
      label: 'Free War Chest',
      rewardSummary: '+250 Gold Coins',
      onPauseGame: () => engineRef.current?.setAdPaused(true),
      onResumeGame: () => engineRef.current?.setAdPaused(false),
      onReward: () => {
        markBonusAdClaimed();
        setBonusAdCooldown(getBonusAdRemainingCooldown());
        engineRef.current?.grantBonusAdReward(250, 0, 'Ad Reward: +250 Gold Coins!');
      },
    });
  };
  const handleWatchDailyBonusAd = () => {
    if (getBonusAdRemainingCooldown() > 0) return;
    adManager.showRewardedAd({
      placement: 'daily_bonus',
      label: 'Daily Sponsor Gift',
      rewardSummary: '+150 Gold · +2 Skulls',
      onPauseGame: () => engineRef.current?.setAdPaused(true),
      onResumeGame: () => engineRef.current?.setAdPaused(false),
      onReward: () => {
        markBonusAdClaimed();
        setBonusAdCooldown(getBonusAdRemainingCooldown());
        engineRef.current?.grantBonusAdReward(150, 2, 'Bonus Gift: +150g · +2 Skulls!');
      },
    });
  };
  const handlePurchaseRemoveAds = async () => {
    const res = await purchaseRemoveAdsUpgrade();
    setAdsRemoved(res.adsRemoved);
    return res.message;
  };
  const handleRestorePurchases = async () => {
    const res = await restoreRemoveAdsPurchases();
    setAdsRemoved(res.adsRemoved);
    return res.message;
  };
  const handleResetRemoveAdsStub = () => {
    resetRemoveAdsStub();
    setAdsRemoved(false);
  };
  const handleSetAdConsent = (status: 'granted' | 'denied') => {
    adManager.applyConsent(status);
    setConsentStatus(status);
  };
  const handleSelectArrow = (t: ArrowType) => engineRef.current?.selectArrow(t);
  const handleToggleMute = () => engineRef.current?.toggleMute();
  const handleToggleTrajectory = () => engineRef.current?.toggleTrajectory();
  const handleSetSfxVolume = (v: number) => engineRef.current?.setSfxVolume(v);
  const handleSetMusicVolume = (v: number) => engineRef.current?.setMusicVolume(v);
  const handleSetGraphicsQuality = (q: GraphicsQuality) => engineRef.current?.setGraphicsQuality(q);
  const handleSetCameraSensitivity = (v: number) => engineRef.current?.setCameraSensitivity(v);
  const handleSetControlSensitivity = (v: number) => engineRef.current?.setControlSensitivity(v);
  const handleSetMobileControlsMode = (m: MobileControlsMode) => engineRef.current?.setMobileControlsMode(m);
  const handleToggleDamageNumbers = () => engineRef.current?.toggleDamageNumbers();
  const handleToggleCameraShake = () => engineRef.current?.toggleCameraShake();
  const handleSetMobileButtonScale = (v: number) => engineRef.current?.setMobileButtonScale(v);
  const handleSetUiScale = (v: number) => engineRef.current?.setUiScale(v);
  const handleRestoreDefaults = () => engineRef.current?.restoreDefaultSettings();
  const handleRenamePlayer = (name: string) => engineRef.current?.setPlayerName(name);
  const handleClaimDaily = () => engineRef.current?.claimDailyReward();
  const handleResetProgress = () => engineRef.current?.resetProgress();
  const handleBuyUpgrade = (k: keyof UpgradeState) => engineRef.current?.buyUpgrade(k);
  const handleBuyArrows = (t: ArrowType) => engineRef.current?.buyArrowBundle(t);
  const handleBuyArrowsWithSkulls = (t: ArrowType) => engineRef.current?.buyArrowWithSkulls(t);
  const handleSelectSkin = (s: PlayerSkinId) => engineRef.current?.selectSkin(s);
  const handleMobileMove = (dir: number) => engineRef.current?.setMobileMove(dir);
  const handleMobileDown = (active: boolean) => engineRef.current?.setMobileDown(active);
  const handleMobileJump = () => engineRef.current?.triggerMobileJump();
  const handleQuickShoot = () => engineRef.current?.triggerQuickShoot();
  const handleCycleSpecial = () => engineRef.current?.cycleSpecialArrow();
  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#090D16] select-none"
      style={{ ['--ui-scale' as string]: snap?.uiScale ?? 1 }}
    >
      {/* Isolated WebGL canvas mount container */}
      <div
        ref={mountRef}
        className="w-full h-full cursor-crosshair"
        aria-label="Ragdoll Archers 3D arena"
      />

      {snap && snap.phase === GamePhase.PLAYING && (
        <GameHUD
          snap={snap}
          onSelectArrow={handleSelectArrow}
          onPause={() => handleSetPhase(GamePhase.PAUSED)}
          onMobileMove={handleMobileMove}
          onMobileDown={handleMobileDown}
          onMobileJump={handleMobileJump}
          onQuickShoot={handleQuickShoot}
          onCycleSpecial={handleCycleSpecial}
          onTriggerUltimate={() => engineRef.current?.triggerUltimateAttack()}
        />
      )}

      {snap && snap.phase !== GamePhase.PLAYING && (
        <OverlayMenus
          snap={snap}
          isFullscreen={isFullscreen}
          onStartLevel={handleStartLevel}
          onSetPhase={handleSetPhase}
          onSelectArrow={handleSelectArrow}
          onRestart={handleRestart}
          onNextLevel={handleNextLevel}
          onBuyUpgrade={handleBuyUpgrade}
          onBuyArrows={handleBuyArrows}
          onBuyArrowsWithSkulls={handleBuyArrowsWithSkulls}
          onToggleMute={handleToggleMute}
          onToggleTrajectory={handleToggleTrajectory}
          onToggleFullscreen={handleToggleFullscreen}
          onSetSfxVolume={handleSetSfxVolume}
          onSetMusicVolume={handleSetMusicVolume}
          onSetGraphicsQuality={handleSetGraphicsQuality}
          onSetCameraSensitivity={handleSetCameraSensitivity}
          onSetControlSensitivity={handleSetControlSensitivity}
          onSetMobileControlsMode={handleSetMobileControlsMode}
          onToggleDamageNumbers={handleToggleDamageNumbers}
          onToggleCameraShake={handleToggleCameraShake}
          onSetMobileButtonScale={handleSetMobileButtonScale}
          onSetUiScale={handleSetUiScale}
          onRestoreDefaults={handleRestoreDefaults}
          onRenamePlayer={handleRenamePlayer}
          onClaimDaily={handleClaimDaily}
          onResetProgress={handleResetProgress}
          onSelectSkin={handleSelectSkin}
          bonusAdCooldown={bonusAdCooldown}
          onWatchDoubleVictoryAd={handleWatchDoubleVictoryAd}
          onWatchReviveAd={handleWatchReviveAd}
          onWatchBonusGoldAd={handleWatchBonusGoldAd}
          onWatchDailyBonusAd={handleWatchDailyBonusAd}
          adsRemoved={adsRemoved}
          consentStatus={consentStatus}
          onPurchaseRemoveAds={handlePurchaseRemoveAds}
          onRestorePurchases={handleRestorePurchases}
          onResetRemoveAdsStub={handleResetRemoveAdsStub}
          onSetAdConsent={handleSetAdConsent}
        />
      )}

      <OfflineIndicator />
      <AdOverlay request={activeAd} onDismiss={() => setActiveAd(null)} />
      <AdConsentPrompt
        visible={Boolean(snap && snap.phase !== GamePhase.PLAYING && adManager.shouldShowConsentPrompt())}
        onAccept={() => handleSetAdConsent('granted')}
        onDecline={() => handleSetAdConsent('denied')}
      />

      {/* Dramatic AAA Arena Boot Screen */}
      {showLoader && (
        <div
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 transition-opacity duration-500 ${
            loaderFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
          style={{
            background:
              'radial-gradient(circle at 50% 42%, #1B2540 0%, #0D1322 52%, #060910 100%)',
          }}
        >
          {/* Ambient Ember Glow Behind Emblem */}
          <div
            className="pulse-glow pointer-events-none absolute w-72 h-72 rounded-full blur-3xl opacity-45"
            style={{
              background: 'radial-gradient(circle, rgba(255,107,43,0.55) 0%, rgba(245,196,81,0.22) 45%, transparent 72%)',
            }}
          />

          {/* Sharp Custom Bow & Flame Crest */}
          <div className="relative mb-4 w-20 h-20 flex items-center justify-center">
            <svg viewBox="0 0 80 80" className="w-full h-full drop-shadow-[0_0_24px_rgba(245,196,81,0.55)]">
              <defs>
                <linearGradient id="crestGold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFF2BE" />
                  <stop offset="50%" stopColor="#F5A623" />
                  <stop offset="100%" stopColor="#D95B16" />
                </linearGradient>
              </defs>
              <path d="M26 12 C56 20, 56 60, 26 68" fill="none" stroke="url(#crestGold)" strokeWidth="5" strokeLinecap="round" />
              <line x1="26" y1="13" x2="26" y2="67" stroke="#E2E8F0" strokeWidth="1.8" strokeOpacity="0.85" />
              <line x1="12" y1="40" x2="66" y2="40" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
              <polygon points="72,40 58,33 61,40 58,47" fill="url(#crestGold)" />
              <polygon points="10,40 18,35 16,40 18,45" fill="#F5C451" />
            </svg>
          </div>

          <div
            className="relative font-display text-4xl sm:text-6xl font-bold tracking-wider uppercase text-center leading-none"
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FFE07D 52%, #FF6B2B 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 6px 24px rgba(255,107,43,0.38))',
            }}
          >
            RAGDOLL ARCHERS
          </div>
          <div className="relative flex items-center gap-3 w-64 mt-2.5 mb-7">
            <span className="ember-divider flex-1" />
            <span className="font-display text-xs font-bold tracking-[0.34em] uppercase text-[#38BDF8] whitespace-nowrap">
              EPIC BATTLE
            </span>
            <span className="ember-divider flex-1" />
          </div>

          <div className="relative w-64 h-2 rounded-full overflow-hidden bg-black/70 border border-[#F5C451]/35 shadow-inner">
            <div
              className="loader-sweep absolute inset-y-0 w-1/2 rounded-full"
              style={{
                background: 'linear-gradient(90deg, transparent, #FF6B2B, #FFE07D, #38BDF8, transparent)',
              }}
            />
          </div>
          <div className="relative mt-4 text-[11px] font-mono-num uppercase tracking-[0.22em] text-slate-400">
            Entering 16 Worlds · 80 Levels
          </div>
        </div>
      )}
    </div>
  );
}
