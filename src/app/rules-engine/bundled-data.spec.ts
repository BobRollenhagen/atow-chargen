import { describe, expect, it } from 'vitest';
import { affiliationTags } from '../chargen/stages/affiliation';
import { EvaluationContext, evaluate } from './evaluate';
import { Requirement } from './rules-data';
import { Rules } from './rules';
import { bundledRules } from './rules-files';
import { TagId } from './tags/tags';
import { eventInfo } from './timeline';

/*
 * Checks over the bundled rule data that the validator can't make on its own:
 * whether a prerequisite can be met at all, and how many tags requirements
 * name that nothing grants yet. Everything is derived from the data; no
 * setting name appears here.
 */

/** How many tags requirements name that no choice grants yet. Lower this as they are entered. */
const KNOWN_PLANNED_TAGS = 28;

const rules = new Rules(bundledRules);
const files = bundledRules;
const namespace = (tag: TagId) => tag.split(':')[0];

/** Every year a character can be in when some entity changes: checking those covers every state the data can be in. */
const years = [...new Set([
  ...files.affiliations.Affiliations, ...files.affiliations.Subaffiliations, ...files.modules.Modules,
  ...files.modules.Modules.flatMap(module => module.Options ?? []), ...files.fields.Fields, ...files.schools.Schools
].flatMap(entity => entity.Timeline.flatMap(event => rules.year(event.From) ?? [])))].sort((a, b) => a - b);

/** The tags each affiliation and subaffiliation a character can start with grants. */
const origins = (() => {
  const seen = new Map<string, TagId[]>();
  for (const year of years) {
    for (const affiliation of rules.affiliations(year)) {
      for (const subaffiliation of [undefined, ...affiliation.Subaffiliations]) {
        const tags = affiliationTags({ primary: affiliation, subaffiliation });
        seen.set(JSON.stringify(tags), tags);
      }
    }
  }
  return [...seen.values()];
})();

/** Tag namespaces only an origin grants: once it is chosen, lacking one of these tags is decided. */
const originNamespaces = (() => {
  const granted = (tags: readonly TagId[]) => tags.flatMap(tag => [...rules.tags.closure(tag)]).map(namespace);
  const fromOrigins = new Set(origins.flatMap(granted));
  const fromChoices = new Set(granted([
    ...files.modules.Modules.flatMap(module => [
      module.Id,
      ...module.Timeline.flatMap(event => eventInfo(event)?.Tags ?? []),
      ...(module.Options ?? []).flatMap(option => option.Timeline.flatMap(event => eventInfo(event)?.Tags ?? []))
    ]),
    ...[...files.schools.Schools, ...files.fields.Fields].flatMap(entity => [
      entity.Id, ...entity.Timeline.flatMap(event => eventInfo(event)?.Tags ?? [])
    ])
  ]));
  return new Set([...fromOrigins].filter(name => !fromChoices.has(name)));
})();

/** The namespaces of affiliation and subaffiliation ids. */
const entityNamespaces = new Set([...files.affiliations.Affiliations, ...files.affiliations.Subaffiliations].map(entity => namespace(entity.Id)));

/**
 * Stand-ins for affiliations not entered yet: each holds one tag of an origin
 * namespace (such as a region), while which affiliation it is stays unknown.
 */
const standIns = files.tags.Tags
  .map(tag => tag.Id)
  .filter(tag => originNamespaces.has(namespace(tag)) && !entityNamespaces.has(namespace(tag)))
  .map(tag => [tag]);

/** Every prerequisite and condition a choice carries, in every year, with where it comes from. */
const sources = (() => {
  const found = new Map<string, { where: string, requirement: Requirement }>();
  const add = (where: string, requirement: Requirement | undefined) => {
    if (requirement) found.set(`${where} ${JSON.stringify(requirement)}`, { where, requirement });
  };
  for (const year of years) {
    for (const stage of [1, 2, 4]) {
      for (const module of rules.modules(year, stage)) {
        add(module.Id, module.Prereq);
        add(`${module.Id} offered in stage ${stage}`, module.OfferedWhen);
        module.Experience.forEach(entry => add(`${module.Id} (conditional XP)`, entry.If));
        for (const option of module.Options) {
          add(`${module.Id} option ${option.Id}`, option.Prereq);
          option.Experience.forEach(entry => add(`${module.Id} option ${option.Id} (conditional XP)`, entry.If));
        }
      }
    }
    for (const school of rules.schools(year)) {
      add(school.Id, school.Prereq);
      school.Experience.forEach(entry => add(`${school.Id} (conditional XP)`, entry.If));
    }
    rules.fields(year).forEach(field => add(field.Id, field.Prereq));
  }
  return [...found.values()];
})();

function walkTags(requirement: Requirement, visit: (tag: TagId) => void): void {
  if ('Tag' in requirement) visit(requirement.Tag);
  if ('Not' in requirement) walkTags(requirement.Not, visit);
  if ('And' in requirement) requirement.And.forEach(child => walkTags(child, visit));
  if ('Or' in requirement) requirement.Or.forEach(child => walkTags(child, visit));
  if ('If' in requirement) [...requirement.If, ...requirement.Then, ...(requirement.Else ?? [])].forEach(child => walkTags(child, visit));
}

describe('bundled rule data', () => {
  it('finds data to check', () => {
    expect(origins.length).toBeGreaterThan(3);
    expect(originNamespaces.size).toBeGreaterThan(0);
    expect(standIns.length).toBeGreaterThan(0);
    expect(sources.length).toBeGreaterThan(50);
  });

  it('has no prerequisite that every origin fails', () => {
    const known = new Set(originNamespaces);
    const standInKnown = new Set([...originNamespaces].filter(name => !entityNamespaces.has(name)));
    const fails = (requirement: Requirement, tags: TagId[], decided: Set<string>) => {
      const context: EvaluationContext = { registry: rules.tags, tags, known: decided };
      return evaluate(requirement, context) === false;
    };
    const problems = sources
      .filter(({ requirement }) =>
        origins.every(tags => fails(requirement, tags, known)) &&
        standIns.every(tags => fails(requirement, tags, standInKnown)))
      .map(({ where }) => where);
    expect(problems).toEqual([]);
  });

  it('names no planned tag beyond the known ones', () => {
    const planned = new Set(files.tags.Tags.filter(tag => tag.Planned).map(tag => tag.Id));
    const named = new Set<TagId>();
    sources.forEach(({ requirement }) => walkTags(requirement, tag => { if (planned.has(tag)) named.add(tag); }));
    expect(planned.size, [...planned].sort().join('\n')).toBe(KNOWN_PLANNED_TAGS);
    expect([...planned].filter(tag => !named.has(tag)), 'planned tags no requirement names').toEqual([]);
  });
});
