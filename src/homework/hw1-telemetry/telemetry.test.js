import { describe, expect, it } from 'vitest';
import { filterClips, formatTelemetry, getBadgeState, listOptions } from './telemetry.js';

const CLIPS = [
  { _id: 'a1', player: 'Alpha', stage: 'Vòng bảng' },
  { _id: 'b1', player: 'Bravo', stage: 'Vòng bảng' },
  { _id: 'a2', player: 'Alpha', stage: 'Chung kết' },
  { _id: 'b2', player: 'Bravo', stage: 'Chung kết' },
];

const ids = (clips) => clips.map((clip) => clip._id);

describe('getBadgeState', () => {
  it.each([
    [60, 'NOMINAL'],
    [59.4, 'NOMINAL'],
    [59.39, 'MARGINAL'],
    [55, 'MARGINAL'],
    [54.99, 'DESYNC'],
    [0, 'DESYNC'],
    [Number.NaN, 'DESYNC'],
    [undefined, 'DESYNC'],
    [null, 'DESYNC'],
    ['60', 'DESYNC'],
  ])('maps %j fps to %s', (fps, expected) => {
    expect(getBadgeState(fps)).toBe(expected);
  });
});

describe('formatTelemetry', () => {
  it('formats the three metrics on one line', () => {
    expect(formatTelemetry({ fps: 60, verticalRecoilDeg: 14.2, syncOffsetMs: 0 })).toBe(
      'fps: 60.0 | verticalRecoilDeg: 14.2° | syncOffset: 0ms',
    );
  });

  it('rounds fps and recoil to one decimal and keeps a negative offset', () => {
    expect(formatTelemetry({ fps: 59.44, verticalRecoilDeg: 3.456, syncOffsetMs: -12 })).toBe(
      'fps: 59.4 | verticalRecoilDeg: 3.5° | syncOffset: -12ms',
    );
  });
});

describe('filterClips', () => {
  it('returns every clip in a new array when no filter is given', () => {
    const result = filterClips(CLIPS, {});

    expect(ids(result)).toStrictEqual(['a1', 'b1', 'a2', 'b2']);
    expect(result).not.toBe(CLIPS);
  });

  it('treats all as no filter', () => {
    expect(ids(filterClips(CLIPS, { player: 'all', stage: 'all' }))).toStrictEqual([
      'a1',
      'b1',
      'a2',
      'b2',
    ]);
  });

  it('filters by player', () => {
    expect(ids(filterClips(CLIPS, { player: 'Alpha' }))).toStrictEqual(['a1', 'a2']);
  });

  it('filters by stage', () => {
    expect(ids(filterClips(CLIPS, { stage: 'Chung kết' }))).toStrictEqual(['a2', 'b2']);
  });

  it('combines player and stage', () => {
    expect(ids(filterClips(CLIPS, { player: 'Bravo', stage: 'Vòng bảng' }))).toStrictEqual(['b1']);
  });

  it('returns an empty array when nothing matches', () => {
    expect(filterClips(CLIPS, { player: 'Charlie' })).toStrictEqual([]);
  });

  it('does not change the input', () => {
    const copy = structuredClone(CLIPS);

    filterClips(CLIPS, { player: 'Alpha' });

    expect(CLIPS).toStrictEqual(copy);
  });
});

describe('listOptions', () => {
  it('lists each distinct value once in ascending order', () => {
    expect(listOptions(CLIPS, 'player')).toStrictEqual(['Alpha', 'Bravo']);
    expect(listOptions(CLIPS, 'stage')).toStrictEqual(['Chung kết', 'Vòng bảng']);
  });

  it('returns an empty list for no clips', () => {
    expect(listOptions([], 'player')).toStrictEqual([]);
  });
});
