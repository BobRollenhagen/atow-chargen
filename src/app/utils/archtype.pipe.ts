import { Pipe, PipeTransform } from '@angular/core';
import { RulesService } from '../rules-engine/rules.service';

@Pipe({
  name: 'archtype',
  standalone: false
})
export class ArchtypePipe implements PipeTransform {
  constructor(private readonly rules: RulesService) {}

  transform(value: string): string {
    return this.rules.archetypeLabel(value);
  }
}
