import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { StatRef } from '../../../rules-engine/catalog';
import { Award } from '../../../rules-engine/experience';
import { ArchetypeId, Requirement } from '../../../rules-engine/rules-data';
import { RulesService } from '../../../rules-engine/rules.service';
import { resolveBindings } from '../../../rules-engine/xp';
import { Year } from '../../../rules-engine/year';
import { OrExpComponent } from '../../../utils/or-exp/or-exp.component';
import { Affiliation, affiliationTags } from '../affiliation';
import { NewaffComponent } from '../newaff/newaff.component';
import { stageTitle } from '../stage';
import { DefaultExpComponent } from './default-exp/default-exp.component';
import { EMPTY_EXPERIENCE, Report, SavedStage0 } from '../../../character/saved';

/** Stage 0: the experience every character starts with, an affiliation, and a language of it. */
@Component({
  selector: 'app-stage0',
  templateUrl: './stage0.component.html',
  styleUrls: ['./stage0.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class Stage0Component {
  @Input({ required: true }) startingYear!: Year;
  /** Not a requirement yet; it will drive suggestions. */
  @Input() archtype?: ArchetypeId;

  @Output() complete = new EventEmitter<Award[]>();
  @Output() changed = new EventEmitter<void>();

  @ViewChild('default') default?: DefaultExpComponent;
  @ViewChild('aff') aff?: NewaffComponent;
  @ViewChild('langsel') langsel?: OrExpComponent;

  hasHideButton = false;
  visible = true;

  constructor(private readonly rules: RulesService, private readonly ref: ChangeDetectorRef) {}

  /** "Stage 0 - Title", with the title from the rule files. */
  get title(): string {
    return stageTitle(0, this.rules.stageText(0));
  }

  get languageExperienceQuantity(): number {
    return this.rules.affiliationLanguageXp;
  }

  get currentAffiliation(): Affiliation | undefined {
    return this.aff?.currentAffiliation;
  }

  get grantedTags() {
    return affiliationTags(this.currentAffiliation);
  }

  /** The languages the affiliation offers, with its bindings filled. */
  get languages(): StatRef[] {
    const affiliation = this.currentAffiliation?.primary;
    if (!affiliation) return [];
    return [affiliation.PrimaryLanguage, ...(affiliation.SecondaryLanguages ?? [])]
      .flatMap(language => language ? [resolveBindings(language, this.aff?.bindings ?? {})] : []);
  }

  get language(): Award | undefined {
    return this.langsel?.experience;
  }

  get isComplete(): boolean {
    return !!this.language && (this.aff?.isComplete ?? false);
  }

  get experience(): Award[] {
    return [...(this.language ? [this.language] : []), ...(this.default?.defaultExperience ?? [])];
  }

  get affiliationExperience(): Award[] {
    return this.aff?.experience ?? [];
  }

  get reqs(): Requirement[] {
    return [];
  }

  get affReqs(): Requirement[] {
    return this.aff?.reqs ?? [];
  }

  snapshot(): SavedStage0 {
    return {
      affiliation: this.aff?.snapshot() ?? { experience: EMPTY_EXPERIENCE, subaffiliationExperience: EMPTY_EXPERIENCE },
      language: this.langsel?.snapshot() ?? {}
    };
  }

  restore(saved: SavedStage0, report: Report): void {
    this.aff?.restore(saved.affiliation, report);
    this.ref.detectChanges();
    this.langsel?.restore(saved.language, report);
    this.checkForComplete();
  }

  checkForComplete(): void {
    this.ref.detectChanges();
    if (this.isComplete) {
      this.complete.emit(this.experience);
      this.hasHideButton = true;
    } else {
      this.hasHideButton = false;
      this.changed.emit();
    }
  }

  toggleVisibility(visible: boolean): void {
    this.visible = visible;
  }
}
