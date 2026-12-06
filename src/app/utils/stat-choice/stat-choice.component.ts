import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { ParamOption, StatRef } from '../../rules-engine/catalog';
import { Award, AwardChange, OpenParam, fillTemplate, negate, openParams, paramOptions, toAward, withParam } from '../../rules-engine/experience';
import { RulesService } from '../../rules-engine/rules.service';
import { Report, SavedParams } from '../../character/saved';

/**
 * Fills in the parameters of a stat that are left to the player: a list to
 * pick from, or free text, by each parameter's domain in the catalog.
 */
@Component({
  selector: 'app-stat-choice',
  templateUrl: './stat-choice.component.html',
  styleUrls: ['./stat-choice.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class StatChoiceComponent {
  @Input({ required: true }) quantity!: number;
  @Input() showLabel = true;
  @Input() showQuantity = true;
  @Input() assignedIndex?: number;

  @Output() choice = new EventEmitter<AwardChange>();

  params: OpenParam[] = [];
  private _ref!: StatRef;
  private values: Record<string, string> = {};
  private last?: Award;

  constructor(private readonly rules: RulesService) {}

  @Input({ required: true })
  set ref(value: StatRef) {
    if (this._ref && this.rules.catalog.key(this._ref) === this.rules.catalog.key(value)) return;
    this._ref = value;
    this.params = openParams(this.rules.catalog, value);
    this.values = {};
  }
  get ref(): StatRef {
    return this._ref;
  }

  get quantityLabel(): string {
    return this.quantity > 0 ? `+${this.quantity}` : `${this.quantity}`;
  }

  /** The stat with every value filled in so far. */
  get filled(): StatRef {
    return this.params.reduce((ref, param) => {
      const value = this.values[param.name];
      return value === undefined ? ref : withParam(ref, param.name, value);
    }, this.ref);
  }

  get experience(): Award | undefined {
    // A parent's bindings can ask before this component's inputs are set.
    if (!this._ref) return undefined;
    return toAward(this.rules.catalog, this.filled, this.quantity);
  }

  get isComplete(): boolean {
    return !!this.experience;
  }

  options(param: OpenParam): ParamOption[] | undefined {
    return paramOptions(this.rules.catalog, param.domain);
  }

  inputId(param: OpenParam): string {
    return this.assignedIndex === undefined ? param.name : `${param.name}-${this.assignedIndex}`;
  }

  placeholder(param: OpenParam): string {
    return param.template
      ? param.template.replace('{}', '…')
      : `fill in ${param.domain.Label?.toLowerCase() ?? param.name}...`;
  }

  value(param: OpenParam): string {
    return this.values[param.name] ?? '';
  }

  onText(param: OpenParam, input: HTMLInputElement): void {
    const text = input.value.trim();
    this.set(param, text ? fillTemplate(param, text) : undefined);
  }

  onSelect(param: OpenParam, select: HTMLSelectElement): void {
    const value = select.value;
    this.set(param, value || undefined);
  }

  /** The values filled in, by parameter name. */
  snapshot(): SavedParams {
    return { ...this.values };
  }

  /** Fills in saved values; one a list no longer offers is reported and left empty. */
  restore(saved: SavedParams, report: Report): void {
    for (const param of this.params) {
      const value = saved[param.name];
      if (value === undefined) continue;
      const list = this.options(param);
      if (list && !list.some(option => option.Id === value)) report(`'${value}' is no longer offered for ${param.domain.Label ?? param.name}`);
      else this.values[param.name] = value;
    }
    this.notify();
  }

  private set(param: OpenParam, value: string | undefined): void {
    if (value === undefined) delete this.values[param.name];
    else this.values[param.name] = value;
    this.notify();
  }

  /** Tells listeners what changed since the last time. */
  private notify(): void {
    const current = this.experience;
    if (JSON.stringify(current) === JSON.stringify(this.last)) return;
    this.choice.emit({ add: current ? [current] : [], remove: this.last ? [negate(this.last)] : [] });
    this.last = current;
  }
}
