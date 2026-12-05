import { describe, expect, it } from 'vitest';
import { EducationType } from '../../education/education';
import { Attribute, Requirement, Statistic } from '../common';
import { TagRegistry } from '../../rules-engine/tags/tags';
import { EvaluationContext, evaluate, fromLegacy, legacyContext } from './evaluate';

const registry = new TagRegistry([
  { Id: 'origin:alpha', Label: 'Alpha', Implies: ['place:north'] },
  { Id: 'origin:beta', Label: 'Beta', Implies: ['place:south'] },
  { Id: 'place:north', Label: 'North' },
  { Id: 'place:south', Label: 'South' },
  { Id: 'field:one', Label: 'One', Implies: ['level:advanced'] },
  { Id: 'field:two', Label: 'Two', Implies: ['level:advanced'] },
  { Id: 'level:advanced', Label: 'Advanced' }
]);

const context = (tags: EvaluationContext['tags'], known: string[]): EvaluationContext =>
  ({ registry, tags, known: new Set(known) });

const stat: Requirement = { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op: '>=', Level: 4 };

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
  });

  it('can treat single tags as decided', () => {
    const partial = context([], ['place:north']);
    expect(evaluate({ Tag: 'place:north' }, partial)).toBe(false);
    expect(evaluate({ Tag: 'place:south' }, partial)).toBeUndefined();
  });

  it('counts tags for requirements with a count', () => {
    const one = context(['field:one'], ['field', 'level']);
    const both = context(['field:one', 'field:two'], ['field', 'level']);
    expect(evaluate({ Tag: 'level:advanced', Count: 2 }, one)).toBe(false);
    expect(evaluate({ Tag: 'level:advanced', Count: 2 }, both)).toBe(true);
  });

  it('combines results with And, Or, Not and Or counts', () => {
    const alpha = context(['origin:alpha'], ['origin', 'place']);
    expect(evaluate({ And: [{ Tag: 'origin:alpha' }, stat] }, alpha)).toBeUndefined();
    expect(evaluate({ And: [{ Tag: 'origin:beta' }, stat] }, alpha)).toBe(false);
    expect(evaluate({ Or: [{ Tag: 'origin:beta' }, { Tag: 'place:north' }] }, alpha)).toBe(true);
    expect(evaluate({ Or: [{ Tag: 'origin:alpha' }, { Tag: 'place:north' }, stat], Count: 3 }, alpha)).toBeUndefined();
    expect(evaluate({ Or: [{ Tag: 'origin:alpha' }, { Tag: 'origin:beta' }, stat], Count: 3 }, alpha)).toBe(false);
    expect(evaluate({ Not: { Tag: 'origin:beta' } }, alpha)).toBe(true);
  });

  it('evaluates If/Then/Else, and is decided when both branches agree', () => {
    const alpha = context(['origin:alpha'], ['origin', 'place']);
    expect(evaluate({ If: [{ Tag: 'origin:alpha' }], Then: [{ Tag: 'place:north' }] }, alpha)).toBe(true);
    expect(evaluate({ If: [{ Tag: 'origin:beta' }], Then: [{ Tag: 'place:south' }], Else: [{ Tag: 'place:south' }] }, alpha)).toBe(false);
    expect(evaluate({ If: [stat], Then: [{ Tag: 'place:north' }] }, alpha)).toBe(true);
    expect(evaluate({ If: [stat], Then: [{ Tag: 'place:south' }] }, alpha)).toBeUndefined();
  });

  it('leaves stat requirements unknown', () => {
    expect(evaluate(stat, context([], []))).toBeUndefined();
  });
});

describe('legacy requirement kinds', () => {
  it('are rewritten as tag requirements', () => {
    expect(fromLegacy({ IsClanner: false })).toEqual({ Not: { Tag: 'location:clan' } });
    expect(fromLegacy({ Affiliation: "Alpha's League" })).toEqual({ Tag: 'affiliation:alphas-league' });
    expect(fromLegacy({ Stage: 2, Name: 'Some Module' })).toEqual({ Tag: 'stage-2:some-module' });
    expect(fromLegacy({ Field: { Level: EducationType.Advanced, Count: 2 } }))
      .toEqual({ Tag: 'field-level:advanced', Count: 2 });
    expect(fromLegacy(stat)).toBeUndefined();
  });

  it('leave location flags unknown when a stage does not pass them', () => {
    const facts = legacyContext({ affiliationName: 'Alpha', isClanner: false });
    expect(evaluate({ IsClanner: false }, facts)).toBe(true);
    expect(evaluate({ IsInner: true }, facts)).toBeUndefined();
    expect(evaluate({ Affiliation: 'Beta' }, facts)).toBe(false);
    expect(evaluate({ Stage: 1, Name: 'Some Module' }, facts)).toBeUndefined();
  });

  it('decide an either-or location prerequisite', () => {
    const prereq: Requirement = { And: [stat, { Or: [{ And: [{ IsInner: true }, stat] }, { IsPerifphery: true }] }] };
    const periphery = legacyContext({ isClanner: false, isInner: false, isPeriphery: true });
    const inner = legacyContext({ isClanner: false, isInner: true, isPeriphery: false });
    const neither = legacyContext({ isClanner: true, isInner: false, isPeriphery: false });
    expect(evaluate(prereq, periphery)).toBeUndefined();
    expect(evaluate(prereq, inner)).toBeUndefined();
    expect(evaluate(prereq, neither)).toBe(false);
  });

  it('match selected modules and fields', () => {
    const facts = legacyContext({
      selectedBackgrounds: { 1: 'First Module', 2: ['Second A', 'Second B'] },
      selectedFields: [
        { Level: EducationType.Advanced, Name: 'Field One' },
        { Level: EducationType.Advanced, Name: 'Field Two' }
      ]
    });
    expect(evaluate({ Stage: 2, Name: 'Second B' }, facts)).toBe(true);
    expect(evaluate({ Stage: 1, Name: 'Other' }, facts)).toBe(false);
    expect(evaluate({ Stage: 4, Name: 'Other' }, facts)).toBeUndefined();
    expect(evaluate({ Field: 'Field Two' }, facts)).toBe(true);
    expect(evaluate({ Field: { Level: EducationType.Advanced, Count: 2 } }, facts)).toBe(true);
    expect(evaluate({ Field: { Level: EducationType.Advanced, Count: 3 } }, facts)).toBe(false);
  });
});
