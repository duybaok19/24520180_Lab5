import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { EvidenceReel } from './EvidenceReel.js';

const validReel = {
  title: '  Evidence Reel  ',
  videoUrl: 'https://example.com/reel.mp4',
  tag: 'handcam',
  fps: 60,
  verticalRecoilDeg: 1.5,
};

describe('EvidenceReel model', () => {
  it('accepts valid data, trims title and defaults endorsements to 0', () => {
    const doc = new EvidenceReel({ ...validReel });

    assert.equal(doc.validateSync(), undefined);
    assert.equal(doc.title, 'Evidence Reel');
    assert.equal(doc.endorsements, 0);
  });

  it('requires each mandatory field', () => {
    const requiredFields = [
      'title',
      'videoUrl',
      'tag',
      'fps',
      'verticalRecoilDeg',
    ];

    for (const field of requiredFields) {
      const data = { ...validReel };
      delete data[field];

      const error = new EvidenceReel(data).validateSync();

      assert.ok(error, `Expected validation error when ${field} is missing`);
      assert.ok(
        error.errors[field],
        `Expected validation error at path "${field}"`,
      );
      assert.equal(error.errors[field].kind, 'required');
    }
  });

  it('rejects a title that is only whitespace after trimming', () => {
    const error = new EvidenceReel({ ...validReel, title: '   ' }).validateSync();

    assert.ok(error?.errors.title);
    assert.equal(error.errors.title.kind, 'required');
  });

  it('validates endorsements minimum, number casting and valid values', () => {
    const negativeError = new EvidenceReel({
      ...validReel,
      endorsements: -1,
    }).validateSync();

    assert.ok(negativeError?.errors.endorsements);
    assert.equal(negativeError.errors.endorsements.kind, 'min');

    const castError = new EvidenceReel({
      ...validReel,
      endorsements: 'abc',
    }).validateSync();

    assert.ok(castError?.errors.endorsements);
    assert.equal(castError.errors.endorsements.name, 'CastError');

    for (const endorsements of [0, 5]) {
      const doc = new EvidenceReel({ ...validReel, endorsements });

      assert.equal(doc.validateSync(), undefined);
      assert.equal(doc.endorsements, endorsements);
    }
  });

  it('validates tag enum for both allowed values and rejects others', () => {
    for (const tag of ['handcam', 'timeline']) {
      assert.equal(
        new EvidenceReel({ ...validReel, tag }).validateSync(),
        undefined,
        `Expected tag "${tag}" to be valid`,
      );
    }

    const tagError = new EvidenceReel({
      ...validReel,
      tag: 'khac',
    }).validateSync();

    assert.ok(tagError?.errors.tag);
    assert.equal(tagError.errors.tag.kind, 'enum');
  });

  it('validates fps range with inclusive boundaries 1 and 240', () => {
    for (const fps of [0, 241]) {
      const error = new EvidenceReel({ ...validReel, fps }).validateSync();

      assert.ok(error?.errors.fps, `Expected fps=${fps} to be invalid`);
    }

    for (const fps of [1, 60, 240]) {
      assert.equal(
        new EvidenceReel({ ...validReel, fps }).validateSync(),
        undefined,
        `Expected fps=${fps} to be valid`,
      );
    }

    const castError = new EvidenceReel({
      ...validReel,
      fps: 'abc',
    }).validateSync();

    assert.ok(castError?.errors.fps);
    assert.equal(castError.errors.fps.name, 'CastError');
  });

  it('requires verticalRecoilDeg to be a number but allows negative values', () => {
    const castError = new EvidenceReel({
      ...validReel,
      verticalRecoilDeg: 'abc',
    }).validateSync();

    assert.ok(castError?.errors.verticalRecoilDeg);
    assert.equal(castError.errors.verticalRecoilDeg.name, 'CastError');

    assert.equal(
      new EvidenceReel({ ...validReel, verticalRecoilDeg: -2.5 }).validateSync(),
      undefined,
    );
  });

  it('defines endorsements as Number with default 0 and min 0, without likes', () => {
    const endorsementsPath = EvidenceReel.schema.path('endorsements');

    assert.ok(endorsementsPath);
    assert.equal(endorsementsPath.instance, 'Number');
    assert.equal(endorsementsPath.options.default, 0);
    assert.equal(endorsementsPath.options.min, 0);
    assert.equal(EvidenceReel.schema.path('likes'), undefined);
  });

  it('enables timestamps and defines createdAt and updatedAt paths', () => {
    assert.equal(EvidenceReel.schema.options.timestamps, true);
    assert.ok(EvidenceReel.schema.path('createdAt'));
    assert.ok(EvidenceReel.schema.path('updatedAt'));
  });

  it('removes unknown fields when strict mode is enabled', () => {
    const doc = new EvidenceReel({
      ...validReel,
      likes: '10',
    });

    assert.equal(doc.get('likes'), undefined);
    assert.equal(Object.hasOwn(doc.toObject(), 'likes'), false);
  });
});