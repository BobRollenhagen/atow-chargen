import { ChangeDetectionStrategy, ChangeDetectorRef, Component, Input, OnDestroy, OnInit, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { EvaluationContext } from '../../../rules-engine/evaluate';
import { Award, experienceTotal, fieldExperience } from '../../../rules-engine/experience';
import { Citation, Experience, Requirement, SchoolLevelDefinition } from '../../../rules-engine/rules-data';
import { Field, School, SchoolLevelView } from '../../../rules-engine/rules';
import { RulesService } from '../../../rules-engine/rules.service';
import { TagId, isTagId } from '../../../rules-engine/tags/tags';
import { Year } from '../../../rules-engine/year';
import { ExpComponent } from '../../../utils/exp/exp.component';
import { StageComponent } from '../stage';
import { EMPTY_EXPERIENCE, Report, SavedField, SavedSchoolStage, SavedStage } from '../../../character/saved';

export type FieldSelection = { level: string, fieldId?: TagId };

/** Stage 3: a school, and the fields it teaches the character. */
@Component({
  selector: 'app-stage3',
  templateUrl: './stage3.component.html',
  styleUrls: ['./stage3.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class Stage3Component extends StageComponent implements OnInit, OnDestroy {
  @Input({ required: true }) startingYear!: Observable<Year | undefined>;
  /** The character's starting year, which the school must finish by. */
  @Input({ required: true }) endingYear!: Observable<Year>;

  @ViewChild('exp') exp?: ExpComponent;
  @ViewChildren('fieldExp') fieldExps?: QueryList<ExpComponent>;

  readonly stage = 3;
  currentSchoolId?: TagId;
  fieldSelections: FieldSelection[] = [];
  currentEndingYear?: Year;
  private subscriptions: Subscription[] = [];
  private cache?: { key: string, schools: School[] };
  private shownCache = new Map<string, Experience[]>();

  constructor(rules: RulesService, ref: ChangeDetectorRef) {
    super(rules, ref);
  }

  get EduCitation(): Citation {
    return this.rules.schoolRules.Citation;
  }

  get maxFields(): number {
    return this.rules.schoolRules.MaxFields;
  }

  /** The schools the character can attend now. */
  get schools(): School[] {
    const year = this.currentStartingYear;
    if (year === undefined) return [];
    const key = JSON.stringify([year, this.context.tags, this.bindings]);
    if (this.cache?.key !== key) {
      this.cache = { key, schools: this.available(this.rules.schools(year)) };
    }
    return this.cache.schools;
  }

  get currentSchool(): School | undefined {
    return this.schools.find(school => school.Id === this.currentSchoolId);
  }

  get hasSelection(): boolean {
    return !!this.currentSchool;
  }

  /** The level a school's first field must be of. */
  get firstLevel(): SchoolLevelDefinition | undefined {
    return this.rules.levels.find(level => level.First);
  }

  /** The levels the current school teaches that can be added after the first field. */
  get extraLevels(): SchoolLevelDefinition[] {
    return this.rules.levels.filter(level => !level.First && !!this.level(level.Id));
  }

  level(id: string): SchoolLevelView | undefined {
    return this.currentSchool?.Levels.find(level => level.Id === id);
  }

  levelLabel(id: string): string {
    return this.rules.levels.find(level => level.Id === id)?.Label ?? id;
  }

  /**
   * What the field chosen at a position is judged against: the character's
   * tags, plus the school and the fields chosen before it here, since a field
   * often builds on another from the same school.
   */
  fieldContext(index: number): EvaluationContext {
    const context = this.context;
    const school = this.currentSchool;
    if (!school) return context;
    const earlier = this.fieldSelections.slice(0, index).flatMap(selection => this.fieldTags(selection));
    return { ...context, tags: [...context.tags, school.Id, ...(school.Tags ?? []), ...earlier] };
  }

  /** The fields of a level the character can take at a position; by default, as the next field. */
  fields(levelId: string, index = this.fieldSelections.length): Field[] {
    return this.available(this.level(levelId)?.Fields ?? [], this.fieldContext(index));
  }

  selectedField(selection: FieldSelection): Field | undefined {
    return this.level(selection.level)?.Fields.find(field => field.Id === selection.fieldId);
  }

  private fieldTags(selection: FieldSelection): TagId[] {
    const field = this.selectedField(selection);
    if (!field) return [];
    const level = `field-level:${selection.level}`;
    return [field.Id, ...(field.Tags ?? []), ...(isTagId(level) ? [level] : [])];
  }

  fieldDuration(levelId: string): number {
    return this.level(levelId)?.Duration ?? 0;
  }

  get affYear(): number | undefined {
    if (this.currentStartingYear === undefined) return undefined;
    return this.currentStartingYear + this.fieldSelections.reduce((years, selection) => years + this.fieldDuration(selection.level), 0);
  }

  /** Whether a school's first field would end after the character's starting year. */
  tooLong(school: School): boolean {
    const first = this.firstLevel;
    const duration = school.Levels.find(level => level.Id === first?.Id)?.Duration ?? 0;
    return this.currentStartingYear !== undefined && !this.fits(this.currentStartingYear + duration);
  }

  get schoolReq(): Requirement | undefined {
    return this.remaining(this.currentSchool?.Prereq);
  }

  get schoolExperience(): Experience[] {
    return this.cachedShown(`school:${this.currentSchool?.Id}`, this.currentSchool?.Experience ?? []);
  }

  get subtotal(): number {
    return experienceTotal(this.schoolExperience);
  }

  fieldReq(selection: FieldSelection): Requirement | undefined {
    return this.remaining(this.selectedField(selection)?.Prereq, this.fieldContext(this.fieldSelections.indexOf(selection)));
  }

  fieldExperience(selection: FieldSelection): Experience[] {
    const field = this.selectedField(selection);
    return this.cachedShown(`field:${field?.Id}`, field ? fieldExperience(field.Skills, this.rules.schoolRules.FieldSkillXp) : []);
  }

  fieldSubtotal(selection: FieldSelection): number {
    return experienceTotal(this.fieldExperience(selection));
  }

  fieldAlreadySelected(field: Field, selection: FieldSelection): boolean {
    return this.fieldSelections.some(other => other !== selection && other.fieldId === field.Id);
  }

  fieldExceedsEndingYear(): boolean {
    return this.affYear !== undefined && !this.fits(this.affYear);
  }

  /** Whether a year is no later than the character's starting year. */
  private fits(year: number | undefined): boolean {
    return year !== undefined && (this.currentEndingYear === undefined || year <= this.currentEndingYear);
  }

  get selectedFieldsComplete(): boolean {
    const experiences = this.fieldExps?.toArray() ?? [];
    return this.fits(this.affYear) &&
      this.fieldSelections.length > 0 &&
      this.fieldSelections[0].level === this.firstLevel?.Id &&
      this.fieldSelections.every(selection => !!this.selectedField(selection)) &&
      experiences.length === this.fieldSelections.length &&
      experiences.every(experience => experience.isComplete);
  }

  /** Whether the school could teach another field of this level. */
  canOfferField(levelId: string): boolean {
    const definition = this.rules.levels.find(level => level.Id === levelId);
    if (!this.currentSchool || !definition || definition.First || !this.level(levelId)) return false;
    if (this.fieldSelections.length >= this.maxFields) return false;
    if (definition.Requires && !this.fieldSelections.some(selection => selection.level === definition.Requires)) return false;
    return this.fields(levelId).some(field => !this.fieldSelections.some(selection => selection.fieldId === field.Id));
  }

  canAddField(levelId: string): boolean {
    const affYear = this.affYear;
    return this.canOfferField(levelId) && affYear !== undefined && this.fits(affYear + this.fieldDuration(levelId));
  }

  addField(levelId: string): void {
    if (!this.canAddField(levelId) || !this.selectedFieldsComplete) return;
    this.fieldSelections = [...this.fieldSelections, { level: levelId }];
    this.yearChanged();
    this.checkForComplete();
  }

  /** Removes a field, and any field whose level needed it. */
  removeField(selection: FieldSelection): void {
    if (this.fieldSelections[0] === selection) return;
    let rest = this.fieldSelections.filter(other => other !== selection);
    const requires = (level: string) => this.rules.levels.find(entry => entry.Id === level)?.Requires;
    while (rest.some(other => { const needed = requires(other.level); return needed && !rest.some(field => field.level === needed); })) {
      rest = rest.filter(other => { const needed = requires(other.level); return !needed || rest.some(field => field.level === needed); });
    }
    this.fieldSelections = rest;
    this.yearChanged();
    this.checkForComplete();
  }

  fieldSelectionChanged(): void {
    this.yearChanged();
    this.checkForComplete();
  }

  schoolChanged(): void {
    const first = this.firstLevel;
    this.fieldSelections = this.currentSchool && first ? [{ level: first.Id }] : [];
    this.yearChanged();
    this.checkForComplete();
  }

  protected get selectionComplete(): boolean {
    return !!this.currentSchool && (this.exp?.isComplete ?? false) && this.selectedFieldsComplete;
  }

  protected get selectionExperience(): Award[] {
    return [...(this.exp?.experience ?? []), ...(this.fieldExps?.toArray().flatMap(field => field.experience) ?? [])];
  }

  protected override get remainingPrereqs(): Requirement[] {
    return [this.schoolReq, ...this.fieldSelections.map(selection => this.fieldReq(selection))]
      .flatMap(requirement => requirement ? [requirement] : []);
  }

  protected get selectionPrereqs(): Requirement[] {
    return [this.currentSchool?.Prereq, ...this.fieldSelections.map(selection => this.selectedField(selection)?.Prereq)]
      .flatMap(prereq => prereq ? [prereq] : []);
  }

  get grantedTags(): TagId[] {
    const school = this.currentSchool;
    if (!school) return [];
    return [school.Id, ...(school.Tags ?? []), ...this.fieldSelections.flatMap(selection => this.fieldTags(selection)), 'stage:3'];
  }

  snapshot(): SavedSchoolStage {
    // A field has experience to save only once it is chosen.
    const experiences = this.fieldExps?.toArray() ?? [];
    let chosen = 0;
    const fields = this.fieldSelections.map((selection): SavedField => {
      const experience = this.selectedField(selection) ? experiences[chosen++]?.snapshot() : undefined;
      return { level: selection.level, ...(selection.fieldId ? { field: selection.fieldId } : {}), experience: experience ?? EMPTY_EXPERIENCE };
    });
    return {
      stage: 3,
      ...(this.currentSchool ? { school: this.currentSchool.Id } : {}),
      experience: this.exp?.snapshot() ?? EMPTY_EXPERIENCE,
      fields,
      ...this.snapshotCommon()
    };
  }

  /** Chooses the saved school again, then each field in turn, since each opens the next. */
  restore(saved: SavedStage, report: Report): void {
    if (saved.stage !== 3 || !saved.school) return;
    const school = this.schools.find(candidate => candidate.Id === saved.school);
    if (!school || this.tooLong(school)) {
      report(`the school '${saved.school}' isn't offered`);
      return;
    }
    this.currentSchoolId = saved.school;
    this.schoolChanged();
    this.exp?.restore(saved.experience, report);
    for (const [index, field] of saved.fields.entries()) {
      if (index > 0) {
        if (!this.canAddField(field.level) || !this.selectedFieldsComplete) {
          report(`a ${this.levelLabel(field.level)} field can't be added`);
          break;
        }
        this.addField(field.level);
      }
      const selection = this.fieldSelections[index];
      if (!field.field) break;
      if (!selection || !this.fields(field.level, index).some(candidate => candidate.Id === field.field)) {
        report(`the field '${field.field}' isn't offered`);
        break;
      }
      selection.fieldId = field.field;
      this.fieldSelectionChanged();
      this.fieldExps?.toArray()[index]?.restore(field.experience, report);
    }
    this.restoreCommon(saved, report);
  }

  ngOnInit(): void {
    this.subscriptions.push(
      this.endingYear.subscribe(year => {
        this.currentEndingYear = year;
        this.yearChanged();
        this.checkForComplete();
      }),
      this.startingYear.subscribe(year => {
        this.currentStartingYear = year;
        if (this.currentSchoolId && !this.currentSchool) {
          this.currentSchoolId = undefined;
          this.fieldSelections = [];
        }
        this.yearChanged();
        this.checkForComplete();
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(subscription => subscription.unsubscribe());
  }

  private cachedShown(key: string, entries: readonly Experience[]): Experience[] {
    const full = JSON.stringify([key, this.context.tags, this.bindings]);
    if (!this.shownCache.has(full)) this.shownCache.set(full, this.shown(entries));
    return this.shownCache.get(full)!;
  }
}
