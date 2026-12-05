import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../app.module';
import { Requirement } from '../../rules-engine/rules-data';
import { provideTestRules } from '../../rules-engine/testing/fixtures';
import { ReqDisplayComponent } from './requirement-display.component';

describe('ReqDisplayComponent', () => {
  let fixture: ComponentFixture<ReqDisplayComponent>;
  let component: ReqDisplayComponent;

  const show = (requirement: Requirement | undefined, options: Partial<ReqDisplayComponent> = {}) => {
    fixture.componentRef.setInput('requirement', requirement);
    Object.entries(options).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).textContent?.replace(/\s+/g, ' ').trim() ?? '';
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [AppModule], providers: [provideTestRules()] });
    fixture = TestBed.createComponent(ReqDisplayComponent);
    component = fixture.componentInstance;
  });

  it('shows nothing for no requirement or one that asks for nothing', () => {
    expect(show(undefined)).toBe('');
    expect(show({ And: [] })).toBe('');
    expect(component.isEmpty).toBe(true);
  });

  it('lists the members of a top-level And under a heading', () => {
    const text = show({ And: [{ Stat: 'attribute:might', Op: '>=', Level: 2 }, { Tag: 'origin:coast' }] });
    expect(text).toContain('Requirments');
    expect(text).toContain('Might >= 2');
    expect(text).toContain('Coast');
    expect(fixture.nativeElement.querySelectorAll('.top-level-requirements > li').length).toBe(2);
  });

  it('labels Or groups with how many are needed', () => {
    show({ Or: [{ Tag: 'origin:coast' }, { Tag: 'origin:hills' }] }, { showHeading: false });
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.group-label')?.textContent).toBe('One of:');
    expect([...element.querySelectorAll('.requirement-group li')].map(item => item.textContent?.trim())).toEqual(['Coast', 'Hills']);
  });

  it('reads out conditions', () => {
    show({
      If: [{ Tag: 'origin:coast' }],
      Then: [{ Stat: 'attribute:wit', Op: '>=', Level: 4 }],
      Else: [{ Stat: 'attribute:wit', Op: '>=', Level: 2 }]
    }, { showHeading: false });
    const part = (selector: string) => (fixture.nativeElement as HTMLElement).querySelector(selector)?.textContent?.trim();
    expect(part('.conditional-if')).toBe('If Coast');
    expect(part('.conditional-then')).toBe('Then Wit >= 4');
    expect(part('.conditional-else')).toBe('Otherwise Wit >= 2');
  });

  it('shows a compact, indented list', () => {
    show({ Or: [{ Stat: 'attribute:might', Op: '>=', Level: 3 }, { Tag: 'origin:hills' }] }, { showHeading: false, compact: true });
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.compact-group-label')?.textContent).toBe('One of:');
    expect(element.querySelector('.compact-stat .compact-label')?.textContent?.trim()).toBe('Might');
    expect(element.querySelector('.compact-stat .compact-operator')?.textContent).toBe('>= 3');
    expect(element.querySelector('.compact-leaf')?.textContent).toBe('Hills');
  });
});
