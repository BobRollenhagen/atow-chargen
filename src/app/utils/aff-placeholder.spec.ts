import { describe, expect, it } from 'vitest';
import { Experience, OpenSubskillSkills, Requirement, Skill, Statistic } from './common';
import {
  resolveAffExperiencePlaceholder,
  resolveAffReq
} from './aff-placeholder';

describe('aff placeholder resolution', () => {
  it('replaces skill subselections in nested experience and req data without mutating input', () => {
    const experience: Experience = {
      Set: {
        Options: [
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!' },
          { Kind: Statistic.Skill, Skill: Skill.Acting, Speciality: '!' }
        ]
      },
      Quantity: 10,
      If: {
        And: [
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Op: '>=', Level: 1 }
        ]
      }
    };
    const req: Requirement = {
      Or: [
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Op: '>=', Level: 1 },
        { Kind: Statistic.Skill, Skill: Skill.Acting, Speciality: '!', Op: '>=', Level: 1 }
      ]
    };

    const resolvedExperience = resolveAffExperiencePlaceholder(experience, 'Capellan');
    const resolvedReq = resolveAffReq(req, 'Capellan');

    expect(resolvedExperience).toEqual({
      Set: {
        Options: [
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: 'Capellan' },
          { Kind: Statistic.Skill, Skill: Skill.Acting, Speciality: 'Capellan' }
        ]
      },
      Quantity: 10,
      If: {
        And: [
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: 'Capellan', Op: '>=', Level: 1 }
        ]
      }
    });
    expect(resolvedReq).toEqual({
      Or: [
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: 'Capellan', Op: '>=', Level: 1 },
        { Kind: Statistic.Skill, Skill: Skill.Acting, Speciality: 'Capellan', Op: '>=', Level: 1 }
      ]
    });
    if ('Set' in experience) {
      expect(experience.Set.Options[0]).toMatchObject({ Subskill: '!' });
    }
    if ('Or' in req) {
      expect(req.Or[0]).toMatchObject({ Subskill: '!' });
    }
  });

  it('uses the current aff for language skill placeholders', () => {
    const experience: Experience = {
      Kind: Statistic.Skill,
      Skill: Skill.Language,
      Subskill: '!',
      Quantity: 10
    };

    expect(resolveAffExperiencePlaceholder(experience, 'Capellan'))
      .toMatchObject({ Subskill: 'Capellan' });
  });

  it('fills the placeholder for every skill with free-text sub-skills, including Science', () => {
    for (const skill of OpenSubskillSkills) {
      const experience = {
        Kind: Statistic.Skill,
        Skill: skill,
        Subskill: '!',
        Quantity: 10
      } as Experience;

      expect(resolveAffExperiencePlaceholder(experience, 'Affiliation Subskill'))
        .toMatchObject({ Subskill: 'Affiliation Subskill' });
    }
  });
});
