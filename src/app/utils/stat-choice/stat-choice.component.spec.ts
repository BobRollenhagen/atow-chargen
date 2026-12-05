import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../app.module';
import { StatRef } from '../../rules-engine/catalog';
import { AwardChange } from '../../rules-engine/experience';
import { provideTestRules } from '../../rules-engine/testing/fixtures';
import { all, choose, one, optionTexts, type } from '../../testing/dom';
import { StatChoiceComponent } from './stat-choice.component';

describe('StatChoiceComponent', () => {
  let fixture: ComponentFixture<StatChoiceComponent>;
  let component: StatChoiceComponent;
  let changes: AwardChange[];

  const create = (ref: StatRef, quantity = 20) => {
    fixture = TestBed.createComponent(StatChoiceComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('ref', ref);
    fixture.componentRef.setInput('quantity', quantity);
    changes = [];
    component.choice.subscribe(change => changes.push(change));
    fixture.detectChanges();
  };

  beforeEach(() => TestBed.configureTestingModule({ imports: [AppModule], providers: [provideTestRules()] }));

  it('is complete at once when nothing is left to choose', async () => {
    create({ Stat: 'skill:craft', Params: { subskill: 'wood' } });
    expect(all(fixture, 'select, input').length).toBe(0);
    expect(component.experience).toEqual({ Stat: 'skill:craft', Params: { subskill: 'wood' }, Quantity: 20 });
  });

  it('offers the values of a parameter with options and reports each change', async () => {
    create({ Stat: 'skill:craft' });
    const select = one<HTMLSelectElement>(fixture, 'select#subskill');
    expect(optionTexts(select)).toEqual(['Wood', 'Metal']);
    expect(component.isComplete).toBe(false);

    await choose(fixture, select, 1);
    const wood = { Stat: 'skill:craft', Params: { subskill: 'wood' }, Quantity: 20 };
    expect(component.experience).toEqual(wood);
    await choose(fixture, select, 2);
    expect(changes).toEqual([
      { add: [wood], remove: [] },
      { add: [{ ...wood, Params: { subskill: 'metal' } }], remove: [{ ...wood, Quantity: -20 }] }
    ]);
  });

  it('offers every stat of a kind for a reference parameter', async () => {
    create({ Stat: 'trait:knack' });
    expect(optionTexts(one(fixture, 'select'))).toEqual(['Craft', 'Lore', 'Running', 'Language']);
  });

  it('takes free text, put into the template', async () => {
    create({ Stat: 'trait:vow', Params: { trigger: { Choose: 'Oath to {}' } } }, 100);
    const input = one<HTMLInputElement>(fixture, 'input#trigger');
    expect(input.placeholder).toBe('Oath to …');
    await type(fixture, input, '  the crown ');
    expect(component.experience).toEqual({ Stat: 'trait:vow', Params: { trigger: 'Oath to the crown' }, Quantity: 100 });
    await type(fixture, input, '');
    expect(component.experience).toBeUndefined();
    expect(changes.at(-1)).toEqual({ add: [], remove: [{ Stat: 'trait:vow', Params: { trigger: 'Oath to the crown' }, Quantity: -100 }] });
  });

  it('keeps what was chosen while the stat stays the same, and starts over for another', async () => {
    create({ Stat: 'skill:craft' });
    await choose(fixture, 'select', 1);
    fixture.componentRef.setInput('ref', { Stat: 'skill:craft' });
    fixture.detectChanges();
    expect(component.isComplete).toBe(true);
    fixture.componentRef.setInput('ref', { Stat: 'skill:lore' });
    fixture.detectChanges();
    expect(component.isComplete).toBe(false);
    expect(one(fixture, 'input#subskill')).toBeTruthy();
  });

  it('tells apart the inputs of several picks', async () => {
    create({ Stat: 'skill:lore' });
    fixture.componentRef.setInput('assignedIndex', 2);
    fixture.detectChanges();
    expect(one(fixture, 'input#subskill-2')).toBeTruthy();
  });
});
