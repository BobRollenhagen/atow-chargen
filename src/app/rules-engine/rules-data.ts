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

/** The keys of T that may be left out. */
export type OptionalKeys<T> = { [K in keyof T]-?: {} extends Pick<T, K> ? K : never }[keyof T];

/** An entity becomes available from a year, complete. */
export type TimelineAdd<T> = { From: number, Add: T };
/** From a year, `Set` keys replace the entity's keys and `Unset` keys (optional ones only) are dropped. */
export type TimelineChange<T> = { From: number, Set?: Partial<T>, Unset?: OptionalKeys<T>[] };
/** The entity is unavailable from a year until a later `Add`. */
export type TimelineRemove = { From: number, Remove: true };

/**
 * One event in an entity's history. A timeline opens with an `Add`, and an
 * entity comes back after a `Remove` with another `Add`.
 */
export type TimelineEvent<T> = TimelineAdd<T> | TimelineChange<T> | TimelineRemove;

export type TimelineEntity<T> = { Id: TagId, Timeline: TimelineEvent<T>[] };

/* ---------- entities ---------- */

export type Labelled = { Id: string, Label: string };

/** An archetype's id. Archetypes are defined in archetypes.json, so the type guards the namespace. */
export type ArchetypeId = `archetype:${string}`;
export type Archetype = { Id: ArchetypeId, Label: string };

type Choice = {
  Label: string,
  /** Tags a character gets from this choice, besides the choice's own id. */
  Tags?: TagId[],
  Prereq?: Requirement,
  Citation?: Citation,
  ArchetypeScore?: Partial<Record<ArchetypeId, number>>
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

/** A level of field. `First`: the first field taken must be of this level. `Requires`: another level taken first. */
export type SchoolLevelDefinition = Labelled & { First?: boolean, Requires?: string };

export type SchoolInfo = Choice & {
  Cost: number,
  Experience: Experience[],
  Levels: Record<string, SchoolLevel>
};

/* ---------- life events ---------- */

export type LifeEventOutcome = {
  Roll: number,
  Label: string,
  /** XP to share out, by stage ('1' to '4'). */
  Experience: Record<string, number>,
  /** At least 1/Fraction of the XP, rounded up, goes to stats of these kinds. */
  Restricted?: { Fraction: number, Kinds: string[] }
};

/** A modifier to the life-event roll: a fixed value when a requirement holds, or a value per step of XP. */
export type LifeEventModifierRule = { Label: string, Value: number } & (
  | { When: Requirement }
  /** Value × ⌈(XP − Over) / Step⌉, from Minimum XP on, not counting life-event XP. */
  | { PerXp: { Minimum: number, Over: number, Step: number } }
);

/* ---------- vitals ---------- */

export type Vitals = {
  EarliestYear: number,
  LatestYear: number,
  MinimumAge: number,
  StartingYear: number,
  StartingAge: number,
  TargetExperience: number,
  MinimumTargetExperience: number
};

/* ---------- files ---------- */

/**
 * The share of affiliation XP a character keeps on changing affiliation: of
 * the XP from the affiliation it held, and of the new one's. Each award is
 * multiplied and rounded down.
 */
export type AffiliationChangeXp = { Held: number, New: number };

/** How a stage is presented: "Stage N - Title", and what the player is asked to do. */
export type StageText = { Stage: number, Title: string, Prompt?: string };

export type RulesFiles = {
  catalog: CatalogData,
  books: { Books: Labelled[] },
  archetypes: { Archetypes: Archetype[] },
  tags: { Tags: TagDefinition[], Exclusive?: ExclusiveTagGroup[] },
  affiliations: {
    Affiliations: TimelineEntity<AffiliationInfo>[],
    Subaffiliations: (TimelineEntity<SubaffiliationInfo> & { Parent: TagId })[],
    /** XP in one language the affiliation offers. */
    Language: { Quantity: number },
    Change: {
      Citation: Citation,
      /** By stage number: what the character keeps of affiliation XP when changing affiliation in that stage. Not listed: the change adds no XP. */
      Experience?: { [stage: string]: AffiliationChangeXp }
    }
  },
  modules: { Modules: ModuleEntity[] },
  fields: { Fields: TimelineEntity<FieldInfo>[] },
  schools: {
    Citation: Citation,
    /** XP each skill of a field gives. */
    FieldSkillXp: number,
    /** The most fields one school can teach a character. */
    MaxFields: number,
    Levels: SchoolLevelDefinition[],
    Schools: TimelineEntity<SchoolInfo>[]
  },
  defaults: { Citation?: Citation, Experience: Experience[], Prereq?: Requirement, Vitals: Vitals, Stages: StageText[] },
  lifeEvents: {
    Citation: Citation,
    /** How many six-sided dice the roll adds up. */
    Dice: number,
    Outcomes: LifeEventOutcome[],
    Modifiers: { From: number, Rules: LifeEventModifierRule[] }[]
  }
};
