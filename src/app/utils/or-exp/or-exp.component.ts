import { ChangeDetectorRef, Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { Experience, Stat } from '../common';

@Component({
    selector: 'app-or-exp',
    templateUrl: './or-exp.component.html',
    styleUrls: ['./or-exp.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class OrExpComponent  {
  @Input({ required: true }) options!: Stat[];
  @Input({ required: true }) quantity!: number;
  @Input() showQuantity: boolean = true;
  @Input() showLabel: boolean = true;
  @Input() assignedIndex?: number;
  @Input() disabledOptionIndexes: number[] = [];
  
  @Output() choice = new EventEmitter<Record<'add',Experience[]> & Record<'remove', Experience[]>>();

  get selectedIndex(): number {
    return this._currentIndex;
  }

  get selectedValue(): Stat | undefined {
    return this._currentValue;
  }

  get disabledIndexes(): boolean[] {
    return Array.from({length: this.options.length}, (_, i) => i).map(i => this.disabledOptionIndexes.includes(i));
  }

  readonly labelArgs: {
    value: string,
    index: number
  } = {
    value: '/',
    index: 1
  };

  private _currentIndex = 0;
  private _currentValue: Stat | undefined = undefined;

  constructor(private ref: ChangeDetectorRef) {
  }

  get experience(): Experience | undefined {
    return this.selectedIndex === 0 ? undefined : { ...this.options[this.selectedIndex-1], Quantity: this.quantity}
  }

  get isComplete(): boolean {
    return !!this.experience;
  }

  set selectedIndex(value: number) {
    this._currentIndex = value;
    this.ref.detectChanges();
    this.ref.markForCheck();  
  }

  set selectedValue(value: Stat | undefined) {
    this._currentValue = value;
    this.ref.detectChanges();
    this.ref.markForCheck();  
  }

  private lastIndex = 0;
  onOrChanged(e: Event) {
    const src: HTMLSelectElement = e.target as HTMLSelectElement;
    this.ref.markForCheck(); 
    this.selectedIndex = src.selectedIndex;
    this.selectedValue = this.selectedIndex === 0 ? undefined : this.options[this.selectedIndex-1];
    this.choice.emit({
      add: this.experience ? [this.experience] : [],
      remove: this.lastIndex === 0 ? [] : [{ ...this.options[this.lastIndex-1], Quantity: -this.quantity}]
    });

    this.lastIndex = this.selectedIndex;

    this.ref.detectChanges();
  }
}
