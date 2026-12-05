import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BingoBoard } from './components/BingoBoard';
import { CallerPanel } from './components/CallerPanel';
import { ConfirmModal } from './components/ConfirmModal';
import { HomeScreen } from './components/HomeScreen';
import { RoomInviteModal } from './components/RoomInviteModal';
import { VictoryModal } from './components/VictoryModal';
import { BingoArt } from './components/icons/BingoArt';
import {
  IconHome,
  IconShuffle,
  IconSpeakerOff,
  IconSpeakerOn,
} from './components/icons/UiIcons';
import { ITEM_MAP } from './data/items';
import type {
  AutoCallInterval,
  BingoCell,
  CallableItemId,
  CharacterId,
  ConnectedPlayer,
  PlayMode,
  RoomConnectionStatus,
  RoomWinner,
  SavedSession,
  WinMode,
} from './types/game';
import { soundEngine } from './utils/audio';
import { checkWin, generateBingoBoard, generateShuffledDeck } from './utils/bingo';
import {
  CallerRoomHost,
  PlayerRoomClient,
  generateRoomCode,
  getOrCreatePlayerId,
  normalizeRoomCode,
} from './utils/roomSync';
import { loadSession, saveSession } from './utils/storage';
import { useScreenWakeLock } from './utils/wakeLock';

type Screen = 'home' | 'play';
type PendingConfirm = 'new-card' | 'reset-deck' | null;

function readUrlLaunchParams(): {
  directCaller: boolean;
  urlRoomCode: string;
} {
  if (typeof window === 'undefined') {
    return { directCaller: false, urlRoomCode: '' };
  }
  const params = new URLSearchParams(window.location.search);
  const modeParam = (params.get('mode') ?? params.get('role') ?? '').toLowerCase();
  const roomParam = normalizeRoomCode(params.get('room') ?? '');
  return {
    directCaller: modeParam === 'caller',
    urlRoomCode: roomParam,
  };
}

function createInitialSession(launch: {
  directCaller: boolean;
  urlRoomCode: string;
}): SavedSession {
  const existing = loadSession();
  const base: SavedSession = existing ?? {
    playerName: 'Player 1',
    character: 'bunny',
    playMode: 'card-and-caller',
    winMode: 'five-in-a-row',
    cardId: '',
    board: [],
    deck: generateShuffledDeck(),
    calledIds: [],
    muted: false,
    autoCall: 'manual',
    victoryDismissedForMode: null,
  };

  if (base.board.length !== 25) {
    const fresh = generateBingoBoard();
    base.board = fresh.board;
    base.cardId = fresh.cardId;
  }

  if (launch.directCaller) {
    return {
      ...base,
      playMode: 'caller-only',
      autoCall: base.autoCall === 'manual' ? 10 : base.autoCall,
    };
  }

  if (launch.urlRoomCode) {
    return {
      ...base,
      playMode: 'player-card',
    };
  }

  return base;
}

export const App: React.FC = () => {
  const launchParams = useMemo(() => readUrlLaunchParams(), []);
  const playerId = useMemo(() => getOrCreatePlayerId(), []);

  const [session, setSession] = useState<SavedSession>(() => createInitialSession(launchParams));
  const [screen, setScreen] = useState<Screen>(() => (launchParams.directCaller ? 'play' : 'home'));
  const [callerDrawerOpen, setCallerDrawerOpen] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);

  const [lastMarkedIndex, setLastMarkedIndex] = useState<number | null>(null);
  const [lastMarkedNonce, setLastMarkedNonce] = useState(0);

  const [winningIndices, setWinningIndices] = useState<number[]>([]);
  const [showVictoryModal, setShowVictoryModal] = useState(false);

  // When launched directly via ?mode=caller, pause auto-call until first tap unlocks audio
  const [autoPaused, setAutoPaused] = useState<boolean>(() => launchParams.directCaller);
  const [countdownProgress, setCountdownProgress] = useState(0);

  // Live Family Room state
  const [hostRoomCode, setHostRoomCode] = useState<string>(
    () => launchParams.urlRoomCode || generateRoomCode()
  );
  const [joinRoomCode, setJoinRoomCode] = useState<string>(() =>
    launchParams.directCaller ? '' : launchParams.urlRoomCode
  );
  const [roomStatus, setRoomStatus] = useState<RoomConnectionStatus>('idle');
  const [connectedPlayers, setConnectedPlayers] = useState<ConnectedPlayer[]>([]);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [callerWinner, setCallerWinner] = useState<RoomWinner | null>(null);
  const [roundNumber, setRoundNumber] = useState(1);

  // Player-side view of Host Caller's live called items & room announcements
  const [remoteCalledIds, setRemoteCalledIds] = useState<CallableItemId[]>([]);
  const [remoteNotice, setRemoteNotice] = useState<string | null>(null);

  const victoryTimerRef = useRef<number | null>(null);
  const hostRoomRef = useRef<CallerRoomHost | null>(null);
  const playerRoomRef = useRef<PlayerRoomClient | null>(null);
  const latestCalledRef = useRef<CallableItemId[]>(session.calledIds);
  latestCalledRef.current = session.calledIds;

  // Sync mute state with sound engine
  useEffect(() => {
    soundEngine.setMuted(session.muted);
  }, [session.muted]);

  // Persist session to localStorage so each browser retains its unique randomized card
  useEffect(() => {
    saveSession(session);
  }, [session]);

  // Keep iPad screen awake during active play
  useScreenWakeLock(screen === 'play');

  // Cleanup victory delay timer
  useEffect(() => {
    return () => {
      if (victoryTimerRef.current !== null) {
        window.clearTimeout(victoryTimerRef.current);
      }
    };
  }, []);

  // Host Caller Live Room lifecycle (active in Caller Only mode)
  const isHostingCallerRoom = screen === 'play' && session.playMode === 'caller-only';

  useEffect(() => {
    if (!isHostingCallerRoom) {
      hostRoomRef.current?.destroy();
      hostRoomRef.current = null;
      return;
    }

    const host = new CallerRoomHost({
      roomCode: hostRoomCode,
      initialCalledIds: latestCalledRef.current,
      onStatus: setRoomStatus,
      onPlayerUpdate: (player) => {
        setConnectedPlayers((prev) => {
          const filtered = prev.filter((p) => p.playerId !== player.playerId);
          return [...filtered, player].sort((a, b) => a.name.localeCompare(b.name));
        });
      },
      onPlayerWin: (winner) => {
        setAutoPaused(true);
        setCallerWinner(winner);
        setConnectedPlayers((prev) => {
          const exists = prev.some((p) => p.playerId === winner.playerId);
          if (!exists) {
            return [
              ...prev,
              {
                playerId: winner.playerId,
                name: winner.name,
                character: winner.character,
                cardId: winner.cardId,
                markedCount: winner.winMode === 'full-card' ? 25 : 5,
                hasWon: true,
                lastSeen: Date.now(),
              },
            ];
          }
          return prev.map((p) =>
            p.playerId === winner.playerId ? { ...p, hasWon: true } : p
          );
        });

        soundEngine.playVictoryFanfare();
        window.setTimeout(() => {
          soundEngine.speak(`Bingo! ${winner.name} wins!`, { rate: 0.96, pitch: 1.18 });
        }, 380);
      },
    });

    hostRoomRef.current = host;
    return () => {
      host.destroy();
      if (hostRoomRef.current === host) {
        hostRoomRef.current = null;
      }
    };
  }, [isHostingCallerRoom, hostRoomCode]);

  // Broadcast updated called items whenever Caller advances
  useEffect(() => {
    if (isHostingCallerRoom && hostRoomRef.current) {
      hostRoomRef.current.broadcastState(session.calledIds, callerWinner, roundNumber);
    }
  }, [isHostingCallerRoom, session.calledIds, callerWinner, roundNumber]);

  // Player Client Live Room lifecycle (active in Player Card Only mode with a Room Code)
  const normalizedJoinCode = normalizeRoomCode(joinRoomCode);
  const isJoinedPlayerRoom =
    screen === 'play' && session.playMode === 'player-card' && normalizedJoinCode.length >= 3;

  const markedCount = useMemo(
    () => session.board.filter((c) => c.marked).length,
    [session.board]
  );

  useEffect(() => {
    if (!isJoinedPlayerRoom) {
      playerRoomRef.current?.destroy();
      playerRoomRef.current = null;
      setRemoteCalledIds([]);
      setRemoteNotice(null);
      return;
    }

    const client = new PlayerRoomClient({
      roomCode: normalizedJoinCode,
      initialPlayer: {
        playerId,
        name: session.playerName.trim() || 'Player 1',
        character: session.character,
        cardId: session.cardId,
        markedCount,
        hasWon: winningIndices.length > 0,
        lastSeen: Date.now(),
      },
      onStatus: setRoomStatus,
      onCallerState: (calledIds, winner) => {
        setRemoteCalledIds(calledIds);
        if (winner && winner.playerId !== playerId) {
          setRemoteNotice(`${winner.name} got BINGO!`);
        } else if (!winner) {
          setRemoteNotice(null);
        }
      },
      onNewRound: () => {
        setRemoteCalledIds([]);
        setRemoteNotice('New round started! Tap New Card for a fresh board.');
      },
    });

    playerRoomRef.current = client;
    return () => {
      client.destroy();
      if (playerRoomRef.current === client) {
        playerRoomRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isJoinedPlayerRoom, normalizedJoinCode, playerId]);

  // Push player progress updates whenever markedCount / name / buddy changes
  useEffect(() => {
    if (!isJoinedPlayerRoom || !playerRoomRef.current) return;
    playerRoomRef.current.sendPlayerUpdate({
      playerId,
      name: session.playerName.trim() || 'Player 1',
      character: session.character,
      cardId: session.cardId,
      markedCount,
      hasWon: winningIndices.length > 0,
      lastSeen: Date.now(),
    });
  }, [
    isJoinedPlayerRoom,
    playerId,
    session.playerName,
    session.character,
    session.cardId,
    markedCount,
    winningIndices.length,
  ]);

  const remainingCount = useMemo(
    () => Math.max(0, session.deck.length - session.calledIds.length),
    [session.deck.length, session.calledIds.length]
  );

  const callNextItem = useCallback(() => {
    soundEngine.unlock();
    // If auto-call was paused waiting for first tap on ?mode=caller, resume auto-advancing!
    setAutoPaused(false);
    setSession((prev) => {
      const nextIndex = prev.calledIds.length;
      if (nextIndex >= prev.deck.length) return prev;
      const nextId = prev.deck[nextIndex];
      const item = ITEM_MAP[nextId];

      soundEngine.playNewCallChime();
      window.setTimeout(() => {
        soundEngine.speak(item.label);
      }, 220);

      return {
        ...prev,
        calledIds: [...prev.calledIds, nextId],
      };
    });
    setCountdownProgress(0);
  }, []);

  const handleReplayVoice = useCallback(() => {
    const currentId = session.calledIds[session.calledIds.length - 1];
    if (!currentId) return;
    soundEngine.unlock();
    soundEngine.playTap();
    soundEngine.speak(ITEM_MAP[currentId].label);
  }, [session.calledIds]);

  // Auto-call timer for Caller Only and Card + Caller modes
  const callerActive =
    screen === 'play' &&
    (session.playMode === 'caller-only' || session.playMode === 'card-and-caller');

  useEffect(() => {
    if (
      !callerActive ||
      session.autoCall === 'manual' ||
      autoPaused ||
      showVictoryModal ||
      callerWinner !== null ||
      remainingCount === 0
    ) {
      setCountdownProgress(0);
      return;
    }

    const totalMs = session.autoCall * 1000;
    let startedAt = Date.now();

    const interval = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      if (elapsed >= totalMs) {
        startedAt = Date.now();
        setCountdownProgress(0);
        callNextItem();
      } else {
        setCountdownProgress(Math.min(1, elapsed / totalMs));
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [
    callerActive,
    session.autoCall,
    autoPaused,
    showVictoryModal,
    callerWinner,
    remainingCount,
    callNextItem,
  ]);

  const handleStartGame = () => {
    soundEngine.unlock();
    soundEngine.playTap();
    setCallerDrawerOpen(false);
    setAutoPaused(false);
    if (session.playMode === 'caller-only' && !hostRoomCode) {
      setHostRoomCode(generateRoomCode());
    }
    setScreen('play');
  };

  const handleGoHome = () => {
    soundEngine.playTap();
    setCallerDrawerOpen(false);
    setShowVictoryModal(false);
    setCallerWinner(null);
    setInviteModalOpen(false);
    setScreen('home');
  };

  const handleToggleMute = () => {
    setSession((prev) => {
      const nextMuted = !prev.muted;
      soundEngine.setMuted(nextMuted);
      if (!nextMuted) {
        soundEngine.unlock();
        soundEngine.playTap();
      }
      return { ...prev, muted: nextMuted };
    });
  };

  const handleToggleCell = (index: number) => {
    soundEngine.unlock();
    const target = session.board[index];
    if (!target) return;

    const nextMarked = !target.marked;
    const nextBoard: BingoCell[] = session.board.map((cell, i) =>
      i === index ? { ...cell, marked: nextMarked } : cell
    );

    if (nextMarked) {
      soundEngine.playMagicColour(target.isFree);
      setLastMarkedIndex(index);
      setLastMarkedNonce((n) => n + 1);
    } else {
      soundEngine.playUnmark();
    }

    const winLine = checkWin(nextBoard, session.winMode);

    if (winLine) {
      setWinningIndices(winLine);
      if (session.victoryDismissedForMode !== session.winMode && !showVictoryModal) {
        if (victoryTimerRef.current !== null) {
          window.clearTimeout(victoryTimerRef.current);
        }
        const winnerName = session.playerName.trim() || 'Super Star';

        // Notify the Host Caller immediately so the big screen celebrates too!
        if (playerRoomRef.current) {
          playerRoomRef.current.sendWin({
            playerId,
            name: winnerName,
            character: session.character,
            winMode: session.winMode,
            cardId: session.cardId,
            wonAt: Date.now(),
          });
        }

        victoryTimerRef.current = window.setTimeout(() => {
          setShowVictoryModal(true);
          soundEngine.playVictoryFanfare();
          window.setTimeout(() => {
            soundEngine.speak(`Bingo! Amazing job, ${winnerName}!`, { rate: 0.96, pitch: 1.18 });
          }, 420);
        }, 880);
      }
    } else {
      setWinningIndices([]);
      if (victoryTimerRef.current !== null) {
        window.clearTimeout(victoryTimerRef.current);
        victoryTimerRef.current = null;
      }
    }

    setSession((prev) => ({
      ...prev,
      board: nextBoard,
    }));
  };

  const handleNewCard = () => {
    if (victoryTimerRef.current !== null) {
      window.clearTimeout(victoryTimerRef.current);
      victoryTimerRef.current = null;
    }
    const { board, cardId } = generateBingoBoard();
    soundEngine.playNewCallChime();
    setWinningIndices([]);
    setShowVictoryModal(false);
    setPendingConfirm(null);
    setLastMarkedIndex(null);
    setRemoteNotice(null);
    setSession((prev) => ({
      ...prev,
      board,
      cardId,
      victoryDismissedForMode: null,
      ...(prev.playMode === 'card-and-caller'
        ? { deck: generateShuffledDeck(), calledIds: [] }
        : {}),
    }));
  };

  const handleResetDeck = () => {
    soundEngine.playTap();
    setPendingConfirm(null);
    setCallerWinner(null);
    setCountdownProgress(0);
    setAutoPaused(false);
    const nextRound = roundNumber + 1;
    setRoundNumber(nextRound);
    setConnectedPlayers((prev) => prev.map((p) => ({ ...p, hasWon: false })));
    hostRoomRef.current?.broadcastNewRound(nextRound);
    setSession((prev) => ({
      ...prev,
      deck: generateShuffledDeck(),
      calledIds: [],
    }));
  };

  const handleKeepColouring = () => {
    soundEngine.playTap();
    setShowVictoryModal(false);
    setSession((prev) => ({
      ...prev,
      victoryDismissedForMode: prev.winMode,
    }));
  };

  const handleChangeWinModeInGame = (nextWinMode: WinMode) => {
    soundEngine.playTap();
    setSession((prev) => {
      const nextWin = checkWin(prev.board, nextWinMode);
      setWinningIndices(nextWin ?? []);
      return {
        ...prev,
        winMode: nextWinMode,
        victoryDismissedForMode:
          prev.victoryDismissedForMode === nextWinMode ? prev.victoryDismissedForMode : null,
      };
    });
  };

  if (screen === 'home') {
    return (
      <HomeScreen
        playerName={session.playerName}
        character={session.character}
        playMode={session.playMode}
        winMode={session.winMode}
        cardId={session.cardId}
        muted={session.muted}
        joinRoomCode={joinRoomCode}
        onChangeName={(name) => setSession((prev) => ({ ...prev, playerName: name }))}
        onChangeCharacter={(character: CharacterId) => {
          soundEngine.unlock();
          soundEngine.playTap();
          setSession((prev) => ({ ...prev, character }));
        }}
        onChangePlayMode={(playMode: PlayMode) => {
          soundEngine.playTap();
          setSession((prev) => ({ ...prev, playMode }));
        }}
        onChangeWinMode={(winMode: WinMode) => {
          soundEngine.playTap();
          setSession((prev) => ({ ...prev, winMode }));
        }}
        onChangeJoinRoomCode={setJoinRoomCode}
        onToggleMute={handleToggleMute}
        onStartGame={handleStartGame}
      />
    );
  }

  const latestRemoteId =
    remoteCalledIds.length > 0 ? remoteCalledIds[remoteCalledIds.length - 1] : null;
  const latestRemoteItem = latestRemoteId ? ITEM_MAP[latestRemoteId] : null;

  return (
    <div className={`play-shell mode-${session.playMode}`}>
      {/* Slim Kid-Friendly Top Navigation Bar */}
      <header className="play-topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="btn-soft-pill"
            onClick={handleGoHome}
            aria-label="Back to home screen"
          >
            <IconHome />
            <span>Home</span>
          </button>
          <span className="topbar-brand">Christmas Bingo</span>
        </div>

        <div className="topbar-right">
          {isJoinedPlayerRoom && (
            <span className={`topbar-room-badge is-${roomStatus}`}>
              <span className={`mini-led is-${roomStatus}`} />
              <span>Room {normalizedJoinCode}</span>
            </span>
          )}

          {session.playMode !== 'caller-only' && (
            <div className="topbar-win-switch" role="radiogroup" aria-label="Win condition">
              <button
                type="button"
                role="radio"
                aria-checked={session.winMode === 'five-in-a-row'}
                className={`mini-seg-btn ${session.winMode === 'five-in-a-row' ? 'is-active' : ''}`}
                onClick={() => handleChangeWinModeInGame('five-in-a-row')}
              >
                5 in a Row
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={session.winMode === 'full-card'}
                className={`mini-seg-btn ${session.winMode === 'full-card' ? 'is-active' : ''}`}
                onClick={() => handleChangeWinModeInGame('full-card')}
              >
                Full Card
              </button>
            </div>
          )}

          {session.playMode !== 'caller-only' && (
            <button
              type="button"
              className="btn-soft-pill"
              onClick={() => {
                soundEngine.playTap();
                setPendingConfirm('new-card');
              }}
            >
              <IconShuffle />
              <span>New Card</span>
            </button>
          )}

          <button
            type="button"
            className={`icon-pill-btn ${session.muted ? 'is-muted' : ''}`}
            onClick={handleToggleMute}
            aria-label={session.muted ? 'Unmute audio' : 'Mute audio'}
            title={session.muted ? 'Sound Off' : 'Sound On'}
          >
            {session.muted ? <IconSpeakerOff /> : <IconSpeakerOn />}
          </button>
        </div>
      </header>

      {/* Main Play Workspace */}
      <main className="play-main">
        {session.playMode === 'caller-only' && (
          <div className="caller-only-stage">
            <CallerPanel
              variant="full"
              calledIds={session.calledIds as CallableItemId[]}
              remainingCount={remainingCount}
              autoCall={session.autoCall}
              autoPaused={autoPaused}
              countdownProgress={countdownProgress}
              muted={session.muted}
              roomCode={hostRoomCode}
              roomStatus={roomStatus}
              connectedPlayers={connectedPlayers}
              onOpenInvite={() => {
                soundEngine.playTap();
                setInviteModalOpen(true);
              }}
              onCallNext={callNextItem}
              onReplayVoice={handleReplayVoice}
              onSetAutoCall={(interval: AutoCallInterval) => {
                soundEngine.unlock();
                soundEngine.playTap();
                setAutoPaused(false);
                setSession((prev) => ({ ...prev, autoCall: interval }));
              }}
              onTogglePause={() => {
                soundEngine.unlock();
                soundEngine.playTap();
                setAutoPaused((p) => !p);
              }}
              onRequestResetDeck={() => {
                soundEngine.playTap();
                setPendingConfirm('reset-deck');
              }}
            />
          </div>
        )}

        {session.playMode === 'player-card' && (
          <div className="player-card-stage">
            {isJoinedPlayerRoom && (latestRemoteItem || remoteNotice) && (
              <div className="remote-caller-strip">
                {latestRemoteItem ? (
                  <button
                    type="button"
                    className="remote-caller-pill"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.speak(latestRemoteItem.label);
                    }}
                  >
                    <span className="remote-mini-art">
                      <BingoArt itemId={latestRemoteItem.id} colored={true} />
                    </span>
                    <span className="remote-caller-copy">
                      <small>Caller ({remoteCalledIds.length}/32) • Tap to hear</small>
                      <strong>{latestRemoteItem.label}</strong>
                    </span>
                  </button>
                ) : (
                  <div className="remote-caller-copy">
                    <strong>Connected to Room {normalizedJoinCode}</strong>
                  </div>
                )}
                {remoteNotice && <span className="remote-notice-chip">{remoteNotice}</span>}
              </div>
            )}

            <BingoBoard
              board={session.board}
              cardId={session.cardId}
              playerName={session.playerName}
              character={session.character}
              winMode={session.winMode}
              winningIndices={winningIndices}
              lastMarkedIndex={lastMarkedIndex}
              lastMarkedNonce={lastMarkedNonce}
              onToggleCell={handleToggleCell}
            />
          </div>
        )}

        {session.playMode === 'card-and-caller' && (
          <div className="combo-stage">
            <div className="combo-portrait-caller">
              <CallerPanel
                variant="compact-bar"
                calledIds={session.calledIds as CallableItemId[]}
                remainingCount={remainingCount}
                autoCall={session.autoCall}
                autoPaused={autoPaused}
                countdownProgress={countdownProgress}
                muted={session.muted}
                onCallNext={callNextItem}
                onReplayVoice={handleReplayVoice}
                onSetAutoCall={(interval: AutoCallInterval) => {
                  soundEngine.unlock();
                  soundEngine.playTap();
                  setAutoPaused(false);
                  setSession((prev) => ({ ...prev, autoCall: interval }));
                }}
                onTogglePause={() => {
                  soundEngine.unlock();
                  soundEngine.playTap();
                  setAutoPaused((p) => !p);
                }}
                onRequestResetDeck={() => {
                  soundEngine.playTap();
                  setPendingConfirm('reset-deck');
                }}
                onOpenDrawer={() => {
                  soundEngine.playTap();
                  setCallerDrawerOpen(true);
                }}
              />
            </div>

            <div className="combo-board-col">
              <BingoBoard
                board={session.board}
                cardId={session.cardId}
                playerName={session.playerName}
                character={session.character}
                winMode={session.winMode}
                winningIndices={winningIndices}
                lastMarkedIndex={lastMarkedIndex}
                lastMarkedNonce={lastMarkedNonce}
                onToggleCell={handleToggleCell}
              />
            </div>

            <aside className="combo-landscape-caller" aria-label="Built-in caller">
              <CallerPanel
                variant="side"
                calledIds={session.calledIds as CallableItemId[]}
                remainingCount={remainingCount}
                autoCall={session.autoCall}
                autoPaused={autoPaused}
                countdownProgress={countdownProgress}
                muted={session.muted}
                onCallNext={callNextItem}
                onReplayVoice={handleReplayVoice}
                onSetAutoCall={(interval: AutoCallInterval) => {
                  soundEngine.unlock();
                  soundEngine.playTap();
                  setAutoPaused(false);
                  setSession((prev) => ({ ...prev, autoCall: interval }));
                }}
                onTogglePause={() => {
                  soundEngine.unlock();
                  soundEngine.playTap();
                  setAutoPaused((p) => !p);
                }}
                onRequestResetDeck={() => {
                  soundEngine.playTap();
                  setPendingConfirm('reset-deck');
                }}
              />
            </aside>
          </div>
        )}
      </main>

      {/* Full-screen Animated Caller Drawer for portrait single-iPad play */}
      {callerDrawerOpen && session.playMode === 'card-and-caller' && (
        <div className="drawer-overlay" role="dialog" aria-modal="true" aria-label="Animated Caller">
          <div className="drawer-sheet">
            <CallerPanel
              variant="full"
              isDrawer={true}
              calledIds={session.calledIds as CallableItemId[]}
              remainingCount={remainingCount}
              autoCall={session.autoCall}
              autoPaused={autoPaused}
              countdownProgress={countdownProgress}
              muted={session.muted}
              onCallNext={callNextItem}
              onReplayVoice={handleReplayVoice}
              onSetAutoCall={(interval: AutoCallInterval) => {
                soundEngine.unlock();
                soundEngine.playTap();
                setAutoPaused(false);
                setSession((prev) => ({ ...prev, autoCall: interval }));
              }}
              onTogglePause={() => {
                soundEngine.unlock();
                soundEngine.playTap();
                setAutoPaused((p) => !p);
              }}
              onRequestResetDeck={() => {
                soundEngine.playTap();
                setPendingConfirm('reset-deck');
              }}
              onCloseDrawer={() => {
                soundEngine.playTap();
                setCallerDrawerOpen(false);
              }}
            />
          </div>
        </div>
      )}

      {/* Room QR & Invite Modal (Caller Only Mode) */}
      {inviteModalOpen && isHostingCallerRoom && (
        <RoomInviteModal
          roomCode={hostRoomCode}
          status={roomStatus}
          players={connectedPlayers}
          onClose={() => {
            soundEngine.playTap();
            setInviteModalOpen(false);
          }}
        />
      )}

      {/* Player Victory Celebration Overlay */}
      {showVictoryModal && (
        <VictoryModal
          playerName={session.playerName}
          character={session.character}
          winMode={session.winMode}
          onPlayAgain={handleNewCard}
          onKeepColouring={handleKeepColouring}
        />
      )}

      {/* Host Caller Victory Celebration Overlay (when a connected kid wins!) */}
      {callerWinner && isHostingCallerRoom && (
        <VictoryModal
          playerName={callerWinner.name}
          character={callerWinner.character}
          winMode={callerWinner.winMode}
          subtitle={`${callerWinner.name} wins!`}
          primaryLabel="New Round"
          secondaryLabel="Keep Calling"
          onPlayAgain={handleResetDeck}
          onKeepColouring={() => {
            soundEngine.playTap();
            setCallerWinner(null);
          }}
        />
      )}

      {/* Parent-Safe Confirmation Modals */}
      {pendingConfirm === 'new-card' && (
        <ConfirmModal
          title="Get a New Bingo Card?"
          message="This will clear your colours and shuffle a brand-new randomized Christmas Bingo card."
          confirmLabel="Yes, New Card"
          onConfirm={handleNewCard}
          onCancel={() => {
            soundEngine.playTap();
            setPendingConfirm(null);
          }}
        />
      )}

      {pendingConfirm === 'reset-deck' && (
        <ConfirmModal
          title="Restart the Caller?"
          message="This will put all 32 Christmas pictures back in the hat and shuffle a fresh order."
          confirmLabel="Yes, Restart"
          onConfirm={handleResetDeck}
          onCancel={() => {
            soundEngine.playTap();
            setPendingConfirm(null);
          }}
        />
      )}
    </div>
  );
};

export default App;
