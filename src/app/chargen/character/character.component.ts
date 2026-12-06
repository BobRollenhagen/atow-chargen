import { AfterViewChecked, AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component, Input, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { Character } from '../../character/character';
import { kindOf } from '../../rules-engine/catalog';
import { EvaluationContext, decideConditions, isSatisfied } from '../../rules-engine/evaluate';
import { Award, toAward } from '../../rules-engine/experience';
import { SuggestedModifier, lifeEventModifiers } from '../../rules-engine/life-events';
import { Requirement } from '../../rules-engine/rules-data';
import { RulesService } from '../../rules-engine/rules.service';
import { TagId } from '../../rules-engine/tags/tags';
import { XpLedger } from '../../rules-engine/xp';
import { requirementsForDisplay } from '../../utils/reqs/requirements';
import { Affiliation, affiliationTags } from '../stages/affiliation';
import { ModuleStageComponent } from '../stages/module-stage/module-stage.component';
import { Year } from '../../rules-engine/year';
import { StageComponent, stageTitle } from '../stages/stage';
import { Stage0Component } from '../stages/stage0/stage0.component';
import { VitalsComponent } from './vitals/vitals.component';
import { SAVED_FORMAT, SAVED_VERSION, SavedCharacter, within } from '../../character/saved';

/** A stage added after childhood, education (3) or a life module (4), following the stage before it. */
export type RealLifeStage = { id: number, stage: 3 | 4, previous: StageComponent };

/** A stage as a chapter of the character's life, for the table of contents. */
export type Chapter = {
  title: string,
  /** When it happens, such as "Born 80" or "80–92, to age 12". */
  when: string,
  /** Whether the stages before it are complete, so it can be opened. */
  available: boolean,
  complete: boolean
};

/** What the main column shows: the character sheet, a chapter by its index, or the campaign. */
export type Page = 'sheet' | 'campaign' | number;

/** A page to turn to, with its heading for the button. */
export type PageLink = { page: Page, title: string };

/**
 * What the contents and the page-turning buttons show. The stages they describe
 * exist only once the view is checked, so this is a snapshot taken after each
 * check rather than read while the view is being drawn.
 */
export type Navigation = {
  chapters: Chapter[],
  /** Whether childhood is complete, so real-life chapters can follow. */
  realLifeOpen: boolean,
  canAddRealLife: boolean,
  latestRealLifeIncomplete: boolean,
  previous?: PageLink,
  next?: PageLink
};

/**
 * The whole character as a book: a character sheet with who they are now, then
 * a chapter for each stage of their life, then the campaign. Stages pass tags
 * forward, so each one offers only what the character's earlier choices allow.
 * Every stage stays in the page while another is shown, since later stages
 * read the ones before them.
 */
@Component({
  selector: 'app-character',
  templateUrl: './character.component.html',
  styleUrls: ['./character.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class CharacterComponent implements AfterViewInit, AfterViewChecked {
  @Input({ required: true }) character!: Character;

  @ViewChild('vitals') vitals?: VitalsComponent;
  @ViewChild('stageZero') stageZero?: Stage0Component;
  @ViewChild('stageOne') stageOne?: ModuleStageComponent;
  @ViewChild('stageTwo') stageTwo?: ModuleStageComponent;
  @ViewChildren('realLife') realLife?: QueryList<StageComponent>;

  /** Stages 3 and 4, oldest first. */
  RealLife: RealLifeStage[] = [];
  /** What the main column shows. */
  page: Page = 'sheet';
  /** What the contents show; see {@link Navigation}. */
  navigation: Navigation = { chapters: [], realLifeOpen: false, canAddRealLife: false, latestRealLifeIncomplete: false };
  private nextId = 0;
  private ledgerCache?: { key: string, ledger: XpLedger };
  private experienceCache?: { ledger: XpLedger, experience: Award[] };

  constructor(private readonly rules: RulesService, private readonly ref: ChangeDetectorRef) {}

  ngAfterViewInit(): void {
    // The summary reads the stages, which exist only once the view does.
    this.ref.detectChanges();
  }

  ngAfterViewChecked(): void {
    const navigation = this.currentNavigation();
    if (JSON.stringify(navigation) === JSON.stringify(this.navigation)) return;
    // Drawing again within this check would change what was just checked; do it straight after.
    queueMicrotask(() => {
      this.navigation = navigation;
      this.ref.detectChanges();
    });
  }

  /** The stages after stage 0, oldest first. */
  get stages(): StageComponent[] {
    return [this.stageOne, this.stageTwo, ...(this.realLife?.toArray() ?? [])]
      .filter((stage): stage is StageComponent => !!stage);
  }

  /** The stage a new real-life stage would follow. */
  get latestStage(): StageComponent | undefined {
    return this.realLife?.last ?? this.stageTwo;
  }

  /** The character's affiliation at the end of its latest stage. */
  get currentAffiliation(): Affiliation | undefined {
    const stages = this.stages;
    return stages.length ? stages[stages.length - 1].currentAffiliation : this.stageZero?.currentAffiliation;
  }

  /* ---------- experience ---------- */

  /**
   * XP from the affiliations the character has held. It starts as stage 0's;
   * each stage that changes affiliation keeps a share of that and adds a share
   * of the new affiliation's, as the rule files set for the stage
   * (`Change.Experience`). A stage they don't list adds no affiliation XP.
   */
  get affiliationExperience(): Award[] {
    if (!this.stageZero?.currentAffiliation) return [];
    const scale = (awards: Award[], share: number) => share === 0 ? [] :
      awards.map(award => ({ ...award, Quantity: Math.floor(award.Quantity * share) }));
    let held = this.stageZero.affiliationExperience;
    for (const stage of this.stages) {
      const share = this.rules.affiliationChangeXp(stage.stage);
      const changed = stage.currentAffiliation.primary.Id !== stage.affiliation.primary.Id;
      if (share && changed) held = [...scale(held, share.Held), ...scale(stage.affiliationExperience, share.New)];
    }
    return held;
  }

  private get awards(): Award[] {
    return [
      ...(this.stageZero?.experience ?? []),
      ...this.affiliationExperience,
      ...this.stages.flatMap(stage => stage.experience)
    ];
  }

  /** The character's XP in every stat. */
  get ledger(): XpLedger {
    const awards = this.awards;
    const key = JSON.stringify(awards);
    if (this.ledgerCache?.key !== key) {
      const ledger = new XpLedger(this.rules.catalog);
      awards.forEach(award => ledger.add(award, award.Quantity));
      this.ledgerCache = { key, ledger };
    }
    return this.ledgerCache.ledger;
  }

  get TotalExp(): number {
    return this.ledger.total;
  }

  /** XP by stat, by kind and then in catalog order. */
  get Experience(): Award[] {
    const ledger = this.ledger;
    if (this.experienceCache?.ledger !== ledger) {
      const kinds = this.rules.catalog.allKinds.map(kind => kind.Id);
      const stats = this.rules.catalog.allStats.map(stat => stat.Id);
      const experience = ledger.all
        .map((entry, index) => ({ entry, index }))
        .filter(({ entry }) => entry.Xp !== 0)
        .sort((left, right) =>
          kinds.indexOf(kindOf(left.entry.Ref.Stat)) - kinds.indexOf(kindOf(right.entry.Ref.Stat)) ||
          stats.indexOf(left.entry.Ref.Stat) - stats.indexOf(right.entry.Ref.Stat) ||
          left.index - right.index)
        .flatMap(({ entry }) => toAward(this.rules.catalog, entry.Ref, entry.Xp) ?? []);
      this.experienceCache = { ledger, experience };
    }
    return this.experienceCache.experience;
  }

  /** XP from random life events, which doesn't count towards the life-event XP modifier. */
  private get lifeEventExperience(): number {
    return this.stages.flatMap(stage => stage.rle?.experience ?? []).reduce((total, award) => total + award.Quantity, 0);
  }

  /* ---------- tags ---------- */

  /** Tags every stage's choices grant, besides affiliations'. */
  get grantedTags(): TagId[] {
    return this.stages.flatMap(stage => stage.grantedTags);
  }

  /** The tags a stage and the stages before it grant: what the next stage starts with. */
  tagsThrough(stage: StageComponent): TagId[] {
    return [...stage.priorTags, ...stage.grantedTags];
  }

  /** The life-event roll modifiers for a stage starting in a year with an affiliation. */
  modifiersFor(year: Year | undefined, affiliation: Affiliation | undefined): SuggestedModifier[] {
    if (year === undefined) return [];
    const context: EvaluationContext = {
      registry: this.rules.tags,
      tags: [...this.grantedTags, ...affiliationTags(affiliation)],
      known: 'all'
    };
    return lifeEventModifiers(this.rules.lifeEventModifiers(year), context, this.TotalExp - this.lifeEventExperience);
  }

  /* ---------- requirements ---------- */

  /** Everything the character must still meet, with conditions its XP decides applied. */
  get Reqs(): Requirement[] {
    const defaults = this.rules.files.defaults.Prereq;
    const context: EvaluationContext = {
      registry: this.rules.tags,
      tags: [...this.grantedTags, ...affiliationTags(this.currentAffiliation)],
      known: 'all',
      stats: { catalog: this.rules.catalog, totals: this.ledger.totals }
    };
    return [
      ...(defaults ? [defaults] : []),
      ...(this.stageZero?.reqs ?? []),
      ...(this.stageZero?.affReqs ?? []),
      ...this.stages.flatMap(stage => stage.reqs)
    ]
      .map(requirement => decideConditions(requirement, context))
      .filter(requirement => !isSatisfied(requirement));
  }

  get ReqsForDisplay(): Requirement[] {
    return requirementsForDisplay(this.rules.catalog, this.Reqs);
  }

  /* ---------- chapters ---------- */

  /** Stage 0 and the stages after it, oldest first, as chapters. */
  get chapters(): Chapter[] {
    const zero = this.stageZero;
    if (!zero) return [];
    const born = this.vitals ? `Born ${this.vitals.yearOfBirth}` : '';
    const chapters: Chapter[] = [{ title: zero.title, when: born, available: true, complete: zero.isComplete }];
    let previousComplete = zero.isComplete;
    for (const stage of this.stages) {
      const end = stage.stageEndYear;
      const span = `${stage.currentStartingYear ?? '?'}–${end ?? '?'}`;
      const age = stage.stageCompletionAge;
      chapters.push({
        title: stage.title,
        when: age === undefined ? span : `${span}, to age ${age}`,
        available: previousComplete,
        complete: stage.isComplete
      });
      previousComplete = stage.isComplete;
    }
    return chapters;
  }

  /** The pages in reading order: the sheet, the chapters, then the campaign. */
  private get pages(): Page[] {
    return ['sheet', ...this.chapters.map((_, index) => index), 'campaign'];
  }

  private canOpen(page: Page): boolean {
    return typeof page !== 'number' || (this.chapters[page]?.available ?? false);
  }

  private link(page: Page | undefined): PageLink | undefined {
    return page === undefined ? undefined : { page, title: this.pageTitle(page) };
  }

  private currentNavigation(): Navigation {
    const pages = this.pages;
    const index = pages.indexOf(this.page);
    const next = pages[index + 1];
    return {
      chapters: this.chapters,
      realLifeOpen: this.stageTwo?.isComplete ?? false,
      canAddRealLife: this.canAddRealLifeStage,
      latestRealLifeIncomplete: this.latestRealLifeIncomplete,
      previous: this.link(pages[index - 1]),
      next: next !== undefined && this.canOpen(next) ? this.link(next) : undefined
    };
  }

  open(page: Page | undefined): void {
    if (page === undefined || !this.canOpen(page)) return;
    this.page = page;
    this.navigation = this.currentNavigation();
    this.ref.detectChanges();
  }

  /** The heading of a page, for its Previous and Next buttons. */
  private pageTitle(page: Page): string {
    if (page === 'sheet') return 'Character sheet';
    if (page === 'campaign') return 'Campaign';
    return this.chapters[page]?.title ?? '';
  }

  /** The title of a real-life stage the character could add. */
  realLifeTitle(stage: 3 | 4): string {
    return stageTitle(stage, this.rules.stageText(stage));
  }

  /* ---------- real-life stages ---------- */

  /** Whether another stage fits before the character's starting year. */
  get canAddRealLifeStage(): boolean {
    const previous = this.latestStage;
    const startingYear = this.vitals?.startingYear;
    const end = previous?.affYear;
    return end !== undefined && (startingYear === undefined || end < startingYear);
  }

  /** Whether the latest real-life stage still has choices to make. */
  get latestRealLifeIncomplete(): boolean {
    return this.RealLife.length !== 0 && !(this.realLife?.last?.isComplete ?? false);
  }

  addRealLife(stage: 3 | 4): void {
    const previous = this.latestStage;
    if (!previous || !this.canAddRealLifeStage) return;
    this.RealLife = [...this.RealLife, { id: this.nextId++, stage, previous }];
    this.ref.detectChanges();
    this.open(this.chapters.length - 1);
  }

  removeRealLife(): void {
    this.RealLife = this.RealLife.slice(0, -1);
    this.leaveRemovedChapters();
    this.ref.detectChanges();
  }

  /** Drops the real-life stages, which may no longer fit after stage 2. */
  resetRealLife(): void {
    if (this.RealLife.length === 0) return;
    this.RealLife = [];
    this.leaveRemovedChapters();
    this.ref.detectChanges();
  }

  /* ---------- saving and loading ---------- */

  /** Every choice made so far, to save. */
  snapshot(): SavedCharacter | undefined {
    if (!this.vitals || !this.stageZero) return undefined;
    return {
      format: SAVED_FORMAT,
      version: SAVED_VERSION,
      vitals: this.vitals.snapshot(),
      stage0: this.stageZero.snapshot(),
      stages: this.stages.map(stage => stage.snapshot())
    };
  }

  /**
   * Makes a saved character's choices again, stage by stage, so each stage
   * offers its options from the ones before it. Returns what couldn't be
   * loaded; loading stops at a stage that can't be completed.
   */
  restore(saved: SavedCharacter): string[] {
    const problems: string[] = [];
    const report = (problem: string) => problems.push(problem);
    if (!this.vitals || !this.stageZero) return ['The character form isn’t ready.'];
    this.vitals.restore(saved.vitals, within(report, 'Vitals'));
    this.ref.detectChanges();
    this.stageZero.restore(saved.stage0, within(report, this.stageZero.title));
    this.ref.detectChanges();

    let previous: StageComponent | undefined;
    for (const [index, stage] of saved.stages.entries()) {
      const blocked = !!previous && !previous.isComplete;
      if (blocked || (index >= 2 && (!this.canAddRealLifeStage || this.latestRealLifeIncomplete))) {
        // Stages saved before anything was chosen in them are no loss.
        const lost = saved.stages.slice(index).filter(rest => rest.stage === 3 ? !!rest.school : !!rest.module).length;
        if (lost) problems.push(`The remaining ${lost} stage(s) couldn\u2019t be loaded, since the one before isn\u2019t complete.`);
        break;
      }
      if (index >= 2) this.addRealLife(stage.stage === 3 ? 3 : 4);
      const target = index === 0 ? this.stageOne : index === 1 ? this.stageTwo : this.realLife?.last;
      if (!target) break;
      target.restore(stage, within(report, target.title));
      this.ref.detectChanges();
      previous = target;
    }
    this.page = 'sheet';
    return problems;
  }

  /** Opens the last chapter left if the open one was removed. */
  private leaveRemovedChapters(): void {
    const last = 2 + this.RealLife.length;
    if (typeof this.page === 'number' && this.page > last) this.page = last;
  }
}
