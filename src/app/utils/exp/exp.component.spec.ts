import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../app.module';
import { Experience } from '../../rules-engine/rules-data';
import { provideTestRules } from '../../rules-engine/testing/fixtures';
import { all, choose, one } from '../../testing/dom';
import { ExpComponent } from './exp.component';

describe('ExpComponent', () => {
  let fixture: ComponentFixture<ExpComponent>;
  let component: ExpComponent;
  let completed: number;

  const entries: Experience[] = [
    { Stat: 'attribute:might', Quantity: 25 },
    { Stat: 'skill:craft', Quantity: 20 },
    { Or: [{ Stat: 'attribute:wit' }, { Stat: 'trait:fortune' }], Quantity: 10 },
    { Pick: { Count: 1, Options: [{ AnyOf: 'attribute' }] }, Quantity: 15 }
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [AppModule], providers: [provideTestRules()] });
    fixture = TestBed.createComponent(ExpComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('values', entries);
    completed = 0;
    component.completed.subscribe(() => completed++);
    fixture.detectChanges();
  });

  it('shows a row for each entry, with plain awards given at once', async () => {
    expect(component.rows.map(row => row.kind)).toEqual(['award', 'choice', 'or', 'pick']);
    expect(one(fixture, '.river-exp-row').textContent?.replace(/\s+/g, ' ').trim()).toBe('Might +25 EXP');
    expect(component.experience).toEqual([{ Stat: 'attribute:might', Quantity: 25 }]);
    expect(component.isComplete).toBe(false);
  });

  it('shows a stat waiting on a binding but gives no XP for it', async () => {
    fixture.componentRef.setInput('values', [{ Stat: 'skill:lore', Params: { subskill: { Bind: 'home' } }, Quantity: 10 }]);
    fixture.detectChanges();
    expect(component.rows.map(row => row.kind)).toEqual(['unbound']);
    expect(one(fixture, '.river-exp-row').textContent).toContain('+10 EXP');
    expect(component.experience).toEqual([]);
  });

  it('is complete once every choice is made', async () => {
    await choose(fixture, 'app-stat-choice select', 1);
    const [or, pick] = all<HTMLSelectElement>(fixture, 'select[title="or"]');
    await choose(fixture, or, 1);
    expect(completed).toBe(0);
    await choose(fixture, pick, 2);
    expect(component.isComplete).toBe(true);
    expect(completed).toBe(1);
    expect(component.experience).toEqual([
      { Stat: 'attribute:might', Quantity: 25 },
      { Stat: 'attribute:wit', Quantity: 10 },
      { Stat: 'skill:craft', Params: { subskill: 'wood' }, Quantity: 20 },
      { Stat: 'attribute:wit', Quantity: 15 }
    ]);
  });

  it('keeps choices when given the same entries again', async () => {
    await choose(fixture, 'app-stat-choice select', 1);
    const rows = component.rows;
    fixture.componentRef.setInput('values', JSON.parse(JSON.stringify(entries)));
    fixture.detectChanges();
    expect(component.rows).toBe(rows);
    expect(component.experience).toContainEqual({ Stat: 'skill:craft', Params: { subskill: 'wood' }, Quantity: 20 });
  });

  it('shares out flexible XP', async () => {
    fixture.componentRef.setInput('flexible', { Quantity: 30, Options: [{ Stat: 'attribute:might' }, { Stat: 'attribute:wit' }] });
    fixture.detectChanges();
    expect(component.includesFlexibleExperience).toBe(true);
    expect(one(fixture, 'h4.river-exp-total').textContent).toContain('30 total');
    expect(all(fixture, 'app-set-exp').length).toBe(1);
  });
});
