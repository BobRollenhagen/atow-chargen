import { describe, expect, it } from 'vitest';
import { EMPTY_EXPERIENCE, SAVED_FORMAT, SAVED_VERSION, SavedCharacter, parseSavedCharacter } from './saved';

describe('parseSavedCharacter', () => {
  const stage = (number: 1 | 2) => ({
    stage: number,
    experience: EMPTY_EXPERIENCE,
    lifeEvent: { roll: 7, rerolls: 0, applyModifiers: true, accepted: false, modifiers: [], shares: [] }
  });
  const character: SavedCharacter = {
    format: SAVED_FORMAT,
    version: SAVED_VERSION,
    vitals: { name: 'Someone', startingYear: 100, startingAge: 20, targetExperience: 5000 },
    stage0: { affiliation: { experience: EMPTY_EXPERIENCE, subaffiliationExperience: EMPTY_EXPERIENCE }, language: {} },
    stages: [stage(1), stage(2)]
  };

  it('reads a saved character', () => {
    expect(parseSavedCharacter(JSON.stringify(character))).toEqual({ character });
  });

  it('says when the text isn’t JSON', () => {
    const result = parseSavedCharacter('{ not json');
    expect('problems' in result && result.problems[0]).toMatch(/^The file isn't JSON/);
  });

  it('says when the file is from something else, or another version', () => {
    const other = parseSavedCharacter(JSON.stringify({ ...character, format: 'something-else' }));
    expect(other).toEqual({ problems: ['The file isn’t a character saved by this version of the app.'] });
    const later = parseSavedCharacter(JSON.stringify({ ...character, version: 2 }));
    expect(later).toEqual({ problems: ['The file isn’t a character saved by this version of the app.'] });
  });

  it('checks the stages are in order: 1, then 2, then real-life stages', () => {
    const swapped = parseSavedCharacter(JSON.stringify({ ...character, stages: [stage(2), stage(1)] }));
    expect('problems' in swapped).toBe(true);
    const extra = { ...stage(1), stage: 4 };
    expect(parseSavedCharacter(JSON.stringify({ ...character, stages: [stage(1), stage(2), extra] }))).toEqual({
      character: { ...character, stages: [stage(1), stage(2), extra] }
    });
  });

  it('names what is wrong with a malformed file', () => {
    const result = parseSavedCharacter(JSON.stringify({ ...character, vitals: { ...character.vitals, startingAge: 'old' } }));
    expect(result).toEqual({ problems: ['/vitals/startingAge must be number'] });
  });
});
