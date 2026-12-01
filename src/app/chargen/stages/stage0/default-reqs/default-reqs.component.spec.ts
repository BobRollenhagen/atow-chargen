import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { DefaultReqsComponent } from './default-reqs.component';
import { AppModule } from '../../../../app.module';
import { AffiliationInfo } from '../../../../affiliation/affiliation';
import { Attribute, Book, EnumMap, Experience, Skill, Statistic, Trait } from '../../../../utils/common';

describe('DefaultReqsComponent', () => {
  let component: DefaultReqsComponent;
  let fixture: ComponentFixture<DefaultReqsComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppModule],
      declarations: [DefaultReqsComponent]
    });
    fixture = TestBed.createComponent(DefaultReqsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('requires a positive starting level in every attribute', () => {
    expect(component.reqs).toEqual({
      And: EnumMap(Attribute).map(attribute => ({
        Kind: Statistic.Attribute,
        Attribute: attribute,
        Op: '>',
        Level: 0
      }))
    });
  });

  it('adds the Federated Suns Intelligence req for the qualifying Natural Aptitude', () => {
    const affiliation: Pick<AffiliationInfo, 'Name' | 'Citation'> = {
      Name: 'Federated Suns',
      Citation: { Book: Book.FieldManual3085, Page: 1 }
    };
    const naturalAptitude: Experience = {
      Kind: Statistic.Trait,
      Trait: Trait.NaturalAptitude,
      Skill: Skill.Strategy,
      Quantity: 100
    };

    component.affiliation = affiliation;
    component.affiliationExperience = [naturalAptitude];

    expect(component.reqs).toEqual({
      And: [
        ...EnumMap(Attribute).map(attribute => ({
          Kind: Statistic.Attribute,
          Attribute: attribute,
          Op: '>',
          Level: 0
        })),
        {
          Kind: Statistic.Attribute,
          Attribute: Attribute.Intelligence,
          Op: '>=',
          Level: 4
        }
      ]
    });
  });

  it('renders the default reqs', () => {
    expect(fixture.nativeElement.textContent).not.toContain('All of:');
    expect(fixture.nativeElement.textContent).toContain('Strength > 0');
  });
});
