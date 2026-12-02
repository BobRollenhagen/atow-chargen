import { ChangeDetectorRef, Component, ViewChild, ElementRef, Input, EventEmitter, Output, OnInit, OnDestroy, AfterViewInit, ViewChildren, QueryList, ChangeDetectionStrategy } from "@angular/core";
import { Acrobatics, AnimalHandling, Archtype, Attribute, Book, Communications, Driving, EnumMap, Eternal, Experience, Gunnery, MedTech, Navigation, OneOrBoth, Piloting, Prestidigitation, Requirement, SecuritySystem, Skill, Stage, Statistic, Surgery, Tactics, Technician, ThrownWeapons, Tracking, Trait } from "../../utils/common";
import { Character } from "../../character/character"
import { Observable, ReplaySubject, Subscription, of } from "rxjs";
import { Stage0Component } from "../stages/stage0/stage0.component";
import { Stage1Component } from "../stages/stage1/stage1.component";
import { VitalsComponent } from "./vitals/vitals.component";
import { Stage2Component } from "../stages/stage2/stage2.component";
import { Stage3Component } from "../stages/stage3/stage3.component";
import { Stage4Component } from "../stages/stage4/stage4.component";
import { EducationType } from "../../education/education";
import { EducationInfo } from "../../education/education.service";
import { AffiliationInfo } from "../../affiliation/affiliation";
import { BackgroundInfo } from "../../background/background";
import { BackgroundsService } from "../../background/backgrounds.service";
import { matchesAffiliationRequirement, matchesBackgroundRequirement, requirementsForDisplay } from "../../utils/reqs/requirements";
import {
  LifeEventModifierContext,
  LifeEventModifierModule,
  LifeEventModifiersService
} from "../stages/random-life-event/life-event-modifiers.service";

@Component({
    selector: 'app-character',
    templateUrl: './character.component.html',
    styleUrls: ['./character.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class CharacterComponent implements OnInit, OnDestroy, AfterViewInit {

  @Input({ required: true }) character!: Character;
  @Output() characterChanged = new EventEmitter<Character>();
  @Output() archtypeChanged = new EventEmitter<Archtype>();

  @ViewChild('stageZero') stageZero!: Stage0Component;
  @ViewChild('stageOne') stageOne!: Stage1Component;
  @ViewChild('stageTwo') stageTwo!: Stage2Component;

  @ViewChild('itemizedExp') itemizedExp!: ElementRef<HTMLInputElement>;
  @ViewChild('itemizedReqs') itemizedReqs!: ElementRef<HTMLInputElement>;
  @ViewChild('vitals') vitals!: VitalsComponent;

  @ViewChildren(Stage3Component) stageThree!: QueryList<Stage3Component>;
  @ViewChildren(Stage4Component) stageFour!: QueryList<Stage4Component>;

  private readonly defaultReqs: Requirement[] = Object.values(Attribute)
    .filter((attribute): attribute is Attribute => typeof attribute === 'number')
    .map(attribute => ({
      Kind: Statistic.Attribute,
      Attribute: attribute,
      Op: '>=',
      Level: 1
    }));


  get progress(): { [value in Stage]: boolean } {
    return {
      0: this.stageZero?.isComplete ?? false,
      1: this.stageOne?.isComplete ?? false,
      2: this.stageTwo?.isComplete ?? false,
      3: (this.stageThree?.length ?? 0 !== 0) ? (this.stageThree.reduce((sofar, stage) => sofar && (stage.isComplete), true)) : false,
      4: (this.stageFour?.length ?? 0 !== 0) ? (this.stageFour.reduce((sofar, stage) => sofar && (stage.isComplete), true)) : false
    }
  }

  get LatestStage3Or4(): Stage3Component | Stage4Component | undefined {
    if(this.RealLife.length === 0) {
      return undefined;
    }
    switch(this.RealLife[0].stage) {
      case 3:
        return this.stageThree.last;
      case 4:
        return this.stageFour.last;
      default:
        return undefined
    }
  }

  get canAddRealLifeStage(): boolean {
    const previousStage = this.LatestStage3Or4 ?? this.stageTwo;
    const startingYear = this.vitals?.startingYear;
    return !!previousStage &&
      (startingYear === undefined || previousStage.affYear < startingYear);
  }

  get stageTwoBackgrounds(): BackgroundInfo[] {
    const stageOne = this.stageOne;
    const selectedBackground = stageOne?.currentBackground;
    const affiliation = stageOne?.currentAffiliation;
    const year = stageOne?.affYear;
    if (!selectedBackground || !affiliation || year === undefined || !Number.isFinite(year)) return [];

    const backgrounds = this.backgroundsService.At(year, 2)
      .filter(background =>
        matchesAffiliationRequirement(
          background.Prereq,
          affiliation.Name,
          affiliation.IsClanner === true
        ))
      .filter(background =>
        matchesBackgroundRequirement(background.Prereq, { 1: selectedBackground.Name }));

    if (affiliation.ChildLabor !== true) return backgrounds;

    const civilianJob = this.backgroundsService.At(year, 4)
      .find(background => background.Name === 'Civilian Job');
    if (!civilianJob) {
      throw new Error(`Civilian Job Stage 4 module is unavailable in year ${year}.`);
    }

    // The rules advance child-labor characters to age 18, so adapt the Stage 4 duration to this Stage 2 interval.
    return [...backgrounds, {
      ...civilianJob,
      Duration: stageOne.yearAt18 - year
    }];
  }

  get isComplete(): boolean {
    return false
  }

  private subscriptions: Subscription[] = [];
  constructor(
    private ref: ChangeDetectorRef,
    private backgroundsService: BackgroundsService,
    public readonly lifeEventModifiersService: LifeEventModifiersService
  ) {}

  get TotalExp(): number {
    const ret = [...this.Experience].reduce((a, b) => a + b.Quantity, 0);
    return ret;
  }

  get lifeEventModifierContext(): LifeEventModifierContext {
    const modules: LifeEventModifierModule[] = [
      ...(this.stageOne?.currentBackground ? [{ Name: this.stageOne.currentBackground.Name }] : []),
      ...(this.stageTwo?.currentBackground ? [{ Name: this.stageTwo.currentBackground.Name }] : []),
      ...(this.stageThree?.toArray().flatMap(stage => stage.currentBackground ? [{
        Name: stage.currentBackground.Name,
        Category: stage.currentBackground.Category
      }] : []) ?? []),
      ...(this.stageFour?.toArray().flatMap(stage => [
        ...(stage.currentBackground ? [{ Name: stage.currentBackground.Name }] : []),
        ...(stage.currengBackgroundOption ? [{ Name: stage.currengBackgroundOption.Name }] : [])
      ]) ?? [])
    ];
    const lifeEventExperience = [
      this.stageOne?.rle?.experience ?? [],
      this.stageTwo?.rle?.experience ?? [],
      ...(this.stageThree?.map(stage => stage.rle?.experience ?? []) ?? []),
      ...(this.stageFour?.map(stage => stage.rle?.experience ?? []) ?? [])
    ].flat().reduce((total, experience) => total + experience.Quantity, 0);
    return {
      Modules: modules,
      Stages: this.RealLife.map(({ stage }) => stage),
      TotalExperience: this.TotalExp,
      LifeEventExperience: lifeEventExperience
    };
  }

  //This is a bit of a monster, maybe it needs to be refactored
  get Experience(): Experience[] {
    // Maybe take another look at this and see if leveraging the Extract utility type would make sense here instead of doing everything by hand.
    const OrExperience: Array<Experience> = [];
    const PickExperience: Array<Experience> = [];
    const SetExperience: Array<Experience> = [];
    const IfExperience: Array<Experience> = [];
    const phenotypeExperience: Experience[] = [];
    const AttributeExperience: {
      [Value in Attribute]: number
    } = {
      [Attribute.Strength]: 0,
      [Attribute.Body]: 0,
      [Attribute.Dexterity]: 0,
      [Attribute.Reflexes]: 0,
      [Attribute.Intelligence]: 0,
      [Attribute.Willpower]: 0,
      [Attribute.Charisma]: 0,
      [Attribute.Edge]: 0
    };
    const SkillExperience: {
      [S in Skill]: 
        ( S extends Skill.Acrobatics ? { [Subskill in Acrobatics]: { Quantity: number, Speciality?: Record<'Speciality', number>[]}}
        : S extends Skill.AnimalHandling ? { [Subskill in AnimalHandling]: { Quantity: number, Speciality?: Record<'Speciality', number>[]}}
        : S extends Skill.Communications ? { [Subskill in Communications]:{ Quantity: number, Speciality?: Record<'Speciality', number>[]}}
        : S extends Skill.Driving ? { [Subskill in Driving]:{ Quantity: number, Speciality?: Record<'Speciality', number>[]}}
        : S extends Skill.Gunnery ? { [Subskill in Gunnery]:{ Quantity: number, Speciality?: Record<'Speciality', number>[]}}
        : S extends Skill.MedTech ? { [Subskill in MedTech]:{ Quantity: number, Speciality?: Record<'Speciality', number>[]}}
        : S extends Skill.Navigation ? { [Subskill in Navigation]:{ Quantity: number, Speciality?: Record<'Speciality', number>[]}}
        : S extends Skill.Piloting ? { [Subskill in Piloting]:{ Quantity: number, Speciality?: Record<'Speciality', number>[]}}
        : S extends Skill.Prestidigitation ? { [Subskill in Prestidigitation]:{ Quantity: number, Speciality?: Record<'Speciality', number>[]}}
        : S extends Skill.SecuritySystem ? { [Subskill in SecuritySystem]:{ Quantity: number, Speciality?: Record<'Speciality', number>[]}}
        : S extends Skill.Surgery ? { [Subskill in Surgery]:{ Quantity: number, Speciality?: Record<'Speciality', number>[]}}
        : S extends Skill.Tactics ? { [Subskill in Tactics]:{ Quantity: number, Speciality?: Record<'Speciality', number>[]}}
        : S extends Skill.Technician ? { [Subskill in Technician]:{ Quantity: number, Speciality?: Record<'Speciality', number>[]}}
        : S extends Skill.ThrownWeapons ? { [Subskill in ThrownWeapons]:{ Quantity: number, Speciality?: Record<'Speciality', number>[]}}
        : S extends Skill.Tracking ? { [Subskill in Tracking]:{ Quantity: number, Speciality?: Record<'Speciality', number>[]}}
        : S extends (Skill.Language | Skill.Career | Skill.Protocol | Skill.Streetwise | Skill.Survival | Skill.Art | Skill.Interest | Skill.Science) ? {
          [Subskill: string]: { Quantity: number, Speciality?: Record<'Speciality', number>[]}
        }
        :  { Quantity: number, Speciality?: Record<'Speciality', string>[]})
    } = {
      [Skill.Acrobatics]: {
        [Acrobatics.FreeFall]: { Quantity: 0 },
        [Acrobatics.Gymnastics]: { Quantity: 0 }
      },
      [Skill.Acting]: { Quantity: 0 },
      [Skill.Administration]: { Quantity: 0 },
      [Skill.AnimalHandling]: {
        [AnimalHandling.Herding]: { Quantity: 0 },
        [AnimalHandling.Riding]: { Quantity: 0 },
        [AnimalHandling.Training]: { Quantity: 0 }
      },
      [Skill.Appraisal]: { Quantity: 0 },
      [Skill.Archery]: { Quantity: 0 },
      [Skill.Art]: {},
      [Skill.Artillery]: { Quantity: 0 },
      [Skill.Career]: {},
      [Skill.Climbing]: { Quantity: 0 },
      [Skill.Communications]: {
        [Communications.BlackBox]: { Quantity: 0 },
        [Communications.Conventional]: { Quantity: 0 },
        [Communications.HyperpuseGenerator]: { Quantity: 0 }
      },
      [Skill.Computers]: { Quantity: 0 },
      [Skill.Cryptography]: { Quantity: 0 },
      [Skill.Demolitions]: { Quantity: 0 },
      [Skill.Disguise]: { Quantity: 0 },
      [Skill.Driving]: {
        [Driving.Ground]: { Quantity: 0 },
        [Driving.Rail]: { Quantity: 0 },
        [Driving.Sea]: { Quantity: 0 }
      },
      [Skill.EscapeArtist]: { Quantity: 0 },
      [Skill.Forgery]: { Quantity: 0 },
      [Skill.Gunnery]: {
        [Gunnery.Aerospace]: { Quantity: 0 },
        [Gunnery.Air]: { Quantity: 0 },
        [Gunnery.Battlesuit]: { Quantity: 0 },
        [Gunnery.Ground]: { Quantity: 0 },
        [Gunnery.Mech]: { Quantity: 0 },
        [Gunnery.ProtoMech]: { Quantity: 0 },
        [Gunnery.Sea]: { Quantity: 0 },
        [Gunnery.Spacecraft]: { Quantity: 0 },
        [Gunnery.Turret]: { Quantity: 0 }
      },
      [Skill.Interest]: {},
      [Skill.Interrogation]: { Quantity: 0 },
      [Skill.Investigation]: { Quantity: 0 },
      [Skill.Language]: {},
      [Skill.Leadership]: { Quantity: 0 },
      [Skill.MartialArts]: { Quantity: 0 },
      [Skill.MedTech]: {
        [MedTech.General]: { Quantity: 0 },
        [MedTech.Veterinary]: { Quantity: 0 }
      },
      [Skill.MeleeWeapons]: { Quantity: 0 },
      [Skill.Navigation]: {
        [Navigation.Air]: { Quantity: 0 },
        [Navigation.Ground]: { Quantity: 0 },
        [Navigation.KFJump]: { Quantity: 0 },
        [Navigation.Sea]: { Quantity: 0 },
        [Navigation.Space]: { Quantity: 0 }
      },
      [Skill.Negotiation]: { Quantity: 0 },
      [Skill.Perception]: { Quantity: 0 },
      [Skill.Piloting]: {
        [Piloting.Aerospace]: { Quantity: 0 },
        [Piloting.Aircraft]: { Quantity: 0 },
        [Piloting.Battlesuit]: { Quantity: 0 },
        [Piloting.Ground]: { Quantity: 0 },
        [Piloting.Mech]: { Quantity: 0 },
        [Piloting.ProtoMech]: { Quantity: 0 },
        [Piloting.Railcraft]: { Quantity: 0 },
        [Piloting.Seacraft]: { Quantity: 0 },
        [Piloting.Spacecraft]: { Quantity: 0 },
        [Piloting.VTOL]: { Quantity: 0 }
      },
      [Skill.Prestidigitation]: {
        [Prestidigitation.PickPocket]: { Quantity: 0 },
        [Prestidigitation.Quickdraw]: { Quantity: 0 },
        [Prestidigitation.SleightOfHand]: { Quantity: 0 }
      },
      [Skill.Protocol]: {},
      [Skill.Running]: { Quantity: 0 },
      [Skill.Science]: {},
      [Skill.SecuritySystem]: {
        [SecuritySystem.Electrical]: { Quantity: 0 },
        [SecuritySystem.Mechanical]: { Quantity: 0 }
      },
      [Skill.SensorOperations]: { Quantity: 0 },
      [Skill.SmallArms]: { Quantity: 0 },
      [Skill.Stealth]: { Quantity: 0 },
      [Skill.Streetwise]: {},
      [Skill.SupportWeapons]: { Quantity: 0 },
      [Skill.Surgery]: {
        [Surgery.General]: { Quantity: 0 },
        [Surgery.Veterinary]: { Quantity: 0 }
      },
      [Skill.Survival]: {},
      [Skill.Swimming]: { Quantity: 0 },
      [Skill.Tactics]: {
        [Tactics.Air]: { Quantity: 0 },
        [Tactics.Infantry]: { Quantity: 0 },
        [Tactics.Land]: { Quantity: 0 },
        [Tactics.Sea]: { Quantity: 0 },
        [Tactics.Space]: { Quantity: 0 }
      },
      [Skill.Technician]: {
        [Technician.Aeronautics]: { Quantity: 0 },
        [Technician.Cybernetics]: { Quantity: 0 },
        [Technician.Electronics]: { Quantity: 0 },
        [Technician.Jets]: { Quantity: 0 },
        [Technician.Mechanical]: { Quantity: 0 },
        [Technician.Myomer]: { Quantity: 0 },
        [Technician.Nuclear]: { Quantity: 0 },
        [Technician.Weapons]: { Quantity: 0 }
      },
      [Skill.ThrownWeapons]: {
        [ThrownWeapons.Blades]: { Quantity: 0 },
        [ThrownWeapons.Blunt]: { Quantity: 0 },
        [ThrownWeapons.Spear]: { Quantity: 0 }
      },
      [Skill.Tracking]: {
        [Tracking.Urban]: { Quantity: 0 },
        [Tracking.Wilds]: { Quantity: 0 }
      },
      [Skill.Training]: { Quantity: 0 },
      [Skill.ZeroGOperations]: { Quantity: 0 },
      [Skill.Strategy]: {
        Quantity: 0,
        Speciality: undefined
      },
      [Skill.Scrounge]: {
        Quantity: 0,
        Speciality: undefined
      }
    };
    const TraitExperience: {
      [T in Trait]:
        ( T extends Trait.Compulsion ? { [Trigger: string]: number } 
        : T extends Trait.ExceptionalAttribute ? { [Value in Attribute]: number }
        : T extends Trait.NaturalAptitude ? { [Value in Skill]: number }
        : number)
    } = {
      [Trait.AlternativeID]: 0,
      [Trait.Ambidextrous]: 0,
      [Trait.AnimalEmpathy]: 0,
      [Trait.Attractive]: 0,
      [Trait.Citizenship]: 0,
      [Trait.Trueborn]: 0,
      [Trait.CombatSense]: 0,
      [Trait.Connections]: 0,
      [Trait.ExceptionalAttribute]: {
        [Attribute.Strength]: 0,
        [Attribute.Body]: 0,
        [Attribute.Dexterity]: 0,
        [Attribute.Reflexes]: 0,
        [Attribute.Intelligence]: 0,
        [Attribute.Willpower]: 0,
        [Attribute.Charisma]: 0,
        [Attribute.Edge]: 0
      },
      [Trait.FastLearner]: 0,
      [Trait.Fit]: 0,
      [Trait.GTolerance]: 0,
      [Trait.GoodHearing]: 0,
      [Trait.GoodVision]: 0,
      [Trait.Gregarious]: 0,
      [Trait.Implant]: 0,
      [Trait.Prosthetic]: 0,
      [Trait.NaturalAptitude]: {
        [Skill.Acrobatics]: 0,
        [Skill.Acting]: 0,
        [Skill.Administration]: 0,
        [Skill.AnimalHandling]: 0,
        [Skill.Appraisal]: 0,
        [Skill.Archery]: 0,
        [Skill.Art]: 0,
        [Skill.Artillery]: 0,
        [Skill.Career]: 0,
        [Skill.Climbing]: 0,
        [Skill.Communications]: 0,
        [Skill.Computers]: 0,
        [Skill.Cryptography]: 0,
        [Skill.Demolitions]: 0,
        [Skill.Disguise]: 0,
        [Skill.Driving]: 0,
        [Skill.EscapeArtist]: 0,
        [Skill.Forgery]: 0,
        [Skill.Gunnery]: 0,
        [Skill.Interest]: 0,
        [Skill.Interrogation]: 0,
        [Skill.Investigation]: 0,
        [Skill.Language]: 0,
        [Skill.Leadership]: 0,
        [Skill.MartialArts]: 0,
        [Skill.MedTech]: 0,
        [Skill.MeleeWeapons]: 0,
        [Skill.Navigation]: 0,
        [Skill.Negotiation]: 0,
        [Skill.Perception]: 0,
        [Skill.Piloting]: 0,
        [Skill.Prestidigitation]: 0,
        [Skill.Protocol]: 0,
        [Skill.Running]: 0,
        [Skill.Science]: 0,
        [Skill.SecuritySystem]: 0,
        [Skill.SensorOperations]: 0,
        [Skill.SmallArms]: 0,
        [Skill.Stealth]: 0,
        [Skill.Streetwise]: 0,
        [Skill.SupportWeapons]: 0,
        [Skill.Surgery]: 0,
        [Skill.Survival]: 0,
        [Skill.Swimming]: 0,
        [Skill.Tactics]: 0,
        [Skill.Technician]: 0,
        [Skill.ThrownWeapons]: 0,
        [Skill.Tracking]: 0,
        [Skill.Training]: 0,
        [Skill.ZeroGOperations]: 0,
        [Skill.Strategy]: 0,
        [Skill.Scrounge]: 0
      },
      [Trait.PainResistance]: 0,
      [Trait.Patient]: 0,
      [Trait.Phenotype]: 0,
      [Trait.PoisonResistance]: 0,
      [Trait.Property]: 0,
      [Trait.Rank]: 0,
      [Trait.SixthSense]: 0,
      [Trait.TechEmpathy]: 0,
      [Trait.ThickSkinned]: 0,
      [Trait.Title]: 0,
      [Trait.Bloodname]: 0,
      [Trait.Toughness]: 0,
      [Trait.AnimalAntipathy]: 0,
      [Trait.Bloodmark]: 0,
      [Trait.CombatParalysis]: 0,
      [Trait.Compulsion]: {},
      [Trait.DarkSecret]: 0,
      [Trait.Enemy]: 0,
      [Trait.GlassJaw]: 0,
      [Trait.Gremlins]: 0,
      [Trait.Handicap]: 0,
      [Trait.Illiterate]: 0,
      [Trait.Impatient]: 0,
      [Trait.InForLife]: 0,
      [Trait.Introvert]: 0,
      [Trait.LostLimb]: 0,
      [Trait.PoorHearing]: 0,
      [Trait.PoorVision]: 0,
      [Trait.SlowLearner]: 0,
      [Trait.ThinSkinned]: 0,
      [Trait.TDS]: 0,
      [Trait.Unattractive]: 0,
      [Trait.Unlucky]: 0,
      [Trait.Equipped]: 0,
      [Trait.ExtraIncome]: 0,
      [Trait.Reputation]: 0,
      [Trait.Wealth]: 0,
      [Trait.CustomVehicle]: 0,
      [Trait.DesignQuirk]: 0,
      [Trait.VehicleLevel]: 0,
      [Trait.Mutation]: 0,
      [Trait.Dependent]: 0
    }

    const processExp = (exp: Experience) => {
      if('Or' in exp) {
        OrExperience.push(exp);
      } else if ('Pick' in exp) {
        PickExperience.push(exp);
      } else if('Set' in exp) {
        SetExperience.push(exp);
      } else if('If' in exp) {
        IfExperience.push(exp);
      } else {
        switch(exp.Kind) {
          case Statistic.Attribute:
            AttributeExperience[exp.Attribute] += exp.Quantity;
            return;
          case Statistic.Skill:
            switch(exp.Skill) {
              case Skill.Acrobatics:
                const acrobatics = exp.Subskill;
                if(exp.Speciality) {
                  throw new Error('Not Implemented!');
                } else {
                  SkillExperience[exp.Skill][acrobatics].Quantity += exp.Quantity;
                }
                return;
              case Skill.AnimalHandling:
                const handleanimal = exp.Subskill;
                if(exp.Speciality) {
                  throw new Error('Not Implemented!');
                } else {
                  SkillExperience[exp.Skill][handleanimal].Quantity += exp.Quantity;
                }
                return;
              case Skill.Communications:
                const communications = exp.Subskill;
                if(exp.Speciality) {
                  throw new Error('Not Implemented!');
                } else {
                  SkillExperience[exp.Skill][communications].Quantity += exp.Quantity;
                }
                return;
              case Skill.Driving:
                const driving = exp.Subskill;
                if(exp.Speciality) {
                  throw new Error('Not Implemented!');
                } else {
                  SkillExperience[exp.Skill][driving].Quantity += exp.Quantity;
                }
                return;
              case Skill.Gunnery:
                const gunnery = exp.Subskill;
                if(exp.Speciality) {
                  throw new Error('Not Implemented!');
                } else {
                  SkillExperience[exp.Skill][gunnery].Quantity += exp.Quantity;
                }
                return;
              case Skill.MedTech:
                const medtech = exp.Subskill;
                if(exp.Speciality) {
                  throw new Error('Not Implemented!');
                } else {
                  SkillExperience[exp.Skill][medtech].Quantity += exp.Quantity;
                }
                return;
              case Skill.Navigation:
                const navigation = exp.Subskill;
                if(exp.Speciality) {
                  throw new Error('Not Implemented!');
                } else {
                  SkillExperience[exp.Skill][navigation].Quantity += exp.Quantity;
                }
                return;
              case Skill.Piloting:
                const piloting = exp.Subskill;
                if(exp.Speciality) {
                  throw new Error('Not Implemented!');
                } else {
                  SkillExperience[exp.Skill][piloting].Quantity += exp.Quantity;
                }
                return;
              case Skill.Prestidigitation:
                const prestidigitation = exp.Subskill;
                if(exp.Speciality) {
                  throw new Error('Not Implemented!');
                } else {
                  SkillExperience[exp.Skill][prestidigitation].Quantity += exp.Quantity;
                }
                return;
              case Skill.SecuritySystem:
                const securitysystem= exp.Subskill;
                if(exp.Speciality) {
                  throw new Error('Not Implemented!');
                } else {
                  SkillExperience[exp.Skill][securitysystem].Quantity += exp.Quantity;
                }
                return;
              case Skill.Surgery:
                const surgery= exp.Subskill;
                if(exp.Speciality) {
                  throw new Error('Not Implemented!');
                } else {
                  SkillExperience[exp.Skill][surgery].Quantity += exp.Quantity;
                }
                return;
              case Skill.Tactics:
                const tactics= exp.Subskill;
                if(exp.Speciality) {
                  throw new Error('Not Implemented!');
                } else {
                  SkillExperience[exp.Skill][tactics].Quantity += exp.Quantity;
                }
                return;
              case Skill.Technician:
                const technician= exp.Subskill;
                if(exp.Speciality) {
                  throw new Error('Not Implemented!');
                } else {
                  SkillExperience[exp.Skill][technician].Quantity += exp.Quantity;
                }
                return;
              case Skill.ThrownWeapons:
                const thrownweapons = exp.Subskill;
                if(exp.Speciality) {
                  throw new Error('Not Implemented!');
                } else {
                  SkillExperience[exp.Skill][thrownweapons].Quantity += exp.Quantity;
                }
                return;
              case Skill.Tracking:
                const tracking = exp.Subskill;
                if(exp.Speciality) {
                  throw new Error('Not Implemented!');
                } else {
                  SkillExperience[exp.Skill][tracking].Quantity += exp.Quantity;
                }
                return;
              // Language, Career, Protocol, Streetwise, Survival, Art, Interest all need to fall through here.
              case Skill.Language:
              case Skill.Career:
              case Skill.Protocol:
              case Skill.Streetwise:
              case Skill.Survival:
              case Skill.Art:
              case Skill.Interest:
              case Skill.Science:
                if(exp.Speciality) {
                  throw new Error('Not Implemented!');
                } else {
                  if(exp.Subskill instanceof RegExp) throw new Error('A subskill pattern cannot be used here!');
                  if(exp.Subskill in SkillExperience[exp.Skill]) {
                    SkillExperience[exp.Skill][exp.Subskill].Quantity += exp.Quantity;
                  } else {
                    SkillExperience[exp.Skill][exp.Subskill] = { Quantity: exp.Quantity };
                  }
                }
                return;
              default:
                if(exp.Speciality) {
                  throw new Error('Not Implemented!');
                } else {
                  SkillExperience[exp.Skill].Quantity += exp.Quantity;
                }
                return;
            }
          case Statistic.Trait:
            switch(exp.Trait) {
              case Trait.Phenotype:
                if ('Phenotype' in exp) phenotypeExperience.push(exp);
                TraitExperience[exp.Trait] += exp.Quantity;
                return;
              case Trait.Compulsion:
                if(!('Trigger' in exp) ) throw new Error('Compulsion must have a trigger!')
                if(exp.Trigger in TraitExperience[exp.Trait]) {
                  TraitExperience[exp.Trait][exp.Trigger] += exp.Quantity
                } else {
                  TraitExperience[exp.Trait] = {
                    [exp.Trigger]: exp.Quantity,
                    ...TraitExperience[exp.Trait]
                  }
                }
                return;
              case Trait.ExceptionalAttribute:
                if(!('Attribute' in exp)) throw new Error('Exceptional Attribute must have an attribute assigned!');
                const attribute = exp.Attribute as Attribute;
                TraitExperience[exp.Trait][attribute] += exp.Quantity;
                return;
              case Trait.NaturalAptitude:
                if(!('Skill' in exp)) throw new Error('Natural aptitude must have a skill assigned!');
                const skill = exp.Skill as Skill;
                TraitExperience[exp.Trait][skill] += exp.Quantity;
                return;
              default:
                TraitExperience[exp.Trait] += exp.Quantity;
                return;
            }
        }
      }
    }

    [
      ...(this.stageZero?.experience ?? []),
      ...(this.stageOne?.experience ?? []),
      ...(this.stageTwo?.experience ?? []),
      ...((this.stageThree ?? []).map(component => component.experience).flatMap(exp => exp)),
      ...((this.stageFour ?? []).map(component => component.experience).flatMap(exp => exp)),
      ...this.affiliationExperience
    ].forEach(processExp);

    const atts = EnumMap(Attribute).map(att => { return { Kind: Statistic.Attribute, Attribute: att, Quantity: AttributeExperience[att as Attribute]}})
    const skills = EnumMap(Skill).flatMap(skill => { 
      switch(skill) {
        case Skill.Acrobatics:
        case Skill.AnimalHandling:
        case Skill.Communications:
        case Skill.Driving:
        case Skill.Gunnery:
        case Skill.MedTech:
        case Skill.Navigation:
        case Skill.Piloting:
        case Skill.Prestidigitation:
        case Skill.SecuritySystem:
        case Skill.Surgery:
        case Skill.Tactics:
        case Skill.Technician:
        case Skill.ThrownWeapons:
        case Skill.Tracking:
        case Skill.Language:
        case Skill.Career:
        case Skill.Protocol:
        case Skill.Streetwise:
        case Skill.Survival:
        case Skill.Art:
        case Skill.Interest:
        case Skill.Science:
          const subskill = (SkillExperience[skill as Skill] as { [any:string]: { Quantity: number }});
          return Object.keys(subskill).map(sub => { return { Kind: Statistic.Skill, Skill: skill, Subskill: sub, Quantity: subskill[sub].Quantity }})
        default:
          return [{ Kind: Statistic.Skill, Skill: skill, Quantity: (SkillExperience[skill as Skill] as { Quantity: number }).Quantity}]
      }
    });
    const traits = EnumMap(Trait).flatMap(trait => {
      switch(trait) {
        case Trait.Compulsion:
          const triggers = TraitExperience[trait];
          return Object.keys(triggers).map(trigger => { return { Kind: Statistic.Trait, Trait: trait, Trigger: trigger, Quantity: triggers[trigger] }});
        case Trait.ExceptionalAttribute:
          const attributes = TraitExperience[trait] as { [value in Attribute]: number };
          return Object.keys(attributes).map(att =>  { return { Kind: Statistic.Trait, Trait: trait, Attribute: att, Quantity: attributes[(+att) as keyof typeof attributes] }});
        case Trait.NaturalAptitude:
          const skills = TraitExperience[trait] as { [value in Skill]: number };
          return Object.keys(skills).map(skill =>  { return { Kind: Statistic.Trait, Trait: trait, Skill: skill, Quantity: skills[(+skill) as keyof typeof skills] }});

        default:
          return [{ Kind: Statistic.Trait, Trait: trait, Quantity: (TraitExperience[trait as Trait])}]
    }});
    //Should this also include Set and If exp?
    const experience = [...atts, ...skills, ...traits]
      .map(exp => exp as Experience)
      .filter(exp => ('Or' in exp) || ('Pick' in exp) ? false : exp.Quantity !== 0);
    return [...experience, ...phenotypeExperience];
  }

  get affiliationExperience(): Experience[] {
    const stageZeroExperience = this.stageZero?.affiliationExperience ?? [];
    const stageOneExperience = this.stageOne?.changeAffState === 'off'
      ? stageZeroExperience
      : this.stageOne?.affiliationExperience ?? [];
    const stageTwoChangeAffState = this.stageTwo?.changeAffState ?? 'off';
    const stageTwoExperience = stageTwoChangeAffState === 'off'
      ? stageOneExperience
      : this.stageTwo?.affiliationExperience ?? [];
    const affNames: { [value in Stage]: string | undefined } = {
      0: this.stageZero?.currentAffiliation?.Name,
      1: this.stageOne?.currentAffiliation.Name,
      2: this.stageTwo?.currentAffiliation.Name,
      3: undefined,
      4: undefined
    }

    //I sorta hate this but i just need something to work correctly for now
    if(affNames[2]) {
      if(affNames[2] !== affNames[1]) {
        return [...stageOneExperience, ...stageTwoExperience].map(exp => { return { ...exp, Quantity: Math.floor(exp.Quantity / 2) } })
      } else {
        return stageOneExperience;
      }
    } else {
      if(affNames[1]) {
        if(affNames[1] !== affNames[0]) {
          return [...stageZeroExperience, ...stageOneExperience].map(exp => { return { ...exp, Quantity: Math.floor(exp.Quantity / 2) } })
        } else {
          return stageZeroExperience;
        }
      } else {
        if(affNames[0]) {
          return stageZeroExperience
        } else {
          return [];
        }
      }
    }
  }

  CurrentLanguage = new ReplaySubject<Experience & { Kind: Statistic.Skill, Skill: Skill.Language, Subskill: string }>();

  get Reqs(): Requirement[] {
    const orReqs: Requirement[] = [];
    const andReqs: Requirement[] = [];
    const notReqs: Requirement[] = [];

    const attributeReqs: Partial<{
      [att in Attribute]: OneOrBoth<Record<'upper', number>, Record<'lower', number>>
    }> = {}
    let skillReqs: Partial<{
      [S in Skill]: 
        ( S extends Skill.Acrobatics ? { [Subskill in Acrobatics]: OneOrBoth<Record<'upper', number>, Record<'lower', number>> }
        : S extends Skill.AnimalHandling ? { [Subskill in AnimalHandling]: OneOrBoth<Record<'upper', number>, Record<'lower', number>>}
        : S extends Skill.Communications ? { [Subskill in Communications]:OneOrBoth<Record<'upper', number>, Record<'lower', number>>}
        : S extends Skill.Driving ? { [Subskill in Driving]: OneOrBoth<Record<'upper', number>, Record<'lower', number>>}
        : S extends Skill.Gunnery ? { [Subskill in Gunnery]:OneOrBoth<Record<'upper', number>, Record<'lower', number>>}
        : S extends Skill.MedTech ? { [Subskill in MedTech]:OneOrBoth<Record<'upper', number>, Record<'lower', number>>}
        : S extends Skill.Navigation ? { [Subskill in Navigation]:OneOrBoth<Record<'upper', number>, Record<'lower', number>>}
        : S extends Skill.Piloting ? { [Subskill in Piloting]:OneOrBoth<Record<'upper', number>, Record<'lower', number>>}
        : S extends Skill.Prestidigitation ? { [Subskill in Prestidigitation]:OneOrBoth<Record<'upper', number>, Record<'lower', number>>}
        : S extends Skill.SecuritySystem ? { [Subskill in SecuritySystem]:OneOrBoth<Record<'upper', number>, Record<'lower', number>>}
        : S extends Skill.Surgery ? { [Subskill in Surgery]:OneOrBoth<Record<'upper', number>, Record<'lower', number>>}
        : S extends Skill.Tactics ? { [Subskill in Tactics]:OneOrBoth<Record<'upper', number>, Record<'lower', number>>}
        : S extends Skill.Technician ? { [Subskill in Technician]:OneOrBoth<Record<'upper', number>, Record<'lower', number>>}
        : S extends Skill.ThrownWeapons ? { [Subskill in ThrownWeapons]:OneOrBoth<Record<'upper', number>, Record<'lower', number>>}
        : S extends Skill.Tracking ? { [Subskill in Tracking]:OneOrBoth<Record<'upper', number>, Record<'lower', number>>}
        : S extends (Skill.Language | Skill.Career | Skill.Protocol | Skill.Streetwise | Skill.Survival | Skill.Art | Skill.Interest) ? {[Subskill: string]: OneOrBoth<Record<'upper', number>, Record<'lower', number>>}
        : OneOrBoth<Record<'upper', number>, Record<'lower', number>>)
    }> = {};
    const traitReqs: Partial<{
      [T in Trait]:
        ( T extends Trait.Compulsion ? { [Trigger: string]: OneOrBoth<Record<'upper', number>, Record<'lower', number>> } 
        : T extends Trait.ExceptionalAttribute ? { [Value in Attribute]: OneOrBoth<Record<'upper', number>, Record<'lower', number>> }
        : T extends Trait.NaturalAptitude ? { [Value in Skill]: OneOrBoth<Record<'upper', number>, Record<'lower', number>> }
        : OneOrBoth<Record<'upper', number>, Record<'lower', number>>)
    }>[] = [];

    const processAttReq = (att: Attribute, value: Record<'upper', number> | Record<'lower', number>) => {
      const current = attributeReqs[att];

      if(!current) {
        attributeReqs[att] = value;
        return;
      }
      if('lower' in value) {
        if('lower' in current) {
          attributeReqs[att] = { ...current, 'lower': Math.max(current.lower, value.lower) };
        } else {
          attributeReqs[att] = { ...current, ...value };
        }
      } else {
        if('upper' in current) {
          attributeReqs[att] = { ...current, 'upper': Math.min(current.upper, value.upper) };
        } else {
          attributeReqs[att] = { ...current, ...value };
        }
      }
    }

    const processSkillReq = <S extends Skill>(skill: S,value: Record<'upper', number> | Record<'lower', number>, subskill: 
      ( S extends Skill.Acrobatics ? Acrobatics
      : S extends Skill.AnimalHandling ? AnimalHandling
      : S extends Skill.Communications ? Communications
      : S extends Skill.Driving ? Driving
      : S extends Skill.Gunnery ? Gunnery
      : S extends Skill.MedTech ? MedTech
      : S extends Skill.Navigation ? Navigation
      : S extends Skill.Piloting ? Piloting
      : S extends Skill.Prestidigitation ? Prestidigitation
      : S extends Skill.SecuritySystem ? SecuritySystem
      : S extends Skill.Surgery ? Surgery
      : S extends Skill.Tactics ? Tactics
      : S extends Skill.Technician ? Technician
      : S extends Skill.ThrownWeapons ? ThrownWeapons
      : S extends Skill.Tracking ? Tracking
      : S extends (Skill.Language | Skill.Career | Skill.Protocol | Skill.Streetwise | Skill.Survival | Skill.Art | Skill.Interest) ? string
      : undefined)) => {
      let current = skillReqs[skill];
      if(current) {
        switch(skill) {
          case Skill.Acrobatics:
          case Skill.AnimalHandling:
          case Skill.Communications:
          case Skill.Driving:
          case Skill.Gunnery:
          case Skill.MedTech:
          case Skill.Navigation:
          case Skill.Piloting:
          case Skill.Prestidigitation:
          case Skill.SecuritySystem:
          case Skill.Surgery:
          case Skill.Tactics:
          case Skill.Technician:
          case Skill.ThrownWeapons:
          case Skill.Tracking:
          case Skill.Language:
          case Skill.Career:
          case Skill.Protocol:
          case Skill.Streetwise:
          case Skill.Survival:
          case Skill.Art:
          case Skill.Interest:
            if(subskill) {
              if(subskill in current) {
                current = current[subskill as keyof typeof skillReqs[Skill]];
                if(!current) {
                  skillReqs = {...skillReqs, [skill]: value };
                  return;
                } else {
                  if('lower' in value) {
                    if('lower' in current && typeof current['lower'] === 'number') {
                      skillReqs[skill] = { ...current, 'lower': Math.max(current['lower'] as number, value.lower) };
                    } else {
                      skillReqs[skill] = { ...current, ...value };
                    }
                  } else {
                    if('upper' in current && typeof current['upper'] === 'number') {
                      skillReqs[skill] = { ...current, 'upper': Math.min(current['upper'], value.upper) };
                    } else {
                      skillReqs[skill] = { ...current, ...value };
                    }
                  }
                }
              } else {
                skillReqs = {...skillReqs, [skill]: { ...skillReqs[skill], [subskill]: value } };
              }
            } else {
              throw new Error('This should not happen!');
            }
            return;
          default:
            if(!current) {
              skillReqs = {...skillReqs, [skill]: value };
              return;
            }
            if('lower' in value) {
              if('lower' in current && typeof current.lower === 'number') {
                skillReqs[skill] = { ...current, 'lower': Math.max(current.lower, value.lower) };
              } else {
                skillReqs[skill] = { ...current, ...value };
              }
            } else {
              if('upper' in current && typeof current.upper === 'number') {
                skillReqs[skill] = { ...current, 'upper': Math.min(current.upper, value.upper) };
              } else {
                skillReqs[skill] = { ...current, ...value };
              }
            }
            return;
        }
      } else {
        if(subskill) {
          skillReqs = {...skillReqs, [skill]: { [subskill]: value } };
        } else {
          skillReqs = {...skillReqs, [skill]: value };
        }
      }
    }

    const processReq = (req: Requirement) => {
      if('Not' in req) notReqs.push(req);
      if('And' in req) andReqs.push(req);
      if('Or' in req) orReqs.push(req);
      if(!('Kind' in req)) throw new Error('Kind may not be missing from a requirment!');
      if(!('Level' in req)) return; //This isnt an error its just not implemented yet
      switch(req.Kind) {
        case Statistic.Attribute:
          switch(req.Op) {
            case '>':
              processAttReq(req.Attribute, { lower: req.Level + 1 });
              return;
            case '>=':
              processAttReq(req.Attribute, { lower: req.Level });
              return;
            case '<':
              processAttReq(req.Attribute, { upper: req.Level - 1 });
              return;
            case '<=':
              processAttReq(req.Attribute, { upper: req.Level });
              return;
            default:
              //does the = op even really mave much sense?  maybe it should be removed?
              return;
          }
        case Statistic.Skill:
          const subskill = 'Subskill' in req 
            ? (req.Subskill instanceof RegExp 
              ? req.Subskill.source 
              : req.Subskill) 
            : undefined;
          switch(req.Op) {
            case '>':
              processSkillReq(req.Skill, { lower: req.Level + 1 }, subskill);
              return;
            case '>=':
              processSkillReq(req.Skill, { lower: req.Level }, subskill);
              return;
            case '<':
              processSkillReq(req.Skill, { upper: req.Level - 1 }, subskill);
              return;
            case '<=':
              processSkillReq(req.Skill, { upper: req.Level }, subskill);
              return;
            default:
              //does the = op even really mave much sense?  maybe it should be removed?
              return;
          }
        default:
          throw new Error('How did this even happen?');
      }
    };

    const reqs: Requirement[] = [
      ...this.defaultReqs,
      ...(this.stageZero ? this.stageZero.reqs : []),
      ...(this.stageZero?.affReqs ?? []),
      ...(this.stageOne ? this.stageOne.reqs : []),
      ...(this.stageTwo ? this.stageTwo.reqs : []),
      ...(this.stageThree?.map(component => component.Reqs).flatMap(req => req) ?? []),
      ...(this.stageFour?.map(component => component.Reqs).flatMap(req => req) ?? [])
    ];

    const affiliation = this.stageZero?.currentAffiliation;
    const hasNaturalAptitudeReq = this.stageZero?.affiliationExperience.some(experience =>
      'Kind' in experience &&
      experience.Kind === Statistic.Trait &&
      experience.Trait === Trait.NaturalAptitude &&
      'Skill' in experience &&
      (experience.Skill === Skill.Protocol || experience.Skill === Skill.Strategy)
    ) ?? false;

    if (
      affiliation?.Name === 'Federated Suns' &&
      (affiliation.Citation.Book === Book.ATimeOfWar || affiliation.Citation.Book === Book.FieldManual3085) &&
      hasNaturalAptitudeReq
    ) {
      reqs.push({
        Kind: Statistic.Attribute,
        Attribute: Attribute.Intelligence,
        Op: '>=',
        Level: 4
      });
    }

    //return [...attributeReqs, ...skillReqs, ...traitReqs];
    return reqs;
  }

  get ReqsForDisplay(): Requirement[] {
    return requirementsForDisplay(this.Reqs);
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }
  ngAfterViewInit(): void {
    this.subscriptions.push(
      this.stageZero.languageChanged.subscribe(lang => this.CurrentLanguage.next(lang))
    );
    this.ref.detectChanges();
  }

  onStage2BackgroundChanged(): void {
    this.RealLife = [];
    this.ref.detectChanges();
    this.ref.markForCheck();
  }

  characterExp: Experience[] = [];
  ngOnInit(): void {
    this.subscriptions.push(this.character.Experience.subscribe({
      next: (value) => this.characterExp.push(value)
    }));
  }

  showHideItemizedExp(_: Event) {
    this.toggleItemizedList(this.itemizedExp);
  }

  showHideItemizedReqs(_: Event) {
    this.toggleItemizedList(this.itemizedReqs);
  }

  private toggleItemizedList(input: ElementRef<HTMLInputElement>): void {
    input.nativeElement.value = input.nativeElement.value === 'on' ? 'off' : 'on';
  }

  RealLife: {
    stage: Exclude<Stage, 0 | 1 | 2>
    index: number,
    year: Observable<Eternal>,
    startingYear: Eternal,
    aff: AffiliationInfo,
    education?: EducationInfo,
    previousEducationCache?: EducationInfo[]
  }[] = []
  addRealLife(e: Event, stage: Exclude<Stage, 0 | 1 | 2>) {
    const previousStage = this.LatestStage3Or4 ?? this.stageTwo;
    if (!previousStage) {
      throw new Error('Cannot add a real-life stage before completing Stage 2 or the child-labor module.');
    }
    const characterStartingYear = this.vitals?.startingYear;
    if (characterStartingYear !== undefined && previousStage.affYear >= characterStartingYear) {
      throw new Error('Cannot add a real-life stage when the previous stage ends at or after the character start year.');
    }

    this.RealLife.unshift({
      stage: stage,
      index: (this.RealLife.length) + 0,
      year: previousStage.affYearChanged,
      startingYear: previousStage.affYear,
      aff: { ...previousStage.currentAffiliation }
    });
  }

  removeRealLife(e: Event) {
    this.RealLife.shift();
  }

  previousEducationFor(stage: (typeof this.RealLife)[number]): EducationInfo[] {
    if (stage.previousEducationCache) return stage.previousEducationCache;
    const index = this.RealLife.indexOf(stage);
    stage.previousEducationCache = index < 0
      ? []
      : this.RealLife.slice(index + 1).flatMap(previous =>
        previous.stage === 3 && previous.education ? [previous.education] : []
      );
    return stage.previousEducationCache;
  }

  previousBackgroundsFor(stage: (typeof this.RealLife)[number]): Partial<Record<Stage, string[]>> {
    const index = this.RealLife.indexOf(stage);
    const backgrounds: Partial<Record<Stage, string[]>> = {
      1: this.stageOne?.currentBackground ? [this.stageOne.currentBackground.Name] : [],
      2: this.stageTwo?.currentBackground ? [this.stageTwo.currentBackground.Name] : [],
      3: [],
      4: []
    };

    this.RealLife.slice(index + 1).forEach((previous, offset) => {
      const realLifeIndex = index + offset + 1;
      if (previous.stage === 3) {
        const componentIndex = this.RealLife.slice(0, realLifeIndex + 1)
          .filter(entry => entry.stage === 3).length - 1;
        const education = previous.education ?? this.stageThree?.toArray()[componentIndex]?.currentBackground;
        if (education) backgrounds[3]?.push(education.Name);
      } else {
        const componentIndex = this.RealLife.slice(0, realLifeIndex + 1)
          .filter(entry => entry.stage === 4).length - 1;
        const background = this.stageFour?.toArray()[componentIndex]?.currentBackground;
        if (background) backgrounds[4]?.push(background.Name);
      }
    });

    return backgrounds;
  }

  previousFieldsFor(stage: (typeof this.RealLife)[number]): { Level: EducationType, Name: string }[] {
    const index = this.RealLife.indexOf(stage);
    return this.RealLife.slice(index + 1).flatMap((previous, offset) => {
      if (previous.stage !== 3) return [];
      const realLifeIndex = index + offset + 1;
      const componentIndex = this.RealLife.slice(0, realLifeIndex + 1)
        .filter(entry => entry.stage === 3).length - 1;
      return (this.stageThree?.toArray()[componentIndex]?.fieldSelections ?? [])
        .flatMap(selection => selection.field
          ? [{ Level: selection.type, Name: selection.field.Name }]
          : []);
    });
  }

  onEducationBackgroundChanged(
    stage: (typeof this.RealLife)[number],
    education: EducationInfo | undefined
  ): void {
    stage.education = education;
    this.RealLife.forEach(realLife => realLife.previousEducationCache = undefined);
    this.ref.detectChanges();
    this.ref.markForCheck();
  }
}