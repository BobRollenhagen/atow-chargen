import { Catalog, kindOf } from '../../rules-engine/catalog';
import { requiredMatches } from '../../rules-engine/evaluate';
import { Requirement, StatRequirement } from '../../rules-engine/rules-data';

type Bound = { key: string, unit: 'Level' | 'Exp', direction: 'lower' | 'upper', value: number, strict: boolean };

function isStat(requirement: Requirement): requirement is StatRequirement {
  return 'Stat' in requirement;
}

function bound(catalog: Catalog, requirement: Requirement): Bound | undefined {
  if (!isStat(requirement)) return undefined;
  const unit = 'Level' in requirement ? 'Level' : 'Exp';
  return {
    key: `${catalog.key(requirement)}|${requirement.Strict ?? false}`,
    unit,
    value: 'Level' in requirement ? requirement.Level : requirement.Exp,
    direction: requirement.Op === '<' || requirement.Op === '<=' ? 'upper' : 'lower',
    strict: requirement.Op === '<' || requirement.Op === '>'
  };
}

function sameBound(left: Bound, right: Bound): boolean {
  return left.key === right.key && left.unit === right.unit && left.direction === right.direction &&
    left.value === right.value && left.strict === right.strict;
}

/** Whether one bound makes the other redundant: the same stat, asking for more (or less) of it. */
function dominates(left: Bound, right: Bound): boolean {
  if (left.key !== right.key || left.unit !== right.unit || left.direction !== right.direction) return false;
  if (left.direction === 'lower') return left.value > right.value || (left.value === right.value && left.strict && !right.strict);
  return left.value < right.value || (left.value === right.value && left.strict && !right.strict);
}

function flattenAnd(requirements: readonly Requirement[]): Requirement[] {
  return requirements.flatMap(requirement => 'And' in requirement ? flattenAnd(requirement.And) : [requirement]);
}

/**
 * The requirements a character must meet, as a list to show: top-level Ands
 * flattened, repeats and requirements another one makes redundant dropped,
 * and stats sorted by kind (in catalog order) and then by name.
 */
export function requirementsForDisplay(catalog: Catalog, requirements: readonly Requirement[]): Requirement[] {
  const all = flattenAnd(requirements);
  const bounds = all.map(requirement => bound(catalog, requirement));
  const kinds = catalog.allKinds.map(kind => kind.Id);
  const category = (requirement: Requirement) => isStat(requirement) ? kinds.indexOf(kindOf(requirement.Stat)) : kinds.length;
  return all
    .map((requirement, index) => ({ requirement, index }))
    .filter(({ index }) => !all.some((_, other) => {
      if (other === index) return false;
      const current = bounds[index];
      const rival = bounds[other];
      if (current && rival) return dominates(rival, current) || (other < index && sameBound(rival, current));
      return other < index && JSON.stringify(all[other]) === JSON.stringify(all[index]);
    }))
    .sort((left, right) => {
      const byCategory = category(left.requirement) - category(right.requirement);
      if (byCategory !== 0) return byCategory;
      if (isStat(left.requirement) && isStat(right.requirement)) {
        const byName = catalog.label(left.requirement).localeCompare(catalog.label(right.requirement), undefined, { sensitivity: 'base' });
        if (byName !== 0) return byName;
      }
      return left.index - right.index;
    })
    .map(({ requirement }) => requirement);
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
