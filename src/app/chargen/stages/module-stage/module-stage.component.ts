import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { evaluate } from '../../../rules-engine/evaluate';
import { Award, experienceTotal } from '../../../rules-engine/experience';
import { Experience, Requirement } from '../../../rules-engine/rules-data';
import { Module, ModuleOption } from '../../../rules-engine/rules';
import { RulesService } from '../../../rules-engine/rules.service';
import { TagId } from '../../../rules-engine/tags/tags';
import { Year } from '../../../rules-engine/year';
import { ExpComponent } from '../../../utils/exp/exp.component';
import { StageComponent } from '../stage';
import { EMPTY_EXPERIENCE, Report, SavedModuleStage, SavedStage } from '../../../character/saved';

/** A stage made of one life module, and one of its options if it has any: stages 1, 2 and 4. */
@Component({
  selector: 'app-module-stage',
  templateUrl: './module-stage.component.html',
  styleUrls: ['./module-stage.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class ModuleStageComponent extends StageComponent implements OnInit, OnDestroy {
  @Input({ required: true }) stage!: number;
  @Input({ required: true }) startingYear!: Observable<Year | undefined>;
  /** Emits when the player picks another module, since later stages may no longer fit. */
  @Output() selectionChanged = new EventEmitter<void>();

  @ViewChild('exp') exp?: ExpComponent;
  @ViewChild('optionalexp') optionalexp?: ExpComponent;

  currentModuleId?: TagId;
  currentOptionId?: string;
  private subscription?: Subscription;
  private cache?: { key: string, modules: Module[] };
  private shownCache = new Map<string, Experience[]>();

  constructor(rules: RulesService, ref: ChangeDetectorRef) {
    super(rules, ref);
  }

  /** The modules the character can take in this stage now. */
  get modules(): Module[] {
    const year = this.currentStartingYear;
    if (year === undefined) return [];
    const context = this.context;
    const key = JSON.stringify([year, context.tags, this.bindings]);
    if (this.cache?.key !== key) {
      const modules = this.rules.modules(year, this.stage)
        .filter(module => !module.OfferedWhen || evaluate(module.OfferedWhen, context) === true);
      this.cache = { key, modules: this.available(modules) };
    }
    return this.cache.modules;
  }

  get currentModule(): Module | undefined {
    return this.modules.find(module => module.Id === this.currentModuleId);
  }

  get currentOptions(): ModuleOption[] {
    return this.available(this.currentModule?.Options ?? []);
  }

  get currentOption(): ModuleOption | undefined {
    return this.currentOptions.find(option => option.Id === this.currentOptionId);
  }

  get hasSelection(): boolean {
    return !!this.currentModule;
  }

  get affYear(): number | undefined {
    const module = this.currentModule;
    if (module?.UntilAge !== undefined) return this.birthYear + module.UntilAge;
    if (this.currentStartingYear === undefined) return undefined;
    return this.currentStartingYear + (module?.Duration ?? 0) + (this.currentOption?.DurationModifier ?? 0);
  }

  get moduleExperience(): Experience[] {
    return this.cachedShown(`module:${this.currentModule?.Id}`, this.currentModule?.Experience ?? []);
  }

  get optionExperience(): Experience[] {
    return this.cachedShown(`option:${this.currentModule?.Id}:${this.currentOption?.Id}`, this.currentOption?.Experience ?? []);
  }

  get subtotal(): number {
    return experienceTotal(this.moduleExperience);
  }

  get optionSubtotal(): number {
    return experienceTotal(this.optionExperience);
  }

  get currentCost(): number | undefined {
    return this.currentOption?.Cost ?? this.currentModule?.Cost;
  }

  get moduleReq(): Requirement | undefined {
    return this.remaining(this.currentModule?.Prereq);
  }

  get optionReq(): Requirement | undefined {
    return this.remaining(this.currentOption?.Prereq);
  }

  protected get selectionComplete(): boolean {
    if (!this.currentModule || !(this.exp?.isComplete ?? false)) return false;
    return this.currentOptions.length === 0 || (!!this.currentOption && (this.optionalexp?.isComplete ?? false));
  }

  protected get selectionExperience(): Award[] {
    return [...(this.exp?.experience ?? []), ...(this.currentOption ? this.optionalexp?.experience ?? [] : [])];
  }

  protected get selectionPrereqs(): Requirement[] {
    return [this.currentModule?.Prereq, this.currentOption?.Prereq].flatMap(prereq => prereq ? [prereq] : []);
  }

  get grantedTags(): TagId[] {
    const module = this.currentModule;
    if (!module) return [];
    return [module.Id, ...(module.Tags ?? []), ...(this.currentOption?.Tags ?? []), `stage:${this.stage}`];
  }

  snapshot(): SavedModuleStage {
    const optionExperience = this.currentOption ? this.optionalexp?.snapshot() : undefined;
    return {
      stage: this.stage === 1 || this.stage === 2 ? this.stage : 4,
      ...(this.currentModule ? { module: this.currentModule.Id } : {}),
      ...(this.currentOption ? { option: this.currentOption.Id } : {}),
      experience: this.exp?.snapshot() ?? EMPTY_EXPERIENCE,
      ...(optionExperience ? { optionExperience } : {}),
      ...this.snapshotCommon()
    };
  }

  /** Chooses the saved module and option again, if they are still offered, then their experience and the life event. */
  restore(saved: SavedStage, report: Report): void {
    if (saved.stage === 3 || !saved.module) return;
    if (!this.modules.some(module => module.Id === saved.module)) {
      report(`the background '${saved.module}' isn't offered`);
      return;
    }
    this.currentModuleId = saved.module;
    this.moduleChanged();
    this.exp?.restore(saved.experience, report);
    if (saved.option) {
      if (this.currentOptions.some(option => option.Id === saved.option)) {
        this.currentOptionId = saved.option;
        this.optionChanged();
        if (saved.optionExperience) this.optionalexp?.restore(saved.optionExperience, report);
      } else {
        report(`the option '${saved.option}' isn't offered`);
      }
    }
    this.restoreCommon(saved, report);
  }

  ngOnInit(): void {
    this.subscription = this.startingYear.subscribe(year => {
      this.currentStartingYear = year;
      this.yearChanged();
      this.ref.detectChanges();
    });
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }

  moduleChanged(): void {
    this.currentOptionId = undefined;
    this.yearChanged();
    this.selectionChanged.emit();
    this.checkForComplete();
  }

  optionChanged(): void {
    this.yearChanged();
    this.checkForComplete();
  }

  private cachedShown(key: string, entries: readonly Experience[]): Experience[] {
    const full = JSON.stringify([key, this.context.tags, this.bindings]);
    if (!this.shownCache.has(full)) {
      this.shownCache.clear();
      this.shownCache.set(full, this.shown(entries));
    }
    return this.shownCache.get(full)!;
  }
}
