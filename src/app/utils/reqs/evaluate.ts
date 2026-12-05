import { EducationType } from '../../education/education';
import { Requirement, Stage } from '../common';
import { TagId, TagRegistry, tagId, tagNamespace } from '../../rules-engine/tags/tags';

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

/** true, false, or undefined when what the character has done so far can't decide it. */
export type Tri = boolean | undefined;

export type EvaluationContext = {
  registry: TagRegistry,
  /** Tags granted by the character's choices so far, one entry per grant. */
  tags: readonly TagId[],
  /**
   * What is fully decided: namespaces ('location') or single tags
   * ('location:periphery'). Lacking a decided tag means false; lacking any
   * other tag means unknown, because a later choice could still grant it.
   */
  known: ReadonlySet<string>
};

/**
 * The one requirement evaluator. Tag requirements are answered from the
 * context; stat requirements are unknown here (stats are checked when the
 * character's totals are built); the older requirement kinds are first
 * rewritten as tag requirements by {@link fromLegacy}.
 */
export function evaluate(requirement: Requirement, context: EvaluationContext): Tri {
  const counts = context.registry.count(context.tags);
  const isKnown = (tag: TagId) => context.known.has(tag) || context.known.has(tagNamespace(tag));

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
      const all = (list: readonly Requirement[]): Tri => visit({ And: list } as Requirement);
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
    if ('Kind' in current) return undefined;

    const rewritten = fromLegacy(current);
    return rewritten ? visit(rewritten) : undefined;
  };

  return visit(requirement);
}

/*
 * Legacy shim. The requirement kinds below predate tags and will be removed
 * once the rule data uses tags directly. Until then each one is rewritten as
 * the tag requirement it stands for, and {@link legacyContext} grants the
 * matching tags, so every requirement goes through the same evaluator.
 */

const LOCATION_CLAN: TagId = 'location:clan';
const LOCATION_INNER: TagId = 'location:inner-sphere';
const LOCATION_PERIPHERY: TagId = 'location:periphery';

const stageNamespace = (stage: Stage) => `stage-${stage}`;

export function fromLegacy(requirement: Requirement): Requirement | undefined {
  const flag = (tag: TagId, wanted: boolean): Requirement =>
    wanted ? { Tag: tag } : { Not: { Tag: tag } };

  if ('IsClanner' in requirement) return flag(LOCATION_CLAN, requirement.IsClanner);
  if ('IsInner' in requirement) return flag(LOCATION_INNER, requirement.IsInner);
  if ('IsPerifphery' in requirement) return flag(LOCATION_PERIPHERY, requirement.IsPerifphery);
  if ('Affiliation' in requirement) return { Tag: tagId('affiliation', requirement.Affiliation) };
  if ('Subaffiliation' in requirement) return { Tag: tagId('subaffiliation', requirement.Subaffiliation) };
  if ('Residence' in requirement) return { Tag: tagId('residence', requirement.Residence) };
  if ('Stage' in requirement) return { Tag: tagId(stageNamespace(requirement.Stage), requirement.Name) };
  if ('Field' in requirement) {
    if (typeof requirement.Field === 'string') return { Tag: tagId('field', requirement.Field) };
    return {
      Tag: tagId('field-level', EducationType[requirement.Field.Level]),
      Count: requirement.Field.Count ?? 1
    };
  }
  return undefined;
}

export type LegacyFacts = {
  affiliationName?: string,
  isClanner?: boolean,
  isInner?: boolean,
  isPeriphery?: boolean,
  selectedBackgrounds?: Partial<Record<Stage, string | readonly string[]>>,
  selectedFields?: readonly { Level: EducationType, Name: string }[]
};

/** Builds an evaluation context from the facts the stage components pass around today. Facts left out stay unknown. */
export function legacyContext(facts: LegacyFacts, registry = new TagRegistry()): EvaluationContext {
  const tags: TagId[] = [];
  const known = new Set<string>();

  if (facts.affiliationName !== undefined) {
    tags.push(tagId('affiliation', facts.affiliationName));
    known.add('affiliation');
  }
  const location: [boolean | undefined, TagId][] = [
    [facts.isClanner, LOCATION_CLAN],
    [facts.isInner, LOCATION_INNER],
    [facts.isPeriphery, LOCATION_PERIPHERY]
  ];
  for (const [value, tag] of location) {
    if (value === undefined) continue;
    known.add(tag);
    if (value) tags.push(tag);
  }
  for (const [stage, names] of Object.entries(facts.selectedBackgrounds ?? {})) {
    if (names === undefined) continue;
    const namespace = stageNamespace(+stage as Stage);
    known.add(namespace);
    for (const name of typeof names === 'string' ? [names] : names) tags.push(tagId(namespace, name));
  }
  if (facts.selectedFields !== undefined) {
    known.add('field');
    known.add('field-level');
    for (const field of facts.selectedFields) {
      tags.push(tagId('field', field.Name));
      tags.push(tagId('field-level', EducationType[field.Level]));
    }
  }
  return { registry, tags, known };
}
