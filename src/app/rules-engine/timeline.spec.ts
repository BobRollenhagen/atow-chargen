import { describe, expect, it } from 'vitest';
import { at, checkTimeline } from './timeline';

type Info = { Label: string, Cost: number, Note?: string };
const events = [
  { From: 2400, Set: { Label: 'Thing', Cost: 100, Note: 'first' } },
  { From: 2500, Set: { Cost: 150 }, Unset: ['Note' as const] },
  { From: 2600, Remove: true as const },
  { From: 2700, Set: { Label: 'Thing Again', Cost: 90 } }
];

describe('timeline', () => {
  it('folds events up to a year', () => {
    expect(at<Info>(events, 2399)).toBeUndefined();
    expect(at<Info>(events, 2450)).toEqual({ Label: 'Thing', Cost: 100, Note: 'first' });
    expect(at<Info>(events, 2550)).toEqual({ Label: 'Thing', Cost: 150 });
    expect(at<Info>(events, 2650)).toBeUndefined();
    expect(at<Info>(events, 2800)).toEqual({ Label: 'Thing Again', Cost: 90 });
  });

  it('accepts a well-formed timeline', () => {
    expect(checkTimeline<Info>(events, ['Label', 'Cost'], 'x')).toEqual([]);
  });

  it('reports incomplete starts, removal while absent, and order', () => {
    expect(checkTimeline<Info>([
      { From: 2400, Set: { Label: 'Thing' } },
      { From: 2300, Remove: true },
      { From: 2350, Remove: true }
    ], ['Label', 'Cost'], 'x')).toEqual([
      'x: becomes available in 2400 without Cost',
      'x: event 1 (2300) is not after the one before it',
      'x: removes in 2350 while not available'
    ]);
  });
});
