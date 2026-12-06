import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../../app.module';
import { provideTestRules, testRules, year } from '../../../rules-engine/testing/fixtures';
import { TagId } from '../../../rules-engine/tags/tags';
import { all, chooseText, one, optionTexts, settle } from '../../../testing/dom';
import { RngService } from '../../../utils/rng.service';
import { Stage3Component } from './stage3.component';

describe('Stage3Component', () => {
  let fixture: ComponentFixture<Stage3Component>;
  let component: Stage3Component;
  let endingYear: BehaviorSubject<number>;

  const [north] = testRules().affiliations(year(100));

  const create = async (priorTags: TagId[] = [], ending = 200) => {
    endingYear = new BehaviorSubject(ending);
    fixture = TestBed.createComponent(Stage3Component);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('startingYear', new BehaviorSubject(100));
    fixture.componentRef.setInput('endingYear', endingYear);
    fixture.componentRef.setInput('affiliation', { primary: north });
    fixture.componentRef.setInput('priorTags', priorTags);
    fixture.componentRef.setInput('birthYear', 82);
    await settle(fixture);
  };

  const button = (text: string) => all<HTMLButtonElement>(fixture, 'button').find(element => element.textContent?.trim() === text);

  beforeEach(() => {
    let die = 0;
    TestBed.configureTestingModule({
      imports: [AppModule],
      providers: [provideTestRules(), { provide: RngService, useValue: { Roll: () => (die++ % 2) + 3 } }]
    });
  });

  it('starts with a field of the first level', async () => {
    await create();
    expect(optionTexts(one(fixture, '#bkg3'))).toEqual(['Academy']);
    await chooseText(fixture, '#bkg3', 'Academy');
    expect(component.fieldSelections).toEqual([{ level: 'basic' }]);
    expect(one(fixture, '#field-0').title).toBe('Basic Field 1');
    expect(optionTexts(one(fixture, '#field-0'))).toEqual(['Woodwork']);
  });

  it('gives the school’s and the field’s XP, and their tags', async () => {
    await create();
    await chooseText(fixture, '#bkg3', 'Academy');
    await chooseText(fixture, '#field-0', 'Woodwork');
    expect(component.affYear).toBe(102);
    expect(component.fieldSubtotal(component.fieldSelections[0])).toBe(60);
    expect(component.grantedTags).toEqual(['school:academy', 'field:woodwork', 'field-level:basic', 'stage:3']);
    one<HTMLInputElement>(fixture, '#accept').click();
    await settle(fixture);
    expect(component.isComplete).toBe(true);
    expect(component.experience).toEqual([
      { Stat: 'attribute:wit', Quantity: 40 },
      { Stat: 'skill:craft', Params: { subskill: 'wood' }, Quantity: 30 },
      { Stat: 'skill:running', Quantity: 30 }
    ]);
  });

  it('offers a field that builds on one chosen before it at the same school', async () => {
    await create();
    await chooseText(fixture, '#bkg3', 'Academy');
    expect(component.canOfferField('advanced')).toBe(false);
    await chooseText(fixture, '#field-0', 'Woodwork');
    button('Add Advanced Field')!.click();
    await settle(fixture);
    expect(optionTexts(one(fixture, '#field-1'))).toEqual(['Smithing']);
    await chooseText(fixture, '#field-1', 'Smithing');
    expect(component.fieldReq(component.fieldSelections[1])).toBeUndefined();
    expect(component.reqs).toEqual([]);
    expect(component.affYear).toBe(105);
    expect(component.grantedTags).toContain('field-level:advanced');
  });

  it('removes a field and any that needed its level', async () => {
    await create();
    await chooseText(fixture, '#bkg3', 'Academy');
    await chooseText(fixture, '#field-0', 'Woodwork');
    button('Add Advanced Field')!.click();
    await settle(fixture);
    component.removeField(component.fieldSelections[1]);
    await settle(fixture);
    expect(component.fieldSelections.map(selection => selection.level)).toEqual(['basic']);
  });

  it('adds no field that would end after the character’s starting year', async () => {
    await create([], 104);
    await chooseText(fixture, '#bkg3', 'Academy');
    await chooseText(fixture, '#field-0', 'Woodwork');
    expect(component.canOfferField('advanced')).toBe(true);
    expect(component.canAddField('advanced')).toBe(false);
    expect(button('Add Advanced Field')!.disabled).toBe(true);
  });

  it('marks schools whose first field would end too late', async () => {
    await create([], 101);
    const academy = [...one<HTMLSelectElement>(fixture, '#bkg3').options].find(option => option.textContent?.trim() === 'Academy');
    expect(academy?.disabled).toBe(true);
  });

  it('saves the school and its fields and restores them in order', async () => {
    await create();
    await chooseText(fixture, '#bkg3', 'Academy');
    await chooseText(fixture, '#field-0', 'Woodwork');
    button('Add Advanced Field')!.click();
    await settle(fixture);
    await chooseText(fixture, '#field-1', 'Smithing');
    one<HTMLInputElement>(fixture, '#accept').click();
    await settle(fixture);
    const saved = component.snapshot();
    const experience = component.experience;
    expect(saved).toMatchObject({ stage: 3, school: 'school:academy', fields: [
      { level: 'basic', field: 'field:woodwork' }, { level: 'advanced', field: 'field:smithing' }
    ] });

    await create();
    const problems: string[] = [];
    component.restore(saved, problem => problems.push(problem));
    await settle(fixture);
    expect(problems).toEqual([]);
    expect(component.snapshot()).toEqual(saved);
    expect(component.experience).toEqual(experience);
    expect(component.isComplete).toBe(true);
  });
});
