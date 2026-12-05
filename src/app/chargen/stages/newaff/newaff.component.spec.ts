import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../../app.module';
import { Award } from '../../../rules-engine/experience';
import { provideTestRules } from '../../../rules-engine/testing/fixtures';
import { chooseText, one, optionTexts } from '../../../testing/dom';
import { NewaffComponent } from './newaff.component';

describe('NewaffComponent', () => {
  let fixture: ComponentFixture<NewaffComponent>;
  let component: NewaffComponent;
  let completions: Award[][];

  const create = (year = 100, excluded: string[] = []) => {
    fixture = TestBed.createComponent(NewaffComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('currentYear', year);
    fixture.componentRef.setInput('excludedAffiliations', excluded);
    completions = [];
    component.complete.subscribe(experience => completions.push(experience));
    fixture.detectChanges();
  };

  beforeEach(() => TestBed.configureTestingModule({ imports: [AppModule], providers: [provideTestRules()] }));

  it('offers the affiliations of the year, without excluded ones', async () => {
    create();
    expect(optionTexts(one(fixture, '#aff'))).toEqual(['North', 'South']);
    create(160);
    expect(optionTexts(one(fixture, '#aff'))).toEqual(['North']);
    create(100, ['affiliation:north']);
    expect(optionTexts(one(fixture, '#aff'))).toEqual(['South']);
  });

  it('asks for a subaffiliation when the affiliation has any', async () => {
    create();
    await chooseText(fixture, '#aff', 'North');
    expect(optionTexts(one(fixture, '#subaff'))).toEqual(['Coast', 'Hills']);
    expect(component.isComplete).toBe(false);
    expect(component.experience).toEqual([
      { Stat: 'attribute:might', Quantity: 100 },
      { Stat: 'skill:lore', Params: { subskill: 'north' }, Quantity: 20 }
    ]);

    await chooseText(fixture, '#subaff', 'Coast');
    expect(component.isComplete).toBe(true);
    expect(component.currentAffiliation?.subaffiliation?.Id).toBe('subaffiliation:north-coast');
    expect(component.bindings).toEqual({ home: 'coast' });
    expect(component.experience).toContainEqual({ Stat: 'skill:running', Quantity: 10 });
    expect(completions.length).toBe(1);
  });

  it('forgets the subaffiliation when the affiliation changes', async () => {
    create();
    await chooseText(fixture, '#aff', 'North');
    await chooseText(fixture, '#subaff', 'Hills');
    await chooseText(fixture, '#aff', 'South');
    expect(component.currentAffiliation?.subaffiliation).toBeUndefined();
    expect(component.isComplete).toBe(true);
    expect(component.experience).toEqual([{ Stat: 'attribute:wit', Quantity: 50 }]);
  });

  it('collects the prerequisites of what is chosen', async () => {
    create();
    await chooseText(fixture, '#aff', 'South');
    expect(component.reqs).toEqual([{ Stat: 'attribute:wit', Op: '>=', Level: 2 }]);
    expect(one(fixture, 'app-requirement-display').textContent).toContain('Wit');
  });

  it('keeps the same choice object while nothing changes', async () => {
    create();
    await chooseText(fixture, '#aff', 'North');
    expect(component.currentAffiliation).toBe(component.currentAffiliation);
  });
});
