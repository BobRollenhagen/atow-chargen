/*
 * Working with experience entries the way the stages present them: filling
 * bindings, finding the parameters a player still has to choose, offering the
 * values a parameter can take, and turning a finished choice into an award.
 */
import { Catalog, ParamDomain, ParamOption, StatId, StatRef, isBinding, isChoice } from './catalog';
import { EvaluationContext, evaluate } from './evaluate';
import { Experience, FieldSkill, OptionEntry, Requirement } from './rules-data';
import { resolveBindings } from './xp';

/** XP the character gets in one stat. Every parameter has a value. */
export type Award = { Stat: StatId, Params?: Record<string, string>, Quantity: number };

/** A change to the XP a widget gives: awards to add and awards to take back. */
export type AwardChange = { add: Award[], remove: Award[] };

/** Values the character's choices supply to `{ Bind }` parameters, by binding id. */
export type Bindings = Readonly<Record<string, string>>;

/** A stat to pick, with the most XP it may take when XP is shared out. */
export type StatOption = StatRef & { Limit?: number };

/* ---------- bindings ---------- */

export function bindRequirement(requirement: Requirement, bindings: Bindings): Requirement {
  if ('And' in requirement) return { ...requirement, And: requirement.And.map(child => bindRequirement(child, bindings)) };
  if ('Or' in requirement) return { ...requirement, Or: requirement.Or.map(child => bindRequirement(child, bindings)) };
  if ('Not' in requirement) return { ...requirement, Not: bindRequirement(requirement.Not, bindings) };
  if ('If' in requirement) {
    const list = (children: readonly Requirement[]) => children.map(child => bindRequirement(child, bindings));
    return {
      ...requirement,
      If: list(requirement.If),
      Then: list(requirement.Then),
      ...(requirement.Else ? { Else: list(requirement.Else) } : {})
    };
  }
  if ('Tag' in requirement) return requirement;
  if ('Sum' in requirement) return { ...requirement, Sum: requirement.Sum.map(ref => resolveBindings(ref, bindings)) };
  return { ...requirement, ...resolveBindings(requirement, bindings) };
}

function bindOption<T extends OptionEntry>(entry: T, bindings: Bindings): T {
  return 'AnyOf' in entry ? entry : { ...entry, ...resolveBindings(entry, bindings) };
}

export function bindExperience(entries: readonly Experience[], bindings: Bindings): Experience[] {
  return entries.map(entry => {
    const condition = entry.If ? { If: bindRequirement(entry.If, bindings) } : {};
    if ('Or' in entry) return { ...entry, Or: entry.Or.map(ref => resolveBindings(ref, bindings)), ...condition };
    if ('Pick' in entry) {
      return { ...entry, Pick: { ...entry.Pick, Options: entry.Pick.Options.map(option => bindOption(option, bindings)) }, ...condition };
    }
    if ('Set' in entry) return { ...entry, Set: { Options: entry.Set.Options.map(option => bindOption(option, bindings)) }, ...condition };
    return { ...entry, ...resolveBindings(entry, bindings), ...condition };
  });
}

/* ---------- conditions and totals ---------- */

/** The entries whose `If` holds in the context, without the `If`. */
export function applicable(entries: readonly Experience[], context: EvaluationContext): Experience[] {
  return entries.flatMap(entry => {
    if (!entry.If) return [entry];
    if (evaluate(entry.If, context) !== true) return [];
    return [withoutCondition(entry)];
  });
}

/** The same entry with no `If`. */
export function withoutCondition(entry: Experience): Experience {
  const { Quantity } = entry;
  if ('Or' in entry) return { Or: entry.Or, Quantity };
  if ('Pick' in entry) return { Pick: entry.Pick, Quantity };
  if ('Set' in entry) return { Set: entry.Set, Quantity };
  return { Stat: entry.Stat, ...(entry.Params ? { Params: entry.Params } : {}), Quantity };
}

/** The XP a list of entries is worth: a Pick counts once for each stat picked. */
export function experienceTotal(entries: readonly Experience[]): number {
  return entries.reduce((total, entry) => total + ('Pick' in entry ? entry.Pick.Count : 1) * entry.Quantity, 0);
}

/** A field's skills as experience, each worth the same XP. */
export function fieldExperience(skills: readonly FieldSkill[], quantity: number): Experience[] {
  return skills.map((skill): Experience => ({ ...skill, Quantity: quantity }));
}

/* ---------- parameters still to choose ---------- */

export type OpenParam = {
  name: string,
  domain: ParamDomain,
  /** For free text: the template the value goes into, where `{}` stands. */
  template?: string
};

/** The parameters of a stat that still need a value: `{ Choose }` ones, and required ones left out. */
export function openParams(catalog: Catalog, ref: StatRef): OpenParam[] {
  return catalog.params(ref.Stat).flatMap(([name, domain]) => {
    const value = ref.Params?.[name];
    if (isChoice(value)) {
      return [{ name, domain, ...(typeof value.Choose === 'string' ? { template: value.Choose } : {}) }];
    }
    return value === undefined && domain.Required ? [{ name, domain }] : [];
  });
}

/** Every value to offer for a parameter, or undefined when it takes free text. */
export function paramOptions(catalog: Catalog, domain: ParamDomain): ParamOption[] | undefined {
  if ('Options' in domain) return domain.Options;
  if ('Ref' in domain) return catalog.statsOfKind(domain.Ref).map(stat => ({ Id: stat.Id, Label: stat.Label }));
  return undefined;
}

export function withParam<T extends StatRef>(ref: T, name: string, value: string): T {
  return { ...ref, Params: { ...ref.Params, [name]: value } };
}

/** Free text put into a parameter's template, if it has one. */
export function fillTemplate(param: OpenParam, text: string): string {
  return param.template ? param.template.replace('{}', text) : text;
}

/** The award for a stat, or undefined while it has parameters left to choose or bind. */
export function toAward(catalog: Catalog, ref: StatRef, quantity: number): Award | undefined {
  if (openParams(catalog, ref).length) return undefined;
  const params: Record<string, string> = {};
  for (const [name, value] of Object.entries(ref.Params ?? {})) {
    if (typeof value !== 'string') return undefined;
    params[name] = value;
  }
  return { Stat: ref.Stat, ...(Object.keys(params).length ? { Params: params } : {}), Quantity: quantity };
}

/** The same award with the opposite amount, to take it back. */
export function negate(award: Award): Award {
  return { ...award, Quantity: -award.Quantity };
}

/* ---------- options ---------- */

/** Every stat a list of option entries stands for. `{ AnyOf }` is every stat of a kind. */
export function expandOptions(catalog: Catalog, entries: readonly OptionEntry[]): StatOption[] {
  return entries.flatMap(entry => {
    const limit = entry.Limit !== undefined ? { Limit: entry.Limit } : {};
    if (!('AnyOf' in entry)) return [entry];
    return catalog.statsOfKind(entry.AnyOf).map(stat => ({ Stat: stat.Id, ...limit }));
  });
}
