import { Bindings } from '../../rules-engine/experience';
import { PrimaryAffiliation, Subaffiliation } from '../../rules-engine/rules';
import { TagId } from '../../rules-engine/tags/tags';

/**
 * An affiliation a character holds: its primary affiliation, and the
 * subaffiliation chosen under it.
 */
export type Affiliation = {
  primary: PrimaryAffiliation,
  subaffiliation?: Subaffiliation
};

/** The tags holding an affiliation grants: its id and tags, and its subaffiliation's. */
export function affiliationTags(choice: Affiliation | undefined): TagId[] {
  if (!choice) return [];
  const { primary, subaffiliation } = choice;
  return [
    primary.Id, ...(primary.Tags ?? []),
    ...(subaffiliation ? [subaffiliation.Id, ...(subaffiliation.Tags ?? [])] : [])
  ];
}

/** The values the affiliation supplies to `{ Bind }` parameters; the subaffiliation's take precedence. */
export function affiliationBindings(choice: Affiliation | undefined): Bindings {
  return { ...(choice?.primary.Bindings ?? {}), ...(choice?.subaffiliation?.Bindings ?? {}) };
}
