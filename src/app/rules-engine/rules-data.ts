/*
 * The shapes of the rule files in src/rules. Everything the setting knows
 * lives in those files; these types only describe their structure.
 */
import { CatalogData, StatRef } from './catalog';
import { ExclusiveTagGroup, TagDefinition, TagId } from './tags/tags';

/* ---------- requirements ---------- */

export type Comparison = '>' | '>=' | '<' | '<=' | '=';

/** A stat at some level or with some amount of XP. */
export type StatRequirement = StatRef & { Op: Comparison } & ({ Level: number } | { Exp: number });

/** The levels of several stats added together. */
export type SumRequirement = { Sum: StatRef[], Op: Comparison, Level: number };

/** The character holds a tag, at least `Count` times (default 1). */
export type TagRequirement = { Tag: TagId, Count?: number };

type RequirementNode =
  | StatRequirement
  | SumRequirement
  | TagRequirement
  | { And: Requirement[] }
  | { Or: Requirement[], Count?: number }
  | { Not: Requirement }
  | { If: Requirement[], Then: Requirement[], Else?: Requirement[] };

/** `Strict` marks a requirement that must hold at the end of character creation, not only when chosen. */
export type Requirement = RequirementNode & { Strict?: boolean };

/* ---------- experience ---------- */

/** One entry of a list to pick from: a stat, or every stat of a kind. */
export type OptionEntry = (StatRef | { AnyOf: string }) & { Limit?: number };

export type Experience = (
  | StatRef
  | { Or: StatRef[] }
  | { Pick: { Count: number, Options: OptionEntry[] } }
  | { Set: { Options: OptionEntry[] } }
) & { Quantity: number, If?: Requirement };

export type FieldSkill =
  | StatRef
  | { Or: StatRef[] }
  | { Pick: { Count: number, Options: OptionEntry[] } };

export type Citation = { Book: string, Page: number, Notes?: string[] };

/* ---------- timelines ---------- */

/**
 * One change to an entity. From that year on, `Set` keys replace the entity's
 * keys and `Unset` keys are dropped; `Remove` makes it unavailable until a
 * later `Set` brings it back. The first `Set`, and any after a `Remove`, must
 * be complete.
 */
export type TimelineEvent<T> = { From: number } & (
  | { Remove: true }
  | { Set?: Partial<T>, Unset?: (keyof T)[] }
);

export type TimelineEntity<T> = { Id: TagId, Timeline: TimelineEvent<T>[] };

/* ---------- entities ---------- */

export type Labelled = { Id: string, Label: string };

type Choice = {
  Label: string,
  /** Tags a character gets from this choice, besides the choice's own id. */
  Tags?: TagId[],
  Prereq?: Requirement,
  Citation?: Citation,
  ArchetypeScore?: Record<string, number>
};

export type AffiliationInfo = Choice & {
  Cost: number,
  /** Values this choice supplies to `{ Bind }` parameters, by binding id. */
  Bindings?: Record<string, string>,
  Experience: Experience[],
  FlexibleExperience?: { Quantity: number, Options: StatRef[] },
  PrimaryLanguage?: StatRef,
  SecondaryLanguages?: StatRef[],
  Protocol?: StatRef
};

export type SubaffiliationInfo = Omit<AffiliationInfo, 'Cost' | 'PrimaryLanguage' | 'SecondaryLanguages' | 'Protocol'>
  & { Cost?: number };

export type ModuleInfo = Choice & {
  Cost: number,
  Duration: number,
  Experience: Experience[]
};

export type ModuleOptionInfo = Choice & {
  Experience: Experience[],
  Cost?: number,
  DurationModifier?: number
};

/** A module also offered in another stage, when a requirement holds. */
export type AlsoOffered = {
  Stage: number,
  When?: Requirement,
  /** Overrides the module's duration: the stage then lasts until this age. */
  Duration?: { UntilAge: number }
};

export type ModuleEntity = TimelineEntity<ModuleInfo> & {
  Stage: number,
  Options?: { Id: string, Timeline: TimelineEvent<ModuleOptionInfo>[] }[],
  AlsoOffered?: AlsoOffered[]
};

export type FieldInfo = Choice & { Skills: FieldSkill[] };

export type SchoolLevel = { Duration: number, Fields: TagId[] };

export type SchoolInfo = Choice & {
  Cost: number,
  Experience: Experience[],
  Levels: Record<string, SchoolLevel>
};

/* ---------- files ---------- */

export type RulesFiles = {
  catalog: CatalogData,
  books: { Books: Labelled[] },
  archetypes: { Archetypes: Labelled[] },
  tags: { Tags: TagDefinition[], Exclusive?: ExclusiveTagGroup[] },
  affiliations: {
    Affiliations: TimelineEntity<AffiliationInfo>[],
    Subaffiliations: (TimelineEntity<SubaffiliationInfo> & { Parent: TagId })[]
  },
  modules: { Modules: ModuleEntity[] },
  fields: { Fields: TimelineEntity<FieldInfo>[] },
  schools: { Levels: Labelled[], Schools: TimelineEntity<SchoolInfo>[] },
  defaults: { Citation?: Citation, Experience: Experience[], Prereq?: Requirement },
  lifeEventModifiers: { Timeline: { From: number, Rules: { Label: string, Value: number, When: Requirement }[] }[] }
};
