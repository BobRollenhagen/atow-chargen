import { Pipe, PipeTransform } from '@angular/core';
import { Citation } from '../rules-engine/rules-data';
import { RulesService } from '../rules-engine/rules.service';

@Pipe({
  name: 'citation',
  standalone: false
})
export class CitationPipe implements PipeTransform {
  constructor(private readonly rules: RulesService) {}

  transform(value: Citation | undefined): string {
    if (!value) return 'No Citation given!';
    return `See ${this.rules.bookLabel(value.Book)}, pg: ${value.Page}`;
  }
}
