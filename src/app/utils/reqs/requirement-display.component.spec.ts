import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppModule } from '../../app.module';
import { Attribute, Skill, Statistic, Trait } from '../common';
import { ReqDisplayComponent } from './requirement-display.component';

import { beforeEach, describe, expect, it } from 'vitest';

describe('ReqDisplayComponent', () => {
  let component: ReqDisplayComponent;
  let fixture: ComponentFixture<ReqDisplayComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [AppModule] });
    fixture = TestBed.createComponent(ReqDisplayComponent);
    component = fixture.componentInstance;
  });

  it('renders nested all-of and counted groups with indented entries', () => {
    component.requirement = {
      And: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op: '>=', Level: 4 },
        {
          Or: [
            {
              And: [
                { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op: '>=', Level: 4 },
                { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op: '>=', Level: 3 }
              ]
            },
            { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op: '>=', Level: 3 }
          ]
        },
        {
          Or: [
            { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 2 },
            { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Op: '>=', Level: 2 },
            { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Op: '>=', Level: 1 }
          ],
          Count: 2
        }
      ]
    };
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h4')?.textContent).toBe('Requirments');
    expect(fixture.nativeElement.querySelectorAll('.top-level-requirements > li')).toHaveLength(3);
    expect(Array.from(fixture.nativeElement.querySelectorAll('.group-label'), (element: Element) => element.textContent))
      .toEqual(['One of:', '2 of:']);
    expect(fixture.nativeElement.querySelectorAll('.requirement-group')).toHaveLength(3);
    expect(fixture.nativeElement.querySelectorAll('ul.and-children')).toHaveLength(1);
    expect(fixture.nativeElement.querySelectorAll('ul > li')).toHaveLength(10);
  });

  it('wraps compact requirements in their group for hover highlighting', () => {
    component.requirement = {
      Or: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op: '>=', Level: 4 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op: '>=', Level: 3 }
      ]
    };
    component.compact = true;
    fixture.detectChanges();

    const group = fixture.nativeElement.querySelector('.compact-group') as HTMLElement;
    expect(group.querySelector('.compact-group-label')?.textContent).toBe('One of:');
    expect(group.querySelectorAll('app-requirement-display')).toHaveLength(2);
  });

  it('aligns full-size stat operators and values separately from their labels', () => {
    component.requirement = {
      Kind: Statistic.Attribute,
      Attribute: Attribute.Strength,
      Op: '>=',
      Level: 4
    };
    fixture.detectChanges();

    const stat = fixture.nativeElement.querySelector('.requirement-stat');
    expect(stat.querySelector('.requirement-label')?.textContent?.trim()).toBe('Strength');
    expect(stat.querySelector('.requirement-operator')?.textContent).toBe('>= 4');
  });

  it('renders conditional alternatives as indented bullets and starts Then on a separate line', () => {
    component.requirement = {
      If: [{
        Or: [
          { Kind: Statistic.Trait, Trait: Trait.NaturalAptitude, Skill: Skill.Protocol, Op: '>', Level: 0 },
          { Kind: Statistic.Trait, Trait: Trait.NaturalAptitude, Skill: Skill.Strategy, Op: '>', Level: 0 }
        ]
      }],
      Then: [{ Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op: '>', Level: 4 }]
    };
    fixture.detectChanges();

    const conditionalIf = fixture.nativeElement.querySelector('.conditional-if');
    const conditionalThen = fixture.nativeElement.querySelector('.conditional-then');
    const options = conditionalIf.querySelectorAll('.conditional-group-list > li');

    expect(conditionalIf.textContent?.trimStart()).toContain('If One of:');
    expect(conditionalIf.querySelector('.conditional-group-label')?.textContent?.trim()).toBe('One of:');
    expect(options).toHaveLength(2);
    expect(conditionalThen.textContent).toContain('Then');
    expect(conditionalThen.textContent).toContain('Intelligence');
    expect(conditionalIf.nextElementSibling).toBe(conditionalThen);
  });

  it('flattens All Of labels in compact alternatives while keeping their contents grouped', () => {
    component.requirement = {
      Or: [
        {
          And: [
            { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op: '>=', Level: 4 },
            { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op: '>=', Level: 3 }
          ]
        },
        { Affiliation: 'Clan Wolf' }
      ]
    };
    component.compact = true;
    fixture.detectChanges();

    const groups = fixture.nativeElement.querySelectorAll('.compact-group');
    expect(groups).toHaveLength(2);
    expect(fixture.nativeElement.querySelectorAll('.compact-group-label'))
      .toHaveLength(1);
    expect(groups[1].querySelector('.compact-group-label')).toBeNull();
    expect(groups[1].querySelectorAll('app-requirement-display')).toHaveLength(2);
  });
});
