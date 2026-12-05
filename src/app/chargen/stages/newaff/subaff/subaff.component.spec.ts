import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../../../app.module';
import { provideTestRules, testRules, year } from '../../../../rules-engine/testing/fixtures';
import { chooseText, one } from '../../../../testing/dom';
import { SubaffComponent } from './subaff.component';

describe('SubaffComponent', () => {
  let fixture: ComponentFixture<SubaffComponent>;
  let component: SubaffComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [AppModule], providers: [provideTestRules()] });
    fixture = TestBed.createComponent(SubaffComponent);
    component = fixture.componentInstance;
  });

  it('is complete and hidden when there is nothing to choose', async () => {
    fixture.componentRef.setInput('subaffiliations', []);
    fixture.detectChanges();
    expect(component.isComplete).toBe(true);
    expect((fixture.nativeElement.firstElementChild as HTMLElement).hidden).toBe(true);
  });

  it('gives the chosen subaffiliation’s experience', async () => {
    fixture.componentRef.setInput('subaffiliations', testRules().affiliations(year(100))[0].Subaffiliations);
    fixture.componentRef.setInput('bindings', { home: 'north' });
    fixture.detectChanges();
    expect(component.isComplete).toBe(false);
    await chooseText(fixture, '#subaff', 'Coast');
    expect(component.isComplete).toBe(true);
    expect(component.experience).toEqual([{ Stat: 'skill:running', Quantity: 10 }]);
    expect(one(fixture, '.river-exp-value').textContent).toBe('10');
  });
});
