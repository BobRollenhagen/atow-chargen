import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { Award, AwardChange, Bindings, bindExperience, bindRequirement, experienceTotal } from '../../../../rules-engine/experience';
import { Experience, Requirement } from '../../../../rules-engine/rules-data';
import { Subaffiliation } from '../../../../rules-engine/rules';
import { ExpComponent } from '../../../../utils/exp/exp.component';

@Component({
  selector: 'app-stage0-subaff',
  templateUrl: './subaff.component.html',
  styleUrls: ['./subaff.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class SubaffComponent {
  @Input({ required: true }) subaffiliations!: Subaffiliation[];
  /** The values the affiliation supplies to `{ Bind }` parameters. */
  @Input() bindings: Bindings = {};
  @Output() subaffiliationChanged = new EventEmitter<Subaffiliation | undefined>();
  @Output() choice = new EventEmitter<AwardChange>();

  @ViewChild('exp') exp?: ExpComponent;

  currentSubaffiliationIndex?: number;

  get currentSubaffiliation(): Subaffiliation | undefined {
    return this.currentSubaffiliationIndex !== undefined ? this.subaffiliations[this.currentSubaffiliationIndex] : undefined;
  }

  private get allBindings(): Bindings {
    return { ...this.bindings, ...(this.currentSubaffiliation?.Bindings ?? {}) };
  }

  get experience(): Award[] {
    return this.currentSubaffiliation ? this.exp?.experience ?? [] : [];
  }

  /** Complete once one is chosen and its experience is; an affiliation without any needs none. */
  get isComplete(): boolean {
    if (this.subaffiliations.length === 0) return true;
    return !!this.currentSubaffiliation && (this.exp?.isComplete ?? false);
  }

  /** The chosen subaffiliation's prerequisite, with its bindings filled. */
  get subaffiliationReq(): Requirement | undefined {
    const prereq = this.currentSubaffiliation?.Prereq;
    return prereq && bindRequirement(prereq, this.allBindings);
  }

  get currentExperience(): Experience[] {
    return bindExperience(this.currentSubaffiliation?.Experience ?? [], this.allBindings);
  }

  get subaffSubTotal(): number {
    return experienceTotal(this.currentSubaffiliation?.Experience ?? []);
  }

  currentSubaffiliationChanged(): void {
    this.subaffiliationChanged.emit(this.currentSubaffiliation);
  }
}
