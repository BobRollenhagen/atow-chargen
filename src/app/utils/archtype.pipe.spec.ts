import { describe, expect, it } from 'vitest';
import { testRules } from '../rules-engine/testing/fixtures';
import { ArchtypePipe } from './archtype.pipe';

describe('ArchtypePipe', () => {
  const pipe = new ArchtypePipe(testRules());

  it('shows an archetype label, or the id when unknown', () => {
    expect(pipe.transform('archetype:hero')).toBe('Hero');
    expect(pipe.transform('archetype:unknown')).toBe('archetype:unknown');
  });

  it('turns text into an archetype id only when the rules define it', () => {
    const rules = testRules();
    expect(rules.archetype('archetype:hero')).toBe('archetype:hero');
    expect(rules.archetype('archetype:villain')).toBeUndefined();
    expect(rules.archetype('hero')).toBeUndefined();
  });
});
