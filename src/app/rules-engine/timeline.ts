import { TimelineChange, TimelineEvent } from './rules-data';
import { Year } from './year';

/**
 * An entity as it stands in a given year: its events up to that year, applied
 * in order. Undefined before its first `Add` and while removed.
 */
export function at<T extends object>(events: readonly TimelineEvent<T>[], year: Year): T | undefined {
  let state: T | undefined = undefined;
  for (const event of events) {
    if (event.From > year) break;
    if ('Remove' in event) state = undefined;
    else if ('Add' in event) state = event.Add;
    else if (state) state = changed(state, event);
  }
  return state;
}

/** The keys an event gives the entity: all of them for an `Add`, the changed ones for a `Set`, none for a `Remove`. */
export function eventInfo<T extends object>(event: TimelineEvent<T>): Partial<T> | undefined {
  if ('Add' in event) return event.Add;
  if ('Remove' in event) return undefined;
  return event.Set;
}

function changed<T extends object>(state: T, change: TimelineChange<T>): T {
  const next: T = { ...state, ...change.Set };
  for (const key of change.Unset ?? []) delete next[key];
  return next;
}

/** Problems with an event list's shape: order, and events that don't fit whether the entity is available. */
export function checkTimeline<T extends object>(
  events: readonly TimelineEvent<T>[],
  required: readonly (keyof T)[],
  where: string
): string[] {
  const problems: string[] = [];
  if (!events.length) return [`${where}: has no timeline events`];
  if (!('Add' in events[0])) problems.push(`${where}: the first event must be an Add`);
  let present = false;
  events.forEach((event, index) => {
    if (index > 0 && event.From <= events[index - 1].From) {
      problems.push(`${where}: event ${index} (${event.From}) is not after the one before it`);
    }
    if ('Remove' in event) {
      if (!present) problems.push(`${where}: removes in ${event.From} while not available`);
      present = false;
    } else if ('Add' in event) {
      if (present) problems.push(`${where}: adds in ${event.From} while already available; use Set`);
      const missing = required.filter(key => event.Add[key] === undefined);
      if (missing.length) problems.push(`${where}: becomes available in ${event.From} without ${missing.join(', ')}`);
      present = true;
    } else if (!present && index > 0) {
      problems.push(`${where}: changes in ${event.From} while not available; use Add`);
    }
  });
  return problems;
}
