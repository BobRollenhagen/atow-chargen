import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { StatRef } from '../../rules-engine/catalog';
import { Award, AwardChange, negate, openParams, toAward } from '../../rules-engine/experience';
import { RulesService } from '../../rules-engine/rules.service';
import { Report, SavedPick } from '../../character/saved';
import { StatChoiceComponent } from '../stat-choice/stat-choice.component';

/** One stat out of a list. A stat with parameters left to choose asks for them once picked. */
@Component({
  selector: 'app-or-exp',
  templateUrl: './or-exp.component.html',
  styleUrls: ['./or-exp.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class OrExpComponent {
  @Input({ required: true }) options!: readonly StatRef[];
  @Input({ required: true }) quantity!: number;
  @Input() showQuantity = true;
  /** Show each option's full label; otherwise only what follows the stat's name. */
  @Input() showLabel = true;
  @Input() assignedIndex?: number;
  @Input() disabledOptionIndexes: readonly number[] = [];

  /** Any change to the XP this gives. */
  @Output() choice = new EventEmitter<AwardChange>();
  /** The index of the option picked, or -1. */
  @Output() picked = new EventEmitter<number>();

  @ViewChild(StatChoiceComponent) detail?: StatChoiceComponent;

  /** 0 while nothing is picked; otherwise one more than the option's index. */
  selectedIndex = 0;
  private last?: Award;

  constructor(private readonly rules: RulesService, private readonly ref: ChangeDetectorRef) {}

  get selectedValue(): StatRef | undefined {
    return this.selectedIndex === 0 ? undefined : this.options[this.selectedIndex - 1];
  }

  /** Whether the picked option still has parameters to choose. */
  get needsDetail(): boolean {
    const selected = this.selectedValue;
    return !!selected && openParams(this.rules.catalog, selected).length > 0;
  }

  get experience(): Award | undefined {
    const selected = this.selectedValue;
    if (!selected) return undefined;
    return this.needsDetail ? this.detail?.experience : toAward(this.rules.catalog, selected, this.quantity);
  }

  get isComplete(): boolean {
    return !!this.experience;
  }

  isDisabled(index: number): boolean {
    return this.disabledOptionIndexes.includes(index);
  }

  /** The option picked, by its catalog key, and the parameters filled in after. */
  snapshot(): SavedPick {
    const selected = this.selectedValue;
    if (!selected) return {};
    return { option: this.rules.catalog.key(selected), ...(this.needsDetail && this.detail ? { params: this.detail.snapshot() } : {}) };
  }

  /** Picks a saved option again; one this list no longer offers is reported and left unpicked. */
  restore(saved: SavedPick, report: Report): void {
    if (saved.option === undefined) return;
    const index = this.options.findIndex(option => this.rules.catalog.key(option) === saved.option);
    if (index < 0 || this.isDisabled(index)) {
      report(`'${saved.option}' is no longer offered`);
      return;
    }
    this.selectedIndex = index + 1;
    this.ref.detectChanges();
    if (saved.params) this.detail?.restore(saved.params, report);
    this.picked.emit(index);
    this.update();
  }

  onOrChanged(select: HTMLSelectElement): void {
    this.selectedIndex = select.selectedIndex;
    this.picked.emit(this.selectedIndex - 1);
    this.update();
  }

  /** Tells listeners what changed since the last update. */
  update(): void {
    const current = this.experience;
    if (JSON.stringify(current) === JSON.stringify(this.last)) return;
    this.choice.emit({ add: current ? [current] : [], remove: this.last ? [negate(this.last)] : [] });
    this.last = current;
  }
}
