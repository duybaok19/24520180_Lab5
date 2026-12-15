import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { StrictMode } from 'react';
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useRealtimeRoom } from './useRealtimeRoom.js';

const { instances } = vi.hoisted(() => ({ instances: [] }));

vi.mock('pusher-js', () => ({
  default: class FakePusher {
    constructor(key, options) {
      this.key = key;
      this.options = options;
      this.connected = true;
      this.subscribe = vi.fn((name) => {
        const channel = {
          name,
          handlers: {},
          bind: vi.fn((event, cb) => {
            channel.handlers[event] = cb;
          }),
          unbind_all: vi.fn(),
        };
        return channel;
      });
      this.unsubscribe = vi.fn();
      this.disconnect = vi.fn(() => {
        this.connected = false;
      });
      instances.push(this);
    }
  },
}));

const liveConnections = () => instances.filter((i) => i.connected).length;

const channelOf = (instance) => instance.subscribe.mock.results[0].value;

const emit = (instance, event, payload) => {
  channelOf(instance).handlers[event](payload);
};

describe('useRealtimeRoom', () => {
  beforeEach(() => {
    instances.length = 0;
    vi.stubEnv('VITE_PUSHER_KEY', 'test-key');
    vi.stubEnv('VITE_PUSHER_CLUSTER', 'ap1');
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('constructs one Pusher, subscribes to the room channel and binds only chat-message', () => {
    renderHook(() => useRealtimeRoom('room-a', vi.fn()));

    expect(instances).toHaveLength(1);
    const [pusher] = instances;
    expect(pusher.key).toBe('test-key');
    expect(pusher.options).toStrictEqual({ cluster: 'ap1' });
    expect(pusher.subscribe).toHaveBeenCalledTimes(1);
    expect(pusher.subscribe).toHaveBeenCalledWith('room-room-a');
    expect(channelOf(pusher).bind).toHaveBeenCalledTimes(1);
    expect(channelOf(pusher).bind).toHaveBeenCalledWith('chat-message', expect.any(Function));
  });

  it('passes the exact payload object to onMessage once', () => {
    const onMessage = vi.fn();
    const payload = { id: 'm1', text: 'hello' };
    renderHook(() => useRealtimeRoom('room-a', onMessage));
    expect(onMessage).toHaveBeenCalledTimes(0);

    emit(instances[0], 'chat-message', payload);

    expect(onMessage).toHaveBeenCalledTimes(1);
    expect(onMessage.mock.calls[0][0]).toBe(payload);
  });

  it('delivers to the latest onMessage without reconnecting', () => {
    const first = vi.fn();
    const second = vi.fn();
    const payload = { id: 'm2', text: 'latest' };
    const { rerender } = renderHook(
      ({ onMessage }) => useRealtimeRoom('room-a', onMessage),
      { initialProps: { onMessage: first } },
    );

    rerender({ onMessage: second });

    expect(instances).toHaveLength(1);
    expect(instances[0].subscribe).toHaveBeenCalledTimes(1);
    expect(instances[0].disconnect).toHaveBeenCalledTimes(0);

    emit(instances[0], 'chat-message', payload);

    expect(second).toHaveBeenCalledTimes(1);
    expect(second.mock.calls[0][0]).toBe(payload);
    expect(first).toHaveBeenCalledTimes(0);
  });

  it('unbinds, unsubscribes and disconnects in that order on unmount', () => {
    const { unmount } = renderHook(() => useRealtimeRoom('room-a', vi.fn()));
    const [pusher] = instances;
    const channel = channelOf(pusher);
    expect(liveConnections()).toBe(1);

    unmount();

    expect(channel.unbind_all).toHaveBeenCalledTimes(1);
    expect(pusher.unsubscribe).toHaveBeenCalledTimes(1);
    expect(pusher.unsubscribe).toHaveBeenCalledWith('room-room-a');
    expect(pusher.disconnect).toHaveBeenCalledTimes(1);

    const [unbindOrder] = channel.unbind_all.mock.invocationCallOrder;
    const [unsubscribeOrder] = pusher.unsubscribe.mock.invocationCallOrder;
    const [disconnectOrder] = pusher.disconnect.mock.invocationCallOrder;
    expect(unbindOrder).toBeLessThan(unsubscribeOrder);
    expect(unsubscribeOrder).toBeLessThan(disconnectOrder);
    expect(liveConnections()).toBe(0);
  });

  it('replaces the connection when roomId changes', () => {
    const onMessage = vi.fn();
    const { rerender } = renderHook(
      ({ roomId }) => useRealtimeRoom(roomId, onMessage),
      { initialProps: { roomId: 'a' } },
    );
    expect(instances).toHaveLength(1);
    expect(instances[0].subscribe).toHaveBeenCalledWith('room-a');

    rerender({ roomId: 'b' });

    expect(instances).toHaveLength(2);
    const [first, second] = instances;
    expect(first.unsubscribe).toHaveBeenCalledTimes(1);
    expect(first.unsubscribe).toHaveBeenCalledWith('room-a');
    expect(first.disconnect).toHaveBeenCalledTimes(1);
    expect(second.subscribe).toHaveBeenCalledTimes(1);
    expect(second.subscribe).toHaveBeenCalledWith('room-b');
    expect(second.disconnect).toHaveBeenCalledTimes(0);
    expect(liveConnections()).toBe(1);
  });

    it('closes the connection and does not reconnect when roomId becomes null', () => {
    const onMessage = vi.fn();
    const { rerender } = renderHook(
      ({ roomId }) => useRealtimeRoom(roomId, onMessage),
      { initialProps: { roomId: 'a' } },
    );
    expect(liveConnections()).toBe(1);

    rerender({ roomId: null });

    expect(instances).toHaveLength(1);
    expect(instances[0].disconnect).toHaveBeenCalledTimes(1);
    expect(liveConnections()).toBe(0);
  });

  it('keeps a single connection across 20 rerenders and 20 messages', () => {
    const received = vi.fn();
    const payloads = Array.from({ length: 20 }, (_, index) => ({ id: `m${index}` }));
    const { rerender } = renderHook(() =>
      useRealtimeRoom('room-a', (message) => received(message)),
    );

    payloads.forEach((payload) => {
      rerender();
      emit(instances[0], 'chat-message', payload);
    });

    expect(received.mock.calls).toStrictEqual(payloads.map((payload) => [payload]));
    expect(instances).toHaveLength(1);
    expect(instances[0].subscribe).toHaveBeenCalledTimes(1);
    expect(liveConnections()).toBe(1);
  });

  it('leaves one live connection under StrictMode and none after unmount', () => {
    const { unmount } = renderHook(() => useRealtimeRoom('room-a', vi.fn()), {
      wrapper: StrictMode,
    });
    expect(liveConnections()).toBe(1);

    unmount();

    expect(liveConnections()).toBe(0);
  });

  it.each([
    ['an empty string', ''],
    ['null', null],
    ['undefined', undefined],
  ])('does not connect or throw when roomId is %s', (_label, roomId) => {
    expect(() => {
      const { unmount } = renderHook(() => useRealtimeRoom(roomId, vi.fn()));
      unmount();
    }).not.toThrow();
    expect(instances).toHaveLength(0);
  });

  it('does not connect or throw when VITE_PUSHER_KEY is empty', () => {
    vi.stubEnv('VITE_PUSHER_KEY', '');

    expect(() => {
      const { unmount } = renderHook(() => useRealtimeRoom('room-a', vi.fn()));
      unmount();
    }).not.toThrow();
    expect(instances).toHaveLength(0);
  });

  it('reads the key from the environment and hardcodes no secret or raw WebSocket', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/exercises/ex2-1-realtime-frontend/useRealtimeRoom.js'),
      'utf8',
    );

    expect(source.trim().length).toBeGreaterThan(0);
    expect(source).not.toMatch(/[0-9a-f]{20}/);
    expect(source).toContain('import.meta.env.VITE_PUSHER_KEY');
    expect(source).not.toContain('new WebSocket');
  });
});