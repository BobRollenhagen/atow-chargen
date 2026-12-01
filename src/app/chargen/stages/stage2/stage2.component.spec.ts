import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Stage2Component } from './stage2.component';
import { AppModule } from '../../../app.module';
import { ReplaySubject } from 'rxjs';
import { AffiliationInfo } from '../../../affiliation/affiliation';
import { BackgroundInfo, BackgroundOption } from '../../../background/background';
import { RngService } from '../../../utils/rng.service';
import { Archtype, Attribute, Book, Eternal, Experience, Requirement, Skill, Statistic } from '../../../utils/common';

import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('Stage2Component', () => {
  let component: Stage2Component;
  let fixture: ComponentFixture<Stage2Component>;
  let startingYear: ReplaySubject<Eternal>;
  let endingYear: ReplaySubject<Eternal>;
  let language: ReplaySubject<Experience & { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: string }>;
  let affiliation: AffiliationInfo;
  let background: BackgroundInfo;
  let clanBackground: BackgroundInfo;

  const select = (selector: string, index: number) => {
    const element = fixture.nativeElement.querySelector(selector) as HTMLSelectElement;
    element.selectedIndex = index;
    element.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };

  beforeEach(() => {
    const citation = { Book: Book.ATimeOfWar, Page: 1 as const };
    startingYear = new ReplaySubject<Eternal>(1);
    startingYear.next(3051 as Eternal);
    endingYear = new ReplaySubject<Eternal>(1);
    endingYear.next(3070 as Eternal);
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
        { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: 20 }
      ],
      Citation: citation
    };
    clanBackground = { ...background, Name: 'Clan background', Prereq: { IsClanner: true } };

    TestBed.configureTestingModule({
      imports: [AppModule],
      declarations: [Stage2Component],
      providers: [
        { provide: RngService, useValue: { Roll: () => 3 } }
      ]
    });
    fixture = TestBed.createComponent(Stage2Component);
    component = fixture.componentInstance;
    component.startingYear = startingYear;
    component.endingYear = endingYear;
    component.yearAt18 = 3069 as Eternal;
    component.birthYear = 3051 as Eternal;
    component.archtype = Archtype.Academic;
    component.affiliation = affiliation;
    component.language = language;
    component.backgrounds = [background];
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('receives the parent-filtered backgrounds', () => {
    expect(component.currentStartingYear).toBe(3051);
    expect(component.backgrounds).toEqual([background]);
  });

  it('offers all available Stage 4 backgrounds when child labor is selected', () => {
    affiliation.ChildLabor = true;
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Select a late childhood background');
    const backgroundSelect = fixture.nativeElement.querySelector('#bkg') as HTMLSelectElement;
    const checkbox = fixture.nativeElement.querySelector('#childLabor') as HTMLInputElement;
    expect(checkbox).toBeTruthy();
    expect(backgroundSelect.compareDocumentPosition(checkbox) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    let childLaborSelected = false;
    component.childLaborSelectionChanged.subscribe(value => childLaborSelected = value);
    checkbox.click();
    fixture.detectChanges();

    expect(component.childLaborSelected).toBe(true);
    expect(childLaborSelected).toBe(true);
    expect(fixture.nativeElement.textContent).not.toContain('Select a late childhood background');
    expect(component.stageEndYear).toBe(3069);
    expect(component.stageCompletionAge).toBe(18);
    expect(Array.from(
      fixture.nativeElement.querySelectorAll('.stage-timeline p'),
      (paragraph: Element) => paragraph.textContent?.trim()
    )).toEqual([
      'Start year: 3051 - End year: 3069',
      'Age at completion: 18'
    ]);
    expect(fixture.nativeElement.querySelector('h1')?.textContent.trim())
      .toBe('Stage 2 - Late Childhood: Child Labor');
    const childLaborBackgroundNames = component.childLaborBackgrounds.map(option => option.Name);
    expect(childLaborBackgroundNames).toContain('Civilian Job');
    expect(childLaborBackgroundNames.length).toBeGreaterThan(1);
    expect(component.childLaborStage?.backgrounds.map(option => option.Name)).toEqual(childLaborBackgroundNames);
    expect(fixture.nativeElement.querySelector('app-stage4 h1')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-stage4 p')).toBeNull();
    const childLaborBackground = fixture.nativeElement.querySelector('app-stage4 select') as HTMLSelectElement;
    const childLaborToggle = fixture.nativeElement.querySelector('app-stage4 #childLabor') as HTMLInputElement;
    expect(childLaborBackground).toBeTruthy();
    expect(childLaborBackground.options.length).toBeGreaterThan(2);
    expect(childLaborBackground.compareDocumentPosition(childLaborToggle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    component.childLaborStage!.currentBackgroundIndex = 0;
    expect(component.childLaborStage!.affYear).toBe(3069);
  });

  it('does not show child labor for an ineligible affiliation', () => {
    expect(fixture.nativeElement.querySelector('#childLabor')).toBeNull();
  });

  it('resolves aff placeholders in nested background reqs', () => {
    const req: Requirement = {
      And: [
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Op: '>=', Level: 1 },
        { Not: { Kind: Statistic.Skill, Skill: Skill.Acting, Speciality: '!', Op: '>=', Level: 1 } }
      ]
    };
    background.Prereq = req;

    select('#bkg', 1);

    expect(component.currentBackgroundReq).toEqual({
      And: [
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: 'Starting protocol', Op: '>=', Level: 1 },
        { Not: { Kind: Statistic.Skill, Skill: Skill.Acting, Speciality: 'Starting protocol', Op: '>=', Level: 1 } }
      ]
    });
    expect(component.reqs).toContainEqual(component.currentBackgroundReq);
  });

  it('uses the parent-filtered backgrounds and filters branches by affiliation', () => {
    const clanOption: BackgroundOption = {
      Name: 'Clan branch',
      Prereq: { IsClanner: true },
      Experience: [],
      Citation: { Book: Book.ATimeOfWar, Page: 1 }
    };
    background.Options = [
      { Name: 'Open branch', Experience: [], Citation: { Book: Book.ATimeOfWar, Page: 1 } },
      clanOption
    ];
    component.backgrounds = [background, clanBackground];
    component.currentBackgroundIndex = 0;

    expect(component.backgrounds.map(option => option.Name)).toEqual([
      'Test background',
      'Clan background'
    ]);
    expect(component.currentBackgroundOptions.map(option => option.Name)).toEqual(['Open branch']);

    affiliation.IsClanner = true;

    expect(component.backgrounds.map(option => option.Name)).toEqual([
      'Test background',
      'Clan background'
    ]);
    expect(component.currentBackgroundOptions.map(option => option.Name)).toEqual([
      'Open branch',
      'Clan branch'
    ]);
  });

  it('updates the selected background, subtotal, and backgroundChanged output', () => {
    let changedBackground: BackgroundInfo | undefined;
    component.backgroundChanged.subscribe(value => changedBackground = value);
    expect(fixture.nativeElement.textContent).toContain('Select a late childhood background');

    select('#bkg', 1);

    expect(component.currentBackground).toBe(background);
    expect(component.stageEndYear).toBe(3055);
    expect(component.stageCompletionAge).toBe(4);
    expect(Array.from(
      fixture.nativeElement.querySelectorAll('.stage-timeline p'),
      (paragraph: Element) => paragraph.textContent?.trim()
    )).toEqual([
      'Start year: 3051 - End year: 3055',
      'Age at completion: 4'
    ]);
    expect(fixture.nativeElement.textContent).not.toContain('Select a late childhood background');
    expect(component.subtotal).toBe(70);
    expect(changedBackground).toBe(background);
  });

  it('requires and applies a selected background option', () => {
    const option: BackgroundOption = {
      Name: 'Option A',
      Cost: 120,
      DurationModifier: 2,
      Experience: [{ Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 20 }],
      Citation: { Book: Book.ATimeOfWar, Page: 1 }
    };
    background.Options = [option];
    fixture.detectChanges();

    select('#bkg', 1);
    expect(component.currentBackgroundOption).toBeUndefined();
    expect(component.isComplete).toBe(false);

    select('#bkgopt', 1);

    expect(component.currentBackgroundOption).toBe(option);
    expect(component.currentBackgroundCost).toBe(120);
    expect(component.affYear).toBe(3057);
    expect(component.optionSubtotal).toBe(20);
    expect(component.experience).toContainEqual({
      Kind: Statistic.Attribute,
      Attribute: Attribute.Body,
      Quantity: 20
    });

    const checkForComplete = vi.spyOn(component, 'checkForComplete');
    component.optionalexp.choice.emit({ add: [], remove: [] });
    expect(checkForComplete).toHaveBeenCalled();
  });

  it('resolves subselection placeholders to the current aff', () => {
    select('#bkg', 1);

    expect(component.fixedBackgroundExperience).toContainEqual({
      Kind: Statistic.Skill,
      Skill: Skill.Protocol,
      Subskill: 'Starting protocol',
      Quantity: 15
    });
    expect(component.fixedBackgroundExperience).toContainEqual({
      Kind: Statistic.Skill,
      Skill: Skill.Streetwise,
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

  it('updates affiliation year when the starting year changes', () => {
    const years: Eternal[] = [];
    component.affYearChanged.subscribe(year => years.push(year));

    select('#bkg', 1);
    expect(component.affYear).toBe(3055);

    startingYear.next(3060 as Eternal);
    fixture.detectChanges();

    expect(component.currentStartingYear).toBe(3060);
    expect(component.affYear).toBe(3064);
    expect(years).toEqual([3051, 3064]);
  });

  it('requires the background and life event, plus a new affiliation when enabled', () => {
    expect(component.isComplete).toBe(false);
    select('#bkg', 1);

    component.exp = { isComplete: true } as never;
    component.rle = { isComplete: true } as never;
    expect(component.isComplete).toBe(true);

    component.changeAffState = 'on';
    component.newaff = { isComplete: false } as never;
    expect(component.isComplete).toBe(false);

    component.newaff = { isComplete: true } as never;
    expect(component.isComplete).toBe(true);
  });

  it('excludes the starting affiliation and switches affiliation experience when toggled', () => {
    select('#bkg', 1);
    expect(component.affiliationExperience).toBe(affiliation.Experience);

    (fixture.nativeElement.querySelector('#changeAff') as HTMLInputElement).click();
    fixture.detectChanges();

    expect(component.changeAffState).toBe('on');
    expect(component.newaff.excludedAffiliations).toEqual([affiliation]);
    expect(component.affiliationExperience).toEqual([]);

    (fixture.nativeElement.querySelector('#changeAff') as HTMLInputElement).click();
    fixture.detectChanges();

    expect(component.changeAffState).toBe('off');
    expect(component.affiliationExperience).toBe(affiliation.Experience);
  });

  it('remains incomplete when hidden', () => {
    component.exp = { isComplete: true } as never;
    component.rle = { isComplete: true } as never;
    component.hidden = true;

    expect(component.isComplete).toBe(false);
  });
});
