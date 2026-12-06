import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../../app.module';
import { SuggestedModifier } from '../../../rules-engine/life-events';
import { provideTestRules } from '../../../rules-engine/testing/fixtures';
import { all, one } from '../../../testing/dom';
import { RngService } from '../../../utils/rng.service';
import { RandomLifeEventComponent } from './random-life-event.component';

describe('RandomLifeEventComponent', () => {
  let fixture: ComponentFixture<RandomLifeEventComponent>;
  let component: RandomLifeEventComponent;
  let rolls: number[];

  const create = (stage: number, dice: number[], modifiers: SuggestedModifier[] = []) => {
    rolls = [...dice];
    fixture = TestBed.createComponent(RandomLifeEventComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('stage', stage);
    fixture.componentRef.setInput('suggestedModifiers', modifiers);
    fixture.detectChanges();
  };

  const accept = async () => {
    one<HTMLInputElement>(fixture, '#accept').click();
    fixture.detectChanges();
  };

  beforeEach(() => TestBed.configureTestingModule({
    imports: [AppModule],
    providers: [provideTestRules(), { provide: RngService, useValue: { Roll: () => rolls.shift() ?? 1 } }]
  }));

  it('rolls the dice the table asks for and reads the outcome', async () => {
    create(1, [3, 4]);
    expect(component.currentRoll).toBe(7);
    expect(component.outcome.Label).toBe('Quiet years');
    expect(fixture.nativeElement.textContent).toContain('See Core, pg: 4');
  });

  it('is complete on acceptance when the outcome gives no XP', async () => {
    create(1, [3, 4]);
    expect(component.isComplete).toBe(false);
    await accept();
    expect(component.isComplete).toBe(true);
    expect(component.experience).toEqual([]);
  });

  it('applies the suggested modifiers unless told not to', async () => {
    create(2, [6, 5], [{ label: 'Privileged upbringing', value: 1 }]);
    expect(one(fixture, '.modifier-list').textContent).toContain('Privileged upbringing (+1)');
    expect(component.finalRoll).toBe(12);
    expect(component.outcome.Label).toBe('Windfall');
    one<HTMLInputElement>(fixture, 'input[name="applySuggestedModifiers"]').dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(component.finalRoll).toBe(11);
    expect(component.outcome.Label).toBe('Quiet years');
  });

  it('keeps rolls within the table', async () => {
    create(1, [1, 1], [{ label: 'Bad luck', value: -3 }]);
    expect(component.finalRoll).toBe(2);
    expect(component.outcome.Label).toBe('Disaster');
  });

  it('rerolls until the outcome is accepted', async () => {
    create(1, [1, 1, 6, 6]);
    one<HTMLInputElement>(fixture, '#reroll').click();
    fixture.detectChanges();
    expect(component.currentRoll).toBe(12);
    expect(component.rerollCount).toBe(1);
    await accept();
    expect(one<HTMLInputElement>(fixture, '#reroll').disabled).toBe(true);
  });

  it('splits XP an outcome restricts between the restricted kinds and any stat', async () => {
    create(2, [6, 6]);
    expect(component.stageExperience).toBe(50);
    expect(component.restrictedExperience).toBe(25);
    expect(component.restrictedKinds).toBe('Skill');
    await accept();
    expect(all(fixture, 'app-set-exp').length).toBeGreaterThanOrEqual(2);
    expect(component.restrictedOptions.every(option => option.Stat.startsWith('skill:'))).toBe(true);
    expect(component.isComplete).toBe(false);
  });

  it('takes XP away by stage', async () => {
    create(4, [1, 1]);
    expect(component.stageExperience).toBe(-100);
    await accept();
    expect(fixture.nativeElement.textContent).toContain('Free allocation total: -100');
  });

  it('restores a saved roll without rolling, and shares its XP out as saved', async () => {
    create(1, [6, 6]);
    await accept();
    expect(component.outcome.Label).toBe('Windfall');
    const shares = component.setExp.toArray();
    shares[0].restore({ pick: { option: 'skill:running' }, quantity: 25 }, () => {});
    shares[1].restore({ pick: { option: 'attribute:might' }, quantity: 25 }, () => {});
    fixture.detectChanges();
    expect(component.isComplete).toBe(true);
    const saved = component.snapshot();
    expect(saved).toMatchObject({ roll: 12, rerolls: 0, applyModifiers: true, accepted: true });

    create(1, [1, 1]);
    const problems: string[] = [];
    component.restore(saved, problem => problems.push(problem));
    fixture.detectChanges();
    expect(problems).toEqual([]);
    expect(component.currentRoll).toBe(12);
    expect(component.isComplete).toBe(true);
    expect(component.experience).toEqual([{ Stat: 'skill:running', Quantity: 25 }, { Stat: 'attribute:might', Quantity: 25 }]);
  });

  it('keeps the modifiers a saved roll was accepted with, whatever is suggested on loading', async () => {
    create(2, [6, 5], [{ label: 'Privileged upbringing', value: 1 }]);
    await accept();
    expect(component.finalRoll).toBe(12);
    const saved = component.snapshot();
    expect(saved.modifiers).toEqual([{ label: 'Privileged upbringing', value: 1 }]);

    create(2, [1, 1], [{ label: 'Hard times', value: -3 }]);
    component.restore(saved, () => {});
    fixture.detectChanges();
    expect(component.finalRoll).toBe(12);
    expect(component.appliedModifiers).toEqual([{ label: 'Privileged upbringing', value: 1 }]);
  });
});
