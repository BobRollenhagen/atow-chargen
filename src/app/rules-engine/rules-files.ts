import affiliations from '../../rules/affiliations.json';
import archetypes from '../../rules/archetypes.json';
import books from '../../rules/books.json';
import catalog from '../../rules/catalog.json';
import defaults from '../../rules/defaults.json';
import fields from '../../rules/fields.json';
import lifeEventModifiers from '../../rules/life-event-modifiers.json';
import modules from '../../rules/modules.json';
import schools from '../../rules/schools.json';
import tags from '../../rules/tags.json';
import { RulesFiles } from './rules-data';

/**
 * The rule files bundled with the app. JSON imports are typed loosely, so they
 * are cast here; validateRules() checks what the types can't.
 */
export const bundledRules = {
  affiliations, archetypes, books, catalog, defaults, fields, lifeEventModifiers, modules, schools, tags
} as unknown as RulesFiles;
