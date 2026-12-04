import { AfterViewInit, ChangeDetectorRef, Component, ViewChild, EventEmitter, Input, OnDestroy, Output, QueryList, ViewChildren, ChangeDetectionStrategy } from '@angular/core';
import { Experience, Stat, Statistic, Trait } from '../common';
import { OrExpComponent } from '../or-exp/or-exp.component';
import { StarExpComponent } from '../star-exp/star-exp.component';
import { startWith, Subscription } from 'rxjs';
import { PickExpComponent } from '../pick-exp/pick-exp.component';
import { SetExpComponent } from '../set-exp/set-exp.component';
import { ExperienceContext, resolveConditionalExperience } from '../reqs/requirements';
import { resolveAffExperiencePlaceholder } from '../aff-placeholder';

@Component({
    selector: 'app-exp',
    templateUrl: './exp.component.html',
    styleUrls: ['./exp.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class ExpComponent implements AfterViewInit, OnDestroy {
  @Input({ required: true }) values!: Experience[];
  @Input() context?: ExperienceContext;
  @Input({ required: false}) flexible!: { Quantity: number, Options: Stat[] };
  @ViewChildren(OrExpComponent) orChoices!: QueryList<OrExpComponent>;
  @ViewChildren(StarExpComponent) starChoices!: QueryList<StarExpComponent>;
  @ViewChildren(PickExpComponent) pickChoices!: QueryList<PickExpComponent>;
  @ViewChildren(SetExpComponent) setChoices!: QueryList<PickExpComponent>;
  @ViewChild(SetExpComponent) setFlex!: PickExpComponent;
  @Output() choice = new EventEmitter<Record<'add',Experience[]> & Record<'remove', Experience[]>>();
  @Output() completed = new EventEmitter<never>();

  get includesFlexibleExperience(): boolean {
    if (!this.flexible) return false;
    if (this.flexible.Quantity < 1) return false;
    return this.flexible.Options.length > 0;
  }

  get isComplete(): boolean {
    const includesFlexible = this.includesFlexibleExperience
      ? [this.setFlex]
      : [];
    const toCheck = [
      ...(this.orChoices ?? []), 
      ...(this.starChoices ?? []),
      ...(this.pickChoices ?? []),
      ...(this.setChoices ?? []),
      ...includesFlexible];
    return toCheck.map(choice => choice.isComplete).reduce((a, b) => a && b, true);
  }

  get experience(): Experience[] {
    return [
      ...this.values.flatMap(value => {
        const exp = this.resolveExperience(value);
        return exp && this.isStd(exp) ? [exp] : [];
      }),
      // if we try to access these values at the wrong time then or and star might not be initialized yet
      ...[
        ...(this.orChoices ?? []), 
        ...(this.starChoices ?? []),
        ...(this.pickChoices ?? []),
        ...(this.setChoices ?? [])
      ]
        //we will filter out incomplete choices as that will ensure all remaining have a defined experience property
        .flatMap(choice => choice.experience!)
        .filter(exp => !!exp)
    ]
  }

  private subscriptions: Subscription[] = [];
  private orSubs: Subscription[] = [];
  private starSubs: Subscription[] = [];
  private pickSubs: Subscription[] = [];
  private setSubs: Subscription[] = [];

  constructor(private ref: ChangeDetectorRef) {

  }

  ngAfterViewInit(): void {
    this.subscriptions.push(this.orChoices.changes.pipe(startWith(this.orChoices)).subscribe((choice: QueryList<OrExpComponent>) => {
      [...this.orSubs].forEach(_ => {
        this.orSubs.shift()?.unsubscribe();
      });
      choice.forEach(or => {
        this.orSubs.push(or.choice.subscribe(change => {
          this.sendUpdate(change);
        }));
      });
    }));
    this.subscriptions.push(this.starChoices.changes.pipe(startWith(this.starChoices)).subscribe((choice: QueryList<StarExpComponent>) => {
      [...this.starSubs].forEach(_ => {
        this.starSubs.shift()?.unsubscribe();
      });
      choice.forEach(star => {
        this.starSubs.push(star.choice.subscribe(change => {
          this.sendUpdate(change);
        }));
      });
    }));
    this.subscriptions.push(this.pickChoices.changes.pipe(startWith(this.pickChoices)).subscribe((choice: QueryList<PickExpComponent>) => {
      [...this.pickSubs].forEach(_ => {
        this.pickSubs.shift()?.unsubscribe();
      });
      choice.forEach(pick => {
        this.pickSubs.push(pick.choice.subscribe(change => {
          this.sendUpdate(change);
        }));
      });
      choice.forEach(pick => {
        this.pickSubs.push(pick.completed.subscribe(() => {
          if (this.isComplete) this.completed.emit();

          this.ref.detectChanges();
          this.ref.markForCheck();
        }));
      });
    }));
    this.subscriptions.push(this.setChoices.changes.pipe(startWith(this.setChoices)).subscribe((choice: QueryList<SetExpComponent>) => {
      [...this.setSubs].forEach(_ => {
        this.setSubs.shift()?.unsubscribe();
      });
      choice.forEach(set => {
        this.setSubs.push(set.choice.subscribe(change => {
          this.sendUpdate(change);
        }));
      });
    }));
  }

  private sendUpdate(change: Record<'add',Experience[]> & Record<'remove', Experience[]>) {
    this.choice.emit(change);
    if (this.isComplete) this.completed.emit();

    this.ref.detectChanges();
    this.ref.markForCheck();
  }

  ngOnDestroy(): void {
    [...this.subscriptions, ...this.orSubs, ...this.starSubs, ...this.pickSubs, ...this.setSubs].forEach(sub => sub.unsubscribe());
  }

  isOr(exp: Experience): Stat[] | undefined {
    return 'Or' in exp ? exp.Or : undefined;
  }

  isPick(exp: Experience): { Count: number, Options: Stat[], Quantity: number } | undefined {
    return 'Pick' in exp ? { ...exp.Pick, Quantity: exp.Quantity } : undefined;
  }

  isSet(exp: Experience): { Options: ((Stat & Partial<Record<'Limit', number>>))[], Quantity: number } | undefined {
    return 'Set' in exp ? { ...exp.Set, Quantity: exp.Quantity } : undefined;
  }

  isStar(exp: Experience): Stat | undefined {
    if ('Or' in exp) return undefined;//TODO figure out if this case is correct
    if ('Pick' in exp) return undefined;//TODO figure out if this case is correct
    if ('Set' in exp) return undefined;
    if ('If' in exp) return undefined;
    switch(exp.Kind) {
      case Statistic.Attribute:
        return undefined;//TODO figure out if this case is correct or even possible
      case Statistic.Skill:
        if ('Subskill' in exp && (exp.Subskill === '*' || exp.Subskill instanceof RegExp)) return {...exp};
        if ('Speciality' in exp && exp.Speciality === '*') return {...exp};
        return undefined;
      case Statistic.Trait:
        switch(exp.Trait) {
          case Trait.Compulsion:
            if ('Trigger' in exp && exp.Trigger === '*') return {...exp};
            else return undefined;
          default:
            return undefined;
        }
      default:
        return undefined;
    }
  }

  resolveExperience(experience: Experience): Experience | undefined {
    const subskill = this.context?.affiliationSubskill;
    const award = subskill === undefined
      ? experience
      : resolveAffExperiencePlaceholder(experience, subskill);
    return resolveConditionalExperience(award, this.context);
  }

  isStd(exp: Experience): boolean {
    return !('If' in exp || this.isOr(exp) || this.isStar(exp) || this.isPick(exp) || this.isSet(exp));
  }
}
