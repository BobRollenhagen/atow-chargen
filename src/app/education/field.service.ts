import { Injectable } from '@angular/core';
import { Field, SkillField } from './field';
import { Acrobatics, Attribute, Book, Communications, Driving, Eternal, Gunnery, MedTech, Navigation, Piloting, SecuritySystem, Skill, Stat, Statistic, Surgery, Tactics, Technician, ThrownWeapons, Tracking, Trait } from '../utils/common';

function enumValues<T extends number>(values: Record<string, string | number>): T[] {
  return Object.values(values).filter((value): value is T => typeof value === 'number');
}

const technicianValues = enumValues<Technician>(Technician);
const tacticsValues = enumValues<Tactics>(Tactics);
const trackingValues = enumValues<Tracking>(Tracking);
const securitySystemValues = enumValues<SecuritySystem>(SecuritySystem);
const drivingValues = enumValues<Driving>(Driving);
const pilotingValues = enumValues<Piloting>(Piloting);
const thrownWeaponsValues = enumValues<ThrownWeapons>(ThrownWeapons);

@Injectable({
  providedIn: 'root'
})
export class FieldService {
  Fields: Field[] = [];
  constructor() { 
    this.Fields.push(
      new Field(2398, { Name: 'Anthropologist',
        Prereq: { And: [{ Field: 'General Studies' }, 
                        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 4 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Anthropologist' },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: /History of $1/ },
          { Kind: Statistic.Skill, Skill: Skill.Investigation },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*' },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*' },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '*' } ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 82 }
      }), new Field(2398, { Name: 'Archaeologist',
        Prereq: { And: [{ Field: 'General Studies' }, 
                        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 4 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Archaeologist' },
          { Kind: Statistic.Skill, Skill: Skill.Appraisal },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Geology' },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: /History of $1/ },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Ground },
          { Kind: Statistic.Skill, Skill: Skill.Perception } ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 82 }
      }), new Field(2398, { Name: 'Cartographer',
        Prereq: { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 4 },
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Cartographer' },
          { Kind: Statistic.Skill, Skill: Skill.Computers },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Air },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Ground },
          { Kind: Statistic.Skill, Skill: Skill.Perception },
          { Kind: Statistic.Skill, Skill: Skill.SensorOperations } ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 82 }
      }), new Field(2398, { Name: 'Communications',
        Prereq: { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 4 },
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Acting },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Communications' },
          { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: Communications.Conventional },
          { Kind: Statistic.Skill, Skill: Skill.Computers },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '*' },
          { Kind: Statistic.Skill, Skill: Skill.SensorOperations } ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 82 }
      }), new Field(2398, { Name: 'Doctor',
        Prereq: { And: [{ Or: ['Medical Assistant', 'Scientist'].map(req => { return { Field: req }})},
          { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op:'>=', Level: 4 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 5 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op:'>=', Level: 3 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Administration },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Doctor' },
          { Or: [MedTech.General, MedTech.Veterinary].map<SkillType>(sub => ({
            Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: sub
          })) },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!' },
          { Or: [Surgery.General, Surgery.Veterinary].map<SkillType>(sub => ({
            Kind: Statistic.Skill, Skill: Skill.Surgery, Subskill: sub
          })) } ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 82,
          Notes: ['Added subskill General for MedTech as none was provided.', 
                  'Added subskill General for Surgery as none was provided.']}
      }), new Field(2398, { Name: 'Engineer',
        Prereq: { And: [
          { Or: ['Civilian', 'Military'].map(req => { return { Field: `Technician - ${req}` }})},
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 4 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Appraisal },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Engineer' },
          { Kind: Statistic.Skill, Skill: Skill.Perception },
          { Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: Technician.Nuclear },
          { Or: technicianValues.filter(sub => sub !== Technician.Nuclear).map<SkillType>(sub => { return {
            Kind:Statistic.Skill, Skill: Skill.Technician, Subskill: sub }})} ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 82,
          Notes: ['Removed subskill Nuclear for Technician so it is not duplicated.']}
      }), new Field(2398, { Name: 'General Studies',
        Prereq: { And: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 3 },
          // "At least one related Skill": one of this field's own skills at level 1+.
          { Or: [
            { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: '*', Op: '>=', Level: 1 },
            { Kind: Statistic.Skill, Skill: Skill.Computers, Op: '>=', Level: 1 },
            { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*', Op: '>=', Level: 1 },
            { Kind: Statistic.Skill, Skill: Skill.Perception, Op: '>=', Level: 1 },
            { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!', Op: '>=', Level: 1 }
          ] }
        ] },
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: '*' },
          { Kind: Statistic.Skill, Skill: Skill.Computers },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*' },
          { Kind: Statistic.Skill, Skill: Skill.Perception },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!' } ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 82}
      }), new Field(2398, { Name: 'HPG Technician',
        Prereq: { And:[
          { Or: [
              ...['ComStar', 'Word of Blake'].map(aff => { return { Affiliation: aff}}), 
                                                                  { IsClanner: true }]},
          { Field: 'Communications' }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Administration },
          { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: Communications.Conventional },
          { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: Communications.HyperpuseGenerator },
          { Kind: Statistic.Skill, Skill: Skill.Computers },
          { Kind: Statistic.Skill, Skill: Skill.Cryptography } ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 82 }
      }), new Field(2398, { Name: 'Journalist',
        Prereq: { And: [{ Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 3 },
                        { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Op:'>=', Level: 4 },
                        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op:'>=', Level: 4 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Acting },
          { Kind: Statistic.Skill, Skill: Skill.Art, Subskill: 'Writing' },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Journalist' },
          { Kind: Statistic.Skill, Skill: Skill.Computers },
          { Kind: Statistic.Skill, Skill: Skill.Investigation },
          { Kind: Statistic.Skill, Skill: Skill.Perception } ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 82 }
      }), new Field(2398, { Name: 'Lawyer',
        Prereq: { And: [{ Field: 'General Studies'},
                        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 4 },
                        { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Op:'>=', Level: 4 },
                        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op:'>=', Level: 5 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Acting },
          { Kind: Statistic.Skill, Skill: Skill.Administration },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Lawyer' },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Law' },
          { Kind: Statistic.Skill, Skill: Skill.Negotiation },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '*' }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 82 }
      }), new Field(2398, { Name: 'Manager',
        Prereq: { And: [{ Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 5 },
                        { Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Op:'>=', Level: 5 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Administration },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Management' },
          { Kind: Statistic.Skill, Skill: Skill.Leadership },
          { Kind: Statistic.Skill, Skill: Skill.Negotiation },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!' },
          { Kind: Statistic.Skill, Skill: Skill.Training }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 82}
      }), new Field(2398, { Name: 'Medical Assistant',
        Prereq: { And: [{ Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op:'>=', Level: 3 },
                        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 4 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'MedTech' },
          { Kind: Statistic.Skill, Skill: Skill.Computers },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Pharmacology' },
          { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General },
          { Kind: Statistic.Skill, Skill: Skill.Perception }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 82,
          Notes: ['Added subskill General for MedTech as none was provided.']}
      }), new Field(2398, { Name: 'Merchant',
        Prereq: { And: [{ Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Op:'>=', Level: 3 },
                        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op:'>=', Level: 3 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Administration },
          { Kind: Statistic.Skill, Skill: Skill.Appraisal },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Merchant' },
          { Kind: Statistic.Skill, Skill: Skill.Negotiation },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '*' },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '*' }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 82,
          Notes: ['Added subskill General for MedTech as none was provided.']}
      }), new Field(2398, { Name: 'Merchant Marine',
        Prereq: { And: [{ Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op:'>=', Level: 3 },
                        { Kind: Statistic.Trait, Trait: Trait.TDS, Op: '=', Level: 0 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Merchant Marine' },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '*' },
          { Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: Technician.Aeronautics },
          { Or: technicianValues.filter(sub => sub !== Technician.Aeronautics).map<SkillType>(sub => { return {
            Kind:Statistic.Skill, Skill: Skill.Technician, Subskill: sub }})},
          { Kind: Statistic.Skill, Skill: Skill.ZeroGOperations }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 82,
          Notes: ['Removed subskill Aeronautics for Technician so it is not duplicated.']}
      }), new Field(2398, { Name: 'Pilot - Aerospace (Civilian)',
        Prereq: { And: [{ Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op:'>=', Level: 3 },
                        { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op:'>=', Level: 4 },
                        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 3 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Aerospace Pilot' },
          { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: Communications.Conventional },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Air },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Space },
          { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Aerospace },
          { Kind: Statistic.Skill, Skill: Skill.SensorOperations }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 82,
          Notes: ['Removed subskill Aeronautics for Technician so it is not duplicated.']}
      }), new Field(2398, { Name: 'Pilot - Aircraft (Civilian)',
        Prereq: { And: [{ Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op:'>=', Level: 3 },
                        { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op:'>=', Level: 3 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Aircraft Pilot' },
          { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: Communications.Conventional },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Air },
          { Or: [Piloting.Aircraft, Piloting.VTOL].map<SkillType>(sub => { return { 
            Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: sub }})},
          { Kind: Statistic.Skill, Skill: Skill.SensorOperations }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 83 }
      }), new Field(2398, { Name: 'Pilot - DropShip',
        Prereq: { And: [{ Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op:'>=', Level: 4 },
                        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 3 },
                        { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op:'>=', Level: 3 },
                        { Kind: Statistic.Trait, Trait: Trait.TDS, Op: '=', Level: 0 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'DropShip Pilot' },
          { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: Communications.Conventional },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Space },
          { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Spacecraft },
          { Kind: Statistic.Skill, Skill: Skill.SensorOperations },
          { Kind: Statistic.Skill, Skill: Skill.ZeroGOperations }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 83 }
      }), new Field(2398, { Name: 'Pilot - Exoskeleton',
        Prereq: { And: [{ Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op:'>=', Level: 5 },
                        { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op:'>=', Level: 5 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Battlesuit },
          { Kind: Statistic.Skill, Skill: Skill.SensorOperations },
          ...[Technician.Electronics, Technician.Mechanical, Technician.Myomer].map<SkillType>(sub => { return {
            Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: sub }})],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 83 }
      }), new Field(2398, { Name: 'Pilot - IndustrialMech',
        Prereq: { And: [{ Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op:'>=', Level: 3 },
                        { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op:'>=', Level: 3 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Mech },
          { Kind: Statistic.Skill, Skill: Skill.SensorOperations },
          ...[Technician.Electronics, Technician.Mechanical, Technician.Myomer].map<SkillType>(sub => { return {
            Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: sub
          }})],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 83 }
      }), new Field(2398, { Name: 'Pilot - JumpShip',
        Prereq: { And: [{ Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 5 },
                        { Field: 'Pilot - DropShip' },
                        { Kind: Statistic.Trait, Trait: Trait.TDS, Op: '=', Level: 0 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Administration },
          { Kind: Statistic.Skill, Skill: Skill.Computers },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.KFJump },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Space }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 83 }
      }), new Field(2398, { Name: 'Planetary Surveyor',
        Prereq: { And: [{ Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 6 },
                        { Field: 'Scientist' }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Appraisal },
          { Or: drivingValues.map<SkillType>(sub => ({
            Kind: Statistic.Skill, Skill: Skill.Driving, Subskill: sub
          })) },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Ground },
          { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*' },
          { Kind: Statistic.Skill, Skill: Skill.Tracking, Subskill: Tracking.Wilds }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 83}
      }), new Field(2398, { Name: 'Politician',
        Prereq: { And: [{ Kind: Statistic.Attribute, Attribute: Attribute.Charisma, Op:'>=', Level: 4 },
                        { Field: 'Manager' }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Acting },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Politician' },
          { Kind: Statistic.Skill, Skill: Skill.Leadership },
          { Kind: Statistic.Skill, Skill: Skill.Negotiation },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!' }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 83 }
      }), new Field(2398, { Name: 'Scientist',
        Prereq: { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 4 },
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Scientist' },
          { Kind: Statistic.Skill, Skill: Skill.Computers },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: '*' },
          { Kind: Statistic.Skill, Skill: Skill.Investigation },
          { Kind: Statistic.Skill, Skill: Skill.Perception },
          { Kind: Statistic.Skill, Skill: Skill.Science, Subskill: '*' }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 83 }
      }), new Field(2398, { Name: 'Technician - Aerospace',
        Prereq: { And: [{ Or: ['Civilian', 'Military'].map(req => { return { Field: `Technician - ${req}` }})},
                        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 4 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Computers },
          ...[Technician.Aeronautics, Technician.Nuclear, Technician.Jets].map<SkillType>(sub => { return {
            Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: sub }}),
            { Kind: Statistic.Skill, Skill: Skill.ZeroGOperations }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 83 }
      }), new Field(2398, { Name: 'Technician - Civilian',
        Prereq: { And: [{ Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 3 },
                        { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op:'>=', Level: 3 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Appraisal },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Technician' },
          ...[Technician.Electronics, Technician.Mechanical, Technician.Nuclear].map<SkillType>(sub => { return {
            Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: sub }})],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 83 }
      }), new Field(2398, { Name: "Technician - 'Mech",
        Prereq: { And: [{ Or: ['Civilian', 'Military'].map(req => { return { Field: `Technician - ${req}` }})},
                        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 4 }]},
        Skills: [Technician.Electronics, Technician.Jets, Technician.Mechanical, Technician.Myomer, Technician.Nuclear].map<SkillType>(sub => { return {
          Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: sub }}),
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 83 }
      }), new Field(2398, { Name: "Technician - Vehicle",
        Prereq: { And: [{ Or: ['Civilian', 'Military'].map(req => { return { Field: `Technician - ${req}` }})},
                        { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 4 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Computers },
          ...[Technician.Electronics, Technician.Mechanical, Technician.Nuclear].map<SkillType>(sub => { return {
            Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: sub }})],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 83 }
      }), new Field(2398, { Name: "Analysis",
        Prereq: { And: [{ Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op:'>=', Level: 4 },
                        { Or: [{ Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 4 },
                              { And: [{ Field: 'Police Officer'},
                                      { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 3 }]}]}]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: Communications.Conventional },
          { Kind: Statistic.Skill, Skill: Skill.Computers },
          { Kind: Statistic.Skill, Skill: Skill.Cryptography },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*' },
          { Kind: Statistic.Skill, Skill: Skill.SensorOperations },
          { Kind: Statistic.Skill, Skill: Skill.Strategy },
          { Or: tacticsValues.map<SkillType>(sub => { return {
            Kind:Statistic.Skill, Skill: Skill.Tactics, Subskill: sub }})}],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 83 }
      }), new Field(2398, { Name: "Covert Operations",
        Prereq: { And: [{ Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op:'>=', Level: 4 },
                        { Or: [{ Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 4 },
                              { And: [{ Field: 'Police Officer'},
                                      { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 3 }]}]}]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Acting },
          { Kind: Statistic.Skill, Skill: Skill.EscapeArtist },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*' },
          { Kind: Statistic.Skill, Skill: Skill.Perception },
          { Kind: Statistic.Skill, Skill: Skill.Strategy },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!' },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!' },
          { Or: trackingValues.map<SkillType>(sub => { return {
            Kind:Statistic.Skill, Skill: Skill.Tracking, Subskill: sub }})}],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 83 }
      }), new Field(2398, { Name: "Detective",
        Prereq: { And: [{ Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op:'>=', Level: 4 },
        { Or: [{ Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 4 },
              { And: [{ Field: 'Police Officer'},
                      { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 3 }]}]}]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Detective' },
          { Kind: Statistic.Skill, Skill: Skill.Computers },
          { Kind: Statistic.Skill, Skill: Skill.Interrogation },
          { Kind: Statistic.Skill, Skill: Skill.Investigation },
          { Kind: Statistic.Skill, Skill: Skill.Perception },
          { Or: securitySystemValues.map<SkillType>(sub => { return {
            Kind:Statistic.Skill, Skill: Skill.SecuritySystem, Subskill: sub }})},
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!' }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 83,
          Notes:['Added subskill options for Security System as none was provided.'] }
      }), new Field(2398, { Name: "Intelligence",
        Prereq: { And: [{ Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op:'>=', Level: 4 },
        { Or: [{ Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 4 },
              { And: [{ Field: 'Police Officer'},
                      { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 3 }]}]}]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: Communications.Conventional },
          { Kind: Statistic.Skill, Skill: Skill.Computers },
          { Kind: Statistic.Skill, Skill: Skill.Cryptography },
          { Kind: Statistic.Skill, Skill: Skill.Investigation },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*' },
          { Kind: Statistic.Skill, Skill: Skill.SensorOperations },
        ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 83, }
      }), new Field(2398, { Name: "Police Officer",
        Prereq: { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op:'>=', Level: 3 },
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Acting },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Police' },
          { Or: drivingValues.map<SkillType>(sub => { return {
            Kind:Statistic.Skill, Skill: Skill.Driving, Subskill: sub }})},
          { Kind: Statistic.Skill, Skill: Skill.MartialArts },
          { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General },
          { Kind: Statistic.Skill, Skill: Skill.SmallArms },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '!' },
        ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 83,
          Notes: ['Added subskill General for MedTech as none was provided.']}
      }), new Field(2398, { Name: "Police Tactical Officer",
        Prereq: { And: [
          { Field: 'Police Officer' }, 
          { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op:'>=', Level: 4 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Climbing },
          { Kind: Statistic.Skill, Skill: Skill.Demolitions },
          { Kind: Statistic.Skill, Skill: Skill.Running },
          { Kind: Statistic.Skill, Skill: Skill.SupportWeapons },
          { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Infantry },
          { Pick: { Count: 1, Options: thrownWeaponsValues.map<Stat>(subskill => ({
            Kind: Statistic.Skill,
            Skill: Skill.ThrownWeapons,
            Subskill: subskill
          })) } },
          { Kind: Statistic.Skill, Skill: Skill.Tracking, Subskill: Tracking.Urban }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 83 }
      }), new Field(2398, { Name: "Basic Training",
        Prereq: { And: [
          { Kind: Statistic.Trait, Trait: Trait.Rank, Op:'>', Level: 0 }, 
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 3 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op:'>=', Level: 3 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Soldier' },
          { Kind: Statistic.Skill, Skill: Skill.MartialArts },
          { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Ground },
          { Kind: Statistic.Skill, Skill: Skill.SmallArms }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 84,         
          Notes: ['Added subskill General for MedTech as none was provided.'] }
      }), new Field(2398, { Name: "Basic Training - Naval",
        Prereq: { And: [
          { Kind: Statistic.Trait, Trait: Trait.Rank, Op:'>', Level: 0 }, 
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 4 },
          { Kind: Statistic.Trait, Trait: Trait.TDS, Op:'<=', Level: 0 }]},
        Skills: [
          { Or: ['Pilot', "Ship's Crew"].map(sub => { return { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: sub }}) },
          { Kind: Statistic.Skill, Skill: Skill.MartialArts },
          { Kind: Statistic.Skill, Skill: Skill.MedTech, Subskill: MedTech.General },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Space },
          { Kind: Statistic.Skill, Skill: Skill.SmallArms },
          { Kind: Statistic.Skill, Skill: Skill.ZeroGOperations }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 84,         
          Notes: ['Added subskill General for MedTech as none was provided.'] }
      }), new Field(2398, { Name: "Cavalry",
        Prereq: { And: [
          { Or: [{ Field: 'Basic Training' }, { Stage: 3, Name: 'Solaris Internship' }]},
          { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op:'>=', Level: 3 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Artillery },
          { Or: drivingValues.map<SkillType>(sub => { return {
            Kind:Statistic.Skill, Skill: Skill.Driving, Subskill: sub }})},
          { Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: Gunnery.Ground },
          { Kind: Statistic.Skill, Skill: Skill.SensorOperations },
          { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Land },
          { Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: Technician.Mechanical }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 84,         
          Notes: [
            'Added subskill General for MedTech as none was provided.', 
            'Changed Gunnery subskill from "Any Vehicle" to Ground.', 
            'Removed Tactics subskill option of Sea.'] }
      }), new Field(2398, { Name: "Infantry",
        Prereq: { Field: 'Basic Training' },
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Acrobatics, Subskill: Acrobatics.FreeFall },
          { Kind: Statistic.Skill, Skill: Skill.Artillery },
          { Kind: Statistic.Skill, Skill: Skill.Climbing },
          { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: Communications.Conventional },
          { Kind: Statistic.Skill, Skill: Skill.SupportWeapons },
          { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Infantry },
        ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 84 }
      }), new Field(2398, { Name: "Infantry - Anti 'Mech",
        Prereq: { And: [{ Field: 'Infantry' }, { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op:'>=', Level: 5 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Acrobatics, Subskill: Acrobatics.Gymnastics },
          { Kind: Statistic.Skill, Skill: Skill.Demolitions },
          { Kind: Statistic.Skill, Skill: Skill.Perception },
          { Kind: Statistic.Skill, Skill: Skill.SecuritySystem, Subskill: SecuritySystem.Electrical },
          { Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: Technician.Mechanical },
          { Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: Technician.Myomer },
        ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 84 }
      }), new Field(2398, { Name: "Marine",
        Prereq: { And: [{ Field: 'Basic Training - Naval' }, { Kind: Statistic.Trait, Trait: Trait.TDS, Op:'<=', Level: 0 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Acrobatics, Subskill: Acrobatics.FreeFall },
          { Kind: Statistic.Skill, Skill: Skill.Demolitions },
          { Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: Gunnery.Spacecraft },
          { Or: securitySystemValues.map<SkillType>(sub => { return {
            Kind:Statistic.Skill, Skill: Skill.SecuritySystem, Subskill: sub }})},
          { Kind: Statistic.Skill, Skill: Skill.ZeroGOperations }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 84 }
      }), new Field(2439, { Name: "MechWarrior",
        Prereq: { And: [
          { Or: [{ Field: 'Basic Training' }, { Stage: 3, Name: 'Solaris Internship' }]},
          { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op:'>=', Level: 4 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op:'>=', Level: 4 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: Gunnery.Mech },
          { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Mech },
          { Kind: Statistic.Skill, Skill: Skill.SensorOperations },
          { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Land },
          { Or: technicianValues.filter(sub => ![Technician.Aeronautics, Technician.Cybernetics].includes(sub)).map<SkillType>(sub => { return {
            Kind:Statistic.Skill, Skill: Skill.Technician, Subskill: sub }})},
        ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 84,
          Notes: ['Removed Technican subskill options of Aeronautics and Cybernetics.', 'Changes introduction date based on data from sarna.net.'] }
      }), new Field(2398, { Name: "Military Scientist",
        Prereq: { And: [{ Field: 'Analysis' }, { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 5 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: 'Military Scientist' },
          { Kind: Statistic.Skill, Skill: Skill.Computers },
          { Kind: Statistic.Skill, Skill: Skill.Cryptography },
          { Kind: Statistic.Skill, Skill: Skill.Interest, Subskill: 'Military History' },
          { Kind: Statistic.Skill, Skill: Skill.Strategy },
          { Or: tacticsValues.map<SkillType>(sub => { return {
            Kind:Statistic.Skill, Skill: Skill.Tactics, Subskill: sub }})},
        ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 84, }
      }), new Field(2398, { Name: "Officer Training",
        Prereq: { And: [
          { Or: [{ Field: 'Basic Training' }, { Field: 'Basic Training - Naval' }] }, { Kind: Statistic.Trait, Trait: Trait.Rank, Op:'>=', Level: 1 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Administration },
          { Kind: Statistic.Skill, Skill: Skill.Leadership },
          { Kind: Statistic.Skill, Skill: Skill.MeleeWeapons },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!' },
          { Kind: Statistic.Skill, Skill: Skill.Training }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 84, }
      }), new Field(2398, { Name: "Pilot - Aerospace (Combat)",
        Prereq: { And: [
          { Or: [{ Field: 'Basic Training' }, { Field: 'Basic Training - Naval' }] },
          { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op:'>=', Level: 4 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op:'>=', Level: 4 },
          { Kind: Statistic.Trait, Trait: Trait.TDS, Op:'<=', Level: 0 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: Gunnery.Aerospace },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Air },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Space },
          { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Aerospace },
          { Kind: Statistic.Skill, Skill: Skill.SensorOperations },
          { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Space },
          { Kind: Statistic.Skill, Skill: Skill.ZeroGOperations }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 84,
          Notes: ['Add requirement to not have TDS trait.'] }
      }), new Field(2398, { Name: "Pilot - Aircraft (Combat)",
        Prereq: { And: [
          { Or: [{ Field: 'Basic Training' }, { Field: 'Basic Training - Naval' }] },
          { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op:'>=', Level: 4 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op:'>=', Level: 3 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: Gunnery.Air },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Air },
          { Or: pilotingValues.filter(sub => [Piloting.Aircraft, Piloting.VTOL].includes(sub)).map(sub => { return { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: sub }})},
          { Kind: Statistic.Skill, Skill: Skill.SensorOperations },
          { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Air }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 84 }
      }), new Field(2720, { Name: "Pilot - Battle Armor",
        Prereq: { And: [
          { Or: [{ Field: 'Infantry' }, { Stage: 3, Name: 'Solaris Internship' }]},
          { Kind: Statistic.Attribute, Attribute: Attribute.Strength, Op:'>=', Level: 6 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op:'>=', Level: 5 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Climbing },
          { Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: Gunnery.Battlesuit },
          { Kind: Statistic.Skill, Skill: Skill.MartialArts },
          { Kind: Statistic.Skill, Skill: Skill.Piloting, Subskill: Piloting.Battlesuit },
          { Kind: Statistic.Skill, Skill: Skill.SensorOperations },
          { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Land }],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 84,
          Notes: ['Changes introduction date based on data from sarna.net.'] }
      }), new Field(2398, { Name: "Pilot - Warship",
        Prereq: { And: [
          { Field: 'Pilot - DropShip' },
          { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op:'>=', Level: 4 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 6 },
          { Kind: Statistic.Trait, Trait: Trait.TDS, Op:'<=', Level: 0 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Computers },
          { Kind: Statistic.Skill, Skill: Skill.Leadership },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.KFJump },
          { Kind: Statistic.Skill, Skill: Skill.Navigation, Subskill: Navigation.Space },
          { Kind: Statistic.Skill, Skill: Skill.Protocol, Subskill: '!' },
          { Kind: Statistic.Skill, Skill: Skill.Strategy },
          { Kind: Statistic.Skill, Skill: Skill.Tactics, Subskill: Tactics.Space },
        ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 84 }
      }), new Field(2398, { Name: "Scout",
        Prereq: { And: [
          { Field: 'Basic Training' },
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 4 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op:'>=', Level: 3 },
          { Kind: Statistic.Trait, Trait: Trait.Illiterate, Op:'<=', Level: 0 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Communications, Subskill: Communications.Conventional },
          { Kind: Statistic.Skill, Skill: Skill.Disguise },
          { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: '*' },
          { Or: securitySystemValues.map(sub => { return { Kind: Statistic.Skill, Skill: Skill.SecuritySystem, Subskill: sub }})},
          { Kind: Statistic.Skill, Skill: Skill.Stealth },
          { Kind: Statistic.Skill, Skill: Skill.Streetwise, Subskill: '*' },
          { Or: trackingValues.map(sub => { return { Kind: Statistic.Skill, Skill: Skill.Tracking, Subskill: sub }})}],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 84 }
      }), new Field(2398, { Name: "Ship's Crew",
        Prereq: { And: [
          { Field: 'Basic Training - Naval' },
          { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op:'>=', Level: 3 },
          { Kind: Statistic.Trait, Trait: Trait.TDS, Op:'<=', Level: 0 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: "Ship's Crew" },
          { Kind: Statistic.Skill, Skill: Skill.Computers },
          { Kind: Statistic.Skill, Skill: Skill.Gunnery, Subskill: Gunnery.Spacecraft },
          { Or: technicianValues.map(sub => { return { Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: sub }})},
          { Kind: Statistic.Skill, Skill: Skill.ZeroGOperations }
        ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 84 }
      }), new Field(2398, { Name: "Special Forces",
        Prereq: { And: [
          { Or: [{ Field: 'Infantry' }, { Field: 'MechWarrior' }, { Field: 'Scout' }]}, 
          { Kind: Statistic.Attribute, Attribute: Attribute.Body, Op:'>=', Level: 4 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Reflexes, Op:'>=', Level: 4 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Willpower, Op:'>=', Level: 5 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Acrobatics, Subskill: Acrobatics.FreeFall },
          { Kind: Statistic.Skill, Skill: Skill.Demolitions },
          { Kind: Statistic.Skill, Skill: Skill.SmallArms },
          { Kind: Statistic.Skill, Skill: Skill.Stealth },
          { Kind: Statistic.Skill, Skill: Skill.Survival, Subskill: '*' },
          { Or: trackingValues.map(sub => { return { Kind: Statistic.Skill, Skill: Skill.Tracking, Subskill: sub }})}
        ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 84 }
      }), new Field(2398, { Name: "Technician - Military",
        Prereq: { And: [
          { Kind: Statistic.Attribute, Attribute: Attribute.Intelligence, Op:'>=', Level: 3 },
          { Kind: Statistic.Attribute, Attribute: Attribute.Dexterity, Op:'>=', Level: 3 }]},
        Skills: [
          { Kind: Statistic.Skill, Skill: Skill.Appraisal },
          { Kind: Statistic.Skill, Skill: Skill.Career, Subskill: "Technician" },
          { Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: Technician.Electronics },
          { Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: Technician.Mechanical },
          { Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: Technician.Nuclear },
          { Kind: Statistic.Skill, Skill: Skill.Technician, Subskill: Technician.Weapons }
        ],
        Citation: {
          Book: Book.ATimeOfWar,
          Page: 84, }
      })
    )
  }

  public At(when: number): SkillField[] {
    return this.Fields.flatMap<SkillField>(field => field.At((when - 2398) as Eternal) ?? []);
  }
}

type SkillType = Stat;