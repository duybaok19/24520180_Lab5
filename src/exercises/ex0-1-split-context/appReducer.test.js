import { describe, it, expect } from 'vitest';
import { appReducer, initialState } from './appReducer.js';

describe('appReducer', () => {
  it('has the correct initial state', () => {
    expect(initialState).toStrictEqual({
      theme: 'dark',
      activeTab: 'reels',
    });
  });

  describe('TOGGLE_THEME', () => {
    it.each([
      ['dark', 'light'],
      ['light', 'dark'],
    ])('toggles %s to %s and preserves activeTab', (from, to) => {
      const state = { theme: from, activeTab: 'evidence' };

      const result = appReducer(state, { type: 'TOGGLE_THEME' });

      expect(result).toStrictEqual({ theme: to, activeTab: 'evidence' });
      expect(result).not.toBe(state);
    });

    it('returns to the original state after two consecutive toggles', () => {
      const state = { theme: 'dark', activeTab: 'reels' };

      const result = appReducer(
        appReducer(state, { type: 'TOGGLE_THEME' }),
        { type: 'TOGGLE_THEME' },
      );

      expect(result).toStrictEqual(state);
    });
  });

  describe('SET_THEME', () => {
    it.each([
      ['dark', 'light'],
      ['light', 'dark'],
    ])('changes theme from %s to %s and preserves activeTab', (from, to) => {
      const state = { theme: from, activeTab: 'chat' };

      const result = appReducer(state, { type: 'SET_THEME', payload: to });

      expect(result).toStrictEqual({ theme: to, activeTab: 'chat' });
      expect(result).not.toBe(state);
    });

    it.each(['light', 'dark'])(
      'keeps an equal state when theme is already %s',
      (theme) => {
        const state = { theme, activeTab: 'chat' };

        const result = appReducer(state, { type: 'SET_THEME', payload: theme });

        expect(result).toStrictEqual(state);
      },
    );

    it.each(['blue', 'LIGHT', 'Dark', '', undefined, null, 1])(
      'returns the same state reference for invalid theme %s',
      (payload) => {
        const state = { theme: 'dark', activeTab: 'reels' };

        expect(appReducer(state, { type: 'SET_THEME', payload })).toBe(state);
      },
    );

    it('returns the same state reference when the payload is missing', () => {
      const state = { theme: 'dark', activeTab: 'reels' };

      expect(appReducer(state, { type: 'SET_THEME' })).toBe(state);
    });
  });

  describe('SET_TAB', () => {
    it.each(['reels', 'evidence', 'chat'])(
      'sets activeTab to %s and preserves theme',
      (tab) => {
        const from = tab === 'reels' ? 'chat' : 'reels';
        const state = { theme: 'light', activeTab: from };

        const result = appReducer(state, { type: 'SET_TAB', payload: tab });

        expect(result).toStrictEqual({ theme: 'light', activeTab: tab });
        expect(result).not.toBe(state);
      },
    );

    it.each(['unknown', 'Reels', 'CHAT', '', undefined, null, 42])(
      'returns the same state reference for invalid tab %s',
      (payload) => {
        const state = { theme: 'dark', activeTab: 'reels' };

        expect(appReducer(state, { type: 'SET_TAB', payload })).toBe(state);
      },
    );

    it('returns the same state reference when the payload is missing', () => {
      const state = { theme: 'dark', activeTab: 'reels' };

      expect(appReducer(state, { type: 'SET_TAB' })).toBe(state);
    });
  });

  describe('unknown and invalid actions', () => {
    it.each([
      ['unknown type', { type: 'NOPE' }],
      ['missing type', {}],
      ['payload only', { payload: 'light' }],
      ['null', null],
      ['undefined', undefined],
    ])('returns the same state and does not throw for %s', (_label, action) => {
      const state = { theme: 'light', activeTab: 'evidence' };

      expect(() => appReducer(state, action)).not.toThrow();
      expect(appReducer(state, action)).toBe(state);
    });
  });

  describe('immutability', () => {
    it.each([
      ['TOGGLE_THEME', { type: 'TOGGLE_THEME' }],
      ['SET_THEME', { type: 'SET_THEME', payload: 'light' }],
      ['SET_TAB', { type: 'SET_TAB', payload: 'chat' }],
    ])('does not mutate a frozen state for %s', (_label, action) => {
      const state = Object.freeze({ theme: 'dark', activeTab: 'reels' });

      expect(() => appReducer(state, action)).not.toThrow();
      expect(state).toStrictEqual({ theme: 'dark', activeTab: 'reels' });
    });

    it.each([
      ['TOGGLE_THEME', { type: 'TOGGLE_THEME' }],
      ['SET_THEME', { type: 'SET_THEME', payload: 'light' }],
      ['SET_TAB', { type: 'SET_TAB', payload: 'chat' }],
    ])('leaves the previous state unchanged after %s', (_label, action) => {
      const state = { theme: 'dark', activeTab: 'reels' };
      const snapshot = structuredClone(state);

      appReducer(state, action);

      expect(state).toStrictEqual(snapshot);
    });
  });

  describe('purity', () => {
    it('returns equal results for identical inputs', () => {
      const state = { theme: 'dark', activeTab: 'evidence' };
      const action = { type: 'TOGGLE_THEME' };

      expect(appReducer(state, action)).toStrictEqual(
        appReducer(state, action),
      );
    });
  });
});