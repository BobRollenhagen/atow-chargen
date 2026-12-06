import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { ReplaySubject } from 'rxjs';
import { Character } from '../../../character/character';
import { ArchetypeId, Vitals } from '../../../rules-engine/rules-data';
import { RulesService } from '../../../rules-engine/rules.service';
import { Year } from '../../../rules-engine/year';
import { Report, SavedVitals } from '../../../character/saved';

@Component({
  selector: 'app-vitals',
  templateUrl: './vitals.component.html',
  styleUrls: ['./vitals.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class VitalsComponent implements OnInit {
  @Input({ required: true }) character!: Character;
  @ViewChild('startYear') startYear!: ElementRef<HTMLInputElement>;
  @ViewChild('startAge') startAge!: ElementRef<HTMLInputElement>;
  @ViewChild('birthYear') birthYear!: ElementRef<HTMLInputElement>;
  @ViewChild('archtype') archtype!: ElementRef<HTMLSelectElement>;
  @Output() archtypeChanged = new EventEmitter<ArchetypeId>();
  @Output() characterChanged = new EventEmitter<Character>();
  @Output() startingYearChanged = new ReplaySubject<Year>(1);
  @Output() birthYearChanged = new ReplaySubject<Year>(1);

  readonly limits: Vitals;
  targetExperience: number;
  characterName = '';
  currentArchtype?: ArchetypeId;
  private _startingYear: number;
  private _startingAge: number;

  constructor(private readonly rules: RulesService, private readonly ref: ChangeDetectorRef) {
    this.limits = rules.vitals;
    this._startingYear = this.limits.StartingYear;
    this._startingAge = this.limits.StartingAge;
    this.targetExperience = this.limits.TargetExperience;
  }

  /** The year play starts: late enough for a character of the minimum age, and within the setting's years. */
  get startingYear(): Year {
    return this.rules.clampYear(Math.max(this._startingYear, this.limits.EarliestYear + this.limits.MinimumAge));
  }
  set startingYear(value: number) {
    if (!Number.isFinite(value)) return;
    const previous = this.startingYear;
    this._startingYear = value;
    this.startingAge += this.startingYear - previous;
  }

  /** At least the minimum age, and no older than the setting's earliest year allows. */
  get startingAge(): number {
    return Math.min(Math.max(this.limits.MinimumAge, this._startingAge), this.startingYear - this.limits.EarliestYear);
  }
  set startingAge(value: number) {
    if (!Number.isFinite(value)) return;
    this._startingAge = Math.max(value, this.limits.MinimumAge);
  }

  get yearOfBirth(): Year {
    return this.rules.clampYear(this.startingYear - this.startingAge);
  }
  set yearOfBirth(value: number) {
    if (!Number.isFinite(value)) return;
    this.startingAge = this.startingYear - Math.max(value, this.limits.EarliestYear);
  }

  get maxBirthYear(): number {
    return this.startingYear - this.limits.MinimumAge;
  }

  get archtypes(): ArchetypeId[] {
    return this.rules.archetypeIds;
  }

  ngOnInit(): void {
    this.startingYearChanged.next(this.startingYear);
    this.birthYearChanged.next(this.yearOfBirth);
  }

  nameChanged(input: HTMLInputElement): void {
    this.characterName = input.value;
    this.character.Name = this.characterName;
    this.characterChanged.emit(this.character);
  }

  ageChanged(): void {
    this.startingAge = this.startAge.nativeElement.valueAsNumber;
    this.startAge.nativeElement.valueAsNumber = this.startingAge;
    this.characterChanged.emit(this.character);
    this.birthYearChanged.next(this.yearOfBirth);
    this.ref.detectChanges();
  }

  startYearChanged(): void {
    this.startingYear = this.startYear.nativeElement.valueAsNumber;
    this.startYear.nativeElement.valueAsNumber = this.startingYear;
    this.characterChanged.emit(this.character);
    this.startingYearChanged.next(this.startingYear);
    this.ref.detectChanges();
  }

  snapshot(): SavedVitals {
    return {
      name: this.characterName,
      startingYear: this.startingYear,
      startingAge: this.startingAge,
      targetExperience: this.targetExperience,
      ...(this.currentArchtype ? { archetype: this.currentArchtype } : {})
    };
  }

  restore(saved: SavedVitals, report: Report): void {
    this.characterName = saved.name;
    this.character.Name = saved.name;
    this.startingYear = saved.startingYear;
    this.startingAge = saved.startingAge;
    this.targetExperience = saved.targetExperience;
    if (saved.archetype && this.archtypes.includes(saved.archetype)) this.currentArchtype = saved.archetype;
    else if (saved.archetype) report(`the archetype '${saved.archetype}' isn't offered`);
    this.startingYearChanged.next(this.startingYear);
    this.birthYearChanged.next(this.yearOfBirth);
    this.characterChanged.emit(this.character);
    this.ref.detectChanges();
  }

  yearOfBirthChanged(): void {
    this.yearOfBirth = this.birthYear.nativeElement.valueAsNumber;
    this.birthYear.nativeElement.valueAsNumber = this.yearOfBirth;
    this.characterChanged.emit(this.character);
    this.birthYearChanged.next(this.yearOfBirth);
    this.ref.detectChanges();
  }

  currentArchtypeChanged(): void {
    this.currentArchtype = this.archtypes[this.archtype.nativeElement.selectedIndex - 1];
    if (this.currentArchtype) this.archtypeChanged.emit(this.currentArchtype);
    this.characterChanged.emit(this.character);
  }
}
