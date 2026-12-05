import { Injectable } from '@angular/core';
import { Acrobatics, AnimalHandling, Attribute, Book, Citation, Phenotype, Communications, Driving, EnumMap, Eternal, Experience, Gunnery, MedTech, Navigation, Piloting, Prestidigitation, Requirement, SecuritySystem, Skill, Stage, Stat, Statistic, Surgery, Tactics, Technician, Tracking, Trait, PageRange } from '../utils/common';
import { Background, BackgroundInfo, BackgroundOption } from './background';

@Injectable({
  providedIn: 'root'
})
export class BackgroundsService {
  Backgrounds: { [value in Exclude<Stage, 0 | 3>]: Background[] } = {
    1: [],
    2: [],
    4: []
  }

  constructor() { 
    // This is a bit of a beast but it builds all the possibilities for the three traits values summed to 5
    const nobilityPrereqs = [...Array(6).keys()]
      .flatMap(title => [...Array(6).keys()]
        .flatMap(wealth => [...Array(6).keys()]
          .map(property => { return { [Trait.Title]: title, [Trait.Wealth]: wealth, [Trait.Property]: property}})))
      .filter(sum => (sum[Trait.Title] + sum[Trait.Wealth] + sum[Trait.Property]) === 5)
      .map<Requirement>(total => { return { And: [
          { Kind: Statistic.Trait, Trait: Trait.Title, Op: '>=', Level: total[Trait.Title] },
          { Kind: Statistic.Trait, Trait: Trait.Wealth, Op: '>=', Level: total[Trait.Wealth] },
          { Kind: Statistic.Trait, Trait: Trait.Property, Op: '>=', Level: total[Trait.Property] }          
    ]}});
    const whiteCollarPrereqs = [...Array(4).keys()]
      .flatMap(wealth => [...Array(4).keys()]
        .map(property => { return { [Trait.Wealth]: wealth, [Trait.Property]: property}}))
      .filter(sum => (sum[Trait.Wealth] + sum[Trait.Property]) === 3)
      .map<Requirement>(total => { return { And: [
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Op: '>=', Level: total[Trait.Wealth] },
        { Kind: Statistic.Trait, Trait: Trait.Property, Op: '>=', Level: total[Trait.Property] }          
    ]}});


    const flexiXPStage2 = (quantity: number) => {
      return { Set: { Options: [
        ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att, Limit: 200 }}),
        ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait, Limit: 200 }}),
        ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill, Limit: 35 }})
      ]}, Quantity: quantity }
    }

    const bornMercenaryBratBaseReqs: Requirement[] = [
      { Affiliation: 'Independent/Mercenary' },
      { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op: '>=', Level: 4 },
      { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op: '>=', Level: 4 },
      { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 4 }
    ];
    const bornMercenaryBratEdgeReq: Requirement = {
      Kind: Statistic.Attribute, Attribute: Attribute.Edge, Op: '>=', Level: 4
    };
    const bornMercenaryBratPrereqs = (requiresEdge: boolean): Requirement => ({
      And: [
        ...bornMercenaryBratBaseReqs,
        ...(requiresEdge ? [bornMercenaryBratEdgeReq] : [])
      ]
    });
    const bornMercenaryBratExperience = (reputation: number): Experience[] => [
      { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 75 },
      { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 50 },
      { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Quantity: 100 },
      { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 25 },
      { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: -25 },
      { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 25 },
      { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: 50 },
      { Kind: Statistic.Trait, Trait: Trait.Illiterate, Quantity: -50 },
      { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: reputation },
      { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Soldier', Quantity: 10 },
      { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Military History', Quantity: 5 },
      { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 10 },
      { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 15 },
      { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 10 },
      { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 5 },
      { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 5 },
      { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '*', Quantity: 10 }
    ];
    const bornMercenaryBrat = new Background(2398, {
      Name: 'Born Mercenary Brat',
      Prereq: bornMercenaryBratPrereqs(true),
      Cost: 245,
      Experience: bornMercenaryBratExperience(-75),
      Duration: 10,
      Citation: { Book: Book.EraReport3145, Page: 192 }
    }).update(2700, {
      Prereq: bornMercenaryBratPrereqs(true),
      Cost: 220,
      Experience: bornMercenaryBratExperience(-100),
      Citation: { Book: Book.EraReport2750, Page: 158 }
    }).update(2771, {
      Prereq: bornMercenaryBratPrereqs(true),
      Cost: 245,
      Experience: bornMercenaryBratExperience(-75),
      Citation: { Book: Book.EraReport3145, Page: 192 }
    }).update(3132, {
      Prereq: bornMercenaryBratPrereqs(false),
      Cost: 270,
      Experience: bornMercenaryBratExperience(-50),
      Citation: { Book: Book.ATimeOfWar, Page: 65 }
    });

    const truebornCreche = new Background(2819, {
      Name: 'Trueborn Crèche',
      Prereq: { And: [
        { IsClanner: true },
        { Kind: Statistic.Trait, Trait: Trait.Phenotype, Op: '>', Level: 0 },
        { Kind: Statistic.Trait, Trait: Trait.Trueborn, Op: '>', Level: 0 }
      ]},
      Cost: 300,
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 100 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 125 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Quantity: 125 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 100 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: -75 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Clan Honor', Quantity: -100 },
        { Or: [Phenotype.Aerospace, Phenotype.Elemental, Phenotype.MechWarrior].map<Stat>(phenotype => ({
          Kind: Statistic.Trait,
          Trait: Trait.Phenotype,
          Phenotype: <Phenotype>phenotype
        })), Quantity: 0 },
        { Kind: Statistic.Trait, Trait: Trait.SlowLearner, Quantity: -300 },
        { Kind: Statistic.Trait, Trait: Trait.Trueborn, Quantity: 200 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Clan Remembrance', Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: 'Clan', Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.SmallArms, Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.Swimming, Quantity: 10 },
        { Pick: { Count: 5, Options: [
          ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att }}),
          ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }}),
          ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
        ]}, Quantity: 15 }
      ],
      Duration: 10,
      Citation: { Book: Book.ATimeOfWar, Page: 66 }
    });

    const fugitivesName = 'Fugitives';
    const backWoodsName = 'Back Woods';

    this.Backgrounds[1].push(
      new Background(2398, { Name: "Back Woods",
        Prereq: { And: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op:'>=', Level: 4 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op:'>=', Level: 5 }] },
        Cost: 290,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 100 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 100 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Quantity: 75 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: -25 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Fit, Quantity: 100 },
          { Kind: Statistic.Trait, Trait: Trait.Illiterate, Quantity: -75 },
          { Kind: Statistic.Trait, Trait: Trait.Toughness, Quantity: 75 },
          { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -75 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: -5 },
          { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Ground, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 5 },
          { Kind: Statistic.Skill, Skill: Skill.Running, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Tracking, Subskill: Tracking.Wilds, Quantity: 10 },
          { Pick: { Count: 2, Options: [
            ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: att }}),
            ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }})
          ] }, Quantity: 25 }
        ],
        Duration: 10,
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 65 }
      }), new Background(2398, { Name: 'Blue Collar',
        Cost: 210,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 45 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 50 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Quantity: 50 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: 25 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: -10 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: -10 },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: '*', Quantity: 10 },
          { Pick: { Count: 2, Options: [
            { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*' },
            { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*' }
          ] }, Quantity: 5 },
          { Pick: { Count: 4, Options: [
            ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att }}),
            ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }}),
            ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
          ] }, Quantity: 10 }
        ],
        Duration: 10,
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 65 }
      }), bornMercenaryBrat, new Background(2398, { Name: 'Farm',
      Cost: 275,
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 100 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 100 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Quantity: 25 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.AnimalEmpathy, Quantity: 25 },
        { Kind: Statistic.Trait, Trait: Trait.Illiterate, Quantity: -25 },
        { Kind: Statistic.Trait, Trait: Trait.Toughness, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -25 },
        { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Agriculture', Quantity: 10 },
        { Or: EnumMap(AnimalHandling).map<Stat>(sub => { return { Kind: Statistic.Skill, Skill: Skill.AnimalHandling, Subskill: sub }}), Quantity: 15 },
        { Pick: { Count: 2, Options: [
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*' },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*' }
        ] }, Quantity: 5 },
        { Pick: { Count: 4, Options: [
          ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att }}),
          ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }}),
          ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
        ] }, Quantity: 10 }
      ],
      Duration: 10,
      Citation: {
        Book: Book.ATimeOfWar,
        Page: 65,
        Notes: ['Added subskill to AnimalHandling skill.'] }
      }), new Background(2398, { Name: fugitivesName,
        Cost: 225,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 25 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Quantity: 100 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 100 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 100 },
          { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 75 },
          { Kind: Statistic.Trait, Trait: Trait.DarkSecret, Quantity: -100 },
          { Kind: Statistic.Trait, Trait: Trait.Illiterate, Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Introvert, Quantity: -100 },
          { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -100 },
          { Or: [Trait.CombatSense, Trait.GoodHearing, Trait.GoodVision, Trait.Patient, Trait.ThickSkinned, Trait.Toughness]
            .map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }}), Quantity: 100 },
          { Kind: Statistic.Skill, Skill: Skill.Acting, Quantity: 5 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 5 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Running, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Stealth, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '*', Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.ZeroGOperations, Quantity: 5 },
          { Pick: { Count: 4, Options: [
            ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att }}),
            ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }}),
            ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
          ] }, Quantity: 5 }
        ],
        Duration: 10,
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 65,
          Notes: ['Continued on page 66.'] }
      }), new Background(2398, { Name: 'Nobility',
        Prereq: { And: [
          { IsClanner: false },
          { Or: nobilityPrereqs }] },
        Cost: 215,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: -75 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: -75 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Quantity: -50 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: 100 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: 100 },
          { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: 125 },
          { Kind: Statistic.Trait, Trait: Trait.Enemy, Quantity: -200 },
          { Kind: Statistic.Trait, Trait: Trait.GlassJaw, Quantity: -100 },
          { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: 175 },
          { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 150 },
          { Kind: Statistic.Skill, Skill: Skill.Appraisal, Quantity: 5 },
          { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: '*', Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 10 },
          { Pick: { Count: 4, Options: [
            ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att }}),
            ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }}),
            ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
          ] }, Quantity: 5 }
        ],
        Duration: 10,
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 66
        }
      }), new Background(2398, { Name: 'Slave',
        Prereq: { And: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op:'>=', Level: 4 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op:'>=', Level: 4 }] },
        Cost: 45,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 100 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 75 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Quantity: 100 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: -50 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: -100 },
          { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -200 },
          { Pick: { Count: 1, Options: EnumMap(Trait)
            .filter(trait => [Trait.ExceptionalAttribute, Trait.NaturalAptitude].includes(trait))
            .map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }}),
          }, Quantity: 90 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: -5 },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: '*', Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Stealth, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 15 },
          { Or: EnumMap(Technician).map<Stat>(tech => { return { Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: tech }}), Quantity: 5 },
          { Pick: { Count: 4, Options: [
            ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att }}),
            ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }}),
          ] }, Quantity: 25 }
        ],
        Duration: 10,
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 66
        }
      }), new Background(2398, { Name: 'Street',
        Cost: 250,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 25 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: -20 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Quantity: 100 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 100 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: -25 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 100 },
          { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 75 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Paranoia', Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Enemy, Quantity: -100 },
          { Kind: Statistic.Trait, Trait: Trait.Illiterate, Quantity: -75 },
          { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -100 },
          { Kind: Statistic.Trait, Trait: Trait.Toughness, Quantity: 200 },
          { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -75 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: -5 },
          { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 5 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Stealth, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 10 },
          { Pick: { Count: 4, Options: [
            ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att }}),
            ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }}),
            ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})] }, Quantity: 10 }],
        Duration: 10,
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 66,
          Notes: ['Changed Compulsion trigger from "Paranoid" to "Paranoia"',]
        }
      }), truebornCreche, new Background(2398, { Name: 'War Orphan',
        Cost: 170,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: 50 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 100 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 100 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Traumatic Memories', Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Illiterate, Quantity: -25 },
          { Kind: Statistic.Trait, Trait: Trait.Introvert, Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.SixthSense, Quantity: 150 },
          { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -100 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: -5 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Stealth, Quantity: 5 },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 10 },
          { Pick: { Count: 3, Options: [
            ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att }}),
            ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }}),
          ] }, Quantity: 25 }
        ],
        Duration: 10,
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 66
        }
      }), new Background(2398, { Name: 'White Collar',
        Cost: 170,
        Prereq: { Or: whiteCollarPrereqs },
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: -50 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: -50 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: 75 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: -50 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: 75 },
          { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: 75 },
          { Kind: Statistic.Trait, Trait: Trait.Enemy, Quantity: -100 },
          { Kind: Statistic.Trait, Trait: Trait.ExtraIncome, Quantity: 50 },
          { Kind: Statistic.Trait, Trait: Trait.GlassJaw, Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: 50 },
          { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: '*', Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: 5 },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 10 },
          { Or: EnumMap(Technician).map<Stat>(tech => { return { Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: tech }}), Quantity: 5 },
          { Pick: { Count: 3, Options: [
            ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att }}),
            ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }}),
            ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
          ] }, Quantity: 5 }],
        Duration: 10,
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 66
        }
      })
    );
    this.Backgrounds[2].push(
      new Background(2398, { Name: 'Adolescent Warfare',
        Prereq: { And: [{ Not: { Stage: 1, Name: 'Nobility' } }, { Not: { Stage: 1, Name: 'Trueborn Crèche' } }] },
        Cost: 500,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 40 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Quantity: 40 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: -30 },
          { Kind: Statistic.Trait, Trait: Trait.CombatSense, Quantity: 80 },
          { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 30 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Paranoia', Quantity: -20 },
          { Kind: Statistic.Trait, Trait: Trait.Enemy, Quantity: -40 },
          { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -20 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: -25 },
          { Kind: Statistic.Skill, Skill: Skill.Leadership, Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General, Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: -10 },
          { Kind: Statistic.Skill, Skill: Skill.Running, Quantity: 40 },
          { Kind: Statistic.Skill, Skill: Skill.SmallArms, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Stealth, Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 45 },
          { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 45 },
          flexiXPStage2(130)],
        Duration: 6,
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 67,
          Notes: [
            'Changed Compulsion trigger from "Paranoid" to "Paranoia"',
            'Changed MedTech skill to have no Subskill to General'
          ]
        }
      }), new Background(2398, { Name: backWoodsName,
        Cost: 500,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 60 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 70 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: -20 },
          { Kind: Statistic.Trait, Trait: Trait.AnimalEmpathy, Quantity: 50 },
          { Kind: Statistic.Trait, Trait: Trait.GoodHearing, Quantity: 40 },
          { Kind: Statistic.Trait, Trait: Trait.Introvert, Quantity: -20 },
          { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -20 },
          { Kind: Statistic.Skill, Skill: Skill.Climbing, Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 45 },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: -15 },
          { Kind: Statistic.Skill, Skill: Skill.SmallArms, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Stealth, Quantity: 40 },
          { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Tracking, Subskill: Tracking.Wilds, Quantity: 30 },
          flexiXPStage2(125)
        ],
        Duration: 6, 
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 67,
          Notes: [
            'Changed MedTech skill to have no Subskill to General',
            'Changes Survival subskill from Forest to any'
          ]
        }
      }), new Background(2398, { Name: 'Farm',
        Cost: 400,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 40 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: -20 },
          { Kind: Statistic.Trait, Trait: Trait.AnimalEmpathy, Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.Administration, Quantity: 35 },
          { Or: EnumMap(AnimalHandling).map<Stat>(sub => { return { Kind: Statistic.Skill, Skill: Skill.AnimalHandling, Subskill: sub }}), Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Agriculture', Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Driving, Subskill: Driving.Ground, Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 40 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.SmallArms, Quantity: 30 },
          flexiXPStage2(115)
        ],
        Duration: 6, 
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 67,
          Notes: [
            'Added subtype to AnimalHandling skill.'
          ]
        }
      }), new Background(2398, { Name: 'High School',
        Cost: 400,
        Prereq: { And: [{ IsClanner: false }, { Kind: Statistic.Trait, Trait: Trait.Illiterate, Op: '<=', Level: 0 }]},
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: 25 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: 25 },
          { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 40 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.Swimming, Quantity: 20 },
          flexiXPStage2(185)
        ],
        Duration: 6, 
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 68,
        }
      }), new Background(2398, { Name: 'Mercenary Brat',
        Cost: 600,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 35 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 50 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: -20 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: -20 },
          { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 40 },
          { Kind: Statistic.Trait, Trait: Trait.TechEmpathy, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Soldier', Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Driving, Subskill: Driving.Ground, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '*', Quantity: 20 },
          { Or: EnumMap(Tactics).map<Stat>(sub => { return { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: sub }}), Quantity: 10 },
          { Or: EnumMap(Technician).map<Stat>(sub => { return { Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: sub }}), Quantity: 30 },
          flexiXPStage2(150)
        ],
        Duration: 6, 
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 68,
          Notes: ['Changed MedTech skill to have no Subskill to General']
        }
      }), new Background(2398, { Name: 'Military School',
        Cost: 500,
        Prereq: { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 3 },
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: 50 },
          { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 15 },
          { Kind: Statistic.Trait, Trait: Trait.Fit, Quantity: 15 },
          { Kind: Statistic.Trait, Trait: Trait.Rank, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Soldier', Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Military History', Quantity: 40 },
          { Kind: Statistic.Skill, Skill: Skill.Leadership, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.Running, Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.SmallArms, Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Strategy, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Swimming, Quantity: 30 },
          { Set: { Options: [
            ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
          ]}, Quantity: 40 }
        ],
        Duration: 6, 
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 68,
          Notes: ['Changed MedTech skill to have no Subskill to General']
        }
      }), new Background(2398, { Name: 'Preparatory School',
        Cost: 500,
        Prereq: { And: [
          { Not: { Stage: 1, Name: backWoodsName }},
          { Not: { Stage: 1, Name: fugitivesName }},
          { Kind: Statistic.Trait, Trait: Trait.Illiterate, Op: '<=', Level: 0 }
        ] },
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: 60 },
          { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 40 },
          { Kind: Statistic.Trait, Trait: Trait.ExtraIncome, Quantity: 20 },
          { Kind: Statistic.Trait, Trait: Trait.Gregarious, Quantity: 20 },

          { Kind: Statistic.Skill, Skill: Skill.Archery, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 40 },
          { Set: { Options: [
            ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att, Limit: 200 }}),
            ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait, Limit: 80 }}),
            ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill, Limit: 35 }})
          ]}, Quantity: 160 }
        ],
        Duration: 6, 
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 68,
          Notes: ['Continued on page 69', 'Changed MedTech skill to have no Subskill to General']
        }
      }), new Background(2398, { Name: 'Spacer Family',
        Cost: 490,
        Prereq: { And: [
          { Kind: Statistic.Trait, Trait: Trait.TDS, Op: '<=', Level: 0 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 4 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op: '>=', Level: 4 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op: '>=', Level: 4 },
          { Kind: Statistic.Skill, Skill: Skill.ZeroGOperations, Op: '>=', Level: 2 }
        ] },
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Quantity: 40 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Quantity: 30 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: -20 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: -20 },
          { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: 20 },
          { Kind: Statistic.Trait, Trait: Trait.GTolerance, Quantity: 40 },
          { Kind: Statistic.Trait, Trait: Trait.NaturalAptitude, Skill: Skill.ZeroGOperations, Quantity: 20 },
          { Kind: Statistic.Trait, Trait: Trait.Introvert, Quantity: -25 },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: "Ship's Crew", Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: Communications.Conventional, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: Gunnery.Spacecraft, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Space, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Spacecraft, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.SensorOperations, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: Technician.Aeronautics, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: Technician.Electronics, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.ZeroGOperations, Quantity: 15 },
          { Set: { Options: [
            ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill, Limit: 35 }})
          ]}, Quantity: 100 },
          { Set: { Options: [
            ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att, Limit: 200 }}),
            ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait, Limit: 200 }}),
            ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill, Limit: 35 }})
          ]}, Quantity: 75 }
        ],
        Duration: 6, 
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 69 }
      }), new Background(2398, { Name: 'Street',
        Cost: 400,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 20 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 40 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: -20 },
          { Kind: Statistic.Trait, Trait: Trait.CombatSense, Quantity: 15 },
          { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 20 },
          { Kind: Statistic.Trait, Trait: Trait.Enemy, Quantity: -20 },
          { Kind: Statistic.Trait, Trait: Trait.Illiterate, Quantity: -20 },
          { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -20 },
          { Kind: Statistic.Skill, Skill: Skill.Acting, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Climbing, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Disguise, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.EscapeArtist, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Interrogation, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Running, Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Scrounge, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.SmallArms, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Stealth, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 40 },
          flexiXPStage2(60)
        ],
        Duration: 6, 
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 69, 
          Notes: ['Changed MedTech skill to have no Subskill to General']
        }
      })
    );

    const clanBasicTrainingField = (quantity: number): Experience[] => [
      { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Ground, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.SmallArms, Quantity: quantity }
    ];
    const clanAerospaceWarriorField = (quantity: number): Experience[] => [
      { Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: Gunnery.Aerospace, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Space, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Aerospace, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.SensorOperations, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Space, Quantity: quantity }
    ];
    // TODO: The Freeborn Sibko entry specifies five Cavalry skills, but the Clan Cavalry field lists four.
    // Keep the four listed skills and their rebates until the missing fifth skill is resolved in the rules.
    const clanCavalryField = (quantity: number): Experience[] => [
      { Or: [
        ...EnumMap(Driving).map<Stat>(subskill => ({ Kind: Statistic.Skill, Skill: Skill.Driving, Subskill: subskill })),
        { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Aircraft }
      ], Quantity: quantity },
      { Or: [Gunnery.Ground, Gunnery.Air, Gunnery.Sea].map<Stat>(subskill => ({
        Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: subskill
      })), Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.SensorOperations, Quantity: quantity },
      { Or: [Tactics.Land, Tactics.Air].map<Stat>(subskill => ({
        Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: subskill
      })), Quantity: quantity }
    ];
    const clanElementalField = (quantity: number): Experience[] => [
      { Kind: Statistic.Skill, Skill: Skill.Climbing, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: Gunnery.Battlesuit, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Battlesuit, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.SensorOperations, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.SmallArms, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Infantry, Quantity: quantity }
    ];
    const infantryField = (quantity: number): Experience[] => [
      { Kind: Statistic.Skill, Skill: Skill.Acrobatics, Subskill: Acrobatics.FreeFall, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Artillery, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Climbing, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: Communications.Conventional, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.SupportWeapons, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Infantry, Quantity: quantity }
    ];
    const clanMechWarriorField = (quantity: number): Experience[] => [
      { Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: Gunnery.Mech, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Leadership, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Ground, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Mech, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.SensorOperations, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Land, Quantity: quantity }
    ];
    const clanProtoMechWarriorField = (quantity: number): Experience[] => [
      { Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: Gunnery.ProtoMech, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Ground, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.ProtoMech, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.SensorOperations, Quantity: quantity },
      { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Land, Quantity: quantity }
    ];
    const clanModuleCitation = (page: PageRange): Citation => ({
      Book: Book.ATimeOfWar,
      Page: page,
      Notes: ['Field XP rebates are included in flexible XP; Stage 2 does not model field prerequisites.']
    });
    const phenotypeReq = (phenotype: Phenotype): Requirement => ({
      Kind: Statistic.Trait,
      Trait: Trait.Phenotype,
      Phenotype: phenotype,
      Op: '>',
      Level: 0
    });
    const truebornProtoMechRestrictions: Requirement[] = [
      Trait.CombatParalysis,
      Trait.GlassJaw,
      Trait.LostLimb,
      Trait.PoorHearing,
      Trait.PoorVision
    ].map(trait => ({
      Not: { Kind: Statistic.Trait, Trait: trait, Op: '>', Level: 0 }
    }));
    const truebornAerospaceOption: BackgroundOption = {
      Name: 'Aerospace',
      Prereq: { And: [
        phenotypeReq(Phenotype.Aerospace),
        { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op: '>=', Level: 5 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 5 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 4 }
      ] },
      Experience: [
        { Kind: Statistic.Trait, Trait: Trait.CustomVehicle, Quantity: 200 },
        { Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: Gunnery.Spacecraft, Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Spacecraft, Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Air, Quantity: 40 },
        ...clanAerospaceWarriorField(80),
        flexiXPStage2(290)
      ],
      Citation: clanModuleCitation(72),
      DurationModifier: 2
    };
    const truebornElementalOption: BackgroundOption = {
      Name: 'Elemental',
      Prereq: { And: [
        phenotypeReq(Phenotype.Elemental),
        { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op: '>=', Level: 5 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op: '>=', Level: 3 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 3 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 4 }
      ] },
      Experience: [
        { Kind: Statistic.Trait, Trait: Trait.VehicleLevel, Quantity: 120 },
        ...clanElementalField(80),
        flexiXPStage2(322)
      ],
      Citation: clanModuleCitation(72)
    };
    const truebornAdvancedElementalOption: BackgroundOption = {
      Name: 'Elemental (Advanced)',
      Prereq: { And: [
        phenotypeReq(Phenotype.Elemental),
        { Or: [{ Affiliation: 'Clan Ghost Bear' }, { Affiliation: "Clan Hell's Horses" }] },
        { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op: '>=', Level: 6 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op: '>=', Level: 4 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 4 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 4 }
      ] },
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: -30 },
        { Kind: Statistic.Trait, Trait: Trait.Toughness, Quantity: 30 },
        { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.VehicleLevel, Quantity: 185 },
        { Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: Gunnery.Battlesuit, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Battlesuit, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Swimming, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Infantry, Quantity: 10 },
        ...clanElementalField(80),
        flexiXPStage2(222)
      ],
      Citation: clanModuleCitation(72)
    };
    const truebornMechWarriorOption: BackgroundOption = {
      Name: 'MechWarrior',
      Prereq: { And: [
        phenotypeReq(Phenotype.MechWarrior),
        { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op: '>=', Level: 4 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op: '>=', Level: 3 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 4 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 5 }
      ] },
      Experience: [
        { Kind: Statistic.Trait, Trait: Trait.CustomVehicle, Quantity: 200 },
        { Kind: Statistic.Trait, Trait: Trait.VehicleLevel, Quantity: 70 },
        { Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: Gunnery.Mech, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Mech, Quantity: 15 },
        ...clanMechWarriorField(80),
        flexiXPStage2(206)
      ],
      Citation: clanModuleCitation(72)
    };
    const truebornOptionsAt2819 = [
      truebornAerospaceOption,
      truebornElementalOption,
      truebornMechWarriorOption
    ];
    const truebornOptionsAt2871 = [
      truebornAerospaceOption,
      truebornElementalOption,
      truebornAdvancedElementalOption,
      truebornMechWarriorOption
    ];
    this.Backgrounds[2].push(
      new Background(2784, {
        Name: 'Clan Apprenticeship',
        Prereq: { IsClanner: true },
        Cost: 500,
        Experience: [
          { Kind: Statistic.Skill, Skill: Skill.Administration, Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Clan History', Quantity: 80 },
          flexiXPStage2(165)
        ],
        Duration: 6,
        Citation: clanModuleCitation(70),
        Options: [
          {
            Name: 'Laborer Caste',
            Prereq: { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op: '>=', Level: 4 },
            Experience: [
              { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 30 },
              { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: '*', Quantity: 50 },
              { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 40 },
              { Kind: Statistic.Skill, Skill: Skill.Driving, Subskill: Driving.Ground, Quantity: 20 }
            ],
            Citation: clanModuleCitation(70)
          },
          {
            Name: 'Merchant Caste',
            Prereq: { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Op: '>=', Level: 4 },
            Experience: [
              { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: 30 },
              { Kind: Statistic.Skill, Skill: Skill.Administration, Quantity: 50 },
              { Kind: Statistic.Skill, Skill: Skill.Appraisal, Quantity: 40 },
              { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 20 }
            ],
            Citation: clanModuleCitation(70)
          },
          {
            Name: 'Scientist Caste',
            Prereq: { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op: '>=', Level: 4 },
            Experience: [
              { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: 30 },
              { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 30 },
              { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 10 },
              { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General, Quantity: 20 },
              { Kind: Statistic.Skill, Skill: Skill.Science, Subskill: '*', Quantity: 50 }
            ],
            Citation: clanModuleCitation(70)
          },
          {
            Name: 'Technician Caste',
            Prereq: { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op: '>=', Level: 4 },
            Experience: [
              { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Quantity: 30 },
              { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 30 },
              { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 20 },
              { Or: EnumMap(Technician).map<Stat>(subskill => ({
                Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: subskill
              })), Quantity: 45 }
            ],
            Citation: clanModuleCitation(70)
          }
        ]
      }),
      new Background(2784, {
        Name: 'Freeborn Sibko',
        Prereq: { And: [
          { IsClanner: true },
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op: '>=', Level: 3 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op: '>=', Level: 4 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 3 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 4 }
        ] },
        Cost: 950,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 50 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: -30 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Clan Honor', Quantity: -30 },
          { Kind: Statistic.Trait, Trait: Trait.Rank, Quantity: 100 },
          { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Soldier', Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Clan Remembrance', Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 50 },
          ...clanBasicTrainingField(30)
        ],
        Duration: 6,
        Citation: clanModuleCitation(71),
        Options: [
          {
            Name: 'Aerospace',
            Prereq: { And: [
              { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op: '>=', Level: 5 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 5 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 4 }
            ] },
            Experience: [
              { Kind: Statistic.Trait, Trait: Trait.VehicleLevel, Quantity: 100 },
              ...clanAerospaceWarriorField(50),
              flexiXPStage2(286)
            ],
            Citation: clanModuleCitation(71)
          },
          {
            Name: 'Cavalry',
            Experience: [
              { Kind: Statistic.Trait, Trait: Trait.VehicleLevel, Quantity: 100 },
              ...clanCavalryField(50),
              flexiXPStage2(276)
            ],
            Citation: clanModuleCitation(71)
          },
          {
            Name: 'Elemental',
            Prereq: { And: [
              { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op: '>=', Level: 5 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op: '>=', Level: 3 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 3 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 4 }
            ] },
            Experience: [
              { Kind: Statistic.Trait, Trait: Trait.VehicleLevel, Quantity: 100 },
              ...clanElementalField(50),
              flexiXPStage2(206)
            ],
            Citation: clanModuleCitation(71)
          },
          {
            Name: 'Infantry (Non-Elemental)',
            Experience: [
              { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: 100 },
              ...infantryField(50),
              flexiXPStage2(246)
            ],
            Citation: clanModuleCitation(71)
          },
          {
            Name: 'MechWarrior',
            Prereq: { And: [
              { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op: '>=', Level: 4 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op: '>=', Level: 3 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 4 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 5 }
            ] },
            Experience: [
              { Kind: Statistic.Trait, Trait: Trait.VehicleLevel, Quantity: 100 },
              ...clanMechWarriorField(50),
              flexiXPStage2(246)
            ],
            Citation: clanModuleCitation(71)
          }
        ]
      }),
      // TODO: Apply Steel Viper's -1 year modifier once Stage 2 can identify the selected Clan subaffiliation.
      new Background(2819, {
        Name: 'Trueborn Sibko',
        Prereq: { And: [
          { IsClanner: true },
          { Or: [
            phenotypeReq(Phenotype.Aerospace),
            phenotypeReq(Phenotype.Elemental),
            phenotypeReq(Phenotype.MechWarrior)
          ] },
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op: '>=', Level: 3 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op: '>=', Level: 4 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 3 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 3 }
        ] },
        Cost: 1600,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 40 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Quantity: 60 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Quantity: 50 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 20 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: -30 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Clan Honor', Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Rank, Quantity: 200 },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Soldier', Quantity: 80 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Clan Remembrance', Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 50 },
          ...clanBasicTrainingField(50)
        ],
        Duration: 6,
        Citation: clanModuleCitation(72),
        Options: truebornOptionsAt2819
      }).update(2871, {
        Options: truebornOptionsAt2871
      }).update(3060, {
        Options: [
          {
            Name: 'Aerospace',
            Prereq: { And: [
              phenotypeReq(Phenotype.Aerospace),
              { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op: '>=', Level: 5 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 5 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 4 }
            ] },
            Experience: [
              { Kind: Statistic.Trait, Trait: Trait.CustomVehicle, Quantity: 200 },
              { Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: Gunnery.Spacecraft, Quantity: 20 },
              { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Spacecraft, Quantity: 20 },
              { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Air, Quantity: 40 },
              ...clanAerospaceWarriorField(80),
              flexiXPStage2(290)
            ],
            Citation: clanModuleCitation(72),
            DurationModifier: 2
          },
          {
            Name: 'Elemental',
            Prereq: { And: [
              phenotypeReq(Phenotype.Elemental),
              { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op: '>=', Level: 5 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op: '>=', Level: 3 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 3 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 4 }
            ] },
            Experience: [
              { Kind: Statistic.Trait, Trait: Trait.VehicleLevel, Quantity: 120 },
              ...clanElementalField(80),
              flexiXPStage2(322)
            ],
            Citation: clanModuleCitation(72)
          },
          {
            Name: 'Elemental (Advanced)',
            Prereq: { And: [
              phenotypeReq(Phenotype.Elemental),
              { Or: [{ Affiliation: 'Clan Ghost Bear' }, { Affiliation: "Clan Hell's Horses" }] },
              { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op: '>=', Level: 6 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op: '>=', Level: 4 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 4 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 4 }
            ] },
            Experience: [
              { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: -30 },
              { Kind: Statistic.Trait, Trait: Trait.Toughness, Quantity: 30 },
              { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: 50 },
              { Kind: Statistic.Trait, Trait: Trait.VehicleLevel, Quantity: 185 },
              { Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: Gunnery.Battlesuit, Quantity: 15 },
              { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Battlesuit, Quantity: 10 },
              { Kind: Statistic.Skill, Skill: Skill.Swimming, Quantity: 10 },
              { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Infantry, Quantity: 10 },
              ...clanElementalField(80),
              flexiXPStage2(222)
            ],
            Citation: clanModuleCitation(72)
          },
          {
            Name: 'MechWarrior',
            Prereq: { And: [
              phenotypeReq(Phenotype.MechWarrior),
              { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op: '>=', Level: 4 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op: '>=', Level: 3 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 4 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 5 }
            ] },
            Experience: [
              { Kind: Statistic.Trait, Trait: Trait.CustomVehicle, Quantity: 200 },
              { Kind: Statistic.Trait, Trait: Trait.VehicleLevel, Quantity: 70 },
              { Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: Gunnery.Mech, Quantity: 15 },
              { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Mech, Quantity: 15 },
              ...clanMechWarriorField(80),
              flexiXPStage2(206)
            ],
            Citation: clanModuleCitation(72)
          },
          {
            Name: 'ProtoMech',
            Cost: 1500,
            Prereq: { And: [
              phenotypeReq(Phenotype.Aerospace),
              { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op: '>=', Level: 3 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 4 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 4 },
              ...truebornProtoMechRestrictions
            ] },
            Experience: [
              { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Chemical Addiction', Quantity: -100 },
              { Kind: Statistic.Trait, Trait: Trait.Implant, Quantity: 200 },
              { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -100 },
              { Kind: Statistic.Trait, Trait: Trait.Toughness, Quantity: 100 },
              { Kind: Statistic.Trait, Trait: Trait.VehicleLevel, Quantity: 100 },
              { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Ground, Quantity: 30 },
              { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Infantry, Quantity: 30 },
              { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Land, Quantity: 30 },
              ...clanProtoMechWarriorField(50),
              flexiXPStage2(300)
            ],
            Citation: clanModuleCitation(72)
          },
          {
            Name: 'ProtoMech (Advanced)',
            Cost: 1500,
            Prereq: { And: [
              { Affiliation: 'Clan Blood Spirit' },
              phenotypeReq(Phenotype.Aerospace),
              { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op: '>=', Level: 3 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op: '>=', Level: 4 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 4 },
              ...truebornProtoMechRestrictions
            ] },
            Experience: [
              { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Chemical Addiction', Quantity: -100 },
              { Kind: Statistic.Trait, Trait: Trait.Implant, Quantity: 200 },
              { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -100 },
              { Kind: Statistic.Trait, Trait: Trait.Toughness, Quantity: 125 },
              { Kind: Statistic.Trait, Trait: Trait.VehicleLevel, Quantity: 125 },
              { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Ground, Quantity: 30 },
              { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Infantry, Quantity: 30 },
              { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Land, Quantity: 30 },
              ...clanProtoMechWarriorField(75),
              flexiXPStage2(150)
            ],
            Citation: clanModuleCitation(72)
          }
        ]
      })
    );

    this.Backgrounds[4].push(
      new Background(2398, { Name: "Agitator",
        Cost: 900,
        Duration: 4,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 75 },
          { Kind: Statistic.Trait, Trait: Trait.Bloodmark, Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Gregarious, Quantity: 80 },
          { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -150 },
          { Kind: Statistic.Skill, Skill: Skill.Acting, Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Disguise, Quantity: 75 },
          { Or: EnumMap(Driving).map<Stat>(sub => { return { Kind: Statistic.Skill, Skill: Skill.Driving, Subskill: sub }}), Quantity: 65 },
          { Kind: Statistic.Skill, Skill: Skill.Leadership, Quantity: 60 },
          { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 80 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 70 },
          { Or: EnumMap(Prestidigitation).map<Stat>(sub => { return { Kind: Statistic.Skill, Skill: Skill.Prestidigitation, Subskill: sub }}), Quantity: 100 },
          { Kind: Statistic.Skill, Skill: Skill.SmallArms, Quantity: 75 },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 75 },
          { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Infantry, Quantity: 40 },
          { Kind: Statistic.Skill, Skill: Skill.Training, Quantity: 50 },
          { Set: { Options: [
            ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att, Limit: 50 }}),
            ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }}),
            ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
          ]}, Quantity: 125 }
        ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 74,
          Notes: ['Added subskill option for Prestidigitation because none was listed.'] }
      }), new Background(2398, { Name: "Civilian Job",
      Cost: 600,
      Duration: 6,
      Experience: [
        { Kind: Statistic.Skill, Skill: Skill.Administration, Quantity: 75 },
        { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: '*', Quantity: 40 },
        { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 40 },
        { Or: EnumMap(Driving).map(sub => { return { Kind: Statistic.Skill, Skill: Skill.Driving, Subskill: sub }}), Quantity: 60 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Leadership, Quantity: 40 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 30 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 50 },
        { Pick: { Count: 4, Options: EnumMap(Skill).map(skill => { return { Kind: Statistic.Skill, Skill: skill }})}, Quantity: 20 },
        { Set: { Options: [
          ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att }}),
          ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }}),
          ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
        ]}, Quantity: 85 }
      ],
      Citation: {
        Book: Book.ATimeOfWar,
        Page: 74,
        Notes: ['Career subskill is originally restricted to Non-Military.', 'Changed four skills from choosen field to any four skills.'] }
      }), new Background(2398, { Name: "Combat Correspondent",
        Cost: 700,
        Prereq: { And: [{ IsClanner: false }, { Field: 'Journalist' }, { Kind: Statistic.Trait, Trait: Trait.CombatParalysis, Op: '<=', Level: 0 }]},
        Duration: 4,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: 75 },
          { Kind: Statistic.Trait, Trait: Trait.ExtraIncome, Quantity: 40 },
          { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: 'Writing', Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Journalist', Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: Communications.Conventional, Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Investigation, Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 30 },
          { Or: EnumMap(Navigation).map<Stat>(sub => { return { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: sub }}), Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 40 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: Technician.Electronics, Quantity: 35 },
          { Set: { Options: [
            ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att }}),
            ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }}),
            ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
          ]}, Quantity: 90 }
        ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 75,
          Notes: ['Continued on page 76.','Renamed Technician subskill from Electrical to Electronics.'] }
      }), new Background(2788, { Name: "Covert Operations", //INCOMPLETE
        Cost: 1000,
        Prereq: { And: [{ IsClanner: false }, 
          { Or: [...['Police Academy', 'Intelligence Operative Training', 'Military Academy', 'Military Enlistment', 'Family Training'].map<Requirement>(edu => { return { Stage: 3, Name: edu}}), { And: [
            { Stage: 4, Name: 'Tour of Duty'}, { Or: [{ Kind: Statistic.Trait, Trait: Trait.Connections, Op: '>=', Exp: 150 }, { Kind: Statistic.Skill, Skill: Skill.Leadership, Op: '>=', Exp: 150 }]}
          ]}] }, { Not: { Kind: Statistic.Trait, Trait: Trait.CombatParalysis, Op: '<=', Level: 0 }}]},
        Duration: 6,
        Experience: [
          { Pick: { Count: 2, Options: 
            EnumMap(Attribute).filter(att => [Attribute.Body, Attribute.Reflexes, Attribute.Willpower, Attribute.Edge].includes(att))
            .map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: att }}) }, Quantity: 50 },
          { Kind: Statistic.Trait, Trait: Trait.AlternativeID, Quantity: 85 },
          { Kind: Statistic.Trait, Trait: Trait.Enemy, Quantity: -25 },
          { Kind: Statistic.Trait, Trait: Trait.InForLife, Quantity: -110 },
          { Kind: Statistic.Trait, Trait: Trait.SixthSense, Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Acting, Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 50 },
          { Set: { Options: [
            ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att }}),
            ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }}),
            ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
          ]}, Quantity: 150 },
          ...[
            { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Quantity: 25 },
            { Kind: Statistic.Trait, Trait: Trait.Citizenship, Quantity: 75 },
            { Kind: Statistic.Trait, Trait: Trait.DarkSecret, Quantity: -50 },
            { Kind: Statistic.Trait, Trait: Trait.Fit, Quantity: 25 },
            { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -50 },
            { Kind: Statistic.Skill, Skill: Skill.Climbing, Quantity: 50 },
            { Kind: Statistic.Skill, Skill: Skill.Demolitions, Quantity: 60 },
            { Kind: Statistic.Skill, Skill: Skill.EscapeArtist, Quantity: 35 },
            { Kind: Statistic.Skill, Skill: Skill.Interrogation, Quantity: 60 },
            { Kind: Statistic.Skill, Skill: Skill.Investigation, Quantity: 15 },
            { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 75 },
            { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 25 },
            { Kind: Statistic.Skill, Skill: Skill.Science, Subskill: 'Chemistry', Quantity: 40 },
            { Kind: Statistic.Skill, Skill: Skill.Stealth, Quantity: 50 },
            { Or: EnumMap(Tactics).map<Stat>(tech => { return { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: tech }}), Quantity: 30 },
            { Kind: Statistic.Skill, Skill: Skill.ThrownWeapons, Quantity: 45 },
          ].map<Experience>(exp => { return <Experience>{ ...exp, If: { Affiliation: 'Capellan Confideration'}}}),
          ...[
            { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: 50 },
            { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 },
            { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: -50 },
            { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: -50 },
            { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 75 },
            { Kind: Statistic.Trait, Trait: Trait.Enemy, Quantity: -25 },
            { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: 50 },
            { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -75 },
            { Or: ['House Kurita', 'Draconis Combine'].map<Stat>(whom => { return { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: `Loyalty to ${whom}` }}), Quantity: -50 },
            { Kind: Statistic.Skill, Skill: Skill.Acrobatics, Subskill: Acrobatics.Gymnastics, Quantity: 35 },
            { Kind: Statistic.Skill, Skill: Skill.Climbing, Quantity: 50 },
            { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 25 },
            { Kind: Statistic.Skill, Skill: Skill.Cryptography, Quantity: 40 },
            { Kind: Statistic.Skill, Skill: Skill.Interrogation, Quantity: 60 },
            { Kind: Statistic.Skill, Skill: Skill.Investigation, Quantity: 25 },
            { Kind: Statistic.Skill, Skill: Skill.Leadership, Quantity: 40 },
            { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 55 },
            { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 30 },
            { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 40 },
            { Kind: Statistic.Skill, Skill: Skill.Stealth, Quantity: 30 },
            { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 35 },
            { Or: EnumMap(Tactics).map<Stat>(tech => { return { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: tech }}), Quantity: 35 },
            { Kind: Statistic.Skill, Skill: Skill.Training, Quantity: 30 }
          ].map<Experience>(exp => { return <Experience>{ ...exp, If: { Affiliation: 'Draconis Combine'}}}),
        ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 76 }
      }), new Background(2398, { Name: "Explorer", //INCOMPLETE
        // Clan characters of one caste may also take this module, but no
        // requirement kind can test for a caste yet.
        Prereq: { And: [{ Kind: Statistic.Trait, Trait: Trait.TDS, Op: '<=', Level: 0 },
          { Or: [
            { And: [{ IsInner: true }, { Kind: Statistic.Trait, Trait: Trait.Connections, Op: '>=', Exp: 150 }]},
            { IsPerifphery: true }]}]},
        Cost: 900,
        Duration: 6,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 20 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Quantity: 30 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: 30 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 30 },
          { Kind: Statistic.Trait, Trait: Trait.GTolerance, Quantity: 50 },
          { Kind: Statistic.Trait, Trait: Trait.GoodHearing, Quantity: 35 },
          { Kind: Statistic.Trait, Trait: Trait.VehicleLevel, Quantity: 35 },
          { Kind: Statistic.Trait, Trait: Trait.Introvert, Quantity: -40 },
          { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -50 },
          { Kind: Statistic.Skill, Skill: Skill.Appraisal, Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Climbing, Quantity: 25 },
          { Or: EnumMap(Communications).map<Stat>(sub => { return { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: sub }}), Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Investigation, Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 40 },
          { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General, Quantity: 15 },
          { Or: EnumMap(Navigation).map<Stat>(sub => { return { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: sub }}), Quantity: 50 },
          { Or: EnumMap(Piloting).map<Stat>(sub => { return { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: sub }}), Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.SensorOperations, Quantity: 55 },
          { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 75 },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '*', Quantity: 35 },
          { Or: EnumMap(Tracking).map<Stat>(sub => { return { Kind: Statistic.Skill, Skill: Skill.Tracking, Subskill: sub }}), Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.ZeroGOperations, Quantity: 15 },
          { Set: { Options: [
            ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att }}),
            ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }}),
            ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
          ]}, Quantity: 170 }
        ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 77,
          Notes: ['Changed MedTech skill to have no Subskill to General', 'Changed Zero-G Training skill to Zero-G Operations'] }
      }) ,new Background(2398, { Name: "Guerilla Insurgent", //INCOMPLETE
        Prereq: { IsClanner: false }, 
        Cost: 900,
        Duration: 6,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 100 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 100 },
          { Kind: Statistic.Trait, Trait: Trait.Bloodmark, Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.CombatSense, Quantity: 30 },
          { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 50 },
          { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: 30 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred for Authority', Quantity: -100 },
          { Kind: Statistic.Trait, Trait: Trait.Dependent, Quantity: -25 },
          { Kind: Statistic.Trait, Trait: Trait.Unlucky, Quantity: -35 },
          { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 45 },
          { Kind: Statistic.Skill, Skill: Skill.Demolitions, Quantity: 65 },
          { Kind: Statistic.Skill, Skill: Skill.Disguise, Quantity: 40 },
          { Kind: Statistic.Skill, Skill: Skill.EscapeArtist, Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 25 },
          { Or: EnumMap(Prestidigitation).map<Stat>(sub => { return { Kind: Statistic.Skill, Skill: Skill.Prestidigitation, Subskill: sub }}), Quantity: 50 },
          { Or: EnumMap(SecuritySystem).map<Stat>(sub => { return { Kind: Statistic.Skill, Skill: Skill.SecuritySystem, Subskill: sub }}), Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.SmallArms, Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.SupportWeapons, Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 35 },
          ...[
            { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: -25 },
            { Kind: Statistic.Trait, Trait: Trait.DarkSecret, Quantity: -50 },
            { Kind: Statistic.Trait, Trait: Trait.Enemy, Quantity: -50 },
            { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: 25 },
            { Kind: Statistic.Trait, Trait: Trait.Toughness, Quantity: 25 },
            { Kind: Statistic.Skill, Skill: Skill.Climbing, Quantity: 40 },
            { Or: EnumMap(Driving).map<Stat>(sub => { return { Kind: Statistic.Skill, Skill: Skill.Driving, Subskill: sub }}), Quantity: 50 },
            { Kind: Statistic.Skill, Skill: Skill.Interrogation, Quantity: 50 },
            { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: 35 },
            { Kind: Statistic.Skill, Skill: Skill.SmallArms, Quantity: 25 },
            { Kind: Statistic.Skill, Skill: Skill.Swimming, Quantity: 45 },
            { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Infantry, Quantity: 50 },
          ].map<Experience>(exp => { return <Experience>{ ...exp, If: { Not: { Affiliation: 'Free Rasalhague' }}}}),
          { Set: { Options: [
            ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att }}),
            ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }}),
            ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
          ]}, Quantity: 180 },
        ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 77,
          Notes: ['Continued on page 78.','Added subskill option for Prestidigitation because none was listed.', 'Added subskill option for Security Systems because none was listed.'] }
      }) ,new Background(2398, { Name: "Merchant",
        Prereq: { Or: [{ Field: 'Merchant' }, { And: [{ Kind: Statistic.Skill, Skill: Skill.Negotiation, Op: '>=', Exp: 50 }, { Kind: Statistic.Skill, Skill: Skill.Administration, Op: '>=', Exp: 50 }]}]},
        Cost: 900,
        Duration: 4,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: 50 },
          { Kind: Statistic.Trait, Trait: Trait.Enemy, Quantity: -75 },
          { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: 50 },
          { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Acting, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Appraisal, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '*', Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '*', Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.ZeroGOperations, Quantity: 10 },
          { Set: { Options: [
            ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att }}),
            ...EnumMap(Trait).map<Stat>(trait => { return { Kind: Statistic.Trait, Trait: trait }}),
            ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
          ]}, Quantity: 200 },
        ],
        Options: [
          { 
            Name: 'Free Trader',
            Experience: [
              { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 },
              { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 50 },
              { Kind: Statistic.Trait, Trait: Trait.ExtraIncome, Quantity: 50 },
              { Kind: Statistic.Trait, Trait: Trait.Gregarious, Quantity: 25 },
              { Kind: Statistic.Skill, Skill: Skill.Administration, Quantity: 25 },
              { Kind: Statistic.Skill, Skill: Skill.Appraisal, Quantity: 15 },
              { Kind: Statistic.Skill, Skill: Skill.Leadership, Quantity: 15 },
              { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 15 },
              { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 15 },
              { Kind: Statistic.Skill, Skill: Skill.SmallArms, Quantity: 20 },
              { Pick: { Count: 5, Options: [
                ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
              ]}, Quantity: 20 }
            ],
            Citation: {
              Book: Book.ATimeOfWar,
              Page: 78,
              Notes: ['Due to system limitations the five skills are just any skill for now.'] }
          },
          { 
            Name: 'Merchant Master',
            Experience: [
              { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 50 },
              { Kind: Statistic.Trait, Trait: Trait.Enemy, Quantity: -125 },
              { Kind: Statistic.Trait, Trait: Trait.ExtraIncome, Quantity: 75 },
              { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: 75 },
              { Kind: Statistic.Skill, Skill: Skill.Administration, Quantity: 15 },
              { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Merchant', Quantity: 20 },
              { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: Communications.Conventional, Quantity: 10 },
              { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Antiques', Quantity: 10 },
              { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 25 },
              { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 25 },
              { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 15 },
              { Pick: { Count: 6, Options: [
                ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
              ]}, Quantity: 35 }
            ],
            Citation: {
              Book: Book.ATimeOfWar,
              Page: 78,
              Notes: ['Due to system limitations the six skills are just any skill for now.'] }
          },
          { 
            Name: 'Deep Periphery Trader',
            Experience: [
              { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: -50 },
              { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 75 },
              { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 20 },
              { Kind: Statistic.Trait, Trait: Trait.Enemy, Quantity: -100 },
              { Kind: Statistic.Trait, Trait: Trait.ExceptionalAttribute, Attribute: Attribute.Edge, Quantity: 75 },
              { Kind: Statistic.Trait, Trait: Trait.GTolerance, Quantity: 75 },
              { Kind: Statistic.Skill, Skill: Skill.Administration, Quantity: 20 },
              { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 25 },
              { Kind: Statistic.Skill, Skill: Skill.Leadership, Quantity: 20 },
              { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 25 },
              { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 30 },
              { Kind: Statistic.Skill, Skill: Skill.SmallArms, Quantity: 25 },
              { Kind: Statistic.Skill, Skill: Skill.ZeroGOperations, Quantity: 15 },
              { Pick: { Count: 5, Options: [
                ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
              ]}, Quantity: 25 }
            ],
            Citation: {
              Book: Book.ATimeOfWar,
              Page: 78,
              Notes: ['Due to system limitations the six skills are just any skill for now.'] }
          }
        ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 78 }
      }), new Background(2398, { Name: "Ne'er-Do-Well",
        Prereq: { IsClanner: false }, 
        Cost: 700,
        Duration: 4,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 75 },
          { Pick: { Count: 1, Options: 
            EnumMap(Attribute).filter(att => ![Attribute.Edge].includes(att))
            .map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: att }}) }, Quantity: 75 },
          { Kind: Statistic.Trait, Trait: Trait.ExtraIncome, Quantity: 75 },
          { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -25 },
          { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -50 },
          { Kind: Statistic.Skill, Skill: Skill.Acting, Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Appraisal, Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: 'Cooking', Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Disguise, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.EscapeArtist, Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 40 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 35 },
          { Or: EnumMap(Prestidigitation).map<Stat>(sub => { return { Kind: Statistic.Skill, Skill: Skill.Prestidigitation, Subskill: sub }}), Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Running, Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Swimming, Quantity: 10 },
          { Set: { Options: [
            ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att }}),
            ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
          ]}, Quantity: 145, If: { Not: { Stage: 4, Name: "Ne'er-Do-Well"} } },
        ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 78,
          Notes: ['Added subskill option for Prestidigitation because none was listed.'] }
      }), new Background(2398, { Name: "Organized Crime",
        Cost: 1000,
        Duration: 5,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 85, If: { IsClanner: false } },
          { Kind: Statistic.Trait, Trait: Trait.AlternativeID, Quantity: 100 },
          { Kind: Statistic.Trait, Trait: Trait.InForLife, Quantity: -150 },
          { Or: [{ Kind: Statistic.Trait, Trait: Trait.DarkSecret}, { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Loyalty to Crime Boss'}], Quantity: -85},
          { Kind: Statistic.Skill, Skill: Skill.Acting, Quantity: 60 },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill:'Criminal', Quantity: 100 },
          { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Demolitions, Quantity: 50 },
          { Or: EnumMap(Driving).map<Stat>(sub => { return { Kind: Statistic.Skill, Skill: Skill.Driving, Subskill: sub }}), Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.EscapeArtist, Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Forgery, Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Sport', Quantity: 55 },
          { Kind: Statistic.Skill, Skill: Skill.Interrogation, Quantity: 85 },


          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 40 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 35 },
          { Or: EnumMap(Prestidigitation).map<Stat>(sub => { return { Kind: Statistic.Skill, Skill: Skill.Prestidigitation, Subskill: sub }}), Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Running, Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Swimming, Quantity: 10 },
          { Set: { Options: [
            ...EnumMap(Attribute).map<Stat>(att => { return { Kind: Statistic.Attribute, Attribute: <Attribute>att }}),
            ...EnumMap(Skill).map<Stat>(skill => { return { Kind: Statistic.Skill, Skill: skill }})
          ]}, Quantity: 145, If: { Not: { Stage: 4, Name: "Ne'er-Do-Well"} } },
        ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 78,
          Notes: ['Added subskill option for Prestidigitation because none was listed.'] }
      })
    );

    const stage4Citation = (Page: PageRange, Notes?: string[]): Citation => ({
      Book: Book.ATimeOfWar,
      Page,
      ...(Notes ? { Notes } : {})
    });
    const attributeXP = (Attribute: Attribute, Quantity: number): Experience => ({
      Kind: Statistic.Attribute, Attribute, Quantity
    });
    const traitXP = (Trait: Trait, Quantity: number): Experience => ({
      Kind: Statistic.Trait, Trait, Quantity
    });
    const flexibleXP = (Quantity: number, includeTraits = true): Experience => ({
      Set: { Options: [
        ...EnumMap(Attribute).map<Stat>(att => ({ Kind: Statistic.Attribute, Attribute: att })),
        ...(includeTraits ? EnumMap(Trait).map<Stat>(trait => ({ Kind: Statistic.Trait, Trait: trait })) : []),
        ...EnumMap(Skill).map<Stat>(skill => ({ Kind: Statistic.Skill, Skill: skill }))
      ] },
      Quantity
    });
    const anyAttributes = (Count: number, Quantity: number): Experience => ({
      Pick: {
        Count,
        Options: EnumMap(Attribute).map<Stat>(Attribute => ({ Kind: Statistic.Attribute, Attribute }))
      },
      Quantity
    });
    const anySkills = (Count: number, Quantity: number): Experience => ({
      Pick: {
        Count,
        Options: EnumMap(Skill).map<Stat>(Skill => ({ Kind: Statistic.Skill, Skill }))
      },
      Quantity
    });

    const clanWatchHomeworld: BackgroundOption = {
      Name: 'Homeworld Clan',
      Prereq: { And: [{ IsClanner: true }, { IsInner: false }] },
      Experience: [
        { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Soldier', Quantity: 60 },
        { Kind: Statistic.Skill, Skill: Skill.Interrogation, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Investigation, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 40 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: 'Any Clan', Quantity: 75 },
        { Or: EnumMap(SecuritySystem).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.SecuritySystem, Subskill })), Quantity: 35 },
        { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: 'Any Homeworld Clan', Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 25 },
        { Or: EnumMap(Technician).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Technician, Subskill })), Quantity: 40 }
      ],
      Citation: stage4Citation(75)
    };
    const clanWatchInvading: BackgroundOption = {
      Name: 'Invading Clan',
      Prereq: { And: [{ IsClanner: true }, { IsInner: true }] },
      Experience: [
        traitXP(Trait.Equipped, 50),
        traitXP(Trait.DarkSecret, -50),
        { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Disguise, Quantity: 35 },
        { Kind: Statistic.Skill, Skill: Skill.Interrogation, Quantity: 75 },
        { Kind: Statistic.Skill, Skill: Skill.Investigation, Quantity: 75 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 40 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: 'Any Invader Clan or Inner Sphere', Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 50 }
      ],
      Citation: stage4Citation(75)
    };
    const clanWatch = new Background(2784, {
      Name: 'Clan Watch Operative',
      Cost: 1200,
      Duration: 3,
      Prereq: { And: [
        { IsClanner: true },
        { Field: 'Clan Warrior, Scientist, or Technician Caste' }
      ] },
      Experience: [
        attributeXP(Attribute.Intelligence, 70),
        attributeXP(Attribute.Reflexes, 50),
        attributeXP(Attribute.Charisma, -75),
        traitXP(Trait.Connections, 100),
        traitXP(Trait.DarkSecret, -50),
        traitXP(Trait.InForLife, -100),
        traitXP(Trait.Reputation, -50),
        { Kind: Statistic.Skill, Skill: Skill.Acting, Quantity: 30 },
        { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 75 },
        { Kind: Statistic.Skill, Skill: Skill.Cryptography, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Demolitions, Quantity: 40 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 75 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 75 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.SmallArms, Quantity: 80 },
        { Kind: Statistic.Skill, Skill: Skill.Stealth, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 50 },
        { Or: EnumMap(Tracking).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Tracking, Subskill })), Quantity: 80 },
        flexibleXP(175)
      ],
      Options: [clanWatchHomeworld, clanWatchInvading],
      Citation: stage4Citation(75)
    });

    const washoutOptions: BackgroundOption[] = [
      {
        Name: 'Scientist Caste',
        Prereq: { IsClanner: true },
        Experience: [
          attributeXP(Attribute.Intelligence, 50),
          attributeXP(Attribute.Reflexes, 25),
          traitXP(Trait.DarkSecret, -50),
          { Kind: Statistic.Skill, Skill: Skill.Administration, Quantity: 75 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Investigation, Quantity: 75 },
          { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General, Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Science, Subskill: '*', Quantity: 75 },
          { Kind: Statistic.Skill, Skill: Skill.Surgery, Subskill: Surgery.General, Quantity: 25 }
        ],
        Citation: stage4Citation(76)
      },
      {
        Name: 'Technician Caste',
        Prereq: { IsClanner: true },
        Experience: [
          attributeXP(Attribute.Reflexes, 25),
          attributeXP(Attribute.Strength, 50),
          traitXP(Trait.Impatient, -50),
          { Or: EnumMap(Communications).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Communications, Subskill })), Quantity: 75 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 75 },
          { Or: EnumMap(Technician).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Technician, Subskill })), Quantity: 75 },
          { Or: EnumMap(Technician).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Technician, Subskill })), Quantity: 50 },
          { Or: EnumMap(Technician).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Technician, Subskill })), Quantity: 25 }
        ],
        Citation: stage4Citation(76)
      },
      {
        Name: 'Merchant Caste',
        Prereq: { IsClanner: true },
        Experience: [
          attributeXP(Attribute.Willpower, 75),
          traitXP(Trait.ThinSkinned, -50),
          { Kind: Statistic.Skill, Skill: Skill.Acting, Quantity: 45 },
          { Kind: Statistic.Skill, Skill: Skill.Administration, Quantity: 40 },
          { Kind: Statistic.Skill, Skill: Skill.Appraisal, Quantity: 75 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 40 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Leadership, Quantity: 40 },
          { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 25 }
        ],
        Citation: stage4Citation(76)
      },
      {
        Name: 'Laborer Caste',
        Prereq: { IsClanner: true },
        Experience: [
          attributeXP(Attribute.Body, 75),
          traitXP(Trait.Dependent, -50),
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: '*', Quantity: 75 },
          { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Driving, Subskill: Driving.Ground, Quantity: 75 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 75 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 25 }
        ],
        Citation: stage4Citation(76)
      }
    ];
    const clanWarriorWashout = new Background(2784, {
      Name: 'Clan Warrior Washout',
      Cost: 400,
      Duration: 2,
      Prereq: { And: [
        { IsClanner: true },
        { Or: [
          { Stage: 2, Name: 'Freeborn Sibko' },
          { Stage: 2, Name: 'Trueborn Sibko' }
        ] },
        { Not: { Field: 'ProtoMech Warrior' } }
      ] },
      Experience: [
        attributeXP(Attribute.Charisma, -25),
        attributeXP(Attribute.Willpower, -50),
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: '*', Quantity: -25 },
        traitXP(Trait.Reputation, -150),
        { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Soldier', Quantity: -30 },
        { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 80 },
        { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 75 },
        anySkills(2, -30)
      ],
      Options: washoutOptions,
      Citation: stage4Citation(76, ['Choose the caste option that matches the character; caste eligibility is not automatically inferred from current life-module data.'])
    });

    const cloisterInfo: BackgroundInfo = {
      Name: 'Cloister Training',
      Cost: 700,
      Duration: 3,
      Prereq: { And: [
        { IsClanner: true },
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 5 },
        { Field: 'Clan Warrior' },
        { Or: [
          { Affiliation: 'Clan Cloud Cobra' },
          { Kind: Statistic.Trait, Trait: Trait.Connections, Op: '>=', Level: 2 }
        ] }
      ] },
      Experience: [
        attributeXP(Attribute.Willpower, 75),
        traitXP(Trait.Connections, 50),
        traitXP(Trait.InForLife, -75),
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Clan Remembrance', Quantity: 80 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Theology', Quantity: 100 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 75 },
        { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 35 },
        { Kind: Statistic.Skill, Skill: Skill.Training, Quantity: 85 },
        anySkills(3, 25),
        flexibleXP(150)
      ],
      Citation: stage4Citation(76)
    };
    const cloister = new Background(2784, cloisterInfo).disable(2800).enable(2831, cloisterInfo);

    const comstarOption: BackgroundOption = {
      Name: 'ComStar Service',
      Prereq: { Affiliation: 'ComStar' },
      Experience: [
        attributeXP(Attribute.Willpower, 25),
        attributeXP(Attribute.Edge, -25),
        traitXP(Trait.Equipped, 80),
        traitXP(Trait.Rank, 80),
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of Word of Blake', Quantity: -50 },
        { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: Communications.HyperpuseGenerator, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Leadership, Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 15 },
        { Or: EnumMap(Technician).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Technician, Subskill })), Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Training, Quantity: 15 },
        anySkills(4, 40)
      ],
      Citation: stage4Citation(76)
    };
    const wordOfBlakeOption: BackgroundOption = {
      Name: 'Word of Blake Service',
      Prereq: { Affiliation: 'Word of Blake' },
      Experience: [
        attributeXP(Attribute.Intelligence, 25),
        attributeXP(Attribute.Charisma, -25),
        traitXP(Trait.Equipped, 70),
        traitXP(Trait.Rank, 70),
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of ComStar', Quantity: -75 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of Clans', Quantity: -100 },
        { Or: EnumMap(Communications).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Communications, Subskill })), Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 35 },
        { Kind: Statistic.Skill, Skill: Skill.Cryptography, Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Writings of Jerome Blake', Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Interrogation, Quantity: 40 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 25 },
        anySkills(4, 40)
      ],
      Citation: stage4Citation(76)
    };
    const comstarSharedExperience: Experience[] = [
      attributeXP(Attribute.Dexterity, 50),
      attributeXP(Attribute.Intelligence, 50),
      traitXP(Trait.CombatSense, 75),
      traitXP(Trait.InForLife, -100),
      traitXP(Trait.TechEmpathy, 35),
      { Or: [
        { Kind: Statistic.Trait, Trait: Trait.Equipped },
        { Kind: Statistic.Trait, Trait: Trait.VehicleLevel },
        { Kind: Statistic.Trait, Trait: Trait.Wealth }
      ], Quantity: 100 },
      { Kind: Statistic.Skill, Skill: Skill.Administration, Quantity: 40 },
      { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: Communications.HyperpuseGenerator, Quantity: 55 },
      { Or: EnumMap(Communications).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Communications, Subskill })), Quantity: 35 },
      { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 35 },
      { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 25 },
      { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 45 },
      { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 35 },
      { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '*', Quantity: 20 }
    ];
    const comstarInfo: BackgroundInfo = {
      Name: 'ComStar/Word of Blake Service',
      Cost: 900,
      Duration: 5,
      Prereq: { And: [
        { Or: [{ Affiliation: 'ComStar' }, { Affiliation: 'Word of Blake' }] },
        { Not: { Kind: Statistic.Trait, Trait: Trait.TDS, Op: '>', Level: 0 } },
        { Not: { Kind: Statistic.Trait, Trait: Trait.LostLimb, Op: '>', Level: 0 } },
        { Not: { Kind: Statistic.Trait, Trait: Trait.PoorHearing, Op: '>', Level: 0 } },
        { Not: { Kind: Statistic.Trait, Trait: Trait.PoorVision, Op: '>', Level: 0 } }
      ] },
      Experience: comstarSharedExperience,
      Options: [comstarOption, wordOfBlakeOption],
      Citation: stage4Citation(76)
    };
    const comstarService = new Background(2787, comstarInfo).disable(2800);

    const darkCaste = new Background(2784, {
      Name: 'Dark Caste',
      Cost: 700,
      Duration: 4,
      Prereq: { And: [
        { IsClanner: true },
        { Or: [
          { Stage: 2, Name: 'Clan Apprenticeship' },
          { Stage: 2, Name: 'Freeborn Sibko' },
          { Stage: 2, Name: 'Trueborn Sibko' }
        ] }
      ] },
      Experience: [
        attributeXP(Attribute.Body, 25),
        attributeXP(Attribute.Dexterity, 25),
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Distrust of Inner Sphere', Quantity: 75 },
        traitXP(Trait.Reputation, -100),
        traitXP(Trait.Wealth, -25),
        { Kind: Statistic.Skill, Skill: Skill.Acting, Quantity: 30 },
        { Kind: Statistic.Skill, Skill: Skill.Disguise, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.EscapeArtist, Quantity: 50 },
        { Or: EnumMap(Gunnery).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill })), Quantity: 75 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 60 },
        { Or: EnumMap(Navigation).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill })), Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 40 },
        { Or: EnumMap(Piloting).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill })), Quantity: 20 },
        { Or: EnumMap(Prestidigitation).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Prestidigitation, Subskill })), Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: 'Clan', Quantity: -25 },
        { Kind: Statistic.Skill, Skill: Skill.Running, Quantity: 30 },
        { Kind: Statistic.Skill, Skill: Skill.Stealth, Quantity: 40 },
        { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 45 },
        { Or: EnumMap(Technician).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Technician, Subskill })), Quantity: 45 },
        { Or: EnumMap(Technician).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Technician, Subskill })), Quantity: 25 },
        flexibleXP(115)
      ],
      Citation: stage4Citation(76)
    });

    const goliathSeeker = new Background(2851, {
      Name: 'Goliath Scorpion Seeker',
      Cost: 700,
      Duration: 4,
      Prereq: { And: [
        { IsClanner: true },
        { Affiliation: 'Clan Goliath Scorpion' },
        { Field: 'Clan Warrior Caste' }
      ] },
      Experience: [
        traitXP(Trait.Connections, 75),
        traitXP(Trait.InForLife, -25),
        { Kind: Statistic.Skill, Skill: Skill.Appraisal, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 65 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Archaeology', Quantity: 55 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Star League History', Quantity: 60 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Pre-Star League History', Quantity: 35 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 35 },
        { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General, Quantity: 40 },
        { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Space, Quantity: 35 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 40 },
        { Kind: Statistic.Skill, Skill: Skill.ZeroGOperations, Quantity: 25 },
        flexibleXP(160)
      ],
      Citation: stage4Citation(77, ['At least 100 XP from flexible XP must be applied to Attributes or Traits.'])
    }).disable(3101);

    const postgraduate = new Background(2398, {
      Name: 'Postgraduate Studies',
      Cost: 700,
      Duration: 4,
      Prereq: { And: [
        { Stage: 3, Name: 'University' },
        { Not: { Affiliation: 'Minor Periphery' } }
      ] },
      Experience: [
        attributeXP(Attribute.Intelligence, 50),
        attributeXP(Attribute.Willpower, -50),
        traitXP(Trait.Connections, 75),
        traitXP(Trait.ExtraIncome, 25),
        traitXP(Trait.Wealth, -100),
        { Kind: Statistic.Skill, Skill: Skill.Appraisal, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Any Academic', Quantity: 120 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 85 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: 85 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 35 },
        { Kind: Statistic.Skill, Skill: Skill.Training, Quantity: 75 },
        { Kind: Statistic.Skill, Skill: Skill.ZeroGOperations, Quantity: 25 },
        flexibleXP(175)
      ],
      Citation: stage4Citation(79, ['At least 100 flexible XP must be applied to up to four Skills from the Stage 3 University fields.'])
    });

    const protoMechClanRequirement: Requirement = {
      Or: [
        'Clan Blood Spirit',
        'Clan Fire Mandrill',
        'Clan Goliath Scorpion',
        "Clan Hell's Horses",
        'Clan Snow Raven'
      ].map<Requirement>(Affiliation => ({ Affiliation }))
    };
    const protoMechPilot = new Background(3060, {
      Name: 'ProtoMech Pilot Training',
      Cost: 600,
      Duration: 2,
      Prereq: { And: [
        protoMechClanRequirement,
        { IsClanner: true },
        { Field: 'Clan Warrior Caste' },
        { Kind: Statistic.Trait, Trait: Trait.Phenotype, Phenotype: Phenotype.Aerospace, Op: '>', Level: 0 },
        { Kind: Statistic.Trait, Trait: Trait.Implant, Op: '>', Level: 0 },
        { Not: { Kind: Statistic.Trait, Trait: Trait.CombatParalysis, Op: '>', Level: 0 } },
        { Not: { Kind: Statistic.Trait, Trait: Trait.GlassJaw, Op: '>', Level: 0 } },
        { Not: { Kind: Statistic.Trait, Trait: Trait.LostLimb, Op: '>', Level: 0 } },
        { Not: { Kind: Statistic.Trait, Trait: Trait.PoorHearing, Op: '>', Level: 0 } },
        { Not: { Kind: Statistic.Trait, Trait: Trait.PoorVision, Op: '>', Level: 0 } },
        { Not: { Kind: Statistic.Trait, Trait: Trait.SlowLearner, Op: '>', Level: 0 } }
      ] },
      Experience: [
        attributeXP(Attribute.Reflexes, 50),
        traitXP(Trait.FastLearner, 50),
        traitXP(Trait.Toughness, 80),
        traitXP(Trait.VehicleLevel, 75),
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Chemical Addiction', Quantity: -80 },
        traitXP(Trait.Implant, 150),
        traitXP(Trait.Reputation, -75),
        { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Soldier', Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.EscapeArtist, Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Neural Implants', Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 30 },
        { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Infantry, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Land, Quantity: 50 },
        anySkills(5, 25),
        flexibleXP(30)
      ],
      Citation: stage4Citation(79, ['The 125 XP ProtoMech Warrior Field allotment is represented as five generic 25 XP Skill picks.'])
    });

    const scientistChoices: BackgroundOption[] = [
      {
        Name: 'Fast Learner',
        Experience: [traitXP(Trait.FastLearner, 75)],
        Citation: stage4Citation(79)
      },
      {
        Name: 'Combat Paralysis',
        Experience: [traitXP(Trait.CombatParalysis, -75)],
        Citation: stage4Citation(79)
      }
    ];
    const scientistSpecialtyChoices: BackgroundOption[] = [
      {
        Name: 'Natural Aptitude: Interest',
        Experience: [{
          Kind: Statistic.Trait, Trait: Trait.NaturalAptitude, Skill: Skill.Interest, Quantity: 75
        }],
        Citation: stage4Citation(79)
      },
      {
        Name: 'Natural Aptitude: Science',
        Experience: [{
          Kind: Statistic.Trait, Trait: Trait.NaturalAptitude, Skill: Skill.Science, Quantity: 75
        }],
        Citation: stage4Citation(79)
      },
      {
        Name: 'Dark Secret',
        Experience: [traitXP(Trait.DarkSecret, -75)],
        Citation: stage4Citation(79)
      }
    ];
    const scientistOptions = scientistChoices.flatMap(choice => scientistSpecialtyChoices.map(specialty => ({
      Name: `${choice.Name} / ${specialty.Name}`,
      Experience: [...choice.Experience, ...specialty.Experience],
      Citation: stage4Citation(79)
    })));
    const scientistCasteService = new Background(2784, {
      Name: 'Scientist Caste Service',
      Cost: 1200,
      Duration: 4,
      Prereq: { And: [{ IsClanner: true }, { Field: 'Scientist Caste' }] },
      Experience: [
        attributeXP(Attribute.Intelligence, 75),
        attributeXP(Attribute.Willpower, 50),
        attributeXP(Attribute.Body, -75),
        { Kind: Statistic.Skill, Skill: Skill.Acting, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Administration, Quantity: 75 },
        { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Scientist', Quantity: 100 },
        { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 70 },
        { Kind: Statistic.Skill, Skill: Skill.Cryptography, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Clan Genetics', Quantity: 85 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 75 },
        { Kind: Statistic.Skill, Skill: Skill.Investigation, Quantity: 95 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 45 },
        { Kind: Statistic.Skill, Skill: Skill.Leadership, Quantity: 35 },
        { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General, Quantity: 65 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 85 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 65 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: 'Any Clan', Quantity: 35 },
        { Kind: Statistic.Skill, Skill: Skill.Science, Subskill: '*', Quantity: 85 },
        { Kind: Statistic.Skill, Skill: Skill.Training, Quantity: 85 },
        flexibleXP(50)
      ],
      Options: scientistOptions,
      Citation: stage4Citation(79)
    });

    const solarisInsider = new Background(2398, {
      Name: 'Solaris Insider',
      Cost: 825,
      Duration: 4,
      Prereq: { Or: [
        { Stage: 3, Name: 'Solaris Stable Internship' },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Op: '>=', Exp: 200 }
      ] },
      Experience: [
        attributeXP(Attribute.Willpower, 50),
        attributeXP(Attribute.Charisma, 45),
        attributeXP(Attribute.Edge, 50),
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Gambling', Quantity: -75 },
        traitXP(Trait.Connections, 150),
        traitXP(Trait.Enemy, -200),
        traitXP(Trait.Fit, 50),
        traitXP(Trait.Property, 75),
        traitXP(Trait.Reputation, 100),
        traitXP(Trait.Wealth, 100),
        { Kind: Statistic.Skill, Skill: Skill.Administration, Quantity: 30 },
        { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.EscapeArtist, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Forgery, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Solaris Games', Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Solaris Night Life', Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 15 },
        { Or: EnumMap(Prestidigitation).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Prestidigitation, Subskill })), Quantity: 15 },
        { Or: EnumMap(SecuritySystem).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.SecuritySystem, Subskill })), Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Stealth, Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: 'Solaris VII', Quantity: 25 },
        anySkills(6, 25),
        flexibleXP(100)
      ],
      Citation: stage4Citation(79, ['The six 25 XP field Skills are represented as generic Skill picks.'])
    });

    const solarisGames = new Background(2398, {
      Name: 'Solaris VII Games',
      Cost: 900,
      Duration: 4,
      Prereq: { Or: [
        { Stage: 3, Name: 'Solaris Stable Internship' },
        { Stage: 4, Name: 'Tour of Duty' },
        { Field: 'MechWarrior, Cavalry, or Battle Armor training' }
      ] },
      Experience: [
        attributeXP(Attribute.Edge, 100),
        anyAttributes(1, 100),
        traitXP(Trait.Bloodmark, -25),
        { Or: [
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Gambling' },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: '*' }
        ], Quantity: -50 },
        traitXP(Trait.Enemy, -250),
        traitXP(Trait.Reputation, 150),
        { Pick: { Count: 3, Options: [
          Trait.CustomVehicle,
          Trait.DesignQuirk,
          Trait.Equipped,
          Trait.ExtraIncome,
          Trait.Property,
          Trait.TechEmpathy,
          Trait.VehicleLevel
        ].map<Stat>(Trait => ({ Kind: Statistic.Trait, Trait })) }, Quantity: 100 },
        { Kind: Statistic.Skill, Skill: Skill.Acting, Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Administration, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.EscapeArtist, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Solaris Games', Quantity: 30 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Solaris Night Life', Quantity: 35 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: 'Solaris VII', Quantity: 25 },
        anySkills(6, 45),
        flexibleXP(125)
      ],
      Citation: stage4Citation(79, ['Repeated-module In For Life XP and Tech/Military field restrictions on Skill picks are not modeled.'])
    });

    const thinkTank = new Background(2398, {
      Name: 'Think Tank',
      Cost: 900,
      Duration: 4,
      Prereq: { And: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op: '>=', Level: 7 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Op: '>=', Level: 3 },
        { Or: ['Analysis', 'Doctor', 'Engineer', 'Military Scientist'].map<Requirement>(Field => ({ Field })) }
      ] },
      Experience: [
        attributeXP(Attribute.Strength, -75),
        attributeXP(Attribute.Body, -75),
        attributeXP(Attribute.Intelligence, 90),
        attributeXP(Attribute.Willpower, 75),
        traitXP(Trait.Connections, 100),
        { Kind: Statistic.Trait, Trait: Trait.ExceptionalAttribute, Attribute: Attribute.Intelligence, Quantity: 75 },
        traitXP(Trait.Rank, 75),
        traitXP(Trait.Wealth, 100),
        traitXP(Trait.InForLife, -100),
        { Kind: Statistic.Skill, Skill: Skill.Administration, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Any Academic', Quantity: 120 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 85 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 30 },
        { Kind: Statistic.Skill, Skill: Skill.Science, Subskill: '*', Quantity: 30 },
        { Or: EnumMap(Technician).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Technician, Subskill })), Quantity: 30 },
        { Kind: Statistic.Skill, Skill: Skill.Training, Quantity: 50 },
        flexibleXP(190)
      ],
      Citation: stage4Citation(80, ['The restriction to non-military, non-combat Traits and Skills for flexible XP is not modeled.'])
    });

    const tourOptions = (starLeague = false): BackgroundOption[] => [
      {
        Name: 'Periphery Tour',
        Prereq: { IsPerifphery: true },
        Cost: 700,
        Experience: [
          anyAttributes(1, 50),
          traitXP(Trait.Enemy, -50),
          traitXP(Trait.Toughness, 50),
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Leadership, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General, Quantity: 30 },
          { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 15 },
          anySkills(6, 25)
        ],
        Citation: stage4Citation(80, ['The “up to six” existing Military Skills limitation is approximated with six generic Skill picks.'])
      },
      {
        Name: 'Inner Sphere Tour',
        Prereq: starLeague
          ? { And: [{ IsInner: true }, { Not: { Affiliation: 'Star League Defense Force' } }] }
          : { IsInner: true },
        Cost: 800,
        Experience: [
          anyAttributes(2, 50),
          traitXP(Trait.Rank, 50),
          { Or: [
            { Kind: Statistic.Trait, Trait: Trait.Equipped },
            { Kind: Statistic.Trait, Trait: Trait.VehicleLevel }
          ], Quantity: 50 },
          { Or: [
            { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: '*' },
            { Kind: Statistic.Trait, Trait: Trait.Unlucky }
          ], Quantity: -50 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Leadership, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 20 },
          anySkills(7, 25)
        ],
        Citation: stage4Citation(80)
      },
      {
        Name: 'Clan Tour',
        Prereq: starLeague
          ? { Or: [{ IsClanner: true }, { Affiliation: 'Star League Defense Force' }] }
          : { IsClanner: true },
        Cost: 1000,
        Experience: [
          anyAttributes(2, 75),
          traitXP(starLeague ? Trait.Rank : Trait.Bloodname, 50),
          traitXP(Trait.CombatSense, 75),
          traitXP(Trait.Enemy, -75),
          { Or: [
            { Kind: Statistic.Trait, Trait: Trait.Equipped },
            { Kind: Statistic.Trait, Trait: Trait.VehicleLevel }
          ], Quantity: 75 },
          { Or: EnumMap(Communications).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Communications, Subskill })), Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 20 },
          { Or: EnumMap(Technician).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Technician, Subskill })), Quantity: 10 },
          anySkills(10, 25)
        ],
        Citation: stage4Citation(80)
      }
    ];
    const tourOfDutyInfo: BackgroundInfo = {
      Name: 'Tour of Duty',
      Cost: 700,
      Duration: 3,
      Prereq: { Field: 'Military Skill Field' },
      Experience: [
        traitXP(Trait.Connections, 25),
        { Or: [
          { Kind: Statistic.Trait, Trait: Trait.Equipped },
          { Kind: Statistic.Trait, Trait: Trait.VehicleLevel }
        ], Quantity: 100 },
        { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Soldier', Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 40 },
        { Or: EnumMap(Navigation).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill })), Quantity: 40 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 40 }
      ],
      Options: tourOptions(),
      Citation: stage4Citation(80)
    };
    const tourOfDuty = new Background(2398, tourOfDutyInfo)
      .update(2571, { Options: tourOptions(true) })
      .update(2781, { Options: tourOptions() })
      .update(3100, { Duration: 5 })
      .update(3132, { Duration: 3 });

    const starLeagueDome = new Background(2571, {
      Name: 'Star League Department of Mega-Engineering (DOME)',
      Cost: 900,
      Duration: 4,
      Prereq: { And: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op: '>=', Level: 7 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Op: '>=', Level: 3 },
        { Field: 'Level 2+ in Analysis, Engineer, Planetary Surveyor, or Scientist' },
        {
          Or: [
            { Affiliation: 'Terran Hegemony' },
            { And: [
              { Kind: Statistic.Trait, Trait: Trait.NaturalAptitude, Op: '>=', Level: 1 },
              { Field: 'Natural Aptitude in one of the eligible Fields' }
            ] }
          ]
        }
      ] },
      Experience: [
        attributeXP(Attribute.Strength, -75),
        attributeXP(Attribute.Body, -75),
        attributeXP(Attribute.Reflexes, 50),
        attributeXP(Attribute.Intelligence, 100),
        attributeXP(Attribute.Willpower, 50),
        attributeXP(Attribute.Edge, 50),
        traitXP(Trait.Connections, 125),
        traitXP(Trait.Equipped, 100),
        { Or: [
          { Kind: Statistic.Trait, Trait: Trait.ExceptionalAttribute, Attribute: Attribute.Intelligence },
          { Kind: Statistic.Trait, Trait: Trait.ExceptionalAttribute, Attribute: Attribute.Willpower }
        ], Quantity: 75 },
        traitXP(Trait.GTolerance, 50),
        traitXP(Trait.Introvert, -50),
        { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Engineer', Quantity: 30 },
        { Or: EnumMap(Communications).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Communications, Subskill })), Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Any Academic', Quantity: 60 },
        { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General, Quantity: 20 },
        { Or: EnumMap(Navigation).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill })), Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 20 },
        { Or: EnumMap(Piloting).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill })), Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Science, Subskill: '*', Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.SensorOperations, Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 25 },
        { Or: EnumMap(Technician).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Technician, Subskill })), Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.ZeroGOperations, Quantity: 50 },
        flexibleXP(125)
      ]
    }).disable(2781);

    const policeTraitChoices: BackgroundOption[] = [
      {
        Name: 'Attractive and Fit',
        Experience: [traitXP(Trait.Attractive, 50), traitXP(Trait.Fit, 50)],
        Citation: stage4Citation(80)
      },
      {
        Name: 'Attractive and Dependent',
        Experience: [traitXP(Trait.Attractive, 50), traitXP(Trait.Dependent, -50)],
        Citation: stage4Citation(80)
      },
      {
        Name: 'Handicap and Fit',
        Experience: [traitXP(Trait.Handicap, -50), traitXP(Trait.Fit, 50)],
        Citation: stage4Citation(80)
      },
      {
        Name: 'Handicap and Dependent',
        Experience: [traitXP(Trait.Handicap, -50), traitXP(Trait.Dependent, -50)],
        Citation: stage4Citation(80)
      }
    ];
    const serveAndProtect = new Background(2398, {
      Name: 'To Serve and Protect',
      Cost: 900,
      Duration: 4,
      Prereq: { Or: [
        { Field: 'Police Officer' },
        { Field: 'Police Tactical Officer' },
        { Field: 'Detective' }
      ] },
      Experience: [
        attributeXP(Attribute.Body, 100),
        attributeXP(Attribute.Reflexes, 100),
        attributeXP(Attribute.Willpower, 100),
        traitXP(Trait.Connections, 50),
        traitXP(Trait.Enemy, -75),
        { Kind: Statistic.Skill, Skill: Skill.Administration, Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 35 },
        { Kind: Statistic.Skill, Skill: Skill.Cryptography, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Interrogation, Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Investigation, Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Leadership, Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General, Quantity: 30 },
        { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 45 },
        { Or: EnumMap(Navigation).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill })), Quantity: 35 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 45 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.SmallArms, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 45 },
        { Kind: Statistic.Skill, Skill: Skill.SupportWeapons, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Infantry, Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Training, Quantity: 10 },
        anySkills(4, 25),
        flexibleXP(50)
      ],
      Options: policeTraitChoices,
      Citation: stage4Citation(80, ['The four 25 XP Skills from Police/Police Tactical/Detective Fields are represented as generic Skill picks.'])
    });

    const travel = new Background(2398, {
      Name: 'Travel',
      Cost: 700,
      Duration: 6,
      Prereq: { And: [
        { Not: { Kind: Statistic.Trait, Trait: Trait.TDS, Op: '>', Level: 0 } },
        { Or: [
          { Kind: Statistic.Trait, Trait: Trait.ExtraIncome, Op: '>=', Level: 2 },
          { Kind: Statistic.Trait, Trait: Trait.Wealth, Op: '>=', Level: 2 }
        ] }
      ] },
      Experience: [
        attributeXP(Attribute.Intelligence, 45),
        attributeXP(Attribute.Edge, 45),
        { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: '*', Quantity: 35 },
        { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: 'Cooking', Quantity: 30 },
        { Kind: Statistic.Skill, Skill: Skill.Climbing, Quantity: 35 },
        { Or: EnumMap(Driving).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Driving, Subskill })), Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 75 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 45 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '!', Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 35 },
        { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Swimming, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.ZeroGOperations, Quantity: 50 },
        flexibleXP(110)
      ],
      Citation: stage4Citation(80)
    });

    this.Backgrounds[4].push(
      clanWatch,
      clanWarriorWashout,
      cloister,
      comstarService,
      darkCaste,
      goliathSeeker,
      postgraduate,
      protoMechPilot,
      scientistCasteService,
      solarisInsider,
      solarisGames,
      thinkTank,
      tourOfDuty,
      starLeagueDome,
      serveAndProtect,
      travel
    );

    const backgroundAt = (name: string, year: number): Background | undefined =>
      this.Backgrounds[4].find(background => background.At((year - 2398) as Eternal)?.Name === name);
    const merchant = backgroundAt('Merchant', 2398);
    if (!merchant) throw new Error('Missing Stage 4 background: Merchant');
    const standardMerchantInfo = merchant.At(0 as Eternal);
    if (!standardMerchantInfo) throw new Error('Missing Stage 4 data for Merchant');
    const diamondSharkOption: BackgroundOption = {
      Name: 'Diamond Shark Warrior-Merchant',
      Prereq: { And: [
        { IsClanner: true },
        { Affiliation: 'Clan Diamond Shark' },
        { Field: 'Warrior or Merchant Caste' },
        { Not: { Kind: Statistic.Trait, Trait: Trait.TDS, Op: '>', Level: 0 } }
      ] },
      Cost: 1000,
      Experience: [
        attributeXP(Attribute.Willpower, 75),
        attributeXP(Attribute.Charisma, 25),
        traitXP(Trait.Enemy, -150),
        traitXP(Trait.GTolerance, 50),
        traitXP(Trait.Reputation, -35),
        traitXP(Trait.Wealth, 25),
        { Kind: Statistic.Skill, Skill: Skill.Administration, Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Merchant', Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: Communications.Conventional, Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Computers, Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 25 },
        { Or: EnumMap(Navigation).map<Stat>(Subskill => ({ Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill })), Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 20 },
        anySkills(6, 35)
      ],
      Citation: stage4Citation(78, ['Field-limited Skill choices are represented as generic Skill picks.'])
    };
    const seaFoxOption: BackgroundOption = {
      ...diamondSharkOption,
      Name: 'Sea Fox Warrior-Merchant',
      Prereq: { And: [
        { IsClanner: true },
        { Affiliation: 'Clan Sea Fox' },
        { Field: 'Warrior or Merchant Caste' },
        { Not: { Kind: Statistic.Trait, Trait: Trait.TDS, Op: '>', Level: 0 } }
      ] }
    };
    merchant.disable(2400).enable(2571, standardMerchantInfo);
    merchant.update(2784, {
      Options: [...(standardMerchantInfo.Options ?? []), diamondSharkOption]
    });
    merchant.update(2800, {
      Prereq: { Affiliation: 'Clan Diamond Shark' },
      Options: [diamondSharkOption]
    });
    merchant.update(2951, {
      Prereq: standardMerchantInfo.Prereq,
      Options: [...(standardMerchantInfo.Options ?? []), diamondSharkOption]
    });
    merchant.update(2985, {
      Options: [...(standardMerchantInfo.Options ?? []), seaFoxOption]
    });

    const unavailableDuringGoldenCentury = [
      'Agitator',
      'Combat Correspondent',
      'Covert Operations',
      "Ne'er-Do-Well",
      'Solaris Insider',
      'Solaris VII Games',
      'Travel'
    ];
    for (const name of unavailableDuringGoldenCentury) {
      const startYear = name === 'Covert Operations' ? 2788 : 2398;
      const background = backgroundAt(name, startYear);
      if (!background) throw new Error(`Missing Stage 4 background: ${name}`);
      const info = background.At((startYear - 2398) as Eternal);
      if (!info) throw new Error(`Missing Stage 4 data for ${name} in ${startYear}`);
      background.disable(2800).enable(2951, info);
    }

    comstarService.enable(2951, comstarInfo).disable(3101);
    const comstarDarkAgeExperience = [
      ...comstarSharedExperience.filter(experience =>
        !('Kind' in experience && experience.Kind === Statistic.Trait && experience.Trait === Trait.InForLife)
      ),
      traitXP(Trait.InForLife, -175),
      ...comstarOption.Experience.filter(experience =>
        !('Kind' in experience && experience.Kind === Statistic.Trait && experience.Trait === Trait.Compulsion)
      )
    ];
    comstarService.enable(3102, {
      ...comstarInfo,
      Name: 'ComStar Service',
      Prereq: { Affiliation: 'ComStar' },
      Experience: comstarDarkAgeExperience,
      Options: []
    });

    cloister.update(3101, {
      Cost: 600,
      Prereq: { And: [
        { IsClanner: true },
        { IsInner: true },
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op: '>=', Level: 5 },
        { Field: 'Clan Warrior' },
        { Or: [
          { Affiliation: 'Clan Cloud Cobra' },
          { Kind: Statistic.Trait, Trait: Trait.Connections, Op: '>=', Level: 2 }
        ] }
      ] },
      Experience: [...cloisterInfo.Experience, traitXP(Trait.Reputation, -100)]
    });
  }

  public At(when: number, stage: Exclude<Stage, 0 | 3>): BackgroundInfo[] {
    return this.Backgrounds[stage].flatMap(aff => aff.At((when - 2398) as Eternal) ?? [])
  }
}
