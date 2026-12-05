import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { StatRef } from '../../../../rules-engine/catalog';
import { Award, AwardChange, bindExperience, bindRequirement, experienceTotal } from '../../../../rules-engine/experience';
import { Experience, Requirement } from '../../../../rules-engine/rules-data';
import { PrimaryAffiliation } from '../../../../rules-engine/rules';
import { resolveBindings } from '../../../../rules-engine/xp';
import { ExpComponent } from '../../../../utils/exp/exp.component';

@Component({
  selector: 'app-stage0-aff',
  templateUrl: './aff.component.html',
  styleUrls: ['./aff.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class AffComponent {
  @Input({ required: true }) affiliations!: PrimaryAffiliation[];
  @Output() affiliationChanged = new EventEmitter<PrimaryAffiliation | undefined>();
  @Output() choice = new EventEmitter<AwardChange>();

  @ViewChild('exp') exp?: ExpComponent;

  currentAffiliationIndex?: number;

  get currentAffiliation(): PrimaryAffiliation | undefined {
    return this.currentAffiliationIndex !== undefined ? this.affiliations[this.currentAffiliationIndex] : undefined;
  }

  get experience(): Award[] {
    return this.exp?.experience ?? [];
  }

  get isComplete(): boolean {
    return !!this.currentAffiliation && (this.exp?.isComplete ?? false);
  }

  /** The chosen affiliation's prerequisite, with its bindings filled. */
  get affiliationReq(): Requirement | undefined {
    const affiliation = this.currentAffiliation;
    return affiliation?.Prereq && bindRequirement(affiliation.Prereq, affiliation.Bindings ?? {});
  }

  get currentExperience(): Experience[] {
    const affiliation = this.currentAffiliation;
    return affiliation ? bindExperience(affiliation.Experience, affiliation.Bindings ?? {}) : [];
  }

  get currentFlexibleExperience(): { Quantity: number, Options: StatRef[] } | undefined {
    const affiliation = this.currentAffiliation;
    const flexible = affiliation?.FlexibleExperience;
    if (!affiliation || !flexible) return undefined;
    return { Quantity: flexible.Quantity, Options: flexible.Options.map(ref => resolveBindings(ref, affiliation.Bindings ?? {})) };
  }

  get affSubTotal(): number {
    return experienceTotal(this.currentAffiliation?.Experience ?? []);
  }

  currentAffiliationChanged(): void {
    this.affiliationChanged.emit(this.currentAffiliation);
  }
}
