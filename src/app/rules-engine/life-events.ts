import { EvaluationContext, evaluate } from './evaluate';
import { LifeEventModifierRule, LifeEventOutcome } from './rules-data';

export type SuggestedModifier = { label: string, value: number };

/**
 * The modifiers to a life-event roll that apply to a character: those whose
 * requirement its tags meet, and those that depend on its XP (not counting
 * XP from life events).
 */
export function lifeEventModifiers(
  rules: readonly LifeEventModifierRule[],
  context: EvaluationContext,
  experience: number
): SuggestedModifier[] {
  return rules.flatMap(rule => {
    if ('When' in rule) return evaluate(rule.When, context) === true ? [{ label: rule.Label, value: rule.Value }] : [];
    const { Minimum, Over, Step } = rule.PerXp;
    return experience >= Minimum ? [{ label: rule.Label, value: rule.Value * Math.ceil((experience - Over) / Step) }] : [];
  });
}

/** The lowest and highest roll the table lists. */
export function rollRange(outcomes: readonly LifeEventOutcome[]): [number, number] {
  const rolls = outcomes.map(outcome => outcome.Roll);
  return [Math.min(...rolls), Math.max(...rolls)];
}

/** The outcome for a roll, kept within the table: the highest roll listed that the roll reaches. */
export function outcomeFor(outcomes: readonly LifeEventOutcome[], roll: number): LifeEventOutcome {
  const [lowest, highest] = rollRange(outcomes);
  const kept = Math.min(Math.max(roll, lowest), highest);
  return [...outcomes].sort((a, b) => b.Roll - a.Roll).find(outcome => outcome.Roll <= kept)!;
}
