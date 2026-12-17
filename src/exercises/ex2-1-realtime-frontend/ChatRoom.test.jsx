import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChatRoom } from './ChatRoom.jsx';

const { onAuthChange, signInWithGoogle, signOutUser, getCurrentIdToken, useRealtimeRoom } =
  vi.hoisted(() => ({
    onAuthChange: vi.fn(),
    signInWithGoogle: vi.fn(),
    signOutUser: vi.fn(),
    getCurrentIdToken: vi.fn(),
    useRealtimeRoom: vi.fn(),
  }));

vi.mock('./firebase.js', () => ({
  onAuthChange,
  signInWithGoogle,
  signOutUser,
  getCurrentIdToken,
}));

vi.mock('./useRealtimeRoom.js', () => ({ useRealtimeRoom }));

const APPEAL_HUB_URL = 'http://api.test/api/v2/rooms/appeal-hub/messages';
const HEN_HO_URL = 'http://api.test/api/v2/rooms/hen-ho/messages';
const SIGN_IN = 'Đăng nhập với Google';
const SIGN_OUT = 'Đăng xuất';
const SEND = 'Gửi';
const LOADING = 'Đang tải tin nhắn';

const authListeners = [];
const unsubscribes = [];

const at = (second) => `2026-01-01T00:00:0${second}.000Z`;

const makeMessage = ({
  _id = 'm1',
  text = 'Tin 1',
  senderName = 'An',
  createdAt = at(1),
  role = 'user',
} = {}) => ({ _id, text, senderName, createdAt, role });

const createDeferred = () => {
  const deferred = {};
  deferred.promise = new Promise((resolvePromise, rejectPromise) => {
    deferred.resolve = resolvePromise;
    deferred.reject = rejectPromise;
  });
  return deferred;
};

const okResponse = (body, status = 200) => ({ ok: true, status, json: async () => body });

const failedResponse = (status) => ({
  ok: false,
  status,
  json: async () => ({ error: 'Internal Server Error' }),
});

const methodOf = (init) => init?.method ?? 'GET';

const stubFetch = ({
  get = async () => okResponse([]),
  post = async () => okResponse(makeMessage(), 201),
} = {}) => {
  vi.stubGlobal(
    'fetch',
    vi.fn((url, init) => (methodOf(init) === 'POST' ? post(url, init) : get(url, init))),
  );
};

const requests = (method) => fetch.mock.calls.filter(([, init]) => methodOf(init) === method);

const renderRoom = (props = {}) => render(<ChatRoom roomId="appeal-hub" {...props} />);

const signIn = (user = { uid: 'u1', displayName: 'Lan' }) => {
  act(() => {
    authListeners.at(-1)(user);
  });
};

const signOutState = () => {
  act(() => {
    authListeners.at(-1)(null);
  });
};

const deliver = (message) => {
  act(() => {
    useRealtimeRoom.mock.lastCall[1](message);
  });
};

const settle = (run = () => {}) =>
  act(async () => {
    run();
  });

const waitForHistory = () =>
  waitFor(() => {
    expect(requests('GET')).toHaveLength(1);
    expect(screen.queryByText(LOADING)).toBeNull();
  });

const textbox = () => screen.getByRole('textbox', { name: 'Tin nhắn' });

const sendButton = () => screen.getByRole('button', { name: SEND });

const shownTimes = () =>
  screen
    .queryAllByRole('listitem')
    .map((item) => item.querySelector('time').getAttribute('datetime'));

const lastRealtimeRoomId = () => useRealtimeRoom.mock.lastCall[0];

describe('ChatRoom', () => {
  beforeEach(() => {
    authListeners.length = 0;
    unsubscribes.length = 0;
    let tokenCount = 0;

    onAuthChange.mockImplementation((listener) => {
      const unsubscribe = vi.fn();
      authListeners.push(listener);
      unsubscribes.push(unsubscribe);
      return unsubscribe;
    });
    signInWithGoogle.mockResolvedValue({ uid: 'u1', displayName: 'Lan' });
    signOutUser.mockResolvedValue(undefined);
    getCurrentIdToken.mockImplementation(async () => {
      tokenCount += 1;
      return `tok-${tokenCount}`;
    });

    vi.stubEnv('VITE_API_URL', 'http://api.test');
    stubFetch();
  });

  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('shows only the sign-in button and opens nothing while signed out', async () => {
    const user = userEvent.setup();
    renderRoom();
    signOutState();
    await settle();

    expect(screen.getAllByRole('button', { name: SIGN_IN })).toHaveLength(1);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    expect(fetch).toHaveBeenCalledTimes(0);
    expect(lastRealtimeRoomId()).toBe(null);
    expect(useRealtimeRoom.mock.calls.map(([roomId]) => roomId)).not.toContain('appeal-hub');
    expect(signInWithGoogle).toHaveBeenCalledTimes(0);

    await user.click(screen.getByRole('button', { name: SIGN_IN }));

    expect(signInWithGoogle).toHaveBeenCalledTimes(1);
  });

  it('shows the sign-in alert and stays signed out when the popup is closed', async () => {
    const user = userEvent.setup();
    signInWithGoogle.mockRejectedValue(
      Object.assign(new Error('Popup closed'), { code: 'auth/popup-closed-by-user' }),
    );
    renderRoom();
    signOutState();

    await user.click(screen.getByRole('button', { name: SIGN_IN }));
    const alert = await screen.findByRole('alert');

    expect(alert.textContent).toBe('Không đăng nhập được');
    expect(screen.getAllByRole('button', { name: SIGN_IN })).toHaveLength(1);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(0);
  });

  it('shows the user, the controls and the loading text until the history settles', async () => {
    const user = userEvent.setup();
    const history = createDeferred();
    stubFetch({ get: () => history.promise });
    renderRoom();
    signIn();

    expect(await screen.findAllByText(LOADING)).toHaveLength(1);
    expect(screen.getAllByText('Lan')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: SIGN_IN })).toBeNull();
    expect(screen.getAllByRole('textbox', { name: 'Tin nhắn' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: SEND })).toHaveLength(1);
    expect(lastRealtimeRoomId()).toBe('appeal-hub');

    await waitFor(() => expect(requests('GET')).toHaveLength(1));
    expect(screen.getAllByText(LOADING)).toHaveLength(1);

    await settle(() => history.resolve(okResponse([])));
    await waitFor(() => expect(screen.queryByText(LOADING)).toBeNull());
    expect(screen.queryByRole('alert')).toBeNull();

    expect(signOutUser).toHaveBeenCalledTimes(0);
    await user.click(screen.getByRole('button', { name: SIGN_OUT }));
    expect(signOutUser).toHaveBeenCalledTimes(1);
  });

  it('requests the history once with a fresh token and renders it in order', async () => {
    const rows = [
      makeMessage({ _id: 'm1', text: 'Chào buổi sáng', senderName: 'An', createdAt: at(1) }),
      makeMessage({ _id: 'm2', text: 'Chào buổi tối', senderName: 'Bình', createdAt: at(2) }),
    ];
    stubFetch({ get: async () => okResponse(rows) });
    renderRoom();
    signIn();
    await waitForHistory();

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(APPEAL_HUB_URL);
    expect(init.headers.Authorization).toBe('Bearer tok-1');
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(init.signal.aborted).toBe(false);

    const log = screen.getByRole('log');
    expect(log.getAttribute('aria-live')).toBe('polite');
    const items = within(log).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    rows.forEach((row, index) => {
      expect(within(items[index]).getAllByText(row.senderName)).toHaveLength(1);
      expect(within(items[index]).getAllByText(row.text)).toHaveLength(1);
      expect(items[index].querySelector('time').getAttribute('datetime')).toBe(row.createdAt);
    });
  });

  it('keeps list items inside a real list so assistive technology reads them as a list', async () => {
    stubFetch({ get: async () => okResponse([makeMessage({ _id: 'm1', createdAt: at(1) })]) });
    renderRoom();
    signIn();
    await waitForHistory();

    const log = screen.getByRole('log');
    expect(log.tagName).not.toBe('UL');
    const list = within(log).getByRole('list');
    expect(list.tagName).toBe('UL');
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);
  });

  it.each([
    ['the request rejects', () => Promise.reject(new Error('network down'))],
    ['the response is not ok', async () => failedResponse(500)],
  ])('shows the history alert when %s', async (_label, get) => {
    stubFetch({ get });
    renderRoom();
    signIn();

    const alert = await screen.findByRole('alert');

    expect(alert.textContent).toBe('Không tải được tin nhắn');
    expect(screen.queryByText(LOADING)).toBeNull();
    expect(shownTimes()).toStrictEqual([]);
  });

  it('posts the trimmed text with a fresh token, then adds the message and clears the textbox', async () => {
    const user = userEvent.setup();
    const sending = createDeferred();
    const created = makeMessage({ _id: 'm5', text: 'Hello', senderName: 'Lan', createdAt: at(5) });
    stubFetch({ post: () => sending.promise });
    renderRoom();
    signIn();
    await waitForHistory();

    await user.type(textbox(), '  Hello  ');
    expect(sendButton().disabled).toBe(false);
    await user.click(sendButton());
    await waitFor(() => expect(requests('POST')).toHaveLength(1));

    const [url, init] = requests('POST')[0];
    expect(url).toBe(APPEAL_HUB_URL);
    expect(init.method).toBe('POST');
    expect(init.headers).toStrictEqual({
      Authorization: 'Bearer tok-2',
      'Content-Type': 'application/json',
    });
    expect(JSON.parse(init.body)).toStrictEqual({ text: 'Hello' });
    expect(sendButton().disabled).toBe(true);
    expect(shownTimes()).toStrictEqual([]);

    await settle(() => sending.resolve(okResponse(created, 201)));
    await waitFor(() => {
      expect(shownTimes()).toStrictEqual([at(5)]);
      expect(textbox().value).toBe('');
    });

    expect(within(screen.getByRole('log')).getAllByText('Hello')).toHaveLength(1);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(requests('POST')).toHaveLength(1);
    expect(requests('GET')).toHaveLength(1);
  });

  it('sends once when Enter is pressed in the textbox', async () => {
    const user = userEvent.setup();
    const created = makeMessage({ _id: 'm5', text: 'Hello', createdAt: at(5) });
    stubFetch({ post: async () => okResponse(created, 201) });
    renderRoom();
    signIn();
    await waitForHistory();

    await user.type(textbox(), 'Hello{Enter}');
    await waitFor(() => expect(shownTimes()).toStrictEqual([at(5)]));

    expect(requests('POST')).toHaveLength(1);
    expect(JSON.parse(requests('POST')[0][1].body)).toStrictEqual({ text: 'Hello' });
  });

  it('disables sending while the textbox is empty and enables it after typing', async () => {
    const user = userEvent.setup();
    renderRoom();
    signIn();
    await waitForHistory();

    expect(textbox().value).toBe('');
    expect(sendButton().disabled).toBe(true);

    await user.type(textbox(), 'a');

    expect(sendButton().disabled).toBe(false);
  });

  it('keeps sending disabled for a whitespace-only textbox until real text is added', async () => {
    const user = userEvent.setup();
    renderRoom();
    signIn();
    await waitForHistory();

    await user.type(textbox(), '   ');

    expect(textbox().value).toBe('   ');
    expect(sendButton().disabled).toBe(true);

    await user.type(textbox(), 'a');

    expect(sendButton().disabled).toBe(false);
  });

  it('keeps the typed text and shows the send alert when sending fails', async () => {
    const user = userEvent.setup();
    stubFetch({ post: async () => failedResponse(500) });
    renderRoom();
    signIn();
    await waitForHistory();

    await user.type(textbox(), '  Hello  ');
    await user.click(sendButton());
    const alert = await screen.findByRole('alert');

    expect(alert.textContent).toBe('Không gửi được tin nhắn');
    expect(textbox().value).toBe('  Hello  ');
    expect(shownTimes()).toStrictEqual([]);
    await waitFor(() => expect(sendButton().disabled).toBe(false));
    expect(requests('POST')).toHaveLength(1);
  });

  it('sends one POST for two submits in the same act', async () => {
    const user = userEvent.setup();
    const sending = createDeferred();
    const created = makeMessage({ _id: 'm5', text: 'Hello', createdAt: at(5) });
    stubFetch({ post: () => sending.promise });
    renderRoom();
    signIn();
    await waitForHistory();
    await user.type(textbox(), 'Hello');
    const form = textbox().closest('form');

    act(() => {
      fireEvent.submit(form);
      fireEvent.submit(form);
    });
    await waitFor(() => expect(requests('POST')).toHaveLength(1));
    await settle(() => sending.resolve(okResponse(created, 201)));
    await waitFor(() => expect(shownTimes()).toStrictEqual([at(5)]));

    expect(requests('POST')).toHaveLength(1);
  });

  it('inserts realtime messages in ascending createdAt order', async () => {
    const rows = [
      makeMessage({ _id: 'm2', text: 'Tin 2', createdAt: at(2) }),
      makeMessage({ _id: 'm3', text: 'Tin 3', createdAt: at(3) }),
    ];
    stubFetch({ get: async () => okResponse(rows) });
    renderRoom();
    signIn();
    await waitForHistory();
    expect(shownTimes()).toStrictEqual([at(2), at(3)]);

    deliver(makeMessage({ _id: 'm4', text: 'Tin 4', createdAt: at(4) }));
    expect(shownTimes()).toStrictEqual([at(2), at(3), at(4)]);

    deliver(makeMessage({ _id: 'm1', text: 'Tin 1', createdAt: at(1) }));
    expect(shownTimes()).toStrictEqual([at(1), at(2), at(3), at(4)]);
  });

  it('keeps one item when realtime repeats a history message', async () => {
    const rows = [
      makeMessage({ _id: 'm1', text: 'Tin 1', createdAt: at(1) }),
      makeMessage({ _id: 'm2', text: 'Tin 2', createdAt: at(2) }),
    ];
    stubFetch({ get: async () => okResponse(rows) });
    renderRoom();
    signIn();
    await waitForHistory();

    deliver(makeMessage({ _id: 'm1', text: 'Tin 1', createdAt: at(1) }));

    expect(shownTimes()).toStrictEqual([at(1), at(2)]);
    expect(screen.getAllByText('Tin 1')).toHaveLength(1);
  });

  it('keeps one item when realtime repeats a message returned by the POST', async () => {
    const user = userEvent.setup();
    const created = makeMessage({ _id: 'm5', text: 'Hello', createdAt: at(5) });
    stubFetch({ post: async () => okResponse(created, 201) });
    renderRoom();
    signIn();
    await waitForHistory();
    await user.type(textbox(), 'Hello');
    await user.click(sendButton());
    await waitFor(() => expect(shownTimes()).toStrictEqual([at(5)]));

    deliver({ ...created });

    expect(shownTimes()).toStrictEqual([at(5)]);
    expect(within(screen.getByRole('log')).getAllByText('Hello')).toHaveLength(1);
  });

  it('merges a realtime message that arrives before the history resolves', async () => {
    const history = createDeferred();
    stubFetch({ get: () => history.promise });
    renderRoom();
    signIn();
    await waitFor(() => expect(requests('GET')).toHaveLength(1));

    deliver(makeMessage({ _id: 'm2', text: 'Tin 2', createdAt: at(2) }));
    await settle(() =>
      history.resolve(
        okResponse([
          makeMessage({ _id: 'm1', text: 'Tin 1', createdAt: at(1) }),
          makeMessage({ _id: 'm3', text: 'Tin 3', createdAt: at(3) }),
        ]),
      ),
    );

    await waitFor(() => expect(shownTimes()).toStrictEqual([at(1), at(2), at(3)]));
    expect(screen.getAllByText('Tin 2')).toHaveLength(1);
  });

  it('renders HTML in a message as literal text and limits the textbox length', async () => {
    const text = '<img src=x onerror=alert(1)>';
    stubFetch({ get: async () => okResponse([makeMessage({ text })]) });
    const { container } = renderRoom();
    signIn();
    await waitForHistory();

    expect(screen.getByText(text).textContent).toBe(text);
    expect(container.querySelector('img')).toBeNull();
    expect(textbox().getAttribute('maxlength')).toBe('1000');
  });

  it('replaces the messages with those of the new room when roomId changes', async () => {
    const nextHistory = createDeferred();
    stubFetch({
      get: (url) =>
        url === HEN_HO_URL
          ? nextHistory.promise
          : Promise.resolve(okResponse([makeMessage({ _id: 'm1', createdAt: at(1) })])),
    });
    const { rerender } = renderRoom();
    signIn();
    await waitForHistory();
    expect(shownTimes()).toStrictEqual([at(1)]);

    rerender(<ChatRoom roomId="hen-ho" />);

    expect(shownTimes()).toStrictEqual([]);
    expect(lastRealtimeRoomId()).toBe('hen-ho');
    await waitFor(() => expect(requests('GET')).toHaveLength(2));
    const [url, init] = requests('GET')[1];
    expect(url).toBe(HEN_HO_URL);
    expect(init.headers.Authorization).toBe('Bearer tok-2');
    expect(init.signal.aborted).toBe(false);

    await settle(() =>
      nextHistory.resolve(okResponse([makeMessage({ _id: 'h1', createdAt: at(7) })])),
    );
    await waitFor(() => expect(shownTimes()).toStrictEqual([at(7)]));
  });

  it('aborts the old room request and ignores its late response', async () => {
    const oldHistory = createDeferred();
    stubFetch({
      get: (url) =>
        url === APPEAL_HUB_URL
          ? oldHistory.promise
          : Promise.resolve(okResponse([makeMessage({ _id: 'h1', createdAt: at(7) })])),
    });
    const { rerender } = renderRoom();
    signIn();
    await waitFor(() => expect(requests('GET')).toHaveLength(1));
    const { signal } = requests('GET')[0][1];
    expect(signal.aborted).toBe(false);

    rerender(<ChatRoom roomId="hen-ho" />);

    expect(signal.aborted).toBe(true);
    await waitFor(() => expect(shownTimes()).toStrictEqual([at(7)]));

    await settle(() =>
      oldHistory.resolve(
        okResponse([makeMessage({ _id: 'm1', text: 'Tin cũ', createdAt: at(1) })]),
      ),
    );
    await settle();

    expect(shownTimes()).toStrictEqual([at(7)]);
    expect(screen.queryByText('Tin cũ')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(requests('GET').map(([url]) => url)).toStrictEqual([APPEAL_HUB_URL, HEN_HO_URL]);
  });

  it('aborts the pending history and unsubscribes from auth once on unmount', async () => {
    const history = createDeferred();
    stubFetch({ get: () => history.promise });
    const { unmount } = renderRoom();
    signIn();
    await waitFor(() => expect(requests('GET')).toHaveLength(1));
    const { signal } = requests('GET')[0][1];
    expect(signal.aborted).toBe(false);
    expect(unsubscribes).toHaveLength(1);
    expect(unsubscribes[0]).toHaveBeenCalledTimes(0);

    unmount();

    expect(signal.aborted).toBe(true);
    expect(unsubscribes).toHaveLength(1);
    expect(unsubscribes[0]).toHaveBeenCalledTimes(1);
  });

  it('clears the messages and closes the room on sign-out', async () => {
    const nextHistory = createDeferred();
    const histories = [
      Promise.resolve(okResponse([makeMessage({ _id: 'm1', createdAt: at(1) })])),
      nextHistory.promise,
    ];
    stubFetch({ get: () => histories.shift() });
    renderRoom();
    signIn();
    await waitForHistory();
    expect(shownTimes()).toStrictEqual([at(1)]);

    signOutState();

    expect(shownTimes()).toStrictEqual([]);
    expect(screen.getAllByRole('button', { name: SIGN_IN })).toHaveLength(1);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(lastRealtimeRoomId()).toBe(null);

    signIn();
    await waitFor(() => expect(requests('GET')).toHaveLength(2));

    expect(shownTimes()).toStrictEqual([]);
  });

  it('contains no unsafe HTML, server secret or process.env access', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/exercises/ex2-1-realtime-frontend/ChatRoom.jsx'),
      'utf8',
    );

    expect(source.trim().length).toBeGreaterThan(0);
    expect(source).not.toContain('dangerouslySetInnerHTML');
    expect(source).not.toContain('PUSHER_SECRET');
    expect(source).not.toContain('process.env');
  });
});