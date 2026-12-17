import process from 'node:process';
import { StrictMode } from 'react';
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getModelContext, useWebMcpTools } from './useWebMcpTools.js';

const installModelContext = (target = document, modelContext = { registerTool: vi.fn() }) => {
  Object.defineProperty(target, 'modelContext', { configurable: true, value: modelContext });
  return modelContext;
};

const makeTools = () => [{ name: 'one' }, { name: 'two' }, { name: 'three' }];
const nameOf = (registerTool, call) => registerTool.mock.calls[call][0].name;
const signalOf = (registerTool, call) => registerTool.mock.calls[call][1].signal;
const nextMacrotask = () =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

afterEach(() => {
  cleanup();
  delete document.modelContext;
  delete navigator.modelContext;
  vi.resetAllMocks();
});

describe('getModelContext', () => {
  it('returns undefined when neither document nor navigator has one', () => {
    expect(getModelContext()).toBeUndefined();
  });

  it('prefers document.modelContext over navigator.modelContext', () => {
    const documentContext = installModelContext(document);
    installModelContext(navigator);

    expect(getModelContext()).toBe(documentContext);
  });

  it('falls back to navigator.modelContext', () => {
    const navigatorContext = installModelContext(navigator);

    expect(getModelContext()).toBe(navigatorContext);
  });
});

describe('useWebMcpTools', () => {
  it('does not throw without a modelContext', () => {
    expect(() => {
      const { unmount } = renderHook(() => useWebMcpTools(makeTools()));
      unmount();
    }).not.toThrow();
  });

  it('registers every tool with one shared active signal', () => {
    const { registerTool } = installModelContext();
    const tools = makeTools();

    renderHook(() => useWebMcpTools(tools));

    expect(registerTool).toHaveBeenCalledTimes(3);
    expect([0, 1, 2].map((call) => nameOf(registerTool, call))).toStrictEqual(['one', 'two', 'three']);
    expect(registerTool.mock.calls[0][0]).toBe(tools[0]);
    expect(signalOf(registerTool, 0)).toBeInstanceOf(AbortSignal);
    expect(signalOf(registerTool, 1)).toBe(signalOf(registerTool, 0));
    expect(signalOf(registerTool, 0).aborted).toBe(false);
  });

  it('aborts on unmount without calling unregisterTool', () => {
    const { registerTool, unregisterTool } = installModelContext(document, {
      registerTool: vi.fn(),
      unregisterTool: vi.fn(),
    });
    const tools = makeTools();
    const { unmount } = renderHook(() => useWebMcpTools(tools));
    const signal = signalOf(registerTool, 0);

    unmount();

    expect(signal.aborted).toBe(true);
    expect(unregisterTool).toHaveBeenCalledTimes(0);
  });

  it('leaves only the second set of registrations active under StrictMode', () => {
    const { registerTool } = installModelContext();
    const tools = makeTools();

    renderHook(() => useWebMcpTools(tools), { wrapper: StrictMode });

    expect(registerTool).toHaveBeenCalledTimes(6);
    expect(signalOf(registerTool, 0).aborted).toBe(true);
    expect(signalOf(registerTool, 3).aborted).toBe(false);
    expect(signalOf(registerTool, 3)).not.toBe(signalOf(registerTool, 0));
  });

  it('re-registers when the tools change and aborts the old registrations', () => {
    const { registerTool } = installModelContext();
    const first = makeTools();
    const second = [{ name: 'four' }];
    const { rerender } = renderHook(({ tools }) => useWebMcpTools(tools), {
      initialProps: { tools: first },
    });

    rerender({ tools: second });

    expect(registerTool).toHaveBeenCalledTimes(4);
    expect(signalOf(registerTool, 0).aborted).toBe(true);
    expect(nameOf(registerTool, 3)).toBe('four');
    expect(signalOf(registerTool, 3).aborted).toBe(false);
  });

  it('does not register again when rerendered with the same tools', () => {
    const { registerTool } = installModelContext();
    const tools = makeTools();
    const { rerender } = renderHook(() => useWebMcpTools(tools));

    rerender();

    expect(registerTool).toHaveBeenCalledTimes(3);
  });

  it('keeps registering the other tools when one throws synchronously', () => {
    const { registerTool } = installModelContext();
    registerTool.mockImplementationOnce(() => {
      throw new Error('registration failed');
    });

    expect(() => {
      renderHook(() => useWebMcpTools(makeTools()));
    }).not.toThrow();

    expect(registerTool).toHaveBeenCalledTimes(3);
  });

  it('leaves no unhandled rejection when registration rejects', async () => {
    const unhandled = [];
    const record = (reason) => unhandled.push(reason);
    installModelContext(document, { registerTool: () => Promise.reject(new Error('nope')) });
    process.on('unhandledRejection', record);

    try {
      renderHook(() => useWebMcpTools(makeTools()));
      await nextMacrotask();
      await nextMacrotask();
    } finally {
      process.off('unhandledRejection', record);
    }

    expect(unhandled).toStrictEqual([]);
  });

  it('uses navigator.modelContext when document has none', () => {
    const { registerTool } = installModelContext(navigator);

    renderHook(() => useWebMcpTools(makeTools()));

    expect(registerTool).toHaveBeenCalledTimes(3);
  });
});
