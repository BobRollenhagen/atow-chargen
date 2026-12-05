import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../../app.module';
import { Character, Option } from '../../../character/character';
import { provideTestRules } from '../../../rules-engine/testing/fixtures';
import { chooseText, one, optionTexts, settle } from '../../../testing/dom';
import { VitalsComponent } from './vitals.component';

/* The test setting's limits: years 1 to 200, starting in 100 at age 20, at least 16. */
describe('VitalsComponent', () => {
  let component: VitalsComponent;
  let fixture: ComponentFixture<VitalsComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [AppModule], providers: [provideTestRules()] });
    fixture = TestBed.createComponent(VitalsComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('character', new Character({ Option: Option.Create }));
    await settle(fixture);
  });

  it('starts from the rules’ defaults and limits', () => {
    expect(component.startingYear).toBe(100);
    expect(component.startingAge).toBe(20);
    expect(component.yearOfBirth).toBe(80);
    expect(component.targetExperience).toBe(5000);
    const startingYear = one<HTMLInputElement>(fixture, '#startingYear');
    expect([startingYear.min, startingYear.max]).toEqual(['17', '200']);
    expect(one<HTMLInputElement>(fixture, '#startingAge').min).toBe('16');
    expect(one<HTMLInputElement>(fixture, '#targetExperience').min).toBe('3000');
    expect([one<HTMLInputElement>(fixture, '#birthYear').min, one<HTMLInputElement>(fixture, '#birthYear').max]).toEqual(['1', '84']);
  });

  it('announces the starting and birth years', () => {
    const years: number[] = [];
    component.birthYearChanged.subscribe(year => years.push(year));
    component.startingYearChanged.subscribe(year => years.push(year));
    expect(years).toEqual([80, 100]);
  });

  it('keeps the starting age at least the minimum', () => {
    component.startingAge = 10;
    expect(component.startingAge).toBe(16);
  });

  it('persists a changed character name and emits the character', async () => {
    let emitted: Character | undefined;
    component.characterChanged.subscribe(character => emitted = character);
    const name = one<HTMLInputElement>(fixture, '#name');
    name.value = 'Mira';
    name.dispatchEvent(new Event('change'));
    await settle(fixture);
    expect(component.character.Name).toBe('Mira');
    expect(emitted).toBe(component.character);
  });

  it('offers the rules’ archetypes and emits the one chosen', async () => {
    const chosen: string[] = [];
    component.archtypeChanged.subscribe(id => chosen.push(id));
    expect(optionTexts(one(fixture, '#archtype'))).toEqual(['Hero']);
    await chooseText(fixture, '#archtype', 'Hero');
    expect(chosen).toEqual(['archetype:hero']);
  });

  describe('keeps the birth year before the starting year', () => {
    it('when the birth year changes', () => {
      component.startingYear = 120;
      component.yearOfBirth = 150;
      expect(component.yearOfBirth).toBeLessThan(component.startingYear);
      expect(component.startingAge).toBe(component.startingYear - component.yearOfBirth);
    });

    it('when the starting age changes', () => {
      component.startingYear = 120;
      component.startingAge = 21;
      const born = component.yearOfBirth;
      component.startingAge += 4;
      expect(component.yearOfBirth).toBe(born - 4);
      component.startingAge -= 5;
      expect(component.yearOfBirth).toBe(born + 1);
    });

    it('when the starting year moves, by moving the age with it', () => {
      component.startingYear = 120;
      const age = component.startingAge;
      component.startingYear += 1;
      expect(component.startingAge).toBe(age + 1);
    });

    [21, 16].forEach(age => it(`when the starting year moves back from age ${age}`, () => {
      component.startingYear = 120;
      component.startingAge = age;
      component.startingYear -= 1;
      expect(component.startingAge).toBeLessThanOrEqual(age);
      expect(component.startingAge).toBeGreaterThanOrEqual(16);
    }));
  });

  it('updates from the inputs', async () => {
    const startAge = one<HTMLInputElement>(fixture, '#startingAge');
    startAge.valueAsNumber = 30;
    startAge.dispatchEvent(new Event('change'));
    await settle(fixture);
    expect(component.yearOfBirth).toBe(70);
    const birthYear = one<HTMLInputElement>(fixture, '#birthYear');
    birthYear.valueAsNumber = 90;
    birthYear.dispatchEvent(new Event('change'));
    await settle(fixture);
    expect(component.startingAge).toBe(16);
  });
});
