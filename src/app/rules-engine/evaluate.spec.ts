import { describe, expect, it } from 'vitest';
import { Catalog } from './catalog';
import { EvaluationContext, evaluate, isSatisfied, residual } from './evaluate';
import { Requirement } from './rules-data';
import { TagRegistry } from './tags/tags';
import { testCatalog } from './testing/fixtures';
import { XpLedger } from './xp';

const registry = new TagRegistry([
  { Id: 'origin:alpha', Label: 'Alpha', Implies: ['place:north'] },
  { Id: 'origin:beta', Label: 'Beta', Implies: ['place:south'] },
  { Id: 'place:north', Label: 'North' },
  { Id: 'place:south', Label: 'South' },
  { Id: 'field:one', Label: 'One', Implies: ['level:advanced'] },
  { Id: 'field:two', Label: 'Two', Implies: ['level:advanced'] },
  { Id: 'level:advanced', Label: 'Advanced' }
]);
const catalog = new Catalog(testCatalog);

const context = (tags: EvaluationContext['tags'], known: string[], ledger?: XpLedger): EvaluationContext =>
  ({ registry, tags, known: new Set(known), ...(ledger ? { stats: { catalog, totals: ledger.totals } } : {}) });

const might = (Level: number): Requirement => ({ Stat: 'attribute:might', Op: '>=', Level });

describe('evaluate', () => {
  it('answers tag requirements from held tags, including implied ones', () => {
    const alpha = context(['origin:alpha'], ['origin', 'place']);
    expect(evaluate({ Tag: 'origin:alpha' }, alpha)).toBe(true);
    expect(evaluate({ Tag: 'place:north' }, alpha)).toBe(true);
    expect(evaluate({ Tag: 'place:south' }, alpha)).toBe(false);
  });

  it('is unknown when a missing tag could still be granted later', () => {
    const early = context([], ['origin']);
    expect(evaluate({ Tag: 'origin:alpha' }, early)).toBe(false);
    expect(evaluate({ Tag: 'field:one' }, early)).toBeUndefined();
    expect(evaluate({ Tag: 'place:north' }, context([], ['place:north']))).toBe(false);
  });

  it('counts tags for requirements with a count', () => {
    expect(evaluate({ Tag: 'level:advanced', Count: 2 }, context(['field:one'], ['field', 'level']))).toBe(false);
    expect(evaluate({ Tag: 'level:advanced', Count: 2 }, context(['field:one', 'field:two'], ['field', 'level']))).toBe(true);
  });

  it('combines results with And, Or, Not and Or counts', () => {
    const alpha = context(['origin:alpha'], ['origin', 'place']);
    expect(evaluate({ And: [{ Tag: 'origin:alpha' }, might(4)] }, alpha)).toBeUndefined();
    expect(evaluate({ And: [{ Tag: 'origin:beta' }, might(4)] }, alpha)).toBe(false);
    expect(evaluate({ Or: [{ Tag: 'origin:beta' }, { Tag: 'place:north' }] }, alpha)).toBe(true);
    expect(evaluate({ Or: [{ Tag: 'origin:alpha' }, { Tag: 'place:north' }, might(4)], Count: 3 }, alpha)).toBeUndefined();
    expect(evaluate({ Or: [{ Tag: 'origin:alpha' }, { Tag: 'origin:beta' }, might(4)], Count: 3 }, alpha)).toBe(false);
    expect(evaluate({ Not: { Tag: 'origin:beta' } }, alpha)).toBe(true);
  });

  it('leaves stat requirements unknown without XP totals', () => {
    expect(evaluate(might(4), context([], []))).toBeUndefined();
  });

  it('decides stat requirements from XP totals', () => {
    const ledger = new XpLedger(catalog)
      .add({ Stat: 'attribute:might' }, 450)
      .add({ Stat: 'skill:craft', Params: { subskill: 'wood' } }, 50);
    const ctx = context([], [], ledger);
    expect(evaluate(might(4), ctx)).toBe(true);
    expect(evaluate(might(5), ctx)).toBe(false);
    expect(evaluate({ Stat: 'attribute:wit', Op: '<', Level: 1 }, ctx)).toBe(true);
    expect(evaluate({ Stat: 'skill:craft', Params: { subskill: 'wood' }, Op: '>=', Level: 2 }, ctx)).toBe(true);
    expect(evaluate({ Stat: 'skill:craft', Params: { subskill: 'metal' }, Op: '>=', Level: 0 }, ctx)).toBe(false);
    expect(evaluate({ Stat: 'skill:craft', Params: { subskill: { Choose: true } }, Op: '>=', Level: 2 }, ctx)).toBe(true);
    expect(evaluate({ Stat: 'attribute:might', Op: '>', Exp: 400 }, ctx)).toBe(true);
  });

  it('adds levels for Sum requirements', () => {
    const ledger = new XpLedger(catalog).add({ Stat: 'attribute:might' }, 300).add({ Stat: 'attribute:wit' }, 200);
    const sum = (Level: number): Requirement => ({ Sum: [{ Stat: 'attribute:might' }, { Stat: 'attribute:wit' }], Op: '>=', Level });
    expect(evaluate(sum(5), context([], [], ledger))).toBe(true);
    expect(evaluate(sum(6), context([], [], ledger))).toBe(false);
    expect(evaluate(sum(5), context([], []))).toBeUndefined();
  });

  it('evaluates If/Then/Else, and is decided when both branches agree', () => {
    const alpha = context(['origin:alpha'], ['origin', 'place']);
    expect(evaluate({ If: [{ Tag: 'origin:alpha' }], Then: [{ Tag: 'place:north' }] }, alpha)).toBe(true);
    expect(evaluate({ If: [{ Tag: 'origin:beta' }], Then: [{ Tag: 'place:south' }], Else: [{ Tag: 'place:south' }] }, alpha)).toBe(false);
    expect(evaluate({ If: [might(4)], Then: [{ Tag: 'place:north' }] }, alpha)).toBe(true);
    expect(evaluate({ If: [might(4)], Then: [{ Tag: 'place:south' }] }, alpha)).toBeUndefined();
  });

  it('treats every missing tag as decided once everything is known', () => {
    const all: EvaluationContext = { registry, tags: ['origin:alpha'], known: 'all' };
    expect(evaluate({ Tag: 'field:one' }, all)).toBe(false);
    expect(evaluate({ Not: { Tag: 'field:one' } }, all)).toBe(true);
  });
});

describe('residual', () => {
  const alpha = context(['origin:alpha'], ['origin', 'place']);

  it('drops what the context has decided and keeps the rest', () => {
    expect(residual({ And: [{ Tag: 'origin:alpha' }, might(4)] }, alpha)).toEqual(might(4));
    expect(residual({ Or: [{ Tag: 'origin:beta' }, might(4)] }, alpha)).toEqual(might(4));
    expect(residual({ Or: [{ Tag: 'origin:alpha' }, might(4), might(5)], Count: 2 }, alpha))
      .toEqual({ Or: [might(4), might(5)] });
    expect(isSatisfied(residual({ Tag: 'place:north' }, alpha))).toBe(true);
    expect(evaluate(residual({ Tag: 'place:south' }, alpha), alpha)).toBe(false);
  });

  it('replaces an If whose condition is decided with the branch that applies', () => {
    const rule: Requirement = { If: [{ Tag: 'origin:alpha' }], Then: [might(4)], Else: [might(2)] };
    expect(residual(rule, alpha)).toEqual(might(4));
    expect(residual(rule, context(['origin:beta'], ['origin', 'place']))).toEqual(might(2));
    expect(residual({ If: [{ Tag: 'origin:beta' }], Then: [might(4)] }, alpha)).toEqual({ And: [] });
    expect(residual({ If: [might(1)], Then: [might(4)] }, alpha)).toEqual({ If: [might(1)], Then: [might(4)] });
  });

  it('keeps Strict on what remains', () => {
    expect(residual({ And: [{ Tag: 'origin:alpha' }, might(4)], Strict: true }, alpha)).toEqual({ ...might(4), Strict: true });
  });
});
