import { Pipe, PipeTransform } from '@angular/core';
import { Award } from '../rules-engine/experience';
import { RulesService } from '../rules-engine/rules.service';

/** An award as `Label +20 EXP`, or just its label or amount. */
@Pipe({
  name: 'exp',
  standalone: false
})
export class ExpPipe implements PipeTransform {
  constructor(private readonly rules: RulesService) {}

  transform(value: Award | undefined, part?: 'label' | 'amount'): string {
    if (!value) return '';
    const label = this.rules.catalog.label(value);
    const amount = `${value.Quantity > 0 ? '+' : ''}${value.Quantity} EXP`;
    if (part === 'label') return label.replace(/\//g, '/​');
    if (part === 'amount') return amount;
    return `${label} ${amount}`;
  }
}
