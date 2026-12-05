import { Injectable } from '@angular/core';
import { TagRegistry } from './tags';

/** The app-wide tag registry. Rule data registers its tag definitions and exclusive groups here. */
@Injectable({
  providedIn: 'root'
})
export class TagRegistryService {
  readonly registry = new TagRegistry();
}
