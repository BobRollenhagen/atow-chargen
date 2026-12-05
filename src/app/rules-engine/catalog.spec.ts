import { describe, expect, it } from 'vitest';
import { Catalog, isResolved } from './catalog';
import { testCatalog } from './testing/fixtures';

const catalog = new Catalog(testCatalog);

describe('Catalog', () => {
  it('labels stats with their parameters', () => {
    expect(catalog.label({ Stat: 'skill:craft', Params: { subskill: 'wood' } })).toBe('Craft/Wood');
    expect(catalog.label({ Stat: 'skill:craft', Params: { subskill: 'metal', speciality: 'Locks' } })).toBe('Craft/Metal (Locks)');
    expect(catalog.label({ Stat: 'skill:lore', Params: { subskill: 'Old Roads' } })).toBe('Lore/Old Roads');
    expect(catalog.label({ Stat: 'skill:running' })).toBe('Running');
    expect(catalog.label({ Stat: 'trait:knack', Params: { skill: 'skill:running' } })).toBe('Knack/Running');
    expect(catalog.label({ Stat: 'trait:rival', Params: { identity: 'Someone' } })).toBe('Rival');
  });

  it('shows a required parameter that has no value yet', () => {
    expect(catalog.label({ Stat: 'trait:vow' })).toBe('Vow/');
  });

  it('shows choices and bindings', () => {
    expect(catalog.label({ Stat: 'skill:lore', Params: { subskill: { Choose: true } } })).toBe('Lore/*');
    expect(catalog.label({ Stat: 'skill:lore', Params: { subskill: { Choose: 'Tales of {}' } } })).toBe('Lore/Tales of *');
    expect(catalog.label({ Stat: 'skill:lore', Params: { subskill: { Bind: 'home' } } })).toBe('Lore/!');
  });

  it('keys stats by id and parameter values, in parameter order', () => {
    expect(catalog.key({ Stat: 'skill:craft', Params: { speciality: 'Locks', subskill: 'wood' } }))
      .toBe('skill:craft{subskill=wood,speciality=Locks}');
    expect(catalog.key({ Stat: 'attribute:might' })).toBe('attribute:might');
  });

  it('turns XP into levels by each kind’s progression', () => {
    expect(catalog.level('attribute:might', 450)).toBe(4);
    expect(catalog.level('trait:fortune', -150)).toBe(-1);
    expect(catalog.level('skill:running', 10)).toBe(-1);
    expect(catalog.level('skill:running', 20)).toBe(0);
    expect(catalog.level('skill:running', 79)).toBe(2);
  });

  it('validates references against the catalog', () => {
    expect(catalog.validate({ Stat: 'skill:craft', Params: { subskill: 'wood' } }, 'x')).toEqual([]);
    expect(catalog.validate({ Stat: 'skill:nothing' }, 'x')).toEqual(["x: unknown stat 'skill:nothing'"]);
    expect(catalog.validate({ Stat: 'skill:craft', Params: { subskill: 'stone' } }, 'x'))
      .toEqual(["x: skill:craft subskill has no option 'stone'"]);
    expect(catalog.validate({ Stat: 'skill:craft' }, 'x')).toEqual(["x: skill:craft needs 'subskill'"]);
    expect(catalog.validate({ Stat: 'skill:running', Params: { colour: 'red' } }, 'x'))
      .toEqual(["x: skill:running has no parameter 'colour'"]);
    expect(catalog.validate({ Stat: 'trait:knack', Params: { skill: 'attribute:might' } }, 'x'))
      .toEqual(["x: trait:knack skill must refer to a skill, not 'attribute:might'"]);
    expect(catalog.validate({ Stat: 'skill:lore', Params: { subskill: { Bind: 'elsewhere' } } }, 'x'))
      .toEqual(["x: skill:lore subskill binds unknown binding 'elsewhere'"]);
    expect(catalog.validate({ Stat: 'skill:craft', Params: { subskill: { Choose: 'Any {}' } } }, 'x'))
      .toEqual(['x: skill:craft subskill can only use a choice template when it takes free text']);
    expect(catalog.validate({ Stat: 'skill:lore', Params: { subskill: { Choose: 'No slot' } } }, 'x'))
      .toEqual(["x: skill:lore subskill template 'No slot' needs exactly one {}"]);
  });

  it('knows when nothing is left to choose', () => {
    expect(isResolved({ Stat: 'skill:lore', Params: { subskill: 'Old Roads' } })).toBe(true);
    expect(isResolved({ Stat: 'skill:lore', Params: { subskill: { Choose: true } } })).toBe(false);
  });

  it('finds no problems in a consistent catalog', () => {
    expect(catalog.check()).toEqual([]);
  });
});
