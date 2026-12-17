import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createVoterHash } from './voterHash.js';

const KNOWN_HASH = '28a779e39c12ebbe83a52a6f818fe85cb501064398b64d38dd67cca572d358cc';

describe('createVoterHash', () => {
  it('returns the sha256 hex of ip followed by uid', () => {
    assert.equal(createVoterHash('203.0.113.7', 'user-1'), KNOWN_HASH);
  });

  it('returns 64 lowercase hex characters', () => {
    assert.match(createVoterHash('127.0.0.1', 'uid-9'), /^[0-9a-f]{64}$/);
  });

  it('is deterministic for the same ip and uid', () => {
    assert.equal(createVoterHash('127.0.0.1', 'uid-9'), createVoterHash('127.0.0.1', 'uid-9'));
  });

  it('changes when the ip changes', () => {
    assert.notEqual(createVoterHash('203.0.113.8', 'user-1'), KNOWN_HASH);
  });

  it('changes when the uid changes', () => {
    assert.notEqual(createVoterHash('203.0.113.7', 'user-2'), KNOWN_HASH);
  });

  it('treats a missing ip as an empty string', () => {
    const expected = createVoterHash('', 'user-1');

    assert.equal(createVoterHash(undefined, 'user-1'), expected);
    assert.equal(createVoterHash(null, 'user-1'), expected);
    assert.notEqual(expected, KNOWN_HASH);
  });
});
