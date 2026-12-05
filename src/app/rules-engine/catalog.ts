/*
 * The stat catalog: every attribute, skill and trait the rules know about,
 * and the parameters each one takes (a skill's sub-skill and speciality, a
 * trait's trigger, which attribute an Exceptional Attribute raises, ...).
 *
 * All of it is rule data. The engine only knows the shapes below: a stat has
 * an id and a label, and each parameter has a domain that is a closed list of
 * options, free text, or a reference to another stat of some kind.
 */

/** A namespaced stat id whose namespace is the stat's kind, such as `skill:craft`. */
export type StatId = `${string}:${string}`;

/** Whether a string has the shape of a stat id, `kind:name`. */
export function isStatId(value: string): value is StatId {
  return value.includes(':');
}

export type ParamOption = { Id: string, Label: string };

type ParamDomainBase = {
  Label?: string,
  /** Every use of the stat must give this parameter. */
  Required?: boolean,
  /** Text before the value in a stat's label. Defaults to '/'. */
  Prefix?: string,
  /** Text after the value in a stat's label. Defaults to ''. */
  Suffix?: string,
  /** Leave the value out of the stat's label. It still tells stats apart. */
  Hidden?: boolean
};

export type ParamDomain = ParamDomainBase & (
  | { Options: ParamOption[] }
  | { Open: true }
  | { Ref: string }
);

/**
 * How XP turns into a level: a fixed amount per level (only fully paid levels
 * count), or a table of the total XP each level needs, starting at level 0.
 */
export type Progression = { PerLevel: number } | { Thresholds: number[] };

export type KindDefinition = {
  Id: string,
  Label: string,
  Progression?: Progression,
  /** Parameters every stat of this kind takes, after the stat's own. */
  Params?: Record<string, ParamDomain>
};

export type StatDefinition = {
  Id: StatId,
  Label: string,
  Params?: Record<string, ParamDomain>
};

/** A value some choice of the character supplies, such as its affiliation's sub-skill. */
export type BindingDefinition = { Id: string, Label: string };

export type CatalogData = {
  Kinds: KindDefinition[],
  Stats: StatDefinition[],
  Bindings?: BindingDefinition[]
};

/**
 * A parameter's value in rule data:
 * - a string: an option id, free text, or a stat id, by the parameter's domain;
 * - `{ Choose: true }`: the player picks the value;
 * - `{ Choose: 'History of {}' }`: the player picks the part where `{}` stands;
 * - `{ Bind: '<binding>' }`: filled from a binding, such as the affiliation's sub-skill.
 */
export type ParamValue = string | { Choose: true | string } | { Bind: string };

export type StatRef = { Stat: StatId, Params?: Record<string, ParamValue> };

export function kindOf(id: StatId): string {
  return id.slice(0, id.indexOf(':'));
}

export function isChoice(value: ParamValue | undefined): value is { Choose: true | string } {
  return typeof value === 'object' && 'Choose' in value;
}

export function isBinding(value: ParamValue | undefined): value is { Bind: string } {
  return typeof value === 'object' && 'Bind' in value;
}

/** Whether every parameter of the reference has a concrete value: nothing left to choose or bind. */
export function isResolved(ref: StatRef): boolean {
  return Object.values(ref.Params ?? {}).every(value => typeof value === 'string');
}

export class Catalog {
  private readonly kinds = new Map<string, KindDefinition>();
  private readonly stats = new Map<StatId, StatDefinition>();
  private readonly bindings = new Map<string, BindingDefinition>();

  constructor(data: CatalogData) {
    data.Kinds.forEach(kind => this.kinds.set(kind.Id, kind));
    data.Stats.forEach(stat => this.stats.set(stat.Id, stat));
    (data.Bindings ?? []).forEach(binding => this.bindings.set(binding.Id, binding));
  }

  get allStats(): readonly StatDefinition[] {
    return [...this.stats.values()];
  }

  get allKinds(): readonly KindDefinition[] {
    return [...this.kinds.values()];
  }

  stat(id: StatId): StatDefinition | undefined {
    return this.stats.get(id);
  }

  binding(id: string): BindingDefinition | undefined {
    return this.bindings.get(id);
  }

  statsOfKind(kind: string): StatDefinition[] {
    return this.allStats.filter(stat => kindOf(stat.Id) === kind);
  }

  /**
   * The level a stat has with this much XP. Below a table's first entry the
   * level is -1 (not yet trained). Undefined when its kind has no progression.
   */
  level(id: StatId, xp: number): number | undefined {
    const progression = this.kinds.get(kindOf(id))?.Progression;
    if (!progression) return undefined;
    if ('PerLevel' in progression) return Math.trunc(xp / progression.PerLevel);
    return progression.Thresholds.filter(threshold => xp >= threshold).length - 1;
  }

  /** A stat's parameters in display order: its own, then those of its kind. */
  params(id: StatId): [string, ParamDomain][] {
    return [
      ...Object.entries(this.stats.get(id)?.Params ?? {}),
      ...Object.entries(this.kinds.get(kindOf(id))?.Params ?? {})
    ];
  }

  param(id: StatId, name: string): ParamDomain | undefined {
    return this.params(id).find(([param]) => param === name)?.[1];
  }

  /**
   * A key that is the same for two references exactly when they name the same
   * stat with the same parameter values: `skill:craft{subskill=wood}`.
   */
  key(ref: StatRef): string {
    const params = this.params(ref.Stat)
      .flatMap(([name]) => {
        const value = ref.Params?.[name];
        return value === undefined ? [] : [`${name}=${typeof value === 'string' ? value : JSON.stringify(value)}`];
      });
    return params.length ? `${ref.Stat}{${params.join(',')}}` : ref.Stat;
  }

  /** The label shown to the player, such as `Craft/Wood (Carving)` or `Vow/`. */
  label(ref: StatRef): string {
    const stat = this.stats.get(ref.Stat);
    if (!stat) return ref.Stat;
    const parts = this.params(ref.Stat).map(([name, domain]) => {
      if (domain.Hidden) return '';
      const value = ref.Params?.[name];
      const prefix = domain.Prefix ?? '/';
      const suffix = domain.Suffix ?? '';
      if (value === undefined) return domain.Required ? prefix : '';
      return `${prefix}${this.valueLabel(domain, value)}${suffix}`;
    });
    return `${stat.Label}${parts.join('')}`.trim();
  }

  valueLabel(domain: ParamDomain, value: ParamValue): string {
    if (isChoice(value)) return value.Choose === true ? '*' : value.Choose.replace('{}', '*');
    if (isBinding(value)) return '!';
    if ('Options' in domain) return domain.Options.find(option => option.Id === value)?.Label ?? value;
    if ('Ref' in domain) return (isStatId(value) ? this.stats.get(value) : undefined)?.Label ?? value;
    return value;
  }

  /** Problems with one stat reference, each prefixed with `where`. */
  validate(ref: StatRef, where: string): string[] {
    const problems: string[] = [];
    const stat = this.stats.get(ref.Stat);
    if (!stat) return [`${where}: unknown stat '${ref.Stat}'`];

    const params = new Map(this.params(ref.Stat));
    for (const [name, value] of Object.entries(ref.Params ?? {})) {
      const domain = params.get(name);
      if (!domain) {
        problems.push(`${where}: ${ref.Stat} has no parameter '${name}'`);
        continue;
      }
      problems.push(...this.validateValue(domain, value).map(problem => `${where}: ${ref.Stat} ${name} ${problem}`));
    }
    for (const [name, domain] of params) {
      if (domain.Required && ref.Params?.[name] === undefined) {
        problems.push(`${where}: ${ref.Stat} needs '${name}'`);
      }
    }
    return problems;
  }

  private validateValue(domain: ParamDomain, value: ParamValue): string[] {
    if (isBinding(value)) {
      return this.bindings.has(value.Bind) ? [] : [`binds unknown binding '${value.Bind}'`];
    }
    if (isChoice(value)) {
      if (typeof value.Choose === 'string') {
        if (!('Open' in domain)) return ['can only use a choice template when it takes free text'];
        if (value.Choose.split('{}').length !== 2) return [`template '${value.Choose}' needs exactly one {}`];
      }
      return [];
    }
    if ('Options' in domain) {
      return domain.Options.some(option => option.Id === value) ? [] : [`has no option '${value}'`];
    }
    if ('Ref' in domain) {
      const target = isStatId(value) ? this.stats.get(value) : undefined;
      if (!target) return [`refers to unknown stat '${value}'`];
      return kindOf(target.Id) === domain.Ref ? [] : [`must refer to a ${domain.Ref}, not '${value}'`];
    }
    return value.trim() ? [] : ['is empty'];
  }

  /** Problems in the catalog itself. */
  check(): string[] {
    const problems: string[] = [];
    for (const stat of this.stats.values()) {
      if (!this.kinds.has(kindOf(stat.Id))) problems.push(`${stat.Id}: unknown kind '${kindOf(stat.Id)}'`);
      for (const [name, domain] of Object.entries(stat.Params ?? {})) {
        if ('Ref' in domain && !this.kinds.has(domain.Ref)) {
          problems.push(`${stat.Id}: parameter '${name}' refers to unknown kind '${domain.Ref}'`);
        }
        if ('Options' in domain) {
          const ids = domain.Options.map(option => option.Id);
          if (new Set(ids).size !== ids.length) problems.push(`${stat.Id}: parameter '${name}' repeats an option id`);
        }
      }
    }
    return problems;
  }
}
