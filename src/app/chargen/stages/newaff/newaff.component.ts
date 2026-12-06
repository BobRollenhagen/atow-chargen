import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { Award } from '../../../rules-engine/experience';
import { Requirement } from '../../../rules-engine/rules-data';
import { PrimaryAffiliation } from '../../../rules-engine/rules';
import { RulesService } from '../../../rules-engine/rules.service';
import { TagId } from '../../../rules-engine/tags/tags';
import { Year } from '../../../rules-engine/year';
import { EMPTY_EXPERIENCE, Report, SavedAffiliation } from '../../../character/saved';
import { Affiliation, affiliationBindings } from '../affiliation';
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
  /** The year the choice is made in; nothing is offered without one. */
  @Input({ required: true }) currentYear!: Year | undefined;

  @Output() complete = new EventEmitter<Award[]>();
  @Output() changed = new EventEmitter<void>();
  @Output() affiliationChanged = new EventEmitter<Affiliation | undefined>();

  @ViewChild('aff') aff?: AffComponent;
  @ViewChild('subaff') subaff?: SubaffComponent;

  private cache?: { key: string, affiliations: PrimaryAffiliation[] };

  constructor(private readonly rules: RulesService, private readonly ref: ChangeDetectorRef) {}

  get affiliations(): PrimaryAffiliation[] {
    const year = this.currentYear;
    const key = JSON.stringify([year, this.excludedAffiliations]);
    if (this.cache?.key !== key) {
      this.cache = {
        key,
        affiliations: year === undefined ? [] : this.rules.affiliations(year)
          .filter(affiliation => !this.excludedAffiliations.includes(affiliation.Id))
      };
    }
    return this.cache.affiliations;
  }

  /** The same object while the choice stays the same, so bindings to it don't change on every check. */
  get currentAffiliation(): Affiliation | undefined {
    const affiliation = this.aff?.currentAffiliation;
    if (!affiliation) return this.choice = undefined;
    const subaffiliation = this.subaff?.currentSubaffiliation;
    if (this.choice?.primary !== affiliation || this.choice.subaffiliation !== subaffiliation) {
      this.choice = { primary: affiliation, subaffiliation };
    }
    return this.choice;
  }
  private choice?: Affiliation;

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
    return [this.aff?.affiliationReq, this.subaff?.subaffiliationReq].flatMap(req => req ? [req] : []);
  }

  snapshot(): SavedAffiliation {
    const affiliation = this.aff?.currentAffiliation?.Id;
    const subaffiliation = this.subaff?.currentSubaffiliation?.Id;
    return {
      ...(affiliation ? { affiliation } : {}),
      ...(subaffiliation ? { subaffiliation } : {}),
      experience: this.aff?.exp?.snapshot() ?? EMPTY_EXPERIENCE,
      subaffiliationExperience: this.subaff?.exp?.snapshot() ?? EMPTY_EXPERIENCE
    };
  }

  /** Chooses the saved affiliation and subaffiliation again, if they are still offered. */
  restore(saved: SavedAffiliation, report: Report): void {
    if (!saved.affiliation || !this.aff) return;
    const index = this.affiliations.findIndex(affiliation => affiliation.Id === saved.affiliation);
    if (index < 0) {
      report(`the affiliation '${saved.affiliation}' isn't offered in ${this.currentYear}`);
      return;
    }
    this.aff.currentAffiliationIndex = index;
    this.onAffiliationChanged();
    this.aff.exp?.restore(saved.experience, report);
    if (!saved.subaffiliation || !this.subaff) return this.checkForComplete();
    const subindex = this.subaff.subaffiliations.findIndex(subaffiliation => subaffiliation.Id === saved.subaffiliation);
    if (subindex < 0) {
      report(`the subaffiliation '${saved.subaffiliation}' isn't offered`);
      return this.checkForComplete();
    }
    this.subaff.currentSubaffiliationIndex = subindex;
    this.onSubaffiliationChanged();
    this.subaff.exp?.restore(saved.subaffiliationExperience, report);
    this.checkForComplete();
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
