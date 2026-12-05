import { describe, expect, it } from 'vitest';
import { Catalog } from '../../rules-engine/catalog';
import { Requirement } from '../../rules-engine/rules-data';
import { testCatalog } from '../../rules-engine/testing/fixtures';
import { requirementGroupLabel, requirementsForDisplay } from './requirements';

const catalog = new Catalog(testCatalog);
const stat = (Stat: `${string}:${string}`, Op: '>=' | '>' | '<' | '<=', Level: number): Requirement => ({ Stat, Op, Level });

describe('requirementsForDisplay', () => {
  it('flattens top-level Ands', () => {
    expect(requirementsForDisplay(catalog, [{ And: [stat('attribute:might', '>=', 1), { And: [stat('attribute:wit', '>=', 1)] }] }]))
      .toEqual([stat('attribute:might', '>=', 1), stat('attribute:wit', '>=', 1)]);
  });

  it('drops repeats and bounds a stronger one covers', () => {
    expect(requirementsForDisplay(catalog, [
      stat('attribute:might', '>=', 2),
      stat('attribute:might', '>=', 4),
      stat('attribute:might', '>=', 4),
      stat('attribute:wit', '<=', 5),
      stat('attribute:wit', '<', 5),
      { Tag: 'origin:coast' },
      { Tag: 'origin:coast' }
    ])).toEqual([stat('attribute:might', '>=', 4), stat('attribute:wit', '<', 5), { Tag: 'origin:coast' }]);
  });

  it('keeps bounds on different parameter values apart', () => {
    const wood: Requirement = { Stat: 'skill:craft', Params: { subskill: 'wood' }, Op: '>=', Level: 2 };
    const metal: Requirement = { Stat: 'skill:craft', Params: { subskill: 'metal' }, Op: '>=', Level: 3 };
    expect(requirementsForDisplay(catalog, [wood, metal])).toEqual([metal, wood]);
  });

  it('sorts stats by kind in catalog order, then by name, with the rest after', () => {
    expect(requirementsForDisplay(catalog, [
      { Tag: 'origin:hills' },
      stat('trait:fortune', '>=', 1),
      stat('skill:running', '>=', 1),
      stat('attribute:wit', '>=', 1),
      stat('attribute:might', '>=', 1)
    ])).toEqual([
      stat('attribute:might', '>=', 1),
      stat('attribute:wit', '>=', 1),
      stat('skill:running', '>=', 1),
      stat('trait:fortune', '>=', 1),
      { Tag: 'origin:hills' }
    ]);
  });
});

describe('requirementGroupLabel', () => {
  it('names a group by how many of its members are needed', () => {
    const tags: Requirement[] = [{ Tag: 'origin:coast' }, { Tag: 'origin:hills' }, { Tag: 'stage:1' }];
    expect(requirementGroupLabel({ And: tags })).toBe('All of:');
    expect(requirementGroupLabel({ Or: tags })).toBe('One of:');
    expect(requirementGroupLabel({ Or: tags, Count: 2 })).toBe('2 of:');
    expect(requirementGroupLabel({ Or: tags, Count: 3 })).toBe('All of:');
    expect(requirementGroupLabel({ Not: tags[0] })).toBe('Not:');
    expect(() => requirementGroupLabel(tags[0])).toThrow();
  });
});
