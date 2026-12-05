import { describe, expect, it } from 'vitest';
import { testRules } from '../rules-engine/testing/fixtures';
import { StatPipe } from './stat.pipe';

describe('StatPipe', () => {
  const pipe = new StatPipe(testRules());

  it('shows a stat with its parameters', () => {
    expect(pipe.transform({ Stat: 'attribute:might' })).toBe('Might');
    expect(pipe.transform({ Stat: 'skill:craft', Params: { subskill: 'wood' } })).toBe('Craft/Wood');
    expect(pipe.transform({ Stat: 'skill:craft', Params: { subskill: 'wood', speciality: 'Carving' } })).toBe('Craft/Wood (Carving)');
  });

  it('shows only the name or only the parameters when asked', () => {
    const ref = { Stat: 'skill:craft', Params: { subskill: 'metal' } } as const;
    expect(pipe.transform(ref, 'name')).toBe('Craft');
    expect(pipe.transform(ref, 'params')).toBe('Metal');
  });

  it('shows nothing for nothing, and the id for an unknown stat', () => {
    expect(pipe.transform(undefined)).toBe('');
    expect(pipe.transform({ Stat: 'skill:unknown' }, 'name')).toBe('skill:unknown');
  });
});
