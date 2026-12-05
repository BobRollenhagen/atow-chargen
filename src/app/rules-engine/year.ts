declare const yearBrand: unique symbol;

/**
 * An in-game year inside the setting's range. Only isYear() makes one, so a
 * Year is always finite and in range. It may fall mid-year: a school can take
 * any fraction of a year. Sums such as "start + duration" are plain numbers until
 * checked again.
 */
export type Year = number & { readonly [yearBrand]: true };

/** The years the setting covers, from the rule files' Vitals. */
export type YearRange = { readonly earliest: number, readonly latest: number };

export function isYear(value: number, range: YearRange): value is Year {
  return Number.isFinite(value) && value >= range.earliest && value <= range.latest;
}

/** The value as a Year, or undefined if it isn't a year in range. */
export function toYear(value: number, range: YearRange): Year | undefined {
  return isYear(value, range) ? value : undefined;
}

/** The nearest Year to a value; a value that isn't a number becomes the earliest year. */
export function clampYear(value: number, range: YearRange): Year {
  const clamped = Math.min(Math.max(Number.isFinite(value) ? value : range.earliest, range.earliest), range.latest);
  if (isYear(clamped, range)) return clamped;
  throw new Error(`The year range ${range.earliest} to ${range.latest} is empty`);
}
