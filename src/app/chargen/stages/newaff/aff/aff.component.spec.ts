import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../../../app.module';
import { PrimaryAffiliation } from '../../../../rules-engine/rules';
import { provideTestRules, testRules, year } from '../../../../rules-engine/testing/fixtures';
import { chooseText, one } from '../../../../testing/dom';
import { AffComponent } from './aff.component';

describe('AffComponent', () => {
  let fixture: ComponentFixture<AffComponent>;
  let component: AffComponent;
  let changes: (PrimaryAffiliation | undefined)[];

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [AppModule], providers: [provideTestRules()] });
    fixture = TestBed.createComponent(AffComponent);
    component = fixture.componentInstance;
    const affiliations = testRules().affiliations(year(100));
    const flexible: PrimaryAffiliation = { ...affiliations[1], FlexibleExperience: { Quantity: 40, Options: [{ Stat: 'attribute:might' }, { Stat: 'attribute:wit' }] } };
    fixture.componentRef.setInput('affiliations', [affiliations[0], flexible]);
    changes = [];
    component.affiliationChanged.subscribe(affiliation => changes.push(affiliation));
    fixture.detectChanges();
  });

  it('shows the chosen affiliation with its citation, subtotal and experience', async () => {
    await chooseText(fixture, '#aff', 'North');
    expect(changes.map(affiliation => affiliation?.Id)).toEqual(['affiliation:north']);
    expect(fixture.nativeElement.textContent).toContain('See Core, pg: 10');
    expect(one(fixture, 'h4.river-exp-total .river-exp-value').textContent).toBe('120');
    expect(component.isComplete).toBe(true);
  });

  it('fills the affiliation’s own bindings into its experience', async () => {
    await chooseText(fixture, '#aff', 'North');
    expect(component.currentExperience).toContainEqual({ Stat: 'skill:lore', Params: { subskill: 'north' }, Quantity: 20 });
  });

  it('asks how to share out flexible XP', async () => {
    await chooseText(fixture, '#aff', 'South');
    expect(component.currentFlexibleExperience?.Quantity).toBe(40);
    expect(component.isComplete).toBe(false);
  });
});
