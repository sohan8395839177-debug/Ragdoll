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
  UpgradeState,
} from './game/types';
import { GameHUD } from './components/GameHUD';
import { OverlayMenus } from './components/OverlayMenus';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RagdollArchersEngine | null>(null);
  const [snap, setSnap] = useState<GameSnapshot | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showLoader, setShowLoader] = useState(true);
  const [loaderFading, setLoaderFading] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new RagdollArchersEngine(container, (nextSnap) => {
      setSnap(nextSnap);
    });
    engineRef.current = engine;

    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);

    // Smooth cinematic boot screen fade once 3D world is mounted
    const fadeTimer = window.setTimeout(() => setLoaderFading(true), 550);
    const hideTimer = window.setTimeout(() => setShowLoader(false), 1080);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
      document.removeEventListener('fullscreenchange', onFsChange);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStartLevel = (id: number) => engineRef.current?.startLevel(id);
  const handleSetPhase = (p: GamePhase) => engineRef.current?.setPhase(p);
  const handleRestart = () => engineRef.current?.restartLevel();
  const handleNextLevel = () => engineRef.current?.nextLevel();
  const handleSelectArrow = (t: ArrowType) => engineRef.current?.selectArrow(t);
  const handleToggleMute = () => engineRef.current?.toggleMute();
  const handleToggleTrajectory = () => engineRef.current?.toggleTrajectory();
  const handleSetSfxVolume = (v: number) => engineRef.current?.setSfxVolume(v);
  const handleSetMusicVolume = (v: number) => engineRef.current?.setMusicVolume(v);
  const handleSetGraphicsQuality = (q: GraphicsQuality) => engineRef.current?.setGraphicsQuality(q);
  const handleSetCameraSensitivity = (v: number) => engineRef.current?.setCameraSensitivity(v);
  const handleSetControlSensitivity = (v: number) => engineRef.current?.setControlSensitivity(v);
  const handleSetMobileControlsMode = (m: MobileControlsMode) => engineRef.current?.setMobileControlsMode(m);
  const handleRenamePlayer = (name: string) => engineRef.current?.setPlayerName(name);
  const handleClaimDaily = () => engineRef.current?.claimDailyReward();
  const handleResetProgress = () => engineRef.current?.resetProgress();
  const handleBuyUpgrade = (k: keyof UpgradeState) => engineRef.current?.buyUpgrade(k);
  const handleBuyArrows = (t: ArrowType) => engineRef.current?.buyArrowBundle(t);
  const handleBuyArrowsWithSkulls = (t: ArrowType) => engineRef.current?.buyArrowWithSkulls(t);
  const handleMobileMove = (dir: number) => engineRef.current?.setMobileMove(dir);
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
    <div className="relative w-full h-full overflow-hidden bg-[#0a0807] select-none">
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
          onMobileJump={handleMobileJump}
          onQuickShoot={handleQuickShoot}
          onCycleSpecial={handleCycleSpecial}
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
          onRenamePlayer={handleRenamePlayer}
          onClaimDaily={handleClaimDaily}
          onResetProgress={handleResetProgress}
        />
      )}

      {/* Premium Gold Loading Screen */}
      {showLoader && (
        <div
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 transition-opacity duration-500 ${
            loaderFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
          style={{
            background:
              'radial-gradient(circle at 50% 45%, #241910 0%, #0d0a08 68%, #070504 100%)',
          }}
        >
          <div
            className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-center"
            style={{
              background: 'linear-gradient(180deg, #fff9e6 0%, #f5cf76 58%, #c9851e 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            RAGDOLL ARCHERS
          </div>
          <div className="font-display text-xs tracking-[0.4em] uppercase text-amber-300/90 mt-2 mb-6">
            EPIC BATTLE
          </div>
          <div className="relative w-56 h-1.5 rounded-full overflow-hidden bg-stone-900 border border-amber-300/25">
            <div
              className="loader-sweep absolute inset-y-0 w-1/2 rounded-full"
              style={{
                background: 'linear-gradient(90deg, transparent, #f5c956, #fb923c, transparent)',
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
