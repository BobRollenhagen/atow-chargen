import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../../../app.module';
import { Requirement } from '../../../../rules-engine/rules-data';
import { provideTestRules } from '../../../../rules-engine/testing/fixtures';
import { DefaultReqsComponent } from './default-reqs.component';

describe('DefaultReqsComponent', () => {
  let fixture: ComponentFixture<DefaultReqsComponent>;
  let component: DefaultReqsComponent;

  const defaults: Requirement = { And: [{ Stat: 'attribute:might', Op: '>=', Level: 1 }, { Stat: 'attribute:wit', Op: '>=', Level: 1 }] };
  const conditional: Requirement = {
    If: [{ Stat: 'trait:fortune', Op: '>=', Exp: 100 }],
    Then: [{ Stat: 'attribute:wit', Op: '>=', Level: 4 }]
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [AppModule], providers: [provideTestRules()] });
    fixture = TestBed.createComponent(DefaultReqsComponent);
    component = fixture.componentInstance;
  });

  it('shows what every character must meet', () => {
    fixture.detectChanges();
    expect(component.reqs).toEqual({ And: [defaults] });
    expect(fixture.nativeElement.textContent).toContain('Might');
  });

  it('adds what a condition asks once the affiliation’s XP meets it', () => {
    fixture.componentRef.setInput('affiliationReqs', [conditional]);
    fixture.componentRef.setInput('affiliationExperience', [{ Stat: 'trait:fortune', Quantity: 100 }]);
    fixture.detectChanges();
    expect(component.reqs).toEqual({ And: [defaults, { Stat: 'attribute:wit', Op: '>=', Level: 4 }] });
  });

  it('leaves out a condition the affiliation’s XP does not meet', () => {
    fixture.componentRef.setInput('affiliationReqs', [conditional]);
    fixture.componentRef.setInput('affiliationExperience', []);
    fixture.detectChanges();
    expect(component.reqs).toEqual({ And: [defaults] });
  });
});
