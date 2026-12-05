import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../app.module';
import { Character, Option } from '../../character/character';
import { provideTestRules, year } from '../../rules-engine/testing/fixtures';
import { all, choose, chooseText, one, optionTexts, settle } from '../../testing/dom';
import { RngService } from '../../utils/rng.service';
import { CharacterComponent } from './character.component';

/*
 * Walks a character through the test setting: born in 80 (starting in 100 at
 * age 20), to the northern realm's coast, through two childhood stages and
 * into a real-life stage. The dice always make a life event without XP.
 */
describe('CharacterComponent', () => {
  let fixture: ComponentFixture<CharacterComponent>;
  let component: CharacterComponent;

  const stage = (index: number) => all(fixture, 'app-module-stage, app-stage3')[index];
  const select = (host: Element, selector: string) => host.querySelector<HTMLSelectElement>(selector)!;
  const acceptLifeEvent = async (host: Element) => {
    host.querySelector<HTMLInputElement>('#accept')!.click();
    await settle(fixture);
  };

  const finishStageZero = async () => {
    await chooseText(fixture, 'app-stage0 #aff', 'North');
    await chooseText(fixture, 'app-stage0 #subaff', 'Coast');
    await choose(fixture, 'app-stage0 li.lang select[title="or"]', 1);
  };

  const finishChildhood = async () => {
    await finishStageZero();
    await chooseText(fixture, select(stage(0), '#bkg1'), 'Manor');
    await acceptLifeEvent(stage(0));
    await chooseText(fixture, select(stage(1), '#bkg2'), 'Schooling');
    await choose(fixture, select(stage(1), 'select[title="or"]'), 2);
    await acceptLifeEvent(stage(1));
  };

  beforeEach(async () => {
    let die = 0;
    TestBed.configureTestingModule({
      imports: [AppModule],
      providers: [provideTestRules(), { provide: RngService, useValue: { Roll: () => (die++ % 2) + 3 } }]
    });
    fixture = TestBed.createComponent(CharacterComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('character', new Character({ Option: Option.Create }));
    await settle(fixture);
  });

  it('starts with the XP every character gets and what every character must meet', () => {
    expect(component.TotalExp).toBe(25);
    expect(component.Experience).toEqual([{ Stat: 'attribute:might', Quantity: 25 }]);
    expect(component.ReqsForDisplay).toEqual([
      { Stat: 'attribute:might', Op: '>=', Level: 1 },
      { Stat: 'attribute:wit', Op: '>=', Level: 1 }
    ]);
    expect(all(fixture, 'app-module-stage').length).toBe(0);
  });

  it('adds up the XP of stage 0 and shows stage 1 once it is complete', async () => {
    await chooseText(fixture, 'app-stage0 #aff', 'North');
    expect(stage(0).hidden).toBe(true);
    await chooseText(fixture, 'app-stage0 #subaff', 'Coast');
    await choose(fixture, 'app-stage0 li.lang select[title="or"]', 1);
    expect(stage(0).hidden).toBe(false);
    expect(component.TotalExp).toBe(175);
    expect(component.Experience).toEqual([
      { Stat: 'attribute:might', Quantity: 125 },
      { Stat: 'skill:lore', Params: { subskill: 'north' }, Quantity: 20 },
      { Stat: 'skill:running', Quantity: 10 },
      { Stat: 'skill:language', Params: { language: 'Northern' }, Quantity: 20 }
    ]);
    expect(optionTexts(select(stage(0), '#bkg1'))).toEqual(['Farm', 'Manor', 'Harbour']);
  });

  it('passes tags forward, so later stages offer what earlier choices allow', async () => {
    await finishStageZero();
    await chooseText(fixture, select(stage(0), '#bkg1'), 'Manor');
    expect(optionTexts(select(stage(1), '#bkg2'))).toEqual(['Schooling', 'Job']);
    await chooseText(fixture, select(stage(0), '#bkg1'), 'Farm');
    expect(optionTexts(select(stage(1), '#bkg2'))).toEqual(['Schooling']);
  });

  it('suggests life-event modifiers from every stage’s tags', async () => {
    await finishStageZero();
    expect(component.modifiersFor(year(80), component.stageOne!.affiliation)).toEqual([]);
    await chooseText(fixture, select(stage(0), '#bkg1'), 'Manor');
    expect(component.modifiersFor(year(80), component.stageOne!.affiliation)).toEqual([{ label: 'Privileged upbringing', value: 1 }]);
    expect(stage(0).querySelector('.modifier-list')?.textContent).toContain('Privileged upbringing (+1)');
  });

  it('adds real-life stages after childhood, one at a time', async () => {
    await finishChildhood();
    expect(component.stageTwo?.affYear).toBe(92);
    expect(component.canAddRealLifeStage).toBe(true);
    one<HTMLInputElement>(fixture, 'input[title="AddStage4"]').click();
    await settle(fixture);
    expect(component.RealLife.map(entry => entry.stage)).toEqual([4]);
    expect(stage(2).querySelector('.stage-timeline')?.textContent).toContain('Start year: 92');
    expect(one<HTMLInputElement>(fixture, 'input[title="AddStage3"]').disabled).toBe(true);

    await chooseText(fixture, select(stage(2), '#bkg4'), 'Job');
    await chooseText(fixture, select(stage(2), '#bkgopt4'), 'Night shift');
    await acceptLifeEvent(stage(2));
    expect(one<HTMLInputElement>(fixture, 'input[title="AddStage3"]').disabled).toBe(false);
    expect(component.grantedTags).toEqual([
      'module-1:manor', 'upbringing:privileged', 'stage:1', 'module-2:schooling', 'stage:2', 'module-4:job', 'stage:4'
    ]);
    expect(component.TotalExp).toBe(175 + 50 + 25 + 30 + 10);

    one<HTMLInputElement>(fixture, 'input[title="Remove"]').click();
    await settle(fixture);
    expect(component.RealLife).toEqual([]);
  });

  it('drops the real-life stages when stage 2 changes', async () => {
    await finishChildhood();
    one<HTMLInputElement>(fixture, 'input[title="AddStage3"]').click();
    await settle(fixture);
    expect(all(fixture, 'app-stage3').length).toBe(1);
    await chooseText(fixture, select(stage(1), '#bkg2'), 'Job');
    expect(component.RealLife).toEqual([]);
  });

  it('halves both affiliations’ XP when the character changes affiliation in stage 2', async () => {
    await finishStageZero();
    await chooseText(fixture, select(stage(0), '#bkg1'), 'Farm');
    await acceptLifeEvent(stage(0));
    await chooseText(fixture, select(stage(1), '#bkg2'), 'Schooling');
    stage(1).querySelector<HTMLInputElement>('#changeAff2')!.dispatchEvent(new Event('change'));
    await settle(fixture);
    await chooseText(fixture, select(stage(1), 'app-newaff #aff'), 'South');
    expect(component.affiliationExperience).toEqual([
      { Stat: 'attribute:might', Quantity: 50 },
      { Stat: 'skill:lore', Params: { subskill: 'north' }, Quantity: 10 },
      { Stat: 'skill:running', Quantity: 5 },
      { Stat: 'attribute:wit', Quantity: 25 }
    ]);
    expect(component.currentAffiliation?.affiliation.Id).toBe('affiliation:south');
    expect(component.ReqsForDisplay).toContainEqual({ Stat: 'attribute:wit', Op: '>=', Level: 2 });
  });

  it('gives the new affiliation’s XP in place of the first one’s on a change in stage 1, as the rule files set', async () => {
    await finishStageZero();
    await chooseText(fixture, select(stage(0), '#bkg1'), 'Farm');
    stage(0).querySelector<HTMLInputElement>('#changeAff1')!.dispatchEvent(new Event('change'));
    await settle(fixture);
    await chooseText(fixture, select(stage(0), 'app-newaff #aff'), 'South');
    expect(component.affiliationExperience).toEqual([{ Stat: 'attribute:wit', Quantity: 50 }]);
  });

  it('titles each stage from the rule files', async () => {
    await finishStageZero();
    expect(one(fixture, 'app-stage0 h1').textContent).toContain('Stage 0 - Arrival');
    expect(stage(0).querySelector('h1')!.textContent).toContain('Stage 1 - Small Years');
    expect(stage(0).textContent).toContain('Pick where the character grew up.');
    await chooseText(fixture, select(stage(0), '#bkg1'), 'Farm');
    await acceptLifeEvent(stage(0));
    expect(stage(1).querySelector('h1')!.textContent).toContain('Stage 2 - Growing Up');
  });
});
