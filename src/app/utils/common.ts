import { TagId } from '../rules-engine/tags/tags';
import { EducationType } from "../education/education";

export function EnumMap(values: object): number[] {
    return [...Array(1+Math.max(...Object.values(values).map(v => +v).filter(v => +v))).keys()]
}

export function clamp(number: number, min: number, max: number): number {
    return Math.max(min, Math.min(number, max));
}

export enum Statistic {
    Attribute,
    Trait,
    Skill
}

export enum Attribute {
    Strength,
    Body,
    Dexterity,
    Reflexes,
    Intelligence,
    Willpower,
    Charisma,
    Edge
}

export enum Trait {
    AlternativeID,
    Ambidextrous,
    AnimalEmpathy,
    Attractive,
    Citizenship,
    Trueborn,
    CombatSense,
    Connections,
    ExceptionalAttribute,
    FastLearner,
    Fit,
    GTolerance,
    GoodHearing,
    GoodVision,
    Gregarious,
    Implant,
    Prosthetic,
    NaturalAptitude,
    PainResistance,
    Patient,
    Phenotype,
    PoisonResistance,
    Property,
    Rank,
    SixthSense,
    TechEmpathy,
    ThickSkinned,
    Title,
    Bloodname,
    Toughness,
    AnimalAntipathy,
    Bloodmark,
    CombatParalysis,
    Compulsion,
    DarkSecret,
    Enemy,
    GlassJaw,
    Gremlins,
    Handicap,
    Illiterate,
    Impatient,
    InForLife,
    Introvert,
    LostLimb,
    PoorHearing,
    PoorVision,
    SlowLearner,
    ThinSkinned,
    TDS,
    Unattractive,
    Unlucky,
    Equipped,
    ExtraIncome,
    Reputation,
    Wealth,
    CustomVehicle,
    DesignQuirk,
    VehicleLevel,
    Mutation,
    Dependent
}

export enum Skill {
    Acrobatics,
    Acting,
    Administration,
    AnimalHandling,
    Appraisal,
    Archery,
    Art,
    Artillery,
    Career,
    Climbing,
    Communications,
    Computers,
    Cryptography,
    Demolitions,
    Disguise,
    Driving,
    EscapeArtist,
    Forgery,
    Gunnery,
    Interest,
    Interrogation,
    Investigation,
    Language,
    Leadership,
    MartialArts,
    MedTech,
    MeleeWeapons,
    Navigation,
    Negotiation,
    Perception,
    Piloting,
    Prestidigitation,
    Protocol,
    Running,
    Science,
    SecuritySystem,
    SensorOperations,
    SmallArms,
    Stealth,
    Streetwise,
    SupportWeapons,
    Surgery,
    Survival,
    Swimming,
    Tactics,
    Technician,
    ThrownWeapons,
    Tracking,
    Training,
    ZeroGOperations,
    Strategy,
    Scrounge
}

export enum Acrobatics {
    FreeFall,
    Gymnastics
}

export enum AnimalHandling {
    Herding, Riding, Training
}

export enum Communications {
    BlackBox,
    Conventional,
    HyperpuseGenerator
}

export enum Driving {
    Ground, Rail, Sea
}

export enum Gunnery {
    Aerospace, Air, Battlesuit, Ground, Mech, ProtoMech, Sea, Spacecraft, Turret
}

export enum MedTech {
    General, Veterinary
}

export enum Navigation {
    Ground, Air, Sea, Space, KFJump
}

export enum Piloting {
    Aerospace, Aircraft, Battlesuit, Ground, Mech, ProtoMech, Railcraft, Seacraft, Spacecraft, VTOL
}

export enum Prestidigitation {
    PickPocket, Quickdraw, SleightOfHand
}

export enum SecuritySystem {
    Electrical, Mechanical
}

export enum Surgery {
    General, Veterinary
}

export enum Tactics {
    Infantry, Land, Sea, Air, Space
}

export enum Technician {
    Aeronautics, Cybernetics, Electronics, Jets, Mechanical, Myomer, Nuclear, Weapons
}

export enum ThrownWeapons {
    Blades, Blunt, Spear
}

export enum Tracking {
    Urban, Wilds
}

export type Stage = 0 | 1 | 2 | 3 | 4;

export enum Archtype {
    Noble, Mechwarrior, Infantry, Tanker, Pilot, Explorer, ShipsOfficer, Mercenary, Pirate, Cop, Diplomat, CorpExec, Journalist, Scientist, Engineer, Technician, Academic, Artist, Entertainer, Thug
}

export enum CreatureTrait {
    Aggressive,
    Cognition,
    Armor,
    BloodSucker,
    BloodRage,
    Camoflage,
    ColdBlooded,
    Domesticated,
    ExceptionalAttack,
    Flight,
    GoodHearing,
    GoodSmell,
    GoodVision,
    Hardy,
    NightVision,
    OffensiveAdaptation,
    PackHunter,
    Poisonous,
    PoisonResistance,
    Skittish,
    Susceptible,
    ToolUser,
    CombatSense,
    FastLearner,
    Fit,
    GTolerance,
    PainResistance,
    Patient,
    ThickSkinned,
    Toughness,
    CombatParalysis,
    Compulsion,
    GlassJaw,
    Handicap,
    Impatient,
    LostLimb,
    PoorHearing,
    PoorVision,
    SlowLearner,
    ThinSkinned
}

export enum CreatureSkill {
    Agility,
    Language,
    Melee,
    Mimicry,
    Climbing,
    Perception,
    Running,
    Stealth,
    Swimming,
    Tracking,
    Survival
}

export enum Phenotype {
    Aerospace,
    Elemental,
    MechWarrior,
    NormalHuman
}

export enum PlantTrait {
    Armor, Camouflage, ExceptionalAttack, Hardy, Poisonous, PoisonResistance, Susceptible
}

export enum PlantSkill {
    Melee, Perception
}

type AttStat
    = Record<'Kind', Statistic.Attribute>
    & Record<'Attribute', Attribute>

type __Skill<S extends Skill> = (Record<'Skill', S> & Record<'Kind', Statistic.Skill>)

/** Skills whose sub-skill is free text rather than a fixed list. */
export const OpenSubskillSkills = [
    Skill.Language,
    Skill.Career,
    Skill.Protocol,
    Skill.Streetwise,
    Skill.Survival,
    Skill.Art,
    Skill.Interest,
    Skill.Science,
] as const;

export type OpenSubskills = typeof OpenSubskillSkills[number]

export function hasOpenSubskill(skill: Skill): skill is OpenSubskills {
    return (OpenSubskillSkills as readonly Skill[]).includes(skill);
}

export type ClosedSubskills = 
    | Skill.Acrobatics
    | Skill.AnimalHandling
    | Skill.Communications
    | Skill.Driving
    | Skill.Gunnery
    | Skill.MedTech
    | Skill.Navigation
    | Skill.Piloting
    | Skill.Prestidigitation
    | Skill.SecuritySystem
    | Skill.Surgery
    | Skill.Tactics
    | Skill.Technician
    | Skill.ThrownWeapons
    | Skill.Tracking
    | never

export type ClosedSubskill<subskill extends ClosedSubskills>
    = subskill extends Skill.Acrobatics ? Acrobatics
    : subskill extends Skill.AnimalHandling ? AnimalHandling
    : subskill extends Skill.Communications ? Communications
    : subskill extends Skill.Driving ? Driving
    : subskill extends Skill.Gunnery ? Gunnery
    : subskill extends Skill.MedTech ? MedTech
    : subskill extends Skill.Navigation ? Navigation
    : subskill extends Skill.Piloting ? Piloting
    : subskill extends Skill.Prestidigitation ? Prestidigitation
    : subskill extends Skill.SecuritySystem ? SecuritySystem
    : subskill extends Skill.Surgery ? Surgery
    : subskill extends Skill.Tactics ? Tactics
    : subskill extends Skill.Technician ? Technician
    : subskill extends Skill.ThrownWeapons ? ThrownWeapons
    : subskill extends Skill.Tracking ? Tracking
    : never

type _Skill<S extends Skill> = __Skill<S> &
    ( S extends ClosedSubskills ? Record<'Subskill', ClosedSubskill<S>>
    : S extends OpenSubskills ? (Record<'Subskill', string | RegExp>)
    : __Skill<S>) 

type SkillStat = { [S in Skill]: _Skill<S> & Partial<Record<'Speciality', string>> }[Skill]

type __Trait<T extends Trait> = Record<'Trait', T> & Record<'Kind', Statistic.Trait>

type _Trait<T extends Trait> = __Trait<T> &
    ( T extends Trait.ExceptionalAttribute ? Omit<AttStat, 'Kind'>
    : T extends Trait.NaturalAptitude ? Omit<SkillStat, 'Kind' | 'Subskill' | 'Speciality'>
    : T extends Trait.Compulsion ? Record<'Trigger', string>
    : T extends Trait.Enemy ? Partial<Record<'Identity', string>>
    : T extends Trait.Phenotype ? Partial<Record<'Phenotype', Phenotype>>
    : __Trait<T>) 

type TraitStat = _Trait<Trait>

export type Stat = (AttStat | SkillStat | TraitStat)

export type Experience = 
    ( Stat 
    | Record<'Or', Stat[]> 
    | Record<'Pick', { Count: number, Options: (Stat & Partial<Record<'Limit', number>>)[] }> 
    | Record<'Set', { Options: (Stat & Partial<Record<'Limit', number>>)[] }>
    ) & Record<'Quantity', number> & Partial<Record<'If', Requirement>>

type Enumerate<N extends number, Acc extends number[] = []> = Acc['length'] extends N
    ? Acc[number]
    : Enumerate<N, [...Acc, Acc['length']]>
  
export type Range<F extends number, T extends number> = Exclude<Enumerate<T>, Enumerate<F>>

//Year 0 is 2398
export type Eternal = Range<0 , 747>

export enum Book {
    ATimeOfWar,
    ATimeOfWarCompanion,
    EraDigestAgeOfWar,
    EraDigestGoldenCentury,
    EraReport2750,
    EraReport3052,
    EraReport3062, 
    EraReport3145,
    HouseArano,
    FieldManual3085,
    BestGuess
}

export type PageRange = Range<0, 500>

export type Citation = Record<'Book', Book> & Record<'Page', PageRange> & Partial<Record<'Notes', string[]>>

export type Ops = '>' | '>=' | '=' | '<' | '<=';

export type OneOrBoth<A, B> = A | B | ( A & B );

export type AnyOfRec<options extends string | number | symbol, type> = Record<options extends Omit<options, infer A> ? A : options, type>

type levelReq = (Stat & Record<'Op', Omit<Ops, '='>> & Record<'Level', number>)
type expReq = (Stat & Record<'Op', Omit<Ops, '='>> & Record<'Exp', number>)

type RequirementNode
    = levelReq
    | expReq
    | (Record<'Stage', Stage> & (Record<'Name', string>))
    | (Record<'Field', string | { Level: EducationType, Count?: number }>)
    | (Record<'IsClanner', boolean>)
    | (Record<'IsInner', boolean>)
    | (Record<'IsPerifphery', boolean>)
    | (Record<'Affiliation', string>)
    | (Record<'Subaffiliation', string>)
    | (Record<'Residence', string>)
    | (Record<'Tag', TagId> & Partial<Record<'Count', number>>)
    | (Record<'Or', RequirementChild[]> & Partial<Record<'Count', number>>)
    | Record<'And', RequirementChild[]>
    | (Record<'If', RequirementNode[]> & Record<'Then', RequirementNode[]> & Partial<Record<'Else', RequirementNode[]>>)
type RequirementChild = RequirementNode | Record<'Not', RequirementNode>
type _Requirement = RequirementNode & Partial<Record<'Strict', boolean>>
export type Requirement = _Requirement | Record<'Not', _Requirement>