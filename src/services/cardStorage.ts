import type { SavedCard } from '../types/coach.ts';

function getUserStorageKey(username: string): string {
  return `ttabo_saved_cards_v1_${username.trim().toLowerCase()}`;
}

export function loadSavedCards(username: string): SavedCard[] {
  if (!username) return [];
  try {
    const raw = window.localStorage.getItem(getUserStorageKey(username));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedCard[]) : [];
  } catch {
    return [];
  }
}

export function persistSavedCards(username: string, cards: SavedCard[]): void {
  if (!username) return;
  try {
    window.localStorage.setItem(
      getUserStorageKey(username),
      JSON.stringify(cards),
    );
  } catch {
    // Ignore storage quota issues safely
  }
}
