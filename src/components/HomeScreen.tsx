import React from 'react';
import { CHARACTERS } from '../data/characters';
import type { CharacterId, PlayMode, WinMode } from '../types/game';
import { BingoArt } from './icons/BingoArt';
import { CharacterAvatar } from './icons/CharacterArt';
import {
  IconGrid,
  IconMegaphone,
  IconPlay,
  IconSparkle,
  IconSpeakerOff,
  IconSpeakerOn,
  IconStarMini,
} from './icons/UiIcons';

interface HomeScreenProps {
  playerName: string;
  character: CharacterId;
  playMode: PlayMode;
  winMode: WinMode;
  cardId: string;
  muted: boolean;
  joinRoomCode: string;
  onChangeName: (name: string) => void;
  onChangeCharacter: (character: CharacterId) => void;
  onChangePlayMode: (mode: PlayMode) => void;
  onChangeWinMode: (mode: WinMode) => void;
  onChangeJoinRoomCode: (code: string) => void;
  onToggleMute: () => void;
  onStartGame: () => void;
}

const PLAYER_PRESETS = ['Player 1', 'Player 2', 'Player 3', 'Player 4'];

const PLAY_MODES: Array<{
  id: PlayMode;
  title: string;
  subtitle: string;
}> = [
  {
    id: 'card-and-caller',
    title: 'Card + Caller',
    subtitle: 'Single iPad play',
  },
  {
    id: 'player-card',
    title: 'Player Card Only',
    subtitle: 'Multi-iPad / Verbal',
  },
  {
    id: 'caller-only',
    title: 'Caller Only',
    subtitle: 'Parent calling screen',
  },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  playerName,
  character,
  playMode,
  winMode,
  cardId,
  muted,
  joinRoomCode,
  onChangeName,
  onChangeCharacter,
  onChangePlayMode,
  onChangeWinMode,
  onChangeJoinRoomCode,
  onToggleMute,
  onStartGame,
}) => {
  return (
    <div className="home-screen">
      <div className="home-sheet">
        <div className="home-sheet-inner">
          {/* Header with colouring-book Santa & Penguin mascots */}
          <header className="home-header">
            <div className="home-mascot home-mascot-left">
              <BingoArt itemId="santa" colored={true} />
            </div>
            <div className="home-title-block">
              <h1>Christmas Bingo</h1>
              <p className="home-subtitle">MAGIC COLOURING EDITION</p>
              <p className="home-tagline">COLOUR • PLAY • HAVE FUN!</p>
            </div>
            <div className="home-mascot home-mascot-right">
              <BingoArt itemId="penguin" colored={true} />
            </div>
            <button
              type="button"
              className={`icon-pill-btn home-mute-btn ${muted ? 'is-muted' : ''}`}
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              title={muted ? 'Sound Off' : 'Sound On'}
            >
              {muted ? <IconSpeakerOff /> : <IconSpeakerOn />}
            </button>
          </header>

          {/* Setup Grid */}
          <div className="home-setup-grid">
            {/* Step 1: Choose Character */}
            <section className="setup-card">
              <h2 className="setup-heading">
                <IconStarMini className="heading-icon" />
                1. Choose Your Buddy
              </h2>
              <div className="character-grid" role="radiogroup" aria-label="Choose your character">
                {CHARACTERS.map((char) => {
                  const selected = character === char.id;
                  return (
                    <button
                      key={char.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`character-option ${selected ? 'is-selected' : ''}`}
                      style={{ '--char-bg': char.accentBg, '--char-ring': char.badgeColor } as React.CSSProperties}
                      onClick={() => onChangeCharacter(char.id)}
                    >
                      <div className={`character-avatar-wrap ${selected ? 'buddy-bounce' : ''}`}>
                        <CharacterAvatar character={char.id} />
                      </div>
                      <span className="character-name">{char.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Name input + Player 1-4 quick picks */}
              <div className="name-picker">
                <label htmlFor="player-name-input" className="name-label">
                  Name:
                </label>
                <input
                  id="player-name-input"
                  type="text"
                  maxLength={18}
                  value={playerName}
                  onChange={(e) => onChangeName(e.target.value)}
                  placeholder="Enter your name"
                  className="name-input"
                  autoComplete="off"
                />
              </div>
              <div className="preset-row" aria-label="Quick player names">
                {PLAYER_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`preset-pill ${playerName === preset ? 'is-active' : ''}`}
                    onClick={() => onChangeName(preset)}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div className="home-how-to-box">
                <div className="how-to-title">How to Play</div>
                <ol className="how-to-list">
                  <li>Tap the centre <strong>FREE</strong> star first to colour it in.</li>
                  <li>Listen for each picture and tap to colour it on your card.</li>
                  <li>Finish your line (or full card) to win the <strong>#1 trophy</strong>!</li>
                </ol>
              </div>
            </section>

            {/* Step 2 & 3: Play Mode + Win Mode */}
            <section className="setup-card setup-card-modes">
              <div>
                <h2 className="setup-heading">
                  <IconGrid className="heading-icon" />
                  2. How Are You Playing?
                </h2>
                <div className="mode-list" role="radiogroup" aria-label="Play mode">
                  {PLAY_MODES.map((mode) => {
                    const active = playMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`mode-option ${active ? 'is-selected' : ''}`}
                        onClick={() => onChangePlayMode(mode.id)}
                      >
                        <span className="mode-option-icon">
                          {mode.id === 'caller-only' ? (
                            <IconMegaphone />
                          ) : mode.id === 'player-card' ? (
                            <IconGrid />
                          ) : (
                            <IconSparkle />
                          )}
                        </span>
                        <span className="mode-option-copy">
                          <strong>{mode.title}</strong>
                          <small>{mode.subtitle}</small>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {playMode === 'player-card' && (
                <div className="room-join-box">
                  <label htmlFor="room-code-input" className="room-join-label">
                    Family Room Code <small>(optional — syncs wins to Caller)</small>
                  </label>
                  <div className="room-join-row">
                    <input
                      id="room-code-input"
                      type="text"
                      maxLength={6}
                      value={joinRoomCode}
                      onChange={(e) =>
                        onChangeJoinRoomCode(
                          e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
                        )
                      }
                      placeholder="e.g. SNOW"
                      className="room-code-input"
                      autoComplete="off"
                      autoCapitalize="characters"
                    />
                    {joinRoomCode && (
                      <span className="room-ready-badge">Joining {joinRoomCode}</span>
                    )}
                  </div>
                </div>
              )}

              {playMode !== 'caller-only' && (
                <div className="win-mode-block">
                  <h2 className="setup-heading">
                    <IconSparkle className="heading-icon" />
                    3. How To Win
                  </h2>
                  <div className="segmented-toggle" role="radiogroup" aria-label="Win mode">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={winMode === 'five-in-a-row'}
                      className={`segment-btn ${winMode === 'five-in-a-row' ? 'is-selected' : ''}`}
                      onClick={() => onChangeWinMode('five-in-a-row')}
                    >
                      5 in a Row
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={winMode === 'full-card'}
                      className={`segment-btn ${winMode === 'full-card' ? 'is-selected' : ''}`}
                      onClick={() => onChangeWinMode('full-card')}
                    >
                      Full Card
                    </button>
                  </div>
                </div>
              )}

              <div className="start-action-wrap">
                <button type="button" className="start-game-btn" onClick={onStartGame}>
                  <IconPlay className="start-btn-icon" />
                  <span>
                    {playMode === 'caller-only' ? 'Launch Live Caller' : 'Start Game'}
                  </span>
                </button>
                <p className="home-card-hint">
                  {playMode === 'caller-only'
                    ? 'Auto-advancing caller + Live Room Code & QR for kids to join'
                    : joinRoomCode
                      ? `Card ${cardId} ready • Will celebrate live on Caller room ${joinRoomCode}`
                      : `Your randomized card ${cardId} is ready • Works offline`}
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
