import { beforeEach, describe, expect, it } from 'vitest';
import { EducationType } from '../education/education';
import { Attribute, Requirement, Skill, Statistic, Trait } from './common';
import { ReqPipe } from './requirement.pipe';

describe('ReqPipe', () => {
  let pipe: ReqPipe;

  beforeEach(() => {
    pipe = new ReqPipe();
  });

  it('formats stat and grouped requirements', () => {
    const requirement: Requirement = {
      And: [
        { Not: { Stage: 1, Name: 'Fugitives' } },
        { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op: '>=', Level: 4 },
        { Kind: Statistic.Skill, Skill: Skill.Leadership, Op: '>=', Exp: 150 }
      ]
    };

    expect(pipe.transform(requirement)).toBe(
      'All of:\n  Not:\n    Stage 1: Fugitives\n  Strength >= 4\n  Leadership >= 150 XP'
    );
  });

  it('formats alternatives with indentation', () => {
    expect(pipe.transform({
      Or: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op: '>=', Level: 4 },
        { Kind: Statistic.Skill, Skill: Skill.Leadership, Op: '>=', Exp: 150 }
      ]
    })).toBe('One of:\n  Strength >= 4\n  Leadership >= 150 XP');
  });

  it('formats counted alternatives as n-of or all-of groups', () => {
    const options = [
      { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op: '>=', Level: 4 },
      { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op: '>=', Level: 3 },
      { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 2 }
    ] as const;

    expect(pipe.transform({ Or: [...options], Count: 2 })).toBe(
      '2 of:\n  Strength >= 4\n  Body >= 3\n  Reflexes >= 2'
    );
    expect(pipe.transform({ Or: [...options.slice(0, 2)], Count: 2 })).toBe(
      'All of:\n  Strength >= 4\n  Body >= 3'
    );
  });

  it('formats conditional requirements', () => {
    expect(pipe.transform({
      If: [{ Stage: 1, Name: 'Nobility' }],
      Then: [{
        Or: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Op: '>=', Exp: 300 },
          { Kind: Statistic.Trait, Trait: Trait.Connections, Op: '>=', Exp: 300 }
        ]
      }]
    })).toBe('If Stage 1: Nobility, then One of:\n  Edge >= 300 XP\n  Connections >= 300 XP');
  });

  it('separates stat labels from their operators and values', () => {
    const requirement: Requirement = {
      Kind: Statistic.Skill, Skill: Skill.Leadership, Op: '>=', Exp: 150
    };

    expect(pipe.transform(requirement, 'label')).toBe('Leadership');
    expect(pipe.transform(requirement, 'operator')).toBe('>= 150 XP');
  });

  it('formats education, affiliation, and affiliation-type requirements', () => {
    expect(pipe.transform({ Field: { Level: EducationType.Advanced, Count: 2 } }))
      .toBe('Advanced field (count 2)');
    expect(pipe.transform({ Affiliation: 'Federated Suns' })).toBe('Affiliation: Federated Suns');
    expect(pipe.transform({ Residence: 'Solaris VII' })).toBe('Resident of Solaris VII');
    expect(pipe.transform({ IsClanner: false })).toBe('Requires a non-Clan affiliation');
    expect(pipe.transform({ IsInner: true })).toBe('Requires an Inner Sphere affiliation');
    expect(pipe.transform({ IsPerifphery: true })).toBe('Requires a Periphery affiliation');
  });
});
