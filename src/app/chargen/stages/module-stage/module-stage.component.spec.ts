import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../../app.module';
import { Award } from '../../../rules-engine/experience';
import { ModuleEntity, RulesFiles } from '../../../rules-engine/rules-data';
import { RulesService } from '../../../rules-engine/rules.service';
import { provideTestRules, testRules, testWorld, year } from '../../../rules-engine/testing/fixtures';
import { TagId } from '../../../rules-engine/tags/tags';
import { all, chooseText, one, optionTexts, settle } from '../../../testing/dom';
import { RngService } from '../../../utils/rng.service';
import { AffiliationChoice } from '../affiliation-choice';
import { ModuleStageComponent } from './module-stage.component';

describe('ModuleStageComponent', () => {
  let fixture: ComponentFixture<ModuleStageComponent>;
  let component: ModuleStageComponent;
  let completions: Award[][];

  const [north, south] = testRules().affiliations(year(100));
  const northCoast: AffiliationChoice = { affiliation: north, subaffiliation: north.Subaffiliations[0] };

  type Setup = { affiliation?: AffiliationChoice, priorTags?: TagId[], startingYear?: number, birthYear?: number };
  const create = async (stage: number, setup: Setup = {}) => {
    fixture = TestBed.createComponent(ModuleStageComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('stage', stage);
    fixture.componentRef.setInput('startingYear', new BehaviorSubject(year(setup.startingYear ?? 100)));
    fixture.componentRef.setInput('affiliation', setup.affiliation ?? northCoast);
    fixture.componentRef.setInput('priorTags', setup.priorTags ?? []);
    fixture.componentRef.setInput('birthYear', year(setup.birthYear ?? 100));
    completions = [];
    component.complete.subscribe(experience => completions.push(experience));
    await settle(fixture);
  };

  /** Accepts the life event, which the dice make one without XP. */
  const acceptLifeEvent = async () => {
    one<HTMLInputElement>(fixture, '#accept').click();
    await settle(fixture);
  };

  beforeEach(() => {
    let die = 0;
    TestBed.configureTestingModule({
      imports: [AppModule],
      providers: [provideTestRules(), { provide: RngService, useValue: { Roll: () => (die++ % 2) + 3 } }]
    });
  });

  it('offers the modules the character’s tags allow', async () => {
    await create(1);
    expect(optionTexts(one(fixture, '#bkg1'))).toEqual(['Farm', 'Manor', 'Harbour']);
    await create(1, { affiliation: { affiliation: south } });
    expect(optionTexts(one(fixture, '#bkg1'))).toEqual(['Farm']);
  });

  it('shows the chosen module’s XP and when the stage ends', async () => {
    await create(1, { birthYear: 100 });
    await chooseText(fixture, '#bkg1', 'Manor');
    expect(component.subtotal).toBe(50);
    expect(component.affYear).toBe(106);
    expect(component.stageCompletionAge).toBe(6);
    expect(one(fixture, '.stage-timeline').textContent).toContain('End year: 106');
    expect(component.grantedTags).toEqual(['module-1:manor', 'upbringing:privileged', 'stage:1']);
  });

  it('is complete once the module and the life event are', async () => {
    await create(1);
    let endYear: number | undefined;
    component.affYearChanged.subscribe(year => endYear = year);
    await chooseText(fixture, '#bkg1', 'Farm');
    expect(component.isComplete).toBe(false);
    await acceptLifeEvent();
    expect(component.isComplete).toBe(true);
    expect(completions.at(-1)).toEqual([{ Stat: 'attribute:might', Quantity: 50 }]);
    expect(endYear).toBe(106);
  });

  it('offers a module from another stage when its condition holds, lasting until an age', async () => {
    await create(2, { birthYear: 94 });
    expect(optionTexts(one(fixture, '#bkg2'))).toEqual(['Schooling']);
    await create(2, { birthYear: 94, priorTags: ['module-1:manor', 'upbringing:privileged', 'stage:1'] });
    expect(optionTexts(one(fixture, '#bkg2'))).toEqual(['Schooling', 'Job']);
    await chooseText(fixture, '#bkg2', 'Job');
    expect(component.affYear).toBe(112);
  });

  it('asks for an option when the module has some', async () => {
    await create(4);
    await chooseText(fixture, '#bkg4', 'Job');
    expect(optionTexts(one(fixture, '#bkgopt4'))).toEqual(['Night shift']);
    await acceptLifeEvent();
    expect(component.isComplete).toBe(false);
    await chooseText(fixture, '#bkgopt4', 'Night shift');
    expect(component.affYear).toBe(105);
    expect(component.isComplete).toBe(true);
    expect(component.experience).toEqual([
      { Stat: 'skill:craft', Params: { subskill: 'wood' }, Quantity: 30 },
      { Stat: 'trait:fortune', Quantity: 10 }
    ]);
    expect(component.grantedTags).toEqual(['module-4:job', 'stage:4']);
  });

  it('says when another module is picked', async () => {
    await create(1);
    let changes = 0;
    component.selectionChanged.subscribe(() => changes++);
    await chooseText(fixture, '#bkg1', 'Farm');
    await chooseText(fixture, '#bkg1', 'Manor');
    expect(changes).toBe(2);
  });

  it('can change affiliation at the end of the stage', async () => {
    await create(1);
    const changed: AffiliationChoice[] = [];
    component.affiliationChanged.subscribe(choice => changed.push(choice));
    await chooseText(fixture, '#bkg1', 'Farm');
    one<HTMLInputElement>(fixture, '#changeAff1').dispatchEvent(new Event('change'));
    await settle(fixture);
    expect(component.changeAffState).toBe('on');
    expect(component.currentAffiliation).toBe(northCoast);
    expect(optionTexts(one(fixture, 'app-newaff #aff'))).toEqual(['South']);

    await chooseText(fixture, 'app-newaff #aff', 'South');
    expect(component.currentAffiliation.affiliation.Id).toBe('affiliation:south');
    expect(changed.at(-1)?.affiliation.Id).toBe('affiliation:south');
    expect(component.affiliationExperience).toEqual([{ Stat: 'attribute:wit', Quantity: 50 }]);
    expect(component.reqs).toEqual([{ Stat: 'attribute:wit', Op: '>=', Level: 2 }]);
    expect(all(fixture, 'app-newaff').length).toBe(1);
  });

  describe('conditional XP', () => {
    const errand: ModuleEntity = {
      Id: 'module-4:errand', Stage: 4,
      Timeline: [{
        From: 1,
        Add: {
          Label: 'Errand', Cost: 50, Duration: 2,
          Experience: [{ Stat: 'attribute:might', Quantity: 20 }, { Stat: 'attribute:wit', Quantity: 15, If: { Tag: 'region:core' } }]
        }
      }]
    };
    const world: RulesFiles = { ...testWorld, modules: { Modules: [...testWorld.modules.Modules, errand] } };
    const bonus = { Stat: 'attribute:wit', Quantity: 15 };

    beforeEach(() => {
      TestBed.overrideProvider(RulesService, { useFactory: () => testRules(world) });
    });

    it('is decided by the affiliation the stage starts with', async () => {
      await create(4);
      await chooseText(fixture, '#bkg4', 'Errand');
      expect(component.moduleExperience).toContainEqual(bonus);
      await create(4, { affiliation: { affiliation: south } });
      await chooseText(fixture, '#bkg4', 'Errand');
      expect(component.moduleExperience).not.toContainEqual(bonus);
    });

    it('stays when the character changes affiliation at the end of the stage', async () => {
      await create(4);
      await chooseText(fixture, '#bkg4', 'Errand');
      one<HTMLInputElement>(fixture, '#changeAff4').dispatchEvent(new Event('change'));
      await settle(fixture);
      await chooseText(fixture, 'app-newaff #aff', 'South');
      expect(component.currentAffiliation.affiliation.Id).toBe('affiliation:south');
      expect(component.moduleExperience).toContainEqual(bonus);
    });
  });
});
