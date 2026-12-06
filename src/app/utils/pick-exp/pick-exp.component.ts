import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, Input, Output, QueryList, ViewChildren } from '@angular/core';
import { Award, AwardChange, StatOption, openParams } from '../../rules-engine/experience';
import { RulesService } from '../../rules-engine/rules.service';
import { Report, SavedPick } from '../../character/saved';
import { OrExpComponent } from '../or-exp/or-exp.component';
import { StatChoiceComponent } from '../stat-choice/stat-choice.component';

/**
 * `count` stats out of a list, each worth `quantity` XP. An option can be
 * picked as many times as the list holds it.
 */
@Component({
  selector: 'app-pick-exp',
  templateUrl: './pick-exp.component.html',
  styleUrls: ['./pick-exp.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class PickExpComponent {
  @Input({ required: true }) count!: number;
  @Input({ required: true }) quantity!: number;
  @Input() enlist = true;
  @Input() showQuantity = true;
  @Input() disabledOptionIndexes: readonly number[] = [];

  @Output() choice = new EventEmitter<AwardChange>();
  @Output() completed = new EventEmitter<void>();
  /** The option picked for each pick, or -1. */
  @Output() picked = new EventEmitter<number[]>();

  @ViewChildren(OrExpComponent) pickers!: QueryList<OrExpComponent>;
  @ViewChildren(StatChoiceComponent) freeform!: QueryList<StatChoiceComponent>;

  /** The option picked for each pick, or -1. */
  selections: number[] = [];
  /**
   * Every option is the same stat with free text left to fill in, so each pick
   * is just that text.
   */
  isDirectFreeformOption = false;
  private _options: readonly StatOption[] = [];
  private keys: string[] = [];

  constructor(private readonly rules: RulesService, private readonly ref: ChangeDetectorRef) {}

  @Input({ required: true })
  set options(value: readonly StatOption[]) {
    const keys = value.map(option => this.rules.catalog.key(option));
    if (JSON.stringify(keys) === JSON.stringify(this.keys)) return;
    this._options = value;
    this.keys = keys;
    const first = value[0];
    this.isDirectFreeformOption = !!first &&
      value.length >= this.count &&
      keys.every(key => key === keys[0]) &&
      openParams(this.rules.catalog, first).some(param => 'Open' in param.domain);
  }
  get options(): readonly StatOption[] {
    return this._options;
  }

  get indexes(): number[] {
    return [...Array(this.count).keys()];
  }

  get experience(): Award[] {
    const parts = this.isDirectFreeformOption ? this.freeform : this.pickers;
    return (parts?.toArray() ?? []).flatMap(part => part.experience ? [part.experience] : []);
  }

  get isComplete(): boolean {
    return this.experience.length === this.count;
  }

  /** Each pick: the option and its parameters, or for free text, just the text. */
  snapshot(): SavedPick[] {
    if (this.isDirectFreeformOption) return (this.freeform?.toArray() ?? []).map(part => ({ params: part.snapshot() }));
    return (this.pickers?.toArray() ?? []).map(part => part.snapshot());
  }

  /** Makes the saved picks again, one at a time, since each limits what the next may take. */
  restore(saved: readonly SavedPick[], report: Report): void {
    this.ref.detectChanges();
    saved.slice(0, this.count).forEach((pick, index) => {
      if (this.isDirectFreeformOption) this.freeform?.toArray()[index]?.restore(pick.params ?? {}, report);
      else this.pickers?.toArray()[index]?.restore(pick, report);
      this.ref.detectChanges();
    });
  }

  /** The options another pick has used up, so this pick can't take them. */
  disabledFor(index: number): number[] {
    const used = new Map<string, number>();
    this.selections.forEach((selected, pick) => {
      if (pick !== index && selected >= 0) used.set(this.keys[selected], (used.get(this.keys[selected]) ?? 0) + 1);
    });
    const available = (key: string) => this.keys.filter(other => other === key).length - (used.get(key) ?? 0);
    const exhausted = this.keys.flatMap((key, option) => available(key) <= 0 ? [option] : []);
    return [...new Set([...this.disabledOptionIndexes, ...exhausted])];
  }

  /** Whether a pick is complete, for marking it as still to do. */
  isIndexComplete(index: number): boolean {
    const parts = this.isDirectFreeformOption ? this.freeform : this.pickers;
    return parts?.toArray()[index]?.isComplete ?? false;
  }

  onPicked(index: number, option: number): void {
    this.selections = this.indexes.map(pick => pick === index ? option : this.selections[pick] ?? -1);
    this.picked.emit(this.selections);
  }

  onChoice(change: AwardChange): void {
    this.choice.emit(change);
    if (this.isComplete) this.completed.emit();
  }
}
