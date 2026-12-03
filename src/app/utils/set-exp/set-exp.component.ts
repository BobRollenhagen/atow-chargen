import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnDestroy, OnInit, Output, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { Experience, Stat, Statistic, clamp } from '../common';
import { PickExpComponent } from '../pick-exp/pick-exp.component';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-set-exp',
    templateUrl: './set-exp.component.html',
    styleUrls: ['./set-exp.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class SetExpComponent implements OnInit, OnDestroy, AfterViewInit {
  @Input({ required: true}) limit!: Exclude<number, 0>;
  @Input({ required: true}) options!: (Stat & { Limit?: number })[];
  @Input() enlist: boolean = true;
  @Input() disabledOptionIndexes: number[] = [];

  @ViewChild('picker') picker!: PickExpComponent;
  @ViewChild('speciality') speciality!: ElementRef<HTMLInputElement>;
  @ViewChild('counter') counter!: ElementRef<HTMLInputElement>;
  private recursiveAllocation?: SetExpComponent;
  get recSetExp(): SetExpComponent | undefined {
    return this.recursiveAllocation;
  }

  @ViewChild('recSetExp') set recSetExp(allocation: SetExpComponent | undefined) {
    this.recsub?.unsubscribe();
    this.recursiveAllocation = allocation;
    this.recsub = allocation?.choice.subscribe(values => this.choice.emit(values));
  }

  @Output() choice = new EventEmitter<Record<'add',Experience[]> & Record<'remove', Experience[]>>();

  private _propertLimit?: number;
  get properLimit(): number {
    return this._propertLimit ?? this.limit;
  }

  get nextDisabledOptions(): number[] {
    const selectedIndex = this.picker?.isDirectFreeformOption
      ? this.options.findIndex((_, index) => !this.disabledOptionIndexes.includes(index))
      : (this.picker?.firstPicker?.selectedIndex ?? 0) - 1;
    if (selectedIndex < 0) return this.disabledOptionIndexes;
    return [...new Set([...this.disabledOptionIndexes, selectedIndex])];
  }

  get hasRemainingOptions(): boolean {
    const disabled = this.nextDisabledOptions;
    return this.options.some((_, index) => !disabled.includes(index));
  }

  set properLimit(value: number) {
    this._propertLimit = Math.sign(this.limit) > 0 ? Math.min(this.limit, value) : Math.max(this.limit, value);
  }

  _quantity: number = 0;
  get quantity(): number {
    return this._quantity;
  }

  set quantity(value: number) {
    this._quantity = clamp(value, this.min, this.max);
    this.ref.detectChanges();
    this.ref.markForCheck();
  }

  get min(): number {
    return Math.min(this.properLimit, Math.sign(this.properLimit));
  }

  get max(): number {
    return Math.max(this.properLimit, Math.sign(this.properLimit));
  }

  get remaining(): number {
    const current = this.limit - this.quantity;

    return Math.sign(this.limit) > 0 ? clamp(current, 0, Math.max(this.limit, Math.sign(this.limit))) : clamp(current, Math.min(this.limit, Math.sign(this.limit)), 0);
  }

  get unspent(): number {
    return this.remaining + (this.recSetExp?.unspent ?? 0);
  }

  get total(): number {
    return this.quantity + (this.recSetExp?.total ?? 0);
  }

  get subtotal(): number {
    return !!this.recSetExp ? this.total - this.quantity : 0;
  }

  get selfComplete(): boolean {
    const validQuantity = this.quantity >= this.min && this.max >= this.quantity;
    const pickerComplete = (this.picker?.isComplete ?? false);
    return validQuantity && pickerComplete
  }

  get isComplete(): boolean {
    const recursiveComplete = ((!!this.recSetExp) ? (this.recSetExp?.isComplete!) : (this.remaining === 0));
    return this.selfComplete && recursiveComplete;
  }

  get experience(): Experience[] {
    return [...this.picker.experience.map(exp => {
      const skill = this.isSkill(exp);
      const speciality = this.speciality?.nativeElement.value
      if(skill && speciality !== undefined) return this.handleSpeciality(skill, speciality);
      else return exp;
    }), ...(this.recSetExp?.experience ?? [])];
  }

  private subscriptions: Subscription[] = [];
  private recsub: Subscription | undefined;
  constructor(private ref: ChangeDetectorRef) {

  }

  ngOnInit(): void {
    this.quantity = Math.sign(this.properLimit) > 0 ? this.max : this.min;
  }

  ngAfterViewInit(): void {
    this.subscriptions.push(
      this.picker.choice.subscribe(changes => {
        const limit = this.hasLimit(changes.add[0])?.Limit;
        if (limit !== undefined || this.properLimit !== this.limit) {
          this.properLimit = limit ?? this.limit;
          this.quantityChanged();
        } else {
          this.onChange();
        }
      }),
      this.picker.completed.subscribe(() => {
        this.ref.detectChanges();
        this.ref.markForCheck();
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.recsub?.unsubscribe();
  }

  quantityChanged(_?:Event){
    if(isNaN(this.counter.nativeElement.valueAsNumber)) {
      this.ref.markForCheck();
      this.counter.nativeElement.valueAsNumber = this.quantity;
      this.ref.detectChanges();
      return;
    }
    this.ref.markForCheck();
    const clamped = clamp(this.counter.nativeElement.valueAsNumber, this.min, this.max);
    this.counter.nativeElement.valueAsNumber = clamped;
    this.quantity = clamped;

  
    if(this.total !== this.limit) {
      const diff = this.limit - this.total;
      if(this.recSetExp) {
        this.recSetExp.quantity += diff
      }
    }
    this.ref.detectChanges();

    this.onChange();
  }

  private previous: Experience[] = [];
  onChange() {
    this.ref.detectChanges();
    if(this.isComplete) this.choice.emit({
      add: this.experience,
      remove: this.previous
    });

    this.previous = this.experience.map(exp => { return { ...exp, Quantity: -exp.Quantity }})
    this.ref.markForCheck();
  }

  isSkill(exp: Experience): (Experience & { Kind: Statistic.Skill }) | undefined {
    if('Kind' in exp && exp.Kind === Statistic.Skill) return exp;
    return undefined;
  }

  hasLimit(stat: (Experience & { Limit?: number }) | undefined): (Experience & Record<'Limit', number>) | undefined {
    return stat?.Limit !== undefined ? { ...stat, Limit: stat.Limit } : undefined
  }

  handleSpeciality(skill: (Experience & { Kind: Statistic.Skill }), speciality:string ): (Experience & { Kind: Statistic.Skill }) {
    if('Speciality' in skill) {
      if(speciality.length > 0) {
        skill.Speciality = speciality;
      } else {
        delete skill.Speciality;
      }
    } else {
      if(speciality.length > 0) {
        Object.assign(skill, { Speciality:speciality });
      } else {
        //If the Speciality property is missing and we dont have an input value just return as there is nothing to do.
      }
    }
    return skill;
  }

  specialityBlur(_:Event) {
    const speciality = this.speciality.nativeElement.value;
    const skill = this.isSkill(this.experience[0])!;

    this.handleSpeciality(skill, speciality);

    this.onChange();
  }
}
