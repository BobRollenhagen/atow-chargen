import { describe, expect, it } from 'vitest';
import { Attribute, Requirement, Skill, Statistic, Trait } from '../common';
import { matchesAffiliationRequirement, matchesBackgroundRequirement, requirementsForDisplay } from './requirements';
import { EducationType } from '../../education/education';

describe('requirementsForDisplay', () => {
  it('hides weaker matching bounds without removing tracked requirements', () => {
    const weaker: Requirement = {
      Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op: '>=', Level: 4
    };
    const stronger: Requirement = {
      Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op: '>=', Level: 5
    };
    const upperBound: Requirement = {
      Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op: '<=', Level: 8
    };
    const grouped: Requirement = {
      Or: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op: '>=', Level: 6 },
        { Affiliation: 'Federated Suns' }
      ]
    };
    const requirements = [weaker, stronger, upperBound, grouped];

    expect(requirementsForDisplay(requirements)).toEqual([stronger, upperBound, grouped]);
    expect(requirements).toHaveLength(4);
  });

  it('flattens top-level All Of groups and removes duplicate or weaker stat requirements', () => {
    const base: Requirement = {
      Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op: '>=', Level: 4
    };
    const stronger: Requirement = {
      Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op: '>=', Level: 5
    };
    const allOf: Requirement = {
      And: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op: '>=', Level: 5 },
        { Stage: 1, Name: 'Fugitives' }
      ]
    };
    const requirements = [base, allOf];

    expect(requirementsForDisplay(requirements)).toEqual([
      stronger,
      { Stage: 1, Name: 'Fugitives' }
    ]);
    expect(requirements).toEqual([base, allOf]);
  });

  it('removes duplicate non-stat requirements and equivalent groups', () => {
    const nonClan: Requirement = { Not: { IsClanner: true } };
    const field: Requirement = { Field: 'Literacy' };
    const affiliationGroup: Requirement = {
      Or: [{ Affiliation: 'Draconis Combine' }, { Affiliation: 'Federated Suns' }]
    };
    const requirements = [
      nonClan,
      field,
      affiliationGroup,
      { Not: { IsClanner: true } },
      { Field: 'Literacy' },
      {
        Or: [{ Affiliation: 'Draconis Combine' }, { Affiliation: 'Federated Suns' }]
      }
    ];

    expect(requirementsForDisplay(requirements)).toEqual([affiliationGroup, nonClan, field]);
    expect(requirements).toHaveLength(6);
  });

  it('preserves All Of groups nested under other top-level groups', () => {
    const nestedAllOf: Requirement = {
      Or: [
        {
          And: [
            { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op: '>=', Level: 5 },
            { Stage: 1, Name: 'Fugitives' }
          ]
        },
        { Affiliation: 'Clan Wolf' }
      ]
    };

    expect(requirementsForDisplay([nestedAllOf])).toEqual([nestedAllOf]);
  });

  it('orders stats alphabetically, then keeps affiliation and remaining requirements in insertion order', () => {
    const clanner: Requirement = { IsClanner: true };
    const computers: Requirement = { Kind: Statistic.Skill, Skill: Skill.Computers, Op: '>=', Level: 1 };
    const affiliation: Requirement = { Affiliation: 'Federated Suns' };
    const toughness: Requirement = { Kind: Statistic.Trait, Trait: Trait.Toughness, Op: '>=', Level: 1 };
    const strength: Requirement = { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op: '>=', Level: 4 };
    const literacy: Requirement = { Field: 'Literacy' };
    const climbing: Requirement = { Kind: Statistic.Skill, Skill: Skill.Climbing, Op: '>=', Level: 1 };
    const fit: Requirement = { Kind: Statistic.Trait, Trait: Trait.Fit, Op: '>=', Level: 1 };
    const subaffiliation: Requirement = { Subaffiliation: 'House Davion' };
    const body: Requirement = { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op: '>=', Level: 4 };
    const requirements = [
      clanner,
      computers,
      affiliation,
      toughness,
      strength,
      literacy,
      climbing,
      fit,
      subaffiliation,
      body
    ];

    expect(requirementsForDisplay(requirements)).toEqual([
      body,
      strength,
      climbing,
      computers,
      fit,
      toughness,
      affiliation,
      subaffiliation,
      clanner,
      literacy
    ]);
  });
});

describe('matchesAffiliationRequirement', () => {
  it('matches direct and negated clanner requirements', () => {
    expect(matchesAffiliationRequirement({ IsClanner: true }, 'Clan Wolf', true)).toBe(true);
    expect(matchesAffiliationRequirement({ IsClanner: true }, 'Draconis Combine', false)).toBe(false);
    expect(matchesAffiliationRequirement({ Not: { IsClanner: true } }, 'Draconis Combine', false)).toBe(true);
    expect(matchesAffiliationRequirement({ Not: { IsClanner: true } }, 'Clan Wolf', true)).toBe(false);
  });

  it('respects clanner requirements inside And and Or groups', () => {
    const requirement: Requirement = {
      And: [
        { IsClanner: true },
        { Or: [{ IsClanner: false }, { IsClanner: true }] }
      ]
    };

    expect(matchesAffiliationRequirement(requirement, 'Clan Wolf', true)).toBe(true);
    expect(matchesAffiliationRequirement(requirement, 'Draconis Combine', false)).toBe(false);
  });

  it('leaves unrelated requirements unresolved rather than filtering them', () => {
    expect(matchesAffiliationRequirement({ Field: 'Clan Apprenticeship' }, 'Draconis Combine', false)).toBe(true);
    expect(matchesAffiliationRequirement({
      And: [{ IsClanner: true }, { Field: 'Clan Apprenticeship' }]
    }, 'Draconis Combine', false)).toBe(false);
    expect(matchesAffiliationRequirement({
      Or: [{ IsClanner: true }, { Field: 'Clan Apprenticeship' }]
    }, 'Draconis Combine', false)).toBe(true);
  });

  it('respects named affiliation alternatives alongside Clan eligibility', () => {
    const requirement: Requirement = {
      Or: [
        { Affiliation: 'ComStar' },
        { Affiliation: 'Word of Blake' },
        { IsClanner: true }
      ]
    };

    expect(matchesAffiliationRequirement(requirement, 'ComStar', false)).toBe(true);
    expect(matchesAffiliationRequirement(requirement, 'Draconis Combine', false)).toBe(false);
    expect(matchesAffiliationRequirement(requirement, 'Draconis Combine', true)).toBe(true);
  });

  it('requires the configured number of affiliation alternatives', () => {
    const requirement: Requirement = {
      Or: [
        { IsClanner: true },
        { Affiliation: 'Clan Wolf' },
        { IsInner: true }
      ],
      Count: 2
    };

    expect(matchesAffiliationRequirement(requirement, 'Clan Wolf', true)).toBe(true);
    expect(matchesAffiliationRequirement(requirement, 'Draconis Combine', false)).toBe(false);
  });

  it('filters Inner Sphere and Periphery requirements when region data is available', () => {
    expect(matchesAffiliationRequirement({ IsInner: true }, 'Draconis Combine', false, true, false)).toBe(true);
    expect(matchesAffiliationRequirement({ IsInner: true }, 'Outworlds Alliance', false, false, true)).toBe(false);
    expect(matchesAffiliationRequirement({ IsPerifphery: true }, 'Outworlds Alliance', false, false, true)).toBe(true);
    expect(matchesAffiliationRequirement({ IsPerifphery: true }, 'Draconis Combine', false, true, false)).toBe(false);
    expect(matchesAffiliationRequirement({ IsInner: true }, 'Draconis Combine', false)).toBe(true);
  });

  it('can exclude a named affiliation for module prerequisites', () => {
    const requirement: Requirement = { Not: { Affiliation: 'Minor Periphery' } };

    expect(matchesAffiliationRequirement(requirement, 'Minor Periphery', false)).toBe(false);
    expect(matchesAffiliationRequirement(requirement, 'Outworlds Alliance', false)).toBe(true);
  });
});

describe('matchesBackgroundRequirement', () => {
  it('matches selected stage backgrounds inside negated and grouped requirements', () => {
    const requirement: Requirement = {
      And: [
        { Not: { Stage: 1, Name: 'Fugitives' } },
        { Or: [{ Stage: 1, Name: 'Wanderers' }, { Stage: 1, Name: 'Nobility' }] }
      ]
    };

    expect(matchesBackgroundRequirement(requirement, { 1: 'Fugitives' })).toBe(false);
    expect(matchesBackgroundRequirement(requirement, { 1: 'Wanderers' })).toBe(true);
  });

  it('leaves requirements for unselected stages unresolved rather than filtering them', () => {
    expect(matchesBackgroundRequirement({ Stage: 1, Name: 'Fugitives' }, {})).toBe(true);
  });

  it('requires the configured number of background alternatives', () => {
    const requirement: Requirement = {
      Or: [
        { Stage: 1, Name: 'Wanderers' },
        { Stage: 2, Name: 'Military School' },
        { Stage: 3, Name: 'Police Academy' }
      ],
      Count: 2
    };

    expect(matchesBackgroundRequirement(requirement, {
      1: 'Wanderers',
      2: 'Military School'
    })).toBe(true);
    expect(matchesBackgroundRequirement(requirement, {
      1: 'Nobility',
      2: 'Preparatory School',
      3: 'Other'
    })).toBe(false);
  });

  it('matches selected background history and education fields', () => {
    expect(matchesBackgroundRequirement(
      { Stage: 3, Name: 'University' },
      { 3: [] }
    )).toBe(false);
    expect(matchesBackgroundRequirement(
      { Stage: 3, Name: 'University' },
      { 3: ['University', 'Officer Candidate School'] }
    )).toBe(true);
    expect(matchesBackgroundRequirement(
      { Field: 'Police Officer' },
      {},
      [{ Level: EducationType.Basic, Name: 'Police Officer' }]
    )).toBe(true);
    expect(matchesBackgroundRequirement(
      { Field: { Level: EducationType.Advanced, Count: 2 } },
      {},
      [
        { Level: EducationType.Advanced, Name: 'Analysis' },
        { Level: EducationType.Basic, Name: 'Police Officer' }
      ]
    )).toBe(false);
  });
});
