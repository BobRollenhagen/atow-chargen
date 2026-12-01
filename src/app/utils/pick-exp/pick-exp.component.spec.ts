import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PickExpComponent } from './pick-exp.component';
import { AppModule } from '../../app.module';
import { Attribute, Experience, Skill, Stat, Statistic, Trait } from '../common';

import { beforeEach, describe, expect, it } from 'vitest';

describe('PickExpComponent', () => {
  let component: PickExpComponent;
  let fixture: ComponentFixture<PickExpComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppModule],
      declarations: [PickExpComponent]
    });
    fixture = TestBed.createComponent(PickExpComponent);
    component = fixture.componentInstance;
    component.count = 2;
    component.options = [
      { Kind: Statistic.Attribute, Attribute: Attribute.Strength },
      { Kind: Statistic.Attribute, Attribute: Attribute.Body }
    ];
    component.quantity = 10;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('starts incomplete with one index and empty experience per requested pick', () => {
    expect(component.indexes).toEqual([0, 1]);
    expect(component.isComplete).toBe(false);
    expect(component.experience).toEqual([]);
    expect(component.pickedOption).toEqual({ 0: undefined, 1: undefined });
  });

  it('completes after selecting distinct options for every slot', () => {
    const changes: (Record<'add', Experience[]> & Record<'remove', Experience[]>)[] = [];
    const completions: unknown[] = [];
    component.choice.subscribe(change => changes.push(change));
    component.completed.subscribe(value => completions.push(value));
    const pickers = fixture.nativeElement.querySelectorAll('app-or-exp select') as NodeListOf<HTMLSelectElement>;

    pickers[0].selectedIndex = 1;
    pickers[0].dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(pickers[1].options[1].disabled).toBe(true);

    pickers[1].selectedIndex = 2;
    pickers[1].dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(component.isComplete).toBe(true);
    expect(component.experience).toEqual([
      { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 10 },
      { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 10 }
    ]);
    expect(changes).toHaveLength(2);
    expect(completions).toEqual([undefined]);
  });

  it('emits the old pick as removed when a slot changes its selection', () => {
    const changes: (Record<'add', Experience[]> & Record<'remove', Experience[]>)[] = [];
    component.choice.subscribe(change => changes.push(change));
    const firstPicker = fixture.nativeElement.querySelector('app-or-exp select') as HTMLSelectElement;

    firstPicker.selectedIndex = 1;
    firstPicker.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    firstPicker.selectedIndex = 2;
    firstPicker.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(changes[1]).toEqual({
      add: [{ Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 10 }],
      remove: [{ Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: -10 }]
    });
    expect(component.experience[0]).toEqual({
      Kind: Statistic.Attribute,
      Attribute: Attribute.Body,
      Quantity: 10
    });
  });

  it('allows an option as many times as it appears in the options list', () => {
    fixture.destroy();
    fixture = TestBed.createComponent(PickExpComponent);
    component = fixture.componentInstance;
    component.count = 2;
    component.options = [
      { Kind: Statistic.Attribute, Attribute: Attribute.Strength },
      { Kind: Statistic.Attribute, Attribute: Attribute.Strength }
    ];
    component.quantity = 10;
    fixture.detectChanges();
    const pickers = fixture.nativeElement.querySelectorAll('app-or-exp select') as NodeListOf<HTMLSelectElement>;

    pickers[0].selectedIndex = 1;
    pickers[0].dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(pickers[1].options[1].disabled).toBe(false);

    pickers[1].selectedIndex = 1;
    pickers[1].dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(component.isComplete).toBe(true);
    expect(component.experience).toEqual([
      { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 10 },
      { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 10 }
    ]);
  });

  it('identifies extra input requirements and builds trait sub-options', () => {
    const wildcardLanguage = {
      Kind: Statistic.Skill,
      Skill: Skill.Language,
      Subskill: '*'
    } as const;
    const exceptionalAttribute = { Kind: Statistic.Trait, Trait: Trait.ExceptionalAttribute } as const;
    const naturalAptitude = { Kind: Statistic.Trait, Trait: Trait.NaturalAptitude } as const;

    expect(component.needsExtra(wildcardLanguage)).toBe(true);
    expect(component.needsExtra({ ...wildcardLanguage, Subskill: 'English' })).toBe(false);
    expect(component.extraType(wildcardLanguage)).toBe('text');
    expect(component.extraType(exceptionalAttribute)).toBe('dropdown');
    expect(component.asOpts(exceptionalAttribute)).toHaveLength(8);
    expect(component.asOpts(naturalAptitude)).toHaveLength(Object.keys(Skill).filter(value => Number.isNaN(Number(value))).length);
  });

  it('renders duplicate wildcard freeform picks directly as labeled text inputs', () => {
    fixture.destroy();
    fixture = TestBed.createComponent(PickExpComponent);
    component = fixture.componentInstance;
    component.count = 2;
    component.options = [
      { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*' },
      { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*' }
    ];
    component.quantity = 10;
    fixture.detectChanges();

    const inputs = fixture.nativeElement.querySelectorAll('app-star-exp input') as NodeListOf<HTMLInputElement>;
    expect(fixture.nativeElement.querySelector('app-or-exp')).toBeNull();
    expect(inputs).toHaveLength(2);
    expect(inputs[0].id).not.toBe(inputs[1].id);
    expect(Array.from(fixture.nativeElement.querySelectorAll('app-star-exp label'), (label: Element) => label.textContent?.trim()))
      .toEqual(['Interest/', 'Interest/']);
    expect(Array.from(fixture.nativeElement.querySelectorAll('li'), (item: Element) => item.classList.contains('incomplete')))
      .toEqual([true, true]);

    inputs[0].value = 'Military History';
    inputs[0].dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    inputs[1].value = 'Local Politics';
    inputs[1].dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(component.isComplete).toBe(true);
    expect(Array.from(fixture.nativeElement.querySelectorAll('li'), (item: Element) => item.classList.contains('incomplete')))
      .toEqual([false, false]);
    expect(component.experience).toEqual([
      { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Military History', Quantity: 10 },
      { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Local Politics', Quantity: 10 }
    ]);
  });

  it('renders a subskill input when a freeform skill is selected from an OR option', () => {
    fixture.destroy();
    fixture = TestBed.createComponent(PickExpComponent);
    component = fixture.componentInstance;
    component.count = 1;
    component.options = [
      { Kind: Statistic.Skill, Skill: Skill.Art },
      { Kind: Statistic.Skill, Skill: Skill.Administration }
    ] as Stat[];
    component.quantity = 10;
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector('app-or-exp select') as HTMLSelectElement;
    select.selectedIndex = 1;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('app-star-exp input') as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(component.isComplete).toBe(false);

    input.value = 'Painting';
    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(component.isComplete).toBe(true);
    expect(component.experience).toEqual([{
      Kind: Statistic.Skill,
      Skill: Skill.Art,
      Subskill: 'Painting',
      Quantity: 10
    }]);
  });

  it('shows and hides the configured quantity', () => {
    expect(fixture.nativeElement.textContent).toContain('+10 EXP');
    const row = fixture.nativeElement.querySelector('.river-exp-row');
    expect(row.querySelector('.river-exp-value')?.textContent?.trim()).toBe('+10 EXP');

    component.showQuantity = false;
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('+10 EXP');
    expect(fixture.nativeElement.querySelector('.river-exp-row')).toBeNull();
  });
});
