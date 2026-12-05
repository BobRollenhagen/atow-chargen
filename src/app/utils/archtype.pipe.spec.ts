import { describe, expect, it } from 'vitest';
import { testRules } from '../rules-engine/testing/fixtures';
import { ArchtypePipe } from './archtype.pipe';

describe('ArchtypePipe', () => {
  const pipe = new ArchtypePipe(testRules());

  it('shows an archetype label, or the id when unknown', () => {
    expect(pipe.transform('archetype:hero')).toBe('Hero');
    expect(pipe.transform('archetype:unknown')).toBe('archetype:unknown');
  });
});
