import React, { useEffect, useState } from 'react';
import { ITEM_MAP } from '../data/items';
import type { BingoCell, CharacterId, WinMode } from '../types/game';
import { BingoArt } from './icons/BingoArt';
import { CharacterAvatar } from './icons/CharacterArt';
import { IconStarMini } from './icons/UiIcons';

interface BingoBoardProps {
  board: BingoCell[];
  cardId: string;
  playerName: string;
  character: CharacterId;
  winMode: WinMode;
  winningIndices: number[];
  lastMarkedIndex: number | null;
  lastMarkedNonce: number;
  lockedShakeIndex: number | null;
  lockedShakeNonce: number;
  lockedMessage: string | null;
  onToggleCell: (index: number) => void;
}

const SPARKLE_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export const BingoBoard: React.FC<BingoBoardProps> = ({
  board,
  cardId,
  playerName,
  character,
  winMode,
  winningIndices,
  lastMarkedIndex,
  lastMarkedNonce,
  lockedShakeIndex,
  lockedShakeNonce,
  lockedMessage,
  onToggleCell,
}) => {
  const [burstingIndex, setBurstingIndex] = useState<number | null>(null);
  const [shakingIndex, setShakingIndex] = useState<number | null>(null);

  useEffect(() => {
    if (lastMarkedIndex === null) return;
    setBurstingIndex(lastMarkedIndex);
    const timer = window.setTimeout(() => {
      setBurstingIndex((curr) => (curr === lastMarkedIndex ? null : curr));
    }, 650);
    return () => window.clearTimeout(timer);
  }, [lastMarkedIndex, lastMarkedNonce]);

  useEffect(() => {
    if (lockedShakeIndex === null) return;
    setShakingIndex(lockedShakeIndex);
    const timer = window.setTimeout(() => {
      setShakingIndex((curr) => (curr === lockedShakeIndex ? null : curr));
    }, 460);
    return () => window.clearTimeout(timer);
  }, [lockedShakeIndex, lockedShakeNonce]);

  const freeCell = board[12];
  const showFreePrompt = freeCell && !freeCell.marked;
  const markedCount = board.filter((c) => c.marked).length;
  const winSet = new Set(winningIndices);

  return (
    <div className="bingo-card-frame">
      <div className="bingo-card-dashed">
        {/* Compact Card Header */}
        <div className="board-meta-bar">
          <div className="board-player-pill">
            <span className="board-mini-avatar">
              <CharacterAvatar character={character} />
            </span>
            <span className="board-player-name">{playerName.trim() || 'Player 1'}</span>
            <span className="board-card-id">{cardId}</span>
          </div>

          {lockedMessage ? (
            <div className="locked-feedback-pill" role="status" aria-live="polite">
              <span>{lockedMessage}</span>
            </div>
          ) : showFreePrompt ? (
            <div className="free-prompt-pill" role="status">
              <IconStarMini className="prompt-star-icon" />
              <span>Tap the FREE star first!</span>
            </div>
          ) : (
            <div className="board-status-pill">
              <span>{winMode === 'full-card' ? 'Full Card' : '5 in a Row'}</span>
              <span className="dot-sep">•</span>
              <span>{markedCount}/25 coloured</span>
            </div>
          )}
        </div>

        {/* 5x5 Magic Colouring Grid */}
        <div className="bingo-grid" role="grid" aria-label="5 by 5 Christmas Bingo card">
          {board.map((cell) => {
            const item = ITEM_MAP[cell.itemId];
            const isWinning = winSet.has(cell.index);
            const isBursting = burstingIndex === cell.index;
            const isShaking = shakingIndex === cell.index;
            const shouldPulseFree = cell.isFree && !cell.marked;

            return (
              <button
                key={`${cell.index}-${cell.itemId}`}
                type="button"
                role="gridcell"
                aria-pressed={cell.marked}
                aria-label={`${item.label}${cell.marked ? ', coloured' : ', not coloured'}`}
                className={[
                  'bingo-tile',
                  cell.marked ? 'is-marked' : 'is-unmarked',
                  cell.isFree ? 'is-free-tile' : '',
                  shouldPulseFree ? 'is-free-nudge' : '',
                  isBursting ? 'is-bursting' : '',
                  isShaking ? 'is-locked-shake' : '',
                  isWinning ? 'is-winning' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={
                  {
                    '--tile-pastel': item.pastelBg,
                    '--tile-splash': item.splashColor,
                  } as React.CSSProperties
                }
                onClick={() => onToggleCell(cell.index)}
              >
                {cell.isFree && <span className="free-inner-border" aria-hidden="true" />}

                {/* Magic paint splash & radial sparkles on mark */}
                {isBursting && (
                  <span className="paint-burst-layer" aria-hidden="true">
                    <span className="paint-ripple" />
                    {SPARKLE_ANGLES.map((deg) => (
                      <span
                        key={deg}
                        className="burst-dot"
                        style={{ '--angle': `${deg}deg` } as React.CSSProperties}
                      />
                    ))}
                  </span>
                )}

                <span className="bingo-tile-art">
                  <BingoArt itemId={cell.itemId} colored={cell.marked} />
                </span>

                <span className="bingo-tile-label">
                  {cell.isFree ? (
                    <>
                      <span className="free-mini-star" aria-hidden="true">
                        ★
                      </span>{' '}
                      FREE
                    </>
                  ) : (
                    item.label
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
