import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import express from 'express';
import request from 'supertest';
import { createChatRouter } from './chatRouter.js';

const CREATED_AT = '2026-01-01T00:00:00.000Z';

const createApp = ({
  decoded = { uid: 'uid-1', name: 'Lan' },
  rows = [],
  createFailures = [],
  leanFailures = [],
} = {}) => {
  const calls = { verify: [], create: [], find: [], sort: [], limit: [] };

  const verifyIdToken = async (token) => {
    calls.verify.push(token);
    if (token !== 'good') {
      throw new Error('invalid token');
    }
    return decoded;
  };

  const Message = {
    create: async (doc) => {
      calls.create.push(doc);
      const failure = createFailures.shift();
      if (failure) {
        throw failure;
      }
      return { _id: 'm1', ...doc, createdAt: CREATED_AT };
    },
    find: (query) => {
      calls.find.push(query);
      const chain = {
        sort: (arg) => {
          calls.sort.push(arg);
          return chain;
        },
        limit: (arg) => {
          calls.limit.push(arg);
          return chain;
        },
        lean: async () => {
          const failure = leanFailures.shift();
          if (failure) {
            throw failure;
          }
          return [...rows];
        },
      };
      return chain;
    },
  };

  const app = express();
  app.use(express.json());
  app.use(createChatRouter({ Message, verifyIdToken }));
  return { app, calls };
};

const send = (app, { method, roomId = 'appeal-hub', authorization, body }) => {
  const pending = request(app)[method](`/api/v2/rooms/${roomId}/messages`);
  if (authorization !== undefined) {
    pending.set('Authorization', authorization);
  }
  if (body !== undefined) {
    pending.send(body);
  }
  return pending;
};

const postMessage = (app, body, roomId) =>
  send(app, { method: 'post', roomId, authorization: 'Bearer good', body });

const getMessages = (app, roomId) =>
  send(app, { method: 'get', roomId, authorization: 'Bearer good' });

const expectedDoc = (overrides = {}) => ({
  roomId: 'appeal-hub',
  senderUid: 'uid-1',
  senderName: 'Lan',
  role: 'user',
  text: 'Hello',
  ...overrides,
});

const invalidRoomIds = [
  ['Room-A', 'Room-A'],
  ['a_b', 'a_b'],
  ['a 41-char id', 'a'.repeat(41)],
];

describe('chatRouter authentication', () => {
  const endpoints = [
    ['post', { text: 'Hello' }],
    ['get', undefined],
  ];

  const authCases = [
    ['no Authorization header', undefined, 'appeal-hub', 'Missing token', []],
    ['a rejected token', 'Bearer bad', 'appeal-hub', 'Unauthorized', ['bad']],
    ['no Authorization header and an invalid room', undefined, 'Room-A', 'Missing token', []],
  ];

  for (const [method, body] of endpoints) {
    for (const [label, authorization, roomId, error, verifyCalls] of authCases) {
      it(`${method.toUpperCase()} responds 401 with ${label}`, async () => {
        const { app, calls } = createApp();

        const response = await send(app, { method, roomId, authorization, body });

        assert.equal(response.status, 401);
        assert.deepEqual(response.body, { error });
        assert.deepEqual(calls.verify, verifyCalls);
        assert.deepEqual(calls.create, []);
        assert.deepEqual(calls.find, []);
      });
    }
  }
});

describe('chatRouter POST messages', () => {
  it('creates the message and responds 201 with the created document', async () => {
    const { app, calls } = createApp();

    const response = await postMessage(app, { text: 'Hello' });

    assert.equal(response.status, 201);
    assert.deepEqual(response.body, { _id: 'm1', ...expectedDoc(), createdAt: CREATED_AT });
    assert.deepEqual(calls.verify, ['good']);
    assert.deepEqual(calls.create, [expectedDoc()]);
  });

  it('ignores identity, role and room values smuggled in the body', async () => {
    const { app, calls } = createApp();

    const response = await postMessage(app, {
      text: 'Hi',
      senderUid: 'evil',
      senderName: 'Evil',
      role: 'agent',
      roomId: 'other-room',
    });

    assert.equal(response.status, 201);
    assert.deepEqual(calls.create, [expectedDoc({ text: 'Hi' })]);
  });

  const acceptedTexts = [
    ['trims surrounding spaces', '  Hello  ', 'Hello'],
    ['accepts 1000 characters', 'x'.repeat(1000), 'x'.repeat(1000)],
  ];

  for (const [label, text, storedText] of acceptedTexts) {
    it(label, async () => {
      const { app, calls } = createApp();

      const response = await postMessage(app, { text });

      assert.equal(response.status, 201);
      assert.deepEqual(calls.create, [expectedDoc({ text: storedText })]);
    });
  }

  it('accepts a 1000-character text surrounded by spaces', async () => {
    const { app, calls } = createApp();

    const response = await postMessage(app, { text: ` ${'x'.repeat(1000)} ` });

    assert.equal(response.status, 201);
    assert.deepEqual(calls.create, [expectedDoc({ text: 'x'.repeat(1000) })]);
  });

  const validRoomIds = [
    ['a single character', 'a'],
    ['40 characters', 'a'.repeat(40)],
  ];

  for (const [label, roomId] of validRoomIds) {
    it(`accepts a room id of ${label}`, async () => {
      const { app, calls } = createApp();

      const response = await postMessage(app, { text: 'Hello' }, roomId);

      assert.equal(response.status, 201);
      assert.deepEqual(calls.create, [expectedDoc({ roomId })]);
    });
  }

  const invalidBodies = [
    ['no body', undefined],
    ['missing text', {}],
    ['a non-string text', { text: 123 }],
    ['a whitespace-only text', { text: '   ' }],
    ['a text of 1001 characters', { text: 'x'.repeat(1001) }],
  ];

  for (const [label, body] of invalidBodies) {
    it(`responds 400 Invalid message for ${label}`, async () => {
      const { app, calls } = createApp();

      const response = await postMessage(app, body);

      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { error: 'Invalid message' });
      assert.deepEqual(calls.create, []);
    });
  }

  for (const [label, roomId] of invalidRoomIds) {
    it(`responds 400 Invalid room for ${label}`, async () => {
      const { app, calls } = createApp();

      const response = await postMessage(app, { text: 'Hello' }, roomId);

      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { error: 'Invalid room' });
      assert.deepEqual(calls.create, []);
    });
  }

  const senderNameCases = [
    ['uses Anonymous when the token has no name', { uid: 'uid-1' }, 'Anonymous'],
    [
      'keeps the first 60 characters of a 70-character name',
      { uid: 'uid-1', name: `${'a'.repeat(60)}${'b'.repeat(10)}` },
      'a'.repeat(60),
    ],
  ];

  for (const [label, decoded, senderName] of senderNameCases) {
    it(label, async () => {
      const { app, calls } = createApp({ decoded });

      const response = await postMessage(app, { text: 'Hello' });

      assert.equal(response.status, 201);
      assert.deepEqual(calls.create, [expectedDoc({ senderName })]);
    });
  }

  it('hides a create failure behind a 500 and keeps serving requests', async () => {
    const { app, calls } = createApp({ createFailures: [new Error('db secret xyz')] });

    const failed = await postMessage(app, { text: 'Hello' });

    assert.equal(failed.status, 500);
    assert.deepEqual(failed.body, { error: 'Internal Server Error' });
    assert.equal(failed.text.includes('db secret xyz'), false);

    const recovered = await postMessage(app, { text: 'Hello' });

    assert.equal(recovered.status, 201);
    assert.deepEqual(recovered.body, { _id: 'm1', ...expectedDoc(), createdAt: CREATED_AT });
    assert.deepEqual(calls.create, [expectedDoc(), expectedDoc()]);
  });
});

describe('chatRouter GET messages', () => {
  const m1 = { _id: 'm1', text: 'first', createdAt: '2026-01-01T00:00:01.000Z' };
  const m2 = { _id: 'm2', text: 'second', createdAt: '2026-01-01T00:00:02.000Z' };
  const m3 = { _id: 'm3', text: 'third', createdAt: '2026-01-01T00:00:03.000Z' };

  const rowCases = [
    ['returns the latest rows in ascending order', [m3, m2, m1], [m1, m2, m3]],
    ['returns an empty array when the room has no messages', [], []],
  ];

  for (const [label, rows, expected] of rowCases) {
    it(label, async () => {
      const { app, calls } = createApp({ rows });

      const response = await getMessages(app);

      assert.equal(response.status, 200);
      assert.deepEqual(response.body, expected);
      assert.deepEqual(calls.find, [{ roomId: 'appeal-hub' }]);
      assert.deepEqual(calls.sort, [{ createdAt: -1 }]);
      assert.deepEqual(calls.limit, [50]);
    });
  }

  for (const [label, roomId] of invalidRoomIds) {
    it(`responds 400 Invalid room for ${label}`, async () => {
      const { app, calls } = createApp();

      const response = await getMessages(app, roomId);

      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { error: 'Invalid room' });
      assert.deepEqual(calls.find, []);
    });
  }

  it('hides a query failure behind a 500 and keeps serving requests', async () => {
    const { app } = createApp({
      rows: [m2, m1],
      leanFailures: [new Error('db secret xyz')],
    });

    const failed = await getMessages(app);

    assert.equal(failed.status, 500);
    assert.deepEqual(failed.body, { error: 'Internal Server Error' });
    assert.equal(failed.text.includes('db secret xyz'), false);

    const recovered = await getMessages(app);

    assert.equal(recovered.status, 200);
    assert.deepEqual(recovered.body, [m1, m2]);
  });
});

describe('chatRouter source', () => {
  it('does not reference Pusher', () => {
    const source = readFileSync(new URL('./chatRouter.js', import.meta.url), 'utf8');

    assert.notEqual(source.trim(), '');
    assert.doesNotMatch(source, /pusher/i);
  });
});