import { Bindings } from '../../rules-engine/experience';
import { Affiliation, Subaffiliation } from '../../rules-engine/rules';
import { TagId } from '../../rules-engine/tags/tags';

/** An affiliation a character holds, with the subaffiliation chosen under it. */
export type AffiliationChoice = {
  affiliation: Affiliation,
  subaffiliation?: Subaffiliation
};

/** The tags holding an affiliation grants: its id and tags, and its subaffiliation's. */
export function affiliationTags(choice: AffiliationChoice | undefined): TagId[] {
  if (!choice) return [];
  const { affiliation, subaffiliation } = choice;
  return [
    affiliation.Id, ...(affiliation.Tags ?? []),
    ...(subaffiliation ? [subaffiliation.Id, ...(subaffiliation.Tags ?? [])] : [])
  ];
}

/** The values the affiliation supplies to `{ Bind }` parameters; the subaffiliation's take precedence. */
export function affiliationBindings(choice: AffiliationChoice | undefined): Bindings {
  return { ...(choice?.affiliation.Bindings ?? {}), ...(choice?.subaffiliation?.Bindings ?? {}) };
}
