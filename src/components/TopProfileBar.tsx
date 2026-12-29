import React, { useState } from 'react';
import { Check, Coins, Crown, Pencil, Settings, Skull, Volume2, VolumeX } from 'lucide-react';
import { GameSnapshot } from '../game/types';
import playerAvatarImg from '../assets/images/player_avatar_archer_1798431970096.jpg';

export const PLAYER_AVATAR_URL = playerAvatarImg;

interface TopProfileBarProps {
  snap: GameSnapshot;
  onOpenSettings: () => void;
  onToggleMute: () => void;
  onRenamePlayer: (name: string) => void;
}

export const TopProfileBar: React.FC<TopProfileBarProps> = ({
  snap,
  onOpenSettings,
  onToggleMute,
  onRenamePlayer,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(snap.playerName);
  const xpPct = Math.max(0, Math.min(100, (snap.playerXp / Math.max(1, snap.playerXpNext)) * 100));

  const saveName = () => {
    const trimmed = draft.trim();
    if (trimmed) onRenamePlayer(trimmed);
    setEditing(false);
  };

  return (
    <header className="pointer-events-auto w-full flex items-center justify-between gap-2 sm:gap-4">
      {/* LEFT: Avatar + Name + Level + XP Bar */}
      <div className="glass-gold flex items-center gap-2.5 sm:gap-3 px-2.5 py-2 sm:px-3.5 sm:py-2 rounded-xl min-w-0">
        <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-lg overflow-hidden border border-amber-300/60 bg-stone-900 shrink-0 shadow-[0_0_12px_rgba(245,179,66,0.22)]">
          <img
            src={PLAYER_AVATAR_URL}
            alt="Player archer avatar"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top"
          />
          <div className="absolute bottom-0 right-0 px-1 py-px bg-stone-950/90 border-t border-l border-amber-300/50 text-[9px] font-mono-num font-bold text-amber-300 leading-none">
            {snap.playerLevel}
          </div>
        </div>

        <div className="min-w-0 w-32 sm:w-44">
          <div className="flex items-center gap-1.5">
            {editing ? (
              <div className="flex items-center gap-1 w-full">
                <input
                  type="text"
                  value={draft}
                  maxLength={18}
                  autoFocus
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') saveName();
                    if (e.key === 'Escape') setEditing(false);
                  }}
                  className="w-full bg-stone-950/90 border border-amber-300/50 rounded px-1.5 py-0.5 text-xs text-amber-100 outline-none"
                />
                <button
                  type="button"
                  onClick={saveName}
                  aria-label="Save player name"
                  className="text-amber-300 hover:text-amber-200 cursor-pointer shrink-0"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <>
                <span className="font-display font-bold text-xs sm:text-sm text-amber-100 truncate">
                  {snap.playerName}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(snap.playerName);
                    setEditing(true);
                  }}
                  aria-label="Edit player name"
                  className="text-stone-400 hover:text-amber-300 transition-colors cursor-pointer shrink-0"
                >
                  <Pencil className="w-3 h-3" />
                </button>
              </>
            )}
          </div>

          <div className="mt-1 flex items-center gap-2">
            <div className="hud-well h-1.5 flex-1 rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-300 rounded-full"
                style={{
                  width: `${xpPct}%`,
                  background: 'linear-gradient(90deg, #d97706 0%, #f59e0b 55%, #fde047 100%)',
                }}
              />
            </div>
            <span className="font-mono-num text-[9px] sm:text-[10px] text-amber-200/85 shrink-0">
              Lv.{snap.playerLevel} · {Math.round(xpPct)}%
            </span>
          </div>
          {snap.playerTitle && (
            <div className="mt-0.5 inline-flex items-center gap-1 text-[9px] font-display font-bold tracking-wider uppercase text-amber-300 truncate max-w-full">
              <Crown className="w-2.5 h-2.5 text-amber-400 shrink-0" />
              <span className="truncate">{snap.playerTitle}</span>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Coins + Skulls + Settings + Sound */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div className="glass-gold flex items-center gap-2.5 sm:gap-3.5 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl text-xs sm:text-sm font-mono-num font-bold">
          <span className="flex items-center gap-1.5 text-amber-300" title="Gold Coins">
            <Coins className="w-4 h-4 text-amber-400" />
            <span>{snap.coins}</span>
          </span>
          <span className="h-4 w-px bg-amber-300/20" />
          <span className="flex items-center gap-1.5 text-rose-200" title="Skulls">
            <Skull className="w-4 h-4 text-rose-400" />
            <span>{snap.skulls}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Settings"
          className="btn-slate h-10 w-10 rounded-xl flex items-center justify-center cursor-pointer"
        >
          <Settings className="w-4 h-4 text-amber-200" />
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={snap.muted ? 'Unmute audio' : 'Mute audio'}
          className="btn-slate h-10 w-10 rounded-xl flex items-center justify-center cursor-pointer"
        >
          {snap.muted ? (
            <VolumeX className="w-4 h-4 text-stone-400" />
          ) : (
            <Volume2 className="w-4 h-4 text-amber-300" />
          )}
        </button>
      </div>
    </header>
  );
};
