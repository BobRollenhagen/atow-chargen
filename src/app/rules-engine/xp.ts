import { Catalog, ParamValue, StatRef, isBinding, isChoice } from './catalog';
import { StatTotals } from './evaluate';

/** Replaces `{ Bind }` parameters with the values the character's choices supply. Unknown bindings stay. */
export function resolveBindings(ref: StatRef, bindings: Readonly<Record<string, string>>): StatRef {
  if (!ref.Params) return ref;
  let changed = false;
  const params: Record<string, ParamValue> = {};
  for (const [name, value] of Object.entries(ref.Params)) {
    if (isBinding(value) && bindings[value.Bind] !== undefined) {
      params[name] = bindings[value.Bind];
      changed = true;
    } else {
      params[name] = value;
    }
  }
  return changed ? { ...ref, Params: params } : ref;
}

/** Whether a stored stat is one a reference names: same stat, same values, with `{ Choose }` matching anything. */
export function matches(ref: StatRef, stored: StatRef): boolean {
  if (ref.Stat !== stored.Stat) return false;
  for (const [name, value] of Object.entries(ref.Params ?? {})) {
    if (isChoice(value)) continue;
    if (JSON.stringify(stored.Params?.[name]) !== JSON.stringify(value)) return false;
  }
  return true;
}

/**
 * The XP a character has in each stat. Stats are told apart by the catalog's
 * key (stat id plus parameter values), so `Piloting/Mech` and `Piloting/Aerospace`
 * are separate entries.
 */
export class XpLedger {
  private readonly entries = new Map<string, { Ref: StatRef, Xp: number }>();

  constructor(private readonly catalog: Catalog) {}

  add(ref: StatRef, xp: number): this {
    const key = this.catalog.key(ref);
    const existing = this.entries.get(key);
    this.entries.set(key, { Ref: existing?.Ref ?? ref, Xp: (existing?.Xp ?? 0) + xp });
    return this;
  }

  /** XP in exactly this stat. */
  xp(ref: StatRef): number {
    return this.entries.get(this.catalog.key(ref))?.Xp ?? 0;
  }

  /** Every stat with XP, in the order first added. */
  get all(): readonly { Ref: StatRef, Xp: number }[] {
    return [...this.entries.values()];
  }

  get total(): number {
    return this.all.reduce((sum, entry) => sum + entry.Xp, 0);
  }

  /** For the evaluator: the XP of every stored stat a reference names. */
  readonly totals: StatTotals = ref => this.all.filter(entry => matches(ref, entry.Ref)).map(entry => entry.Xp);
}
