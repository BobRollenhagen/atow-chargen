import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Stage0Component } from './stage0.component';
import { AppModule } from '../../../app.module';
import { AffiliationInfo, Subaffiliation } from '../../../affiliation/affiliation';
import { AffiliationsService } from '../../../affiliation/affiliations.service';
import { Archtype, Attribute, Book, Experience, Skill, Statistic } from '../../../utils/common';

import { beforeEach, describe, expect, it } from 'vitest';

type TestAffiliation = AffiliationInfo & Record<'Subaffiliations', Subaffiliation[]>;

describe('Stage0Component', () => {
  let component: Stage0Component;
  let fixture: ComponentFixture<Stage0Component>;
  let affiliation: TestAffiliation;

  const selectOption = (selector: string, index: number) => {
    const select = fixture.nativeElement.querySelector(selector) as HTMLSelectElement;
    select.selectedIndex = index;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };

  const selectAffiliationAndSubaffiliation = () => {
    selectOption('#aff', 1);
    selectOption('#subaff', 1);
  };

  const selectLanguage = () => selectOption('li.lang select[title="or"]', 1);

  beforeEach(() => {
    const citation = { Book: Book.ATimeOfWar, Page: 1 as const };
    const primaryLanguage = { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: 'Russian' } as const;
    affiliation = {
      Name: 'Test affiliation',
      Cost: 0,
      Experience: [{ Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 25 }],
      PrimaryLanguage: primaryLanguage,
      SecondaryLanguages: [{ Kind: Statistic.Skill, Skill: Skill.Language, Subskill: 'English' }],
      Protocol: { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: 'Test' },
      Citation: citation,
      Subaffiliations: [{ Name: 'Test region', Experience: [], Citation: citation }]
    };

    TestBed.configureTestingModule({
      imports: [AppModule],
      declarations: [Stage0Component],
      providers: [{
        provide: AffiliationsService,
        useValue: { At: () => [affiliation] }
      }]
    });
    fixture = TestBed.createComponent(Stage0Component);
    component = fixture.componentInstance;
    component.archtype = Archtype.Academic;
    component.startingYear = 3051;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('starts incomplete with only default experience and no language options', () => {
    expect(component.currentAffiliation).toBeUndefined();
    expect(component.languages).toEqual([]);
    expect(component.isComplete).toBe(false);
    expect(component.experience).toHaveLength(10);
    expect(Array.from(
      fixture.nativeElement.querySelectorAll('.stage-timeline p'),
      (paragraph: Element) => paragraph.textContent?.trim()
    )).toEqual([
      'Start year: 3051 - End year: 3051',
      'Age at completion: 0'
    ]);
  });

  it('renders default reqs through the dedicated component', () => {
    const defaultReqs = fixture.nativeElement.querySelector('app-stage0-default-reqs') as HTMLElement;
    const defaultExperience = fixture.nativeElement.querySelector('app-stage0-default-exp') as HTMLElement;

    expect(defaultReqs).not.toBeNull();
    expect(defaultReqs.compareDocumentPosition(defaultExperience) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Strength > 0');
  });

  it('provides language choices and delegates affiliation data after selection', () => {
    expect(fixture.nativeElement.textContent).toContain('We only want to show options');

    selectOption('#aff', 1);

    expect(component.currentAffiliation).toBe(affiliation);
    expect(fixture.nativeElement.textContent).not.toContain('We only want to show options');
    expect(component.languages).toEqual([affiliation.PrimaryLanguage, ...affiliation.SecondaryLanguages]);
    expect(component.affiliationExperience).toEqual(affiliation.Experience);
    expect(component.affReqs).toEqual([]);
  });

  it('includes the subaffiliation language choice in the default EXP subtotal list', () => {
    selectOption('#aff', 1);

    const defaultExperience = fixture.nativeElement.querySelector('app-stage0-default-exp') as HTMLElement;
    const languageEntry = defaultExperience.querySelector('li.lang') as HTMLLIElement;
    const languageValue = languageEntry.querySelector('.river-exp-value') as HTMLElement;
    const note = defaultExperience.querySelector('p') as HTMLParagraphElement;

    expect(defaultExperience.querySelector('.river-exp-total')?.textContent).toContain('850');
    expect(languageEntry).not.toBeNull();
    expect(languageValue.textContent).toBe('+20 EXP');
    expect(note.textContent).toContain('selected subaffiliation');
    expect(note.compareDocumentPosition(languageEntry) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('adds the selected language to experience and emits languageChanged', () => {
    const changedLanguages: Experience[] = [];
    component.languageChanged.subscribe(language => changedLanguages.push(language));
    selectOption('#aff', 1);
    selectLanguage();

    const selectedLanguage = {
      Kind: Statistic.Skill,
      Skill: Skill.Language,
      Subskill: 'Russian',
      Quantity: 20
    };
    expect(component.experience).toContainEqual(selectedLanguage);
    expect(changedLanguages).toEqual([selectedLanguage]);
  });

  it('lets users enter a free-form language when Any is selected', () => {
    affiliation.SecondaryLanguages = [{
      Kind: Statistic.Skill,
      Skill: Skill.Language,
      Subskill: '*'
    }];
    const changedLanguages: Experience[] = [];
    component.languageChanged.subscribe(language => changedLanguages.push(language));
    selectAffiliationAndSubaffiliation();
    selectOption('li.lang select[title="or"]', 2);

    expect(component.isAnyLanguageSelected).toBe(true);
    const input = fixture.nativeElement.querySelector('app-star-exp input') as HTMLInputElement;
    input.value = 'Latin';
    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    const selectedLanguage = {
      Kind: Statistic.Skill,
      Skill: Skill.Language,
      Subskill: 'Latin',
      Quantity: 20
    };
    expect(component.experience).toContainEqual(selectedLanguage);
    expect(changedLanguages).toEqual([selectedLanguage]);
    expect(component.isComplete).toBe(true);
  });

  it('emits complete only after affiliation and language choices are complete', () => {
    const completedExperience: Experience[][] = [];
    const changes: unknown[] = [];
    component.complete.subscribe(experience => completedExperience.push(experience));
    component.changed.subscribe(value => changes.push(value));
    selectAffiliationAndSubaffiliation();

    expect(component.isComplete).toBe(false);
    expect(completedExperience).toHaveLength(0);
    expect(changes.length).toBeGreaterThan(0);

    selectLanguage();

    expect(component.isComplete).toBe(true);
    expect(completedExperience).toHaveLength(1);
    expect(completedExperience[0]).toContainEqual({
      Kind: Statistic.Skill,
      Skill: Skill.Language,
      Subskill: 'Russian',
      Quantity: 20
    });
    expect(completedExperience[0]).toContainEqual({
      Kind: Statistic.Attribute,
      Attribute: Attribute.Strength,
      Quantity: 100
    });
  });

  it('hides and restores the stage after completion', () => {
    selectAffiliationAndSubaffiliation();
    selectLanguage();

    const toggle = fixture.nativeElement.querySelector('#toggleVisibilityStage0') as HTMLInputElement;
    const stageContent = fixture.nativeElement.querySelector('.stage-timeline + div') as HTMLDivElement;
    expect(toggle.value).toBe('hide');
    toggle.click();
    fixture.detectChanges();

    expect(component.visible).toBe(false);
    expect(stageContent.hidden).toBe(true);
    expect(toggle.value).toBe('show');

    toggle.click();
    fixture.detectChanges();

    expect(component.visible).toBe(true);
  expect(stageContent.hidden).toBe(false);
  });
});