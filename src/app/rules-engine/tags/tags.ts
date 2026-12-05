/*
 * Tags: the generic way the engine knows anything about where a character
 * comes from or what it has done. Every choice (an affiliation, a module, an
 * option, a field) grants tags, and requirements ask whether the character
 * holds a tag. What the tags mean, which ones imply others, and which ones
 * exclude each other all come from rule data; the engine knows none of them.
 */

/** A namespaced tag id, such as `location:periphery` or `caste:scientist`. */
export type TagId = `${string}:${string}`;

export type TagDefinition = {
  Id: TagId,
  /** Text shown to the player, for example in a requirement list. */
  Label: string,
  /** Tags a character also holds whenever it holds this one. */
  Implies?: TagId[],
  /** Named by requirements already, but nothing in the rule data grants it yet. */
  Planned?: boolean
};

/** A set of tags of which a character may hold at most one. */
export type ExclusiveTagGroup = {
  Name: string,
  Tags: TagId[]
};

const TAG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*:[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isTagId(value: string): value is TagId {
  return TAG_PATTERN.test(value);
}

export function tagNamespace(tag: TagId): string {
  return tag.slice(0, tag.indexOf(':'));
}

/** Builds a tag id from a namespace and a display name: ('affiliation', "Clan Hell's Horses") → 'affiliation:clan-hells-horses'. */
export function tagId(namespace: string, name: string): TagId {
  const slug = (text: string) => text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const id = `${slug(namespace)}:${slug(name)}`;
  if (!isTagId(id)) throw new Error(`Cannot make a tag id from '${namespace}' and '${name}'`);
  return id;
}

export class TagRegistry {
  private readonly definitions = new Map<TagId, TagDefinition>();
  private readonly groups: ExclusiveTagGroup[] = [];

  constructor(definitions: readonly TagDefinition[] = [], groups: readonly ExclusiveTagGroup[] = []) {
    definitions.forEach(definition => this.define(definition));
    groups.forEach(group => this.defineExclusive(group));
  }

  define(definition: TagDefinition): this {
    if (!isTagId(definition.Id)) throw new Error(`Invalid tag id '${definition.Id}'`);
    const existing = this.definitions.get(definition.Id);
    this.definitions.set(definition.Id, existing
      ? { ...existing, ...definition, Implies: [...new Set([...(existing.Implies ?? []), ...(definition.Implies ?? [])])] }
      : definition);
    return this;
  }

  defineExclusive(group: ExclusiveTagGroup): this {
    this.groups.push(group);
    return this;
  }

  has(tag: TagId): boolean {
    return this.definitions.has(tag);
  }

  label(tag: TagId): string {
    return this.definitions.get(tag)?.Label ?? tag;
  }

  get exclusiveGroups(): readonly ExclusiveTagGroup[] {
    return this.groups;
  }

  /** The tag itself plus everything it implies, directly or through other tags. */
  closure(tag: TagId): Set<TagId> {
    const result = new Set<TagId>();
    const pending = [tag];
    while (pending.length) {
      const current = pending.pop()!;
      if (result.has(current)) continue;
      result.add(current);
      pending.push(...(this.definitions.get(current)?.Implies ?? []));
    }
    return result;
  }

  /**
   * How many times the character holds each tag. Every granted tag counts once
   * toward itself and once toward each tag it implies.
   */
  count(granted: readonly TagId[]): Map<TagId, number> {
    const counts = new Map<TagId, number>();
    for (const tag of granted) {
      for (const held of this.closure(tag)) {
        counts.set(held, (counts.get(held) ?? 0) + 1);
      }
    }
    return counts;
  }

  /** Problems in the definitions themselves: implications to unknown tags, and tags that imply two members of one exclusive group. */
  validate(): string[] {
    const problems: string[] = [];
    for (const definition of this.definitions.values()) {
      for (const implied of definition.Implies ?? []) {
        if (!this.definitions.has(implied)) problems.push(`${definition.Id} implies unknown tag ${implied}`);
      }
      const closure = this.closure(definition.Id);
      for (const group of this.groups) {
        const clash = group.Tags.filter(tag => closure.has(tag));
        if (clash.length > 1) problems.push(`${definition.Id} implies ${clash.join(' and ')}, which exclude each other (${group.Name})`);
      }
    }
    for (const group of this.groups) {
      for (const tag of group.Tags) {
        if (!this.definitions.has(tag)) problems.push(`group ${group.Name} lists unknown tag ${tag}`);
      }
    }
    return problems;
  }
}
