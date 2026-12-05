import { Provider } from '@angular/core';
import { CatalogData } from '../catalog';
import { RulesFiles } from '../rules-data';
import { Rules } from '../rules';
import { RulesService } from '../rules.service';
import { Year, toYear } from '../year';

/** A small, setting-free catalog for specs. */
export const testCatalog: CatalogData = {
  Kinds: [
    { Id: 'attribute', Label: 'Attribute', Progression: { PerLevel: 100 } },
    { Id: 'skill', Label: 'Skill', Progression: { Thresholds: [20, 30, 50, 80] },
      Params: { speciality: { Label: 'Speciality', Open: true, Prefix: ' (', Suffix: ')' } } },
    { Id: 'trait', Label: 'Trait', Progression: { PerLevel: 100 } }
  ],
  Stats: [
    { Id: 'attribute:might', Label: 'Might' },
    { Id: 'attribute:wit', Label: 'Wit' },
    { Id: 'skill:craft', Label: 'Craft', Params: { subskill: { Label: 'Sub-skill', Required: true,
      Options: [{ Id: 'wood', Label: 'Wood' }, { Id: 'metal', Label: 'Metal' }] } } },
    { Id: 'skill:lore', Label: 'Lore', Params: { subskill: { Label: 'Sub-skill', Required: true, Open: true } } },
    { Id: 'skill:running', Label: 'Running' },
    { Id: 'trait:fortune', Label: 'Fortune' },
    { Id: 'trait:knack', Label: 'Knack', Params: { skill: { Label: 'Skill', Required: true, Ref: 'skill' } } },
    { Id: 'trait:vow', Label: 'Vow', Params: { trigger: { Label: 'Trigger', Required: true, Open: true } } },
    { Id: 'trait:rival', Label: 'Rival', Params: { identity: { Label: 'Identity', Open: true, Hidden: true } } }
  ],
  Bindings: [{ Id: 'home', Label: 'Home' }]
};

/** A minimal, setting-free set of rule files around testCatalog. */
export const testRulesFiles: RulesFiles = {
  catalog: testCatalog,
  books: { Books: [{ Id: 'book:core', Label: 'Core' }] },
  archetypes: { Archetypes: [{ Id: 'archetype:hero', Label: 'Hero' }] },
  tags: {
    Tags: [{ Id: 'origin:coast', Label: 'Coast' }, { Id: 'origin:hills', Label: 'Hills' }],
    Exclusive: [{ Name: 'Origin', Tags: ['origin:coast', 'origin:hills'] }]
  },
  affiliations: { Affiliations: [], Subaffiliations: [], Language: { Quantity: 20 }, Change: {
    Citation: { Book: 'book:core', Page: 2 },
    Experience: { '1': { Held: 0, New: 1 }, '2': { Held: 0.5, New: 0.5 } }
  } },
  modules: { Modules: [] },
  fields: { Fields: [] },
  schools: {
    Citation: { Book: 'book:core', Page: 3 },
    FieldSkillXp: 30,
    MaxFields: 3,
    Levels: [{ Id: 'basic', Label: 'Basic', First: true }, { Id: 'advanced', Label: 'Advanced' }],
    Schools: []
  },
  defaults: {
    Experience: [],
    Stages: [
      { Stage: 0, Title: 'Arrival' },
      { Stage: 1, Title: 'Small Years', Prompt: 'Pick where the character grew up.' },
      { Stage: 2, Title: 'Growing Up' },
      { Stage: 3, Title: 'Study', Prompt: 'Pick a school.' },
      { Stage: 4, Title: 'Out in the World' }
    ],
    Vitals: {
      EarliestYear: 1, LatestYear: 200, MinimumAge: 16, StartingYear: 100, StartingAge: 20,
      TargetExperience: 5000, MinimumTargetExperience: 3000
    }
  },
  lifeEvents: { Citation: { Book: 'book:core', Page: 4 }, Dice: 2, Outcomes: [], Modifiers: [] }
};

/**
 * A small invented setting on testRulesFiles, for specs that walk through
 * character creation: two realms (the northern one with a coastal region),
 * modules for stages 1, 2 and 4, a school with two levels of field, and a
 * life-event table.
 */
export const testWorld: RulesFiles = {
  ...testRulesFiles,
  catalog: {
    ...testCatalog,
    Stats: [
      ...testCatalog.Stats,
      { Id: 'skill:language', Label: 'Language', Params: { language: { Label: 'Language', Required: true, Open: true } } }
    ]
  },
  tags: {
    Tags: [
      ...testRulesFiles.tags.Tags,
      { Id: 'region:core', Label: 'Core region' },
      { Id: 'upbringing:privileged', Label: 'Privileged upbringing' },
      { Id: 'stage:1', Label: 'Stage 1' },
      { Id: 'stage:2', Label: 'Stage 2' },
      { Id: 'stage:3', Label: 'Stage 3' },
      { Id: 'stage:4', Label: 'Stage 4' },
      { Id: 'field-level:basic', Label: 'Basic field' },
      { Id: 'field-level:advanced', Label: 'Advanced field' }
    ],
    Exclusive: testRulesFiles.tags.Exclusive
  },
  affiliations: {
    ...testRulesFiles.affiliations,
    Affiliations: [
      {
        Id: 'affiliation:north',
        Timeline: [{
          From: 1,
          Add: {
            Label: 'North', Cost: 150, Tags: ['region:core'], Bindings: { home: 'north' },
            Citation: { Book: 'book:core', Page: 10 },
            PrimaryLanguage: { Stat: 'skill:language', Params: { language: 'Northern' } },
            SecondaryLanguages: [{ Stat: 'skill:language', Params: { language: 'Common' } }],
            Experience: [
              { Stat: 'attribute:might', Quantity: 100 },
              { Stat: 'skill:lore', Params: { subskill: { Bind: 'home' } }, Quantity: 20 }
            ]
          }
        }]
      },
      {
        Id: 'affiliation:south',
        Timeline: [
          {
            From: 1,
            Add: {
              Label: 'South', Cost: 100, Citation: { Book: 'book:core', Page: 11 },
              PrimaryLanguage: { Stat: 'skill:language', Params: { language: 'Southern' } },
              Prereq: { Stat: 'attribute:wit', Op: '>=', Level: 2 },
              Experience: [{ Stat: 'attribute:wit', Quantity: 50 }]
            }
          },
          { From: 150, Remove: true }
        ]
      }
    ],
    Subaffiliations: [
      {
        Id: 'subaffiliation:north-coast',
        Parent: 'affiliation:north',
        Timeline: [{
          From: 1,
          Add: {
            Label: 'Coast', Tags: ['origin:coast'], Bindings: { home: 'coast' },
            Experience: [{ Stat: 'skill:running', Quantity: 10 }]
          }
        }]
      },
      {
        Id: 'subaffiliation:north-hills',
        Parent: 'affiliation:north',
        Timeline: [{ From: 1, Add: { Label: 'Hills', Tags: ['origin:hills'], Experience: [] } }]
      }
    ]
  },
  modules: {
    Modules: [
      {
        Id: 'module-1:farm', Stage: 1,
        Timeline: [{ From: 1, Add: { Label: 'Farm', Cost: 100, Duration: 6, Experience: [{ Stat: 'attribute:might', Quantity: 50 }] } }]
      },
      {
        Id: 'module-1:manor', Stage: 1,
        Timeline: [{
          From: 1,
          Add: {
            Label: 'Manor', Cost: 150, Duration: 6, Tags: ['upbringing:privileged'], Prereq: { Tag: 'region:core' },
            Experience: [{ Stat: 'attribute:wit', Quantity: 50 }]
          }
        }]
      },
      {
        Id: 'module-1:harbour', Stage: 1,
        Timeline: [{
          From: 1,
          Add: {
            Label: 'Harbour', Cost: 100, Duration: 6, Prereq: { Tag: 'origin:coast' },
            Experience: [{ Stat: 'skill:running', Quantity: 30 }]
          }
        }]
      },
      {
        Id: 'module-2:schooling', Stage: 2,
        Timeline: [{
          From: 1,
          Add: {
            Label: 'Schooling', Cost: 100, Duration: 6,
            Experience: [{ Or: [{ Stat: 'attribute:might' }, { Stat: 'attribute:wit' }], Quantity: 25 }]
          }
        }]
      },
      {
        Id: 'module-4:job', Stage: 4,
        Timeline: [{
          From: 1,
          Add: {
            Label: 'Job', Cost: 100, Duration: 4,
            Experience: [{ Stat: 'skill:craft', Params: { subskill: 'wood' }, Quantity: 30 }]
          }
        }],
        Options: [{
          Id: 'night-shift',
          Timeline: [{ From: 1, Add: { Label: 'Night shift', DurationModifier: 1, Experience: [{ Stat: 'trait:fortune', Quantity: 10 }] } }]
        }],
        AlsoOffered: [{ Stage: 2, When: { Tag: 'upbringing:privileged' }, Duration: { UntilAge: 18 } }]
      }
    ]
  },
  fields: {
    Fields: [
      {
        Id: 'field:woodwork',
        Timeline: [{ From: 1, Add: { Label: 'Woodwork', Skills: [{ Stat: 'skill:craft', Params: { subskill: 'wood' } }, { Stat: 'skill:running' }] } }]
      },
      {
        Id: 'field:smithing',
        Timeline: [{
          From: 1,
          Add: { Label: 'Smithing', Prereq: { Tag: 'field:woodwork' }, Skills: [{ Stat: 'skill:craft', Params: { subskill: 'metal' } }] }
        }]
      }
    ]
  },
  schools: {
    ...testRulesFiles.schools,
    Schools: [{
      Id: 'school:academy',
      Timeline: [{
        From: 1,
        Add: {
          Label: 'Academy', Cost: 200,
          Experience: [{ Stat: 'attribute:wit', Quantity: 40 }],
          Levels: { basic: { Duration: 2, Fields: ['field:woodwork'] }, advanced: { Duration: 3, Fields: ['field:smithing'] } }
        }
      }]
    }]
  },
  defaults: {
    ...testRulesFiles.defaults,
    Experience: [{ Stat: 'attribute:might', Quantity: 25 }],
    Prereq: { And: [{ Stat: 'attribute:might', Op: '>=', Level: 1 }, { Stat: 'attribute:wit', Op: '>=', Level: 1 }] }
  },
  lifeEvents: {
    ...testRulesFiles.lifeEvents,
    Outcomes: [
      { Roll: 2, Label: 'Disaster', Experience: { '1': -50, '2': -50, '3': -50, '4': -100 } },
      { Roll: 7, Label: 'Quiet years', Experience: { '1': 0, '2': 0, '3': 0, '4': 0 } },
      { Roll: 12, Label: 'Windfall', Experience: { '1': 50, '2': 50, '3': 50, '4': 100 }, Restricted: { Fraction: 2, Kinds: ['skill'] } }
    ],
    Modifiers: [{
      From: 1,
      Rules: [
        { Label: 'Privileged upbringing', Value: 1, When: { Tag: 'upbringing:privileged' } },
        { Label: 'Repeated stage 4', Value: -1, When: { Tag: 'stage:4', Count: 2 } },
        { Label: 'Experienced', Value: -1, PerXp: { Minimum: 700, Over: 600, Step: 100 } }
      ]
    }]
  }
};

/** Rules over the test setting, typed as the app's service. */
export function testRules(files: RulesFiles = testWorld): RulesService {
  return new Rules(files) as RulesService;
}

/** Provides the test setting in place of the bundled rules. */
export function provideTestRules(files: RulesFiles = testWorld): Provider {
  return { provide: RulesService, useFactory: () => testRules(files) };
}

/** A year in a setting's range, for specs; throws if the value isn't one. */
export function year(value: number, files: RulesFiles = testWorld): Year {
  const { EarliestYear, LatestYear } = files.defaults.Vitals;
  const result = toYear(value, { earliest: EarliestYear, latest: LatestYear });
  if (result === undefined) throw new Error(`${value} is outside the test setting's years`);
  return result;
}
