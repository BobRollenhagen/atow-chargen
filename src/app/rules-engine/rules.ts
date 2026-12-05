import { Catalog } from './catalog';
import {
  AffiliationChangeXp, AffiliationInfo, ArchetypeId, Citation, FieldInfo, LifeEventModifierRule, ModuleEntity, ModuleInfo, ModuleOptionInfo, Requirement,
  RulesFiles, SchoolInfo, SchoolLevelDefinition, StageText, SubaffiliationInfo, TimelineEntity, Vitals
} from './rules-data';
import { TagId, TagRegistry } from './tags/tags';
import { at, eventInfo } from './timeline';
import { Year, YearRange, clampYear, toYear } from './year';

/* What the rest of the app sees: an entity as it stands in one year, with its id. */

export type Subaffiliation = SubaffiliationInfo & { Id: TagId, Parent: TagId };
export type PrimaryAffiliation = AffiliationInfo & { Id: TagId, Subaffiliations: Subaffiliation[] };
export type ModuleOption = ModuleOptionInfo & { Id: string };
export type Module = ModuleInfo & {
  Id: TagId,
  Stage: number,
  Options: ModuleOption[],
  /** Set when the module is offered here from another stage: it is only available when this holds. */
  OfferedWhen?: Requirement,
  /** Set when the stage lasts until this age instead of the module's duration. */
  UntilAge?: number
};
export type Field = FieldInfo & { Id: TagId };
export type SchoolLevelView = { Id: string, Label: string, Duration: number, Fields: Field[] };
export type School = Omit<SchoolInfo, 'Levels'> & { Id: TagId, Levels: SchoolLevelView[] };

function present<T extends object>(entity: TimelineEntity<T>, year: Year): (T & { Id: TagId }) | undefined {
  const info = at(entity.Timeline, year);
  return info && { ...info, Id: entity.Id };
}

/** The first label an entity has, used to name its tag. */
function firstLabel<T extends { Label: string }>(entity: TimelineEntity<T>): string | undefined {
  return entity.Timeline.map(event => eventInfo(event)?.Label).find(label => label !== undefined);
}

/**
 * All rule data, queried by year. Holds the stat catalog and the tag registry;
 * every entity's id is registered as a tag, so holding it means having chosen it.
 */
export class Rules {
  readonly catalog: Catalog;
  readonly tags: TagRegistry;
  private readonly books: Map<string, string>;
  private readonly archetypes: Map<ArchetypeId, string>;

  constructor(readonly files: RulesFiles) {
    this.catalog = new Catalog(files.catalog);
    this.tags = new TagRegistry(files.tags.Tags, files.tags.Exclusive ?? []);
    this.books = new Map(files.books.Books.map(book => [book.Id, book.Label]));
    this.archetypes = new Map(files.archetypes.Archetypes.map(archetype => [archetype.Id, archetype.Label]));

    const define = <T extends { Label: string }>(entities: readonly TimelineEntity<T>[]) => {
      for (const entity of entities) this.tags.define({ Id: entity.Id, Label: firstLabel(entity) ?? entity.Id });
    };
    define(files.affiliations.Affiliations);
    define(files.affiliations.Subaffiliations);
    define(files.modules.Modules);
    define(files.fields.Fields);
    define(files.schools.Schools);
  }

  get levels(): readonly SchoolLevelDefinition[] {
    return this.files.schools.Levels;
  }

  get vitals(): Vitals {
    return this.files.defaults.Vitals;
  }

  /** The years the setting covers. */
  get years(): YearRange {
    return { earliest: this.vitals.EarliestYear, latest: this.vitals.LatestYear };
  }

  /** The value as a Year, or undefined if it falls outside the setting's years. */
  year(value: number): Year | undefined {
    return toYear(value, this.years);
  }

  /** The nearest year the setting covers. */
  clampYear(value: number): Year {
    return clampYear(value, this.years);
  }

  /** Where the rules for changing affiliation are. */
  get affiliationChangeCitation(): Citation {
    return this.files.affiliations.Change.Citation;
  }

  /** What a character keeps of affiliation XP on changing affiliation in a stage; undefined when the change adds none. */
  affiliationChangeXp(stage: number): AffiliationChangeXp | undefined {
    return this.files.affiliations.Change.Experience?.[String(stage)];
  }

  /** How a stage is presented. */
  stageText(stage: number): StageText | undefined {
    return this.files.defaults.Stages.find(entry => entry.Stage === stage);
  }

  /** XP in one language the affiliation offers. */
  get affiliationLanguageXp(): number {
    return this.files.affiliations.Language.Quantity;
  }

  get schoolRules(): { Citation: Citation, FieldSkillXp: number, MaxFields: number } {
    const { Citation, FieldSkillXp, MaxFields } = this.files.schools;
    return { Citation, FieldSkillXp, MaxFields };
  }

  bookLabel(id: string): string {
    return this.books.get(id) ?? id;
  }

  archetypeLabel(id: ArchetypeId): string {
    return this.archetypes.get(id) ?? id;
  }

  get archetypeIds(): ArchetypeId[] {
    return [...this.archetypes.keys()];
  }

  /** The archetype with this id, if the rule files define one: how text from outside becomes an ArchetypeId. */
  archetype(id: string): ArchetypeId | undefined {
    return this.archetypeIds.find(known => known === id);
  }

  affiliations(year: Year): PrimaryAffiliation[] {
    return this.files.affiliations.Affiliations.flatMap(entity => {
      const affiliation = present(entity, year);
      if (!affiliation) return [];
      const subaffiliations = this.files.affiliations.Subaffiliations
        .filter(sub => sub.Parent === entity.Id)
        .flatMap(sub => {
          const info = present(sub, year);
          return info ? [{ ...info, Parent: sub.Parent }] : [];
        });
      return [{ ...affiliation, Subaffiliations: subaffiliations }];
    });
  }

  /** The modules of a stage in a year, including those another stage offers here under a condition. */
  modules(year: Year, stage: number): Module[] {
    return this.files.modules.Modules.flatMap(entity => {
      const own = entity.Stage === stage ? [undefined] : [];
      const offered = (entity.AlsoOffered ?? []).filter(offer => offer.Stage === stage);
      return [...own, ...offered].flatMap(offer => {
        const module = this.module(entity, year);
        if (!module) return [];
        return [{
          ...module,
          ...(offer ? { Stage: stage } : {}),
          ...(offer?.When ? { OfferedWhen: offer.When } : {}),
          ...(offer?.Duration ? { UntilAge: offer.Duration.UntilAge } : {})
        }];
      });
    });
  }

  private module(entity: ModuleEntity, year: Year): Module | undefined {
    const info = present(entity, year);
    if (!info) return undefined;
    const options = (entity.Options ?? []).flatMap(option => {
      const optionInfo = at(option.Timeline, year);
      return optionInfo ? [{ ...optionInfo, Id: option.Id }] : [];
    });
    return { ...info, Stage: entity.Stage, Options: options };
  }

  fields(year: Year): Field[] {
    return this.files.fields.Fields.flatMap(entity => present(entity, year) ?? []);
  }

  /** Schools in a year, each level listing the fields as they stand that year. */
  schools(year: Year): School[] {
    const fields = new Map(this.fields(year).map(field => [field.Id, field]));
    return this.files.schools.Schools.flatMap(entity => {
      const school = present(entity, year);
      if (!school) return [];
      const levels = this.levels.flatMap(level => {
        const entry = school.Levels[level.Id];
        if (!entry) return [];
        return [{
          Id: level.Id,
          Label: level.Label,
          Duration: entry.Duration,
          Fields: entry.Fields.flatMap(id => fields.get(id) ?? [])
        }];
      });
      return [{ ...school, Levels: levels }];
    });
  }

  /** The life-event modifier rules in force in a year. */
  lifeEventModifiers(year: Year): LifeEventModifierRule[] {
    return this.files.lifeEvents.Modifiers.filter(entry => entry.From <= year).pop()?.Rules ?? [];
  }
}
