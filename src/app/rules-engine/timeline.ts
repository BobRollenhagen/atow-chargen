import { TimelineEvent } from './rules-data';

/**
 * An entity as it stands in a given year: its events up to that year, applied
 * in order. Undefined before its first event and while removed.
 */
export function at<T extends object>(events: readonly TimelineEvent<T>[], year: number): T | undefined {
  let state: Partial<T> | undefined = undefined;
  for (const event of events) {
    if (event.From > year) break;
    if ('Remove' in event) {
      state = undefined;
      continue;
    }
    const next: Partial<T> = { ...(state ?? {}), ...(event.Set ?? {}) };
    for (const key of event.Unset ?? []) delete next[key];
    state = next;
  }
  return state as T | undefined;
}

/** Problems with an event list's shape: order, and which events must be complete. */
export function checkTimeline<T extends object>(
  events: readonly TimelineEvent<T>[],
  required: readonly (keyof T)[],
  where: string
): string[] {
  const problems: string[] = [];
  if (!events.length) return [`${where}: has no timeline events`];
  let present = false;
  events.forEach((event, index) => {
    if (index > 0 && event.From <= events[index - 1].From) {
      problems.push(`${where}: event ${index} (${event.From}) is not after the one before it`);
    }
    if ('Remove' in event) {
      if (!present) problems.push(`${where}: removes in ${event.From} while not available`);
      present = false;
      return;
    }
    if (!present) {
      const missing = required.filter(key => event.Set?.[key] === undefined);
      if (missing.length) problems.push(`${where}: becomes available in ${event.From} without ${missing.join(', ')}`);
    }
    present = true;
  });
  return problems;
}
