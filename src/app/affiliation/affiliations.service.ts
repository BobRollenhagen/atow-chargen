import { Affiliation, AffiliationInfo, Subaffiliation } from './affiliation';
import { Statistic, Trait, Skill, Attribute, Stat, Eternal, Book, EnumMap, Communications, AnimalHandling, Technician, ThrownWeapons, Experience } from '../utils/common';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AffiliationsService {
  Affiliations: Affiliation[] = []
  constructor() { 
    const CapellanPrimaryLanguage: Stat & { Skill: Skill.Language, Kind: Statistic.Skill, Subskill: string } = {
      Skill: Skill.Language,
      Subskill: 'Mandarin Chinese',
      Kind: Statistic.Skill };
    const CapellanSecondaryLanguages: (Stat & { Skill: Skill.Language, Kind: Statistic.Skill, Subskill: string })[] = 
      ['Russian', 'Cantonese', 'Vietnamese', 'English'].map(lang => { return {
        Skill: Skill.Language,
        Subskill: lang,
        Kind: Statistic.Skill }});
    const CapellanProtocol:  Stat & { Skill: Skill.Protocol, Kind: Statistic.Skill, Subskill: string } = {
      Skill: Skill.Protocol,
      Subskill: 'Capellan',
      Kind: Statistic.Skill };

    const FedSunsPrimaryLanguage: Stat & { Skill: Skill.Language, Kind: Statistic.Skill, Subskill: string } = {
      Skill: Skill.Language,
      Subskill: 'English',
      Kind: Statistic.Skill };
    const FedSunsSecondaryLanguages: (Stat & { Skill: Skill.Language, Kind: Statistic.Skill, Subskill: string })[] = 
      ['French', 'German', 'Hindi', 'Russian'].map(lang => { return {
        Skill: Skill.Language,
        Subskill: lang,
        Kind: Statistic.Skill }});
    const FedSunsProtocol:  Stat & { Skill: Skill.Protocol, Kind: Statistic.Skill, Subskill: string } = {
      Skill: Skill.Protocol,
      Subskill: 'FedSuns',
      Kind: Statistic.Skill };

    const DCProtocol:  Stat & { Skill: Skill.Protocol, Kind: Statistic.Skill, Subskill: string } = {
      Skill: Skill.Protocol,
      Subskill: 'Combine',
      Kind: Statistic.Skill };
    const DCPrimaryLanguage: Stat & { Skill: Skill.Language, Kind: Statistic.Skill, Subskill: string } = {
      Skill: Skill.Language,
      Subskill: 'Japanese',
      Kind: Statistic.Skill };
    const DCSecondaryLanguages: (Stat & { Skill: Skill.Language, Kind: Statistic.Skill, Subskill: string })[] = 
      ['English', 'Swedenese', 'Arabic'].map(lang => { return {
        Skill: Skill.Language,
        Subskill: lang,
        Kind: Statistic.Skill }});

    const LyranPrimaryLanguage: Stat & { Skill: Skill.Language, Kind: Statistic.Skill, Subskill: string } = {
      Skill: Skill.Language,
      Subskill: 'TODO',
      Kind: Statistic.Skill };
    const LyranSecondaryLanguages: (Stat & { Skill: Skill.Language, Kind: Statistic.Skill, Subskill: string })[] = 
      [].map(lang => { return {
        Skill: Skill.Language,
        Subskill: lang,
        Kind: Statistic.Skill }});
    const LyranProtocol:  Stat & { Skill: Skill.Protocol, Kind: Statistic.Skill, Subskill: string } = {
      Skill: Skill.Protocol,
      Subskill: 'Lyran',
      Kind: Statistic.Skill };

    const FWLPrimaryLanguage: Stat & { Skill: Skill.Language, Kind: Statistic.Skill, Subskill: string } = {
      Skill: Skill.Language,
      Subskill: 'TODO',
      Kind: Statistic.Skill };
    const FWLSecondaryLanguages: (Stat & { Skill: Skill.Language, Kind: Statistic.Skill, Subskill: string })[] = 
      [].map(lang => { return {
        Skill: Skill.Language,
        Subskill: lang,
        Kind: Statistic.Skill }});
    const FWLProtocol:  Stat & { Skill: Skill.Protocol, Kind: Statistic.Skill, Subskill: string } = {
      Skill: Skill.Protocol,
      Subskill: 'FWL',
      Kind: Statistic.Skill };

    const RotSProtocol:  Stat & { Skill: Skill.Protocol, Kind: Statistic.Skill, Subskill: string } = {
      Skill: Skill.Protocol,
      Subskill: 'Repub. o/t Sphere',
      Kind: Statistic.Skill };

    const CanopianPrimaryLanguage: Stat & { Skill: Skill.Language, Kind: Statistic.Skill, Subskill: string } = {
      Skill: Skill.Language,
      Subskill: 'TODO',
      Kind: Statistic.Skill };
    const CanopianSecondaryLanguages: (Stat & { Skill: Skill.Language, Kind: Statistic.Skill, Subskill: string })[] = 
      [].map(lang => { return {
        Skill: Skill.Language,
        Subskill: lang,
        Kind: Statistic.Skill }});
    const CanopianProtocol:  Stat & { Skill: Skill.Protocol, Kind: Statistic.Skill, Subskill: string } = {
      Skill: Skill.Protocol,
      Subskill: 'Canopian',
      Kind: Statistic.Skill }

    const capellan = new Affiliation(2398, { Name: 'Capellan Confideration',
      Cost: 150,
      PrimaryLanguage: CapellanPrimaryLanguage,
      SecondaryLanguages: CapellanSecondaryLanguages,
      Protocol: CapellanProtocol,
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: -100 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.ExceptionalAttribute, Attribute: Attribute.Edge, Quantity: 50 },
        { Or: CapellanSecondaryLanguages, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 15 },
        { ...CapellanProtocol, Quantity: 15 }],
      ChildLabor: true,
      IsInner: true,
      Citation: {
        Book: Book.EraReport2750,
        Page: 150 }
    }).AddRegion(2398, { Name:'Andurien Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 }, 
        { Kind: Statistic.Trait, Trait: Trait.Patient, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -75 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 25 },
        { ...CapellanProtocol, Quantity: 15 },
        { ...FWLProtocol, Quantity: 15 }],
      Citation: {
        Book: Book.EraReport2750,
        Page: 150 }
    }).AddRegion(2398, { Name: 'Capella Commonality',
      Experience:  [
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 55 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 10 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 10 },
        { Or: ['Russian', 'English'].map<Stat>(lang => { return { Kind:Statistic.Skill, Skill: Skill.Language, Subskill: lang }}), Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 20 }],
      Citation: {
        Book: Book.EraReport2750,
        Page: 150 }
    }).AddRegion(2398, { Name: 'Chesterson Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: 45 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Introvert, Quantity: -25 },
        { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -50 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: 'Russian', Quantity: 15 },
        { Or: [ FedSunsPrimaryLanguage, ...FedSunsSecondaryLanguages ], Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Chesterton History', Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 20 },
        { ...CapellanProtocol, Quantity: 20 }],
      Citation: {
        Book: Book.EraReport2750,
        Page: 150 }
    }).AddRegion(2398, { Name: 'St. Ives Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 25 },
        { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: '*', Quantity: 10 },
        { Or: EnumMap(Communications).map(skill => { return { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: skill }}), Quantity: 15 },
        { Or: CapellanSecondaryLanguages, Quantity: 10 },
        { Or: [ FedSunsPrimaryLanguage, ...FedSunsSecondaryLanguages ], Quantity: 25 },
        { ...CapellanProtocol, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Training, Quantity: 25 }],
      Citation: {
        Book: Book.EraReport2750,
        Page: 150 }
    }).AddRegion(2398, { Name: 'Sarna Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Citizenship, Quantity: 10 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Capellan History', Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 10 },
        { ...CapellanProtocol, Quantity: 5 }],
      Citation: {
        Book: Book.EraReport2750,
        Page: 150 }
    }).AddRegion(2398, { Name: 'Sian Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 85 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of Non-Capellans', Quantity: -125 },
        { Kind: Statistic.Trait, Trait: Trait.Citizenship, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 40 },
        { Or: CapellanSecondaryLanguages, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Capellan History', Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 10 },
        { ...CapellanProtocol, Quantity: 10 }],
      Citation: {
        Book: Book.EraReport2750,
        Page: 150 }
    }).AddRegion(2398, { Name: 'Tikonov Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: 25 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Introvert, Quantity: -25 },
        { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -50 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: 'Russian', Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Tikonov History', Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 20 },
        { ...CapellanProtocol, Quantity: 20 }],
      Citation: {
        Book: Book.EraReport2750,
        Page: 150 }
    }).RemoveRegion(2898, 'Andurien Commonality', {
      Book: Book.BestGuess,
      Page: 0,
      Notes: ['This is a best guess from data I could figure on sarna.net']
    }).RemoveRegion(3028, 'Liao Commonality', {
        Book: Book.EraReport3052,
        Page: 158
    }).UpdateRegion(3028, { Name: 'St. Ives Commonality',
      Cost: 125,
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 25 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger:'Paranoia', Quantity: 100 },
        { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -100 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 55 },
        { Or: [ FedSunsPrimaryLanguage, ...FedSunsSecondaryLanguages ], Quantity: 15 },
        { ...CapellanProtocol, Quantity: -15 },
        { ...FedSunsProtocol, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: '*', Quantity: 5 }],
      Citation: {
        Book: Book.EraReport3052,
        Page: 158
      }}, 'St. Ives Compact'
    ).RemoveRegion(3040, 'Chesterson Commonality', {
      Book: Book.BestGuess,
      Page: 0,
      Notes: ['This is a best guess from data I could figure on sarna.net']
    });
    capellan.Update(3052, {
        Cost: 100,
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 75 },
          { Kind: Statistic.Trait, Trait: Trait.ExceptionalAttribute, Attribute: Attribute.Edge, Quantity: 50 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Paranoia', Quantity: -150 },
          { Or: CapellanSecondaryLanguages, Quantity: 20 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 15 },
          { ...CapellanProtocol, Quantity: 15 }],
        Citation: {
          Book: Book.EraReport3052,
          Page: 158 }
    }).UpdateRegion(3052, { Name: 'Capella Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 10 }],
      Citation: {
        Book: Book.EraReport3052,
        Page: 158 }
    }).UpdateRegion(3052, { Name: 'Sian Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 100 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger:'Hatred of Non-Capellans', Quantity: -175 },
        { Kind: Statistic.Trait, Trait: Trait.Citizenship, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 30 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill:'Capellan History', Quantity: 30 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 15 },
        { ...CapellanProtocol, Quantity: 15 },
        { Or: CapellanSecondaryLanguages, Quantity: 10 }],
      Citation: {
        Book: Book.EraReport3052,
        Page: 158 }
    }).AddRegion(3057, { Name: 'Liao Commonality',
      Cost: 125,
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: 50 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger:'Paranoia', Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -50 },
        { Or: [...new Set([ FedSunsPrimaryLanguage, ...FedSunsSecondaryLanguages, LyranPrimaryLanguage, ...LyranSecondaryLanguages ])], Quantity: 25 },
        { Or: [FedSunsProtocol, LyranProtocol], Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: '*', Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 15 }],
      Citation: {
        Book: Book.EraReport3062,
        Page: 152 }
    });
    capellan.Update(3062, {
      Cost: 125,
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 75 },
        { Kind: Statistic.Trait, Trait: Trait.ExceptionalAttribute, Attribute: Attribute.Edge, Quantity: 75 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Paranoia', Quantity: -150 },
        { Or: CapellanSecondaryLanguages, Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 15 },
        { ...CapellanProtocol, Quantity: 15 }],
      Citation: {
        Book: Book.EraReport3062,
        Page: 152 }
    }).RemoveRegion(3062, 'St. Ives Compact', {
      Book: Book.EraReport3062,
      Page: 152,
    }).UpdateRegion(3062, { Name: 'Capella Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 55 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 10 },
        { Or: [ FedSunsPrimaryLanguage, ...FedSunsSecondaryLanguages ], Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 5 }],
      Citation: {
        Book: Book.EraReport3062,
        Page: 152 }
    }).UpdateRegion(3062, { Name: 'Sian Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 85 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger:'Hatred of Non-Capellans', Quantity: -155 },
        { Kind: Statistic.Trait, Trait: Trait.Citizenship, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 40 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill:'Capellan History', Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 10 },
        { ...CapellanProtocol, Quantity: 15 },
        { Or: CapellanSecondaryLanguages, Quantity: 10 }],
      Citation: {
        Book: Book.EraReport3062,
        Page: 152
      }
    }).AddRegion(3062, { Name: 'Victoria Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 35 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -50 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 15 }],
      Citation: {
        Book: Book.EraReport3062,
        Page: 152 }
    });
    capellan.Update(3076, {
      Cost: 150,
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.ExceptionalAttribute, Attribute: Attribute.Edge, Quantity: 100 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Paranoia', Quantity: -100 },
        { Or: CapellanSecondaryLanguages, Quantity: 10 },
        { ...CapellanProtocol, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 5 }],
      Citation: {
        Book: Book.ATimeOfWar,
        Page: 54 }
    }).UpdateRegion(3076, { Name: 'Capella Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 15 },
        { Or: [ FedSunsPrimaryLanguage, ...FedSunsSecondaryLanguages ], Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 5 }],
      Citation: {
        Book: Book.ATimeOfWar,
        Page: 54 }
    }).UpdateRegion(3076, { Name: 'Liao Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -25 },
        { Or: [...new Set([ FedSunsPrimaryLanguage, ...FedSunsSecondaryLanguages, LyranPrimaryLanguage, ...LyranSecondaryLanguages ])], Quantity: 15 },
        { Or: [FedSunsProtocol, LyranProtocol], Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: '*', Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 15 }],
      Citation: {
        Book: Book.ATimeOfWar,
        Page: 54 }
    }).UpdateRegion(3076, { Name: 'Sian Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 75 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of FedSuns', Quantity: -135 },
        { Kind: Statistic.Trait, Trait: Trait.Citizenship, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill:'Capellan History', Quantity: 10 },
        { ...CapellanProtocol, Quantity:15 },
        { Or: CapellanSecondaryLanguages, Quantity: 10 }],
      Citation: {
        Book: Book.ATimeOfWar,
        Page: 54 }
    }).AddRegion(3076, { Name: 'St. Ives Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -100 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 50 },
        { Or: [FedSunsPrimaryLanguage, ...FedSunsSecondaryLanguages], Quantity: 15 },
        { ...CapellanProtocol, Quantity: -15 },
        { ...FedSunsProtocol, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: '*', Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 10 }],
      Citation: {
        Book: Book.ATimeOfWar,
        Page: 54 }
    }).UpdateRegion(3076, { Name: 'Victoria Commonality',
    Experience: [
      { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 35 },
      { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 50 },
      { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -50 },

      { Kind: Statistic.Skill, Skill: Skill.Language, Subskill:'*', Quantity: 15 },
      { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 10 },
      { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 15 }],
    Citation: {
      Book: Book.ATimeOfWar,
      Page: 54}
    }).UpdateRegion(3085, { Name: 'Capella Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 10 }],
      Citation: {
        Book: Book.FieldManual3085,
        Page: 233,
        Notes: ["Book uses name 'Capellan Commonality'"] }
    }).RemoveRegion(3085, 'Sarna Commonality',{
      Book: Book.FieldManual3085,
      Page: 233
    }).UpdateRegion(3085, { Name: 'Liao Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: 50 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: 25 },
        { Kind: Statistic.Trait, Trait: Trait.Citizenship, Quantity: 15 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: "Hatred of the Republic of the Sphere", Quantity: -50 },
        { Or: [...new Set([ FedSunsPrimaryLanguage, ...FedSunsSecondaryLanguages, 
                            LyranPrimaryLanguage, ...LyranSecondaryLanguages,
                            FWLPrimaryLanguage, ...FWLSecondaryLanguages  ])], Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 20 }],
      Citation: {
        Book: Book.FieldManual3085,
        Page: 233 }
    }, 'Sarna Commonality'
    ).UpdateRegion(3085, { Name: 'Sian Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 75 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of FedSuns', Quantity: -75 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of Republic of the Sphere', Quantity: -60 },
        { Kind: Statistic.Trait, Trait: Trait.Citizenship, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill:'Capellan History', Quantity: 10 },
        { ...CapellanProtocol, Quantity:15 },
        { Or: CapellanSecondaryLanguages, Quantity: 10 }],
      Citation: {
        Book: Book.FieldManual3085,
        Page: 233 }
    }).UpdateRegion(3085, { Name: 'St. Ives Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Citizenship, Quantity: 25 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of FedSuns', Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -10 },
        { Or: [ FedSunsPrimaryLanguage, ...FedSunsSecondaryLanguages ], Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Art, Subskill:'*', Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 10 }],
      Citation: {
        Book: Book.FieldManual3085,
        Page: 233 }
    }).AddRegion(3135, { Name: 'Chesterton Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 15 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 15 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 15 },
        { Or: FedSunsSecondaryLanguages, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 10 },
        { Or: [CapellanProtocol, RotSProtocol], Quantity: 10 }],
      Citation: {
        Book: Book.EraReport3145,
        Page: 184,
        Notes: ["also see pg. 185"] }
    }).UpdateRegion(3135, { Name: 'Tikonov Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 10 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 20 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: 'Russian', Quantity: 15 },
        { Or: [CapellanProtocol, RotSProtocol], Quantity: 10 }],
      Citation: {
        Book: Book.EraReport3145,
        Page: 184,
        Notes: ["also see pg. 185"] }
    }).UpdateRegion(3145, { Name: 'Capella Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 20 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 10 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 20 },
        { Or: ['Russian', 'English'].map<Stat>(lang => { return { Kind:Statistic.Skill, Skill: Skill.Language, Subskill: lang }}), Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 10 },
        { Or: [CapellanProtocol, RotSProtocol], Quantity: 10 }],
      Citation: {
        Book: Book.EraReport3145,
        Page: 184,
        Notes: ["Book uses name 'Capellan Commonality'"] }
    }).UpdateRegion(3145, { Name: 'Sarna Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: 50 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 25 },
        { Kind: Statistic.Trait, Trait: Trait.Citizenship, Quantity: 20 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of Republic of the Sphere', Quantity: -50 },
        { Or: [...new Set([ FedSunsPrimaryLanguage, ...FedSunsSecondaryLanguages, 
                            FWLPrimaryLanguage, ...FWLSecondaryLanguages  ])], Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 20 }],
      Citation: {
        Book: Book.EraReport3145,
        Page: 184 }
    }).UpdateRegion(3145, { Name: 'Sian Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 75 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of FedSuns', Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of Republic of the Sphere', Quantity: -100 },
        { Kind: Statistic.Trait, Trait: Trait.Citizenship, Quantity: 60 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 35 },
        { Or: [...new Set([ ...CapellanSecondaryLanguages, ...CanopianSecondaryLanguages ])], Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill:'Canopian History', Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill:'Capellan History', Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 10 },
        { ...CanopianProtocol, Quantity: 5 },
        { ...CapellanProtocol, Quantity: 10 }],
      Citation: {
        Book: Book.EraReport3145,
        Page: 184 }
    }).UpdateRegion(3145, { Name: 'St. Ives Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Citizenship, Quantity: 30 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of Republic of the Sphere', Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 10 },
        { Or: [ FedSunsPrimaryLanguage, ...FedSunsSecondaryLanguages ], Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Art, Subskill:'*', Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 10 }],
      Citation: {
        Book: Book.EraReport3145,
        Page: 184 }
    }).UpdateRegion(3145, { Name: 'Victoria Commonality',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 25 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 40 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -50 },
        { Or: [ CanopianPrimaryLanguage, ...CanopianSecondaryLanguages ], Quantity: 15 },
        { Or: [...new Set([ FedSunsPrimaryLanguage, ...FedSunsSecondaryLanguages, 
                            FWLPrimaryLanguage, ...FWLSecondaryLanguages,
                            CapellanPrimaryLanguage, ...CapellanSecondaryLanguages])], Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 10 },
        { ...CanopianProtocol, Quantity: 10 },
        { ...CapellanProtocol, Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 10 }],
      Citation: {
        Book: Book.EraReport3145,
        Page: 184 }
    });
    this.Affiliations.push(capellan);

    const draconis = new Affiliation(2398, { Name: 'Draconis Combine',
      Cost: 150,
      PrimaryLanguage: DCPrimaryLanguage,
      SecondaryLanguages: DCSecondaryLanguages,
      Protocol: DCProtocol,
      Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of House Davion', Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Xenophobia', Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -25 },
          { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: 'Oral Tradition', Quantity: 25},
          { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 25 }],
      ChildLabor: true,
      IsInner: true,
      Citation: {
        Book: Book.EraReport2750,
        Page: 150 }
    }).AddRegion(2398, { Name: 'Azami',
      Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 75 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Xenophobia', Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.ThickSkinned, Quantity: 50 },
          { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -100 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: 'Arabic', Quantity: 35 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: 'Japanese', Quantity: -10 },
          { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 50 },
          { Kind: Statistic.Skill, Skill: Skill.AnimalHandling, Subskill: AnimalHandling.Riding, Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 50 }
      ],
      Citation: {
        Book: Book.EraReport2750,
        Page: 150 }
    }).AddRegion(2398, { Name: 'Benjamin District',
      Experience: [
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of House Davion', Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Xenophobia', Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Patient, Quantity: 15 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: 'Oral Tradition', Quantity: 15 },
        { Or: [ FedSunsPrimaryLanguage, ...FedSunsSecondaryLanguages ], Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.SmallArms, Quantity: 10 }
      ],
      Citation: {
        Book: Book.EraReport2750,
        Page: 150 }
    }).AddRegion(2398, { Name: 'Galedon District',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 100 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of House Davion', Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Combine History', Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Japanese History', Quantity: 15 },
        { Or: DCSecondaryLanguages, Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 25 },
      ],
      Citation: {
        Book: Book.EraReport2750,
        Page: 150 }
    }).AddRegion(2398, { Name: 'Pesht District',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 100 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: -25 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Xenophobia', Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: 'Swedenese', Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 20 },
        { Or: EnumMap(Technician).map<Stat>(sub => { return { Kind:Statistic.Skill, Skill: Skill.Technician, Subskill: sub }}), Quantity: 20 }
      ],
      Citation: {
        Book: Book.EraReport2750,
        Page: 150 }
    }).AddRegion(2398, { Name: 'Rasalhague District',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: -40 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Xenophobia', Quantity: -50 },
        { Or: ['Kurtia', 'Steiner'].map<Stat>(house => { return { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: `Hatred of House ${house}`}}), Quantity: -25},
        { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: 'Oral Tradition', Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: 'Swedenese', Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 20 },
      ],
      Citation: {
        Book: Book.EraReport2750,
        Page: 151 }
    }).UpdateRegion(3052, { Name: 'Pesht District',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 100 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: -25 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of Lyran Commonwealth', Quantity: -100 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 20 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 20 },
      ],
      Citation: {
        Book: Book.EraReport3052,
        Page: 158 }
    }).UpdateRegion(3070, { Name: 'Galedon District', Citation: { Book: Book.EraReport3062, Page: 152 } }, 'New Samarkand District');
    draconis.Update(3076, {
      Cost: 150,
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Xenophobia', Quantity: -100 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -50 },
        { Pick: { Count: 1, Options: [
          { Kind: Statistic.Trait, Trait: Trait.PainResistance },
          { Kind: Statistic.Trait, Trait: Trait.CombatSense }
          ] }, Quantity: 100 },
        { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: 'Oral Tradition', Quantity: 15},
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 15 }
      ],
      FlexibleExperience: { Quantity: 10,
        Options: [
          { Kind: Statistic.Skill, Skill: Skill.Archery },
          { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons },
          ...EnumMap(ThrownWeapons).map<Stat>(sub => { return { Kind:Statistic.Skill, Skill: Skill.ThrownWeapons, Subskill: sub }})
        ]
       },
      Citation: { Book: Book.ATimeOfWar, Page: 54 }
    }).UpdateRegion(3076, { Name: 'Azami',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 90 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Xenophobia', Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.ThickSkinned, Quantity: 100 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -25 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: 'Arabic', Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: 'Japanese', Quantity: -10 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.AnimalHandling, Subskill: AnimalHandling.Riding, Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 10 }
      ],
      Citation: { Book: Book.ATimeOfWar, Page: 54 } 
    }).UpdateRegion(3076, { Name: 'Benjamin District',
      Experience:[
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Paranoid of Combine Government', Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Patient, Quantity: 25 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 35 },
        { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: 'Oral Tradition', Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 10 }
      ],
      Citation: { Book: Book.ATimeOfWar, Page: 54 } 
    }).AddRegion(3076, { Name: 'Dieron District',
      Experience:[
        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: 50 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Xenophobia', Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 60 },
        { Kind: Statistic.Trait, Trait: Trait.Enemy, Quantity: -100 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill:'Star League History', Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: '*', Quantity: 15 }
      ],
      Citation: { Book: Book.ATimeOfWar, Page: 54 } 
    }).UpdateRegion(3076, { Name: 'New Samarkand District',
      Experience:[
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 100 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of House Davion', Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill:'Combine History', Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 10 }
      ],
      Citation: { Book: Book.ATimeOfWar, Page: 54 } 
    }).UpdateRegion(3076, { Name: 'Pesht District',
      Experience:[
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 100 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: -25 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of Clans', Quantity: -100 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 20 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 50 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 20 },
        { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 20 },
      ],
      Citation: { Book: Book.ATimeOfWar, Page: 54 } 
    }).RemoveRegion(3081, 'Dieron District', { Book: Book.FieldManual3085, Page: 233 }
    ).UpdateRegion(3085, { Name: 'Azami',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 100 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Distrust Draconis Combine', Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.ThickSkinned, Quantity: 100 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -50 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: 'Arabic', Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: 'Japanese', Quantity: -10 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.AnimalHandling, Subskill: AnimalHandling.Riding, Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 10 }
      ],
      Citation: { Book: Book.FieldManual3085, Page: 233 } 
    }).AddRegion(3101, { Name: 'Nova Cat District',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Xenophobia', Quantity: 100 },
        { Kind: Statistic.Trait, Trait: Trait.Enemy, Identity:'The Clans', Quantity: -100 },
        { Kind: Statistic.Trait, Trait: Trait.Enemy, Identity:'Draconis Combine', Quantity: -100 },
        { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -200 },
        { Kind: Statistic.Trait, Trait: Trait.SixthSense, Quantity: 100 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill:'Clan Remembrance', Quantity: 25 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: 'Nova Cat', Quantity: 35 },
        { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!', Quantity: 15 },
      ],
      IsClanner: true,
      Citation: { Book: Book.FieldManual3085, Page: 185, Notes: ['See also Era Digest Dark Age pg. 24'] } 
    }).AddRegion(3135, { Name: 'Dieron District',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: 50 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Xenophobia', Quantity: 100 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: 15 },
        { Pick: { Count: 1, Options: [
          { Kind: Statistic.Trait, Trait: Trait.ThinSkinned },
          { Kind: Statistic.Trait, Trait: Trait.CombatParalysis }
          ] }, Quantity: -100 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: 'Republic of the Sphere', Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 10 },
      ],
      Citation: { Book: Book.EraReport3145, Page: 185 }
    }).RemoveRegion(3144, 'Nova Cat District', { Book: Book.EraReport3145, Page: 185 }
    ).Update(3145, {
      Cost: 150,
      PrimaryLanguage: DCPrimaryLanguage,
      SecondaryLanguages: [
        { Skill: Skill.Language, Subskill: 'Arabic', Kind: Statistic.Skill },
        { Skill: Skill.Language, Subskill: 'English', Kind: Statistic.Skill },
        { Skill: Skill.Language, Subskill: 'Swedish', Kind: Statistic.Skill },
        { Skill: Skill.Language, Subskill: 'Any Nova Cat Language', Kind: Statistic.Skill }
      ],
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 25 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Distrust of Draconis Combine', Quantity: 50 },
        { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: -50 },
        { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 10 }
      ],
      FlexibleExperience: { Quantity: 0, Options: [] },
      Protocol: { ...DCProtocol, Subskill: 'Draconis Combine' },
      Citation: { Book: Book.EraReport3145, Page: 184 }
    }).UpdateRegion(3145, { Name: 'Azami',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 25 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 100 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Distrust Draconis Combine', Quantity: -60 },
        { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.ThickSkinned, Quantity: 100 },
        { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: 'Arabic', Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.MartialArts, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons, Quantity: 15 },
        { Kind: Statistic.Skill, Skill: Skill.AnimalHandling, Subskill: AnimalHandling.Riding, Quantity: 5 },
        { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 10 }],
      Citation: { Book: Book.EraReport3145, Page: 184 } 
    })
    this.Affiliations.push(draconis);

    const fedSunsAtowExperience: Experience[] = [
      { Or: [
        { Kind: Statistic.Trait, Trait: Trait.NaturalAptitude, Skill: Skill.Protocol },
        { Kind: Statistic.Trait, Trait: Trait.NaturalAptitude, Skill: Skill.Strategy }
      ], Quantity: 100 },
      { ...FedSunsProtocol, Quantity: 10 }
    ];
    const fedSunsAtowCapellan: Subaffiliation = { Name: 'Capellan March',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 40 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 25 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of Capellan Confederation', Quantity: -50 },
        { ...FedSunsProtocol, Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'FedSuns History', Quantity: 10 },
        { Or: ['Cantonese', 'German', 'Mandarin', 'Spanish', 'Russian'].map<Stat>(language => ({
          Kind: Statistic.Skill, Skill: Skill.Language, Subskill: language
        })), Quantity: 5 }
      ],
      Citation: { Book: Book.ATimeOfWar, Page: 54 }
    };
    const fedSunsAtowCrucis: Subaffiliation = { Name: 'Crucis March',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: -50 },
        { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: '*', Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'FedSuns History', Quantity: 15 },
        { ...FedSunsProtocol, Quantity: 15 }
      ],
      Citation: { Book: Book.ATimeOfWar, Page: 54 }
    };
    const fedSunsAtowDraconis: Subaffiliation = { Name: 'Draconis March',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 25 },
        { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 20 },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of Draconis Combine', Quantity: -30 },
        { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: '*', Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'FedSuns History', Quantity: 10 },
        { ...FedSunsProtocol, Quantity: 5 }
      ],
      Citation: { Book: Book.ATimeOfWar, Page: 54 }
    };
    const fedSunsAtowOutback: Subaffiliation = { Name: 'Outback',
      Experience: [
        { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 50 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 150 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 100 },
        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: -100 },
        { Kind: Statistic.Trait, Trait: Trait.Illiterate, Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -50 },
        { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -100 },
        { Or: [
          { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: '*' },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*' }
        ], Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: 'FedSuns', Quantity: 10 },
        { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 20 }
      ],
      Citation: { Book: Book.ATimeOfWar, Page: 54 }
    };
    const fedSunsEra2750Protocol = { ...FedSunsProtocol, Subskill: 'Federated Suns' };
    const fedSunsEra2750OutbackExperience: Experience[] = [
      { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 100 },
      { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 100 },
      { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: -100 },
      { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -100 },
      { Or: [
        { Kind: Statistic.Trait, Trait: Trait.Illiterate },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of Taurian Concordat' },
        { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of Bandits' }
      ], Quantity: -50 },
      { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: '*', Quantity: 15 },
      { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Quantity: 15 },
      { Kind: Statistic.Skill, Skill: Skill.Perception, Quantity: 15 },
      { ...fedSunsEra2750Protocol, Quantity: 15 },
      { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 30 }
    ];
    const federatedSuns = new Affiliation(2398, { Name: 'Federated Suns',
      Cost: 150,
      PrimaryLanguage: FedSunsPrimaryLanguage,
      SecondaryLanguages: FedSunsSecondaryLanguages,
      Prereq: {
        If: [{ Or: [
          { Kind: Statistic.Trait, Trait: Trait.NaturalAptitude, Skill: Skill.Protocol, Op: '>', Level: 0 },
          { Kind: Statistic.Trait, Trait: Trait.NaturalAptitude, Skill: Skill.Strategy, Op: '>', Level: 0 }
        ]}],
        Then: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op: '>=', Level: 4 },
        ]
      },
      Protocol: FedSunsProtocol,
      Experience: fedSunsAtowExperience,
      IsInner: true,
      Citation: { Book: Book.ATimeOfWar, Page: 54 }
    }).AddRegion(2398, fedSunsAtowCapellan)
      .AddRegion(2398, fedSunsAtowCrucis)
      .AddRegion(2398, fedSunsAtowDraconis)
      .AddRegion(2398, fedSunsAtowOutback)
      .Update(2750, {
        Protocol: fedSunsEra2750Protocol,
        Experience: [
          { Or: [
            { Kind: Statistic.Trait, Trait: Trait.NaturalAptitude, Skill: Skill.Strategy },
            { Kind: Statistic.Trait, Trait: Trait.NaturalAptitude, Skill: Skill.Tactics }
          ], Quantity: 100 },
          { ...fedSunsEra2750Protocol, Quantity: 10 }
        ],
        Citation: { Book: Book.EraReport2750, Page: 151 }
      })
      .UpdateRegion(2750, { Name: 'Capellan March',
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 25 },
          { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 25 },
          { Or: [
            { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of the Capellan Confederation' },
            { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of the Taurian Concordat' }
          ], Quantity: -50 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Federated Suns History', Quantity: 15 },
          { Or: CapellanSecondaryLanguages, Quantity: 15 },
          { ...fedSunsEra2750Protocol, Quantity: 10 }
        ],
        Citation: { Book: Book.EraReport2750, Page: 151 }
      })
      .UpdateRegion(2750, { Name: 'Crucis March',
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 50 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: -50 },
          { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: '*', Quantity: 10 },
          { ...fedSunsEra2750Protocol, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Strategy, Quantity: 15 }
        ],
        Citation: { Book: Book.EraReport2750, Page: 151 }
      })
      .UpdateRegion(2750, { Name: 'Draconis March',
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 25 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of the Draconis Combine', Quantity: -50 },
          { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: '*', Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 5 },
          { ...fedSunsEra2750Protocol, Quantity: 25 },
          { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 25 }
        ],
        Citation: { Book: Book.EraReport2750, Page: 151 }
      })
      .UpdateRegion(2750, { Name: 'Outback',
        Experience: fedSunsEra2750OutbackExperience,
        Citation: { Book: Book.EraReport2750, Page: 151 }
      })
      .UpdateRegion(3080, { Name: 'Outback',
        Experience: fedSunsEra2750OutbackExperience,
        Citation: { Book: Book.FieldManual3085, Page: 233 }
      }, 'Periphery March')
      .Update(3085, {
        Protocol: FedSunsProtocol,
        Experience: fedSunsAtowExperience,
        Citation: { Book: Book.FieldManual3085, Page: 233 }
      })
      .UpdateRegion(3085, { Name: 'Capellan March',
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 75 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 25 },
          { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 50 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Distrust of House Davion', Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of Capellan Confederation', Quantity: -100 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of Taurian Concordat', Quantity: -50 },
          { ...FedSunsProtocol, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'FedSuns History', Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*', Quantity: 10 }
        ],
        Citation: { Book: Book.FieldManual3085, Page: 233 }
      })
      .UpdateRegion(3085, { Name: 'Crucis March',
        Experience: fedSunsAtowCrucis.Experience,
        Citation: { Book: Book.ATimeOfWar, Page: 54 }
      })
      .UpdateRegion(3085, { Name: 'Draconis March',
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: 10 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 25 },
          { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 50 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of Draconis Combine', Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Distrust of House Davion', Quantity: -25 },
          { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: '*', Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 10 },
          { ...FedSunsProtocol, Quantity: 10 }
        ],
        Citation: { Book: Book.FieldManual3085, Page: 233 }
      })
      .UpdateRegion(3085, { Name: 'Periphery March',
        Experience: fedSunsEra2750OutbackExperience,
        Citation: { Book: Book.FieldManual3085, Page: 233 }
      })
      .Update(3095, {
        SecondaryLanguages: [{ Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*' }],
        Experience: [],
        Citation: { Book: Book.EraReport3145, Page: 185 }
      })
      .UpdateRegion(3135, { Name: 'Capellan March',
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 75 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 25 },
          { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 50 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Distrust of House Davion', Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of Capellan Confederation', Quantity: -150 },
          { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: 50 },
          { ...FedSunsProtocol, Quantity: 15 },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'FedSuns History', Quantity: 15 },
          { Or: [...CapellanSecondaryLanguages, ...FedSunsSecondaryLanguages], Quantity: 10 }
        ],
        Citation: { Book: Book.EraReport3145, Page: 185 }
      })
      .UpdateRegion(3135, { Name: 'Draconis March',
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: 10 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 25 },
          { Kind: Statistic.Trait, Trait: Trait.Connections, Quantity: 50 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Hatred of Draconis Combine', Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Distrust of House Davion', Quantity: -25 },
          { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: '*', Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Negotiation, Quantity: 10 },
          { ...FedSunsProtocol, Quantity: 10 }
        ],
        Citation: { Book: Book.EraReport3145, Page: 186 }
      })
      .UpdateRegion(3135, { Name: 'Periphery March',
        Experience: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Quantity: 50 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Quantity: 50 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Quantity: 100 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Quantity: -100 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Edge, Quantity: 100 },
          { Kind: Statistic.Trait, Trait: Trait.Compulsion, Trigger: 'Distrust of Periphery', Quantity: -100 },
          { Kind: Statistic.Trait, Trait: Trait.Equipped, Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Patient, Quantity: 50 },
          { Kind: Statistic.Trait, Trait: Trait.Reputation, Quantity: -50 },
          { Kind: Statistic.Trait, Trait: Trait.Wealth, Quantity: -50 },
          { Or: [
            { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: '*' },
            { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*' }
          ], Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: 'FedSuns', Quantity: 10 },
          { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*', Quantity: 10 }
        ],
        Citation: { Book: Book.EraReport3145, Page: 186 }
      });
    this.Affiliations.push(federatedSuns);
  }

  public At(when: number): (AffiliationInfo & Record<'Subaffiliations', Subaffiliation[]>)[] {
    return this.Affiliations.flatMap(aff => aff.At((when - 2398) as Eternal) ?? [])
  }
}
