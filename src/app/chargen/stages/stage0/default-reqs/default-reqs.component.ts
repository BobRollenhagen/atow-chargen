import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { decideConditions } from '../../../../rules-engine/evaluate';
import { Award } from '../../../../rules-engine/experience';
import { Requirement } from '../../../../rules-engine/rules-data';
import { RulesService } from '../../../../rules-engine/rules.service';
import { XpLedger } from '../../../../rules-engine/xp';

/**
 * What every character must meet, and what its affiliation adds, with any
 * condition the affiliation's own experience decides already applied.
 */
@Component({
  selector: 'app-stage0-default-reqs',
  templateUrl: './default-reqs.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class DefaultReqsComponent {
  @Input() affiliationReqs: readonly Requirement[] = [];
  @Input() affiliationExperience: readonly Award[] = [];

  constructor(private readonly rules: RulesService) {}

  get reqs(): Requirement {
    const ledger = new XpLedger(this.rules.catalog);
    this.affiliationExperience.forEach(award => ledger.add(award, award.Quantity));
    const context = { registry: this.rules.tags, tags: [], known: new Set<string>(), stats: { catalog: this.rules.catalog, totals: ledger.totals } };
    const own = this.affiliationReqs.map(req => decideConditions(req, context));
    // Show only the conditions the affiliation's experience has decided; the rest is shown with the affiliation.
    const decided = own.filter(req => !('If' in req) && !('And' in req && req.And.length === 0));
    return { And: [...(this.rules.files.defaults.Prereq ? [this.rules.files.defaults.Prereq] : []), ...decided] };
  }
}
