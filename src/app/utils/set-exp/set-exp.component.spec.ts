import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../app.module';
import { AwardChange, StatOption } from '../../rules-engine/experience';
import { provideTestRules } from '../../rules-engine/testing/fixtures';
import { all, choose, one } from '../../testing/dom';
import { SetExpComponent } from './set-exp.component';

describe('SetExpComponent', () => {
  let fixture: ComponentFixture<SetExpComponent>;
  let component: SetExpComponent;
  let changes: AwardChange[];

  const create = (limit: number, options: StatOption[]) => {
    fixture = TestBed.createComponent(SetExpComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('limit', limit);
    fixture.componentRef.setInput('options', options);
    fixture.componentRef.setInput('enlist', false);
    changes = [];
    component.choice.subscribe(change => changes.push(change));
    fixture.detectChanges();
  };

  const selects = () => all<HTMLSelectElement>(fixture, 'select[title="or"]');
  const counters = () => all<HTMLInputElement>(fixture, 'input.counter');

  beforeEach(() => TestBed.configureTestingModule({ imports: [AppModule], providers: [provideTestRules()] }));

  it('puts all the XP in one stat by default', async () => {
    create(50, [{ Stat: 'attribute:might' }, { Stat: 'attribute:wit' }]);
    expect(component.quantity).toBe(50);
    await choose(fixture, selects()[0], 2);
    expect(component.isComplete).toBe(true);
    expect(component.experience).toEqual([{ Stat: 'attribute:wit', Quantity: 50 }]);
    expect(changes.at(-1)).toEqual({ add: [{ Stat: 'attribute:wit', Quantity: 50 }], remove: [] });
  });

  it('caps a stat at its limit and offers the rest to another stat', async () => {
    create(50, [{ Stat: 'attribute:might', Limit: 30 }, { Stat: 'attribute:wit' }]);
    await choose(fixture, selects()[0], 1);
    expect(component.quantity).toBe(30);
    expect(component.remaining).toBe(20);
    expect(component.isComplete).toBe(false);

    const rest = selects()[1];
    expect([...rest.options].map(option => option.disabled)).toEqual([false, true, false]);
    await choose(fixture, rest, 2);
    expect(component.isComplete).toBe(true);
    expect(component.experience).toEqual([{ Stat: 'attribute:might', Quantity: 30 }, { Stat: 'attribute:wit', Quantity: 20 }]);
  });

  it('moves what one entry gives up to the next', async () => {
    create(50, [{ Stat: 'attribute:might' }, { Stat: 'attribute:wit' }]);
    await choose(fixture, selects()[0], 1);
    const counter = one<HTMLInputElement>(fixture, 'input.counter');
    counter.valueAsNumber = 35;
    counter.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(component.quantity).toBe(35);
    expect(counters()[1].valueAsNumber).toBe(15);
    await choose(fixture, selects()[1], 2);
    expect(component.experience).toEqual([{ Stat: 'attribute:might', Quantity: 35 }, { Stat: 'attribute:wit', Quantity: 15 }]);
  });

  it('shares out negative XP the same way', async () => {
    create(-40, [{ Stat: 'attribute:might', Limit: 25 }, { Stat: 'attribute:wit' }]);
    expect(component.quantity).toBe(-40);
    await choose(fixture, selects()[0], 1);
    expect(component.quantity).toBe(-25);
    expect(component.remaining).toBe(-15);
    await choose(fixture, selects()[1], 2);
    expect(component.experience).toEqual([{ Stat: 'attribute:might', Quantity: -25 }, { Stat: 'attribute:wit', Quantity: -15 }]);
  });

  it('saves each share and restores them in a new list', async () => {
    const options = [{ Stat: 'attribute:might' }, { Stat: 'attribute:wit' }] satisfies StatOption[];
    create(50, options);
    await choose(fixture, selects()[0], 1);
    const counter = one<HTMLInputElement>(fixture, 'input.counter');
    counter.valueAsNumber = 35;
    counter.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await choose(fixture, selects()[1], 2);
    const saved = component.snapshot();
    expect(saved).toEqual({
      pick: { option: 'attribute:might' }, quantity: 35,
      next: { pick: { option: 'attribute:wit' }, quantity: 15 }
    });

    create(50, options);
    const problems: string[] = [];
    component.restore(saved, problem => problems.push(problem));
    fixture.detectChanges();
    expect(problems).toEqual([]);
    expect(component.isComplete).toBe(true);
    expect(component.experience).toEqual([{ Stat: 'attribute:might', Quantity: 35 }, { Stat: 'attribute:wit', Quantity: 15 }]);
    expect(changes.at(-1)?.add).toEqual(component.experience);
  });

  it('reports a saved stat the list no longer offers', () => {
    create(50, [{ Stat: 'attribute:might' }]);
    const problems: string[] = [];
    component.restore({ pick: { option: 'attribute:wit' }, quantity: 50 }, problem => problems.push(problem));
    expect(problems).toEqual(["'attribute:wit' is no longer offered"]);
    expect(component.isComplete).toBe(false);
  });
});
