import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { Award } from '../../../rules-engine/experience';
import { Requirement } from '../../../rules-engine/rules-data';
import { Affiliation } from '../../../rules-engine/rules';
import { RulesService } from '../../../rules-engine/rules.service';
import { TagId } from '../../../rules-engine/tags/tags';
import { AffiliationChoice, affiliationBindings } from '../affiliation-choice';
import { AffComponent } from './aff/aff.component';
import { SubaffComponent } from './subaff/subaff.component';

/** Choosing an affiliation and a subaffiliation under it, with their experience. */
@Component({
  selector: 'app-newaff',
  templateUrl: './newaff.component.html',
  styleUrls: ['./newaff.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class NewaffComponent {
  /** Affiliations not to offer, such as the one the character is leaving. */
  @Input() excludedAffiliations: readonly TagId[] = [];
  @Input({ required: true }) currentYear!: number;

  @Output() complete = new EventEmitter<Award[]>();
  @Output() changed = new EventEmitter<void>();
  @Output() affiliationChanged = new EventEmitter<AffiliationChoice | undefined>();

  @ViewChild('aff') aff?: AffComponent;
  @ViewChild('subaff') subaff?: SubaffComponent;

  private cache?: { key: string, affiliations: Affiliation[] };

  constructor(private readonly rules: RulesService, private readonly ref: ChangeDetectorRef) {}

  get affiliations(): Affiliation[] {
    const key = JSON.stringify([this.currentYear, this.excludedAffiliations]);
    if (this.cache?.key !== key) {
      this.cache = {
        key,
        affiliations: this.rules.affiliations(this.currentYear)
          .filter(affiliation => !this.excludedAffiliations.includes(affiliation.Id))
      };
    }
    return this.cache.affiliations;
  }

  /** The same object while the choice stays the same, so bindings to it don't change on every check. */
  get currentAffiliation(): AffiliationChoice | undefined {
    const affiliation = this.aff?.currentAffiliation;
    if (!affiliation) return this.choice = undefined;
    const subaffiliation = this.subaff?.currentSubaffiliation;
    if (this.choice?.affiliation !== affiliation || this.choice.subaffiliation !== subaffiliation) {
      this.choice = { affiliation, subaffiliation };
    }
    return this.choice;
  }
  private choice?: AffiliationChoice;

  get bindings() {
    return affiliationBindings(this.currentAffiliation);
  }

  get isComplete(): boolean {
    return (this.aff?.isComplete ?? false) && (this.subaff?.isComplete ?? false);
  }

  get experience(): Award[] {
    return [...(this.aff?.experience ?? []), ...(this.subaff?.experience ?? [])];
  }

  get reqs(): Requirement[] {
    return [...(this.aff?.reqs ?? []), ...(this.subaff?.reqs ?? [])];
  }

  onAffiliationChanged(): void {
    if (this.subaff) this.subaff.currentSubaffiliationIndex = undefined;
    this.affiliationChanged.emit(this.currentAffiliation);
    this.checkForComplete();
  }

  onSubaffiliationChanged(): void {
    this.affiliationChanged.emit(this.currentAffiliation);
    this.checkForComplete();
  }

  checkForComplete(): void {
    this.ref.detectChanges();
    if (this.isComplete) this.complete.emit(this.experience);
    else this.changed.emit();
  }
}
