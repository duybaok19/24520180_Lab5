import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { getMongoUri } from './db.js';

const GOOD_URI =
  'mongodb+srv://user:secretpw@cluster0.example.mongodb.net/lab5?retryWrites=true';

describe('getMongoUri', () => {
  it('returns the trimmed MONGODB_URI', () => {
    assert.equal(getMongoUri({ MONGODB_URI: `  ${GOOD_URI}  ` }), GOOD_URI);
  });

  it('accepts a plain mongodb:// URI with a database name', () => {
    const uri = 'mongodb://localhost:27017/lab5';

    assert.equal(getMongoUri({ MONGODB_URI: uri }), uri);
  });

  it('throws a clear error when the variable is missing, empty or blank', () => {
    for (const env of [{}, { MONGODB_URI: '' }, { MONGODB_URI: '   ' }]) {
      assert.throws(() => getMongoUri(env), /MONGODB_URI/);
    }
  });

  it('rejects a URI that is not a mongodb scheme', () => {
    assert.throws(
      () => getMongoUri({ MONGODB_URI: 'http://user:secretpw@host/lab5' }),
      /mongodb/,
    );
  });

  it('rejects a URI without a database name', () => {
    for (const uri of [
      'mongodb+srv://user:secretpw@cluster0.example.mongodb.net',
      'mongodb+srv://user:secretpw@cluster0.example.mongodb.net/',
      'mongodb+srv://user:secretpw@cluster0.example.mongodb.net/?retryWrites=true',
    ]) {
      assert.throws(() => getMongoUri({ MONGODB_URI: uri }), /database/i);
    }
  });

  it('never leaks the password or the URI in error messages', () => {
    for (const uri of [
      'http://user:secretpw@host/lab5',
      'mongodb+srv://user:secretpw@cluster0.example.mongodb.net/',
    ]) {
      try {
        getMongoUri({ MONGODB_URI: uri });
        assert.fail('Expected getMongoUri to throw');
      } catch (error) {
        assert.equal(error.message.includes('secretpw'), false);
        assert.equal(error.message.includes(uri), false);
      }
    }
  });
});