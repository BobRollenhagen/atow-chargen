import { describe, expect, it } from 'vitest';
import { Rules } from './rules';
import { bundledRules } from './rules-files';
import { testWorld } from './testing/fixtures';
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

describe('validateRules', () => {
  it('accepts the test setting', () => {
    expect(validateRules(new Rules(testWorld))).toEqual([]);
  });

  it('reports unknown references', () => {
    const broken = new Rules({
      ...testWorld,
      fields: {
        Fields: [{ Id: 'field:broken', Timeline: [{ From: 1, Set: { Label: 'Broken', Prereq: { Tag: 'origin:nowhere' }, Skills: [{ Stat: 'skill:missing' }] } }] }]
      }
    });
    const problems = validateRules(broken);
    expect(problems.some(problem => problem.includes("unknown tag 'origin:nowhere'"))).toBe(true);
    expect(problems.some(problem => problem.includes('skill:missing'))).toBe(true);
  });
});
