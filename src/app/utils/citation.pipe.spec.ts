import { describe, expect, it } from 'vitest';
import { testRules } from '../rules-engine/testing/fixtures';
import { CitationPipe } from './citation.pipe';

describe('CitationPipe', () => {
  const pipe = new CitationPipe(testRules());

  it('names the book and page', () => {
    expect(pipe.transform({ Book: 'book:core', Page: 12 })).toBe('See Core, pg: 12');
  });

  it('says when there is no citation', () => {
    expect(pipe.transform(undefined)).toBe('No Citation given!');
  });
});
