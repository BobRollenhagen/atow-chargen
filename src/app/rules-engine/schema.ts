/*
 * JSON Schemas for the rule files, so an editor flags a mistake as it is
 * typed: a misspelt key, or an unknown stat, parameter, option, tag, book,
 * archetype, field or level. The structure mirrors rules-data.ts; the lists of
 * ids come from the rule data, so the schemas are generated from it
 * (`npm run rules:schema`) and a spec fails when they are out of date.
 *
 * This file has no runtime imports, so Node can run it as it is
 * (tools/rules-schema.mts).
 */
import type { ParamDomain, StatDefinition } from './catalog';
import type { RulesFiles } from './rules-data';

export type JsonSchema = { [keyword: string]: unknown };

/** The rule files, by their key in RulesFiles. Each has a schema of the same name. */
export const RULE_FILES: Record<keyof RulesFiles, string> = {
  affiliations: 'affiliations',
  archetypes: 'archetypes',
  books: 'books',
  catalog: 'catalog',
  defaults: 'defaults',
  fields: 'fields',
  lifeEvents: 'life-events',
  modules: 'modules',
  schools: 'schools',
  tags: 'tags'
};

/** The schema that holds the definitions the others share. */
export const SHARED_SCHEMA = 'defs';

/** The keys the first event of each kind of entity's timeline must set. */
export const REQUIRED_KEYS = {
  affiliation: ['Label', 'Cost', 'Experience'],
  subaffiliation: ['Label', 'Experience'],
  module: ['Label', 'Cost', 'Duration', 'Experience'],
  moduleOption: ['Label', 'Experience'],
  field: ['Label', 'Skills'],
  school: ['Label', 'Cost', 'Experience', 'Levels']
} as const;

const DRAFT = 'https://json-schema.org/draft/2020-12/schema';
const GENERATED = 'Generated from the rule files by `npm run rules:schema`. Do not edit.';
const SLUG = '[a-z0-9]+(?:-[a-z0-9]+)*';
const NAMESPACED = `^${SLUG}:${SLUG}$`;

/* ---------- small builders ---------- */

const def = (name: string): JsonSchema => ({ $ref: `#/$defs/${name}` });
const shared = (name: string): JsonSchema => ({ $ref: `${SHARED_SCHEMA}.schema.json#/$defs/${name}` });
const array = (items: JsonSchema, extra: JsonSchema = {}): JsonSchema => ({ type: 'array', items, ...extra });
const text: JsonSchema = { type: 'string', minLength: 1 };
const integer: JsonSchema = { type: 'integer' };
const year: JsonSchema = { type: 'integer', description: 'The in-game year from which this applies.' };

/** An object that allows only the keys listed. */
function closed(properties: Record<string, JsonSchema>, required: readonly string[] = [], extra: JsonSchema = {}): JsonSchema {
  return { type: 'object', properties, ...(required.length ? { required: [...required] } : {}), additionalProperties: false, ...extra };
}

/** An object that extends another definition with more keys, and allows no others. */
function extending(base: string, properties: Record<string, JsonSchema>, required: readonly string[] = [], extra: JsonSchema = {}): JsonSchema {
  return {
    type: 'object',
    allOf: [def(base)],
    properties,
    ...(required.length ? { required: [...required] } : {}),
    unevaluatedProperties: false,
    ...extra
  };
}

/** One of a list of ids, each described by its label. An empty list allows nothing. */
function ids(entries: readonly { Id: string, Label?: string }[], description?: string): JsonSchema {
  if (!entries.length) return { description: description ?? 'None are defined yet.', not: {} };
  return {
    ...(description ? { description } : {}),
    enum: entries.map(entry => entry.Id),
    enumDescriptions: entries.map(entry => entry.Label ?? entry.Id)
  };
}

/* ---------- ids known to the rule data ---------- */

type Entity = { Id: string, Timeline: readonly { From: number, Set?: { Label?: string } }[] };

function labelled(entities: readonly Entity[]): { Id: string, Label?: string }[] {
  return entities.map(entity => ({ Id: entity.Id, Label: entity.Timeline.find(event => event.Set?.Label)?.Set?.Label }));
}

/** Every tag a requirement can name: those defined in tags.json and every entity's id. */
function knownTags(files: RulesFiles): { Id: string, Label?: string }[] {
  const all = [
    ...files.tags.Tags,
    ...labelled(files.affiliations.Affiliations),
    ...labelled(files.affiliations.Subaffiliations),
    ...labelled(files.modules.Modules),
    ...labelled(files.fields.Fields),
    ...labelled(files.schools.Schools)
  ];
  const seen = new Set<string>();
  return all.filter(entry => !seen.has(entry.Id) && seen.add(entry.Id));
}

/* ---------- stats and their parameters ---------- */

function paramValue(domain: ParamDomain, statsOfKind: (kind: string) => StatDefinition[]): JsonSchema {
  const description = domain.Label ? { description: domain.Label } : {};
  if ('Options' in domain) {
    return { ...description, anyOf: [ids(domain.Options), def('Choose'), def('Bind')] };
  }
  if ('Ref' in domain) {
    return { ...description, anyOf: [ids(statsOfKind(domain.Ref)), def('Choose'), def('Bind')] };
  }
  return { ...description, anyOf: [{ type: 'string', pattern: '\\S' }, def('ChooseText'), def('Bind')] };
}

/**
 * For each stat, the parameters it takes: its own, then its kind's. Stats that
 * take the same parameters share one entry.
 */
function statParams(files: RulesFiles): JsonSchema[] {
  const catalog = files.catalog;
  const kindOf = (id: string) => id.slice(0, id.indexOf(':'));
  const statsOfKind = (kind: string) => catalog.Stats.filter(stat => kindOf(stat.Id) === kind);
  const groups = new Map<string, { stats: string[], params: JsonSchema, required: boolean }>();

  for (const stat of catalog.Stats) {
    const kind = catalog.Kinds.find(entry => entry.Id === kindOf(stat.Id));
    const params = [...Object.entries(stat.Params ?? {}), ...Object.entries(kind?.Params ?? {})];
    const required = params.filter(([, domain]) => domain.Required).map(([name]) => name);
    const schema = closed(
      Object.fromEntries(params.map(([name, domain]) => [name, paramValue(domain, statsOfKind)])),
      required
    );
    const key = JSON.stringify(schema);
    const group = groups.get(key) ?? { stats: [], params: schema, required: required.length > 0 };
    group.stats.push(stat.Id);
    groups.set(key, group);
  }

  return [...groups.values()].map(group => ({
    if: { properties: { Stat: group.stats.length === 1 ? { const: group.stats[0] } : { enum: group.stats } }, required: ['Stat'] },
    then: { properties: { Params: group.params }, ...(group.required ? { required: ['Params'] } : {}) }
  }));
}

/* ---------- the shared definitions ---------- */

function definitions(files: RulesFiles): Record<string, JsonSchema> {
  const strict: Record<string, JsonSchema> = {
    Strict: { type: 'boolean', description: 'Must still hold at the end of character creation, not only when chosen.' }
  };
  const award: Record<string, JsonSchema> = {
    Quantity: { ...integer, description: 'XP awarded.' },
    If: { ...def('Requirement'), description: 'Awarded only when this holds.' }
  };
  const limit: Record<string, JsonSchema> = { Limit: { type: 'integer', minimum: 1, description: 'The most XP this option can take.' } };
  const pick = closed({ Count: { type: 'integer', minimum: 1 }, Options: array(def('OptionEntry'), { minItems: 1 }) }, ['Count', 'Options']);
  const timeline = (info: string, keys: readonly string[], required: readonly string[]): JsonSchema => {
    const add = closed({
      From: year,
      Add: { ...def(info), required: [...required], description: `Available from this year, with at least ${required.join(', ')}.` }
    }, ['From', 'Add']);
    return array({
      anyOf: [
        add,
        closed({ From: year, Remove: { const: true, description: 'Unavailable from this year until a later Add brings it back.' } }, ['From', 'Remove']),
        closed({
          From: year,
          Set: { ...def(info), description: 'Keys that change from this year on.' },
          Unset: array({ enum: keys.filter(key => !required.includes(key)) }, { uniqueItems: true, description: 'Optional keys dropped from this year on.' })
        }, ['From'])
      ]
    }, {
      minItems: 1,
      prefixItems: [add],
      description: 'Changes by year. The first event is an Add.'
    });
  };

  const choice: Record<string, JsonSchema> = {
    Label: text,
    Tags: array(def('TagId'), { uniqueItems: true, description: "Tags a character gets from this choice, besides the choice's own id." }),
    Prereq: def('Requirement'),
    Citation: def('Citation'),
    ArchetypeScore: { type: 'object', propertyNames: def('ArchetypeId'), additionalProperties: { type: 'number' } }
  };
  const experience = array(def('Experience'));
  const flexible = closed({ Quantity: integer, Options: array(def('StatRef'), { minItems: 1 }) }, ['Quantity', 'Options']);
  const info = {
    AffiliationInfo: {
      ...choice,
      Cost: integer,
      Bindings: {
        type: 'object', propertyNames: def('BindingId'), additionalProperties: text,
        description: 'Values this choice supplies to { "Bind" } parameters, by binding id.'
      },
      Experience: experience,
      FlexibleExperience: flexible,
      PrimaryLanguage: def('StatRef'),
      SecondaryLanguages: array(def('StatRef')),
      Protocol: def('StatRef')
    },
    SubaffiliationInfo: {
      ...choice,
      Cost: integer,
      Bindings: { type: 'object', propertyNames: def('BindingId'), additionalProperties: text },
      Experience: experience,
      FlexibleExperience: flexible
    },
    ModuleInfo: { ...choice, Cost: integer, Duration: { ...integer, description: 'Years.' }, Experience: experience },
    ModuleOptionInfo: { ...choice, Experience: experience, Cost: integer, DurationModifier: integer },
    FieldInfo: { ...choice, Skills: array(def('FieldSkill')) },
    SchoolInfo: {
      ...choice,
      Cost: integer,
      Experience: experience,
      Levels: {
        type: 'object',
        propertyNames: def('LevelId'),
        additionalProperties: closed({ Duration: { type: 'number', exclusiveMinimum: 0, multipleOf: 0.5, description: 'Years; half years allowed.' }, Fields: array(def('FieldId'), { uniqueItems: true }) }, ['Duration', 'Fields'])
      }
    }
  } satisfies Record<string, Record<string, JsonSchema>>;
  const keys = (name: keyof typeof info) => Object.keys(info[name]);
  const tagId: JsonSchema = { type: 'string', pattern: NAMESPACED };

  return {
    TagId: ids(knownTags(files), 'A tag: one defined in tags.json, or the id of an affiliation, module, field or school.'),
    StatId: ids(files.catalog.Stats),
    Kind: ids(files.catalog.Kinds),
    BindingId: ids(files.catalog.Bindings ?? []),
    BookId: ids(files.books.Books),
    ArchetypeId: ids(files.archetypes.Archetypes),
    AffiliationId: ids(labelled(files.affiliations.Affiliations)),
    FieldId: ids(labelled(files.fields.Fields)),
    LevelId: ids(files.schools.Levels),
    Comparison: { enum: ['>', '>=', '<', '<=', '='] },

    Choose: { ...closed({ Choose: { const: true } }, ['Choose']), description: 'The player picks the value.' },
    ChooseText: {
      ...closed({ Choose: { anyOf: [{ const: true }, { type: 'string', pattern: '^[^{}]*\\{\\}[^{}]*$' }] } }, ['Choose']),
      description: 'The player picks the value, or the part of a template where {} stands.'
    },
    Bind: { ...closed({ Bind: def('BindingId') }, ['Bind']), description: 'Filled from a value the character\'s choices supply.' },
    StatRefBase: {
      type: 'object',
      properties: { Stat: def('StatId'), Params: { type: 'object' } },
      required: ['Stat'],
      allOf: statParams(files)
    },
    StatRef: extending('StatRefBase', {}),

    Requirement: {
      anyOf: ['StatRequirement', 'SumRequirement', 'TagRequirement', 'And', 'Or', 'Not', 'If'].map(def)
    },
    StatRequirement: extending('StatRefBase', {
      Op: def('Comparison'),
      Level: integer,
      Exp: { ...integer, description: 'Compares XP instead of level.' },
      ...strict
    }, ['Op'], { oneOf: [{ required: ['Level'] }, { required: ['Exp'] }] }),
    SumRequirement: closed({
      Sum: array(def('StatRef'), { minItems: 2, description: 'The levels of these stats, added together.' }),
      Op: def('Comparison'),
      Level: integer,
      ...strict
    }, ['Sum', 'Op', 'Level']),
    TagRequirement: closed({ Tag: def('TagId'), Count: { type: 'integer', minimum: 1 }, ...strict }, ['Tag']),
    And: closed({ And: array(def('Requirement')), ...strict }, ['And']),
    Or: closed({
      Or: array(def('Requirement'), { minItems: 1 }),
      Count: { type: 'integer', minimum: 1, description: 'How many must hold. Defaults to 1.' },
      ...strict
    }, ['Or']),
    Not: closed({ Not: def('Requirement'), ...strict }, ['Not']),
    If: closed({ If: array(def('Requirement')), Then: array(def('Requirement')), Else: array(def('Requirement')), ...strict }, ['If', 'Then']),

    OptionEntry: {
      anyOf: [
        extending('StatRefBase', limit),
        closed({ AnyOf: { ...def('Kind'), description: 'Every stat of this kind.' }, ...limit }, ['AnyOf'])
      ]
    },
    Experience: {
      anyOf: [
        extending('StatRefBase', award, ['Quantity']),
        closed({ Or: array(def('StatRef'), { minItems: 2 }), ...award }, ['Or', 'Quantity']),
        closed({ Pick: pick, ...award }, ['Pick', 'Quantity']),
        closed({ Set: closed({ Options: array(def('OptionEntry'), { minItems: 1 }) }, ['Options']), ...award }, ['Set', 'Quantity'])
      ]
    },
    FieldSkill: {
      anyOf: [
        def('StatRef'),
        closed({ Or: array(def('StatRef'), { minItems: 2 }) }, ['Or']),
        closed({ Pick: pick }, ['Pick'])
      ]
    },
    Citation: closed({ Book: def('BookId'), Page: { type: 'integer', minimum: 0 }, Notes: array({ type: 'string' }) }, ['Book', 'Page']),

    ...Object.fromEntries(Object.entries(info).map(([name, properties]) => [name, closed(properties)])),
    AffiliationEntity: closed({
      Id: tagId,
      Timeline: timeline('AffiliationInfo', keys('AffiliationInfo'), REQUIRED_KEYS.affiliation)
    }, ['Id', 'Timeline']),
    SubaffiliationEntity: closed({
      Id: tagId,
      Parent: def('AffiliationId'),
      Timeline: timeline('SubaffiliationInfo', keys('SubaffiliationInfo'), REQUIRED_KEYS.subaffiliation)
    }, ['Id', 'Parent', 'Timeline']),
    ModuleEntity: closed({
      Id: tagId,
      Stage: { type: 'integer', minimum: 0 },
      Timeline: timeline('ModuleInfo', keys('ModuleInfo'), REQUIRED_KEYS.module),
      Options: array(closed({
        Id: { type: 'string', pattern: `^${SLUG}$` },
        Timeline: timeline('ModuleOptionInfo', keys('ModuleOptionInfo'), REQUIRED_KEYS.moduleOption)
      }, ['Id', 'Timeline'])),
      AlsoOffered: array(closed({
        Stage: { type: 'integer', minimum: 0 },
        When: def('Requirement'),
        Duration: closed({ UntilAge: { ...integer, description: 'The stage lasts until this age.' } }, ['UntilAge'])
      }, ['Stage']), { description: 'Other stages that also offer this module.' })
    }, ['Id', 'Stage', 'Timeline']),
    FieldEntity: closed({ Id: tagId, Timeline: timeline('FieldInfo', keys('FieldInfo'), REQUIRED_KEYS.field) }, ['Id', 'Timeline']),
    SchoolEntity: closed({ Id: tagId, Timeline: timeline('SchoolInfo', keys('SchoolInfo'), REQUIRED_KEYS.school) }, ['Id', 'Timeline'])
  };
}

/* ---------- one schema per file ---------- */

function file(title: string, properties: Record<string, JsonSchema>, required: readonly string[]): JsonSchema {
  return { $schema: DRAFT, $comment: GENERATED, title, ...closed(properties, required) };
}

/** Every schema, by file name: one per rule file, plus the shared definitions. */
export function rulesSchemas(files: RulesFiles): Record<string, JsonSchema> {
  const kindId: JsonSchema = { type: 'string', pattern: `^${SLUG}$` };
  const paramDomain: JsonSchema = {
    ...closed({
      Label: text,
      Required: { type: 'boolean', description: 'Every use of the stat must give this parameter.' },
      Prefix: { type: 'string', description: "Text before the value in the stat's label. Defaults to '/'." },
      Suffix: { type: 'string', description: "Text after the value in the stat's label. Defaults to ''." },
      Hidden: { type: 'boolean', description: "Leave the value out of the stat's label." },
      Options: array(closed({ Id: text, Label: text }, ['Id', 'Label']), { minItems: 1 }),
      Open: { const: true, description: 'Free text.' },
      Ref: { ...shared('Kind'), description: 'A stat of this kind.' }
    }),
    oneOf: [{ required: ['Options'] }, { required: ['Open'] }, { required: ['Ref'] }]
  };
  const params: JsonSchema = { type: 'object', additionalProperties: paramDomain };
  const progression: JsonSchema = {
    anyOf: [
      closed({ PerLevel: { type: 'integer', minimum: 1, description: 'XP per level; only fully paid levels count.' } }, ['PerLevel']),
      closed({ Thresholds: array({ type: 'integer' }, { minItems: 1, description: 'Total XP each level needs, from level 0.' }) }, ['Thresholds'])
    ]
  };
  const labelledList = (pattern: string) => array(closed({ Id: { type: 'string', pattern }, Label: text }, ['Id', 'Label']));

  return {
    [SHARED_SCHEMA]: { $schema: DRAFT, $comment: GENERATED, title: 'Shared definitions for the rule files', $defs: definitions(files) },
    [RULE_FILES.catalog]: file('Stat catalog', {
      Kinds: array(closed({ Id: kindId, Label: text, Progression: progression, Params: params }, ['Id', 'Label'])),
      Stats: array(closed({ Id: { type: 'string', pattern: NAMESPACED }, Label: text, Params: params }, ['Id', 'Label'])),
      Bindings: array(closed({ Id: kindId, Label: text }, ['Id', 'Label']))
    }, ['Kinds', 'Stats']),
    [RULE_FILES.books]: file('Books', { Books: labelledList(NAMESPACED) }, ['Books']),
    [RULE_FILES.archetypes]: file('Archetypes', { Archetypes: labelledList(`^archetype:${SLUG}$`) }, ['Archetypes']),
    [RULE_FILES.tags]: file('Tags', {
      Tags: array(closed({
        Id: { type: 'string', pattern: NAMESPACED },
        Label: text,
        Implies: array(shared('TagId'), { uniqueItems: true, description: 'Tags a character also holds whenever it holds this one.' }),
        Planned: { type: 'boolean', description: 'Named by requirements, but nothing in the rule data grants it yet.' }
      }, ['Id', 'Label'])),
      Exclusive: array(closed({ Name: text, Tags: array(shared('TagId'), { minItems: 2, uniqueItems: true }) }, ['Name', 'Tags']), {
        description: 'Sets of tags of which a character may hold at most one.'
      })
    }, ['Tags']),
    [RULE_FILES.affiliations]: file('Affiliations', {
      Affiliations: array(shared('AffiliationEntity')),
      Subaffiliations: array(shared('SubaffiliationEntity')),
      Language: { ...closed({ Quantity: integer }, ['Quantity']), description: 'XP in one language the affiliation offers.' },
      Change: {
        ...closed({
          Citation: shared('Citation'),
          Experience: {
            type: 'object',
            propertyNames: { pattern: '^[0-9]+$' },
            additionalProperties: closed({
              Held: { type: 'number', minimum: 0, maximum: 1, description: 'Share kept of the XP from the affiliation held until now.' },
              New: { type: 'number', minimum: 0, maximum: 1, description: 'Share given of the new affiliation\'s XP.' }
            }, ['Held', 'New']),
            description: 'By stage number: what a character keeps of affiliation XP on changing affiliation in that stage. A stage not listed adds no XP.'
          }
        }, ['Citation']),
        description: 'The rules for changing affiliation.'
      }
    }, ['Affiliations', 'Subaffiliations', 'Language', 'Change']),
    [RULE_FILES.modules]: file('Life modules', { Modules: array(shared('ModuleEntity')) }, ['Modules']),
    [RULE_FILES.fields]: file('Fields', { Fields: array(shared('FieldEntity')) }, ['Fields']),
    [RULE_FILES.schools]: file('Schools', {
      Citation: shared('Citation'),
      FieldSkillXp: { ...integer, description: 'XP each skill of a field gives.' },
      MaxFields: { type: 'integer', minimum: 1, description: 'The most fields one school can teach a character.' },
      Levels: array(closed({
        Id: { type: 'string', pattern: `^${SLUG}$` },
        Label: text,
        First: { type: 'boolean', description: 'The first field taken must be of this level.' },
        Requires: { type: 'string', pattern: `^${SLUG}$`, description: 'A level of field that must be taken first.' }
      }, ['Id', 'Label'])),
      Schools: array(shared('SchoolEntity'))
    }, ['Citation', 'FieldSkillXp', 'MaxFields', 'Levels', 'Schools']),
    [RULE_FILES.defaults]: file('What every character starts with', {
      Citation: shared('Citation'),
      Experience: array(shared('Experience')),
      Prereq: shared('Requirement'),
      Stages: array(closed({
        Stage: { type: 'integer', minimum: 0 },
        Title: text,
        Prompt: { ...text, description: 'What the player is asked to choose.' }
      }, ['Stage', 'Title']), { description: 'How each stage is presented: "Stage N - Title".' }),
      Vitals: closed(Object.fromEntries([
        'EarliestYear', 'LatestYear', 'MinimumAge', 'StartingYear', 'StartingAge', 'TargetExperience', 'MinimumTargetExperience'
      ].map(key => [key, integer])), [
        'EarliestYear', 'LatestYear', 'MinimumAge', 'StartingYear', 'StartingAge', 'TargetExperience', 'MinimumTargetExperience'
      ])
    }, ['Experience', 'Vitals', 'Stages']),
    [RULE_FILES.lifeEvents]: file('Random life events', {
      Citation: shared('Citation'),
      Dice: { type: 'integer', minimum: 1, description: 'How many six-sided dice the roll adds up.' },
      Outcomes: array(closed({
        Roll: integer,
        Label: text,
        Experience: {
          type: 'object', propertyNames: { pattern: '^[1-4]$' }, additionalProperties: integer,
          description: 'XP to share out, by stage.'
        },
        Restricted: {
          ...closed({ Fraction: { type: 'integer', minimum: 1 }, Kinds: array(shared('Kind'), { minItems: 1 }) }, ['Fraction', 'Kinds']),
          description: 'At least 1/Fraction of the XP, rounded up, goes to stats of these kinds.'
        }
      }, ['Roll', 'Label', 'Experience']), { minItems: 1 }),
      Modifiers: array(closed({
        From: year,
        Rules: array({
          anyOf: [
            closed({ Label: text, Value: integer, When: shared('Requirement') }, ['Label', 'Value', 'When']),
            closed({
              Label: text,
              Value: integer,
              PerXp: {
                ...closed({ Minimum: integer, Over: integer, Step: { type: 'integer', minimum: 1 } }, ['Minimum', 'Over', 'Step']),
                description: 'Value × ⌈(XP − Over) / Step⌉, from Minimum XP on, not counting life-event XP.'
              }
            }, ['Label', 'Value', 'PerXp'])
          ]
        })
      }, ['From', 'Rules']))
    }, ['Citation', 'Dice', 'Outcomes', 'Modifiers'])
  };
}
