import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import { startMessageStream } from './changeStream.js';

const RETRY_DELAY_MS = 1500;
const CREATED_AT = '2026-01-01T00:00:00.000Z';
const WATCH_ARGS = [[{ $match: { operationType: 'insert' } }]];

const flush = () => new Promise((resolve) => setImmediate(resolve));

const createStream = ({ closeFailure } = {}) => {
  const stream = new EventEmitter();
  stream.closeCalls = 0;
  stream.close = () => {
    stream.closeCalls += 1;
    return closeFailure ? Promise.reject(closeFailure) : Promise.resolve();
  };
  return stream;
};

const createMessage = ({ streams, watchFailures = [] }) => {
  const remainingStreams = [...streams];
  const watchCalls = [];
  return {
    watchCalls,
    watch: (...args) => {
      watchCalls.push(args);
      const failure = watchFailures.shift();
      if (failure) {
        throw failure;
      }
      return remainingStreams.shift();
    },
  };
};

const createPusher = ({ failures = [] }) => {
  const calls = [];
  return {
    calls,
    trigger: (...args) => {
      calls.push(args);
      const failure = failures.shift();
      return typeof failure === 'function' ? failure() : Promise.resolve();
    },
  };
};

const createTimers = () => {
  const scheduled = [];
  const cleared = [];
  return {
    scheduled,
    cleared,
    setTimer: (fn, ms) => {
      const id = scheduled.length + 1;
      scheduled.push({ id, fn, ms });
      return id;
    },
    clearTimer: (id) => {
      cleared.push(id);
    },
  };
};

const insertEvent = ({
  id = 'm1',
  roomId = 'appeal-hub',
  text = 'Hello',
  senderName = 'Lan',
  createdAt = new Date(CREATED_AT),
} = {}) => ({
  operationType: 'insert',
  fullDocument: {
    _id: { toString: () => id },
    roomId,
    text,
    senderName,
    senderUid: 'uid-secret',
    role: 'user',
    createdAt,
  },
});

const expectedCall = ({ id = 'm1', channel = 'room-appeal-hub', text = 'Hello' } = {}) => [
  channel,
  'chat-message',
  {
    _id: id,
    text,
    senderName: 'Lan',
    role: 'user',
    createdAt: new Date(CREATED_AT),
  },
];

const setup = ({
  streams = [createStream(), createStream()],
  watchFailures,
  failures,
} = {}) => {
  const Message = createMessage({ streams, watchFailures });
  const pusher = createPusher({ failures });
  const timers = createTimers();
  const errors = [];
  const handle = startMessageStream({
    Message,
    pusher,
    retryDelayMs: RETRY_DELAY_MS,
    setTimer: timers.setTimer,
    clearTimer: timers.clearTimer,
    onError: (error) => {
      errors.push(error);
    },
  });
  return { streams, Message, pusher, timers, errors, handle };
};

const emit = async (stream, event, payload) => {
  stream.emit(event, payload);
  await flush();
};

const runTimer = async (timers, index) => {
  timers.scheduled[index].fn();
  await flush();
};

const scheduledDelays = (timers) => timers.scheduled.map(({ ms }) => ms);

describe('startMessageStream publishing', () => {
  it('watches inserts exactly once on start', () => {
    const { Message, pusher, timers } = setup();

    assert.deepEqual(Message.watchCalls, [WATCH_ARGS]);
    assert.deepEqual(pusher.calls, []);
    assert.deepEqual(timers.scheduled, []);
  });

  const rooms = [
    ['appeal-hub', 'room-appeal-hub'],
    ['hen-ho', 'room-hen-ho'],
  ];

  for (const [roomId, channel] of rooms) {
    it(`publishes only the public fields to ${channel}`, async () => {
      const { streams, pusher, errors } = setup();
      const createdAt = new Date(CREATED_AT);

      await emit(streams[0], 'change', insertEvent({ roomId, createdAt }));

      assert.deepEqual(pusher.calls, [expectedCall({ channel })]);
      assert.equal(pusher.calls[0][2].createdAt, createdAt);
      assert.deepEqual(errors, []);
    });
  }

  it('publishes synchronous changes in order', async () => {
    const { streams, pusher } = setup();

    streams[0].emit('change', insertEvent({ id: 'm1', text: 'first' }));
    streams[0].emit('change', insertEvent({ id: 'm2', text: 'second' }));
    await flush();

    assert.deepEqual(pusher.calls, [
      expectedCall({ id: 'm1', text: 'first' }),
      expectedCall({ id: 'm2', text: 'second' }),
    ]);
  });

  const eventsWithoutDocument = [
    ['a missing fullDocument', { operationType: 'insert' }],
    ['a null fullDocument', { operationType: 'insert', fullDocument: null }],
  ];

  for (const [label, event] of eventsWithoutDocument) {
    it(`ignores a change with ${label}`, async () => {
      const { streams, pusher } = setup();

      assert.doesNotThrow(() => streams[0].emit('change', event));
      await flush();

      assert.deepEqual(pusher.calls, []);
    });
  }

  const triggerFailures = [
    ['rejects', (error) => () => Promise.reject(error)],
    [
      'throws synchronously',
      (error) => () => {
        throw error;
      },
    ],
  ];

  for (const [label, createFailure] of triggerFailures) {
    it(`reports the error once and keeps publishing when trigger ${label}`, async () => {
      const error = new Error('trigger failed');
      const { streams, pusher, errors } = setup({ failures: [createFailure(error)] });

      await emit(streams[0], 'change', insertEvent({ id: 'm1' }));

      assert.equal(errors.length, 1);
      assert.equal(errors[0], error);

      await emit(streams[0], 'change', insertEvent({ id: 'm2' }));

      assert.deepEqual(pusher.calls, [expectedCall({ id: 'm1' }), expectedCall({ id: 'm2' })]);
      assert.equal(errors.length, 1);
    });
  }
});

describe('startMessageStream reconnecting', () => {
  it('closes the failed stream, waits for the retry delay and publishes from the new stream', async () => {
    const { streams, Message, pusher, timers } = setup();
    const [first, second] = streams;
    const closeFirst = first.close;
    const scheduledWhenClosed = [];
    first.close = () => {
      scheduledWhenClosed.push(timers.scheduled.length);
      return closeFirst();
    };

    await emit(first, 'error', new Error('stream down'));

    assert.equal(first.closeCalls, 1);
    assert.deepEqual(scheduledWhenClosed, [0]);
    assert.deepEqual(scheduledDelays(timers), [RETRY_DELAY_MS]);
    assert.deepEqual(Message.watchCalls, [WATCH_ARGS]);

    await runTimer(timers, 0);

    assert.deepEqual(Message.watchCalls, [WATCH_ARGS, WATCH_ARGS]);

    await emit(second, 'change', insertEvent({ id: 'm2' }));

    assert.deepEqual(pusher.calls, [expectedCall({ id: 'm2' })]);
    assert.equal(second.closeCalls, 0);
    assert.equal(timers.scheduled.length, 1);
  });

  const repeatedErrorCases = [
    ['emitted synchronously', false],
    ['emitted after the first one settled', true],
  ];

  for (const [label, settled] of repeatedErrorCases) {
    it(`schedules one retry for two errors ${label}`, async () => {
      const { streams, Message, timers } = setup();

      streams[0].emit('error', new Error('first failure'));
      if (settled) {
        await flush();
      }
      streams[0].emit('error', new Error('second failure'));
      await flush();

      assert.deepEqual(scheduledDelays(timers), [RETRY_DELAY_MS]);

      await runTimer(timers, 0);

      assert.deepEqual(Message.watchCalls, [WATCH_ARGS, WATCH_ARGS]);
      assert.equal(timers.scheduled.length, 1);
    });
  }

  it('reconnects again when the reopened stream fails too', async () => {
    const streams = [createStream(), createStream(), createStream()];
    const { Message, pusher, timers } = setup({ streams });

    await emit(streams[0], 'error', new Error('first down'));
    await runTimer(timers, 0);
    await emit(streams[1], 'error', new Error('second down'));

    assert.equal(streams[1].closeCalls, 1);
    assert.deepEqual(scheduledDelays(timers), [RETRY_DELAY_MS, RETRY_DELAY_MS]);

    await runTimer(timers, 1);
    await emit(streams[2], 'change', insertEvent({ id: 'm3' }));

    assert.deepEqual(Message.watchCalls, [WATCH_ARGS, WATCH_ARGS, WATCH_ARGS]);
    assert.deepEqual(pusher.calls, [expectedCall({ id: 'm3' })]);
  });

  it('ignores changes from the old stream after reconnecting', async () => {
    const { streams, pusher, timers } = setup();
    const [first, second] = streams;

    await emit(first, 'error', new Error('stream down'));
    await runTimer(timers, 0);
    await emit(first, 'change', insertEvent({ id: 'old' }));
    await emit(second, 'change', insertEvent({ id: 'new' }));

    assert.deepEqual(pusher.calls, [expectedCall({ id: 'new' })]);
  });

  it('still retries when closing the failed stream rejects', async () => {
    const first = createStream({ closeFailure: new Error('close failed') });
    const second = createStream();
    const { Message, pusher, timers } = setup({ streams: [first, second] });

    await emit(first, 'error', new Error('stream down'));

    assert.equal(first.closeCalls, 1);
    assert.deepEqual(scheduledDelays(timers), [RETRY_DELAY_MS]);

    await runTimer(timers, 0);
    await emit(second, 'change', insertEvent());

    assert.deepEqual(Message.watchCalls, [WATCH_ARGS, WATCH_ARGS]);
    assert.deepEqual(pusher.calls, [expectedCall()]);
  });

  it('reports a failed reopening and retries again with the same delay', async () => {
    const watchError = new Error('watch failed');
    const { streams, Message, pusher, timers, errors } = setup({
      watchFailures: [undefined, watchError],
    });

    await emit(streams[0], 'error', new Error('stream down'));
    await runTimer(timers, 0);

    assert.equal(errors.filter((error) => error === watchError).length, 1);
    assert.deepEqual(scheduledDelays(timers), [RETRY_DELAY_MS, RETRY_DELAY_MS]);
    assert.deepEqual(Message.watchCalls, [WATCH_ARGS, WATCH_ARGS]);

    await runTimer(timers, 1);
    await emit(streams[1], 'change', insertEvent());

    assert.deepEqual(Message.watchCalls, [WATCH_ARGS, WATCH_ARGS, WATCH_ARGS]);
    assert.deepEqual(pusher.calls, [expectedCall()]);
    assert.equal(timers.scheduled.length, 2);
  });
});

describe('startMessageStream stopping', () => {
  for (const stopCount of [1, 2]) {
    it(`closes the stream once and stops publishing after ${stopCount} stop call(s)`, async () => {
      const { streams, Message, pusher, timers, handle } = setup();

      for (let count = 0; count < stopCount; count += 1) {
        await handle.stop();
      }
      await emit(streams[0], 'change', insertEvent());

      assert.equal(streams[0].closeCalls, 1);
      assert.deepEqual(pusher.calls, []);
      assert.deepEqual(Message.watchCalls, [WATCH_ARGS]);
      assert.deepEqual(timers.scheduled, []);
    });
  }

  it('closes the reopened stream when stopped after a reconnect', async () => {
    const { streams, pusher, timers, handle } = setup();

    await emit(streams[0], 'error', new Error('stream down'));
    await runTimer(timers, 0);
    await handle.stop();
    await emit(streams[1], 'change', insertEvent());

    assert.deepEqual(
      streams.map(({ closeCalls }) => closeCalls),
      [1, 1],
    );
    assert.deepEqual(pusher.calls, []);
  });

  it('cancels a pending retry and never reopens', async () => {
    const { streams, Message, timers, handle } = setup();

    await emit(streams[0], 'error', new Error('stream down'));
    assert.equal(timers.scheduled.length, 1);
    await handle.stop();

    assert.deepEqual(timers.cleared, [timers.scheduled[0].id]);

    await runTimer(timers, 0);

    assert.deepEqual(Message.watchCalls, [WATCH_ARGS]);
    assert.equal(timers.scheduled.length, 1);
  });

  it('does not reconnect when an error arrives after stop', async () => {
    const { streams, Message, timers, handle } = setup();

    await handle.stop();
    await emit(streams[0], 'error', new Error('late failure'));

    assert.deepEqual(timers.scheduled, []);
    assert.deepEqual(Message.watchCalls, [WATCH_ARGS]);
  });
});

describe('changeStream source', () => {
  it('reads no environment and imports neither mongoose nor pusher', () => {
    const source = readFileSync(new URL('./changeStream.js', import.meta.url), 'utf8');

    assert.notEqual(source.trim(), '');
    assert.equal(source.includes('process.env'), false);
    assert.doesNotMatch(source, /(?:from|import|require)\s*\(?\s*['"](?:mongoose|pusher)['"]/);
  });
});