import React, { useMemo } from 'react';
import type { CharacterId, WinMode } from '../types/game';
import { VictoryPodiumArt } from './icons/CharacterArt';
import { IconShuffle, IconSparkle, IconTrophyMini } from './icons/UiIcons';

interface VictoryModalProps {
  playerName: string;
  character: CharacterId;
  winMode: WinMode;
  subtitle?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  onPlayAgain: () => void;
  onKeepColouring: () => void;
}

const CONFETTI_COLORS = ['#FF6B6B', '#FFD447', '#4ECDC4', '#7C8CF8', '#FF8FA3', '#56C271'];

export const VictoryModal: React.FC<VictoryModalProps> = ({
  playerName,
  character,
  winMode,
  subtitle,
  primaryLabel = 'Play Again',
  secondaryLabel = 'Keep Colouring',
  onPlayAgain,
  onKeepColouring,
}) => {
  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 34 }, (_, idx) => ({
        id: idx,
        left: `${(idx * 29 + 7) % 98}%`,
        delay: `${((idx * 17) % 24) * 0.1}s`,
        duration: `${2.8 + ((idx * 13) % 18) * 0.12}s`,
        color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
        isRibbon: idx % 3 === 0,
        size: 8 + (idx % 4) * 3,
      })),
    []
  );

  const displayName = playerName.trim() || 'Super Star';

  return (
    <div className="victory-overlay" role="dialog" aria-modal="true" aria-labelledby="victory-title">
      {/* Falling Animated Confetti & Ribbons */}
      <div className="confetti-rain" aria-hidden="true">
        {confettiPieces.map((p) => (
          <span
            key={p.id}
            className={`confetti-piece ${p.isRibbon ? 'is-ribbon' : ''}`}
            style={
              {
                left: p.left,
                animationDelay: p.delay,
                animationDuration: p.duration,
                backgroundColor: p.color,
                width: p.isRibbon ? `${p.size * 0.55}px` : `${p.size}px`,
                height: p.isRibbon ? `${p.size * 1.9}px` : `${p.size}px`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Pastel Sky-Blue Celebration Card */}
      <div className="victory-card">
        <div className="victory-badge">
          <IconTrophyMini />
          <span>{winMode === 'full-card' ? 'Full Card Champion!' : '5 in a Row Winner!'}</span>
        </div>

        <h2 id="victory-title" className="victory-heading">
          BINGO!
        </h2>
        <p className="victory-sub">{subtitle ?? `Way to go, ${displayName}!`}</p>

        <div className="victory-stage">
          <VictoryPodiumArt character={character} />
        </div>

        <div className="victory-actions">
          <button type="button" className="victory-btn victory-btn-primary" onClick={onPlayAgain}>
            <IconShuffle />
            <span>{primaryLabel}</span>
          </button>
          <button type="button" className="victory-btn victory-btn-secondary" onClick={onKeepColouring}>
            <IconSparkle />
            <span>{secondaryLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
