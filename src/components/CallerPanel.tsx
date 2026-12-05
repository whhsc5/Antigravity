import React, { useState } from 'react';
import { CALLABLE_ITEMS, ITEM_MAP } from '../data/items';
import type {
  AutoCallInterval,
  CallableItemId,
  ConnectedPlayer,
  RoomConnectionStatus,
} from '../types/game';
import { BingoArt } from './icons/BingoArt';
import { CharacterAvatar } from './icons/CharacterArt';
import {
  IconCheck,
  IconClose,
  IconGrid,
  IconMegaphone,
  IconPause,
  IconPlay,
  IconShuffle,
  IconSpeakerOff,
  IconSpeakerOn,
} from './icons/UiIcons';

interface CallerPanelProps {
  variant: 'full' | 'side' | 'compact-bar';
  calledIds: CallableItemId[];
  remainingCount: number;
  autoCall: AutoCallInterval;
  autoPaused: boolean;
  countdownProgress: number;
  muted: boolean;
  onCallNext: () => void;
  onReplayVoice: () => void;
  onSetAutoCall: (interval: AutoCallInterval) => void;
  onTogglePause: () => void;
  onRequestResetDeck: () => void;
  onOpenDrawer?: () => void;
  onCloseDrawer?: () => void;
  isDrawer?: boolean;
  roomCode?: string;
  roomStatus?: RoomConnectionStatus;
  connectedPlayers?: ConnectedPlayer[];
  onOpenInvite?: () => void;
}

const AUTO_OPTIONS: Array<{ value: AutoCallInterval; label: string }> = [
  { value: 'manual', label: 'Manual' },
  { value: 6, label: '6s' },
  { value: 10, label: '10s' },
  { value: 15, label: '15s' },
];

export const CallerPanel: React.FC<CallerPanelProps> = ({
  variant,
  calledIds,
  remainingCount,
  autoCall,
  autoPaused,
  countdownProgress,
  muted,
  onCallNext,
  onReplayVoice,
  onSetAutoCall,
  onTogglePause,
  onRequestResetDeck,
  onOpenDrawer,
  onCloseDrawer,
  isDrawer = false,
  roomCode,
  roomStatus,
  connectedPlayers = [],
  onOpenInvite,
}) => {
  const [showAllSheet, setShowAllSheet] = useState(false);

  const currentId = calledIds.length > 0 ? calledIds[calledIds.length - 1] : null;
  const currentItem = currentId ? ITEM_MAP[currentId] : null;
  const previousIds = calledIds.slice(0, -1).reverse();
  const isFinished = remainingCount === 0;
  const calledSet = new Set(calledIds);

  // Compact top bar for portrait Card + Caller mode
  if (variant === 'compact-bar') {
    return (
      <div className="caller-compact-bar">
        <button
          type="button"
          className="compact-called-preview"
          onClick={currentItem ? onReplayVoice : onCallNext}
          aria-label={currentItem ? `Hear ${currentItem.label} again` : 'Call first picture'}
        >
          <span className="compact-art-bubble">
            {currentItem ? (
              <BingoArt itemId={currentItem.id} colored={true} className="caller-art-wiggle" />
            ) : (
              <BingoArt itemId="bell" colored={true} />
            )}
          </span>
          <span className="compact-called-text">
            <small>
              {currentItem ? `Called (${calledIds.length}/32) • Tap to hear` : 'Ready to call!'}
            </small>
            <strong>{currentItem ? currentItem.label : 'Tap Next to Call'}</strong>
          </span>
        </button>

        <div className="compact-caller-actions">
          <button
            type="button"
            className="btn-call-next compact-next-btn"
            onClick={isFinished ? onRequestResetDeck : onCallNext}
          >
            <IconMegaphone />
            <span>{isFinished ? 'Restart' : 'Next'}</span>
          </button>
          {onOpenDrawer && (
            <button
              type="button"
              className="btn-soft-pill compact-expand-btn"
              onClick={onOpenDrawer}
              aria-label="Open full caller screen"
            >
              Big View
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`caller-panel caller-${variant} ${isDrawer ? 'is-drawer' : ''}`}>
      <div className="caller-header-row">
        <div className="caller-title-pill">
          <IconMegaphone />
          <span>See &amp; Hear Caller</span>
          <span className="caller-count-badge">{calledIds.length} / 32</span>
        </div>

        <div className="caller-header-tools">
          {variant === 'full' && !isDrawer && roomCode && onOpenInvite && (
            <button
              type="button"
              className="btn-soft-pill room-code-pill-btn"
              onClick={onOpenInvite}
              title="Show QR Code and Room Link for kids' iPads"
            >
              <span className={`mini-led is-${roomStatus ?? 'idle'}`} />
              <span>Room {roomCode}</span>
              <span className="room-pill-sub">QR</span>
            </button>
          )}
          {variant === 'full' && (
            <button
              type="button"
              className="btn-soft-pill"
              onClick={() => setShowAllSheet((prev) => !prev)}
            >
              <IconGrid />
              <span>{showAllSheet ? 'Caller Card' : 'All 32'}</span>
            </button>
          )}
          <button
            type="button"
            className="btn-soft-pill"
            onClick={onRequestResetDeck}
            title="Shuffle a new calling deck"
          >
            <IconShuffle />
            <span>Reset</span>
          </button>
          {isDrawer && onCloseDrawer && (
            <button
              type="button"
              className="icon-pill-btn"
              onClick={onCloseDrawer}
              aria-label="Close caller drawer"
            >
              <IconClose />
            </button>
          )}
        </div>
      </div>

      {variant === 'full' && !isDrawer && connectedPlayers.length > 0 && !showAllSheet && (
        <div className="caller-live-players" aria-label="Connected family players">
          {connectedPlayers.map((p) => (
            <div key={p.playerId} className={`live-player-badge ${p.hasWon ? 'is-winner' : ''}`}>
              <span className="live-player-avatar">
                <CharacterAvatar character={p.character} />
              </span>
              <span className="live-player-name">{p.name}</span>
              <span className="live-player-score">{p.markedCount}/25</span>
            </div>
          ))}
        </div>
      )}

      {showAllSheet && variant === 'full' ? (
        <div className="calling-sheet-grid" aria-label="All 32 Christmas pictures checklist">
          {CALLABLE_ITEMS.map((item) => {
            const wasCalled = calledSet.has(item.id as CallableItemId);
            return (
              <div
                key={item.id}
                className={`sheet-mini-cell ${wasCalled ? 'is-called' : ''}`}
                style={{ '--tile-pastel': item.pastelBg } as React.CSSProperties}
              >
                <span className="sheet-check-box" aria-hidden="true">
                  {wasCalled && <IconCheck />}
                </span>
                <span className="sheet-mini-art">
                  <BingoArt itemId={item.id} colored={wasCalled} />
                </span>
                <span className="sheet-mini-label">{item.label}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <>
          {/* Warm Pastel Cream Animated Calling Card */}
          <button
            key={currentId ?? 'empty'}
            type="button"
            className={`caller-stage-card ${currentItem ? 'has-item' : ''}`}
            onClick={currentItem ? onReplayVoice : onCallNext}
            aria-label={
              currentItem
                ? `${currentItem.label}. Tap to hear again.`
                : 'Tap to call the first Christmas picture.'
            }
          >
            <div className="caller-stage-art">
              {currentItem ? (
                <BingoArt itemId={currentItem.id} colored={true} className="caller-art-wiggle" />
              ) : (
                <BingoArt itemId="gingerbread-man" colored={true} className="caller-art-idle" />
              )}
            </div>

            <div className="caller-stage-label">
              {currentItem ? currentItem.label : 'Ready to Play!'}
            </div>

            <div className="caller-stage-hint">
              {currentItem ? (
                <>
                  {muted ? <IconSpeakerOff className="hint-icon" /> : <IconSpeakerOn className="hint-icon" />}
                  <span>{muted ? 'Sound muted' : 'Tap picture to hear again'}</span>
                </>
              ) : (
                <span>Tap “Call Next” to pick a Christmas picture</span>
              )}
            </div>

            {autoCall !== 'manual' && !isFinished && (
              <div className="auto-progress-track" aria-hidden="true">
                <div
                  className="auto-progress-fill"
                  style={{ width: `${Math.round(countdownProgress * 100)}%` }}
                />
              </div>
            )}
          </button>

          {/* Primary Call Controls */}
          <div className="caller-controls">
            <button
              type="button"
              className="btn-call-next"
              onClick={isFinished ? onRequestResetDeck : onCallNext}
            >
              <IconMegaphone />
              <span>{isFinished ? 'All 32 Called! Start Over' : 'Call Next Picture'}</span>
            </button>

            <div className="auto-call-row">
              <span className="auto-call-label">Auto-Call:</span>
              <div className="auto-pills" role="radiogroup" aria-label="Auto call timer">
                {AUTO_OPTIONS.map((opt) => (
                  <button
                    key={String(opt.value)}
                    type="button"
                    role="radio"
                    aria-checked={autoCall === opt.value}
                    className={`auto-pill ${autoCall === opt.value ? 'is-selected' : ''}`}
                    onClick={() => onSetAutoCall(opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {autoCall !== 'manual' && !isFinished && (
                <button
                  type="button"
                  className="auto-pause-btn"
                  onClick={onTogglePause}
                  aria-label={autoPaused ? 'Resume auto call' : 'Pause auto call'}
                >
                  {autoPaused ? <IconPlay /> : <IconPause />}
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Mini History Bar */}
          <div className="caller-history-section">
            <div className="history-heading">
              <span>Previously Called</span>
              <small>{previousIds.length} earlier</small>
            </div>
            <div className="history-strip" aria-label="Previously called pictures">
              {previousIds.length === 0 ? (
                <div className="history-empty">Called pictures will appear here!</div>
              ) : (
                previousIds.map((id) => {
                  const item = ITEM_MAP[id];
                  return (
                    <div
                      key={id}
                      className="history-chip"
                      style={{ '--tile-pastel': item.pastelBg } as React.CSSProperties}
                    >
                      <span className="history-chip-art">
                        <BingoArt itemId={id} colored={true} />
                      </span>
                      <span className="history-chip-label">{item.label}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
