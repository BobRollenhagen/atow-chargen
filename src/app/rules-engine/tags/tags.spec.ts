import { describe, expect, it } from 'vitest';
import { TagRegistry, isTagId, tagId } from './tags';

describe('tags', () => {
  it('builds namespaced ids from display names', () => {
    expect(tagId('affiliation', "Alpha's Beta-Gamma  League")).toBe('affiliation:alphas-beta-gamma-league');
    expect(tagId('Stage 4', 'Délta / Epsilon')).toBe('stage-4:delta-epsilon');
  });

  it('accepts only lower-case namespaced ids', () => {
    expect(isTagId('origin:alpha')).toBe(true);
    expect(isTagId('origin:alpha-beta')).toBe(true);
    expect(isTagId('alpha')).toBe(false);
    expect(isTagId('Origin:Alpha')).toBe(false);
    expect(isTagId('origin:alpha:beta')).toBe(false);
  });

  it('follows implications transitively and survives cycles', () => {
    const registry = new TagRegistry([
      { Id: 'group:a', Label: 'A', Implies: ['group:b'] },
      { Id: 'group:b', Label: 'B', Implies: ['group:c'] },
      { Id: 'group:c', Label: 'C', Implies: ['group:a'] }
    ]);
    expect([...registry.closure('group:a')].sort()).toEqual(['group:a', 'group:b', 'group:c']);
  });

  it('counts each grant toward the tag and everything it implies', () => {
    const registry = new TagRegistry([
      { Id: 'field:one', Label: 'One', Implies: ['level:advanced'] },
      { Id: 'field:two', Label: 'Two', Implies: ['level:advanced'] },
      { Id: 'level:advanced', Label: 'Advanced' }
    ]);
    const counts = registry.count(['field:one', 'field:two']);
    expect(counts.get('level:advanced')).toBe(2);
    expect(counts.get('field:one')).toBe(1);
  });

  it('labels known tags and falls back to the id', () => {
    const registry = new TagRegistry([{ Id: 'origin:alpha', Label: 'Alpha' }]);
    expect(registry.label('origin:alpha')).toBe('Alpha');
    expect(registry.label('origin:beta')).toBe('origin:beta');
  });

  it('merges repeated definitions of one tag', () => {
    const registry = new TagRegistry()
      .define({ Id: 'origin:alpha', Label: 'Alpha', Implies: ['place:x'] })
      .define({ Id: 'origin:alpha', Label: 'Alpha', Implies: ['place:y'] });
    expect([...registry.closure('origin:alpha')].sort()).toEqual(['origin:alpha', 'place:x', 'place:y']);
  });

  it('reports unknown implications and exclusive-group clashes', () => {
    const registry = new TagRegistry(
      [
        { Id: 'place:x', Label: 'X' },
        { Id: 'place:y', Label: 'Y' },
        { Id: 'origin:alpha', Label: 'Alpha', Implies: ['place:x', 'place:y'] },
        { Id: 'origin:beta', Label: 'Beta', Implies: ['place:z'] }
      ],
      [
        { Name: 'place', Tags: ['place:x', 'place:y'] },
        { Name: 'other', Tags: ['place:w'] }
      ]);
    expect(registry.validate()).toEqual([
      'origin:alpha implies place:x and place:y, which exclude each other (place)',
      'origin:beta implies unknown tag place:z',
      'group other lists unknown tag place:w'
    ]);
  });
});
