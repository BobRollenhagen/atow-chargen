import { describe, expect, it } from 'vitest';
import { Catalog } from './catalog';
import { testCatalog } from './testing/fixtures';
import { XpLedger, matches, resolveBindings } from './xp';

const catalog = new Catalog(testCatalog);

describe('XpLedger', () => {
  it('adds XP per stat, keeping parameter values apart', () => {
    const ledger = new XpLedger(catalog)
      .add({ Stat: 'skill:craft', Params: { subskill: 'wood' } }, 30)
      .add({ Stat: 'skill:craft', Params: { subskill: 'metal' } }, 20)
      .add({ Stat: 'skill:craft', Params: { subskill: 'wood' } }, 15)
      .add({ Stat: 'attribute:might' }, -50);
    expect(ledger.xp({ Stat: 'skill:craft', Params: { subskill: 'wood' } })).toBe(45);
    expect(ledger.xp({ Stat: 'skill:craft', Params: { subskill: 'metal' } })).toBe(20);
    expect(ledger.all.map(entry => catalog.key(entry.Ref)))
      .toEqual(['skill:craft{subskill=wood}', 'skill:craft{subskill=metal}', 'attribute:might']);
    expect(ledger.total).toBe(15);
    expect(ledger.totals({ Stat: 'skill:craft', Params: { subskill: { Choose: true } } })).toEqual([45, 20]);
  });
});

describe('stat references', () => {
  it('fill bindings from the values choices supply', () => {
    expect(resolveBindings({ Stat: 'skill:lore', Params: { subskill: { Bind: 'home' } } }, { home: 'Hills' }))
      .toEqual({ Stat: 'skill:lore', Params: { subskill: 'Hills' } });
    expect(resolveBindings({ Stat: 'skill:lore', Params: { subskill: { Bind: 'home' } } }, {}))
      .toEqual({ Stat: 'skill:lore', Params: { subskill: { Bind: 'home' } } });
  });

  it('match stored stats, with choices matching any value', () => {
    const stored = { Stat: 'skill:craft' as const, Params: { subskill: 'wood', speciality: 'Boats' } };
    expect(matches({ Stat: 'skill:craft', Params: { subskill: { Choose: true } } }, stored)).toBe(true);
    expect(matches({ Stat: 'skill:craft', Params: { subskill: 'metal' } }, stored)).toBe(false);
    expect(matches({ Stat: 'skill:lore', Params: { subskill: { Choose: true } } }, stored)).toBe(false);
  });
});
