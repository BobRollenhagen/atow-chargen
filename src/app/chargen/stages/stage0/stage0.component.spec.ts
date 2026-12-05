import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../../app.module';
import { provideTestRules } from '../../../rules-engine/testing/fixtures';
import { choose, chooseText, one, optionTexts } from '../../../testing/dom';
import { Stage0Component } from './stage0.component';

describe('Stage0Component', () => {
  let fixture: ComponentFixture<Stage0Component>;
  let component: Stage0Component;
  let completions: number;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [AppModule], providers: [provideTestRules()] });
    fixture = TestBed.createComponent(Stage0Component);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('startingYear', 100);
    completions = 0;
    component.complete.subscribe(() => completions++);
    fixture.detectChanges();
  });

  const chooseNorthCoast = async () => {
    await chooseText(fixture, '#aff', 'North');
    await chooseText(fixture, '#subaff', 'Coast');
  };

  it('starts with the default XP and no language', async () => {
    expect(component.experience).toEqual([{ Stat: 'attribute:might', Quantity: 25 }]);
    expect(fixture.nativeElement.querySelector('li.lang')).toBeNull();
    expect(component.isComplete).toBe(false);
  });

  it('offers the affiliation’s languages', async () => {
    await chooseNorthCoast();
    const language = one<HTMLSelectElement>(fixture, 'li.lang select[title="or"]');
    expect(one(fixture, 'li.lang .river-exp-label').textContent).toContain('Language/');
    expect(optionTexts(language)).toEqual(['Northern', 'Common']);
    expect(component.isComplete).toBe(false);

    await choose(fixture, language, 2);
    expect(component.isComplete).toBe(true);
    expect(completions).toBeGreaterThan(0);
    expect(component.experience).toEqual([
      { Stat: 'skill:language', Params: { language: 'Common' }, Quantity: 20 },
      { Stat: 'attribute:might', Quantity: 25 }
    ]);
  });

  it('keeps the affiliation’s XP and tags apart from its own', async () => {
    await chooseNorthCoast();
    expect(component.affiliationExperience).toEqual([
      { Stat: 'attribute:might', Quantity: 100 },
      { Stat: 'skill:lore', Params: { subskill: 'north' }, Quantity: 20 },
      { Stat: 'skill:running', Quantity: 10 }
    ]);
    expect(component.grantedTags).toEqual(['affiliation:north', 'region:core', 'subaffiliation:north-coast', 'origin:coast']);
  });

  it('adds the language XP to the default subtotal', async () => {
    await chooseNorthCoast();
    expect(one(fixture, 'app-stage0-default-exp .river-exp-value').textContent).toBe('45');
  });
});
