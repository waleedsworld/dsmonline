import { describe, it, expect, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useFavorites } from '@/hooks/useFavorites';

describe('useFavorites', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts empty', () => {
    const { result } = renderHook(() => useFavorites());
    expect(result.current.count).toBe(0);
    expect(result.current.isFavorite('42')).toBe(false);
  });

  it('toggles a product on and off and persists to localStorage', () => {
    const { result } = renderHook(() => useFavorites());

    act(() => result.current.toggleFavorite(42));
    expect(result.current.isFavorite(42)).toBe(true);
    expect(result.current.isFavorite('42')).toBe(true); // id normalised to string
    expect(result.current.count).toBe(1);
    expect(JSON.parse(localStorage.getItem('dsm-favorites') || '[]')).toEqual(['42']);

    act(() => result.current.toggleFavorite('42'));
    expect(result.current.isFavorite(42)).toBe(false);
    expect(result.current.count).toBe(0);
  });

  it('keeps separate instances in sync within a tab', () => {
    const a = renderHook(() => useFavorites());
    const b = renderHook(() => useFavorites());

    act(() => a.result.current.toggleFavorite('7'));
    expect(b.result.current.isFavorite('7')).toBe(true);
  });

  it('clears the whole wishlist', () => {
    const { result } = renderHook(() => useFavorites());
    act(() => {
      result.current.toggleFavorite('1');
      result.current.toggleFavorite('2');
    });
    expect(result.current.count).toBe(2);
    act(() => result.current.clearFavorites());
    expect(result.current.count).toBe(0);
  });
});
