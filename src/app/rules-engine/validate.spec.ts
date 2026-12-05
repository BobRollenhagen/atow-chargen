import { describe, expect, it } from 'vitest';
import { Rules } from './rules';
import { bundledRules } from './rules-files';
import { validateRules } from './validate';

describe('bundled rule data', () => {
  const rules = new Rules(bundledRules);

  it('has no problems', () => {
    expect(validateRules(rules)).toEqual([]);
  });

  it('resolves entities for a year', () => {
    expect(rules.affiliations(3050).length).toBeGreaterThan(0);
    expect(rules.modules(3050, 1).length).toBeGreaterThan(0);
    expect(rules.schools(3050).every(school => school.Levels.length > 0)).toBe(true);
  });
});
