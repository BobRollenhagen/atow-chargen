import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, Input, OnInit, Output, QueryList, ViewChildren } from '@angular/core';
import { Award, StatOption, expandOptions } from '../../../rules-engine/experience';
import { SuggestedModifier, outcomeFor, rollRange } from '../../../rules-engine/life-events';
import { Citation, LifeEventOutcome } from '../../../rules-engine/rules-data';
import { RulesService } from '../../../rules-engine/rules.service';
import { RngService } from '../../../utils/rng.service';
import { SetExpComponent } from '../../../utils/set-exp/set-exp.component';
import { Report, SavedLifeEvent } from '../../../character/saved';

/** A roll on the random life event table, and sharing out the XP it gives or takes. */
@Component({
  selector: 'app-random-life-event',
  templateUrl: './random-life-event.component.html',
  styleUrls: ['./random-life-event.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class RandomLifeEventComponent implements OnInit {
  @Input({ required: true }) stage!: number;
  @Input() suggestedModifiers: SuggestedModifier[] = [];
  @ViewChildren(SetExpComponent) setExp!: QueryList<SetExpComponent>;
  @Output() complete = new EventEmitter<Award[]>();
  @Output() changed = new EventEmitter<void>();

  currentRoll = 0;
  rerollCount = 0;
  acceptance = false;
  applySuggestedModifiers = true;
  private acceptedModifiers: SuggestedModifier[] = [];

  /** Every stat; and the stats of the kinds an outcome may restrict XP to. */
  readonly anyStats: StatOption[];
  private readonly restrictedCache = new Map<string, StatOption[]>();

  constructor(private readonly rules: RulesService, private readonly rng: RngService, private readonly ref: ChangeDetectorRef) {
    this.anyStats = expandOptions(rules.catalog, rules.catalog.allKinds.map(kind => ({ AnyOf: kind.Id })));
  }

  get citation(): Citation {
    return this.rules.files.lifeEvents.Citation;
  }

  get appliedModifiers(): SuggestedModifier[] {
    if (this.acceptance) return this.acceptedModifiers;
    return this.applySuggestedModifiers ? this.suggestedModifiers : [];
  }

  get modifierTotal(): number {
    return this.appliedModifiers.reduce((total, modifier) => total + modifier.value, 0);
  }

  get finalRoll(): number {
    const [lowest, highest] = rollRange(this.rules.files.lifeEvents.Outcomes);
    return Math.min(Math.max(this.currentRoll + this.modifierTotal, lowest), highest);
  }

  get outcome(): LifeEventOutcome {
    return outcomeFor(this.rules.files.lifeEvents.Outcomes, this.finalRoll);
  }

  /** XP the outcome gives (or takes) at this stage. */
  get stageExperience(): number {
    return this.outcome.Experience[String(this.stage)] ?? 0;
  }

  /** XP that must go to the restricted kinds: the outcome's fraction, rounded up. */
  get restrictedExperience(): number {
    const restricted = this.outcome.Restricted;
    return restricted ? Math.ceil(this.stageExperience / restricted.Fraction) : 0;
  }

  get restrictedOptions(): StatOption[] {
    const kinds = this.outcome.Restricted?.Kinds ?? [];
    const key = kinds.join(',');
    if (!this.restrictedCache.has(key)) {
      this.restrictedCache.set(key, expandOptions(this.rules.catalog, kinds.map(kind => ({ AnyOf: kind }))));
    }
    return this.restrictedCache.get(key)!;
  }

  /** The restricted kinds by name, such as `Attribute/Trait`. */
  get restrictedKinds(): string {
    return (this.outcome.Restricted?.Kinds ?? [])
      .map(kind => this.rules.catalog.allKinds.find(entry => entry.Id === kind)?.Label ?? kind)
      .join('/');
  }

  get isComplete(): boolean {
    if (!this.acceptance) return false;
    return this.stageExperience === 0 || (this.setExp?.toArray() ?? []).every(set => set.isComplete);
  }

  get experience(): Award[] {
    return (this.setExp?.toArray() ?? []).filter(set => set.isComplete).flatMap(set => set.experience);
  }

  ngOnInit(): void {
    this.currentRoll = this.roll();
  }

  reroll(): void {
    this.currentRoll = this.roll();
    this.rerollCount++;
  }

  acceptRoll(): void {
    if (!this.acceptance) this.acceptedModifiers = this.applySuggestedModifiers ? [...this.suggestedModifiers] : [];
    this.acceptance = !this.acceptance;
    this.ref.detectChanges();
    this.onChange();
  }

  onChange(): void {
    this.changed.emit();
    if (this.isComplete) this.complete.emit(this.experience);
  }

  snapshot(): SavedLifeEvent {
    return {
      roll: this.currentRoll,
      rerolls: this.rerollCount,
      applyModifiers: this.applySuggestedModifiers,
      accepted: this.acceptance,
      modifiers: this.acceptance ? this.acceptedModifiers.map(({ label, value }) => ({ label, value })) : [],
      shares: (this.setExp?.toArray() ?? []).map(set => set.snapshot())
    };
  }

  /** Takes the saved roll and the modifiers it was accepted with, instead of rolling, and shares its XP out as saved. */
  restore(saved: SavedLifeEvent, report: Report): void {
    this.currentRoll = saved.roll;
    this.rerollCount = saved.rerolls;
    this.applySuggestedModifiers = saved.applyModifiers;
    this.acceptance = saved.accepted;
    this.acceptedModifiers = saved.accepted ? saved.modifiers.map(({ label, value }) => ({ label, value })) : [];
    this.ref.detectChanges();
    if (!saved.accepted) return this.onChange();
    (this.setExp?.toArray() ?? []).forEach((set, index) => {
      const share = saved.shares[index];
      if (share) set.restore(share, report);
    });
    this.onChange();
  }

  modifierSign(value: number): string {
    return value > 0 ? '+' : '';
  }

  private roll(): number {
    let total = 0;
    for (let die = 0; die < this.rules.files.lifeEvents.Dice; die++) total += this.rng.Roll();
    return total;
  }
}
