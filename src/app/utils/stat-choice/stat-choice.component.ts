import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { ParamOption, StatRef } from '../../rules-engine/catalog';
import { Award, AwardChange, OpenParam, fillTemplate, negate, openParams, paramOptions, toAward, withParam } from '../../rules-engine/experience';
import { RulesService } from '../../rules-engine/rules.service';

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

  onText(param: OpenParam, event: Event): void {
    const text = (event.target as HTMLInputElement).value.trim();
    this.set(param, text ? fillTemplate(param, text) : undefined);
  }

  onSelect(param: OpenParam, event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.set(param, value || undefined);
  }

  private set(param: OpenParam, value: string | undefined): void {
    if (value === undefined) delete this.values[param.name];
    else this.values[param.name] = value;
    const current = this.experience;
    if (JSON.stringify(current) === JSON.stringify(this.last)) return;
    this.choice.emit({ add: current ? [current] : [], remove: this.last ? [negate(this.last)] : [] });
    this.last = current;
  }
}
