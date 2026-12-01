import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DefaultExpComponent } from './default-exp.component';
import { AppModule } from '../../../../app.module';
import { Attribute, EnumMap, Skill, Statistic } from '../../../../utils/common';

import { beforeEach, describe, expect, it } from 'vitest';

describe('DefaultExpComponent', () => {
  let component: DefaultExpComponent;
  let fixture: ComponentFixture<DefaultExpComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppModule],
      declarations: [DefaultExpComponent]
    });
    fixture = TestBed.createComponent(DefaultExpComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
  it('grants 100 experience to each attribute exactly once', () => {
    const attributeExperience = component.defaultExperience.filter(exp =>
      'Kind' in exp && exp.Kind === Statistic.Attribute
    );

    expect(attributeExperience).toHaveLength(EnumMap(Attribute).length);
    EnumMap(Attribute).forEach(attribute => {
      expect(attributeExperience).toContainEqual({
        Kind: Statistic.Attribute,
        Attribute: attribute,
        Quantity: 100
      });
    });
  });

  it('grants the expected starting skill experience', () => {
    expect(component.defaultExperience).toContainEqual({
      Kind: Statistic.Skill,
      Skill: Skill.Language,
      Subskill: 'English',
      Quantity: 20
    });
    expect(component.defaultExperience).toContainEqual({
      Kind: Statistic.Skill,
      Skill: Skill.Perception,
      Quantity: 10
    });
    expect(component.defaultExperience).toHaveLength(10);
  });

  it('calculates the subtotal for default experience', () => {
    expect(component.subtotal).toBe(830);
  });

  it('includes additional experience in the subtotal', () => {
    component.additionalExperience = 20;

    expect(component.subtotal).toBe(850);
  });

  it('renders the experience entries and citation', () => {
    const listItems = Array.from(
      fixture.nativeElement.querySelectorAll('li') as NodeListOf<HTMLLIElement>
    ).map(item => item.textContent?.replace(/\u200B/g, '').trim());

    expect(listItems).toHaveLength(10);
    expect(listItems).toContain('Strength +100 EXP');
    expect(listItems).toContain('Language/English +20 EXP');
    expect(listItems).toContain('Perception +10 EXP');
    const subtotal = fixture.nativeElement.querySelector('h4') as HTMLElement;
    const list = fixture.nativeElement.querySelector('ul') as HTMLElement;
    expect(subtotal.textContent).toBe('Subtotal: 830');
    expect(subtotal.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('See A Time Of War, pg: 52');
  });
});