import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../app.module';
import { StatRef } from '../../rules-engine/catalog';
import { AwardChange } from '../../rules-engine/experience';
import { provideTestRules } from '../../rules-engine/testing/fixtures';
import { all, choose, one, optionTexts } from '../../testing/dom';
import { OrExpComponent } from './or-exp.component';

describe('OrExpComponent', () => {
  let fixture: ComponentFixture<OrExpComponent>;
  let component: OrExpComponent;
  let changes: AwardChange[];
  let picks: number[];

  const create = (options: StatRef[], inputs: Record<string, unknown> = {}) => {
    fixture = TestBed.createComponent(OrExpComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('options', options);
    fixture.componentRef.setInput('quantity', 25);
    Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
    changes = [];
    picks = [];
    component.choice.subscribe(change => changes.push(change));
    component.picked.subscribe(index => picks.push(index));
    fixture.detectChanges();
  };

  beforeEach(() => TestBed.configureTestingModule({ imports: [AppModule], providers: [provideTestRules()] }));

  it('gives XP in the stat picked', async () => {
    create([{ Stat: 'attribute:might' }, { Stat: 'attribute:wit' }]);
    const select = one<HTMLSelectElement>(fixture, 'select[title="or"]');
    expect(optionTexts(select)).toEqual(['Might', 'Wit']);
    expect(component.isComplete).toBe(false);

    await choose(fixture, select, 2);
    expect(picks).toEqual([1]);
    expect(component.experience).toEqual({ Stat: 'attribute:wit', Quantity: 25 });
    await choose(fixture, select, 1);
    expect(changes).toEqual([
      { add: [{ Stat: 'attribute:wit', Quantity: 25 }], remove: [] },
      { add: [{ Stat: 'attribute:might', Quantity: 25 }], remove: [{ Stat: 'attribute:wit', Quantity: -25 }] }
    ]);
  });

  it('asks for the rest of a stat picked with parameters still open', async () => {
    create([{ Stat: 'attribute:might' }, { Stat: 'skill:craft' }]);
    await choose(fixture, 'select[title="or"]', 2);
    expect(component.needsDetail).toBe(true);
    expect(component.isComplete).toBe(false);
    await choose(fixture, 'app-stat-choice select', 2);
    expect(component.experience).toEqual({ Stat: 'skill:craft', Params: { subskill: 'metal' }, Quantity: 25 });
    expect(changes.at(-1)).toEqual({ add: [component.experience], remove: [] });
  });

  it('disables options and can show only what follows the stat name', async () => {
    create([{ Stat: 'skill:craft', Params: { subskill: 'wood' } }, { Stat: 'skill:craft', Params: { subskill: 'metal' } }],
      { disabledOptionIndexes: [0], showLabel: false });
    const options = all<HTMLOptionElement>(fixture, 'option:not([hidden])');
    expect(options.map(option => option.textContent?.trim())).toEqual(['Wood', 'Metal']);
    expect(options.map(option => option.disabled)).toEqual([true, false]);
  });
});
