import { StrictMode } from 'react';
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useWebMcpChatTools } from './useWebMcpChatTools.js';

const BASE_URL = 'http://localhost:3001';
const ROOM_ID = 'appeal-hub';
const MESSAGE = 'Please review my appeal';

const installModelContext = (target = document, modelContext = { registerTool: vi.fn() }) => {
  Object.defineProperty(target, 'modelContext', { configurable: true, value: modelContext });
  return modelContext;
};

const renderTools = (props = {}, options = {}) =>
  renderHook((current) => useWebMcpChatTools(current), {
    ...options,
    initialProps: { baseUrl: BASE_URL, getIdToken: vi.fn(async () => 'token-1'), ...props },
  });

const toolOf = (registerTool, call = 0) => registerTool.mock.calls[call][0];
const signalOf = (registerTool, call = 0) => registerTool.mock.calls[call][1].signal;
const makeClient = () => ({ requestUserInteraction: vi.fn((callback) => callback()) });

const stubFetch = (status = 201) => {
  const fetchMock = vi.fn(async () => ({ status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

describe('useWebMcpChatTools', () => {
  afterEach(() => {
    cleanup();
    delete document.modelContext;
    delete navigator.modelContext;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.resetAllMocks();
  });

  it('does not throw when neither document nor navigator has a modelContext', () => {
    expect('modelContext' in document).toBe(false);
    expect('modelContext' in navigator).toBe(false);

    expect(() => {
      const { unmount } = renderTools();
      unmount();
    }).not.toThrow();
  });

  it('registers the sendSupportMessage tool once with an active AbortSignal', () => {
    const { registerTool } = installModelContext();

    renderTools();

    expect(registerTool).toHaveBeenCalledTimes(1);
    expect(toolOf(registerTool).name).toBe('sendSupportMessage');
    expect(toolOf(registerTool).annotations).toStrictEqual({
      readOnlyHint: false,
      untrustedContentHint: true,
    });
    expect(signalOf(registerTool)).toBeInstanceOf(AbortSignal);
    expect(signalOf(registerTool).aborted).toBe(false);
  });

  it('aborts the signal on unmount without calling unregisterTool', () => {
    const { registerTool, unregisterTool } = installModelContext(document, {
      registerTool: vi.fn(),
      unregisterTool: vi.fn(),
    });
    const { unmount } = renderTools();
    const signal = signalOf(registerTool);

    unmount();

    expect(signal.aborted).toBe(true);
    expect(unregisterTool).toHaveBeenCalledTimes(0);
  });

  it('leaves only the second registration active under StrictMode', () => {
    const { registerTool } = installModelContext();

    renderTools({}, { wrapper: StrictMode });

    expect(registerTool).toHaveBeenCalledTimes(2);
    expect(signalOf(registerTool, 0)).not.toBe(signalOf(registerTool, 1));
    expect(signalOf(registerTool, 0).aborted).toBe(true);
    expect(signalOf(registerTool, 1).aborted).toBe(false);
  });

  it('asks with window.confirm showing the room and message, then posts with the token', async () => {
    const { registerTool } = installModelContext();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const fetchMock = stubFetch(201);
    renderTools();

    const result = await toolOf(registerTool).execute(
      { roomId: ROOM_ID, message: MESSAGE },
      makeClient(),
    );

    expect(confirm).toHaveBeenCalledTimes(1);
    expect(confirm.mock.calls[0][0]).toContain(ROOM_ID);
    expect(confirm.mock.calls[0][0]).toContain(MESSAGE);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE_URL}/api/v2/rooms/${ROOM_ID}/messages`);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer token-1');
    expect(result).toStrictEqual({ status: 'sent', roomId: ROOM_ID });
  });

  it('sends no request when the user declines the window.confirm dialog', async () => {
    const { registerTool } = installModelContext();
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const fetchMock = stubFetch(201);
    renderTools();

    await expect(
      toolOf(registerTool).execute({ roomId: ROOM_ID, message: MESSAGE }, makeClient()),
    ).rejects.toThrow(new Error('Action canceled by user'));

    expect(fetchMock).toHaveBeenCalledTimes(0);
  });

  it('uses a custom askUser instead of window.confirm', async () => {
    const { registerTool } = installModelContext();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const askUser = vi.fn(async () => true);
    stubFetch(201);
    renderTools({ askUser });

    await toolOf(registerTool).execute({ roomId: ROOM_ID, message: MESSAGE }, makeClient());

    expect(askUser).toHaveBeenCalledTimes(1);
    expect(askUser).toHaveBeenCalledWith({ roomId: ROOM_ID, message: MESSAGE });
    expect(confirm).toHaveBeenCalledTimes(0);
  });

  it('uses the latest baseUrl and getIdToken after a rerender without registering again', async () => {
    const { registerTool } = installModelContext();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const fetchMock = stubFetch(201);
    const { rerender } = renderTools();

    rerender({ baseUrl: 'https://api.example.test', getIdToken: vi.fn(async () => 'token-2') });
    await toolOf(registerTool).execute({ roomId: ROOM_ID, message: MESSAGE }, makeClient());

    expect(registerTool).toHaveBeenCalledTimes(1);
    expect(signalOf(registerTool).aborted).toBe(false);
    expect(fetchMock.mock.calls[0][0]).toBe(`https://api.example.test/api/v2/rooms/${ROOM_ID}/messages`);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer token-2');
  });

  it('does not throw when registerTool throws synchronously', () => {
    const { registerTool } = installModelContext();
    registerTool.mockImplementation(() => {
      throw new Error('registration failed');
    });

    expect(() => {
      renderTools();
    }).not.toThrow();
    expect(registerTool).toHaveBeenCalledTimes(1);
  });

  it('falls back to navigator.modelContext when document has none', () => {
    const { registerTool } = installModelContext(navigator);
    expect('modelContext' in document).toBe(false);

    renderTools();

    expect(registerTool).toHaveBeenCalledTimes(1);
    expect(toolOf(registerTool).name).toBe('sendSupportMessage');
  });
});
