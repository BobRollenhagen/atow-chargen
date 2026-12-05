import { describe, expect, it } from 'vitest';
import { lifeEventModifiers, outcomeFor, rollRange } from './life-events';
import { LifeEventModifierRule, LifeEventOutcome } from './rules-data';
import { TagRegistry } from './tags/tags';

const registry = new TagRegistry([{ Id: 'origin:coast', Label: 'Coast' }, { Id: 'stage:4', Label: 'Stage 4' }]);

const rules: LifeEventModifierRule[] = [
  { Label: 'Coastal', Value: 1, When: { Tag: 'origin:coast' } },
  { Label: 'Repeated stage 4', Value: -1, When: { Tag: 'stage:4', Count: 2 } },
  { Label: 'Experienced', Value: -1, PerXp: { Minimum: 7000, Over: 6500, Step: 500 } }
];

describe('lifeEventModifiers', () => {
  it('suggests the modifiers whose requirement the character meets', () => {
    expect(lifeEventModifiers(rules, { registry, tags: ['origin:coast', 'stage:4'], known: 'all' }, 0))
      .toEqual([{ label: 'Coastal', value: 1 }]);
    expect(lifeEventModifiers(rules, { registry, tags: ['stage:4', 'stage:4'], known: 'all' }, 0))
      .toEqual([{ label: 'Repeated stage 4', value: -1 }]);
  });

  it('scales XP modifiers by each step over the threshold, from the minimum on', () => {
    const none = { registry, tags: [], known: 'all' } as const;
    expect(lifeEventModifiers(rules, none, 6999)).toEqual([]);
    expect(lifeEventModifiers(rules, none, 7000)).toEqual([{ label: 'Experienced', value: -1 }]);
    expect(lifeEventModifiers(rules, none, 7001)).toEqual([{ label: 'Experienced', value: -2 }]);
    expect(lifeEventModifiers(rules, none, 8000)).toEqual([{ label: 'Experienced', value: -3 }]);
  });
});

describe('outcome table', () => {
  const outcomes: LifeEventOutcome[] = [
    { Roll: 2, Label: 'Low', Experience: {} },
    { Roll: 5, Label: 'Middle', Experience: {} },
    { Roll: 12, Label: 'High', Experience: {} }
  ];

  it('spans the lowest and highest roll listed', () => {
    expect(rollRange(outcomes)).toEqual([2, 12]);
  });

  it('picks the highest listed roll the roll reaches, kept within the table', () => {
    expect(outcomeFor(outcomes, -3).Label).toBe('Low');
    expect(outcomeFor(outcomes, 4).Label).toBe('Low');
    expect(outcomeFor(outcomes, 5).Label).toBe('Middle');
    expect(outcomeFor(outcomes, 11).Label).toBe('Middle');
    expect(outcomeFor(outcomes, 20).Label).toBe('High');
  });
});
