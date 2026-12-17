import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../../app.js';

const VALID_ID = '507f1f77bcf86cd799439011';
const OTHER_ID = '507f1f77bcf86cd799439012';
const IP = '203.0.113.7';
const HASH_USER_1_IP_7 = '28a779e39c12ebbe83a52a6f818fe85cb501064398b64d38dd67cca572d358cc';

const tick = () => new Promise((resolve) => setImmediate(resolve));

function createFakeReels(docs) {
  const store = new Map(docs.map((doc) => [doc._id, { ...doc }]));
  const calls = [];
  return {
    store,
    calls,
    async findByIdAndUpdate(id, update, options) {
      calls.push([id, structuredClone(update), structuredClone(options)]);
      await tick();
      const doc = store.get(id);
      if (!doc) return null;
      doc.endorsements += update.$inc.endorsements;
      return { ...doc };
    },
  };
}

function createFakeSignatures() {
  const keys = new Set();
  const created = [];
  const deleted = [];
  return {
    keys,
    created,
    deleted,
    async create(doc) {
      created.push(structuredClone(doc));
      await tick();
      const key = `${doc.reelId}:${doc.voterHash}`;
      if (keys.has(key)) {
        const error = new Error('E11000 duplicate key error');
        error.code = 11000;
        throw error;
      }
      keys.add(key);
      return { ...doc };
    },
    async deleteOne(filter) {
      deleted.push(structuredClone(filter));
      keys.delete(`${filter.reelId}:${filter.voterHash}`);
      return { deletedCount: 1 };
    },
  };
}

const TOKENS = {
  'token-user-1': { uid: 'user-1' },
  'token-user-2': { uid: 'user-2' },
  'token-user-3': { uid: 'user-3' },
};

const verifyIdToken = async (token) => {
  if (!TOKENS[token]) throw new Error('bad token');
  return TOKENS[token];
};

const makeReel = (overrides = {}) => ({
  _id: VALID_ID,
  title: 'Sample reel',
  tag: 'handcam',
  fps: 60,
  verticalRecoilDeg: 1.5,
  endorsements: 0,
  ...overrides,
});

function build(settings = {}) {
  const { reels = [makeReel()], signatures, mount = true } = settings;
  const trustProxy = 'trustProxy' in settings ? settings.trustProxy : true;
  const EvidenceReel = createFakeReels(reels);
  const AppealSignature = signatures ?? createFakeSignatures();
  const options = { EvidenceReel, verifyIdToken, trustProxy };
  if (mount) options.AppealSignature = AppealSignature;
  if (trustProxy === undefined) delete options.trustProxy;
  return { app: createApp(options), EvidenceReel, AppealSignature };
}

const sign = (app, { id = VALID_ID, token = 'token-user-1', ip = IP } = {}) =>
  request(app)
    .post(`/api/v2/reels/${id}/signatures`)
    .set('Authorization', `Bearer ${token}`)
    .set('X-Forwarded-For', ip);

describe('POST /api/v2/reels/:id/signatures', () => {
  it('returns 401 Missing token without an Authorization header and touches nothing', async () => {
    const { app, AppealSignature, EvidenceReel } = build();

    const response = await request(app).post(`/api/v2/reels/${VALID_ID}/signatures`);

    assert.equal(response.status, 401);
    assert.deepEqual(response.body, { error: 'Missing token' });
    assert.equal(AppealSignature.created.length, 0);
    assert.equal(EvidenceReel.calls.length, 0);
  });

  it('returns 401 Unauthorized for an invalid token and touches nothing', async () => {
    const { app, AppealSignature, EvidenceReel } = build();

    const response = await sign(app, { token: 'wrong' });

    assert.equal(response.status, 401);
    assert.deepEqual(response.body, { error: 'Unauthorized' });
    assert.equal(AppealSignature.created.length, 0);
    assert.equal(EvidenceReel.calls.length, 0);
  });

  for (const id of ['abc', '507f1f77bcf86cd79943901', '507f1f77bcf86cd7994390111', '507f1f77bcf86cd79943901z']) {
    it(`returns 400 for the reel id ${id}`, async () => {
      const { app, AppealSignature, EvidenceReel } = build();

      const response = await sign(app, { id });

      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { error: 'Invalid reel id' });
      assert.equal(AppealSignature.created.length, 0);
      assert.equal(EvidenceReel.calls.length, 0);
    });
  }

  it('creates the signature, increments once and returns 201 with the updated reel', async () => {
    const { app, AppealSignature, EvidenceReel } = build();

    const response = await sign(app);

    assert.equal(response.status, 201);
    assert.equal(response.body._id, VALID_ID);
    assert.equal(response.body.endorsements, 1);
    assert.deepEqual(AppealSignature.created, [{ reelId: VALID_ID, voterHash: HASH_USER_1_IP_7 }]);
    assert.deepEqual(EvidenceReel.calls, [
      [VALID_ID, { $inc: { endorsements: 1 } }, { new: true, runValidators: true }],
    ]);
  });

  it('ignores a voterHash sent in the body', async () => {
    const { app, AppealSignature } = build();

    await sign(app).send({ voterHash: 'f'.repeat(64) });

    assert.equal(AppealSignature.created[0].voterHash, HASH_USER_1_IP_7);
  });

  it('answers 409 Already signed for a repeated signature without a second increment', async () => {
    const { app, EvidenceReel } = build();
    await sign(app);

    const response = await sign(app);

    assert.equal(response.status, 409);
    assert.deepEqual(response.body, { error: 'Already signed' });
    assert.equal(EvidenceReel.store.get(VALID_ID).endorsements, 1);
    assert.equal(EvidenceReel.calls.length, 1);
  });

  it('counts different users and different networks separately', async () => {
    const { app, EvidenceReel } = build();

    const statuses = [
      (await sign(app)).status,
      (await sign(app, { token: 'token-user-2' })).status,
      (await sign(app, { ip: '203.0.113.8' })).status,
    ];

    assert.deepEqual(statuses, [201, 201, 201]);
    assert.equal(EvidenceReel.store.get(VALID_ID).endorsements, 3);
  });

  it('allows the same voter to sign a different reel', async () => {
    const { app, EvidenceReel } = build({ reels: [makeReel(), makeReel({ _id: OTHER_ID })] });

    const first = await sign(app);
    const second = await sign(app, { id: OTHER_ID });

    assert.equal(first.status, 201);
    assert.equal(second.status, 201);
    assert.equal(EvidenceReel.store.get(OTHER_ID).endorsements, 1);
  });

  it('counts exactly one signature when the same voter races 10 requests', async () => {
    const { app, EvidenceReel } = build();

    const responses = await Promise.all(Array.from({ length: 10 }, () => sign(app)));
    const statuses = responses.map((response) => response.status).sort();

    assert.deepEqual(statuses, [201, 409, 409, 409, 409, 409, 409, 409, 409, 409]);
    assert.equal(EvidenceReel.store.get(VALID_ID).endorsements, 1);
  });

  it('counts one signature per voter when 3 voters each race 5 requests', async () => {
    const { app, EvidenceReel } = build();
    const tokens = ['token-user-1', 'token-user-2', 'token-user-3'];

    const responses = await Promise.all(
      tokens.flatMap((token) => Array.from({ length: 5 }, () => sign(app, { token }))),
    );

    assert.equal(responses.filter((response) => response.status === 201).length, 3);
    assert.equal(responses.filter((response) => response.status === 409).length, 12);
    assert.equal(EvidenceReel.store.get(VALID_ID).endorsements, 3);
  });

  it('rolls the signature back and returns 404 when the reel does not exist', async () => {
    const { app, AppealSignature } = build({ reels: [] });

    const response = await sign(app);

    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: 'Reel not found' });
    assert.deepEqual(AppealSignature.deleted, [{ reelId: VALID_ID, voterHash: HASH_USER_1_IP_7 }]);
    assert.equal(AppealSignature.keys.size, 0);
  });

  it('rolls the signature back and returns 500 when the increment fails', async () => {
    const { app, EvidenceReel, AppealSignature } = build();
    EvidenceReel.findByIdAndUpdate = async () => {
      throw new Error('db down');
    };

    const response = await sign(app);

    assert.equal(response.status, 500);
    assert.deepEqual(response.body, { error: 'Internal Server Error' });
    assert.deepEqual(AppealSignature.deleted, [{ reelId: VALID_ID, voterHash: HASH_USER_1_IP_7 }]);
    assert.equal(AppealSignature.keys.size, 0);
  });

  it('returns 500 without incrementing when creating the signature fails for another reason', async () => {
    const signatures = createFakeSignatures();
    signatures.create = async () => {
      const error = new Error('network');
      error.code = 8000;
      throw error;
    };
    const { app, EvidenceReel } = build({ signatures });

    const response = await sign(app);

    assert.equal(response.status, 500);
    assert.deepEqual(response.body, { error: 'Internal Server Error' });
    assert.equal(EvidenceReel.calls.length, 0);
  });
});

describe('createApp wiring for signatures', () => {
  it('does not expose the route when AppealSignature is missing', async () => {
    const { app } = build({ mount: false });

    const response = await sign(app);

    assert.equal(response.status, 404);
  });

  it('ignores X-Forwarded-For unless trustProxy is set', async () => {
    const { app, AppealSignature } = build({ trustProxy: undefined });

    await sign(app);

    assert.equal(AppealSignature.created.length, 1);
    assert.notEqual(AppealSignature.created[0].voterHash, HASH_USER_1_IP_7);
  });
});
