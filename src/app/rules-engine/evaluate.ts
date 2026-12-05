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
   * What is fully decided: namespaces ('origin') or single tags
   * ('origin:coast'), or 'all' once every choice that grants tags has
   * been made. Lacking a decided tag means false; lacking any other tag means
   * unknown, because a later choice could still grant it.
   */
  known: ReadonlySet<string> | 'all',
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
  const known = context.known;
  const isKnown = (tag: TagId) => known === 'all' || known.has(tag) || known.has(tagNamespace(tag));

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

const ALWAYS: Requirement = { And: [] };
const NEVER: Requirement = { Not: ALWAYS };

function isAlways(requirement: Requirement): boolean {
  return 'And' in requirement && requirement.And.length === 0;
}

function isNever(requirement: Requirement): boolean {
  return 'Not' in requirement && isAlways(requirement.Not);
}

/**
 * What is left of a requirement once the context has decided some of it:
 * decided parts are dropped, and an `If` whose condition is decided becomes
 * its `Then` or `Else`. A requirement that already holds becomes `{ And: [] }`;
 * one that can no longer hold becomes `{ Not: { And: [] } }`.
 */
export function residual(requirement: Requirement, context: EvaluationContext): Requirement {
  const decided = evaluate(requirement, context);
  if (decided === true) return ALWAYS;
  if (decided === false) return NEVER;
  const strict = requirement.Strict ? { Strict: true } : {};

  if ('And' in requirement) {
    const rest = requirement.And.map(child => residual(child, context)).filter(child => !isAlways(child));
    return rest.length === 1 ? { ...rest[0], ...strict } : { And: rest, ...strict };
  }
  if ('Or' in requirement) {
    const children = requirement.Or.map(child => residual(child, context));
    const needed = requiredMatches(requirement) - children.filter(isAlways).length;
    const rest = children.filter(child => !isAlways(child) && !isNever(child));
    if (needed === 1 && rest.length === 1) return { ...rest[0], ...strict };
    return { Or: rest, ...(needed > 1 ? { Count: needed } : {}), ...strict };
  }
  if ('Not' in requirement) return { Not: residual(requirement.Not, context), ...strict };
  if ('If' in requirement) {
    const condition = evaluate({ And: requirement.If }, context);
    if (condition === true) return residual({ And: requirement.Then, ...strict }, context);
    if (condition === false) return requirement.Else ? residual({ And: requirement.Else, ...strict }, context) : ALWAYS;
    const part = (list: readonly Requirement[]) => list.map(child => residual(child, context)).filter(child => !isAlways(child));
    return {
      If: part(requirement.If),
      Then: part(requirement.Then),
      ...(requirement.Else ? { Else: part(requirement.Else) } : {}),
      ...strict
    };
  }
  return requirement;
}

/** Whether a residual requirement asks for nothing more. */
export function isSatisfied(requirement: Requirement): boolean {
  return isAlways(requirement);
}

/**
 * Replaces each `If` whose condition the context decides with the branch that
 * applies, leaving everything else as it is: what a character must still meet.
 */
export function decideConditions(requirement: Requirement, context: EvaluationContext): Requirement {
  const strict = requirement.Strict ? { Strict: true } : {};
  const list = (children: readonly Requirement[]) => children.map(child => decideConditions(child, context));
  const branch = (children: readonly Requirement[]): Requirement => {
    const decided = list(children);
    return decided.length === 1 ? { ...decided[0], ...strict } : { And: decided, ...strict };
  };
  if ('And' in requirement) return { ...requirement, And: list(requirement.And) };
  if ('Or' in requirement) return { ...requirement, Or: list(requirement.Or) };
  if ('Not' in requirement) return { ...requirement, Not: decideConditions(requirement.Not, context) };
  if ('If' in requirement) {
    const condition = evaluate({ And: requirement.If }, context);
    if (condition === true) return branch(requirement.Then);
    if (condition === false) return requirement.Else ? branch(requirement.Else) : ALWAYS;
    return { ...requirement, Then: list(requirement.Then), ...(requirement.Else ? { Else: list(requirement.Else) } : {}) };
  }
  return requirement;
}
