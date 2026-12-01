import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { AffiliationInfo } from '../../../../affiliation/affiliation';
import { Book, Attribute, EnumMap, Experience, Requirement, Skill, Statistic, Trait } from '../../../../utils/common';

@Component({
  selector: 'app-stage0-default-reqs',
  templateUrl: './default-reqs.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class DefaultReqsComponent {
  @Input() affiliation?: Pick<AffiliationInfo, 'Name' | 'Citation'>;
  @Input() affiliationExperience: Experience[] = [];

  readonly defaultReqs: Requirement[] = EnumMap(Attribute).map(attribute => ({
    Kind: Statistic.Attribute,
    Attribute: attribute,
    Op: '>',
    Level: 0
  }));

  get reqs(): Requirement {
    const reqs = [...this.defaultReqs];
    if (this.requiresIntelligenceForNaturalAptitude) {
      reqs.push({
        Kind: Statistic.Attribute,
        Attribute: Attribute.Intelligence,
        Op: '>=',
        Level: 4
      });
    }

    return { And: reqs };
  }

  private get requiresIntelligenceForNaturalAptitude(): boolean {
    const affiliation = this.affiliation;
    if (
      affiliation?.Name !== 'Federated Suns' ||
      ![Book.ATimeOfWar, Book.FieldManual3085].includes(affiliation.Citation.Book)
    ) return false;

    return this.affiliationExperience.some(experience =>
      'Kind' in experience &&
      experience.Kind === Statistic.Trait &&
      experience.Trait === Trait.NaturalAptitude &&
      'Skill' in experience &&
      (experience.Skill === Skill.Protocol || experience.Skill === Skill.Strategy)
    );
  }
}
