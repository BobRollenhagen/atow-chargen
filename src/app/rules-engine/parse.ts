import Ajv2020, { ErrorObject, ValidateFunction } from 'ajv/dist/2020';
import { RulesFiles } from './rules-data';
import { RULE_FILES } from './schema';

const BASE = 'https://rules.invalid/schema/';

/** Every rule file, in a fixed order. */
export const RULE_FILE_KEYS: readonly (keyof RulesFiles)[] = [
  'affiliations', 'archetypes', 'books', 'catalog', 'defaults', 'fields', 'lifeEvents', 'modules', 'schools', 'tags'
];

/** Rule files that don't match their schemas, with every problem found. */
export class RulesFileError extends Error {
  constructor(readonly problems: string[]) {
    super(`The rule files don't match their schemas:\n${problems.join('\n')}`);
  }
}

/**
 * Checks rule files against their JSON Schemas (see `npm run rules:schema`)
 * and, if they match, hands them back typed. Rule data comes from outside the
 * type system (bundled JSON now, user files later), so this check is what
 * stands behind the `RulesFiles` type rather than a cast.
 */
export class RulesParser {
  private readonly ajv = new Ajv2020({ allErrors: true, strictTypes: false, strictTuples: false });

  /** `schemas` holds one schema per file, by file name, and the shared definitions they refer to. */
  constructor(schemas: Record<string, object>) {
    this.ajv.addKeyword('enumDescriptions');
    for (const [name, schema] of Object.entries(schemas)) this.ajv.addSchema(schema, `${BASE}${name}.schema.json`);
  }

  /** Problems with one file, each as `file /json/pointer message`; none if it matches. */
  problems(key: keyof RulesFiles, data: unknown): string[] {
    const validate = this.validator(key);
    return validate(data) ? [] : describe(RULE_FILES[key], validate.errors);
  }

  /** The files, typed, or a RulesFileError listing what doesn't match. */
  parse(input: Record<keyof RulesFiles, unknown>): RulesFiles {
    const problems = RULE_FILE_KEYS.flatMap(key => this.problems(key, input[key]));
    if (problems.length) throw new RulesFileError(problems);
    return {
      affiliations: this.file('affiliations', input.affiliations),
      archetypes: this.file('archetypes', input.archetypes),
      books: this.file('books', input.books),
      catalog: this.file('catalog', input.catalog),
      defaults: this.file('defaults', input.defaults),
      fields: this.file('fields', input.fields),
      lifeEvents: this.file('lifeEvents', input.lifeEvents),
      modules: this.file('modules', input.modules),
      schools: this.file('schools', input.schools),
      tags: this.file('tags', input.tags)
    };
  }

  private file<K extends keyof RulesFiles>(key: K, data: unknown): RulesFiles[K] {
    const validate = this.validator(key);
    if (validate(data)) return data;
    throw new RulesFileError(describe(RULE_FILES[key], validate.errors));
  }

  private validator<K extends keyof RulesFiles>(key: K): ValidateFunction<RulesFiles[K]> {
    const validate = this.ajv.getSchema<RulesFiles[K]>(`${BASE}${RULE_FILES[key]}.schema.json`);
    if (!validate) throw new Error(`No schema for the ${RULE_FILES[key]} rule file`);
    return validate;
  }
}

function describe(file: string, errors: ErrorObject[] | null | undefined): string[] {
  return (errors ?? []).map(error => `${file} ${error.instancePath || '/'} ${error.message}`);
}
