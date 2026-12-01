import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Stage1Component } from './stage1.component';
import { AppModule } from '../../../app.module';
import { ReplaySubject } from 'rxjs';
import { AffiliationInfo } from '../../../affiliation/affiliation';
import { BackgroundInfo } from '../../../background/background';
import { BackgroundsService } from '../../../background/backgrounds.service';
import { RngService } from '../../../utils/rng.service';
import { Archtype, Attribute, Book, Eternal, Experience, Skill, Statistic } from '../../../utils/common';

import { beforeEach, describe, expect, it } from 'vitest';

describe('Stage1Component', () => {
  let component: Stage1Component;
  let fixture: ComponentFixture<Stage1Component>;
  let startingYear: ReplaySubject<Eternal>;
  let language: ReplaySubject<Experience & { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: string }>;
  let startingAffiliation: AffiliationInfo;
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
    language = new ReplaySubject(1);
    startingAffiliation = {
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
      Prereq: {
        Kind: Statistic.Attribute,
        Attribute: Attribute.Intelligence,
        Op: '>=',
        Level: 4
      },
      Cost: 100,
      Duration: 4,
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 10 },
        { Pick: { Count: 2, Options: [{ Kind: Statistic.Attribute, Attribute: Attribute.Body }] }, Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: 20 }
      ],
      Citation: citation
    };
    clanBackground = { ...background, Name: 'Clan background', Prereq: { IsClanner: true } };

    TestBed.configureTestingModule({
      imports: [AppModule],
      declarations: [Stage1Component],
      providers: [
        {
          provide: BackgroundsService,
          useValue: { At: (_year: number, stage: number) => stage === 1 ? [background, clanBackground] : [] }
        },
        { provide: RngService, useValue: { Roll: () => 3 } }
      ]
    });
    fixture = TestBed.createComponent(Stage1Component);
    component = fixture.componentInstance;
    component.startingYear = startingYear;
    component.archtype = Archtype.Academic;
    component.startingAffiliation = startingAffiliation;
    component.language = language;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads backgrounds for stage 1 and the current starting year', () => {
    expect(component.currentStartingYear).toBe(3051);
    expect(component.backgrounds).toEqual([background]);
  });

  it('calculates the character year at age 18', () => {
    expect(component.yearAt18).toBe(3069);
  });

  it('only presents backgrounds permitted by the starting affiliation', () => {
    expect(component.backgrounds.map(option => option.Name)).toEqual(['Test background']);

    startingAffiliation.IsClanner = true;

    expect(component.backgrounds.map(option => option.Name)).toEqual([
      'Test background',
      'Clan background'
    ]);
  });

  it('updates the selected background, subtotal, and backgroundChanged output', () => {
    let changedBackground: BackgroundInfo | undefined;
    component.backgroundChanged.subscribe(value => changedBackground = value);
    expect(fixture.nativeElement.textContent).toContain('Select an early childhood background');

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
    expect(fixture.nativeElement.textContent).not.toContain('Select an early childhood background');
    expect(component.subtotal).toBe(55);
    expect(changedBackground).toBe(background);
  });

  it('shows a background requirement before its experience awards', () => {
    select('#bkg', 1);

    expect(component.reqs).toContainEqual(background.Prereq);
    const requirementElement = fixture.nativeElement.querySelector('.requirement-display') as HTMLElement;
    const experienceElement = fixture.nativeElement.querySelector('app-exp') as HTMLElement;
    expect(requirementElement.querySelector('h4')?.textContent).toBe('Requirments');
    expect(requirementElement.textContent).toContain('Intelligence >= 4');
    expect(requirementElement.compareDocumentPosition(experienceElement) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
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
    expect(component.affiliationExperience).toBe(startingAffiliation.Experience);

    (fixture.nativeElement.querySelector('#changeAff') as HTMLInputElement).click();
    fixture.detectChanges();

    expect(component.changeAffState).toBe('on');
    expect(component.newaff.excludedAffiliations).toEqual([startingAffiliation]);
    expect(component.affiliationExperience).toEqual([]);

    (fixture.nativeElement.querySelector('#changeAff') as HTMLInputElement).click();
    fixture.detectChanges();

    expect(component.changeAffState).toBe('off');
    expect(component.affiliationExperience).toBe(startingAffiliation.Experience);
  });

  it('remains incomplete when hidden', () => {
    component.exp = { isComplete: true } as never;
    component.rle = { isComplete: true } as never;
    component.hidden = true;

    expect(component.isComplete).toBe(false);
  });
});