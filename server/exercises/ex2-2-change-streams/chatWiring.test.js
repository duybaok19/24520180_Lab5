import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../../app.js';

const ORIGIN = 'http://localhost:5173';
const EVIL_ORIGIN = 'http://evil.example';
const MESSAGES_PATH = '/api/v2/rooms/appeal-hub/messages';

const createTestApp = ({ withMessage = true, withVerifyIdToken = true } = {}) => {
  const calls = { create: [], verify: [] };

  const verifyIdToken = async (token) => {
    calls.verify.push(token);
    if (token !== 'good') {
      throw new Error('invalid token');
    }
    return { uid: 'uid-1', name: 'Lan' };
  };

  const Message = {
    create: async (doc) => {
      calls.create.push(doc);
      return { _id: 'm1', ...doc };
    },
    find: () => {
      const chain = {
        sort: () => chain,
        limit: () => chain,
        lean: async () => [],
      };
      return chain;
    },
  };

  const app = createApp({
    EvidenceReel: {},
    corsOrigin: ORIGIN,
    ...(withMessage ? { Message } : {}),
    ...(withVerifyIdToken ? { verifyIdToken } : {}),
  });

  return { app, calls };
};

const sendPreflight = (app, origin) =>
  request(app)
    .options(MESSAGES_PATH)
    .set('Origin', origin)
    .set('Access-Control-Request-Method', 'POST')
    .set('Access-Control-Request-Headers', 'authorization,content-type');

const parseList = (header) => header.split(',').map((value) => value.trim().toLowerCase());

describe('createApp with chat enabled', () => {
  it('serves POST messages', async () => {
    const { app, calls } = createTestApp();
    const expectedDoc = {
      roomId: 'appeal-hub',
      senderUid: 'uid-1',
      senderName: 'Lan',
      role: 'user',
      text: 'Hello',
    };

    const response = await request(app)
      .post(MESSAGES_PATH)
      .set('Authorization', 'Bearer good')
      .send({ text: 'Hello' });

    assert.equal(response.status, 201);
    assert.deepEqual(response.body, { _id: 'm1', ...expectedDoc });
    assert.deepEqual(calls.create, [expectedDoc]);
  });

  it('serves GET messages', async () => {
    const { app, calls } = createTestApp();

    const response = await request(app).get(MESSAGES_PATH).set('Authorization', 'Bearer good');

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, []);
    assert.deepEqual(calls.verify, ['good']);
  });

  it('responds 400 to invalid JSON without creating a message', async () => {
    const { app, calls } = createTestApp();

    const response = await request(app)
      .post(MESSAGES_PATH)
      .set('Authorization', 'Bearer good')
      .set('Content-Type', 'application/json')
      .send('{bad');

    assert.equal(response.status, 400);
    assert.deepEqual(response.body, { error: 'Invalid JSON body' });
    assert.deepEqual(calls.create, []);
  });

  it('does not require a token on the reels routes', async () => {
    const { app, calls } = createTestApp();

    const response = await request(app).patch('/api/v2/reels/not-an-id/endorse');

    assert.notEqual(response.status, 401);
    assert.notDeepEqual(response.body, { error: 'Missing token' });
    assert.deepEqual(calls.verify, []);
  });

  it('still responds 404 to an unknown path', async () => {
    const { app } = createTestApp();

    const response = await request(app).get('/nope');

    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: 'Not found' });
  });
});

describe('createApp with incomplete chat options', () => {
  const missingOptionCases = [
    ['neither Message nor verifyIdToken', { withMessage: false, withVerifyIdToken: false }],
    ['only Message', { withMessage: true, withVerifyIdToken: false }],
    ['only verifyIdToken', { withMessage: false, withVerifyIdToken: true }],
  ];

  for (const [label, options] of missingOptionCases) {
    it(`responds 404 on the chat path with ${label}`, async () => {
      const { app, calls } = createTestApp(options);

      const response = await request(app).get(MESSAGES_PATH).set('Authorization', 'Bearer good');

      assert.equal(response.status, 404);
      assert.deepEqual(response.body, { error: 'Not found' });
      assert.deepEqual(calls.verify, []);
    });
  }
});

describe('createApp chat preflight', () => {
  it('allows the configured origin to POST with an Authorization header', async () => {
    const { app, calls } = createTestApp();

    const response = await sendPreflight(app, ORIGIN);

    assert.equal(response.status, 204);
    assert.equal(response.headers['access-control-allow-origin'], ORIGIN);
    assert.equal(
      parseList(response.headers['access-control-allow-methods']).includes('post'),
      true,
    );
    assert.equal(
      parseList(response.headers['access-control-allow-headers']).includes('authorization'),
      true,
    );
    assert.deepEqual(calls.create, []);
    assert.deepEqual(calls.verify, []);
  });

  it('never echoes a foreign origin', async () => {
    const { app, calls } = createTestApp();

    const response = await sendPreflight(app, EVIL_ORIGIN);

    assert.equal(response.headers['access-control-allow-origin'], ORIGIN);
    assert.deepEqual(calls.create, []);
    assert.deepEqual(calls.verify, []);
  });
});