import { EducationType } from '../../education/education';
import type { AffiliationInfo } from '../../affiliation/affiliation';
import { Attribute, Experience, Requirement, Skill, Stage, Statistic, Trait } from '../common';

export type SelectedEducationField = {
  Level: EducationType,
  Name: string
};

type RequirementBound = {
  key: string,
  unit: 'Level' | 'Exp',
  direction: 'lower' | 'upper',
  value: number,
  strict: boolean
};

function statRequirementKey(requirement: Requirement): string | undefined {
  if (!('Kind' in requirement)) return undefined;

  const strict = 'Strict' in requirement ? requirement.Strict : undefined;
  switch (requirement.Kind) {
    case Statistic.Attribute:
      return JSON.stringify([requirement.Kind, requirement.Attribute, strict]);
    case Statistic.Skill: {
      const subskill = 'Subskill' in requirement
        ? requirement.Subskill instanceof RegExp ? requirement.Subskill.source : String(requirement.Subskill)
        : undefined;
      const speciality = 'Speciality' in requirement ? requirement.Speciality : undefined;
      return JSON.stringify([requirement.Kind, requirement.Skill, subskill, speciality, strict]);
    }
    case Statistic.Trait:
      return JSON.stringify([
        requirement.Kind,
        requirement.Trait,
        'Trigger' in requirement ? requirement.Trigger : undefined,
        'Attribute' in requirement ? requirement.Attribute : undefined,
        'Skill' in requirement ? requirement.Skill : undefined,
        'Phenotype' in requirement ? requirement.Phenotype : undefined,
        'Identity' in requirement ? requirement.Identity : undefined,
        strict
      ]);
  }
}

function requirementBound(requirement: Requirement): RequirementBound | undefined {
  const key = statRequirementKey(requirement);
  if (!key || !('Op' in requirement)) return undefined;

  let unit: RequirementBound['unit'];
  let value: number;
  if ('Level' in requirement) {
    unit = 'Level';
    value = requirement.Level;
  } else if ('Exp' in requirement) {
    unit = 'Exp';
    value = requirement.Exp;
  } else {
    return undefined;
  }

  return {
    key,
    unit,
    value,
    direction: requirement.Op === '<' || requirement.Op === '<=' ? 'upper' : 'lower',
    strict: requirement.Op === '<' || requirement.Op === '>'
  };
}

function sameBound(left: RequirementBound, right: RequirementBound): boolean {
  return left.key === right.key &&
    left.unit === right.unit &&
    left.direction === right.direction &&
    left.value === right.value &&
    left.strict === right.strict;
}

function sameRequirementList(left: readonly Requirement[], right: readonly Requirement[]): boolean {
  return left.length === right.length &&
    left.every((requirement, index) => sameRequirement(requirement, right[index]));
}

function sameRequirement(left: Requirement, right: Requirement): boolean {
  const leftStrict = 'Strict' in left ? left.Strict : undefined;
  const rightStrict = 'Strict' in right ? right.Strict : undefined;
  if (leftStrict !== rightStrict) return false;

  if ('Not' in left) return 'Not' in right && sameRequirement(left.Not, right.Not);
  if ('Not' in right) return false;

  if ('Kind' in left || 'Kind' in right) {
    const leftBound = requirementBound(left);
    const rightBound = requirementBound(right);
    return !!leftBound && !!rightBound && sameBound(leftBound, rightBound);
  }
  if ('Stage' in left) return 'Stage' in right && left.Stage === right.Stage && left.Name === right.Name;
  if ('Field' in left) {
    if (!('Field' in right)) return false;
    if (typeof left.Field === 'string' || typeof right.Field === 'string') {
      return left.Field === right.Field;
    }
    return left.Field.Level === right.Field.Level && left.Field.Count === right.Field.Count;
  }
  if ('IsClanner' in left) return 'IsClanner' in right && left.IsClanner === right.IsClanner;
  if ('IsInner' in left) return 'IsInner' in right && left.IsInner === right.IsInner;
  if ('IsPerifphery' in left) return 'IsPerifphery' in right && left.IsPerifphery === right.IsPerifphery;
  if ('Affiliation' in left) return 'Affiliation' in right && left.Affiliation === right.Affiliation;
  if ('Subaffiliation' in left) return 'Subaffiliation' in right && left.Subaffiliation === right.Subaffiliation;
  if ('Residence' in left) return 'Residence' in right && left.Residence === right.Residence;
  if ('And' in left) return 'And' in right && sameRequirementList(left.And, right.And);
  if ('Or' in left) {
    return 'Or' in right &&
      (left.Count ?? 1) === (right.Count ?? 1) &&
      sameRequirementList(left.Or, right.Or);
  }
  if ('If' in left) {
    return 'If' in right &&
      sameRequirementList(left.If, right.If) &&
      sameRequirementList(left.Then, right.Then) &&
      sameRequirementList(left.Else ?? [], right.Else ?? []);
  }
  return false;
}

function dominates(left: RequirementBound, right: RequirementBound): boolean {
  if (
    left.key !== right.key ||
    left.unit !== right.unit ||
    left.direction !== right.direction
  ) return false;

  if (left.direction === 'lower') {
    return left.value > right.value || (left.value === right.value && left.strict && !right.strict);
  }
  return left.value < right.value || (left.value === right.value && left.strict && !right.strict);
}

function flattenTopLevelAnd(requirements: readonly Requirement[]): Requirement[] {
  return requirements.flatMap(requirement =>
    'And' in requirement ? flattenTopLevelAnd(requirement.And) : [requirement]
  );
}

function containsAffiliationRequirement(requirement: Requirement): boolean {
  if ('Affiliation' in requirement || 'Subaffiliation' in requirement || 'Residence' in requirement) return true;
  if ('Not' in requirement) return containsAffiliationRequirement(requirement.Not);
  if ('And' in requirement) return requirement.And.some(containsAffiliationRequirement);
  if ('Or' in requirement) return requirement.Or.some(containsAffiliationRequirement);
  if ('If' in requirement) {
    return requirement.If.some(containsAffiliationRequirement) ||
      requirement.Then.some(containsAffiliationRequirement) ||
      (requirement.Else?.some(containsAffiliationRequirement) ?? false);
  }
  return false;
}

function displayCategory(requirement: Requirement): number {
  if ('Kind' in requirement) {
    switch (requirement.Kind) {
      case Statistic.Attribute:
        return 0;
      case Statistic.Skill:
        return 1;
      case Statistic.Trait:
        return 2;
    }
  }
  return containsAffiliationRequirement(requirement) ? 3 : 4;
}

function statSortKey(requirement: Requirement): string {
  if (!('Kind' in requirement)) return '';

  switch (requirement.Kind) {
    case Statistic.Attribute:
      return Attribute[requirement.Attribute];
    case Statistic.Skill:
      return [
        Skill[requirement.Skill],
        'Subskill' in requirement
          ? requirement.Subskill instanceof RegExp ? requirement.Subskill.source : String(requirement.Subskill)
          : '',
        'Speciality' in requirement ? requirement.Speciality : ''
      ].join('/');
    case Statistic.Trait:
      return Trait[requirement.Trait];
  }
}

export function requirementsForDisplay(requirements: readonly Requirement[]): Requirement[] {
  const topLevelRequirements = flattenTopLevelAnd(requirements);
  const bounds = topLevelRequirements.map(requirementBound);
  return topLevelRequirements.filter((_, index) =>
    !topLevelRequirements.some((_, otherIndex) => {
      if (index === otherIndex) return false;
      const current = bounds[index];
      const other = bounds[otherIndex];
      if (current && other) {
        return dominates(other, current) || (otherIndex < index && sameBound(other, current));
      }
      return otherIndex < index && sameRequirement(topLevelRequirements[otherIndex], topLevelRequirements[index]);
    })
  ).map((requirement, index) => ({ requirement, index }))
    .sort((left, right) => {
      const leftCategory = displayCategory(left.requirement);
      const rightCategory = displayCategory(right.requirement);
      if (leftCategory !== rightCategory) return leftCategory - rightCategory;
      if (leftCategory < 3) {
        const byName = statSortKey(left.requirement).localeCompare(
          statSortKey(right.requirement),
          undefined,
          { sensitivity: 'base' }
        );
        if (byName !== 0) return byName;
      }
      return left.index - right.index;
    })
    .map(({ requirement }) => requirement);
}

export function requiredMatches(requirement: Requirement): number {
  if (!('Or' in requirement)) {
    throw new Error('Match counts are only valid for Or requirements');
  }

  const count = requirement.Count ?? 1;
  if (!Number.isInteger(count) || count < 1 || count > requirement.Or.length) {
    throw new RangeError(`Invalid Or requirement count: ${count}`);
  }
  return count;
}

export function requirementGroupLabel(requirement: Requirement): string {
  if ('And' in requirement) return 'All of:';
  if ('Not' in requirement) return 'Not:';
  if ('Or' in requirement) {
    const count = requiredMatches(requirement);
    if (count === 1) return 'One of:';
    if (count === requirement.Or.length) return 'All of:';
    return `${count} of:`;
  }
  throw new Error('Requirement does not contain a group');
}

type SelectedBackgrounds = Partial<Record<Stage, string | readonly string[]>>;

type RequirementResult = boolean | undefined;

type RequirementGroup =
  | { kind: 'Not'; child: Requirement }
  | { kind: 'And' | 'Or'; children: readonly Requirement[]; count: number };

function requirementGroup(requirement: Requirement): RequirementGroup | undefined {
  if ('Not' in requirement) return { kind: 'Not', child: requirement.Not };
  if ('And' in requirement) {
    return { kind: 'And', children: requirement.And, count: requirement.And.length };
  }
  if ('Or' in requirement) {
    return { kind: 'Or', children: requirement.Or, count: requiredMatches(requirement) };
  }
  return undefined;
}

function evaluateRequirement(
  requirement: Requirement,
  evaluateLeaf: (requirement: Requirement) => RequirementResult
): RequirementResult {
  const group = requirementGroup(requirement);
  switch (group?.kind) {
    case 'Not': {
      const result = evaluateRequirement(group.child, evaluateLeaf);
      return result === undefined ? undefined : !result;
    }
    case 'And':
    case 'Or': {
      const results = group.children.map(child => evaluateRequirement(child, evaluateLeaf));
      const matches = results.filter(result => result === true).length;
      if (matches >= group.count) return true;
      const unresolved = results.filter(result => result === undefined).length;
      return matches + unresolved < group.count ? false : undefined;
    }
    default:
      return evaluateLeaf(requirement);
  }
}

type AffiliationRequirement = Pick<AffiliationInfo, 'Name' | 'IsClanner' | 'IsInner' | 'IsPeriphery'>;

function evaluateAffiliation(
  requirement: Requirement,
  affiliation: AffiliationRequirement
): RequirementResult {
  if ('IsClanner' in requirement) return requirement.IsClanner === (affiliation.IsClanner === true);
  if ('IsInner' in requirement && affiliation.IsInner !== undefined) {
    return requirement.IsInner === affiliation.IsInner;
  }
  if ('IsPerifphery' in requirement && affiliation.IsPeriphery !== undefined) {
    return requirement.IsPerifphery === affiliation.IsPeriphery;
  }
  if ('Affiliation' in requirement) return requirement.Affiliation === affiliation.Name;
  return undefined;
}

function evaluateBackground(
  requirement: Requirement,
  selectedBackgrounds: SelectedBackgrounds,
  selectedFields?: readonly SelectedEducationField[]
): RequirementResult {
  if ('Stage' in requirement) {
    const selected = selectedBackgrounds[requirement.Stage];
    if (typeof selected === 'string') return selected === requirement.Name;
    return selected?.includes(requirement.Name);
  }
  if ('Field' in requirement && selectedFields !== undefined) {
    const field = requirement.Field;
    if (typeof field === 'string') return selectedFields.some(selection => selection.Name === field);
    return selectedFields.filter(selection => selection.Level === field.Level).length >= (field.Count ?? 1);
  }
  return undefined;
}

export function matchesAffiliationRequirement(
  requirement: Requirement | undefined,
  affiliationName: string,
  isClanner: boolean,
  isInner?: boolean,
  isPeriphery?: boolean
): boolean {
  const affiliation = { Name: affiliationName, IsClanner: isClanner, IsInner: isInner, IsPeriphery: isPeriphery };
  return !requirement || evaluateRequirement(requirement, leaf => evaluateAffiliation(leaf, affiliation)) !== false;
}

export function matchesBackgroundRequirement(
  requirement: Requirement | undefined,
  selectedBackgrounds: SelectedBackgrounds,
  selectedFields?: readonly SelectedEducationField[]
): boolean {
  return !requirement || evaluateRequirement(requirement, leaf =>
    evaluateBackground(leaf, selectedBackgrounds, selectedFields)
  ) !== false;
}

export type ExperienceContext = {
  affiliation: AffiliationRequirement;
  affiliationSubskill?: string;
  selectedBackgrounds: SelectedBackgrounds;
  selectedFields: readonly SelectedEducationField[];
};

export function resolveConditionalExperience(
  experience: Experience,
  context?: ExperienceContext
): Experience | undefined {
  if (!('If' in experience)) return experience;

  const { If: requirement, ...award } = experience;
  if (!requirement) return award;
  if (!context) return undefined;

  const matches = evaluateRequirement(requirement, leaf => {
    if ('Stage' in leaf || 'Field' in leaf) {
      // A stage with no previous selection cannot match a background condition.
      return evaluateBackground(leaf, context.selectedBackgrounds, context.selectedFields) ?? false;
    }
    return evaluateAffiliation(leaf, context.affiliation);
  });
  return matches === true ? award : undefined;
}

export function experienceSubtotal(values: Experience[], context?: ExperienceContext): number {
  return values.reduce((total, experience) => {
    const award = resolveConditionalExperience(experience, context);
    if (!award) return total;

    // A Pick awards its quantity to each selection, while Or and Set specify a total.
    const count = 'Pick' in award ? award.Pick.Count : 1;
    return total + count * award.Quantity;
  }, 0);
}
