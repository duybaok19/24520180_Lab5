import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AppealSignature } from './AppealSignature.js';

const VALID_REEL_ID = '507f1f77bcf86cd799439011';
const VALID_HASH = '28a779e39c12ebbe83a52a6f818fe85cb501064398b64d38dd67cca572d358cc';

const validate = (overrides = {}) =>
  new AppealSignature({ reelId: VALID_REEL_ID, voterHash: VALID_HASH, ...overrides }).validateSync();

describe('AppealSignature model', () => {
  it('is registered under the AppealSignature model name', () => {
    assert.equal(AppealSignature.modelName, 'AppealSignature');
  });

  it('accepts a reel id with a lowercase sha256 voter hash', () => {
    assert.equal(validate(), undefined);
  });

  it('declares exactly one unique index, on reelId and voterHash together', () => {
    const unique = AppealSignature.schema.indexes().filter(([, options]) => options?.unique === true);

    assert.equal(unique.length, 1);
    assert.deepEqual(unique[0][0], { reelId: 1, voterHash: 1 });
  });

  it('requires reelId', () => {
    assert.ok(validate({ reelId: undefined }).errors.reelId);
  });

  it('rejects a reelId that is not an ObjectId', () => {
    assert.ok(validate({ reelId: 'not-an-id' }).errors.reelId);
  });

  it('requires voterHash', () => {
    assert.ok(validate({ voterHash: undefined }).errors.voterHash);
  });

  it('rejects a voterHash that is not 64 lowercase hex characters', () => {
    for (const voterHash of ['abc', VALID_HASH.toUpperCase(), `${VALID_HASH}0`, VALID_HASH.slice(1), 'g'.repeat(64)]) {
      assert.ok(validate({ voterHash }).errors.voterHash, voterHash);
    }
  });

  it('keeps timestamps', () => {
    assert.ok(AppealSignature.schema.path('createdAt'));
    assert.ok(AppealSignature.schema.path('updatedAt'));
  });
});
