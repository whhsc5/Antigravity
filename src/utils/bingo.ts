import { ALL_CALLABLE_IDS } from '../data/items';
import type { BingoCell, CallableItemId, WinMode } from '../types/game';

function randomInt(maxExclusive: number): number {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
    let rand = 0;
    do {
      crypto.getRandomValues(arr);
      rand = arr[0];
    } while (rand >= limit);
    return rand % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

export function shuffleArray<T>(source: readonly T[]): T[] {
  const result = [...source];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}

export function generateCardId(): string {
  const num = 1000 + randomInt(9000);
  return `#${num}`;
}

export function generateBingoBoard(): { board: BingoCell[]; cardId: string } {
  const picked = shuffleArray(ALL_CALLABLE_IDS).slice(0, 24);
  const board: BingoCell[] = [];
  let pickIdx = 0;

  for (let index = 0; index < 25; index += 1) {
    if (index === 12) {
      board.push({
        index,
        itemId: 'free',
        marked: false,
        isFree: true,
      });
    } else {
      board.push({
        index,
        itemId: picked[pickIdx],
        marked: false,
        isFree: false,
      });
      pickIdx += 1;
    }
  }

  return { board, cardId: generateCardId() };
}

export function generateShuffledDeck(): CallableItemId[] {
  return shuffleArray(ALL_CALLABLE_IDS);
}

const WINNING_LINES: number[][] = [
  // Rows
  [0, 1, 2, 3, 4],
  [5, 6, 7, 8, 9],
  [10, 11, 12, 13, 14],
  [15, 16, 17, 18, 19],
  [20, 21, 22, 23, 24],
  // Columns
  [0, 5, 10, 15, 20],
  [1, 6, 11, 16, 21],
  [2, 7, 12, 17, 22],
  [3, 8, 13, 18, 23],
  [4, 9, 14, 19, 24],
  // Diagonals
  [0, 6, 12, 18, 24],
  [4, 8, 12, 16, 20],
];

export function checkWin(board: BingoCell[], winMode: WinMode): number[] | null {
  if (board.length !== 25) return null;

  if (winMode === 'full-card') {
    const allMarked = board.every((cell) => cell.marked);
    return allMarked ? board.map((cell) => cell.index) : null;
  }

  for (const line of WINNING_LINES) {
    if (line.every((idx) => board[idx]?.marked)) {
      return line;
    }
  }

  return null;
}
