import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { ReplaySubject } from 'rxjs';
import { Character } from '../../../character/character';
import { ArchetypeId, Vitals } from '../../../rules-engine/rules-data';
import { RulesService } from '../../../rules-engine/rules.service';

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
  @Output() startingYearChanged = new ReplaySubject<number>(1);
  @Output() birthYearChanged = new ReplaySubject<number>(1);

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

  get startingYear(): number {
    return Math.max(this._startingYear, this.limits.EarliestYear + this.limits.MinimumAge);
  }
  set startingYear(value: number) {
    if (value < 0) return;
    this.startingAge += value - this.startingYear;
    this._startingYear = value;
  }

  get startingAge(): number {
    return Math.max(this.limits.MinimumAge, this._startingAge);
  }
  set startingAge(value: number) {
    this._startingAge = Math.max(value, this.limits.MinimumAge);
  }

  get yearOfBirth(): number {
    return this.startingYear - this.startingAge;
  }
  set yearOfBirth(value: number) {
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

  nameChanged(event: Event): void {
    this.characterName = (event.target as HTMLInputElement).value;
    this.character.Name = this.characterName;
    this.characterChanged.emit(this.character);
  }

  ageChanged(): void {
    this.startingAge = this.startAge.nativeElement.valueAsNumber;
    this.startAge.nativeElement.valueAsNumber = this.startingAge;
    this.characterChanged.emit(this.character);
    if (!isNaN(this.yearOfBirth)) this.birthYearChanged.next(this.yearOfBirth);
    this.ref.detectChanges();
  }

  startYearChanged(): void {
    this.startingYear = this.startYear.nativeElement.valueAsNumber;
    this.startYear.nativeElement.valueAsNumber = this.startingYear;
    this.characterChanged.emit(this.character);
    if (!isNaN(this.startingYear)) this.startingYearChanged.next(this.startingYear);
    this.ref.detectChanges();
  }

  yearOfBirthChanged(): void {
    this.yearOfBirth = this.birthYear.nativeElement.valueAsNumber;
    this.birthYear.nativeElement.valueAsNumber = this.yearOfBirth;
    this.characterChanged.emit(this.character);
    if (!isNaN(this.yearOfBirth)) this.birthYearChanged.next(this.yearOfBirth);
    this.ref.detectChanges();
  }

  currentArchtypeChanged(): void {
    this.currentArchtype = this.archtypes[this.archtype.nativeElement.selectedIndex - 1];
    if (this.currentArchtype) this.archtypeChanged.emit(this.currentArchtype);
    this.characterChanged.emit(this.character);
  }
}
