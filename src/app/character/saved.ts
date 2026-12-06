import Ajv2020, { ValidateFunction } from 'ajv/dist/2020';
import { ArchetypeId } from '../rules-engine/rules-data';
import { TagId } from '../rules-engine/tags/tags';

/*
 * A saved character: the choices the player made, by the IDs the rule files
 * give them, never by label or position in a list. Loading replays them in
 * order, so each stage offers its options from the stages before it again,
 * and a choice the rules no longer offer is reported instead of loaded.
 */

/** Values chosen for a stat's open parameters, by parameter name. */
export type SavedParams = Record<string, string>;

/** One stat from a list, by its catalog key, with any parameters filled in after picking it; or just parameters, for a stat with nothing to pick. */
export type SavedPick = { option?: string, params?: SavedParams };

/** A share of XP: the stat it goes to, the amount, and the next share of what is left. */
export type SavedShare = { pick: SavedPick, quantity: number, next?: SavedShare };

/** The choices in a list of experience, in the order the list asks them. */
export type SavedExperience = {
  or: SavedPick[],
  params: SavedParams[],
  picks: SavedPick[][],
  shares: SavedShare[]
};

export type SavedAffiliation = {
  affiliation?: TagId,
  subaffiliation?: TagId,
  experience: SavedExperience,
  subaffiliationExperience: SavedExperience
};

export type SavedLifeEvent = {
  /** The unmodified roll, so loading doesn't roll again. */
  roll: number,
  rerolls: number,
  applyModifiers: boolean,
  accepted: boolean,
  /**
   * The modifiers fixed when the roll was accepted. They depend on the whole
   * character at that moment, so loading keeps them rather than working them out again.
   */
  modifiers: { label: string, value: number }[],
  shares: SavedShare[]
};

type SavedStageCommon = { lifeEvent: SavedLifeEvent, newAffiliation?: SavedAffiliation };

/** Stages 1, 2 and 4: a life module and one of its options. */
export type SavedModuleStage = SavedStageCommon & {
  stage: 1 | 2 | 4,
  module?: TagId,
  option?: string,
  experience: SavedExperience,
  optionExperience?: SavedExperience
};

export type SavedField = { level: string, field?: TagId, experience: SavedExperience };

/** Stage 3: a school and its fields. */
export type SavedSchoolStage = SavedStageCommon & {
  stage: 3,
  school?: TagId,
  experience: SavedExperience,
  fields: SavedField[]
};

export type SavedStage = SavedModuleStage | SavedSchoolStage;

export type SavedVitals = {
  name: string,
  startingYear: number,
  startingAge: number,
  targetExperience: number,
  archetype?: ArchetypeId
};

export type SavedStage0 = { affiliation: SavedAffiliation, language: SavedPick };

export const SAVED_FORMAT = 'atow-chargen/character';
export const SAVED_VERSION = 1;

export type SavedCharacter = {
  format: typeof SAVED_FORMAT,
  version: typeof SAVED_VERSION,
  vitals: SavedVitals,
  stage0: SavedStage0,
  /** Stages 1 and 2, then any real-life stages, oldest first. */
  stages: SavedStage[]
};

/** Receives what couldn't be loaded, in words for the player. */
export type Report = (problem: string) => void;

/** Reports with a prefix, such as the stage a problem is in. */
export function within(report: Report, where: string): Report {
  return problem => report(`${where}: ${problem}`);
}

export const EMPTY_EXPERIENCE: SavedExperience = { or: [], params: [], picks: [], shares: [] };

/* ---------- the file's schema ---------- */

const id = { type: 'string', pattern: '^[^:]+:.+$' };

const defs = {
  params: { type: 'object', additionalProperties: { type: 'string' } },
  pick: {
    type: 'object',
    properties: { option: { type: 'string' }, params: { $ref: '#/$defs/params' } },
    additionalProperties: false
  },
  share: {
    type: 'object',
    required: ['pick', 'quantity'],
    properties: { pick: { $ref: '#/$defs/pick' }, quantity: { type: 'number' }, next: { $ref: '#/$defs/share' } },
    additionalProperties: false
  },
  experience: {
    type: 'object',
    required: ['or', 'params', 'picks', 'shares'],
    properties: {
      or: { type: 'array', items: { $ref: '#/$defs/pick' } },
      params: { type: 'array', items: { $ref: '#/$defs/params' } },
      picks: { type: 'array', items: { type: 'array', items: { $ref: '#/$defs/pick' } } },
      shares: { type: 'array', items: { $ref: '#/$defs/share' } }
    },
    additionalProperties: false
  },
  affiliation: {
    type: 'object',
    required: ['experience', 'subaffiliationExperience'],
    properties: {
      affiliation: id,
      subaffiliation: id,
      experience: { $ref: '#/$defs/experience' },
      subaffiliationExperience: { $ref: '#/$defs/experience' }
    },
    additionalProperties: false
  },
  lifeEvent: {
    type: 'object',
    required: ['roll', 'rerolls', 'applyModifiers', 'accepted', 'modifiers', 'shares'],
    properties: {
      roll: { type: 'integer' },
      rerolls: { type: 'integer', minimum: 0 },
      applyModifiers: { type: 'boolean' },
      accepted: { type: 'boolean' },
      modifiers: {
        type: 'array',
        items: {
          type: 'object',
          required: ['label', 'value'],
          properties: { label: { type: 'string' }, value: { type: 'integer' } },
          additionalProperties: false
        }
      },
      shares: { type: 'array', items: { $ref: '#/$defs/share' } }
    },
    additionalProperties: false
  },
  moduleStage: {
    type: 'object',
    required: ['stage', 'lifeEvent', 'experience'],
    properties: {
      stage: { enum: [1, 2, 4] },
      module: id,
      option: { type: 'string' },
      experience: { $ref: '#/$defs/experience' },
      optionExperience: { $ref: '#/$defs/experience' },
      lifeEvent: { $ref: '#/$defs/lifeEvent' },
      newAffiliation: { $ref: '#/$defs/affiliation' }
    },
    additionalProperties: false
  },
  schoolStage: {
    type: 'object',
    required: ['stage', 'lifeEvent', 'experience', 'fields'],
    properties: {
      stage: { const: 3 },
      school: id,
      experience: { $ref: '#/$defs/experience' },
      fields: {
        type: 'array',
        items: {
          type: 'object',
          required: ['level', 'experience'],
          properties: { level: { type: 'string' }, field: id, experience: { $ref: '#/$defs/experience' } },
          additionalProperties: false
        }
      },
      lifeEvent: { $ref: '#/$defs/lifeEvent' },
      newAffiliation: { $ref: '#/$defs/affiliation' }
    },
    additionalProperties: false
  }
};

const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  type: 'object',
  required: ['format', 'version', 'vitals', 'stage0', 'stages'],
  properties: {
    format: { const: SAVED_FORMAT },
    version: { const: SAVED_VERSION },
    vitals: {
      type: 'object',
      required: ['name', 'startingYear', 'startingAge', 'targetExperience'],
      properties: {
        name: { type: 'string' },
        startingYear: { type: 'number' },
        startingAge: { type: 'number' },
        targetExperience: { type: 'number' },
        archetype: { type: 'string' }
      },
      additionalProperties: false
    },
    stage0: {
      type: 'object',
      required: ['affiliation', 'language'],
      properties: { affiliation: { $ref: '#/$defs/affiliation' }, language: { $ref: '#/$defs/pick' } },
      additionalProperties: false
    },
    stages: {
      type: 'array',
      prefixItems: [
        { type: 'object', $ref: '#/$defs/moduleStage', properties: { stage: { const: 1 } } },
        { type: 'object', $ref: '#/$defs/moduleStage', properties: { stage: { const: 2 } } }
      ],
      items: {
        oneOf: [
          { $ref: '#/$defs/schoolStage' },
          { type: 'object', $ref: '#/$defs/moduleStage', properties: { stage: { const: 4 } } }
        ]
      }
    }
  },
  additionalProperties: false,
  $defs: defs
};

let validator: ValidateFunction<SavedCharacter> | undefined;

/** Reads a saved character, or says why the text isn't one. */
export function parseSavedCharacter(text: string): { character: SavedCharacter } | { problems: string[] } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (error) {
    return { problems: [`The file isn't JSON: ${error instanceof Error ? error.message : String(error)}`] };
  }
  const validate = validator ??= new Ajv2020({ allErrors: true, strictTuples: false }).compile<SavedCharacter>(schema);
  if (validate(data)) return { character: data };
  const errors = validate.errors ?? [];
  const formatError = errors.find(error => error.instancePath === '/format' || error.instancePath === '/version');
  if (formatError) return { problems: ['The file isn’t a character saved by this version of the app.'] };
  return { problems: errors.map(error => `${error.instancePath || 'The file'} ${error.message ?? 'is invalid'}`) };
}

