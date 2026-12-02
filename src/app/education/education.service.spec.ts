import { TestBed } from '@angular/core/testing';

import { EducationService } from './education.service';
import { Education, EducationCategory, EducationType, EduInfo } from './education';
import { FieldService } from './field.service';
import { SkillField } from './field';
import { Attribute, Book, Eternal, Skill, Statistic, Trait } from '../utils/common';

import { beforeEach, describe, expect, it } from 'vitest';

describe('EducationService', () => {
  let service: EducationService;
  let availableFields: SkillField[];
  let requestedYears: number[];
  let education: Education;

  const basicField: SkillField = {
    Name: 'Basic field',
    Skills: [{ Kind: Statistic.Skill, Skill: Skill.Acting }]
  };
  const advancedField: SkillField = {
    Name: 'Advanced field',
    Skills: [{ Kind: Statistic.Skill, Skill: Skill.Computers }]
  };
  const specialField: SkillField = {
    Name: 'Special field',
    Skills: [{ Kind: Statistic.Skill, Skill: Skill.Archery }]
  };

  beforeEach(() => {
    availableFields = [basicField, advancedField, specialField];
    requestedYears = [];
    TestBed.configureTestingModule({
      providers: [{
        provide: FieldService,
        useValue: {
          At: (year: number) => {
            requestedYears.push(year);
            return availableFields;
          }
        }
      }]
    });
    service = TestBed.inject(EducationService);
    const info: EduInfo = {
      Name: 'Test education',
      Category: EducationCategory.Civilian,
      Cost: 250,
      Experience: [{ Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 10 }],
      Citation: { Book: Book.ATimeOfWar, Page: 12 },
      [EducationType.Basic]: { Duration: 1, Options: [{ Name: basicField.Name }, { Name: 'Missing field' }] },
      [EducationType.Advanced]: { Duration: 2, Options: [{ Name: advancedField.Name }] },
      [EducationType.Special]: { Duration: 3, Options: [{ Name: specialField.Name }] }
    };
    education = new Education(2400, info);
    service.Educations = [education];
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('returns no education before its founding year and includes it from that year', () => {
    expect(service.At(2399)).toEqual([]);
    expect(service.At(2400)).toHaveLength(1);
  });

  it('resolves fields by level and preserves education metadata and durations', () => {
    const [result] = service.At(2400);

    expect(result).toMatchObject({
      Name: 'Test education',
      Category: EducationCategory.Civilian,
      Cost: 250,
      Experience: [{ Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 10 }],
      Citation: { Book: Book.ATimeOfWar, Page: 12 }
    });
    expect(result[EducationType.Basic]).toEqual({ Duration: 1, Options: [basicField] });
    expect(result[EducationType.Advanced]).toEqual({ Duration: 2, Options: [advancedField] });
    expect(result[EducationType.Special]).toEqual({ Duration: 3, Options: [specialField] });
  });

  it('uses fields available for the requested year', () => {
    const earlierField: SkillField = {
      Name: basicField.Name,
      Skills: [{ Kind: Statistic.Skill, Skill: Skill.Acting }]
    };
    const laterField: SkillField = {
      Name: basicField.Name,
      Skills: [{ Kind: Statistic.Skill, Skill: Skill.Administration }]
    };
    availableFields = [earlierField];
    const earlier = service.At(2400)[0];

    availableFields = [laterField];
    const later = service.At(2401)[0];

    expect(earlier[EducationType.Basic]?.Options).toEqual([earlierField]);
    expect(later[EducationType.Basic]?.Options).toEqual([laterField]);
    expect(requestedYears).toEqual([2400, 2401]);
  });

  it('returns an empty list when there are no education timelines', () => {
    service.Educations = [];

    expect(service.At(3055)).toEqual([]);
  });

  it('records Stage 3 school categories and the corrected rule data', () => {
    const schools = new EducationService(new FieldService()).At(3050);
    const university = schools.find(school => school.Name === 'University');
    const solarisInternship = schools.find(school => school.Name === 'Solaris Internship');
    const officerCandidateSchool = schools.find(school => school.Name === 'Officer Candidate School');

    expect(university?.Category).toBe(EducationCategory.Civilian);
    expect(university?.[EducationType.Advanced]?.Options.map(field => field.Name))
      .toContain('Anthropologist');
    expect(university?.Experience.find(experience =>
      'Kind' in experience &&
      experience.Kind === Statistic.Attribute &&
      experience.Attribute === Attribute.Willpower &&
      'If' in experience
    )?.Quantity).toBe(100);
    expect(university?.Experience.find(experience =>
      'Kind' in experience &&
      experience.Kind === Statistic.Trait &&
      experience.Trait === Trait.Wealth &&
      'If' in experience
    )?.Quantity).toBe(-100);
    expect(solarisInternship?.Prereq).toEqual({
      And: [
        { Residence: 'Solaris VII' },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Op: '>=', Level: 2 }
      ]
    });
    expect(officerCandidateSchool?.Category).toBe(EducationCategory.Officer);
    expect(officerCandidateSchool?.[EducationType.Basic]?.Duration).toBe(1);
    expect(officerCandidateSchool?.[EducationType.Basic]?.Options.map(field => field.Name))
      .toContain('Officer Training');
  });

});
