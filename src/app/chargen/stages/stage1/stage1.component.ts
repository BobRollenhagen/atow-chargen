import { ChangeDetectorRef, Component, EventEmitter, Input, Output, ViewChild, AfterViewInit, OnDestroy, ElementRef, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Observable, ReplaySubject, Subscription } from 'rxjs';
import { AffiliationInfo } from '../../../affiliation/affiliation';
import { BackgroundInfo } from '../../../background/background';
import { BackgroundsService } from '../../../background/backgrounds.service';
import { Archtype, Book, Citation, Eternal, Experience, Requirement, Skill, Statistic } from '../../../utils/common';
import { ExpComponent } from '../../../utils/exp/exp.component';
import { NewaffComponent } from '../newaff/newaff.component';
import { RandomLifeEventComponent } from '../random-life-event/random-life-event.component';
import { SuggestedModifier } from '../random-life-event/life-event-modifiers.service';
import { matchesAffiliationRequirement } from '../../../utils/reqs/requirements';
import {
  resolveAffExperiencePlaceholders,
  resolveAffReq,
  resolveAffReqs
} from '../../../utils/aff-placeholder';

@Component({
    selector: 'app-stage1',
    templateUrl: './stage1.component.html',
    styleUrls: ['./stage1.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class Stage1Component implements OnInit, AfterViewInit, OnDestroy {
  @Input() hidden: boolean = false;
  @Input() lifeEventModifiers: SuggestedModifier[] = [];
  @Input({ required: true }) startingYear!: Observable<Eternal>;
  @Input({ required: true }) archtype!: Archtype | undefined;
  @Input({ required: true }) startingAffiliation!: AffiliationInfo;
  @Input({ required: true }) language!: Observable<Experience & { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: string }>

  @Output() backgroundChanged = new EventEmitter<BackgroundInfo>();
  @Output() complete = new EventEmitter<Experience[]>();
  @Output() changed = new EventEmitter<never>();
  @Output() affiliationChanged = new EventEmitter<AffiliationInfo>();
  @Output() affYearChanged = new ReplaySubject<Eternal>();

  @ViewChild('exp') exp!: ExpComponent;
  @ViewChild('changeAff') changeAff!: ElementRef<HTMLInputElement>;
  @ViewChild('newaff') newaff!: NewaffComponent;
  @ViewChild('rle') rle!: RandomLifeEventComponent;

  changeAffState = 'off';

  affChangeCitation: Citation = {
    Book: Book.ATimeOfWar,
    Page: 53
  }

  get affYear(): Eternal {
    return (this.currentStartingYear + (this.currentBackground?.Duration ?? 0)) as Eternal;
  }

  get stageEndYear(): Eternal | undefined {
    return this.currentBackground ? this.affYear : undefined;
  }

  get stageCompletionAge(): number | undefined {
    return this.stageEndYear === undefined ? undefined : this.stageEndYear - this.currentStartingYear;
  }

  get yearAt18(): Eternal {
    return (this.currentStartingYear + 18) as Eternal;
  }

  get currentAffiliation(): AffiliationInfo {
    return this.newaff?.currentAffiliation ?? this.startingAffiliation;
  }

  get isComplete(): boolean {
    if(this.hidden) return false;
    const check = this.exp.isComplete && this.rle.isComplete;
    if(this.changeAffState === 'off') return check;
    return (this.newaff?.isComplete ?? false) && check;
  }

  get experience(): Experience[] {
    return [...this.exp.experience, ...this.rle.experience];
  }

  get affiliationExperience(): Experience[] {
    return this.changeAffState === 'off' ? this.startingAffiliation.Experience : this.newaff.experience
  }

  get reqs(): Requirement[] {
    return resolveAffReqs([
      ...(this.currentBackground?.Prereq ? [this.currentBackground.Prereq] : []),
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

  get affReqs(): Requirement[] {
    return this.changeAffState === 'off' ? [] : this.newaff.reqs;
  }

  get exAff() : AffiliationInfo[] {
    return this.startingAffiliation ? [this.startingAffiliation] : [];
  }

  private _cache: { [year:number]: BackgroundInfo[] } = {};
  get backgrounds(): BackgroundInfo[] {
    if(isNaN(this.currentStartingYear)) return [];
    if(this.currentStartingYear === undefined) return [];
    const backgrounds = this.currentStartingYear in this._cache
      ? this._cache[this.currentStartingYear]
      : (this._cache[this.currentStartingYear] = this.backgroundServices.At(this.currentStartingYear, 1));
    return backgrounds.filter(background =>
      matchesAffiliationRequirement(
        background.Prereq,
        this.startingAffiliation.Name,
        this.startingAffiliation.IsClanner === true
      ));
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

  get currentBackground(): BackgroundInfo | undefined {
    return this.currentBackgroundIndex !== undefined ? this.backgrounds[this.currentBackgroundIndex] : undefined;
  }

  get subtotal():number {
    return this.currentBackground ? this.currentBackground.Experience.reduce((a, b) => a+('Pick' in b ? b.Pick.Count : 1)*b.Quantity, 0) : 0;
  }

  private _currentBackgroundIndex?: number;
  get currentBackgroundIndex(): number | undefined {
    return this._currentBackgroundIndex;
  }
  set currentBackgroundIndex(value: number | undefined) {
    this._currentBackgroundIndex = value;

    this.ref.detectChanges();  
    this.ref.markForCheck();  

  }
  currentStartingYear!: Eternal;

  subscriptions: Subscription[] = [];
  newaffSubs: Subscription[] = [];
  constructor(
    public backgroundServices: BackgroundsService,
    private ref: ChangeDetectorRef) {

  }
  ngOnInit(): void {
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
    this.subscriptions.push(this.language.subscribe(() => {
      this.fixedBackgroundExperience = this.currentBackground?.Experience ?? [];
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

  currentBackgroundChanged(_: Event) {
    this.backgroundChanged.emit(this.currentBackground);
    this.fixedBackgroundExperience = this.currentBackground?.Experience ?? [];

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
