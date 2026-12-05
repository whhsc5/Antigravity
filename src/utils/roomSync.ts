import Peer, { type DataConnection } from 'peerjs';
import type {
  CallableItemId,
  ConnectedPlayer,
  RoomConnectionStatus,
  RoomWinner,
} from '../types/game';

const PEER_PREFIX = 'xmas-bingo-room-v1-';

const FESTIVE_WORDS = [
  'SNOW',
  'STAR',
  'BELL',
  'TREE',
  'GIFT',
  'NOEL',
  'SLED',
  'HOHO',
  'COZY',
  'GLOW',
  'PINE',
  'YULE',
  'WISH',
  'ELF1',
  'JOYS',
  'MINT',
  'GOLD',
  'DEER',
  'CAKE',
  'COLD',
];

export function generateRoomCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  if (Math.random() < 0.65) {
    const word = FESTIVE_WORDS[Math.floor(Math.random() * FESTIVE_WORDS.length)];
    const digit = String(Math.floor(2 + Math.random() * 8));
    return `${word.slice(0, 3)}${digit}`;
  }
  let out = '';
  for (let i = 0; i < 4; i += 1) {
    out += letters[Math.floor(Math.random() * letters.length)];
  }
  return out;
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

export function getOrCreatePlayerId(): string {
  const key = 'christmas-bingo-player-id';
  try {
    const existing = window.sessionStorage.getItem(key);
    if (existing) return existing;
    const id = `p-${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(key, id);
    return id;
  } catch {
    return `p-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export type RoomMessage =
  | {
      type: 'caller-state';
      msgId: string;
      calledIds: CallableItemId[];
      winner: RoomWinner | null;
      round: number;
    }
  | {
      type: 'player-update';
      msgId: string;
      player: ConnectedPlayer;
    }
  | {
      type: 'player-win';
      msgId: string;
      winner: RoomWinner;
    }
  | {
      type: 'new-round';
      msgId: string;
      round: number;
    };

function makeMsgId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Host Caller Room controller:
 * Accepts player joins over PeerJS (cross-device Wi-Fi) AND BroadcastChannel (same browser).
 */
export class CallerRoomHost {
  private roomCode: string;
  private peer: Peer | null = null;
  private connections = new Map<string, DataConnection>();
  private bc: BroadcastChannel | null = null;
  private seenMsgs = new Set<string>();
  private latestState: {
    calledIds: CallableItemId[];
    winner: RoomWinner | null;
    round: number;
  };
  private onStatus: (status: RoomConnectionStatus) => void;
  private onPlayerUpdate: (player: ConnectedPlayer) => void;
  private onPlayerWin: (winner: RoomWinner) => void;
  private destroyed = false;

  constructor(opts: {
    roomCode: string;
    initialCalledIds: CallableItemId[];
    onStatus: (status: RoomConnectionStatus) => void;
    onPlayerUpdate: (player: ConnectedPlayer) => void;
    onPlayerWin: (winner: RoomWinner) => void;
  }) {
    this.roomCode = normalizeRoomCode(opts.roomCode);
    this.latestState = {
      calledIds: opts.initialCalledIds,
      winner: null,
      round: 1,
    };
    this.onStatus = opts.onStatus;
    this.onPlayerUpdate = opts.onPlayerUpdate;
    this.onPlayerWin = opts.onPlayerWin;

    this.setupBroadcastChannel();
    this.setupPeer();
  }

  private setupBroadcastChannel(): void {
    if (typeof BroadcastChannel === 'undefined') return;
    try {
      this.bc = new BroadcastChannel(`${PEER_PREFIX}${this.roomCode}`);
      this.bc.onmessage = (ev) => {
        this.handleIncoming(ev.data as RoomMessage);
      };
    } catch {
      this.bc = null;
    }
  }

  private setupPeer(): void {
    this.onStatus('connecting');
    try {
      const peer = new Peer(`${PEER_PREFIX}${this.roomCode}`, {
        debug: 0,
      });
      this.peer = peer;

      peer.on('open', () => {
        if (this.destroyed) return;
        this.onStatus('connected');
      });

      peer.on('connection', (conn) => {
        if (this.destroyed) return;
        this.connections.set(conn.peer, conn);

        conn.on('open', () => {
          // Immediately sync current caller state to the newly joined player
          conn.send({
            type: 'caller-state',
            msgId: makeMsgId(),
            ...this.latestState,
          } satisfies RoomMessage);
        });

        conn.on('data', (data) => {
          this.handleIncoming(data as RoomMessage);
        });

        conn.on('close', () => {
          this.connections.delete(conn.peer);
        });
      });

      peer.on('error', () => {
        if (this.destroyed) return;
        // Still works locally via BroadcastChannel or offline verbal play
        this.onStatus('offline');
      });

      peer.on('disconnected', () => {
        if (this.destroyed) return;
        try {
          peer.reconnect();
        } catch {
          this.onStatus('offline');
        }
      });
    } catch {
      this.onStatus('offline');
    }
  }

  private handleIncoming(msg: RoomMessage): void {
    if (!msg || typeof msg !== 'object' || !msg.msgId) return;
    if (this.seenMsgs.has(msg.msgId)) return;
    this.seenMsgs.add(msg.msgId);
    if (this.seenMsgs.size > 300) {
      const first = this.seenMsgs.values().next().value;
      if (first) this.seenMsgs.delete(first);
    }

    if (msg.type === 'player-update') {
      this.onPlayerUpdate({ ...msg.player, lastSeen: Date.now() });
      // Reply on BroadcastChannel so newly opened local tabs get current called items
      if (this.bc) {
        this.bc.postMessage({
          type: 'caller-state',
          msgId: makeMsgId(),
          ...this.latestState,
        } satisfies RoomMessage);
      }
    } else if (msg.type === 'player-win') {
      this.latestState = {
        ...this.latestState,
        winner: msg.winner,
      };
      this.onPlayerWin(msg.winner);
      // Relay winner celebration to all other connected devices
      this.broadcastState(this.latestState.calledIds, msg.winner, this.latestState.round);
    }
  }

  public broadcastState(
    calledIds: CallableItemId[],
    winner: RoomWinner | null,
    round: number
  ): void {
    this.latestState = { calledIds, winner, round };
    const payload: RoomMessage = {
      type: 'caller-state',
      msgId: makeMsgId(),
      calledIds,
      winner,
      round,
    };
    this.sendToAll(payload);
  }

  public broadcastNewRound(round: number): void {
    this.latestState = { calledIds: [], winner: null, round };
    this.sendToAll({
      type: 'new-round',
      msgId: makeMsgId(),
      round,
    });
  }

  private sendToAll(payload: RoomMessage): void {
    if (this.bc) {
      try {
        this.bc.postMessage(payload);
      } catch {
        // ignore
      }
    }
    this.connections.forEach((conn) => {
      if (conn.open) {
        try {
          conn.send(payload);
        } catch {
          // ignore
        }
      }
    });
  }

  public destroy(): void {
    this.destroyed = true;
    this.connections.forEach((c) => {
      try {
        c.close();
      } catch {
        // ignore
      }
    });
    this.connections.clear();
    if (this.bc) {
      try {
        this.bc.close();
      } catch {
        // ignore
      }
      this.bc = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
  }
}

/**
 * Player Room Client:
 * Connects to the Host Caller over PeerJS (cross-device Wi-Fi) AND BroadcastChannel (same browser).
 */
export class PlayerRoomClient {
  private roomCode: string;
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private bc: BroadcastChannel | null = null;
  private seenMsgs = new Set<string>();
  private lastPlayerSnapshot: ConnectedPlayer | null = null;
  private onStatus: (status: RoomConnectionStatus) => void;
  private onCallerState: (calledIds: CallableItemId[], winner: RoomWinner | null, round: number) => void;
  private onNewRound: (round: number) => void;
  private destroyed = false;
  private reconnectTimer: number | null = null;

  constructor(opts: {
    roomCode: string;
    initialPlayer: ConnectedPlayer;
    onStatus: (status: RoomConnectionStatus) => void;
    onCallerState: (calledIds: CallableItemId[], winner: RoomWinner | null, round: number) => void;
    onNewRound: (round: number) => void;
  }) {
    this.roomCode = normalizeRoomCode(opts.roomCode);
    this.lastPlayerSnapshot = opts.initialPlayer;
    this.onStatus = opts.onStatus;
    this.onCallerState = opts.onCallerState;
    this.onNewRound = opts.onNewRound;

    this.setupBroadcastChannel();
    this.setupPeer();
  }

  private setupBroadcastChannel(): void {
    if (typeof BroadcastChannel === 'undefined') return;
    try {
      this.bc = new BroadcastChannel(`${PEER_PREFIX}${this.roomCode}`);
      this.bc.onmessage = (ev) => {
        this.handleIncoming(ev.data as RoomMessage);
      };
      if (this.lastPlayerSnapshot) {
        this.bc.postMessage({
          type: 'player-update',
          msgId: makeMsgId(),
          player: this.lastPlayerSnapshot,
        } satisfies RoomMessage);
      }
    } catch {
      this.bc = null;
    }
  }

  private setupPeer(): void {
    this.onStatus('connecting');
    try {
      const peer = new Peer({ debug: 0 });
      this.peer = peer;

      peer.on('open', () => {
        if (this.destroyed) return;
        this.connectToHost();
      });

      peer.on('error', () => {
        if (this.destroyed) return;
        this.onStatus('offline');
        this.scheduleReconnect();
      });
    } catch {
      this.onStatus('offline');
    }
  }

  private connectToHost(): void {
    if (!this.peer || this.destroyed) return;
    try {
      const conn = this.peer.connect(`${PEER_PREFIX}${this.roomCode}`, { reliable: true });
      this.conn = conn;

      conn.on('open', () => {
        if (this.destroyed) return;
        this.onStatus('connected');
        if (this.lastPlayerSnapshot) {
          this.sendPlayerUpdate(this.lastPlayerSnapshot);
        }
      });

      conn.on('data', (data) => {
        this.handleIncoming(data as RoomMessage);
      });

      conn.on('close', () => {
        if (this.destroyed) return;
        this.onStatus('connecting');
        this.scheduleReconnect();
      });

      conn.on('error', () => {
        if (this.destroyed) return;
        this.onStatus('offline');
        this.scheduleReconnect();
      });
    } catch {
      this.onStatus('offline');
    }
  }

  private scheduleReconnect(): void {
    if (this.destroyed || this.reconnectTimer !== null) return;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.destroyed && this.peer && !this.peer.destroyed && (!this.conn || !this.conn.open)) {
        this.connectToHost();
      }
    }, 3500);
  }

  private handleIncoming(msg: RoomMessage): void {
    if (!msg || typeof msg !== 'object' || !msg.msgId) return;
    if (this.seenMsgs.has(msg.msgId)) return;
    this.seenMsgs.add(msg.msgId);

    if (msg.type === 'caller-state') {
      this.onStatus('connected');
      this.onCallerState(msg.calledIds, msg.winner, msg.round);
    } else if (msg.type === 'new-round') {
      this.onStatus('connected');
      this.onNewRound(msg.round);
    }
  }

  public sendPlayerUpdate(player: ConnectedPlayer): void {
    this.lastPlayerSnapshot = player;
    const payload: RoomMessage = {
      type: 'player-update',
      msgId: makeMsgId(),
      player,
    };
    this.send(payload);
  }

  public sendWin(winner: RoomWinner): void {
    const payload: RoomMessage = {
      type: 'player-win',
      msgId: makeMsgId(),
      winner,
    };
    this.send(payload);
  }

  private send(payload: RoomMessage): void {
    if (this.bc) {
      try {
        this.bc.postMessage(payload);
      } catch {
        // ignore
      }
    }
    if (this.conn && this.conn.open) {
      try {
        this.conn.send(payload);
      } catch {
        // ignore
      }
    }
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.conn) {
      try {
        this.conn.close();
      } catch {
        // ignore
      }
      this.conn = null;
    }
    if (this.bc) {
      try {
        this.bc.close();
      } catch {
        // ignore
      }
      this.bc = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
  }
}

export function buildAppUrl(params: Record<string, string>): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  Object.entries(params).forEach(([k, v]) => {
    if (v) url.searchParams.set(k, v);
  });
  return url.toString();
}
