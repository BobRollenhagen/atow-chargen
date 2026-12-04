import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Stage4Component } from './stage4.component';
import { AppModule } from '../../../app.module';
import { ReplaySubject } from 'rxjs';
import { AffiliationInfo } from '../../../affiliation/affiliation';
import { AffiliationsService } from '../../../affiliation/affiliations.service';
import { BackgroundInfo, BackgroundOption } from '../../../background/background';
import { BackgroundsService } from '../../../background/backgrounds.service';
import { RngService } from '../../../utils/rng.service';
import { Archtype, Attribute, Book, Eternal, Experience, Skill, Statistic, Tactics, Trait } from '../../../utils/common';
import { EducationType } from '../../../education/education';

import { beforeEach, describe, expect, it } from 'vitest';

describe('Stage4Component', () => {
  let component: Stage4Component;
  let fixture: ComponentFixture<Stage4Component>;
  let startingYear: ReplaySubject<Eternal>;
  let endingYear: ReplaySubject<Eternal>;
  let language: ReplaySubject<Experience & { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: string }>;
  let affiliation: AffiliationInfo;
  let background: BackgroundInfo;
  let alternateBackground: BackgroundInfo;
  let clanBackground: BackgroundInfo;

  const select = (selector: string, index: number) => {
    const element = fixture.nativeElement.querySelector(selector) as HTMLSelectElement;
    element.selectedIndex = index;
    element.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };

  const selectBackground = (index = 1) => select('#bkg', index);

  beforeEach(() => {
    const citation = { Book: Book.ATimeOfWar, Page: 1 as const };
    const optionalExperience: Experience[] = [
      { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: 8 },
      { Kind: Statistic.Skill, Skill: Skill.Acting, Quantity: 10 },
      { Pick: { Count: 2, Options: [{ Kind: Statistic.Trait, Trait: Trait.Fit }] }, Quantity: 3 }
    ];
    const options: BackgroundOption[] = [
      { Name: 'Option A', Experience: optionalExperience, Citation: citation },
      { Name: 'Option B', Experience: [{ Kind: Statistic.Trait, Trait: Trait.Fit, Quantity: 6 }], Citation: citation }
    ];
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
    background = {
      Name: 'Test background',
      Cost: 100,
      Duration: 4,
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 10 },
        { Pick: { Count: 2, Options: [{ Kind: Statistic.Attribute, Attribute: Attribute.Body }] }, Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: 20 }
      ],
      Options: options,
      Citation: citation
    };
    alternateBackground = {
      Name: 'Alternate background',
      Cost: 80,
      Duration: 2,
      Experience: [{ Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 5 }],
      Options: [{ Name: 'Only option', Experience: [], Citation: citation }],
      Citation: citation
    };
    clanBackground = { ...alternateBackground, Name: 'Clan background', Prereq: { IsClanner: true } };

    TestBed.configureTestingModule({
      imports: [AppModule],
      declarations: [Stage4Component],
      providers: [
        {
          provide: BackgroundsService,
          useValue: { At: (_year: number, stage: number) => stage === 4 ? [background, alternateBackground, clanBackground] : [] }
        },
        { provide: RngService, useValue: { Roll: () => 3 } }
      ]
    });
    fixture = TestBed.createComponent(Stage4Component);
    component = fixture.componentInstance;
    component.startingYear = startingYear;
    component.endingYear = endingYear;
    component.archtype = Archtype.Academic;
    component.affiliation = affiliation;
    component.birthYear = 3030 as Eternal;
    component.language = language;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads stage 4 backgrounds for the initialized year', () => {
    expect(component.currentStartingYear).toBe(3050);
    expect(component.currentEndingYear).toBe(3060);
    expect(component.backgrounds).toEqual([background, alternateBackground]);
  });

  it('uses supplied backgrounds and an explicit completion year when requested', () => {
    let emittedYear: Eternal | undefined;
    component.affYearChanged.subscribe(year => emittedYear = year);
    component.availableBackgrounds = [alternateBackground];
    component.affYearOverride = 3058 as Eternal;

    expect(component.backgrounds).toEqual([alternateBackground]);
    expect(component.affYear).toBe(3058);
    expect(emittedYear).toBe(3058);
  });

  it('filters backgrounds and branches by the character affiliation', () => {
    background.Options?.push({
      Name: 'Clan branch',
      Prereq: { IsClanner: true },
      Experience: [],
      Citation: { Book: Book.ATimeOfWar, Page: 1 }
    });
    selectBackground();

    expect(component.backgrounds.map(option => option.Name)).toEqual([
      'Test background',
      'Alternate background'
    ]);
    expect(component.currentBackgroundOptions.map(option => option.Name)).toEqual(['Option A', 'Option B']);

    affiliation.IsClanner = true;

    expect(component.backgrounds.map(option => option.Name)).toEqual([
      'Test background',
      'Alternate background',
      'Clan background'
    ]);
    expect(component.currentBackgroundOptions.map(option => option.Name)).toEqual([
      'Option A',
      'Option B',
      'Clan branch'
    ]);
  });

  it('filters regional branches using Inner Sphere and Periphery affiliation flags', () => {
    background.Options?.push(
      {
        Name: 'Inner Sphere branch',
        Prereq: { IsInner: true },
        Experience: [],
        Citation: { Book: Book.ATimeOfWar, Page: 1 }
      },
      {
        Name: 'Periphery branch',
        Prereq: { IsPerifphery: true },
        Experience: [],
        Citation: { Book: Book.ATimeOfWar, Page: 1 }
      }
    );
    selectBackground();
    affiliation.IsInner = true;
    affiliation.IsPeriphery = false;

    expect(component.currentBackgroundOptions.map(option => option.Name)).toEqual([
      'Option A',
      'Option B',
      'Inner Sphere branch'
    ]);

    affiliation.IsInner = false;
    affiliation.IsPeriphery = true;

    expect(component.currentBackgroundOptions.map(option => option.Name)).toEqual([
      'Option A',
      'Option B',
      'Periphery branch'
    ]);
  });

  it('filters backgrounds by earlier stage modules and education fields', () => {
    const universityBackground: BackgroundInfo = {
      ...alternateBackground,
      Name: 'University prerequisite',
      Prereq: { Stage: 3, Name: 'University' }
    };
    const policeBackground: BackgroundInfo = {
      ...alternateBackground,
      Name: 'Police field prerequisite',
      Prereq: { Field: 'Police Officer' }
    };
    component.availableBackgrounds = [background, universityBackground, policeBackground];
    component.selectedBackgrounds = { 1: ['Slave'], 2: ['Farm'], 3: [], 4: [] };
    component.selectedFields = [];

    expect(component.backgrounds.map(option => option.Name)).toEqual(['Test background']);

    component.selectedBackgrounds = {
      1: ['Slave'],
      2: ['Farm'],
      3: ['University'],
      4: []
    };
    component.selectedFields = [{ Level: EducationType.Basic, Name: 'Police Officer' }];

    expect(component.backgrounds.map(option => option.Name)).toEqual([
      'Test background',
      'University prerequisite',
      'Police field prerequisite'
    ]);
  });

  it('updates the selected background, subtotal, and backgroundChanged output', () => {
    let changedBackground: BackgroundInfo | undefined;
    component.backgroundChanged.subscribe(value => changedBackground = value);
    expect(fixture.nativeElement.textContent).toContain('Select a background for your character');

    selectBackground();

    expect(component.currentBackground).toBe(background);
    expect(component.stageEndYear).toBe(3054);
    expect(component.stageCompletionAge).toBe(24);
    expect(Array.from(
      fixture.nativeElement.querySelectorAll('.stage-timeline p'),
      (paragraph: Element) => paragraph.textContent?.trim()
    )).toEqual([
      'Start year: 3050 - End year: 3054',
      'Age at completion: 24'
    ]);
    expect(fixture.nativeElement.textContent).not.toContain('Select a background for your character');
    expect(component.subtotal).toBe(55);
    expect(changedBackground).toBe(background);
  });

  it('keeps Covert Operations awards from the affiliation at background selection', () => {
    const affiliations = TestBed.inject(AffiliationsService).At(3050);
    const covertOperations = new BackgroundsService().At(3050, 4)
      .find(option => option.Name === 'Covert Operations')!;
    const capellan = affiliations.find(option => option.Protocol.Subskill === 'Capellan')!;
    const draconis = affiliations.find(option => option.Name === 'Draconis Combine')!;
    const dexterity = { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Quantity: 25 };
    const compulsion = {
      Kind: Statistic.Trait,
      Trait: Trait.Compulsion,
      Trigger: 'Loyalty to House Kurita',
      Quantity: -50
    };

    component.availableBackgrounds = [covertOperations, alternateBackground];
    component.selectedBackgrounds = { 3: ['Military Academy'], 4: [] };
    component.affiliation = capellan;
    fixture.detectChanges();
    selectBackground();

    const fixedLabels = () => Array.from(
      fixture.nativeElement.querySelectorAll('app-exp > ul > li > .river-exp-row > .river-exp-label'),
      (label: Element) => label.textContent?.trim()
    );
    expect(fixedLabels()).toContain('Dexterity');
    expect(fixture.nativeElement.textContent).not.toContain('Loyalty to House Kurita');
    expect(component.exp!.orChoices.length).toBe(1);
    expect(component.experience).toContainEqual(dexterity);
    expect(component.subtotal).toBe(885);

    const selectChoice = (index: number) => {
      const choices = fixture.nativeElement.querySelectorAll('app-or-exp.river-exp-list-entry select');
      const choice = choices[index] as HTMLSelectElement;
      choice.selectedIndex = 1;
      choice.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };
    const capellanTactics = {
      Kind: Statistic.Skill,
      Skill: Skill.Tactics,
      Subskill: Tactics.Infantry,
      Quantity: 30
    };
    selectChoice(0);
    expect(component.experience).toContainEqual(capellanTactics);

    const changeAffiliation = fixture.nativeElement.querySelector('#changeAff') as HTMLInputElement;
    changeAffiliation.click();
    fixture.detectChanges();
    const affiliationSelect = fixture.nativeElement.querySelector('app-newaff #aff') as HTMLSelectElement;
    const draconisIndex = Array.from(affiliationSelect.options)
      .findIndex(option => option.textContent?.trim() === draconis.Name);
    expect(draconisIndex).toBeGreaterThan(0);
    select('app-newaff #aff', draconisIndex);

    expect(component.currentAffiliation.Name).toBe(draconis.Name);
    expect(fixedLabels()).toContain('Dexterity');
    expect(fixture.nativeElement.textContent).not.toContain('Loyalty to House Kurita');
    expect(component.experience).toContainEqual(dexterity);
    expect(component.experience).toContainEqual(capellanTactics);
    expect(component.subtotal).toBe(885);

    selectBackground(2);
    selectBackground();
    expect(fixture.nativeElement.textContent).toContain('Loyalty to House Kurita');
    expect(fixedLabels()).not.toContain('Dexterity');
    expect(component.exp!.orChoices.length).toBe(2);
    expect(component.experience).not.toContainEqual(dexterity);
    expect(component.experience).toContainEqual({
      Kind: Statistic.Skill,
      Skill: Skill.Protocol,
      Subskill: draconis.Protocol.Subskill,
      Quantity: 40
    });
    expect(component.subtotal).toBe(880);
    expect(component.exp!.orChoices.toArray().every(choice => !choice.isComplete)).toBe(true);

    selectChoice(0);
    expect(component.experience).toContainEqual(compulsion);
    changeAffiliation.click();
    fixture.detectChanges();

    expect(component.currentAffiliation.Name).toBe(capellan.Name);
    expect(component.experience).toContainEqual(compulsion);
    expect(component.experience).not.toContainEqual(dexterity);
    expect(component.subtotal).toBe(880);
  });

  it('retains the award when the earlier module history changes', () => {
    const history: string[] = [];
    const bonus = { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Quantity: 25 } satisfies Experience;
    background.Experience.push({ ...bonus, If: { Not: { Stage: 4, Name: "Ne'er-Do-Well" } } });
    component.selectedBackgrounds = { 4: history };
    selectBackground();
    expect(component.experience).toContainEqual(bonus);

    history.push("Ne'er-Do-Well");
    fixture.detectChanges();
    expect(component.experience).toContainEqual(bonus);
    expect(component.subtotal).toBe(80);

    selectBackground(2);
    selectBackground();
    expect(component.experience).not.toContainEqual(bonus);
    expect(component.subtotal).toBe(55);
  });

  it('updates the optional selection, subtotal, and experience', () => {
    let changedBackground: BackgroundInfo | undefined;
    component.backgroundChanged.subscribe(value => changedBackground = value);
    selectBackground();
    select('#bkgopt', 1);

    expect(component.currengBackgroundOption?.Name).toBe('Option A');
    expect(component.optionSubtotal).toBe(24);
    expect(component.optionalexp?.experience ?? []).toContainEqual({
      Kind: Statistic.Skill,
      Skill: Skill.Language,
      Subskill: 'Starting protocol',
      Quantity: 8
    });
    expect(component.experience).toContainEqual({
      Kind: Statistic.Skill,
      Skill: Skill.Acting,
      Quantity: 10
    });
    expect(changedBackground).toBe(background);
  });

  it('clears the selected optional experience when the background changes', () => {
    selectBackground();
    select('#bkgopt', 2);
    expect(component.currengBackgroundOption?.Name).toBe('Option B');
    expect(component.optionalexp?.experience ?? []).toEqual([{ Kind: Statistic.Trait, Trait: Trait.Fit, Quantity: 6 }]);

    selectBackground(2);

    expect(component.currentBackground).toBe(alternateBackground);
    expect(component.currengBackgroundOption).toBeUndefined();
    expect(component.optionalexp?.experience ?? []).toEqual([]);
  });

  it('allows backgrounds to exceed the ending year and computes the affiliation year', () => {
    endingYear.next(3053 as Eternal);
    fixture.detectChanges();

    const backgroundSelect = fixture.nativeElement.querySelector('#bkg') as HTMLSelectElement;
    expect(backgroundSelect.options[1].disabled).toBe(false);
    expect(backgroundSelect.options[2].disabled).toBe(false);

    selectBackground(1);
    expect(component.affYear).toBe(3054);
  });

  it('resolves background and option subselection placeholders to the affiliation', () => {
    selectBackground();

    expect(component.exp?.experience ?? []).toContainEqual({
      Kind: Statistic.Skill,
      Skill: Skill.Protocol,
      Subskill: 'Starting protocol',
      Quantity: 15
    });
    select('#bkgopt', 1);
    language.next({
      Kind: Statistic.Skill,
      Skill: Skill.Language,
      Subskill: 'Russian',
      Quantity: 20
    });
    fixture.detectChanges();

    expect(component.exp?.experience ?? []).toContainEqual({
      Kind: Statistic.Skill,
      Skill: Skill.Language,
      Subskill: 'Starting protocol',
      Quantity: 20
    });
    expect(component.optionalexp?.experience ?? []).toContainEqual({
      Kind: Statistic.Skill,
      Skill: Skill.Language,
      Subskill: 'Starting protocol',
      Quantity: 8
    });
  });

  it('requires the optional selection and a new affiliation when enabled', () => {
    selectBackground();
    component.exp = { isComplete: true, experience: [] } as never;
    component.rle = { isComplete: true, experience: [] } as never;

    expect(component.isComplete).toBe(false);

    select('#bkgopt', 1);
    component.exp = { isComplete: true, experience: [] } as never;
    component.rle = { isComplete: true, experience: [] } as never;
    component.optionalexp = { isComplete: true, experience: [] } as never;
    expect(component.isComplete).toBe(true);

    component.changeAffState = 'on';
    component.newaff = { isComplete: false } as never;
    expect(component.isComplete).toBe(false);
    component.newaff = { isComplete: true } as never;
    expect(component.isComplete).toBe(true);
  });
});
