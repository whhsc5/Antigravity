import type { SavedSession } from '../types/game';

const PLAYER_STORAGE_KEY = 'christmas-bingo-player-v2';
const CALLER_STORAGE_KEY = 'christmas-bingo-caller-v2';

export function loadSession(role: 'player' | 'caller'): SavedSession | null {
  try {
    const key = role === 'caller' ? CALLER_STORAGE_KEY : PLAYER_STORAGE_KEY;
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedSession;
    if (!parsed || !Array.isArray(parsed.board) || parsed.board.length !== 25) {
      return null;
    }
    return {
      ...parsed,
      // Never persist dismissed victory flag across reloads/sessions
      victoryDismissedForMode: null,
    };
  } catch {
    return null;
  }
}

export function saveSession(role: 'player' | 'caller', session: SavedSession): void {
  try {
    const key = role === 'caller' ? CALLER_STORAGE_KEY : PLAYER_STORAGE_KEY;
    const toStore: SavedSession = {
      ...session,
      victoryDismissedForMode: null,
    };
    window.localStorage.setItem(key, JSON.stringify(toStore));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
