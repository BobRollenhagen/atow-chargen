import { AffiliationInfo } from '../../../affiliation/affiliation';
import { EducationCategory } from '../../../education/education';
import { Eternal } from '../../../utils/common';
import { LifeEventModifierContext, LifeEventModifiersService } from './life-event-modifiers.service';

import { describe, expect, it } from 'vitest';

describe('LifeEventModifiersService', () => {
  const service = new LifeEventModifiersService();

  const context = (overrides: Partial<LifeEventModifierContext> = {}): LifeEventModifierContext => ({
    Modules: [],
    Stages: [],
    TotalExperience: 0,
    LifeEventExperience: 0,
    ...overrides
  });

  it('returns applicable module and affiliation modifiers', () => {
    const modifiers = service.At(0 as Eternal, {
      IsInner: true
    } as AffiliationInfo, context({
      Modules: [
        { Name: 'Nobility' },
        { Name: 'Military Academy', Category: EducationCategory.Military }
      ]
    }));

    expect(modifiers).toEqual([
      { label: 'Privileged Life', value: 1 },
      { label: 'Warrior Class', value: 1 },
      { label: 'Great House or Inner Sphere Clan', value: 1 }
    ]);
  });

  it('applies repetition and high-experience modifiers without counting life-event XP', () => {
    const modifiers = service.At(0 as Eternal, {} as AffiliationInfo, context({
      Stages: [3, 3, 4, 4, 4],
      TotalExperience: 8000,
      LifeEventExperience: 500
    }));

    expect(modifiers).toEqual([
      { label: 'Repeating Stage 3 one or more times', value: -1 },
      { label: 'Repeating Stage 4 more than one time', value: -2 },
      { label: 'Character created with 7,000 XP or more', value: -2 }
    ]);
  });

  it('calculates the XP modifier for every 500 XP above 6,500', () => {
    const modifiersForXP = (experience: number) => service.At(
      0 as Eternal,
      {} as AffiliationInfo,
      context({ TotalExperience: experience })
    );

    expect(modifiersForXP(6999)).not.toContainEqual({
      label: 'Character created with 7,000 XP or more',
      value: -1
    });
    expect(modifiersForXP(7000)).toContainEqual({
      label: 'Character created with 7,000 XP or more',
      value: -1
    });
    expect(modifiersForXP(7500)).toContainEqual({
      label: 'Character created with 7,000 XP or more',
      value: -2
    });
  });

  it('returns the periphery and homeworld-clan modifier', () => {
    expect(service.At(0 as Eternal, {
      IsClanner: true,
      IsInner: false
    } as AffiliationInfo, context())).toContainEqual({
      label: 'Minor Periphery State or Homeworld Clan',
      value: -1
    });
  });
});
