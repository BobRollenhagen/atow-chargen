import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { Award, AwardChange, StatOption, negate } from '../../rules-engine/experience';
import { Report, SavedShare } from '../../character/saved';
import { clamp } from '../numbers';
import { PickExpComponent } from '../pick-exp/pick-exp.component';

/**
 * Shares `limit` XP out among stats from a list: one stat and an amount, then
 * another for what is left, and so on. An option's `Limit` caps what it takes.
 */
@Component({
  selector: 'app-set-exp',
  templateUrl: './set-exp.component.html',
  styleUrls: ['./set-exp.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class SetExpComponent implements OnInit {
  @Input({ required: true }) limit!: number;
  @Input({ required: true }) options!: readonly StatOption[];
  @Input() enlist = true;
  @Input() disabledOptionIndexes: readonly number[] = [];

  @Output() choice = new EventEmitter<AwardChange>();

  @ViewChild('picker') picker?: PickExpComponent;
  @ViewChild('counter') counter?: ElementRef<HTMLInputElement>;
  @ViewChild('recSetExp') recSetExp?: SetExpComponent;

  /** The option picked here, or -1. */
  selectedOption = -1;
  private _quantity = 0;
  private reported: Award[] = [];

  constructor(private readonly ref: ChangeDetectorRef) {}

  /** The most this entry may take: the limit, capped by the picked option's own limit. */
  get properLimit(): number {
    const cap = this.options[this.selectedOption]?.Limit;
    if (cap === undefined) return this.limit;
    return Math.sign(this.limit) > 0 ? Math.min(this.limit, cap) : Math.max(this.limit, -cap);
  }

  get min(): number {
    return Math.min(this.properLimit, Math.sign(this.properLimit));
  }

  get max(): number {
    return Math.max(this.properLimit, Math.sign(this.properLimit));
  }

  get quantity(): number {
    return this._quantity;
  }
  set quantity(value: number) {
    this._quantity = clamp(value, this.min, this.max);
  }

  get remaining(): number {
    const current = this.limit - this.quantity;
    return Math.sign(this.limit) > 0
      ? clamp(current, 0, Math.max(this.limit, Math.sign(this.limit)))
      : clamp(current, Math.min(this.limit, Math.sign(this.limit)), 0);
  }

  get total(): number {
    return this.quantity + (this.recSetExp?.total ?? 0);
  }

  /** Options the next entry can't take: those already disabled and the one picked here. */
  get nextDisabledOptions(): readonly number[] {
    const picked = this.picker?.isDirectFreeformOption
      ? this.options.findIndex((_, index) => !this.disabledOptionIndexes.includes(index))
      : this.selectedOption;
    if (picked < 0) return this.disabledOptionIndexes;
    return [...new Set([...this.disabledOptionIndexes, picked])];
  }

  get hasRemainingOptions(): boolean {
    const disabled = this.nextDisabledOptions;
    return this.options.some((_, index) => !disabled.includes(index));
  }

  get selfComplete(): boolean {
    return this.quantity >= this.min && this.quantity <= this.max && (this.picker?.isComplete ?? false);
  }

  get isComplete(): boolean {
    const rest = this.recSetExp ? this.recSetExp.isComplete : this.remaining === 0;
    return this.selfComplete && rest;
  }

  get experience(): Award[] {
    const own = (this.picker?.experience ?? []).map(award => ({ ...award, Quantity: this.quantity }));
    return [...own, ...(this.recSetExp?.experience ?? [])];
  }

  ngOnInit(): void {
    this._quantity = Math.sign(this.limit) > 0 ? this.max : this.min;
  }

  /** The stat and amount here, and the shares of what is left after. */
  snapshot(): SavedShare {
    const next = this.recSetExp?.snapshot();
    return { pick: this.picker?.snapshot()[0] ?? {}, quantity: this.quantity, ...(next ? { next } : {}) };
  }

  /** Shares the XP out as saved: this stat and amount, then the rest. */
  restore(saved: SavedShare, report: Report): void {
    this.ref.detectChanges();
    this.picker?.restore([saved.pick], report);
    this.quantity = saved.quantity;
    if (this.counter) this.counter.nativeElement.valueAsNumber = this.quantity;
    this.ref.detectChanges();
    if (saved.next) this.recSetExp?.restore(saved.next, report);
    this.onChange();
  }

  onPicked(selections: number[]): void {
    this.selectedOption = selections[0] ?? -1;
    // Keep the amount, within what the picked option may take.
    this.quantity = this._quantity;
    if (this.counter) this.counter.nativeElement.valueAsNumber = this.quantity;
    this.onChange();
  }

  quantityChanged(): void {
    const input = this.counter?.nativeElement;
    if (!input) return;
    if (isNaN(input.valueAsNumber)) {
      input.valueAsNumber = this.quantity;
      return;
    }
    this.quantity = input.valueAsNumber;
    input.valueAsNumber = this.quantity;
    this.ref.detectChanges();
    if (this.recSetExp && this.total !== this.limit) this.recSetExp.quantity += this.limit - this.total;
    this.onChange();
  }

  /** Tells listeners what changed since the last report: the XP while complete, or none. */
  onChange(): void {
    this.ref.detectChanges();
    const current = this.isComplete ? this.experience : [];
    if (JSON.stringify(current) === JSON.stringify(this.reported)) return;
    this.choice.emit({ add: current, remove: this.reported.map(negate) });
    this.reported = current;
  }
}
