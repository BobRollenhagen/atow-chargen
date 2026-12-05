import { Injectable } from '@angular/core';
import { Rules } from './rules';
import { bundledRules } from './rules-files';

/** The app-wide rule data. */
@Injectable({
  providedIn: 'root'
})
export class RulesService extends Rules {
  constructor() {
    super(bundledRules);
  }
}
