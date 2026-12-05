import { TestBed } from '@angular/core/testing';

import { FieldService } from './field.service';
import { Field, SkillField } from './field';
import { Attribute, Book, Communications, Driving, MedTech, Piloting, Skill, Statistic, Surgery, ThrownWeapons } from '../utils/common';

import { beforeEach, describe, expect, it } from 'vitest';

describe('FieldService', () => {
  let service: FieldService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FieldService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('filters fields by founding year and converts calendar years correctly', () => {
    service.Fields = [
      new Field(2398, { Name: 'Existing field', Skills: [] }),
      new Field(2400, { Name: 'Later field', Skills: [] })
    ];

    expect(service.At(2399).map(field => field.Name)).toEqual(['Existing field']);
    expect(service.At(2400).map(field => field.Name)).toEqual(['Existing field', 'Later field']);
  });

  it('preserves field skills, prerequisites, and citations', () => {
    const field: SkillField = {
      Name: 'Pilot',
      Skills: [{ Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Mech }],
      Prereq: { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op: '>=', Level: 3 },
      Citation: { Book: Book.ATimeOfWar, Page: 70 }
    };
    service.Fields = [new Field(2398, field)];

    expect(service.At(2400)).toEqual([field]);
  });

  it('returns an empty list when there are no fields', () => {
    service.Fields = [];

    expect(service.At(3055)).toEqual([]);
  });

  it('returns stable results when years are queried out of order', () => {
    service.Fields = [
      new Field(2398, { Name: 'Early field', Skills: [] }),
      new Field(2400, { Name: 'Later field', Skills: [] })
    ];

    const afterLaterFounding = service.At(2400);
    const beforeLaterFounding = service.At(2399);
    const repeatedAfterLaterFounding = service.At(2400);

    expect(beforeLaterFounding.map(field => field.Name)).toEqual(['Early field']);
    expect(repeatedAfterLaterFounding).toEqual(afterLaterFounding);
  });

  it('lets the Police Tactical Officer field choose a Thrown Weapons specialization', () => {
    const field = service.At(3050).find(option => option.Name === 'Police Tactical Officer');

    expect(field?.Skills).toContainEqual({
      Pick: {
        Count: 1,
        Options: [
          { Kind: Statistic.Skill, Skill: Skill.ThrownWeapons, Subskill: ThrownWeapons.Blades },
          { Kind: Statistic.Skill, Skill: Skill.ThrownWeapons, Subskill: ThrownWeapons.Blunt },
          { Kind: Statistic.Skill, Skill: Skill.ThrownWeapons, Subskill: ThrownWeapons.Spear }
        ]
      }
    });
  });

  it('matches Civilian field names and attribute requirements to the rules', () => {
    const fields = new Map(service.At(3050).map(field => [field.Name, field]));

    expect(fields.has('Anthropologist')).toBe(true);
    expect(fields.get('General Studies')?.Prereq).toEqual({
      And: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op: '>=', Level: 3 },
        { Or: [
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: '*', Op: '>=', Level: 1 },
          { Kind: Statistic.Skill, Skill: Skill.Computers, Op: '>=', Level: 1 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Op: '>=', Level: 1 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Op: '>=', Level: 1 },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Op: '>=', Level: 1 }
        ] }
      ]
    });
    expect(fields.get('Journalist')?.Prereq).toEqual({
      And: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op: '>=', Level: 3 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Op: '>=', Level: 4 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 4 }
      ]
    });
    expect(fields.get('Manager')?.Prereq).toEqual({
      And: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op: '>=', Level: 5 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Op: '>=', Level: 5 }
      ]
    });
    expect(fields.get('Pilot - Aircraft (Civilian)')?.Prereq).toEqual({
      And: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op: '>=', Level: 3 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 3 }
      ]
    });
  });

  it('matches the civilian skill options to the rules', () => {
    const fields = new Map(service.At(3050).map(field => [field.Name, field]));

    expect(fields.get('HPG Technician')?.Skills).toContainEqual({
      Kind: Statistic.Skill,
      Skill: Skill.Communications,
      Subskill: Communications.HyperpuseGenerator
    });
    expect(fields.get('Doctor')?.Skills).toContainEqual({
      Or: [
        { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General },
        { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.Veterinary }
      ]
    });
    expect(fields.get('Doctor')?.Skills).toContainEqual({
      Or: [
        { Kind: Statistic.Skill, Skill: Skill.Surgery, Subskill: Surgery.General },
        { Kind: Statistic.Skill, Skill: Skill.Surgery, Subskill: Surgery.Veterinary }
      ]
    });
    expect(fields.get('Planetary Surveyor')?.Skills).toContainEqual({
      Or: [
        { Kind: Statistic.Skill, Skill: Skill.Driving, Subskill: Driving.Ground },
        { Kind: Statistic.Skill, Skill: Skill.Driving, Subskill: Driving.Rail },
        { Kind: Statistic.Skill, Skill: Skill.Driving, Subskill: Driving.Sea }
      ]
    });
    expect(fields.get('Technician - Civilian')?.Skills).not.toContainEqual({
      Kind: Statistic.Skill,
      Skill: Skill.ZeroGOperations
    });
  });
});
