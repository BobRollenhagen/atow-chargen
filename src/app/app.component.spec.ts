import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppComponent, fileName } from './app.component';
import { AppModule } from './app.module';
import { provideTestRules } from './rules-engine/testing/fixtures';
import { one, settle } from './testing/dom';

describe('AppComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({
    imports: [RouterTestingModule, AppModule],
    providers: [provideTestRules()]
  }));
  afterEach(() => vi.restoreAllMocks());

  const create = async () => {
    const fixture = TestBed.createComponent(AppComponent);
    await settle(fixture);
    return fixture;
  };

  /** Loads text as if the player picked a file holding it. */
  const loadFile = async (fixture: Awaited<ReturnType<typeof create>>, text: string, name = 'someone.json') => {
    await fixture.componentInstance.loadFile(new File([text], name));
    await settle(fixture);
  };

  it('should create the app', async () => {
    const fixture = await create();
    expect(fixture.componentInstance.title).toEqual('atow');
  });

  it('saves the character as a JSON file named after them', async () => {
    const fixture = await create();
    one<HTMLInputElement>(fixture, '#newchar').click();
    await settle(fixture);
    const name = one<HTMLInputElement>(fixture, '#name');
    name.value = 'Ada Ash';
    name.dispatchEvent(new Event('change'));
    await settle(fixture);

    let saved: Blob | undefined;
    vi.spyOn(URL, 'createObjectURL').mockImplementation(blob => { saved = blob instanceof Blob ? blob : undefined; return 'blob:saved'; });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    let download = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { download = this.download; });
    one<HTMLInputElement>(fixture, '#savchar').click();

    expect(download).toBe('Ada-Ash.json');
    if (!saved) throw new Error('Nothing was saved');
    const text = await saved.text();
    expect(JSON.parse(text)).toMatchObject({ format: 'atow-chargen/character', version: 1, vitals: { name: 'Ada Ash' } });

    await loadFile(fixture, text);
    expect(fixture.componentInstance.loadProblems).toEqual([]);
    expect(one<HTMLInputElement>(fixture, '#name').value).toBe('Ada Ash');
  });

  it('says why a file couldn’t be loaded, and keeps the character open', async () => {
    const fixture = await create();
    one<HTMLInputElement>(fixture, '#newchar').click();
    await settle(fixture);
    const character = fixture.componentInstance.character;
    await loadFile(fixture, '{ "format": "something-else" }', 'other.json');
    expect(one(fixture, '[role="alert"]').textContent).toContain('Some of other.json couldn’t be loaded');
    expect(one(fixture, '[role="alert"]').textContent).toContain('isn’t a character saved by this version');
    expect(fixture.componentInstance.character).toBe(character);
  });

  it('names files after the character, or "character"', () => {
    expect(fileName(' Kai  O\'Neil ')).toBe('Kai-O-Neil');
    expect(fileName('')).toBe('character');
  });
});
