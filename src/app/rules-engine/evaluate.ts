import { Catalog, StatRef } from './catalog';
import { Comparison, Requirement } from './rules-data';
import { TagId, TagRegistry, tagNamespace } from './tags/tags';

/** true, false, or undefined when what the character has done so far can't decide it. */
export type Tri = boolean | undefined;

/** The XP of every stat the character has that matches a reference. A `{ Choose }` parameter matches any value. */
export type StatTotals = (ref: StatRef) => number[];

export type EvaluationContext = {
  registry: TagRegistry,
  /** Tags granted by the character's choices so far, one entry per grant. */
  tags: readonly TagId[],
  /**
   * What is fully decided: namespaces ('location') or single tags
   * ('location:periphery'). Lacking a decided tag means false; lacking any
   * other tag means unknown, because a later choice could still grant it.
   */
  known: ReadonlySet<string>,
  /** When given, stat requirements are decided from the character's current XP; otherwise they are unknown. */
  stats?: { catalog: Catalog, totals: StatTotals }
};

export function requiredMatches(requirement: Requirement): number {
  if (!('Or' in requirement)) throw new Error('Match counts are only valid for Or requirements');
  const count = requirement.Count ?? 1;
  if (!Number.isInteger(count) || count < 1 || count > requirement.Or.length) {
    throw new RangeError(`Invalid Or requirement count: ${count}`);
  }
  return count;
}

export function compare(value: number, op: Comparison, target: number): boolean {
  switch (op) {
    case '>': return value > target;
    case '>=': return value >= target;
    case '<': return value < target;
    case '<=': return value <= target;
    case '=': return value === target;
  }
}

/** The one requirement evaluator. */
export function evaluate(requirement: Requirement, context: EvaluationContext): Tri {
  const counts = context.registry.count(context.tags);
  const isKnown = (tag: TagId) => context.known.has(tag) || context.known.has(tagNamespace(tag));

  /** Levels of every matching stat; a stat the character lacks counts as having 0 XP. */
  const levels = (ref: StatRef): number[] | undefined => {
    if (!context.stats) return undefined;
    const { catalog, totals } = context.stats;
    const found = totals(ref);
    const xp = found.length ? found : [0];
    const result = xp.map(value => catalog.level(ref.Stat, value));
    return result.every(level => level !== undefined) ? result as number[] : undefined;
  };

  const visit = (current: Requirement): Tri => {
    if ('Not' in current) {
      const result = visit(current.Not);
      return result === undefined ? undefined : !result;
    }
    if ('And' in current) {
      const results = current.And.map(visit);
      if (results.includes(false)) return false;
      return results.includes(undefined) ? undefined : true;
    }
    if ('Or' in current) {
      const results = current.Or.map(visit);
      const needed = requiredMatches(current);
      const matches = results.filter(result => result === true).length;
      if (matches >= needed) return true;
      const unknown = results.filter(result => result === undefined).length;
      return matches + unknown < needed ? false : undefined;
    }
    if ('If' in current) {
      const all = (list: readonly Requirement[]): Tri => visit({ And: [...list] });
      const condition = all(current.If);
      const then = all(current.Then);
      const otherwise = current.Else ? all(current.Else) : true;
      if (condition === true) return then;
      if (condition === false) return otherwise;
      return then === otherwise ? then : undefined;
    }
    if ('Tag' in current) {
      const held = counts.get(current.Tag) ?? 0;
      if (held >= (current.Count ?? 1)) return true;
      return isKnown(current.Tag) ? false : undefined;
    }
    if ('Sum' in current) {
      const each = current.Sum.map(levels);
      if (each.some(value => value === undefined)) return undefined;
      const total = (each as number[][]).reduce((sum, value) => sum + Math.max(...value), 0);
      return compare(total, current.Op, current.Level);
    }
    if (!context.stats) return undefined;
    if ('Exp' in current) {
      const found = context.stats.totals(current);
      return (found.length ? found : [0]).some(xp => compare(xp, current.Op, current.Exp));
    }
    const found = levels(current);
    return found === undefined ? undefined : found.some(level => compare(level, current.Op, current.Level));
  };

  return visit(requirement);
}

/**
 * When a requirement's outcome is already decided, it can be shown as the
 * part that still applies: an `If` whose condition is decided becomes its
 * `Then` or `Else`. Everything else is returned as it is.
 */
export function simplify(requirement: Requirement, context: EvaluationContext): Requirement {
  if ('And' in requirement) return { ...requirement, And: requirement.And.map(child => simplify(child, context)) };
  if ('If' in requirement) {
    const condition = evaluate({ And: requirement.If }, context);
    if (condition === true) return simplify({ And: requirement.Then }, context);
    if (condition === false) return requirement.Else ? simplify({ And: requirement.Else }, context) : { And: [] };
  }
  return requirement;
}
