import { ChangeDetectorRef, Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, QueryList, SimpleChanges, ViewChild, ViewChildren, ChangeDetectionStrategy } from '@angular/core';
import { AffiliationInfo } from '../../../affiliation/affiliation';
import { Archtype, Book, Citation, EnumMap, Eternal, Experience, Requirement, Skill, Stage, Statistic } from '../../../utils/common';
import { ExpComponent } from '../../../utils/exp/exp.component';
import { NewaffComponent } from '../newaff/newaff.component';
import { RandomLifeEventComponent } from '../random-life-event/random-life-event.component';
import { SuggestedModifier } from '../random-life-event/life-event-modifiers.service';
import { EducationCategory, EducationType } from '../../../education/education';
import { EducationInfo, EducationService } from '../../../education/education.service';
import { Observable, ReplaySubject, Subscription } from 'rxjs';
import { SkillField } from '../../../education/field';
import {
  ExperienceContext,
  experienceSubtotal,
  matchesAffiliationRequirement,
  SelectedEducationField
} from '../../../utils/reqs/requirements';
import {
  resolveAffExperiencePlaceholders,
  resolveAffReq,
  resolveAffReqs
} from '../../../utils/aff-placeholder';

type FieldSelection = {
  type: EducationType,
  field?: SkillField
};

@Component({
    selector: 'app-stage3',
    templateUrl: './stage3.component.html',
    styleUrls: ['./stage3.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class Stage3Component implements OnInit, OnChanges, OnDestroy {
  @Input() lifeEventModifiers: SuggestedModifier[] = [];
  @Input({ required: true }) startingYear!: Observable<Eternal>;
  @Input({ required: true }) endingYear!: Observable<Eternal>;
  @Input({ required: true }) archtype!: Archtype | undefined;
  @Input({ required: true }) affiliation!: AffiliationInfo;
  @Input({ required: true }) birthYear!: Eternal;
  @Input({ required: true }) language!: Observable<Experience & { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: string }>;
  @Input() previousEducation: EducationInfo[] = [];
  @Input() selectedBackgrounds?: Partial<Record<Stage, readonly string[]>>;
  @Input() selectedFields?: readonly SelectedEducationField[];

  @Output() backgroundChanged = new EventEmitter<EducationInfo | undefined>();
  @Output() complete = new EventEmitter<Experience[]>();
  @Output() changed = new EventEmitter<never>();
  @Output() affiliationChanged = new EventEmitter<AffiliationInfo>();
  @Output() affYearChanged = new ReplaySubject<Eternal>();

  @ViewChild('exp') exp?: ExpComponent;
  @ViewChildren('fieldExp') fieldExps?: QueryList<ExpComponent>;
  @ViewChild('newaff') newaff!: NewaffComponent;
  @ViewChild('rle') rle?: RandomLifeEventComponent;

  Basic = EducationType.Basic;
  Advanced = EducationType.Advanced;
  Special = EducationType.Special;
  fieldSelections: FieldSelection[] = [];
  currentBackground?: EducationInfo;

  get EducationFields(): { [value in EducationType]: SkillField[] } {
    const isClanner = this.currentAffiliation.IsClanner === true;
    return {
      [EducationType.Basic]: (this.currentBackground?.[EducationType.Basic]?.Options ?? [])
        .filter(field => matchesAffiliationRequirement(field.Prereq, this.currentAffiliation.Name, isClanner)),
      [EducationType.Advanced]: (this.currentBackground?.[EducationType.Advanced]?.Options ?? [])
        .filter(field => matchesAffiliationRequirement(field.Prereq, this.currentAffiliation.Name, isClanner)),
      [EducationType.Special]: (this.currentBackground?.[EducationType.Special]?.Options ?? [])
        .filter(field => matchesAffiliationRequirement(field.Prereq, this.currentAffiliation.Name, isClanner))
    };
  }

  selectedFieldReq(selection: FieldSelection): Requirement | undefined {
    const requirement = this.selectedField(selection)?.Prereq;
    return requirement
      ? resolveAffReq(
        requirement,
        this.currentAffiliation.Protocol.Subskill
      )
      : undefined;
  }

  get affYear(): Eternal {
    return (this.currentStartingYear + this.fieldSelections.reduce(
      (years, selection) => years + (this.currentBackground?.[selection.type]?.Duration ?? 0),
      0
    )) as Eternal;
  }

  get stageEndYear(): Eternal | undefined {
    return this.currentBackground ? this.affYear : undefined;
  }

  get stageCompletionAge(): number | undefined {
    return this.stageEndYear === undefined ? undefined : this.stageEndYear - this.birthYear;
  }

  EduCitation: Citation = {
    Book: Book.ATimeOfWar,
    Page: 70
  };

  affChangeCitation: Citation = {
    Book: Book.ATimeOfWar,
    Page: 53
  };

  Stage = 3;

  get selectedFieldsComplete(): boolean {
    const fieldExperiences = this.fieldExps?.toArray() ?? [];
    return this.affYear <= this.currentEndingYear &&
      this.fieldSelections.length > 0 &&
      this.fieldSelections[0].type === EducationType.Basic &&
      this.fieldSelections.every(selection =>
        selection.field !== undefined &&
        this.EducationFields[selection.type].includes(selection.field)
      ) &&
      fieldExperiences.length === this.fieldSelections.length &&
      fieldExperiences.every(experience => experience.isComplete);
  }

  get isComplete(): boolean {
    const check = !!(this.exp?.isComplete && this.rle?.isComplete && this.selectedFieldsComplete);
    if (this.changeAffState === 'off') return check;
    return (this.newaff?.isComplete ?? false) && check;
  }

  get exAff(): AffiliationInfo[] {
    return this.affiliation ? [this.affiliation] : [];
  }

  get experience(): Experience[] {
    return [
      ...(this.exp?.experience ?? []),
      ...(this.fieldExps?.toArray().flatMap(fieldExp => fieldExp.experience) ?? []),
      ...(this.rle?.experience ?? [])
    ];
  }

  get Reqs(): Requirement[] {
    return resolveAffReqs([
      ...(this.currentBackground?.Prereq ? [this.currentBackground.Prereq] : []),
      ...this.fieldSelections.flatMap(selection => {
        const requirement = this.selectedField(selection)?.Prereq;
        return requirement ? [requirement] : [];
      }),
      ...(this.changeAffState === 'on' ? this.newaff?.reqs ?? [] : [])
    ], this.currentAffiliation.Protocol.Subskill);
  }

  get currentBackgroundReq(): Requirement | undefined {
    return this.currentBackground?.Prereq
      ? resolveAffReq(
        this.currentBackground.Prereq,
        this.currentAffiliation.Protocol.Subskill
      )
      : undefined;
  }

  get currentAffiliation(): AffiliationInfo {
    return this.newaff?.currentAffiliation ?? this.affiliation;
  }

  private _fixedBackgroundExperience: Experience[] = [];
  set fixedBackgroundExperience(values: Experience[]) {
    this.ref.markForCheck();
    this._fixedBackgroundExperience = resolveAffExperiencePlaceholders(
      values,
      this.currentAffiliation.Protocol.Subskill
    );
    this.ref.detectChanges();
  }
  get fixedBackgroundExperience(): Experience[] {
    return this._fixedBackgroundExperience;
  }

  private _cache: { [year: number]: EducationInfo[] } = {};
  get backgrounds(): EducationInfo[] {
    if (!Number.isFinite(this.currentStartingYear)) return [];
    const year = this.currentStartingYear;
    const available = year in this._cache
      ? this._cache[year]
      : (this._cache[year] = this.educationService.At(year));
    return available
      .filter(background =>
        matchesAffiliationRequirement(
          background.Prereq,
          this.affiliation.Name,
          this.affiliation.IsClanner === true
        ))
      .filter(background => !this.previousEducation.some(previous =>
        previous.Name === background.Name ||
        (background.Category !== EducationCategory.Officer && previous.Category === background.Category)
      ));
  }

  subscriptions: Subscription[] = [];
  newaffSubs: Subscription[] = [];
  changeAffState = 'off';

  get experienceContext(): ExperienceContext {
    return {
      affiliation: this.affiliation,
      selectedBackgrounds: this.selectedBackgrounds ?? {},
      selectedFields: this.selectedFields ?? []
    };
  }

  get subtotal(): number {
    return experienceSubtotal(this.currentBackground?.Experience ?? [], this.experienceContext);
  }

  get EducationLevels(): EducationType[] {
    if (!this.currentBackground) return [];
    return EnumMap(EducationType).filter((level: EducationType) => this.currentBackground?.[level] !== undefined);
  }

  constructor(
    public educationService: EducationService,
    private ref: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.subscriptions.push(this.language.subscribe(() => {
      this.fixedBackgroundExperience = this.currentBackground?.Experience ?? [];
      this.checkForComplete();
    }));
    this.subscriptions.push(this.endingYear.subscribe(year => {
      this.currentEndingYear = year;
      this.affYearChanged.next(this.affYear);
      this.checkForComplete();
    }));
    this.subscriptions.push(this.startingYear.subscribe(year => {
      this.currentStartingYear = year;
      this.refreshBackgroundForStartingYear();
      this.affYearChanged.next(this.affYear);
      this.checkForComplete();
    }));
  }

  currentEndingYear!: Eternal;
  currentStartingYear!: Eternal;

  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes['previousEducation'] &&
      this.currentBackground &&
      !this.backgrounds.some(background => background.Name === this.currentBackground?.Name)
    ) {
      this.currentBackgroundChanged(undefined);
    }
  }

  ngOnDestroy(): void {
    [...this.subscriptions, ...this.newaffSubs].forEach(subscription => subscription.unsubscribe());
  }

  hasHideButton = false;
  visible = true;
  toggleVisibility(newState: boolean): void {
    this.visible = newState;
  }

  checkForComplete(): void {
    this.ref.detectChanges();
    if (this.isComplete) {
      this.complete.emit(this.experience);
      this.affYearChanged.next(this.affYear);
      this.hasHideButton = true;
    } else {
      this.hasHideButton = false;
      this.changed.emit();
    }
    this.ref.markForCheck();
  }

  currentBackgroundChanged(background: EducationInfo | undefined): void {
    this.currentBackground = background;
    this.fieldSelections = background ? [{ type: EducationType.Basic }] : [];
    this.backgroundChanged.emit(background);
    this.fixedBackgroundExperience = background?.Experience ?? [];
    this.affYearChanged.next(this.affYear);
    this.checkForComplete();
  }

  private refreshBackgroundForStartingYear(): void {
    if (!this.currentBackground) return;

    const background = this.backgrounds.find(candidate => candidate.Name === this.currentBackground?.Name);
    if (!background) {
      this.currentBackgroundChanged(undefined);
      return;
    }

    this.currentBackground = background;
    this.fieldSelections = this.fieldSelections.map(({ type, field }) => ({
      type,
      field: field
        ? this.EducationFields[type].find(candidate => candidate.Name === field.Name)
        : undefined
    }));
    this.fixedBackgroundExperience = background.Experience;
    this.backgroundChanged.emit(background);
  }

  selectedField(selection: FieldSelection): SkillField | undefined {
    return selection.field;
  }

  fieldExperience(selection: FieldSelection): Experience[] {
    const experience = this.selectedField(selection)?.Skills.map(skill => {
      if ('Or' in skill) return { Or: skill.Or, Quantity: 30 };
      if ('Pick' in skill) return { Pick: skill.Pick, Quantity: 30 };
      return { ...skill, Quantity: 30 };
    }) ?? [];
    return resolveAffExperiencePlaceholders(
      experience,
      this.currentAffiliation.Protocol.Subskill
    );
  }

  fieldAlreadySelected(field: SkillField, selection: FieldSelection): boolean {
    return this.fieldSelections.some(other =>
      other !== selection && this.selectedField(other)?.Name === field.Name
    );
  }

  fieldSelectionChanged(): void {
    this.affYearChanged.next(this.affYear);
    this.checkForComplete();
  }

  canAddField(type: EducationType): boolean {
    return this.canOfferField(type) &&
      this.affYear + (this.currentBackground?.[type]?.Duration ?? 0) <= this.currentEndingYear;
  }

  canOfferField(type: EducationType): boolean {
    if (
      !this.currentBackground ||
      this.fieldSelections.length >= 3 ||
      type === EducationType.Basic ||
      this.currentBackground[type] === undefined
    ) return false;
    if (
      type === EducationType.Special &&
      !this.fieldSelections.some(selection => selection.type === EducationType.Advanced)
    ) return false;
    const hasUnusedField = this.EducationFields[type].some(field =>
      !this.fieldSelections.some(selection => this.selectedField(selection)?.Name === field.Name)
    );
    return hasUnusedField;
  }

  fieldExceedsEndingYear(): boolean {
    return this.affYear > this.currentEndingYear;
  }

  addField(type: EducationType): void {
    if (!this.canAddField(type) || !this.selectedFieldsComplete) return;
    this.fieldSelections = [...this.fieldSelections, { type }];
    this.affYearChanged.next(this.affYear);
    this.ref.detectChanges();
    this.checkForComplete();
  }

  removeField(selection: FieldSelection): void {
    if (this.fieldSelections[0] === selection) return;
    this.fieldSelections = this.fieldSelections.filter(field => field !== selection);
    if (!this.fieldSelections.some(field => field.type === EducationType.Advanced)) {
      this.fieldSelections = this.fieldSelections.filter(field => field.type !== EducationType.Special);
    }
    this.affYearChanged.next(this.affYear);
    this.ref.detectChanges();
    this.checkForComplete();
  }

  fieldDuration(type: EducationType): number {
    return this.currentBackground?.[type]?.Duration ?? 0;
  }

  fieldSubtotal(selection: FieldSelection): number {
    return this.fieldExperience(selection).reduce((total, experience) => total + experience.Quantity, 0);
  }

  changeAffChanged(_: Event): void {
    this.changeAffState = this.changeAffState === 'off' ? 'on' : 'off';
    this.ref.detectChanges();
    if (this.changeAffState === 'on') {
      this.newaffSubs.push(this.newaff.changed.subscribe(() => {
        this.checkForComplete();
      }));
      this.newaffSubs.push(this.newaff.complete.subscribe(() => {
        this.affiliationChanged.emit(this.newaff.currentAffiliation);
        this.checkForComplete();
      }));
      this.newaffSubs.push(this.newaff.affiliationChanged.subscribe(() => {
        this.checkForComplete();
      }));
    } else {
      this.newaffSubs.forEach(subscription => subscription.unsubscribe());
    }
    this.ref.markForCheck();
  }

  eduLvl(level: EducationType): string {
    return EducationType[level].toString();
  }
}
