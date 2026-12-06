import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { Character, Option } from './character/character';
import { parseSavedCharacter } from './character/saved';
import { CharacterComponent } from './chargen/character/character.component';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class AppComponent {
  title = 'atow';

  character?: Character;
  /** What the last load couldn't bring back, for the player to check. */
  loadProblems: string[] = [];
  /** The file the last load read, to name in its report. */
  loadedFile?: string;

  @ViewChild('char') char?: CharacterComponent;

  constructor(private readonly ref: ChangeDetectorRef) {}

  Start(): void {
    this.loadProblems = [];
    this.loadedFile = undefined;
    this.replaceCharacter();
  }

  /** Downloads the character's choices as a JSON file named after them. */
  Save(): void {
    const saved = this.char?.snapshot();
    if (!saved) return;
    const blob = new Blob([JSON.stringify(saved, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${fileName(saved.vitals.name)}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  /** Loads the file the player picked. */
  async Load(event: Event): Promise<void> {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    const file = input.files?.[0];
    // Clear it, so loading the same file again still counts as a change.
    input.value = '';
    if (file) await this.loadFile(file);
  }

  /** Reads a saved character and makes its choices again in a new form. */
  async loadFile(file: File): Promise<void> {
    this.loadedFile = file.name;
    const parsed = parseSavedCharacter(await file.text());
    if ('problems' in parsed) {
      this.loadProblems = parsed.problems;
      this.ref.detectChanges();
      return;
    }
    this.replaceCharacter();
    this.loadProblems = this.char?.restore(parsed.character) ?? ['The character form didn’t open.'];
    this.ref.detectChanges();
  }

  /** Starts a new form, dropping the old one's state entirely. */
  private replaceCharacter(): void {
    this.character = undefined;
    this.ref.detectChanges();
    this.character = new Character({ Option: Option.Create });
    this.ref.detectChanges();
  }
}

/** A file name from the character's name: letters, digits and dashes, or "character". */
export function fileName(name: string): string {
  const cleaned = name.trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
  return cleaned || 'character';
}
