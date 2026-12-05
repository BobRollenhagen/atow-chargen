/*
 * Writes the JSON Schemas for the rule files to src/rules/schema, from the rule
 * files themselves. Run it after adding a stat, tag, book, archetype, field or
 * level, so editors know the new id:
 *
 *   npm run rules:schema
 *
 * Needs Node 22.6 or later (it runs TypeScript directly).
 */
import { readdirSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { RulesFiles } from '../src/app/rules-engine/rules-data.ts';
import { RULE_FILES, rulesSchemas } from '../src/app/rules-engine/schema.ts';

const rulesDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'rules');
const schemaDir = join(rulesDir, 'schema');

const files = Object.fromEntries(Object.entries(RULE_FILES).map(([key, name]) =>
  [key, JSON.parse(readFileSync(join(rulesDir, `${name}.json`), 'utf8'))])) as RulesFiles;
const schemas = rulesSchemas(files);

mkdirSync(schemaDir, { recursive: true });
const wanted = new Set(Object.keys(schemas).map(name => `${name}.schema.json`));
for (const existing of readdirSync(schemaDir)) {
  if (existing.endsWith('.schema.json') && !wanted.has(existing)) {
    rmSync(join(schemaDir, existing));
    console.log(`removed ${existing}`);
  }
}
for (const [name, schema] of Object.entries(schemas)) {
  const path = join(schemaDir, `${name}.schema.json`);
  const content = `${JSON.stringify(schema, null, 2)}\n`;
  let current: string | undefined;
  try { current = readFileSync(path, 'utf8'); } catch { current = undefined; }
  if (current !== content) {
    writeFileSync(path, content);
    console.log(`wrote ${name}.schema.json`);
  }
}
