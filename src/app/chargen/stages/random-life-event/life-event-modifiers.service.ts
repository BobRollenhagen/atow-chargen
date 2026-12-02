import { Injectable } from '@angular/core';
import { AffiliationInfo } from '../../../affiliation/affiliation';
import { EducationCategory } from '../../../education/education';
import { Eternal, Stage } from '../../../utils/common';

export interface SuggestedModifier {
  label: string;
  value: number;
}

export interface LifeEventModifierModule {
  Name: string;
  Category?: EducationCategory;
}

export interface LifeEventModifierContext {
  Modules: readonly LifeEventModifierModule[];
  Stages: readonly Exclude<Stage, 0 | 1 | 2>[];
  TotalExperience: number;
  LifeEventExperience: number;
}

type ModifierCondition =
  | 'privileged-life'
  | 'low-class-life'
  | 'hard-knock-life'
  | 'warrior-class'
  | 'inner-sphere'
  | 'periphery-or-homeworld-clan'
  | 'repeated-stage-3'
  | 'repeated-stage-4-once'
  | 'repeated-stage-4-more-than-once';

type FixedModifierRule = {
  condition: ModifierCondition;
  label: string;
  value: number;
};

type CalculatedModifierRule = {
  label: string;
  value: (context: LifeEventModifierContext) => number | undefined;
};

type ModifierRule = FixedModifierRule | CalculatedModifierRule;

@Injectable({
  providedIn: 'root'
})
export class LifeEventModifiersService {
  private readonly timeline = new Map<Eternal, readonly ModifierRule[]>([
    [0 as Eternal, [
      { condition: 'privileged-life', label: 'Privileged Life', value: 1 },
      { condition: 'low-class-life', label: 'Low-Class Life', value: -1 },
      { condition: 'hard-knock-life', label: 'Hard-Knock Life', value: -2 },
      { condition: 'warrior-class', label: 'Warrior Class', value: 1 },
      { condition: 'inner-sphere', label: 'Great House or Inner Sphere Clan', value: 1 },
      { condition: 'periphery-or-homeworld-clan', label: 'Minor Periphery State or Homeworld Clan', value: -1 },
      { condition: 'repeated-stage-3', label: 'Repeating Stage 3 one or more times', value: -1 },
      { condition: 'repeated-stage-4-once', label: 'Repeating Stage 4 one time', value: -1 },
      { condition: 'repeated-stage-4-more-than-once', label: 'Repeating Stage 4 more than one time', value: -2 },
      {
        label: 'Character created with 7,000 XP or more',
        value: context => {
          const characterExperience = context.TotalExperience - context.LifeEventExperience;
          return characterExperience >= 7000
            ? -Math.ceil((characterExperience - 6500) / 500)
            : undefined;
        }
      }
    ]]
  ]);

  At(when: Eternal, affiliation: AffiliationInfo, context: LifeEventModifierContext): SuggestedModifier[] {
    const effectiveDate = [...this.timeline.keys()]
      .filter(date => date <= when)
      .sort((left, right) => left - right)
      .pop();
    if (effectiveDate === undefined) {
      throw new Error(`No life-event modifier rules are defined for year ${when}.`);
    }

    return (this.timeline.get(effectiveDate) ?? []).flatMap(rule => {
      const value = 'condition' in rule
        ? this.fixedValueFor(rule, affiliation, context)
        : rule.value(context);
      return value === undefined ? [] : [{ label: rule.label, value }];
    });
  }

  private fixedValueFor(
    rule: FixedModifierRule,
    affiliation: AffiliationInfo,
    context: LifeEventModifierContext
  ): number | undefined {
    const moduleNames = context.Modules.map(module => module.Name.toLowerCase());
    const hasModule = (part: string): boolean =>
      moduleNames.some(name => name.includes(part));
    const stage3Count = context.Stages.filter(stage => stage === 3).length;
    const stage4Count = context.Stages.filter(stage => stage === 4).length;

    switch (rule.condition) {
      case 'privileged-life':
        return ['nobility', 'white collar', 'trueborn'].some(hasModule) ? rule.value : undefined;
      case 'low-class-life':
        return ['farm', 'war orphan', 'mercenary brat'].some(hasModule) ? rule.value : undefined;
      case 'hard-knock-life':
        return ['back woods', 'fugitive', 'slave', 'street'].some(hasModule) ? rule.value : undefined;
      case 'warrior-class':
        return context.Modules.some(module =>
          module.Name.toLowerCase().includes('military school') ||
          module.Name.toLowerCase().includes('service') ||
          module.Category === EducationCategory.Military ||
          module.Category === EducationCategory.Officer
        ) ? rule.value : undefined;
      case 'inner-sphere':
        return affiliation.IsInner === true ? rule.value : undefined;
      case 'periphery-or-homeworld-clan':
        return affiliation.IsPeriphery === true || affiliation.IsClanner === true && affiliation.IsInner !== true
          ? rule.value
          : undefined;
      case 'repeated-stage-3':
        return stage3Count > 1 ? rule.value : undefined;
      case 'repeated-stage-4-once':
        return stage4Count === 2 ? rule.value : undefined;
      case 'repeated-stage-4-more-than-once':
        return stage4Count > 2 ? rule.value : undefined;
    }
  }
}
