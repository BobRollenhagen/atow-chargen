import Ajv2020, { ValidateFunction } from 'ajv/dist/2020';
import affiliations from '../../rules/schema/affiliations.schema.json';
import archetypes from '../../rules/schema/archetypes.schema.json';
import books from '../../rules/schema/books.schema.json';
import catalog from '../../rules/schema/catalog.schema.json';
import defaults from '../../rules/schema/defaults.schema.json';
import defs from '../../rules/schema/defs.schema.json';
import fields from '../../rules/schema/fields.schema.json';
import lifeEvents from '../../rules/schema/life-events.schema.json';
import modules from '../../rules/schema/modules.schema.json';
import schools from '../../rules/schema/schools.schema.json';
import tags from '../../rules/schema/tags.schema.json';
import { RulesFiles } from './rules-data';
import { bundledRules } from './rules-files';
import { JsonSchema, RULE_FILES, SHARED_SCHEMA, rulesSchemas } from './schema';
import { testRulesFiles } from './testing/fixtures';

const committed: Record<string, unknown> = {
  affiliations, archetypes, books, catalog, defaults, defs, fields,
  'life-events': lifeEvents, modules, schools, tags
};

/** Validators for each rule file, as an editor would apply the schemas. */
function validators(schemas: Record<string, JsonSchema>): Record<string, ValidateFunction> {
  const base = 'https://rules.invalid/schema/';
  const ajv = new Ajv2020({ allErrors: true, strictTypes: false, strictTuples: false });
  ajv.addKeyword('enumDescriptions');
  for (const [name, schema] of Object.entries(schemas)) ajv.addSchema(schema, `${base}${name}.schema.json`);
  return Object.fromEntries(Object.keys(schemas)
    .filter(name => name !== SHARED_SCHEMA)
    .map(name => [name, ajv.getSchema(`${base}${name}.schema.json`)!]));
}

function problems(validate: ValidateFunction, data: unknown): string[] {
  return validate(data) ? [] : (validate.errors ?? []).map(error => `${error.instancePath || '/'} ${error.message}`);
}

describe('rule file schemas', () => {
  it('are up to date with the rule files (if not, run `npm run rules:schema`)', () => {
    const generated = rulesSchemas(bundledRules);
    expect(Object.keys(committed).sort()).toEqual(Object.keys(generated).sort());
    for (const [name, schema] of Object.entries(generated)) {
      expect(committed[name], `src/rules/schema/${name}.schema.json`).toEqual(schema);
    }
  });

  it('accept every bundled rule file', () => {
    const validate = validators(rulesSchemas(bundledRules));
    for (const [key, name] of Object.entries(RULE_FILES)) {
      expect(problems(validate[name], bundledRules[key as keyof RulesFiles]).slice(0, 10), name).toEqual([]);
    }
  });

  describe('flag mistakes in', () => {
    const validate = validators(rulesSchemas(testRulesFiles));
    const { Vitals } = testRulesFiles.defaults;
    const experience = (...entries: unknown[]) => problems(validate[RULE_FILES.defaults], { Experience: entries, Vitals });
    const requirement = (prereq: unknown) => problems(validate[RULE_FILES.defaults], { Experience: [], Prereq: prereq, Vitals });

    it('nothing when the data is right', () => {
      expect(experience(
        { Stat: 'attribute:might', Quantity: 100 },
        { Stat: 'skill:craft', Params: { subskill: 'wood', speciality: 'Boats' }, Quantity: 10 },
        { Stat: 'skill:lore', Params: { subskill: { Choose: 'History of {}' } }, Quantity: 10 },
        { Stat: 'skill:lore', Params: { subskill: { Bind: 'home' } }, Quantity: 10 },
        { Stat: 'trait:knack', Params: { skill: 'skill:running' }, Quantity: 10 },
        { Or: [{ Stat: 'attribute:might' }, { Stat: 'attribute:wit' }], Quantity: 5 },
        { Pick: { Count: 1, Options: [{ Stat: 'skill:running', Limit: 20 }, { AnyOf: 'trait' }] }, Quantity: 5 },
        { Stat: 'trait:fortune', Quantity: 50, If: { Tag: 'origin:coast' } }
      )).toEqual([]);
      expect(requirement({ And: [
        { Stat: 'skill:running', Op: '>=', Level: 1 },
        { Sum: [{ Stat: 'attribute:might' }, { Stat: 'attribute:wit' }], Op: '>=', Level: 5 },
        { Or: [{ Tag: 'origin:coast' }, { Not: { Tag: 'origin:hills' } }], Count: 1 },
        { If: [{ Tag: 'origin:coast' }], Then: [{ Stat: 'trait:fortune', Op: '<=', Exp: 0 }] }
      ] })).toEqual([]);
    });

    it('a misspelt key', () => {
      expect(experience({ Stat: 'attribute:might', Quantiy: 100 })).not.toEqual([]);
      expect(requirement({ Stat: 'attribute:might', Op: '>=', Levle: 3 })).not.toEqual([]);
    });

    it('an unknown stat, parameter or option', () => {
      expect(experience({ Stat: 'attribute:mihgt', Quantity: 100 })).not.toEqual([]);
      expect(experience({ Stat: 'skill:running', Params: { subskill: 'fast' }, Quantity: 10 })).not.toEqual([]);
      expect(experience({ Stat: 'skill:craft', Params: { subskill: 'stone' }, Quantity: 10 })).not.toEqual([]);
    });

    it('a parameter a stat needs but lacks', () => {
      expect(experience({ Stat: 'trait:vow', Quantity: 10 })).not.toEqual([]);
    });

    it('a template where the value must be one of a list', () => {
      expect(experience({ Stat: 'skill:craft', Params: { subskill: { Choose: 'Fine {}' } }, Quantity: 10 })).not.toEqual([]);
    });

    it('a reference to a stat of the wrong kind', () => {
      expect(experience({ Stat: 'trait:knack', Params: { skill: 'attribute:might' }, Quantity: 10 })).not.toEqual([]);
    });

    it('an unknown binding, kind or tag', () => {
      expect(experience({ Stat: 'skill:lore', Params: { subskill: { Bind: 'away' } }, Quantity: 10 })).not.toEqual([]);
      expect(experience({ Set: { Options: [{ AnyOf: 'feat' }] }, Quantity: 10 })).not.toEqual([]);
      expect(requirement({ Tag: 'origin:coastal' })).not.toEqual([]);
    });

    it('a timeline whose first change leaves out a key the entity needs', () => {
      const modules = (set: object) => problems(validate[RULE_FILES.modules], {
        Modules: [{ Id: 'module-1:camp', Stage: 1, Timeline: [{ From: 1, Set: set }, { From: 5, Remove: true }] }]
      });
      expect(modules({ Label: 'Camp', Cost: 10, Duration: 2, Experience: [] })).toEqual([]);
      expect(modules({ Label: 'Camp', Cost: 10, Experience: [] })).not.toEqual([]);
    });
  });
});
