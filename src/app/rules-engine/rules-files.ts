import affiliations from '../../rules/affiliations.json';
import archetypes from '../../rules/archetypes.json';
import books from '../../rules/books.json';
import catalog from '../../rules/catalog.json';
import defaults from '../../rules/defaults.json';
import fields from '../../rules/fields.json';
import lifeEvents from '../../rules/life-events.json';
import modules from '../../rules/modules.json';
import affiliationsSchema from '../../rules/schema/affiliations.schema.json';
import archetypesSchema from '../../rules/schema/archetypes.schema.json';
import booksSchema from '../../rules/schema/books.schema.json';
import catalogSchema from '../../rules/schema/catalog.schema.json';
import defaultsSchema from '../../rules/schema/defaults.schema.json';
import defsSchema from '../../rules/schema/defs.schema.json';
import fieldsSchema from '../../rules/schema/fields.schema.json';
import lifeEventsSchema from '../../rules/schema/life-events.schema.json';
import modulesSchema from '../../rules/schema/modules.schema.json';
import schoolsSchema from '../../rules/schema/schools.schema.json';
import tagsSchema from '../../rules/schema/tags.schema.json';
import schools from '../../rules/schools.json';
import tags from '../../rules/tags.json';
import { RulesParser } from './parse';
import { RulesFiles } from './rules-data';

/** The committed JSON Schemas for the bundled rule files, by file name. */
export const bundledSchemas: Record<string, object> = {
  affiliations: affiliationsSchema, archetypes: archetypesSchema, books: booksSchema, catalog: catalogSchema,
  defaults: defaultsSchema, defs: defsSchema, fields: fieldsSchema, 'life-events': lifeEventsSchema,
  modules: modulesSchema, schools: schoolsSchema, tags: tagsSchema
};

/** The rule files bundled with the app, checked against their schemas as they load. */
export const bundledRules: RulesFiles = new RulesParser(bundledSchemas).parse({
  affiliations, archetypes, books, catalog, defaults, fields, lifeEvents, modules, schools, tags
});
