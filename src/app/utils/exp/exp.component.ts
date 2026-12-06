import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, QueryList, ViewChildren } from '@angular/core';
import { StatRef } from '../../rules-engine/catalog';
import { Award, AwardChange, StatOption, expandOptions, openParams, toAward } from '../../rules-engine/experience';
import { Experience } from '../../rules-engine/rules-data';
import { RulesService } from '../../rules-engine/rules.service';
import { Report, SavedExperience } from '../../character/saved';
import { OrExpComponent } from '../or-exp/or-exp.component';
import { PickExpComponent } from '../pick-exp/pick-exp.component';
import { SetExpComponent } from '../set-exp/set-exp.component';
import { StatChoiceComponent } from '../stat-choice/stat-choice.component';

/** How one experience entry is shown. */
type Row =
  | { kind: 'award', award: Award }
  /** A stat waiting on a binding the character's choices haven't filled; it gives no XP until they do. */
  | { kind: 'unbound', ref: StatRef, quantity: number }
  | { kind: 'choice', ref: StatRef, quantity: number }
  | { kind: 'or', options: StatRef[], quantity: number }
  | { kind: 'pick', count: number, options: StatOption[], quantity: number }
  | { kind: 'set', options: StatOption[], quantity: number };

/**
 * A list of experience entries: fixed awards, and the choices the others ask
 * of the player. Bindings and conditions are applied before the list gets here.
 */
@Component({
  selector: 'app-exp',
  templateUrl: './exp.component.html',
  styleUrls: ['./exp.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class ExpComponent {
  @Output() choice = new EventEmitter<AwardChange>();
  @Output() completed = new EventEmitter<void>();

  @ViewChildren(OrExpComponent) orChoices!: QueryList<OrExpComponent>;
  @ViewChildren(StatChoiceComponent) statChoices!: QueryList<StatChoiceComponent>;
  @ViewChildren(PickExpComponent) pickChoices!: QueryList<PickExpComponent>;
  @ViewChildren(SetExpComponent) setChoices!: QueryList<SetExpComponent>;

  rows: Row[] = [];
  flexibleOptions: StatOption[] = [];
  flexibleQuantity = 0;
  private valuesKey = '';
  private flexibleKey = '';

  constructor(private readonly rules: RulesService) {}

  @Input({ required: true })
  set values(entries: readonly Experience[]) {
    const key = JSON.stringify(entries);
    if (key === this.valuesKey) return;
    this.valuesKey = key;
    this.rows = entries.map(entry => this.row(entry));
  }

  @Input()
  set flexible(value: { Quantity: number, Options: StatRef[] } | undefined) {
    const key = JSON.stringify(value ?? null);
    if (key === this.flexibleKey) return;
    this.flexibleKey = key;
    this.flexibleQuantity = value?.Quantity ?? 0;
    this.flexibleOptions = value?.Options ?? [];
  }

  get includesFlexibleExperience(): boolean {
    return this.flexibleQuantity > 0 && this.flexibleOptions.length > 0;
  }

  /** Every widget that asks the player something. */
  private get parts(): { isComplete: boolean }[] {
    return [
      ...(this.orChoices?.toArray() ?? []),
      ...(this.statChoices?.toArray() ?? []),
      ...(this.pickChoices?.toArray() ?? []),
      ...(this.setChoices?.toArray() ?? [])
    ];
  }

  get isComplete(): boolean {
    return this.parts.every(part => part.isComplete);
  }

  get experience(): Award[] {
    return [
      ...this.rows.flatMap(row => row.kind === 'award' ? [row.award] : []),
      ...(this.orChoices?.toArray() ?? []).flatMap(or => or.experience ? [or.experience] : []),
      ...(this.statChoices?.toArray() ?? []).flatMap(choice => choice.experience ? [choice.experience] : []),
      ...(this.pickChoices?.toArray() ?? []).flatMap(pick => pick.experience),
      ...(this.setChoices?.toArray() ?? []).filter(set => set.isComplete).flatMap(set => set.experience)
    ];
  }

  /** The choices made here, by kind, in the order the list asks them. */
  snapshot(): SavedExperience {
    return {
      or: (this.orChoices?.toArray() ?? []).map(choice => choice.snapshot()),
      params: (this.statChoices?.toArray() ?? []).map(choice => choice.snapshot()),
      picks: (this.pickChoices?.toArray() ?? []).map(choice => choice.snapshot()),
      shares: (this.setChoices?.toArray() ?? []).map(choice => choice.snapshot())
    };
  }

  /** Makes the saved choices again. */
  restore(saved: SavedExperience, report: Report): void {
    const each = <T>(parts: QueryList<T> | undefined, values: readonly unknown[], restore: (part: T, index: number) => void) =>
      (parts?.toArray() ?? []).slice(0, values.length).forEach(restore);
    each(this.orChoices, saved.or, (choice, index) => choice.restore(saved.or[index], report));
    each(this.statChoices, saved.params, (choice, index) => choice.restore(saved.params[index], report));
    each(this.pickChoices, saved.picks, (choice, index) => choice.restore(saved.picks[index], report));
    each(this.setChoices, saved.shares, (choice, index) => choice.restore(saved.shares[index], report));
  }

  onChoice(change: AwardChange): void {
    this.choice.emit(change);
    if (this.isComplete) this.completed.emit();
  }

  private row(entry: Experience): Row {
    const catalog = this.rules.catalog;
    if ('Or' in entry) return { kind: 'or', options: entry.Or, quantity: entry.Quantity };
    if ('Pick' in entry) {
      return { kind: 'pick', count: entry.Pick.Count, options: expandOptions(catalog, entry.Pick.Options), quantity: entry.Quantity };
    }
    if ('Set' in entry) return { kind: 'set', options: expandOptions(catalog, entry.Set.Options), quantity: entry.Quantity };
    const { Quantity, If: _, ...ref } = entry;
    const award = toAward(catalog, ref, Quantity);
    if (award) return { kind: 'award', award };
    return openParams(catalog, ref).length
      ? { kind: 'choice', ref, quantity: Quantity }
      : { kind: 'unbound', ref, quantity: Quantity };
  }
}
