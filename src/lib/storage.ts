/**
 * localStorage wrapper for history and favorites
 */

import type { HistoryItem } from '../types/prompt';

const HISTORY_KEY = 'moly-beauty-history';
const FAVORITES_KEY = 'moly-beauty-favorites';
const MAX_HISTORY = 50;

export function saveToHistory(item: HistoryItem): void {
  const history = getHistory();
  history.unshift(item);

  // Keep only last MAX_HISTORY items
  if (history.length > MAX_HISTORY) {
    history.splice(MAX_HISTORY);
  }

  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

export function getHistory(): HistoryItem[] {
  const data = localStorage.getItem(HISTORY_KEY);
  return data ? JSON.parse(data) : [];
}

export function clearHistory(): void {
  localStorage.removeItem(HISTORY_KEY);
}

export function addToFavorites(item: HistoryItem): void {
  const favorites = getFavorites();

  // Check if already favorited
  if (favorites.some(f => f.id === item.id)) {
    return;
  }

  favorites.unshift(item);
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
}

export function removeFromFavorites(id: string): void {
  const favorites = getFavorites();
  const filtered = favorites.filter(f => f.id !== id);
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(filtered));
}

export function getFavorites(): HistoryItem[] {
  const data = localStorage.getItem(FAVORITES_KEY);
  return data ? JSON.parse(data) : [];
}

export function clearFavorites(): void {
  localStorage.removeItem(FAVORITES_KEY);
}
