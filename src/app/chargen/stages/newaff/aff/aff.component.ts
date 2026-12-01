import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnDestroy, Output, QueryList, ViewChild, ViewChildren, ChangeDetectionStrategy } from '@angular/core';
import { Subscription } from 'rxjs';
import { AffiliationInfo, Subaffiliation } from '../../../../affiliation/affiliation';
import { Experience, Requirement } from '../../../../utils/common';
import { ExpComponent } from '../../../../utils/exp/exp.component';
import {
  resolveAffExperiencePlaceholders,
  resolveAffReq,
  resolveAffReqs,
  resolveAffStatPlaceholders
} from '../../../../utils/aff-placeholder';

@Component({
    selector: 'app-stage0-aff',
    templateUrl: './aff.component.html',
    styleUrls: ['./aff.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class AffComponent implements AfterViewInit, OnDestroy {

  @Input({ required: true }) affiliations!: (AffiliationInfo & Record<'Subaffiliations', Subaffiliation[]>)[];
  @Output() affiliationChanged = new EventEmitter<(AffiliationInfo & Record<'Subaffiliations', Subaffiliation[]>)>();
  @Output() choice = new EventEmitter<Record<'add',Experience[]> & Record<'remove', Experience[]>>();

  @ViewChild('exp') exp!: ExpComponent;
  @ViewChild('affSel') affSel!: ElementRef<HTMLSelectElement>;

  currentAffiliationIndex?: number;

  get experience(): Experience[] {
    return [
      ...this.exp.experience,
    ]
  }

  get reqs(): Requirement[] {
    const affiliation = this.currentAffiliation;
    return affiliation?.Prereq
      ? resolveAffReqs([affiliation.Prereq], affiliation.Protocol.Subskill)
      : [];
  }

  get currentAffReq(): Requirement | undefined {
    const requirement = this.currentAffiliation?.Prereq;
    return requirement && this.currentAffiliation
      ? resolveAffReq(requirement, this.currentAffiliation.Protocol.Subskill)
      : undefined;
  }

  get currentExperience(): Experience[] {
    const affiliation = this.currentAffiliation;
    return affiliation
      ? resolveAffExperiencePlaceholders(affiliation.Experience, affiliation.Protocol.Subskill)
      : [];
  }

  get currentFlexibleExperience() {
    const affiliation = this.currentAffiliation;
    const flexible = affiliation?.FlexibleExperience ?? { Quantity: 0, Options: [] };
    return affiliation
      ? {
        Quantity: flexible.Quantity,
        Options: resolveAffStatPlaceholders(flexible.Options, affiliation.Protocol.Subskill)
      }
      : flexible;
  }

  get isComplete(): boolean {
    return this.currentAffiliationIndex !== undefined && this.exp.isComplete;
  }

  get currentAffiliation(): (AffiliationInfo & Record<'Subaffiliations', Subaffiliation[]>) | undefined {
    return this.currentAffiliationIndex !== undefined ? this.affiliations[this.currentAffiliationIndex] : undefined;
  }

  get subaffiliations(): Subaffiliation[] {
    return this.currentAffiliation ? this.currentAffiliation.Subaffiliations : [];
  }

  get affSubTotal():number {
    return this.currentAffiliation ? this.currentAffiliation.Experience.reduce((a, b) => a+b.Quantity, 0) : 0;
  }

  private subscriptions: Subscription[] = [];
  constructor(
    private ref: ChangeDetectorRef) {

  }

  ngAfterViewInit(): void {
    this.subscriptions.push(
      this.exp.choice.subscribe(choice => {
        this.choice.emit(choice);
        this.ref.detectChanges();  
        this.ref.markForCheck();  
      }),
      this.exp.completed.subscribe(() => {
        this.ref.detectChanges();  
        this.ref.markForCheck();
      }));
    
  }

  ngOnDestroy(): void {
    [...this.subscriptions].forEach(sub => sub.unsubscribe());
  }

  currentAffiliationChanged(_: Event) {
    this.affiliationChanged.emit(this.currentAffiliation);
    this.ref.detectChanges();  
    this.ref.markForCheck(); 
  }
}
