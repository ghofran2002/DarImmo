import { describe, expect, it, vi } from 'vitest';
import { backOrNavigate } from './navigation';

describe('backOrNavigate', () => {
  it('uses the navigation history when available', () => {
    const navigation = { canGoBack: vi.fn(() => true), back: vi.fn() };
    const fallback = vi.fn();

    backOrNavigate(navigation, fallback);

    expect(navigation.back).toHaveBeenCalledOnce();
    expect(fallback).not.toHaveBeenCalled();
  });

  it('uses the route fallback when there is no navigation history', () => {
    const navigation = { canGoBack: vi.fn(() => false), back: vi.fn() };
    const fallback = vi.fn();

    backOrNavigate(navigation, fallback);

    expect(navigation.back).not.toHaveBeenCalled();
    expect(fallback).toHaveBeenCalledOnce();
  });
});
