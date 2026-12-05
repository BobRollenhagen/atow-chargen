import { describe, expect, it } from 'vitest';
import { TimelineEvent } from './rules-data';
import { at, checkTimeline } from './timeline';
import { Year, toYear } from './year';

const year = (value: number): Year => toYear(value, { earliest: 0, latest: 9999 }) ?? fail(value);
const fail = (value: number): never => { throw new Error(`${value} is not a year`); };

type Info = { Label: string, Cost: number, Note?: string };
const events: TimelineEvent<Info>[] = [
  { From: 2400, Add: { Label: 'Thing', Cost: 100, Note: 'first' } },
  { From: 2500, Set: { Cost: 150 }, Unset: ['Note'] },
  { From: 2600, Remove: true },
  { From: 2700, Add: { Label: 'Thing Again', Cost: 90 } }
];

describe('timeline', () => {
  it('folds events up to a year', () => {
    expect(at(events, year(2399))).toBeUndefined();
    expect(at(events, year(2450))).toEqual({ Label: 'Thing', Cost: 100, Note: 'first' });
    expect(at(events, year(2550))).toEqual({ Label: 'Thing', Cost: 150 });
    expect(at(events, year(2650))).toBeUndefined();
    expect(at(events, year(2800))).toEqual({ Label: 'Thing Again', Cost: 90 });
  });

  it('leaves earlier states unchanged', () => {
    at(events, year(2550));
    expect(at(events, year(2450))).toEqual({ Label: 'Thing', Cost: 100, Note: 'first' });
  });

  it('accepts a well-formed timeline', () => {
    expect(checkTimeline(events, ['Label', 'Cost'], 'x')).toEqual([]);
  });

  it('reports a missing opening Add, order, and events that do not fit', () => {
    expect(checkTimeline<Info>([
      { From: 2400, Set: { Label: 'Thing' } },
      { From: 2300, Remove: true },
      { From: 2350, Set: { Cost: 5 } },
      { From: 2360, Add: { Label: 'Thing', Cost: 5 } },
      { From: 2370, Add: { Label: 'Thing', Cost: 6 } }
    ], ['Label', 'Cost'], 'x')).toEqual([
      'x: the first event must be an Add',
      'x: event 1 (2300) is not after the one before it',
      'x: removes in 2300 while not available',
      'x: changes in 2350 while not available; use Add',
      'x: adds in 2370 while already available; use Set'
    ]);
  });
});
