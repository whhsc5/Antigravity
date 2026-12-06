export type BingoItemId =
  | 'free'
  | 'snowman'
  | 'scarf'
  | 'star'
  | 'penguin'
  | 'christmas-tree'
  | 'holly'
  | 'elf'
  | 'ribbon-bow'
  | 'mitten'
  | 'christmas-lights'
  | 'candy-cane'
  | 'ornament'
  | 'candle'
  | 'gingerbread-man'
  | 'angel'
  | 'sleigh'
  | 'present'
  | 'ice-skate'
  | 'wreath'
  | 'lantern'
  | 'fireplace'
  | 'sled'
  | 'bell'
  | 'reindeer'
  | 'santa-hat'
  | 'snowflake'
  | 'snow-globe'
  | 'drum'
  | 'stocking'
  | 'santa'
  | 'hot-cocoa'
  | 'cookie';

export type CallableItemId = Exclude<BingoItemId, 'free'>;

export type CharacterId = 'bunny' | 'penguin' | 'bear' | 'reindeer';

export type PlayMode = 'card-and-caller' | 'player-card' | 'caller-only';

export type WinMode = 'five-in-a-row' | 'full-card';

export type AutoCallInterval = 'manual' | 6 | 10 | 15;

export type RoomConnectionStatus = 'idle' | 'connecting' | 'connected' | 'offline';

export interface ConnectedPlayer {
  playerId: string;
  name: string;
  character: CharacterId;
  cardId: string;
  markedCount: number;
  hasWon: boolean;
  lastSeen: number;
}

export interface RoomWinner {
  playerId: string;
  name: string;
  character: CharacterId;
  winMode: WinMode;
  cardId: string;
  wonAt: number;
}

export interface BingoItem {
  id: BingoItemId;
  label: string;
  /** Gentle pastel fill behind the tile when coloured */
  pastelBg: string;
  /** Accent splash colour for paint burst & sparkles */
  splashColor: string;
}

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  tagline: string;
  accentBg: string;
  badgeColor: string;
}

export interface BingoCell {
  index: number;
  itemId: BingoItemId;
  marked: boolean;
  isFree: boolean;
}

export interface SavedSession {
  playerName: string;
  character: CharacterId;
  playMode: PlayMode;
  winMode: WinMode;
  cardId: string;
  board: BingoCell[];
  deck: CallableItemId[];
  calledIds: CallableItemId[];
  muted: boolean;
  autoCall: AutoCallInterval;
  victoryDismissedForMode: WinMode | null;
  lastRoomCode?: string;
}
