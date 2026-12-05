import { beforeAll, describe, expect, it } from 'vitest';

import { AffiliationsService } from './affiliation/affiliations.service';
import { BackgroundsService } from './background/backgrounds.service';
import { EducationService } from './education/education.service';
import { FieldService } from './education/field.service';
import { Eternal, Experience, Requirement } from './utils/common';
import { EducationType } from './education/education';
import { requiredMatches } from './utils/reqs/requirements';

/*
 * Checks over all of the rule data, across every year the app supports.
 * These catch data-entry mistakes that the type system can't: references to
 * modules or fields that don't exist, and prerequisites no character can meet.
 * Everything here is derived from the data; no faction or module is named.
 */

const FIRST_YEAR = 2398;
const LAST_YEAR = 3250;

/**
 * How many name problems are still open. Most are Field requirements written
 * as a description rather than a field name, so they never match a field the
 * character took; each needs a rules decision. Lower this as they are fixed.
 * Names stay out of this file: they belong to the rule data.
 */
const KNOWN_NAME_PROBLEMS = 14;

type Source = { where: string, requirement: Requirement };

/** Where a character comes from, as far as location requirements can tell. */
type Origin = {
  /** undefined for a generic origin standing in for factions not entered yet */
  affiliation?: string,
  subaffiliation?: string,
  isClanner: boolean,
  isInner: boolean,
  isPeriphery: boolean
};

/** true, false, or undefined when the data alone can't decide it. */
type Tri = boolean | undefined;

function walk(requirement: Requirement, visit: (requirement: Requirement) => void): void {
  visit(requirement);
  if ('Not' in requirement) walk(requirement.Not, visit);
  if ('And' in requirement) requirement.And.forEach(child => walk(child, visit));
  if ('Or' in requirement) requirement.Or.forEach(child => walk(child, visit));
  if ('If' in requirement) {
    [...requirement.If, ...requirement.Then, ...(requirement.Else ?? [])]
      .forEach(child => walk(child, visit));
  }
}

function experienceRequirements(where: string, experience: readonly Experience[] | undefined): Source[] {
  return (experience ?? []).flatMap(entry =>
    'If' in entry && entry.If ? [{ where: `${where} (conditional XP)`, requirement: entry.If }] : []);
}

/**
 * Evaluates a requirement for one origin. Anything that depends on the
 * character's choices or stats is unknown; location and affiliation are known.
 */
function evaluateForOrigin(requirement: Requirement, origin: Origin): Tri {
  if ('IsClanner' in requirement) return requirement.IsClanner === origin.isClanner;
  if ('IsInner' in requirement) return requirement.IsInner === origin.isInner;
  if ('IsPerifphery' in requirement) return requirement.IsPerifphery === origin.isPeriphery;
  if ('Affiliation' in requirement) {
    return origin.affiliation === undefined ? undefined : requirement.Affiliation === origin.affiliation;
  }
  if ('Subaffiliation' in requirement) {
    return origin.subaffiliation === undefined ? undefined : requirement.Subaffiliation === origin.subaffiliation;
  }
  if ('Not' in requirement) {
    const result = evaluateForOrigin(requirement.Not, origin);
    return result === undefined ? undefined : !result;
  }
  if ('And' in requirement) {
    const results = requirement.And.map(child => evaluateForOrigin(child, origin));
    if (results.includes(false)) return false;
    return results.includes(undefined) ? undefined : true;
  }
  if ('Or' in requirement) {
    const results = requirement.Or.map(child => evaluateForOrigin(child, origin));
    const count = requiredMatches(requirement);
    const matches = results.filter(result => result === true).length;
    if (matches >= count) return true;
    const unknown = results.filter(result => result === undefined).length;
    return matches + unknown < count ? false : undefined;
  }
  if ('If' in requirement) {
    const all = (list: readonly Requirement[]): Tri => evaluateForOrigin({ And: list } as Requirement, origin);
    const condition = all(requirement.If);
    const then = all(requirement.Then);
    const otherwise = requirement.Else ? all(requirement.Else) : true;
    if (condition === true) return then;
    if (condition === false) return otherwise;
    return then === false && otherwise === false ? false : undefined;
  }
  return undefined;
}

/**
 * Stand-ins for factions that requirements name but that aren't entered yet:
 * location flags are known, the affiliation itself is not.
 */
const GENERIC_ORIGINS: Origin[] = [
  { isClanner: true, isInner: false, isPeriphery: false },
  { isClanner: false, isInner: true, isPeriphery: false },
  { isClanner: false, isInner: false, isPeriphery: true },
];

describe('rule data', () => {
  const affiliationNames = new Set<string>();
  const subaffiliationNames = new Set<string>();
  const backgroundNames: Record<1 | 2 | 4, Set<string>> = { 1: new Set(), 2: new Set(), 4: new Set() };
  const educationNames = new Set<string>();
  const fieldNames = new Set<string>();
  const origins = new Map<string, Origin>();
  const sources: Source[] = [];

  beforeAll(() => {
    const affiliations = new AffiliationsService();
    const backgrounds = new BackgroundsService();
    const fields = new FieldService();
    const education = new EducationService(fields);
    const seen = new Set<string>();
    const add = (where: string, requirement: Requirement | undefined) => {
      if (!requirement) return;
      const key = `${where}|${JSON.stringify(requirement, (_, value) => value instanceof RegExp ? value.source : value)}`;
      if (seen.has(key)) return;
      seen.add(key);
      sources.push({ where, requirement });
    };

    for (let year = FIRST_YEAR; year <= LAST_YEAR; year++) {
      for (const aff of affiliations.At(year)) {
        affiliationNames.add(aff.Name);
        add(`affiliation ${aff.Name}`, aff.Prereq);
        experienceRequirements(`affiliation ${aff.Name}`, aff.Experience).forEach(s => add(s.where, s.requirement));
        const affOrigin = {
          affiliation: aff.Name,
          isClanner: !!aff.IsClanner,
          isInner: !!aff.IsInner,
          isPeriphery: !!aff.IsPeriphery
        };
        origins.set(aff.Name, affOrigin);
        for (const sub of aff.Subaffiliations) {
          subaffiliationNames.add(sub.Name);
          add(`subaffiliation ${aff.Name} / ${sub.Name}`, sub.Prereq);
          experienceRequirements(`subaffiliation ${aff.Name} / ${sub.Name}`, sub.Experience)
            .forEach(s => add(s.where, s.requirement));
          origins.set(`${aff.Name}/${sub.Name}`, {
            affiliation: aff.Name,
            subaffiliation: sub.Name,
            isClanner: sub.IsClanner ?? affOrigin.isClanner,
            isInner: sub.IsInner ?? affOrigin.isInner,
            isPeriphery: sub.IsPeriphery ?? affOrigin.isPeriphery
          });
        }
      }

      for (const stage of [1, 2, 4] as const) {
        for (const background of backgrounds.At(year, stage)) {
          backgroundNames[stage].add(background.Name);
          add(`stage ${stage} ${background.Name}`, background.Prereq);
          experienceRequirements(`stage ${stage} ${background.Name}`, background.Experience)
            .forEach(s => add(s.where, s.requirement));
          for (const option of background.Options ?? []) {
            add(`stage ${stage} ${background.Name} / ${option.Name}`, option.Prereq);
            experienceRequirements(`stage ${stage} ${background.Name} / ${option.Name}`, option.Experience)
              .forEach(s => add(s.where, s.requirement));
          }
        }
      }

      for (const school of education.At(year)) {
        educationNames.add(school.Name);
        add(`education ${school.Name}`, school.Prereq);
        experienceRequirements(`education ${school.Name}`, school.Experience).forEach(s => add(s.where, s.requirement));
      }

      for (const field of fields.At(year)) {
        fieldNames.add(field.Name);
        add(`field ${field.Name}`, field.Prereq);
      }
    }
  });

  it('finds rule data to check', () => {
    expect(affiliationNames.size).toBeGreaterThanOrEqual(3);
    expect(sources.length).toBeGreaterThan(50);
    expect(origins.size).toBeGreaterThan(10);
  });

  it('names only subaffiliations, modules and fields that exist', () => {
    const problems = new Set<string>();
    for (const { where, requirement } of sources) {
      walk(requirement, current => {
        if ('Subaffiliation' in current && !subaffiliationNames.has(current.Subaffiliation)) {
          problems.add(`${where}: unknown subaffiliation '${current.Subaffiliation}'`);
        }
        if ('Stage' in current) {
          const known = current.Stage === 3
            ? educationNames
            : current.Stage === 0 ? undefined : backgroundNames[current.Stage];
          if (known && !known.has(current.Name)) {
            problems.add(`${where}: unknown stage ${current.Stage} module '${current.Name}'`);
          }
        }
        if ('Field' in current && typeof current.Field === 'string' && !fieldNames.has(current.Field)) {
          problems.add(`${where}: unknown field '${current.Field}'`);
        }
      });
    }
    expect(problems.size, [...problems].sort().join('\n')).toBe(KNOWN_NAME_PROBLEMS);
  });

  it('lists only fields that exist in school levels', () => {
    const education = new EducationService(new FieldService());
    const problems = new Set<string>();
    for (let year = FIRST_YEAR; year <= LAST_YEAR; year++) {
      for (const school of education.Educations) {
        const info = school.At((year - FIRST_YEAR) as Eternal);
        for (const level of [EducationType.Basic, EducationType.Advanced, EducationType.Special]) {
          for (const option of info?.[level]?.Options ?? []) {
            if (!fieldNames.has(option.Name)) problems.add(`${info!.Name} ${EducationType[level]}: '${option.Name}'`);
          }
        }
      }
    }
    expect([...problems]).toEqual([]);
  });

  it('has no prerequisite that every origin fails', () => {
    const allOrigins = [...origins.values(), ...GENERIC_ORIGINS];
    const problems = sources
      .filter(({ requirement }) => allOrigins.every(origin => evaluateForOrigin(requirement, origin) === false))
      .map(({ where }) => where);
    expect(problems).toEqual([]);
  });
});
