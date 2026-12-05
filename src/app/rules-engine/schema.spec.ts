import { RULE_FILE_KEYS, RulesFileError, RulesParser } from './parse';
import { bundledRules, bundledSchemas } from './rules-files';
import { rulesSchemas } from './schema';
import { testRulesFiles, testWorld } from './testing/fixtures';

describe('rule file schemas', () => {
  it('are up to date with the rule files (if not, run `npm run rules:schema`)', () => {
    const generated = rulesSchemas(bundledRules);
    expect(Object.keys(bundledSchemas).sort()).toEqual(Object.keys(generated).sort());
    for (const [name, schema] of Object.entries(generated)) {
      expect(bundledSchemas[name], `src/rules/schema/${name}.schema.json`).toEqual(schema);
    }
  });

  it('accept every bundled rule file', () => {
    const parser = new RulesParser(rulesSchemas(bundledRules));
    for (const key of RULE_FILE_KEYS) {
      expect(parser.problems(key, bundledRules[key]).slice(0, 10), key).toEqual([]);
    }
  });

  describe('flag mistakes in', () => {
    const parser = new RulesParser(rulesSchemas(testRulesFiles));
    const { Vitals, Stages } = testRulesFiles.defaults;
    const experience = (...entries: unknown[]) => parser.problems('defaults', { Experience: entries, Vitals, Stages });
    const requirement = (prereq: unknown) => parser.problems('defaults', { Experience: [], Prereq: prereq, Vitals, Stages });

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
      const modules = (set: object) => parser.problems('modules', {
        Modules: [{ Id: 'module-1:camp', Stage: 1, Timeline: [{ From: 1, Add: set }, { From: 5, Remove: true }] }]
      });
      expect(modules({ Label: 'Camp', Cost: 10, Duration: 2, Experience: [] })).toEqual([]);
      expect(modules({ Label: 'Camp', Cost: 10, Experience: [] })).not.toEqual([]);
    });
  });

  it('are what loading checks the rule files against', () => {
    const parser = new RulesParser(rulesSchemas(testWorld));
    expect(parser.parse(testWorld)).toEqual(testWorld);
    const broken = { ...testWorld, books: { Books: [{ Id: 'book:core' }] } };
    expect(() => parser.parse(broken)).toThrow(RulesFileError);
    try { parser.parse(broken); } catch (error) {
      expect(error instanceof RulesFileError && error.problems).toEqual(['books /Books/0 must have required property \'Label\'']);
    }
  });
});
