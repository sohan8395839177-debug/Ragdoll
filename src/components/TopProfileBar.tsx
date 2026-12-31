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
      {/* LEFT: Sleek Obsidian Commander Badge */}
      <div className="game-glass clip-game-sm flex items-center gap-2 sm:gap-3 px-2 py-1.5 sm:px-3.5 sm:py-2 min-w-0">
        <div className="relative w-8 h-8 sm:w-10 sm:h-10 lg:w-11 lg:h-11 rounded-lg overflow-hidden border-2 border-[#F5C451] bg-slate-900 shrink-0 shadow-[0_0_16px_rgba(245,196,81,0.35)]">
          <img
            src={PLAYER_AVATAR_URL}
            alt="Player archer avatar"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top"
          />
          <div className="absolute bottom-0 right-0 px-1 py-px bg-gradient-to-r from-[#FF6B2B] to-[#F5A623] text-[8px] sm:text-[9px] font-mono-num font-bold text-slate-950 leading-tight rounded-tl-md">
            {snap.playerLevel}
          </div>
        </div>

        <div className="min-w-0 w-28 sm:w-40 lg:w-44">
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
                  className="w-full bg-slate-950/90 border border-[#F5C451]/70 rounded px-1.5 py-0.5 text-xs font-semibold text-white outline-none"
                />
                <button
                  type="button"
                  onClick={saveName}
                  aria-label="Save player name"
                  className="text-[#F5C451] hover:text-white cursor-pointer shrink-0"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <>
                <span className="font-display font-bold text-xs sm:text-sm text-white truncate tracking-wide leading-tight">
                  {snap.playerName}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(snap.playerName);
                    setEditing(true);
                  }}
                  aria-label="Edit player name"
                  className="text-slate-400 hover:text-[#F5C451] transition-colors cursor-pointer shrink-0"
                >
                  <Pencil className="w-3 h-3" />
                </button>
              </>
            )}
          </div>

          <div className="mt-0.5 sm:mt-1 flex items-center gap-1.5 sm:gap-2">
            <div className="game-well h-1.5 flex-1 rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-300 rounded-full"
                style={{
                  width: `${xpPct}%`,
                  background: 'linear-gradient(90deg, #2563EB 0%, #38BDF8 65%, #BAE6FD 100%)',
                  boxShadow: '0 0 8px rgba(56,189,248,0.6)',
                }}
              />
            </div>
            <span className="font-mono-num text-[9px] sm:text-[10px] font-bold text-sky-300 shrink-0">
              {Math.round(xpPct)}%
            </span>
          </div>
          {snap.playerTitle && (
            <div className="landscape-hide-short mt-0.5 inline-flex items-center gap-1 text-[9px] font-display font-bold tracking-wider uppercase text-[#F5C451] truncate max-w-full">
              <Crown className="w-2.5 h-2.5 text-[#F5C451] shrink-0" />
              <span className="truncate">{snap.playerTitle}</span>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Gold + Skulls + Chrome Icon Buttons */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div className="game-glass clip-game-sm flex items-center gap-2 sm:gap-3.5 px-2.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-mono-num font-bold">
          <span className="flex items-center gap-1 sm:gap-1.5 text-[#FFE07D]" title="Gold Coins">
            <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#F5C451] drop-shadow-[0_0_6px_rgba(245,196,81,0.7)]" />
            <span>{snap.coins}</span>
          </span>
          <span className="h-3.5 w-px bg-white/15" />
          <span className="flex items-center gap-1 sm:gap-1.5 text-rose-300" title="Skulls">
            <Skull className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-400 drop-shadow-[0_0_6px_rgba(244,63,94,0.7)]" />
            <span>{snap.skulls}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Settings"
          className="btn-steel h-8 w-8 sm:h-10 sm:w-10 rounded-xl flex items-center justify-center cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#F5C451]" />
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={snap.muted ? 'Unmute audio' : 'Mute audio'}
          className="btn-steel h-8 w-8 sm:h-10 sm:w-10 rounded-xl flex items-center justify-center cursor-pointer"
        >
          {snap.muted ? (
            <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#38BDF8]" />
          )}
        </button>
      </div>
    </header>
  );
};
