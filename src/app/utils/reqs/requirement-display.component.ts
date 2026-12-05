import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Requirement } from '../../rules-engine/rules-data';
import { requirementGroupLabel } from './requirements';

@Component({
  selector: 'app-requirement-display',
  templateUrl: './requirement-display.component.html',
  styleUrls: ['./requirement-display.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class ReqDisplayComponent {
  @Input() requirement?: Requirement;
  @Input() showHeading = true;
  @Input() compact = false;
  @Input() depth = 0;

  /** Nothing to show: no requirement, or one that asks for nothing. */
  get isEmpty(): boolean {
    return !this.requirement || ('And' in this.requirement && this.requirement.And.length === 0);
  }

  get isGroup(): boolean {
    return !!this.requirement &&
      ('And' in this.requirement || 'Or' in this.requirement || 'Not' in this.requirement);
  }

  get isAndGroup(): boolean {
    return !!this.requirement && 'And' in this.requirement;
  }

  get isStat(): boolean {
    return !!this.requirement && ('Stat' in this.requirement || 'Sum' in this.requirement);
  }

  get isConditional(): boolean {
    return !!this.requirement && 'If' in this.requirement;
  }

  get conditionalIf(): Requirement[] {
    return this.requirement && 'If' in this.requirement ? this.requirement.If : [];
  }

  get conditionalThen(): Requirement[] {
    return this.requirement && 'If' in this.requirement ? this.requirement.Then : [];
  }

  get conditionalElse(): Requirement[] {
    return this.requirement && 'If' in this.requirement ? this.requirement.Else ?? [] : [];
  }

  get topLevelRequirements(): Requirement[] {
    return this.requirement ? this.flattenAnd(this.requirement) : [];
  }

  get groupLabel(): string {
    if (!this.requirement) return '';
    return requirementGroupLabel(this.requirement);
  }

  get showGroupLabel(): boolean {
    return !!this.requirement && !('And' in this.requirement);
  }

  get children(): Requirement[] {
    if (!this.requirement) return [];
    if ('And' in this.requirement) return this.requirement.And;
    if ('Or' in this.requirement) return this.requirement.Or;
    if ('Not' in this.requirement) return [this.requirement.Not];
    return [];
  }

  isRequirementGroup(requirement: Requirement): boolean {
    return 'And' in requirement || 'Or' in requirement || 'Not' in requirement;
  }

  groupLabelFor(requirement: Requirement): string {
    return requirementGroupLabel(requirement);
  }

  groupChildren(requirement: Requirement): Requirement[] {
    if ('And' in requirement) return requirement.And;
    if ('Or' in requirement) return requirement.Or;
    if ('Not' in requirement) return [requirement.Not];
    return [];
  }

  private flattenAnd(requirement: Requirement): Requirement[] {
    return 'And' in requirement
      ? requirement.And.flatMap(child => this.flattenAnd(child))
      : [requirement];
  }
}
