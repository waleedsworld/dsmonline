import { useCallback, useEffect, useState } from 'react';

/**
 * useFavorites — lightweight wishlist for products.
 *
 * Favorited product IDs are persisted to localStorage under `dsm-favorites`
 * so a shopper's saved items survive reloads. Every mutation broadcasts an
 * in-tab `dsm-favorites-changed` event and the browser emits a `storage`
 * event across tabs, so all mounted instances stay in sync without a global
 * store.
 */
const STORAGE_KEY = 'dsm-favorites';
const CHANGE_EVENT = 'dsm-favorites-changed';

function readStored(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    // Corrupt/unavailable storage — start from an empty wishlist.
    return [];
  }
}

function writeStored(ids: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Storage may be full or blocked (private mode); ignore silently.
  }
  // Notify other hook instances mounted in the same tab.
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export interface UseFavorites {
  /** Ordered list of favorited product IDs (most recently added last). */
  favorites: string[];
  /** Number of saved products. */
  count: number;
  /** Whether the given product ID is currently saved. */
  isFavorite: (id: string | number) => boolean;
  /** Add or remove a product from the wishlist. */
  toggleFavorite: (id: string | number) => void;
  /** Empty the wishlist. */
  clearFavorites: () => void;
}

export function useFavorites(): UseFavorites {
  const [favorites, setFavorites] = useState<string[]>(() =>
    typeof window === 'undefined' ? [] : readStored()
  );

  // Keep local state aligned with same-tab mutations and cross-tab writes.
  useEffect(() => {
    const sync = () => setFavorites(readStored());
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isFavorite = useCallback(
    (id: string | number) => favorites.includes(String(id)),
    [favorites]
  );

  const toggleFavorite = useCallback((id: string | number) => {
    const key = String(id);
    const next = readStored();
    const idx = next.indexOf(key);
    if (idx === -1) {
      next.push(key);
    } else {
      next.splice(idx, 1);
    }
    writeStored(next);
    setFavorites(next);
  }, []);

  const clearFavorites = useCallback(() => {
    writeStored([]);
    setFavorites([]);
  }, []);

  return { favorites, count: favorites.length, isFavorite, toggleFavorite, clearFavorites };
}
