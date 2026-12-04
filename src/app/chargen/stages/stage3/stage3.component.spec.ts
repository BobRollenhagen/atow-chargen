import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReplaySubject } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';

import { Stage3Component } from './stage3.component';
import { AppModule } from '../../../app.module';
import { AffiliationInfo } from '../../../affiliation/affiliation';
import { EducationCategory, EducationType } from '../../../education/education';
import { EducationInfo, EducationService } from '../../../education/education.service';
import { SkillField } from '../../../education/field';
import { RngService } from '../../../utils/rng.service';
import { Archtype, Attribute, Book, Eternal, Experience, Requirement, Skill, Statistic, Trait } from '../../../utils/common';

describe('Stage3Component', () => {
  let component: Stage3Component;
  let fixture: ComponentFixture<Stage3Component>;
  let startingYear: ReplaySubject<Eternal>;
  let endingYear: ReplaySubject<Eternal>;
  let language: ReplaySubject<Experience & { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: string }>;
  let affiliation: AffiliationInfo;
  let education: EducationInfo;
  let basicField: SkillField;
  let secondBasicField: SkillField;
  let advancedField: SkillField;
  let specialField: SkillField;

  const select = (selector: string, index: number) => {
    const element = fixture.nativeElement.querySelector(selector) as HTMLSelectElement;
    element.selectedIndex = index;
    element.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };

  const selectBackground = () => select('#bkg', 1);
  const selectBasicField = () => select('#field-0', 1);

  beforeEach(() => {
    const citation = { Book: Book.ATimeOfWar, Page: 1 as const };
    const backgroundReq: Requirement = {
      Kind: Statistic.Attribute,
      Attribute: Attribute.Strength,
      Op: '>=',
      Level: 3
    };
    const fieldReq: Requirement = {
      Kind: Statistic.Skill,
      Skill: Skill.Acting,
      Op: '>=',
      Level: 1
    };
    basicField = {
      Name: 'Basic field A',
      Prereq: fieldReq,
      Skills: [{ Kind: Statistic.Skill, Skill: Skill.Acting }]
    };
    secondBasicField = {
      Name: 'Basic field B',
      Skills: [{ Kind: Statistic.Skill, Skill: Skill.Artillery }]
    };
    advancedField = {
      Name: 'Advanced field',
      Skills: [{ Kind: Statistic.Skill, Skill: Skill.Administration }]
    };
    specialField = {
      Name: 'Special field',
      Skills: [{ Kind: Statistic.Skill, Skill: Skill.Archery }]
    };
    startingYear = new ReplaySubject<Eternal>(1);
    startingYear.next(3050 as Eternal);
    endingYear = new ReplaySubject<Eternal>(1);
    endingYear.next(3060 as Eternal);
    language = new ReplaySubject(1);
    affiliation = {
      Name: 'Starting affiliation',
      Cost: 0,
      Experience: [{ Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: 15 }],
      PrimaryLanguage: { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: 'English' },
      SecondaryLanguages: [],
      Protocol: { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: 'Starting protocol' },
      Citation: citation
    };
    education = {
      Name: 'Test education',
      Category: EducationCategory.Civilian,
      Cost: 100,
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 10 },
        { Pick: { Count: 2, Options: [{ Kind: Statistic.Attribute, Attribute: Attribute.Body }] }, Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: 20 }
      ],
      Prereq: backgroundReq,
      Citation: citation,
      [EducationType.Basic]: { Duration: 2, Options: [basicField, secondBasicField] },
      [EducationType.Advanced]: { Duration: 3, Options: [advancedField] },
      [EducationType.Special]: { Duration: 1, Options: [specialField] }
    };

    TestBed.configureTestingModule({
      imports: [AppModule],
      declarations: [Stage3Component],
      providers: [
        { provide: EducationService, useValue: { At: () => [education] } },
        { provide: RngService, useValue: { Roll: () => 3 } }
      ]
    });
    fixture = TestBed.createComponent(Stage3Component);
    component = fixture.componentInstance;
    component.startingYear = startingYear;
    component.endingYear = endingYear;
    component.archtype = Archtype.Academic;
    component.affiliation = affiliation;
    component.birthYear = 3030 as Eternal;
    component.language = language;
    fixture.detectChanges();
  });

  it('creates and loads education backgrounds for the initialized starting year', () => {
    expect(component).toBeTruthy();
    expect(component.currentStartingYear).toBe(3050);
    expect(component.currentEndingYear).toBe(3060);
    expect(component.backgrounds).toEqual([education]);
  });

  it('preserves the selected background and fields when the starting year refreshes their data', () => {
    const refreshedField = { ...basicField };
    const refreshedEducation = {
      ...education,
      [EducationType.Basic]: {
        Duration: 2,
        Options: [refreshedField, secondBasicField]
      }
    };
    component.educationService.At = () => [refreshedEducation];
    let emittedBackground: EducationInfo | undefined;
    component.backgroundChanged.subscribe(background => emittedBackground = background);

    selectBackground();
    selectBasicField();
    startingYear.next(3051 as Eternal);
    fixture.detectChanges();

    expect(component.currentBackground).toBe(refreshedEducation);
    expect(component.fieldSelections[0].field).toBe(refreshedField);
    expect((fixture.nativeElement.querySelector('#bkg') as HTMLSelectElement).selectedIndex).toBe(1);
    expect((fixture.nativeElement.querySelector('#field-0') as HTMLSelectElement).selectedIndex).toBe(1);
    expect(emittedBackground).toBe(refreshedEducation);
  });

  it('filters education backgrounds and fields by the current aff', () => {
    const clanField: SkillField = {
      Name: 'Clan field',
      Prereq: { IsClanner: true },
      Skills: [{ Kind: Statistic.Skill, Skill: Skill.Administration }]
    };
    education[EducationType.Basic]?.Options.push(clanField);

    selectBackground();
    expect(component.EducationFields[EducationType.Basic]).not.toContain(clanField);

    affiliation.IsClanner = true;
    expect(component.EducationFields[EducationType.Basic]).toContain(clanField);

    education.Prereq = { IsClanner: true };
    expect(component.backgrounds).toEqual([education]);

    affiliation.IsClanner = false;
    expect(component.backgrounds).toEqual([]);
  });

  it('excludes previously used school categories but not Officer Training', () => {
    component.previousEducation = [{ ...education, Name: 'Earlier civilian school' }];
    expect(component.backgrounds).toEqual([]);

    education.Category = EducationCategory.Officer;
    expect(component.backgrounds).toEqual([education]);

    component.previousEducation = [{ ...education, Name: 'Earlier officer school' }];
    expect(component.backgrounds).toEqual([education]);
    component.previousEducation = [{ ...education }];
    expect(component.backgrounds).toEqual([]);
  });

  it('keeps unmet numeric prerequisites informational and reports them', () => {
    let changedEducation: EducationInfo | undefined;
    component.backgroundChanged.subscribe(value => changedEducation = value);
    expect(fixture.nativeElement.textContent).toContain('Select an education background');
    selectBackground();

    expect(component.currentBackground).toBe(education);
    expect(component.stageEndYear).toBe(3052);
    expect(component.stageCompletionAge).toBe(22);
    expect(Array.from(
      fixture.nativeElement.querySelectorAll('.stage-timeline p'),
      (paragraph: Element) => paragraph.textContent?.trim()
    )).toEqual([
      'Start year: 3050 - End year: 3052',
      'Age at completion: 22'
    ]);
    expect(fixture.nativeElement.textContent).not.toContain('Select an education background');
    expect(component.subtotal).toBe(55);
    expect(changedEducation).toBe(education);
    expect(component.Reqs).toEqual([education.Prereq]);
  });

  it('awards conditional education experience based on earlier backgrounds', () => {
    const bonus = { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 100 } satisfies Experience;
    education.Experience.push({
      ...bonus,
      If: { Not: { Or: [
        { Stage: 2, Name: 'Preparatory School' },
        { Stage: 1, Name: 'Nobility' }
      ] } }
    });
    selectBackground();

    expect(component.experience).toContainEqual(bonus);
    expect(component.subtotal).toBe(155);

    component.selectedBackgrounds = { 2: ['Preparatory School'] };
    fixture.detectChanges();

    expect(component.experience).not.toContainEqual(bonus);
    expect(component.subtotal).toBe(55);
  });

  it('allocates 30 experience per selected field skill and reports its prerequisite first', () => {
    selectBackground();
    selectBasicField();
    const selection = component.fieldSelections[0];

    expect(component.fieldExperience(selection)).toEqual([
      { Kind: Statistic.Skill, Skill: Skill.Acting, Quantity: 30 }
    ]);
    expect(component.Reqs).toEqual([education.Prereq, basicField.Prereq]);
    expect(component.selectedFieldReq(selection)).toEqual(basicField.Prereq);
    expect(component.fieldAlreadySelected(basicField, selection)).toBe(false);
    expect(component.fieldAlreadySelected(basicField, { type: EducationType.Basic })).toBe(true);

    const requirementElements = fixture.nativeElement.querySelectorAll('.requirement-display:not(.nested)') as NodeListOf<HTMLElement>;
    const experienceElements = fixture.nativeElement.querySelectorAll('app-exp') as NodeListOf<HTMLElement>;
    expect(requirementElements).toHaveLength(2);
    expect(requirementElements[1].compareDocumentPosition(experienceElements[1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('resolves Protocol and Streetwise field placeholders to the affiliation protocol', () => {
    const field: SkillField = {
      Name: 'Affiliation skills',
      Skills: [
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!' },
        { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!' }
      ]
    };
    education[EducationType.Basic]!.Options = [field];

    selectBackground();
    selectBasicField();

    expect(component.fieldExperience(component.fieldSelections[0])).toEqual([
      { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: 'Starting protocol', Quantity: 30 },
      { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: 'Starting protocol', Quantity: 30 }
    ]);
    expect(field.Skills).toEqual([
      { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!' },
      { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!' }
    ]);
  });

  it('allows Advanced and then Special fields, includes third-field XP, and counts all field durations', () => {
    selectBackground();
    expect(component.affYear).toBe(3052);
    expect(component.canAddField(EducationType.Special)).toBe(false);

    selectBasicField();
    expect(component.canAddField(EducationType.Advanced)).toBe(true);
    component.addField(EducationType.Advanced);
    fixture.detectChanges();
    select('#field-1', 1);

    expect(component.affYear).toBe(3055);
    expect(component.canAddField(EducationType.Special)).toBe(true);
    component.addField(EducationType.Special);
    fixture.detectChanges();
    select('#field-2', 1);

    expect(component.fieldSelections).toHaveLength(3);
    expect(component.affYear).toBe(3056);
    expect(component.experience).toContainEqual({
      Kind: Statistic.Skill,
      Skill: Skill.Archery,
      Quantity: 30
    });
  });

  it('allows a school that fits but disables an advanced field that would exceed the ending year', () => {
    endingYear.next(3053 as Eternal);
    fixture.detectChanges();

    const schoolOption = fixture.nativeElement.querySelector('#bkg option.opt') as HTMLOptionElement;
    expect(schoolOption.disabled).toBe(false);

    selectBackground();
    selectBasicField();

    expect(component.canAddField(EducationType.Advanced)).toBe(false);
    const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    const advancedButton = buttons.find(button => button.textContent?.includes('Add Advanced Field'));
    expect(advancedButton).toBeDefined();
    expect(advancedButton?.disabled).toBe(true);
  });

  it('disables field choices and completion if the ending year moves before the selected fields finish', () => {
    selectBackground();
    selectBasicField();
    component.addField(EducationType.Advanced);
    fixture.detectChanges();
    select('#field-1', 1);
    expect(component.affYear).toBe(3055);

    endingYear.next(3054 as Eternal);
    fixture.detectChanges();

    expect(component.selectedFieldsComplete).toBe(false);
    const advancedFieldOption = fixture.nativeElement.querySelector('#field-1 option:not([hidden])') as HTMLOptionElement;
    expect(advancedFieldOption.disabled).toBe(true);
  });

  it('resolves subselection placeholders to the current aff', () => {
    selectBackground();

    expect(component.fixedBackgroundExperience).toContainEqual({
      Kind: Statistic.Skill,
      Skill: Skill.Protocol,
      Subskill: 'Starting protocol',
      Quantity: 15
    });
    expect(component.fixedBackgroundExperience).toContainEqual({
      Kind: Statistic.Skill,
      Skill: Skill.Language,
      Subskill: 'Starting protocol',
      Quantity: 20
    });

    language.next({
      Kind: Statistic.Skill,
      Skill: Skill.Language,
      Subskill: 'Russian',
      Quantity: 20
    });
    fixture.detectChanges();

    expect(component.fixedBackgroundExperience).toContainEqual({
      Kind: Statistic.Skill,
      Skill: Skill.Language,
      Subskill: 'Starting protocol',
      Quantity: 20
    });
  });

  it('requires all selected fields, the life event, and a new affiliation when enabled', () => {
    selectBackground();
    selectBasicField();
    component.exp = { isComplete: true, experience: [] } as never;
    component.rle = { isComplete: true, experience: [] } as never;

    expect(component.isComplete).toBe(true);

    component.changeAffState = 'on';
    component.newaff = { isComplete: false } as never;
    expect(component.isComplete).toBe(false);

    component.newaff = { isComplete: true } as never;
    expect(component.isComplete).toBe(true);
  });
});
