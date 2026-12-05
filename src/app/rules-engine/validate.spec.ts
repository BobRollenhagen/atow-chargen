import { describe, expect, it } from 'vitest';
import { Rules } from './rules';
import { bundledRules } from './rules-files';
import { testWorld, year } from './testing/fixtures';
import { validateRules } from './validate';

describe('bundled rule data', () => {
  const rules = new Rules(bundledRules);

  it('has no problems', () => {
    expect(validateRules(rules)).toEqual([]);
  });

  it('resolves entities for a year', () => {
    expect(rules.affiliations(year(3050, bundledRules)).length).toBeGreaterThan(0);
    expect(rules.modules(year(3050, bundledRules), 1).length).toBeGreaterThan(0);
    expect(rules.schools(year(3050, bundledRules)).every(school => school.Levels.length > 0)).toBe(true);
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
        Fields: [{ Id: 'field:broken', Timeline: [{ From: 1, Add: { Label: 'Broken', Prereq: { Tag: 'origin:nowhere' }, Skills: [{ Stat: 'skill:missing' }] } }] }]
      }
    });
    const problems = validateRules(broken);
    expect(problems.some(problem => problem.includes("unknown tag 'origin:nowhere'"))).toBe(true);
    expect(problems.some(problem => problem.includes('skill:missing'))).toBe(true);
  });
});
