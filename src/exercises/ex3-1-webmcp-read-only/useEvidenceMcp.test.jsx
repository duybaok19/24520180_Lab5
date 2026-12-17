import process from 'node:process';
import { StrictMode } from 'react';
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useEvidenceMcp } from './useEvidenceMcp.js';

const installModelContext = (target = document, modelContext = { registerTool: vi.fn() }) => {
  Object.defineProperty(target, 'modelContext', { configurable: true, value: modelContext });
  return modelContext;
};

const renderEvidenceMcp = (queryClips = vi.fn(() => []), options = {}) =>
  renderHook(({ queryClips: currentQueryClips }) => useEvidenceMcp(currentQueryClips), {
    ...options,
    initialProps: { queryClips },
  });

const toolOf = (registerTool, call = 0) => registerTool.mock.calls[call][0];

const signalOf = (registerTool, call = 0) => registerTool.mock.calls[call][1].signal;

const makeClips = (count) =>
  Array.from({ length: count }, (_, index) => ({ id: `clip-${index + 1}` }));

const nextMacrotask = () =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

describe('useEvidenceMcp', () => {
  afterEach(() => {
    cleanup();
    delete document.modelContext;
    delete navigator.modelContext;
    vi.resetAllMocks();
  });

  it('does not throw when neither document nor navigator has a modelContext', () => {
    expect('modelContext' in document).toBe(false);
    expect('modelContext' in navigator).toBe(false);

    expect(() => {
      const { unmount } = renderEvidenceMcp();
      unmount();
    }).not.toThrow();
  });

  it('registers one tool on mount with an active AbortSignal', () => {
    const { registerTool } = installModelContext();

    renderEvidenceMcp();

    expect(registerTool).toHaveBeenCalledTimes(1);
    expect(signalOf(registerTool)).toBeInstanceOf(AbortSignal);
    expect(signalOf(registerTool).aborted).toBe(false);
  });

  it('describes a read-only searchEvidenceClips tool', () => {
    const { registerTool } = installModelContext();

    renderEvidenceMcp();

    const tool = toolOf(registerTool);
    expect(tool.name).toBe('searchEvidenceClips');
    expect(typeof tool.description).toBe('string');
    expect(tool.description.trim().length).toBeGreaterThan(0);
    expect(tool.inputSchema).toStrictEqual({
      type: 'object',
      properties: { player: { type: 'string' } },
      required: ['player'],
    });
    expect(tool.annotations).toStrictEqual({ readOnlyHint: true });
    expect('parameters' in tool).toBe(false);
    expect('readOnlyHint' in tool).toBe(false);
  });

  it('aborts the signal on unmount without calling unregisterTool', () => {
    const { registerTool, unregisterTool } = installModelContext(document, {
      registerTool: vi.fn(),
      unregisterTool: vi.fn(),
    });
    const { unmount } = renderEvidenceMcp();
    const signal = signalOf(registerTool);
    expect(signal.aborted).toBe(false);

    unmount();

    expect(signal.aborted).toBe(true);
    expect(registerTool).toHaveBeenCalledTimes(1);
    expect(unregisterTool).toHaveBeenCalledTimes(0);
  });

  it('leaves only the second registration active under StrictMode', () => {
    const { registerTool } = installModelContext();

    renderEvidenceMcp(undefined, { wrapper: StrictMode });

    expect(registerTool).toHaveBeenCalledTimes(2);
    const firstSignal = signalOf(registerTool, 0);
    const secondSignal = signalOf(registerTool, 1);
    expect(firstSignal).not.toBe(secondSignal);
    expect(firstSignal.aborted).toBe(true);
    expect(secondSignal.aborted).toBe(false);
  });

  it('queries once with the trimmed player and returns the player with the clips', async () => {
    const { registerTool } = installModelContext();
    const clips = makeClips(2);
    const queryClips = vi.fn(() => clips);
    renderEvidenceMcp(queryClips);
    expect(queryClips).toHaveBeenCalledTimes(0);

    const result = await toolOf(registerTool).execute({ player: '  hoa  ' });

    expect(queryClips).toHaveBeenCalledTimes(1);
    expect(queryClips).toHaveBeenCalledWith('hoa');
    expect(result).toStrictEqual({
      player: 'hoa',
      clips: [{ id: 'clip-1' }, { id: 'clip-2' }],
    });
  });

  it('returns only the first 20 of 25 clips', async () => {
    const { registerTool } = installModelContext();
    renderEvidenceMcp(vi.fn(() => makeClips(25)));

    const result = await toolOf(registerTool).execute({ player: 'hoa' });

    expect(result.clips).toHaveLength(20);
    expect(result).toStrictEqual({ player: 'hoa', clips: makeClips(20) });
  });

  it.each([
    ['missing', {}],
    ['not a string', { player: 123 }],
    ['an empty string', { player: '' }],
    ['only whitespace', { player: '   ' }],
    ['61 characters long', { player: 'a'.repeat(61) }],
  ])('rejects without querying when player is %s', async (_label, input) => {
    const { registerTool } = installModelContext();
    const queryClips = vi.fn(() => makeClips(1));
    renderEvidenceMcp(queryClips);

    await expect(toolOf(registerTool).execute(input)).rejects.toThrow(
      new Error('Invalid player'),
    );

    expect(queryClips).toHaveBeenCalledTimes(0);
  });

  it('accepts a player of exactly 60 characters', async () => {
    const { registerTool } = installModelContext();
    const player = 'a'.repeat(60);
    const queryClips = vi.fn(() => makeClips(1));
    renderEvidenceMcp(queryClips);

    const result = await toolOf(registerTool).execute({ player });

    expect(queryClips).toHaveBeenCalledTimes(1);
    expect(queryClips).toHaveBeenCalledWith(player);
    expect(result).toStrictEqual({ player, clips: [{ id: 'clip-1' }] });
  });

  it('measures the 60-character limit after trimming the player', async () => {
    const { registerTool } = installModelContext();
    const name = 'a'.repeat(60);
    const queryClips = vi.fn(() => makeClips(1));
    renderEvidenceMcp(queryClips);

    const result = await toolOf(registerTool).execute({ player: `  ${name}  ` });

    expect(queryClips).toHaveBeenCalledTimes(1);
    expect(queryClips).toHaveBeenCalledWith(name);
    expect(result).toStrictEqual({ player: name, clips: [{ id: 'clip-1' }] });
  });

  it('waits for an asynchronous queryClips before resolving', async () => {
    const { registerTool } = installModelContext();
    const onSettled = vi.fn();
    let resolveClips;
    const pendingClips = new Promise((resolve) => {
      resolveClips = resolve;
    });
    renderEvidenceMcp(vi.fn(() => pendingClips));

    const execution = toolOf(registerTool).execute({ player: 'hoa' });
    execution.then(onSettled, onSettled);
    await nextMacrotask();
    expect(onSettled).toHaveBeenCalledTimes(0);

    resolveClips(makeClips(1));

    await expect(execution).resolves.toStrictEqual({
      player: 'hoa',
      clips: [{ id: 'clip-1' }],
    });
  });

  it('uses the latest queryClips after a rerender without registering again', async () => {
    const { registerTool } = installModelContext();
    const firstQuery = vi.fn(() => [{ id: 'old' }]);
    const secondQuery = vi.fn(() => [{ id: 'new' }]);
    const { rerender } = renderEvidenceMcp(firstQuery);

    rerender({ queryClips: secondQuery });

    expect(registerTool).toHaveBeenCalledTimes(1);
    expect(signalOf(registerTool).aborted).toBe(false);

    const result = await toolOf(registerTool).execute({ player: 'hoa' });

    expect(result).toStrictEqual({ player: 'hoa', clips: [{ id: 'new' }] });
    expect(secondQuery).toHaveBeenCalledTimes(1);
    expect(secondQuery).toHaveBeenCalledWith('hoa');
    expect(firstQuery).toHaveBeenCalledTimes(0);
  });

  it('does not throw when registerTool throws synchronously', () => {
    const { registerTool } = installModelContext();
    registerTool.mockImplementation(() => {
      throw new Error('registration failed');
    });

    expect(() => {
      renderEvidenceMcp();
    }).not.toThrow();

    expect(registerTool).toHaveBeenCalledTimes(1);
  });

  it('leaves no unhandled rejection when registerTool rejects', async () => {
    const registeredNames = [];
    const unhandledReasons = [];
    const recordUnhandled = (reason) => {
      unhandledReasons.push(reason);
    };
    installModelContext(document, {
      registerTool: (tool) => {
        registeredNames.push(tool.name);
        return Promise.reject(new Error('registration failed'));
      },
    });
    process.on('unhandledRejection', recordUnhandled);

    try {
      renderEvidenceMcp();
      await nextMacrotask();
      await nextMacrotask();
    } finally {
      process.off('unhandledRejection', recordUnhandled);
    }

    expect(registeredNames).toStrictEqual(['searchEvidenceClips']);
    expect(unhandledReasons).toStrictEqual([]);
  });

  it('falls back to navigator.modelContext when document has none', () => {
    const { registerTool } = installModelContext(navigator);
    expect('modelContext' in document).toBe(false);

    renderEvidenceMcp();

    expect(registerTool).toHaveBeenCalledTimes(1);
    expect(toolOf(registerTool).name).toBe('searchEvidenceClips');
    expect(signalOf(registerTool).aborted).toBe(false);
  });
});