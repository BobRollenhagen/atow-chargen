import { describe, expect, it } from 'vitest';
import { testRules } from '../rules-engine/testing/fixtures';
import { ReqPipe } from './requirement.pipe';

describe('ReqPipe', () => {
  const pipe = new ReqPipe(testRules());

  it('shows stat requirements by level or XP', () => {
    expect(pipe.transform({ Stat: 'attribute:might', Op: '>=', Level: 4 })).toBe('Might >= 4');
    expect(pipe.transform({ Stat: 'skill:craft', Params: { subskill: 'wood' }, Op: '<', Exp: 30 })).toBe('Craft/Wood < 30 XP');
  });

  it('splits a stat requirement into label and operator', () => {
    const requirement = { Stat: 'attribute:wit', Op: '>', Level: 2 } as const;
    expect(pipe.transform(requirement, 'label')).toBe('Wit');
    expect(pipe.transform(requirement, 'operator')).toBe('> 2');
  });

  it('adds up stats for a sum', () => {
    expect(pipe.transform({ Sum: [{ Stat: 'attribute:might' }, { Stat: 'attribute:wit' }], Op: '>=', Level: 6 }))
      .toBe('Might + Wit >= 6');
  });

  it('names tags, with a count when more than one is needed', () => {
    expect(pipe.transform({ Tag: 'origin:coast' })).toBe('Coast');
    expect(pipe.transform({ Tag: 'stage:4', Count: 2 })).toBe('Stage 4 (2)');
  });

  it('indents groups under their heading', () => {
    expect(pipe.transform({ Or: [{ Tag: 'origin:coast' }, { Not: { Tag: 'origin:hills' } }] }))
      .toBe('One of:\n  Coast\n  Not:\n    Hills');
    expect(pipe.transform({ And: [{ Tag: 'origin:coast' }, { Stat: 'attribute:might', Op: '>=', Level: 1 }] }))
      .toBe('All of:\n  Coast\n  Might >= 1');
  });

  it('reads out a condition', () => {
    expect(pipe.transform({
      If: [{ Tag: 'origin:coast' }],
      Then: [{ Stat: 'attribute:wit', Op: '>=', Level: 4 }],
      Else: [{ Stat: 'attribute:wit', Op: '>=', Level: 2 }]
    })).toBe('If Coast, then Wit >= 4; otherwise Wit >= 2');
  });
});
