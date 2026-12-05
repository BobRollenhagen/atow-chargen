import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Award, toAward } from '../../../../rules-engine/experience';
import { Citation } from '../../../../rules-engine/rules-data';
import { RulesService } from '../../../../rules-engine/rules.service';

/** The experience every character starts with. */
@Component({
  selector: 'app-stage0-default-exp',
  templateUrl: './default-exp.component.html',
  styleUrls: ['./default-exp.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class DefaultExpComponent {
  @Input() additionalExperience = 0;

  readonly defaultExperienceCitation?: Citation;
  readonly defaultExperience: Award[];

  constructor(rules: RulesService) {
    this.defaultExperienceCitation = rules.files.defaults.Citation;
    this.defaultExperience = rules.files.defaults.Experience.flatMap(entry => {
      if ('Or' in entry || 'Pick' in entry || 'Set' in entry) throw new Error('Default experience must name single stats');
      const award = toAward(rules.catalog, entry, entry.Quantity);
      if (!award) throw new Error(`Default experience '${entry.Stat}' leaves a parameter to choose`);
      return [award];
    });
  }

  get subtotal(): number {
    return this.defaultExperience.reduce((total, experience) => total + experience.Quantity, this.additionalExperience);
  }
}
