import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`btn-arcane clip-game-sm px-3.5 py-2 text-xs font-display font-bold uppercase flex items-center justify-center gap-2 cursor-pointer ${className}`}
      >
        <Download className="w-3.5 h-3.5" />
        <span>Install Game App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`btn-steel rounded-xl px-3.5 py-2 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer ${className}`}
        >
          <Download className="w-3.5 h-3.5 text-[#38BDF8]" />
          <span>Install on iPhone / iPad</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="game-panel clip-game-md w-full max-w-sm p-5 text-left space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold uppercase text-[#FFE07D]">
                  Install on iOS
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
                  aria-label="Close install guide"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.<br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.<br />
                3. Launch <strong>Ragdoll 3D</strong> fullscreen anytime — even offline!
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="btn-ember clip-game-sm w-full py-2 font-display font-bold text-xs uppercase cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      className="fixed top-2 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-amber-950/90 border border-amber-400/60 px-3 py-1 text-[10px] font-mono-num font-bold text-amber-200 shadow-lg pointer-events-none"
      role="status"
      aria-live="polite"
    >
      <WifiOff className="w-3 h-3 text-amber-400 shrink-0" />
      <span>Offline Mode · Saved Locally</span>
    </div>
  );
};
