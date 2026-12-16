import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Message } from './Message.js';

const validDoc = (overrides = {}) => ({
  roomId: 'appeal-hub',
  senderUid: 'uid-1',
  senderName: 'Lan',
  text: 'Hello',
  ...overrides,
});

const validate = (overrides) => new Message(validDoc(overrides)).validateSync();

const assertOnlyFieldFails = (error, field) => {
  assert.notEqual(error, undefined);
  assert.deepEqual(Object.keys(error.errors), [field]);
  assert.equal(error.errors[field].path, field);
};

describe('Message model', () => {
  it('is registered as Message with timestamps enabled', () => {
    assert.equal(Message.modelName, 'Message');
    assert.equal(Message.schema.options.timestamps, true);
  });

  it('accepts a valid document and stores every field', () => {
    const message = new Message(validDoc({ role: 'agent' }));

    assert.equal(message.validateSync(), undefined);
    assert.equal(message.roomId, 'appeal-hub');
    assert.equal(message.senderUid, 'uid-1');
    assert.equal(message.senderName, 'Lan');
    assert.equal(message.role, 'agent');
    assert.equal(message.text, 'Hello');
  });

  it('does not store unknown fields', () => {
    const stored = new Message(validDoc({ extra: 'x' })).toObject();

    assert.equal(stored.extra, undefined);
    assert.equal(Object.hasOwn(stored, 'extra'), false);
    assert.equal(stored.text, 'Hello');
  });
});

describe('Message required fields', () => {
  for (const field of ['roomId', 'senderUid', 'senderName', 'text']) {
    it(`rejects a missing ${field}`, () => {
      const error = validate({ [field]: undefined });

      assertOnlyFieldFails(error, field);
      assert.equal(error.errors[field].kind, 'required');
    });
  }
});

describe('Message roomId', () => {
  const validRoomIds = [
    ['appeal-hub', 'appeal-hub'],
    ['hen-ho', 'hen-ho'],
    ['room-1', 'room-1'],
    ['a single character', 'a'],
    ['40 characters', 'a'.repeat(40)],
  ];

  for (const [label, roomId] of validRoomIds) {
    it(`accepts ${label}`, () => {
      const message = new Message(validDoc({ roomId }));

      assert.equal(message.validateSync(), undefined);
      assert.equal(message.roomId, roomId);
    });
  }

  const invalidRoomIds = [
    ['an empty string', ''],
    ['Room A', 'Room A'],
    ['ROOM', 'ROOM'],
    ['a/b', 'a/b'],
    ['a_b', 'a_b'],
    ['41 characters', 'a'.repeat(41)],
  ];

  for (const [label, roomId] of invalidRoomIds) {
    it(`rejects ${label}`, () => {
      assertOnlyFieldFails(validate({ roomId }), 'roomId');
    });
  }
});

describe('Message length limits', () => {
  const limits = [
    ['senderUid', 128],
    ['senderName', 60],
    ['text', 1000],
  ];

  for (const [field, max] of limits) {
    it(`accepts ${field} with ${max} characters`, () => {
      const value = 'x'.repeat(max);
      const message = new Message(validDoc({ [field]: value }));

      assert.equal(message.validateSync(), undefined);
      assert.equal(message[field], value);
    });

    it(`rejects ${field} with ${max + 1} characters`, () => {
      assertOnlyFieldFails(validate({ [field]: 'x'.repeat(max + 1) }), field);
    });
  }
});

describe('Message trimming', () => {
  const trimmedFields = [
    ['senderName', '  Lan Anh  ', 'Lan Anh'],
    ['text', '  Hello there  ', 'Hello there'],
  ];

  for (const [field, input, expected] of trimmedFields) {
    it(`stores ${field} without surrounding spaces`, () => {
      const message = new Message(validDoc({ [field]: input }));

      assert.equal(message.validateSync(), undefined);
      assert.equal(message[field], expected);
    });
  }

  const blankTexts = [
    ['spaces', '   '],
    ['tabs and newlines', '\t\n '],
  ];

  for (const [label, text] of blankTexts) {
    it(`rejects text containing only ${label}`, () => {
      assertOnlyFieldFails(validate({ text }), 'text');
    });
  }

  it('rejects a senderName containing only spaces', () => {
    assertOnlyFieldFails(validate({ senderName: '   ' }), 'senderName');
  });
});

describe('Message role', () => {
  it('defaults to user', () => {
    const message = new Message(validDoc());

    assert.equal(message.validateSync(), undefined);
    assert.equal(message.role, 'user');
  });

  for (const role of ['user', 'agent']) {
    it(`accepts ${role}`, () => {
      const message = new Message(validDoc({ role }));

      assert.equal(message.validateSync(), undefined);
      assert.equal(message.role, role);
    });
  }

  it('rejects admin', () => {
    const error = validate({ role: 'admin' });

    assertOnlyFieldFails(error, 'role');
    assert.equal(error.errors.role.kind, 'enum');
  });
});