import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnDestroy, OnInit, Output, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { AffiliationInfo } from '../../../affiliation/affiliation';
import { BackgroundInfo, BackgroundOption } from '../../../background/background';
import { Archtype, Book, Citation, Eternal, Experience, Requirement, Skill, Stage, Statistic } from '../../../utils/common';
import { ExpComponent } from '../../../utils/exp/exp.component';
import { NewaffComponent } from '../newaff/newaff.component';
import { RandomLifeEventComponent } from '../random-life-event/random-life-event.component';
import { SuggestedModifier } from '../random-life-event/life-event-modifiers.service';
import { Observable, ReplaySubject, Subscription } from 'rxjs';
import { BackgroundsService } from '../../../background/backgrounds.service';
import {
  ExperienceContext,
  experienceSubtotal,
  matchesAffiliationRequirement,
  matchesBackgroundRequirement,
  SelectedEducationField
} from '../../../utils/reqs/requirements';
import {
  resolveAffExperiencePlaceholders,
  resolveAffReq,
  resolveAffReqs
} from '../../../utils/aff-placeholder';


@Component({
    selector: 'app-stage4',
    templateUrl: './stage4.component.html',
    styleUrls: ['./stage4.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class Stage4Component implements OnInit, AfterViewInit, OnDestroy{
  @Input() lifeEventModifiers: SuggestedModifier[] = [];
  @Input({ required: true }) startingYear!: Observable<Eternal>;
  @Input({ required: true }) endingYear!: Observable<Eternal>;
  @Input({ required: true }) archtype!: Archtype | undefined;
  @Input({ required: true }) affiliation!: AffiliationInfo;
  @Input({ required: true }) birthYear!: Eternal;
  @Input({ required: true }) language!: Observable<Experience & { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: string }>
  @Input() availableBackgrounds?: BackgroundInfo[];
  @Input() selectedBackgrounds?: Partial<Record<Stage, readonly string[]>>;
  @Input() selectedFields?: readonly SelectedEducationField[];
  @Input() embedded = false;

  private _affYearOverride?: Eternal;
  @Input()
  set affYearOverride(value: Eternal | undefined) {
    this._affYearOverride = value;
    if (value !== undefined) this.affYearChanged.next(value);
  }

  @Output() backgroundChanged = new EventEmitter<BackgroundInfo>();
  @Output() complete = new EventEmitter<Experience[]>();
  @Output() changed = new EventEmitter<never>();
  @Output() affiliationChanged = new EventEmitter<AffiliationInfo>();
  @Output() affYearChanged = new ReplaySubject<Eternal>();

  @ViewChild('exp') exp!: ExpComponent;
  @ViewChild('optionalexp') optionalexp!: ExpComponent;

  @ViewChild('changeAff') changeAff!: ElementRef<HTMLInputElement>;
  @ViewChild('newaff') newaff!: NewaffComponent;
  @ViewChild('rle') rle!: RandomLifeEventComponent;

  changeAffState = 'off';
  get isComplete(): boolean {
    const check = this.exp.isComplete && this.rle.isComplete;
    if(this.currentBackground && this.currentBackgroundOptions.length > 0) {
      if(!this.optionalexp?.isComplete) return false;
    } 
    if(this.changeAffState === 'off') return check;
    return (this.newaff?.isComplete ?? false) && check;
  }

  affChangeCitation: Citation = {
    Book: Book.ATimeOfWar,
    Page: 53
  }
  
  get exAff() : AffiliationInfo[] {
    return this.affiliation ? [this.affiliation] : [];
  }
  
  get affYear() {
    return this._affYearOverride
      ?? (this.currentStartingYear + (this.currentBackground?.Duration ?? 0)) as Eternal;
  }

  get stageEndYear(): Eternal | undefined {
    return this.currentBackground ? this.affYear : undefined;
  }

  get stageCompletionAge(): number | undefined {
    return this.stageEndYear === undefined ? undefined : this.stageEndYear - this.birthYear;
  }


  get experience(): Experience[] {
    return [...this.exp.experience, ...this.rle.experience, ...((this.currentBackgroundOptionIndex !== undefined) ? this.optionalexp.experience: []) ];
  }

  get affiliationExperience(): Experience[] {
    return this.changeAffState === 'off'
      ? this.affiliation.Experience
      : this.newaff?.experience ?? [];
  }

  get Reqs(): Requirement[] {
    return resolveAffReqs([
      ...(this.currentBackground?.Prereq ? [this.currentBackground.Prereq] : []),
      ...(this.currengBackgroundOption?.Prereq ? [this.currengBackgroundOption.Prereq] : []),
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

  get currentBackgroundOptionReq(): Requirement | undefined {
    return this.currengBackgroundOption?.Prereq
      ? resolveAffReq(
        this.currengBackgroundOption.Prereq,
        this.currentAffiliation.Protocol.Subskill
      )
      : undefined;
  }

  currentBackgroundIndex?: number;
  get currentBackground(): BackgroundInfo | undefined {
    return this.currentBackgroundIndex !== undefined ? this.backgrounds[this.currentBackgroundIndex] : undefined;
  }

  currentBackgroundOptionIndex?: number;
  get currentBackgroundOptions(): BackgroundOption[] {
    return (this.currentBackground?.Options ?? []).filter(option =>
      matchesAffiliationRequirement(
        option.Prereq,
        this.affiliation.Name,
        this.affiliation.IsClanner === true,
        this.affiliation.IsInner,
        this.affiliation.IsPeriphery
      ));
  }

  get currengBackgroundOption(): BackgroundOption | undefined {
    if(!this.currentBackground) return undefined;
    return this.currentBackgroundOptionIndex !== undefined
      ? this.currentBackgroundOptions[this.currentBackgroundOptionIndex]
      : undefined;
  }

  private _cache: { [year:number]: BackgroundInfo[] } = {};
  get backgrounds(): BackgroundInfo[] {
    if(isNaN(this.currentStartingYear)) return [];
    if(this.currentStartingYear === undefined) return [];
    const backgrounds = this.availableBackgrounds ?? (this.currentStartingYear in this._cache
      ? this._cache[this.currentStartingYear]
      : (this._cache[this.currentStartingYear] = this.backgroundService.At(this.currentStartingYear, 4)));
    return backgrounds.filter(background =>
      matchesAffiliationRequirement(
        background.Prereq,
        this.affiliation.Name,
        this.affiliation.IsClanner === true,
        this.affiliation.IsInner,
        this.affiliation.IsPeriphery
      ))
      .filter(background =>
        matchesBackgroundRequirement(
          background.Prereq,
          this.selectedBackgrounds ?? {},
          this.selectedFields
        ));
  }

  get currentAffiliation(): AffiliationInfo {
    return this.newaff?.currentAffiliation ?? this.affiliation;
  }
  get experienceContext(): ExperienceContext {
    return {
      affiliation: this.currentAffiliation,
      selectedBackgrounds: this.selectedBackgrounds ?? {},
      selectedFields: this.selectedFields ?? []
    };
  }

  get subtotal(): number {
    return experienceSubtotal(this.currentBackground?.Experience ?? [], this.experienceContext);
  }

  get optionSubtotal(): number {
    return experienceSubtotal(this.currengBackgroundOption?.Experience ?? [], this.experienceContext);
  }

  private _fixedOptExp: Experience[] = [];
  set fixedOptionExperience(values: Experience[]) {
    this.ref.markForCheck();
    this._fixedOptExp = resolveAffExperiencePlaceholders(
      values,
      this.currentAffiliation.Protocol.Subskill
    );
    this.ref.detectChanges();  
  }
  get fixedOptionExperience(): Experience[] {
    return this._fixedOptExp;
  }

  private _fixedBkgExp: Experience[] = [];
  set fixedBackgroundExperience(values: Experience[]) {
    this.ref.markForCheck();
    this._fixedBkgExp = resolveAffExperiencePlaceholders(
      values,
      this.currentAffiliation.Protocol.Subskill
    );
    this.ref.detectChanges();  
  }
  get fixedBackgroundExperience(): Experience[] {
    return this._fixedBkgExp;
  }

  subscriptions: Subscription[] = [];
  newaffSubs: Subscription[] = [];

  hasHideButton: boolean = false;
  visible: boolean = true;

  currentEndingYear!: Eternal;
  currentStartingYear!: Eternal;

  constructor(
    public backgroundService: BackgroundsService,
    private ref: ChangeDetectorRef) {

  }

  toggleVisibility(newState: boolean): void {
    this.visible = newState;
  }

  currentBackgroundChanged(_: Event) {
    this.currentBackgroundOptionIndex = undefined;
    this.fixedOptionExperience = [];
    this.backgroundChanged.emit(this.currentBackground);
    this.fixedBackgroundExperience = this.currentBackground?.Experience ?? [];

    this.checkForComplete();

    this.ref.detectChanges();  
    this.ref.markForCheck();  
  }

  currentBackgroundOptionChanged(_: Event) {
    this.backgroundChanged.emit(this.currentBackground);
    this.fixedOptionExperience = this.currengBackgroundOption?.Experience ?? [];

    this.checkForComplete();

    this.ref.detectChanges();  
    this.ref.markForCheck();  
  }

  checkForComplete() {
    this.ref.detectChanges();  
    if (this.isComplete) {
      //this should probaly emit all the completed info
      this.complete.emit(this.experience);
      this.affYearChanged.next(this.affYear);
      this.hasHideButton = true;
    } else {
      this.hasHideButton = false;
      this.changed.emit();
    }
    this.ref.markForCheck();  
  }

  private refreshExperience(): void {
    this.fixedBackgroundExperience = this.currentBackground?.Experience ?? [];
    this.fixedOptionExperience = this.currengBackgroundOption?.Experience ?? [];
  }

  ngOnInit(): void {
    this.subscriptions.push(this.language.subscribe(() => {
      this.refreshExperience();
      this.checkForComplete();
    }));
    this.subscriptions.push(this.endingYear.subscribe(year => {
      this.currentEndingYear = year;
      this.affYearChanged.next(this.affYear);
      this.ref.detectChanges();
      this.ref.markForCheck();
    }));
    this.subscriptions.push(this.startingYear.subscribe(year => {
      this.currentStartingYear = year;
      this.affYearChanged.next(this.affYear);
      this.ref.detectChanges();
      this.ref.markForCheck();
    }));
  }

  ngAfterViewInit(): void {
    this.subscriptions.push(this.exp.choice.subscribe(_ => {
      this.checkForComplete();
    }));
    this.subscriptions.push(this.exp.completed.subscribe(() => {
      this.checkForComplete();
    }));
    this.subscriptions.push(this.rle.changed.subscribe(() => {
      this.checkForComplete();
    }));
    this.subscriptions.push(this.rle.complete.subscribe(_ => {
      this.checkForComplete();
    }));
  }
  ngOnDestroy(): void {
    [...this.subscriptions, ...this.newaffSubs].forEach(sub => sub.unsubscribe());
  }

  changeAffChanged(_: Event) {
    switch(this.changeAffState) {
      case 'off':
        this.changeAffState = 'on';
        break;
      case 'on':
      default:
        this.changeAffState = 'off';
        break;
    }
    this.ref.detectChanges();  
    switch(this.changeAffState) {
      case 'on':
        this.newaffSubs.push(this.newaff.changed.subscribe(_ => {
          this.checkForComplete();
        }));
        this.newaffSubs.push(this.newaff.complete.subscribe(() => {
          this.affiliationChanged.emit(this.newaff.currentAffiliation);
          this.checkForComplete();
        }));
        this.newaffSubs.push(this.newaff.affiliationChanged.subscribe(() => {
          this.refreshExperience();
        }));
        break;
      case 'off':
      default:
        this.newaffSubs.forEach(sub => sub.unsubscribe());
        this.newaffSubs = [];
        this.refreshExperience();
        this.checkForComplete();
        break;
    }
    this.ref.markForCheck();  
  }
}
