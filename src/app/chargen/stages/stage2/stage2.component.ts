import { ChangeDetectorRef, Component, EventEmitter, Input, Output, ViewChild, AfterViewInit, OnDestroy, ElementRef, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Observable, ReplaySubject, Subscription } from 'rxjs';
import { AffiliationInfo } from '../../../affiliation/affiliation';
import { BackgroundInfo, BackgroundOption } from '../../../background/background';
import { Archtype, Book, Citation, Eternal, Experience, Requirement, Skill, Statistic } from '../../../utils/common';
import { ExpComponent } from '../../../utils/exp/exp.component';
import { matchesAffiliationRequirement } from '../../../utils/reqs/requirements';
import { NewaffComponent } from '../newaff/newaff.component';
import { RandomLifeEventComponent } from '../random-life-event/random-life-event.component';
import { SuggestedModifier } from '../random-life-event/life-event-modifiers.service';
import {
  resolveAffExperiencePlaceholders,
  resolveAffReq,
  resolveAffReqs
} from '../../../utils/aff-placeholder';

@Component({
    selector: 'app-stage2',
    templateUrl: './stage2.component.html',
    styleUrls: ['./stage2.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class Stage2Component implements OnInit, AfterViewInit, OnDestroy {
  @Input() hidden: boolean = false;
  @Input() lifeEventModifiers: SuggestedModifier[] = [];
  @Input({ required: true }) startingYear!: Observable<Eternal>;
  @Input({ required: true }) endingYear!: Observable<Eternal>;
  @Input({ required: true }) birthYear!: Eternal;
  @Input({ required: true }) archtype!: Archtype | undefined;
  @Input({ required: true }) affiliation!: AffiliationInfo;
  @Input({ required: true }) language!: Observable<Experience & { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: string }>
  @Input({ required: true }) backgrounds!: BackgroundInfo[];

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

  affChangeCitation: Citation = {
    Book: Book.ATimeOfWar,
    Page: 53
  }

  get affYear() {
    return (this.currentStartingYear
      + (this.currentBackground?.Duration ?? 0)
      + (this.currentBackgroundOption?.DurationModifier ?? 0)) as Eternal;
  }

  get stageEndYear(): Eternal | undefined {
    return this.currentBackground ? this.affYear : undefined;
  }

  get stageCompletionAge(): number | undefined {
    return this.stageEndYear === undefined ? undefined : this.stageEndYear - this.birthYear;
  }

  get currentAffiliation(): AffiliationInfo {
    return this.newaff?.currentAffiliation ?? this.affiliation;
  }

  get isComplete(): boolean {
    if(this.hidden) return false;
    if(!this.currentBackground) return false;
    const hasOptions = this.currentBackgroundOptions.length > 0;
    const optionIsComplete = !hasOptions || (
      this.currentBackgroundOptionIndex !== undefined
      && (this.optionalexp?.isComplete ?? false)
    );
    const check = this.exp.isComplete && this.rle.isComplete && optionIsComplete;
    if(this.changeAffState === 'off') return check;
    return (this.newaff?.isComplete ?? false) && check;
  }

  get experience(): Experience[] {
    return [
      ...this.exp.experience,
      ...this.rle.experience,
      ...(this.currentBackgroundOptionIndex !== undefined ? this.optionalexp.experience : [])
    ];
  }

  get reqs(): Requirement[] {
    return resolveAffReqs([
      ...(this.currentBackground?.Prereq ? [this.currentBackground.Prereq] : []),
      ...(this.currentBackgroundOption?.Prereq ? [this.currentBackgroundOption.Prereq] : []),
      ...this.affReqs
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
    return this.currentBackgroundOption?.Prereq
      ? resolveAffReq(
        this.currentBackgroundOption.Prereq,
        this.currentAffiliation.Protocol.Subskill
      )
      : undefined;
  }

  get affReqs(): Requirement[] {
    return this.changeAffState === 'off' ? [] : this.newaff.reqs;
  }

  get affiliationExperience(): Experience[] {
    return this.changeAffState === 'off' ? this.affiliation.Experience : this.newaff.experience;
  }

  get exAff() : AffiliationInfo[] {
    return this.affiliation ? [this.affiliation] : [];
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

  get currentBackground(): BackgroundInfo | undefined {
    return this.currentBackgroundIndex !== undefined ? this.backgrounds[this.currentBackgroundIndex] : undefined;
  }

  get currentBackgroundOptions(): BackgroundOption[] {
    return (this.currentBackground?.Options ?? []).filter(option =>
      matchesAffiliationRequirement(
        option.Prereq,
        this.affiliation.Name,
        this.affiliation.IsClanner === true
      ));
  }

  currentBackgroundOptionIndex?: number;
  get currentBackgroundOption(): BackgroundOption | undefined {
    return this.currentBackgroundOptionIndex !== undefined
      ? this.currentBackgroundOptions[this.currentBackgroundOptionIndex]
      : undefined;
  }

  get subtotal():number {
    return this.currentBackground ? this.currentBackground.Experience.reduce((a, b) => a+('Pick' in b ? b.Pick.Count : 1)*b.Quantity, 0) : 0;
  }
  get optionSubtotal(): number {
    return this.currentBackgroundOption
      ? this.currentBackgroundOption.Experience.reduce((a, b) => a+('Pick' in b ? b.Pick.Count : 1)*b.Quantity, 0)
      : 0;
  }
  get currentBackgroundCost(): number | undefined {
    return this.currentBackgroundOption?.Cost ?? this.currentBackground?.Cost;
  }
  currentStartingYear!: Eternal;

  currentBackgroundIndex?: number;
  subscriptions: Subscription[] = [];
  newaffSubs: Subscription[] = [];
  constructor(private ref: ChangeDetectorRef) {

  }
  ngOnInit(): void {
    this.subscriptions.push(this.language.subscribe(() => {
      this.fixedBackgroundExperience = this.currentBackground?.Experience ?? [];
      this.fixedOptionExperience = this.currentBackgroundOption?.Experience ?? [];
      this.checkForComplete();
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

  hasHideButton: boolean = false;
  visible: boolean = true;
  toggleVisibility(newState: boolean): void {
    this.visible = newState;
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

  currentBackgroundOptionChanged(_: Event) {
    this.backgroundChanged.emit(this.currentBackground);
    this.fixedOptionExperience = this.currentBackgroundOption?.Experience ?? [];
    this.affYearChanged.next(this.affYear);
    this.checkForComplete();
    this.ref.detectChanges();
    this.ref.markForCheck();
  }

  currentBackgroundChanged(_: Event) {
    this.currentBackgroundOptionIndex = undefined;
    this.fixedOptionExperience = [];
    this.backgroundChanged.emit(this.currentBackground);
    this.fixedBackgroundExperience = this.currentBackground?.Experience ?? [];
    this.affYearChanged.next(this.affYear);
    this.checkForComplete();
    this.ref.detectChanges();
    this.ref.markForCheck();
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
        this.newaffSubs.push(this.newaff.affiliationChanged.subscribe((_) => {
          this.checkForComplete();
        }));
        break;
      case 'off':
      default:
        this.newaffSubs.forEach(sub => sub.unsubscribe());
        break;
    }
    this.ref.markForCheck();  
  }
}
