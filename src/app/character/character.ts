import { Subject } from 'rxjs';
import { Award } from '../rules-engine/experience';

export class Character {
  public Name = '';
  public Experience: Subject<Award> = new Subject();

  constructor(_args: Load | Create) {}
}

type Create = {
  Option: Option.Create,
  Rules?: {}
};

type Load = {
  Option: Option.Load,
  File: string
};

export enum Option {
  Create, Load
}
