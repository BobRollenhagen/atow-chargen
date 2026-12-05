import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { AppModule } from '../../../../app.module';
import { provideTestRules, testWorld } from '../../../../rules-engine/testing/fixtures';
import { all, one } from '../../../../testing/dom';
import { DefaultExpComponent } from './default-exp.component';

describe('DefaultExpComponent', () => {
  let fixture: ComponentFixture<DefaultExpComponent>;

  const create = (files = testWorld) => {
    TestBed.configureTestingModule({ imports: [AppModule], providers: [provideTestRules(files)] });
    fixture = TestBed.createComponent(DefaultExpComponent);
    fixture.detectChanges();
  };

  it('lists the XP every character starts with', async () => {
    create();
    expect(fixture.componentInstance.defaultExperience).toEqual([{ Stat: 'attribute:might', Quantity: 25 }]);
    expect(all(fixture, 'li').map(item => item.textContent?.replace(/\s+/g, ' ').trim())).toEqual(['Might +25 EXP']);
  });

  it('adds extra XP, such as a language, to the subtotal', async () => {
    create();
    fixture.componentRef.setInput('additionalExperience', 20);
    fixture.detectChanges();
    expect(one(fixture, '.river-exp-value').textContent).toBe('45');
  });

  it('refuses default XP that leaves something to choose', async () => {
    expect(() => create({ ...testWorld, defaults: { ...testWorld.defaults, Experience: [{ Stat: 'skill:craft', Quantity: 10 }] } }))
      .toThrow(/leaves a parameter to choose/);
  });
});
