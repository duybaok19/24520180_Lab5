import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createVerifyFirebaseToken } from './verifyFirebaseToken.js';

const createRes = () => ({
  statusCalls: [],
  jsonCalls: [],
  status(code) {
    this.statusCalls.push(code);
    return this;
  },
  json(body) {
    this.jsonCalls.push(body);
    return this;
  },
});

const createReq = (authorization) => ({
  headers: authorization === undefined ? {} : { authorization },
});

const createNext = () => {
  const calls = [];
  const next = (...args) => {
    calls.push(args);
  };
  next.calls = calls;
  return next;
};

const createVerifyIdToken = (implementation) => {
  const calls = [];
  const verifyIdToken = (...args) => {
    calls.push(args);
    return implementation(...args);
  };
  verifyIdToken.calls = calls;
  return verifyIdToken;
};

const run = async (authorization, implementation) => {
  const verifyIdToken = createVerifyIdToken(implementation);
  const middleware = createVerifyFirebaseToken({ verifyIdToken });
  const req = createReq(authorization);
  const res = createRes();
  const next = createNext();
  await middleware(req, res, next);
  return { verifyIdToken, req, res, next };
};

describe('createVerifyFirebaseToken with a missing token', () => {
  const missingTokenCases = [
    ['there is no Authorization header', undefined],
    ['the scheme is Basic', 'Basic abc'],
    ['the header is Bearer without a space', 'Bearer'],
    ['the header is Bearer with an empty token', 'Bearer '],
  ];

  for (const [label, authorization] of missingTokenCases) {
    it(`responds 401 once and stops when ${label}`, async () => {
      const { verifyIdToken, req, res, next } = await run(authorization, async () => ({
        uid: 'u1',
      }));

      assert.deepEqual(res.statusCalls, [401]);
      assert.deepEqual(res.jsonCalls, [{ error: 'Missing token' }]);
      assert.deepEqual(verifyIdToken.calls, []);
      assert.deepEqual(next.calls, []);
      assert.equal(req.user, undefined);
    });
  }
});

describe('createVerifyFirebaseToken with a valid token', () => {
  it('verifies the bare token, attaches the decoded user and calls next without arguments', async () => {
    const decoded = { uid: 'u1', name: 'Lan' };
    const { verifyIdToken, req, res, next } = await run(
      'Bearer header.payload.signature',
      async () => decoded,
    );

    assert.deepEqual(verifyIdToken.calls, [['header.payload.signature']]);
    assert.equal(req.user, decoded);
    assert.deepEqual(next.calls, [[]]);
    assert.deepEqual(res.statusCalls, []);
    assert.deepEqual(res.jsonCalls, []);
  });
});

describe('createVerifyFirebaseToken with a failing verification', () => {
  const secretMessage = 'secret internal reason: key abc123';

  const failureCases = [
    ['rejects', () => Promise.reject(new Error(secretMessage))],
    [
      'throws synchronously',
      () => {
        throw new Error(secretMessage);
      },
    ],
  ];

  for (const [label, implementation] of failureCases) {
    it(`responds 401 once without leaking the reason when verifyIdToken ${label}`, async () => {
      const { verifyIdToken, req, res, next } = await run('Bearer bad-token', implementation);

      assert.deepEqual(verifyIdToken.calls, [['bad-token']]);
      assert.deepEqual(res.statusCalls, [401]);
      assert.deepEqual(res.jsonCalls, [{ error: 'Unauthorized' }]);

      const serializedBody = JSON.stringify(res.jsonCalls[0]);
      assert.equal(serializedBody.includes('secret internal reason'), false);
      assert.equal(serializedBody.includes('abc123'), false);

      assert.deepEqual(next.calls, []);
      assert.equal(req.user, undefined);
    });
  }
});