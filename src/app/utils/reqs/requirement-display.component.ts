import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Requirement } from '../common';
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

  get isGroup(): boolean {
    return !!this.requirement &&
      ('And' in this.requirement || 'Or' in this.requirement || 'Not' in this.requirement);
  }

  get isStat(): boolean {
    return !!this.requirement && 'Kind' in this.requirement;
  }

  get groupLabel(): string {
    if (!this.requirement) return '';
    return requirementGroupLabel(this.requirement);
  }

  get children(): Requirement[] {
    if (!this.requirement) return [];
    if ('And' in this.requirement) return this.requirement.And;
    if ('Or' in this.requirement) return this.requirement.Or;
    if ('Not' in this.requirement) return [this.requirement.Not];
    return [];
  }
}
