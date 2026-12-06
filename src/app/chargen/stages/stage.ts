import { ChangeDetectorRef, Directive, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { ReplaySubject } from 'rxjs';
import { EvaluationContext, evaluate, isSatisfied, residual } from '../../rules-engine/evaluate';
import { Award, Bindings, applicable, bindExperience, bindRequirement } from '../../rules-engine/experience';
import { SuggestedModifier } from '../../rules-engine/life-events';
import { Citation, Experience, Requirement, StageText } from '../../rules-engine/rules-data';
import { RulesService } from '../../rules-engine/rules.service';
import { TagId } from '../../rules-engine/tags/tags';
import { Year } from '../../rules-engine/year';
import { Report, SavedAffiliation, SavedLifeEvent, SavedStage } from '../../character/saved';
import { Affiliation, affiliationBindings, affiliationTags } from './affiliation';
import { NewaffComponent } from './newaff/newaff.component';
import { RandomLifeEventComponent } from './random-life-event/random-life-event.component';

/** A stage's heading: its number, and its title if the rule files give one. */
export function stageTitle(stage: number, text: StageText | undefined): string {
  return text ? `Stage ${stage} - ${text.Title}` : `Stage ${stage}`;
}

/**
 * What every stage after the first shares: the character's affiliation and
 * earlier choices coming in, an optional change of affiliation and a random
 * life event going out, and the requirements its choices leave the character.
 *
 * A stage offers only what the character's tags allow. The tags that come in
 * are decided (every earlier choice has been made), so a tag a requirement
 * names but the character lacks counts as missing, not as still to come.
 */
@Directive()
export abstract class StageComponent {
  @Input() lifeEventModifiers: SuggestedModifier[] = [];
  /** The affiliation the character holds when the stage starts. */
  @Input({ required: true }) affiliation!: Affiliation;
  /** Tags the character's earlier stages granted, besides its affiliation's. */
  @Input() priorTags: readonly TagId[] = [];
  @Input({ required: true }) birthYear!: Year;

  @Output() complete = new EventEmitter<Award[]>();
  @Output() changed = new EventEmitter<void>();
  @Output() affiliationChanged = new EventEmitter<Affiliation>();
  /** The year the stage ends, as the next stage's start; undefined if it ends outside the setting's years. */
  @Output() affYearChanged = new ReplaySubject<Year | undefined>(1);

  @ViewChild('newaff') newaff?: NewaffComponent;
  @ViewChild('rle') rle?: RandomLifeEventComponent;

  changeAffState: 'on' | 'off' = 'off';
  hasHideButton = false;
  visible = true;
  currentStartingYear?: Year;

  constructor(protected readonly rules: RulesService, protected readonly ref: ChangeDetectorRef) {}

  /** The stage's number, which picks its title and its rules. */
  abstract readonly stage: number;

  /** The year the stage ends, when a change of affiliation would happen; undefined until it has a start year. */
  abstract get affYear(): number | undefined;
  /** Whether everything the stage asks for, besides the life event and affiliation change, is chosen. */
  protected abstract get selectionComplete(): boolean;
  /** XP from what the stage asks for, besides the life event. */
  protected abstract get selectionExperience(): Award[];
  /** The prerequisites of what was chosen, with bindings filled. */
  protected abstract get selectionPrereqs(): Requirement[];
  /** Tags what was chosen grants, besides the affiliation's. */
  abstract get grantedTags(): TagId[];
  /** Whether anything is chosen yet. */
  abstract get hasSelection(): boolean;

  get stageEndYear(): number | undefined {
    return this.hasSelection ? this.affYear : undefined;
  }

  /** The year the stage ends, if it falls within the setting's years: where the next stage starts. */
  get changeYear(): Year | undefined {
    const year = this.affYear;
    return year === undefined ? undefined : this.rules.year(year);
  }

  get stageCompletionAge(): number | undefined {
    return this.stageEndYear === undefined ? undefined : this.stageEndYear - this.birthYear;
  }

  /** "Stage N - Title", with the title from the rule files. */
  get title(): string {
    return stageTitle(this.stage, this.rules.stageText(this.stage));
  }

  /** What the player is asked to choose here, if the rule files say. */
  get prompt(): string | undefined {
    return this.rules.stageText(this.stage)?.Prompt;
  }

  get affChangeCitation(): Citation {
    return this.rules.affiliationChangeCitation;
  }

  /** The affiliation at the end of the stage. */
  get currentAffiliation(): Affiliation {
    return (this.changeAffState === 'on' ? this.newaff?.currentAffiliation : undefined) ?? this.affiliation;
  }

  get bindings(): Bindings {
    return affiliationBindings(this.affiliation);
  }

  /** What the stage's choices are judged against: every tag the character holds so far. */
  get context(): EvaluationContext {
    return { registry: this.rules.tags, tags: [...this.priorTags, ...affiliationTags(this.affiliation)], known: 'all' };
  }

  /** The choices whose prerequisite the character's tags don't rule out. */
  available<T extends { Prereq?: Requirement }>(choices: readonly T[], context = this.context): T[] {
    return choices.filter(choice => !choice.Prereq || evaluate(bindRequirement(choice.Prereq, this.bindings), context) !== false);
  }

  /** What a prerequisite still asks of the character once its tags are taken into account; undefined if nothing. */
  remaining(prereq: Requirement | undefined, context = this.context): Requirement | undefined {
    if (!prereq) return undefined;
    const rest = residual(bindRequirement(prereq, this.bindings), context);
    return isSatisfied(rest) ? undefined : rest;
  }

  /** Experience as the stage shows it: bindings filled, and only entries whose condition holds. */
  shown(entries: readonly Experience[]): Experience[] {
    const context = this.context;
    return applicable(bindExperience(entries, this.bindings), context);
  }

  get experience(): Award[] {
    return [...this.selectionExperience, ...(this.rle?.experience ?? [])];
  }

  /** XP from a change of affiliation during this stage. */
  get affiliationExperience(): Award[] {
    return this.changeAffState === 'on' ? this.newaff?.experience ?? [] : [];
  }

  /** What the stage's choices still ask of the character. */
  protected get remainingPrereqs(): Requirement[] {
    return this.selectionPrereqs.flatMap(prereq => this.remaining(prereq) ?? []);
  }

  get reqs(): Requirement[] {
    return [...this.remainingPrereqs, ...(this.changeAffState === 'on' ? this.newaff?.reqs ?? [] : [])];
  }

  get isComplete(): boolean {
    const check = this.selectionComplete && (this.rle?.isComplete ?? false);
    return this.changeAffState === 'off' ? check : check && (this.newaff?.isComplete ?? false);
  }

  get excludedAffiliations(): TagId[] {
    return [this.affiliation.primary.Id];
  }

  /** What is saved of the stage's choices; see `snapshot` in each stage. */
  protected snapshotCommon(): { lifeEvent: SavedLifeEvent, newAffiliation?: SavedAffiliation } {
    const lifeEvent = this.rle?.snapshot() ?? { roll: 0, rerolls: 0, applyModifiers: true, accepted: false, modifiers: [], shares: [] };
    const newAffiliation = this.changeAffState === 'on' ? this.newaff?.snapshot() : undefined;
    return { lifeEvent, ...(newAffiliation ? { newAffiliation } : {}) };
  }

  /** Restores the life event, then any change of affiliation, which happens at the stage's end. */
  protected restoreCommon(saved: { lifeEvent: SavedLifeEvent, newAffiliation?: SavedAffiliation }, report: Report): void {
    this.ref.detectChanges();
    this.rle?.restore(saved.lifeEvent, report);
    if (saved.newAffiliation) {
      if (this.changeAffState === 'off') this.changeAffChanged();
      this.newaff?.restore(saved.newAffiliation, report);
      this.onNewaffComplete();
    }
    this.checkForComplete();
  }

  abstract snapshot(): SavedStage;
  abstract restore(saved: SavedStage, report: Report): void;

  toggleVisibility(visible: boolean): void {
    this.visible = visible;
  }

  checkForComplete(): void {
    this.ref.detectChanges();
    if (this.isComplete) {
      this.complete.emit(this.experience);
      this.affYearChanged.next(this.changeYear);
      this.hasHideButton = true;
    } else {
      this.hasHideButton = false;
      this.changed.emit();
    }
  }

  changeAffChanged(): void {
    this.changeAffState = this.changeAffState === 'off' ? 'on' : 'off';
    this.ref.detectChanges();
    this.checkForComplete();
  }

  onNewaffComplete(): void {
    const choice = this.newaff?.currentAffiliation;
    if (choice) this.affiliationChanged.emit(choice);
    this.checkForComplete();
  }

  protected yearChanged(): void {
    this.affYearChanged.next(this.changeYear);
  }
}
