import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../app.module';
import { StatOption } from '../../rules-engine/experience';
import { provideTestRules } from '../../rules-engine/testing/fixtures';
import { all, choose, type } from '../../testing/dom';
import { PickExpComponent } from './pick-exp.component';

describe('PickExpComponent', () => {
  let fixture: ComponentFixture<PickExpComponent>;
  let component: PickExpComponent;
  let completed: number;

  const create = (count: number, options: StatOption[]) => {
    fixture = TestBed.createComponent(PickExpComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('count', count);
    fixture.componentRef.setInput('options', options);
    fixture.componentRef.setInput('quantity', 15);
    completed = 0;
    component.completed.subscribe(() => completed++);
    fixture.detectChanges();
  };

  const selects = () => all<HTMLSelectElement>(fixture, 'select[title="or"]');

  beforeEach(() => TestBed.configureTestingModule({ imports: [AppModule], providers: [provideTestRules()] }));

  it('asks once for each pick and gives XP in each stat picked', async () => {
    create(2, [{ Stat: 'attribute:might' }, { Stat: 'attribute:wit' }, { Stat: 'trait:fortune' }]);
    expect(selects().length).toBe(2);
    await choose(fixture, selects()[0], 1);
    expect(component.isComplete).toBe(false);
    await choose(fixture, selects()[1], 3);
    expect(component.isComplete).toBe(true);
    expect(completed).toBe(1);
    expect(component.experience).toEqual([{ Stat: 'attribute:might', Quantity: 15 }, { Stat: 'trait:fortune', Quantity: 15 }]);
  });

  it('lets a stat be picked only as often as it is listed', async () => {
    create(2, [{ Stat: 'attribute:might' }, { Stat: 'attribute:wit' }]);
    await choose(fixture, selects()[0], 1);
    expect(component.disabledFor(1)).toEqual([0]);
    expect([...selects()[1].options].map(option => option.disabled)).toEqual([false, true, false]);
    expect(component.disabledFor(0)).toEqual([]);
  });

  it('asks only for the text when every option is the same open stat', async () => {
    create(2, [{ Stat: 'skill:lore' }, { Stat: 'skill:lore' }]);
    expect(component.isDirectFreeformOption).toBe(true);
    const inputs = all<HTMLInputElement>(fixture, 'app-stat-choice input');
    expect(inputs.map(input => input.id)).toEqual(['subskill-0', 'subskill-1']);
    await type(fixture, inputs[0], 'Old Roads');
    await type(fixture, inputs[1], 'Tides');
    expect(component.experience).toEqual([
      { Stat: 'skill:lore', Params: { subskill: 'Old Roads' }, Quantity: 15 },
      { Stat: 'skill:lore', Params: { subskill: 'Tides' }, Quantity: 15 }
    ]);
  });
});
