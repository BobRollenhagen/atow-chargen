import { StatRef } from './catalog';
import { Citation, Experience, FieldSkill, OptionEntry, Requirement, TimelineEntity } from './rules-data';
import { Rules } from './rules';
import { REQUIRED_KEYS } from './schema';
import { TagId } from './tags/tags';
import { checkTimeline, eventInfo } from './timeline';

/**
 * Every problem in the rule data that a person editing the files could make:
 * unknown stats, parameters, tags, books, archetypes, fields or parents, and
 * malformed timelines. An empty list means the data is consistent.
 */
export function validateRules(rules: Rules): string[] {
  const problems: string[] = [...rules.catalog.check(), ...rules.tags.validate()];
  const files = rules.files;
  const bindings = new Set((files.catalog.Bindings ?? []).map(binding => binding.Id));
  const kinds = new Set(files.catalog.Kinds.map(kind => kind.Id));
  const levels = new Set(files.schools.Levels.map(level => level.Id));
  const fieldIds = new Set(files.fields.Fields.map(field => field.Id));
  const affiliationIds = new Set(files.affiliations.Affiliations.map(affiliation => affiliation.Id));
  const books = new Set(files.books.Books.map(book => book.Id));
  const archetypes = new Set(rules.archetypeIds);

  const stat = (ref: StatRef, where: string) => problems.push(...rules.catalog.validate(ref, where));
  const tag = (id: TagId, where: string) => {
    if (!rules.tags.has(id)) problems.push(`${where}: unknown tag '${id}'`);
  };
  const option = (entry: OptionEntry, where: string) => {
    if ('AnyOf' in entry) {
      if (!kinds.has(entry.AnyOf)) problems.push(`${where}: AnyOf names unknown kind '${entry.AnyOf}'`);
    } else stat(entry, where);
  };
  const requirement = (req: Requirement, where: string): void => {
    if ('And' in req) return req.And.forEach(child => requirement(child, where));
    if ('Or' in req) {
      if (req.Count !== undefined && (req.Count < 1 || req.Count > req.Or.length)) {
        problems.push(`${where}: Or needs ${req.Count} of ${req.Or.length} options`);
      }
      return req.Or.forEach(child => requirement(child, where));
    }
    if ('Not' in req) return requirement(req.Not, where);
    if ('If' in req) return [...req.If, ...req.Then, ...(req.Else ?? [])].forEach(child => requirement(child, where));
    if ('Tag' in req) {
      if (req.Count !== undefined && req.Count < 1) problems.push(`${where}: tag count must be at least 1`);
      return tag(req.Tag, where);
    }
    if ('Sum' in req) return req.Sum.forEach(ref => stat(ref, where));
    stat(req, where);
  };
  const experience = (entries: readonly Experience[], where: string) => entries.forEach(entry => {
    if ('Or' in entry) entry.Or.forEach(ref => stat(ref, where));
    else if ('Pick' in entry) entry.Pick.Options.forEach(o => option(o, where));
    else if ('Set' in entry) entry.Set.Options.forEach(o => option(o, where));
    else stat(entry, where);
    if (entry.If) requirement(entry.If, where);
  });
  const fieldSkills = (entries: readonly FieldSkill[], where: string) => entries.forEach(entry => {
    if ('Or' in entry) entry.Or.forEach(ref => stat(ref, where));
    else if ('Pick' in entry) entry.Pick.Options.forEach(o => option(o, where));
    else stat(entry, where);
  });
  const citation = (value: Citation | undefined, where: string) => {
    if (value && !books.has(value.Book)) problems.push(`${where}: unknown book '${value.Book}'`);
  };
  /** Checks shared by every kind of choice, for each event that sets them. */
  const choice = (info: Partial<{
    Tags: TagId[], Prereq: Requirement, Citation: Citation, ArchetypeScore: Record<string, number>,
    Experience: Experience[], Bindings: Record<string, string>
  }>, where: string) => {
    info.Tags?.forEach(id => tag(id, where));
    if (info.Prereq) requirement(info.Prereq, where);
    citation(info.Citation, where);
    Object.keys(info.ArchetypeScore ?? {}).forEach(id => {
      if (!archetypes.has(id)) problems.push(`${where}: unknown archetype '${id}'`);
    });
    if (info.Experience) experience(info.Experience, where);
    Object.keys(info.Bindings ?? {}).forEach(id => {
      if (!bindings.has(id)) problems.push(`${where}: unknown binding '${id}'`);
    });
  };
  const sets = <T extends object>(entity: { Timeline: TimelineEntity<T>['Timeline'] }) =>
    entity.Timeline.flatMap(event => { const set = eventInfo(event); return set ? [{ from: event.From, set }] : []; });

  const ids = new Set<string>();
  const unique = (id: string) => {
    if (ids.has(id)) problems.push(`${id}: id is used twice`);
    ids.add(id);
  };

  for (const entity of files.affiliations.Affiliations) {
    unique(entity.Id);
    problems.push(...checkTimeline(entity.Timeline, REQUIRED_KEYS.affiliation, entity.Id));
    for (const { from, set } of sets(entity)) {
      const where = `${entity.Id} (${from})`;
      choice(set, where);
      set.FlexibleExperience?.Options.forEach(ref => stat(ref, where));
      [set.PrimaryLanguage, set.Protocol, ...(set.SecondaryLanguages ?? [])].forEach(ref => ref && stat(ref, where));
    }
  }
  for (const entity of files.affiliations.Subaffiliations) {
    unique(entity.Id);
    if (!affiliationIds.has(entity.Parent)) problems.push(`${entity.Id}: unknown parent '${entity.Parent}'`);
    problems.push(...checkTimeline(entity.Timeline, REQUIRED_KEYS.subaffiliation, entity.Id));
    for (const { from, set } of sets(entity)) {
      const where = `${entity.Id} (${from})`;
      choice(set, where);
      set.FlexibleExperience?.Options.forEach(ref => stat(ref, where));
    }
  }
  for (const entity of files.modules.Modules) {
    unique(entity.Id);
    problems.push(...checkTimeline(entity.Timeline, REQUIRED_KEYS.module, entity.Id));
    for (const { from, set } of sets(entity)) choice(set, `${entity.Id} (${from})`);
    const optionIds = new Set<string>();
    for (const option of entity.Options ?? []) {
      const where = `${entity.Id} / ${option.Id}`;
      if (optionIds.has(option.Id)) problems.push(`${where}: option id is used twice`);
      optionIds.add(option.Id);
      problems.push(...checkTimeline(option.Timeline, REQUIRED_KEYS.moduleOption, where));
      for (const { from, set } of sets(option)) choice(set, `${where} (${from})`);
    }
    for (const offer of entity.AlsoOffered ?? []) {
      if (offer.When) requirement(offer.When, `${entity.Id} offered in stage ${offer.Stage}`);
    }
  }
  for (const entity of files.fields.Fields) {
    unique(entity.Id);
    problems.push(...checkTimeline(entity.Timeline, REQUIRED_KEYS.field, entity.Id));
    for (const { from, set } of sets(entity)) {
      const where = `${entity.Id} (${from})`;
      choice(set, where);
      if (set.Skills) fieldSkills(set.Skills, where);
    }
  }
  for (const entity of files.schools.Schools) {
    unique(entity.Id);
    problems.push(...checkTimeline(entity.Timeline, REQUIRED_KEYS.school, entity.Id));
    for (const { from, set } of sets(entity)) {
      const where = `${entity.Id} (${from})`;
      choice(set, where);
      for (const [level, entry] of Object.entries(set.Levels ?? {})) {
        if (!levels.has(level)) problems.push(`${where}: unknown level '${level}'`);
        entry.Fields.forEach(id => {
          if (!fieldIds.has(id)) problems.push(`${where}: unknown field '${id}'`);
        });
      }
    }
  }

  citation(files.affiliations.Change.Citation, 'affiliation change');
  citation(files.schools.Citation, 'schools');
  for (const level of files.schools.Levels) {
    if (level.Requires !== undefined && !levels.has(level.Requires)) {
      problems.push(`level '${level.Id}': requires unknown level '${level.Requires}'`);
    }
  }
  if (!files.schools.Levels.some(level => level.First)) problems.push('schools: no level is marked First');
  experience(files.defaults.Experience, 'defaults');
  if (files.defaults.Prereq) requirement(files.defaults.Prereq, 'defaults');
  citation(files.defaults.Citation, 'defaults');
  citation(files.lifeEvents.Citation, 'life events');
  const rolls = files.lifeEvents.Outcomes.map(outcome => outcome.Roll);
  if (new Set(rolls).size !== rolls.length) problems.push('life events: an outcome roll is listed twice');
  for (const outcome of files.lifeEvents.Outcomes) {
    outcome.Restricted?.Kinds.forEach(kind => {
      if (!kinds.has(kind)) problems.push(`life event outcome ${outcome.Roll}: unknown kind '${kind}'`);
    });
  }
  for (const entry of files.lifeEvents.Modifiers) {
    entry.Rules.forEach(rule => {
      if ('When' in rule) requirement(rule.When, `life-event modifier '${rule.Label}' (${entry.From})`);
    });
  }
  for (const definition of files.tags.Tags) {
    if (ids.has(definition.Id)) problems.push(`${definition.Id}: defined in tags.json and as an entity`);
  }
  return problems;
}

