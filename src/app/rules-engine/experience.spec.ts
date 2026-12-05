import { describe, expect, it } from 'vitest';
import { Catalog } from './catalog';
import {
  applicable, bindExperience, bindRequirement, expandOptions, experienceTotal, fieldExperience, fillTemplate,
  negate, openParams, paramOptions, toAward, withParam
} from './experience';
import { Experience } from './rules-data';
import { TagRegistry } from './tags/tags';
import { testCatalog } from './testing/fixtures';

const catalog = new Catalog(testCatalog);
const registry = new TagRegistry([{ Id: 'origin:coast', Label: 'Coast' }, { Id: 'origin:hills', Label: 'Hills' }]);

describe('bindings', () => {
  it('fills Bind parameters in requirements, at any depth', () => {
    const bound = bindRequirement({
      And: [
        { Stat: 'skill:lore', Params: { subskill: { Bind: 'home' } }, Op: '>=', Level: 1 },
        { Not: { Sum: [{ Stat: 'skill:lore', Params: { subskill: { Bind: 'home' } } }], Op: '>=', Level: 3 } }
      ]
    }, { home: 'coast' });
    expect(bound).toEqual({
      And: [
        { Stat: 'skill:lore', Params: { subskill: 'coast' }, Op: '>=', Level: 1 },
        { Not: { Sum: [{ Stat: 'skill:lore', Params: { subskill: 'coast' } }], Op: '>=', Level: 3 } }
      ]
    });
  });

  it('fills Bind parameters in every kind of experience entry and its condition', () => {
    const lore = { Stat: 'skill:lore', Params: { subskill: { Bind: 'home' } } } as const;
    const entries: Experience[] = [
      { ...lore, Quantity: 10, If: { ...lore, Op: '>=', Level: 1 } },
      { Or: [lore, { Stat: 'attribute:wit' }], Quantity: 20 },
      { Pick: { Count: 1, Options: [lore, { AnyOf: 'trait' }] }, Quantity: 30 },
      { Set: { Options: [lore] }, Quantity: 40 }
    ];
    const coast = { Stat: 'skill:lore', Params: { subskill: 'coast' } };
    expect(bindExperience(entries, { home: 'coast' })).toEqual([
      { ...coast, Quantity: 10, If: { ...coast, Op: '>=', Level: 1 } },
      { Or: [coast, { Stat: 'attribute:wit' }], Quantity: 20 },
      { Pick: { Count: 1, Options: [coast, { AnyOf: 'trait' }] }, Quantity: 30 },
      { Set: { Options: [coast] }, Quantity: 40 }
    ]);
  });

  it('leaves unknown bindings in place', () => {
    const entry: Experience = { Stat: 'skill:lore', Params: { subskill: { Bind: 'home' } }, Quantity: 10 };
    expect(bindExperience([entry], {})).toEqual([entry]);
  });
});

describe('conditions and totals', () => {
  it('keeps entries whose condition holds, without the condition', () => {
    const entries: Experience[] = [
      { Stat: 'attribute:might', Quantity: 10 },
      { Stat: 'attribute:wit', Quantity: 20, If: { Tag: 'origin:coast' } },
      { Stat: 'trait:fortune', Quantity: 30, If: { Tag: 'origin:hills' } }
    ];
    expect(applicable(entries, { registry, tags: ['origin:coast'], known: 'all' })).toEqual([
      { Stat: 'attribute:might', Quantity: 10 },
      { Stat: 'attribute:wit', Quantity: 20 }
    ]);
  });

  it('counts a Pick once for each stat picked', () => {
    expect(experienceTotal([
      { Stat: 'attribute:might', Quantity: 10 },
      { Pick: { Count: 3, Options: [{ AnyOf: 'skill' }] }, Quantity: 20 }
    ])).toBe(70);
  });

  it('gives every skill of a field the same XP', () => {
    expect(fieldExperience([{ Stat: 'skill:running' }, { Or: [{ Stat: 'attribute:might' }] }], 30)).toEqual([
      { Stat: 'skill:running', Quantity: 30 },
      { Or: [{ Stat: 'attribute:might' }], Quantity: 30 }
    ]);
  });
});

describe('parameters', () => {
  it('lists Choose parameters and required ones left out', () => {
    expect(openParams(catalog, { Stat: 'skill:craft' })).toEqual([
      { name: 'subskill', domain: expect.objectContaining({ Required: true }) }
    ]);
    expect(openParams(catalog, { Stat: 'skill:craft', Params: { subskill: 'wood' } })).toEqual([]);
    expect(openParams(catalog, { Stat: 'trait:vow', Params: { trigger: { Choose: 'Oath to {}' } } })).toEqual([
      { name: 'trigger', domain: expect.anything(), template: 'Oath to {}' }
    ]);
  });

  it('offers options, every stat of a kind for a Ref, and nothing for free text', () => {
    expect(paramOptions(catalog, catalog.param('skill:craft', 'subskill')!)?.map(option => option.Id)).toEqual(['wood', 'metal']);
    expect(paramOptions(catalog, catalog.param('trait:knack', 'skill')!)?.map(option => option.Id))
      .toEqual(['skill:craft', 'skill:lore', 'skill:running']);
    expect(paramOptions(catalog, catalog.param('skill:lore', 'subskill')!)).toBeUndefined();
  });

  it('fills a free-text value into its template', () => {
    expect(fillTemplate({ name: 'trigger', domain: { Open: true }, template: 'Oath to {}' }, 'the crown')).toBe('Oath to the crown');
    expect(fillTemplate({ name: 'trigger', domain: { Open: true } }, 'the crown')).toBe('the crown');
  });

  it('makes an award only once every parameter has a value', () => {
    const craft = { Stat: 'skill:craft' } as const;
    expect(toAward(catalog, craft, 20)).toBeUndefined();
    expect(toAward(catalog, { Stat: 'skill:lore', Params: { subskill: { Bind: 'home' } } }, 20)).toBeUndefined();
    expect(toAward(catalog, withParam(craft, 'subskill', 'wood'), 20)).toEqual({ Stat: 'skill:craft', Params: { subskill: 'wood' }, Quantity: 20 });
    expect(toAward(catalog, { Stat: 'attribute:might' }, 20)).toEqual({ Stat: 'attribute:might', Quantity: 20 });
    expect(negate({ Stat: 'attribute:might', Quantity: 20 })).toEqual({ Stat: 'attribute:might', Quantity: -20 });
  });
});

describe('expandOptions', () => {
  it('turns AnyOf into every stat of the kind, keeping limits', () => {
    expect(expandOptions(catalog, [{ Stat: 'attribute:might', Limit: 50 }, { AnyOf: 'trait', Limit: 20 }])).toEqual([
      { Stat: 'attribute:might', Limit: 50 },
      { Stat: 'trait:fortune', Limit: 20 },
      { Stat: 'trait:knack', Limit: 20 },
      { Stat: 'trait:vow', Limit: 20 },
      { Stat: 'trait:rival', Limit: 20 }
    ]);
  });
});
