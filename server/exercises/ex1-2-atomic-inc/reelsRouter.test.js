import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { createApp } from '../../app.js';

const VALID_ID = '507f1f77bcf86cd799439011';
const UPPERCASE_ID = '507F1F77BCF86CD799439011';

function createFakeModel(docs = []) {
  const store = new Map(docs.map((doc) => [doc._id, { ...doc }]));
  const calls = [];

  return {
    calls,
    store,

    async findByIdAndUpdate(id, update, options) {
      calls.push([id, structuredClone(update), structuredClone(options)]);

      await new Promise((resolve) => setImmediate(resolve));

      const doc = store.get(id);
      if (!doc) return null;

      // Không có await giữa đọc và ghi: mô phỏng tính nguyên tử của $inc.
      doc.endorsements += update.$inc.endorsements;

      return { ...doc };
    },

    findById() {
      throw new Error('read-modify-write is forbidden');
    },

    save() {
      throw new Error('read-modify-write is forbidden');
    },
  };
}

function createDoc(overrides = {}) {
  return {
    _id: VALID_ID,
    title: 'Evidence Reel',
    videoUrl: 'https://example.com/reel.mp4',
    tag: 'handcam',
    fps: 60,
    verticalRecoilDeg: 1.5,
    endorsements: 0,
    ...overrides,
  };
}

describe('PATCH /api/v2/reels/:id/endorse', () => {
  it('returns 200 JSON with the updated document', async () => {
    const EvidenceReel = createFakeModel([createDoc()]);
    const app = createApp({ EvidenceReel });

    const response = await request(app).patch(
      `/api/v2/reels/${VALID_ID}/endorse`,
    );

    assert.equal(response.status, 200);
    assert.match(response.headers['content-type'], /application\/json/);
    assert.equal(response.body._id, VALID_ID);
    assert.equal(response.body.title, 'Evidence Reel');
    assert.equal(response.body.endorsements, 1);
  });

  it('calls findByIdAndUpdate exactly once with atomic increment and validation options', async () => {
    const EvidenceReel = createFakeModel([createDoc()]);
    const app = createApp({ EvidenceReel });

    await request(app).patch(`/api/v2/reels/${VALID_ID}/endorse`);

    assert.equal(EvidenceReel.calls.length, 1);
    assert.deepEqual(EvidenceReel.calls[0], [
      VALID_ID,
      { $inc: { endorsements: 1 } },
      { new: true, runValidators: true },
    ]);
  });

  it('ignores request body and increments endorsements by exactly one', async () => {
    const EvidenceReel = createFakeModel([createDoc()]);
    const app = createApp({ EvidenceReel });

    const response = await request(app)
      .patch(`/api/v2/reels/${VALID_ID}/endorse`)
      .send({
        endorsements: 9999,
        $set: { title: 'x' },
      });

    assert.equal(response.status, 200);
    assert.equal(response.body.endorsements, 1);
    assert.equal(response.body.title, 'Evidence Reel');
    assert.equal(EvidenceReel.store.get(VALID_ID).endorsements, 1);
    assert.equal(EvidenceReel.calls.length, 1);
    assert.deepEqual(EvidenceReel.calls[0][1], {
      $inc: { endorsements: 1 },
    });
  });

  it('rejects malformed IDs with 400 without calling the model', async () => {
    const EvidenceReel = createFakeModel([createDoc()]);
    const app = createApp({ EvidenceReel });

    const invalidIds = [
      'abc',
      'aaaaaaaaaaaa',
      'a'.repeat(23),
      'a'.repeat(25),
      'g'.repeat(24),
    ];

    for (const id of invalidIds) {
      const response = await request(app).patch(`/api/v2/reels/${id}/endorse`);

      assert.equal(response.status, 400, `Expected ${id} to return 400`);
      assert.deepEqual(response.body, { error: 'Invalid reel id' });
    }

    assert.equal(EvidenceReel.calls.length, 0);
  });

  it('accepts uppercase hexadecimal IDs as valid IDs', async () => {
    const EvidenceReel = createFakeModel([]);
    const app = createApp({ EvidenceReel });

    const response = await request(app).patch(
      `/api/v2/reels/${UPPERCASE_ID}/endorse`,
    );

    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: 'Reel not found' });
    assert.equal(EvidenceReel.calls.length, 1);
    assert.equal(EvidenceReel.calls[0][0], UPPERCASE_ID);
  });

  it('returns 404 when the valid ID does not exist', async () => {
    const EvidenceReel = createFakeModel([]);
    const app = createApp({ EvidenceReel });

    const response = await request(app).patch(
      `/api/v2/reels/${VALID_ID}/endorse`,
    );

    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: 'Reel not found' });
    assert.equal(EvidenceReel.calls.length, 1);
  });

  it('handles 50 concurrent requests without losing or duplicating increments', async () => {
    const EvidenceReel = createFakeModel([createDoc()]);
    const app = createApp({ EvidenceReel });

    const responses = await Promise.all(
      Array.from({ length: 50 }, () =>
        request(app).patch(`/api/v2/reels/${VALID_ID}/endorse`),
      ),
    );

    for (const response of responses) {
      assert.equal(response.status, 200);
    }

    assert.equal(EvidenceReel.store.get(VALID_ID).endorsements, 50);
    assert.equal(EvidenceReel.calls.length, 50);

    const endorsementValues = responses.map(
      (response) => response.body.endorsements,
    );

    assert.equal(new Set(endorsementValues).size, 50);
    assert.deepEqual(
      [...endorsementValues].sort((a, b) => a - b),
      Array.from({ length: 50 }, (_, index) => index + 1),
    );
  });

  it('returns a generic 500 for model errors and keeps serving later requests', async () => {
    let shouldThrow = true;
    const EvidenceReel = createFakeModel([createDoc()]);
    const originalFindByIdAndUpdate = EvidenceReel.findByIdAndUpdate;

    EvidenceReel.findByIdAndUpdate = async (...args) => {
      if (shouldThrow) {
        shouldThrow = false;
        throw new Error('boom');
      }

      return originalFindByIdAndUpdate(...args);
    };

    const app = createApp({ EvidenceReel });

    const failedResponse = await request(app).patch(
      `/api/v2/reels/${VALID_ID}/endorse`,
    );

    assert.equal(failedResponse.status, 500);
    assert.deepEqual(failedResponse.body, { error: 'Internal Server Error' });
    assert.equal(JSON.stringify(failedResponse.body).includes('boom'), false);

    const nextResponse = await request(app).patch(
      `/api/v2/reels/${VALID_ID}/endorse`,
    );

    assert.equal(nextResponse.status, 200);
    assert.equal(nextResponse.body.endorsements, 1);
  });

  it('returns 400 for malformed JSON bodies', async () => {
    const EvidenceReel = createFakeModel([createDoc()]);
    const app = createApp({ EvidenceReel });

    const response = await request(app)
      .patch(`/api/v2/reels/${VALID_ID}/endorse`)
      .set('Content-Type', 'application/json')
      .send('{bad');

    assert.equal(response.status, 400);
    assert.deepEqual(response.body, { error: 'Invalid JSON body' });
    assert.equal(EvidenceReel.calls.length, 0);
  });

  it('returns 404 JSON for GET on the endpoint and unknown routes', async () => {
    const EvidenceReel = createFakeModel([createDoc()]);
    const app = createApp({ EvidenceReel });

    const endpointResponse = await request(app).get(
      `/api/v2/reels/${VALID_ID}/endorse`,
    );

    assert.equal(endpointResponse.status, 404);
    assert.deepEqual(endpointResponse.body, { error: 'Not found' });

    const unknownResponse = await request(app).get('/api/unknown');

    assert.equal(unknownResponse.status, 404);
    assert.deepEqual(unknownResponse.body, { error: 'Not found' });

    assert.equal(EvidenceReel.calls.length, 0);
  });
});

describe('CORS', () => {
  const allowedOrigin = 'http://localhost:5173';
  const otherOrigin = 'http://other.example';

  it('allows only the configured origin and is off without corsOrigin', async () => {
    const enabledApp = createApp({
      EvidenceReel: createFakeModel([createDoc()]),
      corsOrigin: allowedOrigin,
    });

    const allowedResponse = await request(enabledApp)
      .patch(`/api/v2/reels/${VALID_ID}/endorse`)
      .set('Origin', allowedOrigin);

    assert.equal(
      allowedResponse.headers['access-control-allow-origin'],
      allowedOrigin,
    );

    const otherResponse = await request(enabledApp)
      .patch(`/api/v2/reels/${VALID_ID}/endorse`)
      .set('Origin', otherOrigin);

    assert.notEqual(
      otherResponse.headers['access-control-allow-origin'],
      otherOrigin,
    );
    assert.notEqual(otherResponse.headers['access-control-allow-origin'], '*');

    const disabledApp = createApp({
      EvidenceReel: createFakeModel([createDoc()]),
    });

    const disabledResponse = await request(disabledApp)
      .patch(`/api/v2/reels/${VALID_ID}/endorse`)
      .set('Origin', allowedOrigin);

    assert.equal(
      disabledResponse.headers['access-control-allow-origin'],
      undefined,
    );
  });

  it('answers the PATCH preflight request without touching the model', async () => {
    const EvidenceReel = createFakeModel([createDoc()]);
    const app = createApp({ EvidenceReel, corsOrigin: allowedOrigin });

    const response = await request(app)
      .options(`/api/v2/reels/${VALID_ID}/endorse`)
      .set('Origin', allowedOrigin)
      .set('Access-Control-Request-Method', 'PATCH');

    assert.ok(
      [200, 204].includes(response.status),
      `Expected preflight 200 or 204, got ${response.status}`,
    );
    assert.equal(
      response.headers['access-control-allow-origin'],
      allowedOrigin,
    );
    assert.match(response.headers['access-control-allow-methods'], /PATCH/);
    assert.equal(EvidenceReel.calls.length, 0);
  });
});

describe('reelsRouter source constraints', () => {
  it('does not use save(), findById(), or legacy connection options', () => {
    const currentFile = fileURLToPath(import.meta.url);
    const routerPath = path.join(path.dirname(currentFile), 'reelsRouter.js');
    const source = fs.readFileSync(routerPath, 'utf8');

    assert.equal(source.includes('.save('), false);
    assert.equal(/findById\s*\(/.test(source), false);
    assert.equal(source.includes('useNewUrlParser'), false);
  });
});