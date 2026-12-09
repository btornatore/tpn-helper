export type PatientCohort =
  | 'adult_stable'
  | 'adult_icu_sepsis_trauma'
  | 'adult_tbi'
  | 'adult_burns'
  | 'adult_open_abdomen'
  | 'adult_high_output_ecf'
  | 'adult_obese'
  | 'adult_aki'
  | 'adult_ckd_hd'
  | 'adult_crrt'
  | 'adult_hepatic'
  | 'adult_heart_failure'
  | 'adult_refeeding_risk'
  // Reserved for v1.1 (Phase 6) — zero breaking schema changes:
  | 'adolescent_11_17y'
  | 'pediatric_1_10y'
  | 'term_neonate_infant'
  | 'preterm_neonate';

export type AdultDiseaseModifier =
  | 'adult_icu_sepsis_trauma'
  | 'adult_tbi'
  | 'adult_burns'
  | 'adult_open_abdomen'
  | 'adult_high_output_ecf'
  | 'adult_obese'
  | 'adult_aki'
  | 'adult_ckd_hd'
  | 'adult_crrt'
  | 'adult_hepatic'
  | 'adult_heart_failure'
  | 'adult_refeeding_risk';

export type VascularAccessRoute = 'peripheral' | 'midline' | 'central';

export type PnDeliveryModality =
  | 'mcb_2chamber'
  | 'mcb_3chamber'
  | 'custom_2in1'
  | 'custom_3in1_tna';

export type McbSizingMethod = 'energy' | 'protein' | 'dextrose' | 'volume';

export type CyclingProtocol =
  | 'continuous_24h'
  | 'stanford_2hr_ramp'
  | 'ramp_2hr_up_1hr_down'
  | 'adult_1hr_halfrate';

export type AllergenFlag = 'egg' | 'soybean' | 'peanut' | 'fish';

export type DosingWeightBasis =
  | 'actual'
  | 'dry'
  | 'ibw'
  | 'adjusted_0.25'
  | 'adjusted_0.40';

export type IbwFormula = 'hamwi_metric' | 'hamwi_us_lb' | 'devine';

export type Sex = 'male' | 'female';

export interface PatientLabs {
  sodiumMeqPerL?: number;
  potassiumMeqPerL?: number;
  chlorideMeqPerL?: number;
  bicarbonateMeqPerL?: number;
  calciumMgPerDl?: number;
  ionizedCalciumMgPerDl?: number;
  phosphorusMgPerDl?: number;
  magnesiumMgPerDl?: number;
  glucoseMgPerDl?: number;
  bunMgPerDl?: number;
  creatinineMgPerDl?: number;
  triglyceridesMgPerDl?: number;
  totalBilirubinMgPerDl?: number;
  directBilirubinMgPerDl?: number;
  alkalinePhosphataseUPerL?: number;
  ggtUPerL?: number;
  albuminGPerDl?: number;
  hba1cPercent?: number;
}

export interface ConcomitantInfusions {
  propofol1PctRateMlHr: number;
  propofolHoursPerDay: number;
  clevidipineRateMlHr: number;
  clevidipineHoursPerDay: number;
  dextrose5PctCarrierMlDay: number;
}

export interface PatientClinicalContext {
  cohort: PatientCohort;
  activeModifiers?: AdultDiseaseModifier[];
  ageYears: number;
  gestationalAgeWeeks?: number;
  sex: Sex;
  actualWeightKg: number;
  dosingWeightBasis: DosingWeightBasis;
  effectiveDosingWeightKg: number;
  heightCm: number;
  route: VascularAccessRoute;
  allergies: AllergenFlag[];
  labs: PatientLabs;
  concomitantInfusions: ConcomitantInfusions;
  isDiabetesOrHighRiskInsulin?: boolean;
  isOnHighDoseSteroids?: boolean;
  isSevereRefeedingRisk?: boolean;
  isUnmonitoredOrFloorLine?: boolean;
  hasHighOutputGiLoss?: boolean;
  giLossVolumeMlDay?: number;
}

export interface ElectrolyteTargets {
  sodiumMeq: number;
  potassiumMeq: number;
  calciumMeq: number;
  magnesiumMeq: number;
  phosphorusMmol: number;
  chlorideToAcetateRatioPct: number;
  preferSodiumPhosphate: boolean;
}

export interface TraceElementOrderItem {
  productId: string;
  doseMl: number;
}

export interface AdditiveOrders {
  multivitaminId: string;
  multivitaminVolumeMl: number;
  traceElementId: string;
  traceElementVolumeMl: number;
  traceElementOrders?: TraceElementOrderItem[];
  extraZincMg: number;
  extraSeleniumMcg: number;
  regularInsulinUnits: number;
  famotidineMg: number;
  thiamineMg: number;
  folicAcidMg: number;
  phytonadioneMg: number;
  lCysteineHclMgPerGramAa: number;
  levocarnitineMg: number;
  heparinUnitsPerMlBag: number;
  ironDextranIncluded: boolean;
  albuminIncluded: boolean;
  octreotideRequestedInBag: boolean;
}

export interface MacroTargets {
  aminoAcidsGrams: number;
  dextroseHydrousGrams: number;
  lipidGrams: number;
  totalVolumeMl: number;
}

export interface PnRegimenOrder {
  modality: PnDeliveryModality;
  mcbProductId?: string;
  mcbSizingMethod?: McbSizingMethod;
  mcbTargetValue?: number;
  ileProductId?: string;
  ileSeparateInfusionHours?: number;
  ileDaysPerWeek?: number;
  aaStockId: string;
  dextroseStockId: string;
  macros: MacroTargets;
  electrolytes: ElectrolyteTargets;
  additives: AdditiveOrders;
  cyclingProtocol: CyclingProtocol;
  infusionDurationHours: number;
}

export interface AnthropometricResult {
  actualWeightKg: number;
  heightCm: number;
  heightInches: number;
  bmiKgPerM2: number;
  bsaM2: number;
  ibwKg: number;
  adjustedBw25Kg: number;
  adjustedBw40Kg: number;
  effectiveDosingWeightKg: number;
  hollidaySegarFluidMlDay: number;
  isObese: boolean;
}

export interface CompoundingVolumesResult {
  aaStockVolumeMl: number;
  dextroseStockVolumeMl: number;
  ileInBagVolumeMl: number;
  ileSeparateVolumeMl: number;
  electrolyteAndAdditiveVolumeMl: number;
  totalSolutesVolumeMl: number;
  swfiVolumeMl: number;
  finalBagVolumeMl: number;
  volumeExceededBySolutes: boolean;
  minimumAchievableVolumeMl: number;
  finalAaPercent: number;
  finalDextrosePercent: number;
  finalLipidPercent: number;
}

export interface ElectrolyteSaltBreakdown {
  kPhosMl: number;
  kPhosPhosphateMmol: number;
  kPhosPotassiumMeq: number;
  naPhosMl: number;
  naPhosPhosphateMmol: number;
  naPhosSodiumMeq: number;
  kClMl: number;
  kClMeq: number;
  kAcetateMl: number;
  kAcetateMeq: number;
  naClMl: number;
  naClMeq: number;
  naAcetateMl: number;
  naAcetateMeq: number;
  mgSulfateMl: number;
  mgSulfateMeq: number;
  caGluconateMl: number;
  caGluconateMeq: number;
  addedSaltChlorideMeq: number;
  addedSaltAcetateMeq: number;
  intrinsicAaAcetateMeq: number;
  intrinsicAaChlorideMeq: number;
  elcysChlorideAcidLoadMeq: number;
  totalAcetateMeq: number;
  totalChlorideMeq: number;
  totalElectrolyteVolumeMl: number;
  totalElectrolyteOsmolarityMOsm: number;
  unfulfilledSodiumShortfallMeq: number;
  unfulfilledPotassiumShortfallMeq: number;
  coupledCationFloorExceeded: boolean;
  distinctSaltCount: number;
}

export interface CyclingScheduleStep {
  hourStart: number;
  hourEnd: number;
  phase: 'step_up_1' | 'step_up_2' | 'peak' | 'step_down_2' | 'step_down_1' | 'continuous';
  exactRateMlHr: number;
  roundedRateMlHr: number;
}

export interface CyclingResult {
  protocol: CyclingProtocol;
  totalVolumeMl: number;
  durationHours: number;
  basalRateF_MlHr: number;
  peakRateMlHr: number;
  roundedPeakRateMlHr: number;
  totalDeliveredVolumeMl: number;
  volumeErrorPercent: number;
  peakGirMgKgMin: number;
  peakIleRateGKgHr: number;
  peakPotassiumRateMeqHr: number;
  scheduleSteps: CyclingScheduleStep[];
}

export interface InsulinTitrationResult {
  recommendedInitialIcrUnitsPerGramDex: number;
  recommendedInitialUnits: number;
  unroundedInitialUnits: number;
  recommendedTitratedUnits: number;
  unroundedTitratedUnits: number;
  titrationAction: 'hold_pn' | 'zero' | 'reduce_50_or_remove' | 'reduce_20' | 'maintain_icr' | 'increase' | 'avoid_routine_preterm';
  rationale: string;
}
