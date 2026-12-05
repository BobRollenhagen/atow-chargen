import { Pipe, PipeTransform } from '@angular/core';
import { StatRef } from '../rules-engine/catalog';
import { RulesService } from '../rules-engine/rules.service';

/**
 * A stat's label from the catalog, such as `Craft/Wood`. With 'name' only
 * the stat's own name; with 'params' only what follows it.
 */
@Pipe({
  name: 'stat',
  standalone: false
})
export class StatPipe implements PipeTransform {
  constructor(private readonly rules: RulesService) {}

  transform(value: StatRef | undefined, part?: 'name' | 'params'): string {
    if (!value) return '';
    const name = this.rules.catalog.stat(value.Stat)?.Label ?? value.Stat;
    if (part === 'name') return name;
    const label = this.rules.catalog.label(value);
    if (part === 'params') return label.startsWith(name) ? label.slice(name.length).replace(/^\//, '').trim() : label;
    return label;
  }
}
