import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class RngService {
  /** One six-sided die. */
  Roll(): number {
    return Math.floor(Math.random() * 6) + 1;
  }
}
