import type { PatientCohort, VascularAccessRoute } from './pn';

export interface CatalogMetadata {
  catalogVersion: string;
  auditDate: string;
  jurisdiction: string;
  regulatoryAuthority: string;
  clinicalAuthority: string;
  excludedNonUsBrands: string[];
}

export interface Mcb2ChamberContainer {
  volumeMl: number;
  productCode: string;
  ndc: string;
}

export interface Mcb2ChamberPerLiter {
  aminoAcidsGrams: number;
  dextroseHydrousGrams: number;
  nitrogenGrams: number;
  kcalFromDextrose: number;
  kcalFromAminoAcids: number;
  totalKcal: number;
  sodiumMeq: number;
  potassiumMeq: number;
  magnesiumMeq: number;
  calciumMeq: number;
  phosphateMmol: number;
  acetateMeq: number;
  chlorideMeq: number;
  osmolarityMOsm: number;
  pH: number;
  pHRange: [number, number];
  maxAluminumMcg: number;
}

export interface Mcb2ChamberProduct {
  id: string;
  name: string;
  manufacturer: string;
  hasElectrolytes: boolean;
  calciumSaltForm?: string;
  routeEligibility: VascularAccessRoute[];
  fdaApprovedPopulations: string[];
  neonateCeftriaxoneContraindication?: boolean;
  aminoAcidPercent: number;
  dextrosePercent: number;
  perLiter: Mcb2ChamberPerLiter;
  maxInfusionRateAdultMlKgHr: number;
  rateLimitingComponentAdult: string;
  containers: Mcb2ChamberContainer[];
  sourceCitation: string;
}

export interface Mcb3ChamberPerLiter {
  aminoAcidsGrams: number;
  dextroseAnhydrousGrams: number;
  dextroseHydrousGrams: number;
  lipidGrams: number;
  nitrogenGrams: number;
  kcalFromDextrose: number;
  kcalFromAminoAcids: number;
  kcalFromLipid: number;
  totalKcal: number;
  sodiumMeq: number;
  potassiumMeq: number;
  magnesiumMeq: number;
  magnesiumMmol: number;
  calciumMeq: number;
  calciumMmol: number;
  phosphateMmol: number;
  sulfateMeq: number;
  acetateMeq: number;
  chlorideMeq: number;
  osmolarityMOsm: number;
  pH: number;
}

export interface Mcb3ChamberBag {
  volumeMl: number;
  ndc: string;
  usCommercialStatus?: string;
  aminoAcidsGrams: number;
  nitrogenGrams: number;
  dextroseAnhydrousGrams: number;
  dextroseHydrousGrams: number;
  lipidGrams: number;
  totalKcal: number;
  sodiumMeq: number;
  potassiumMeq: number;
  magnesiumMeq: number;
  calciumMeq: number;
  phosphateMmol: number;
  acetateMeq: number;
  chlorideMeq: number;
}

export interface Mcb3ChamberProduct {
  id: string;
  name: string;
  manufacturer: string;
  nda: string;
  hasElectrolytes: boolean;
  calciumSaltForm: string;
  phosphateForm: string;
  lipidComponent: string;
  allergens: string[];
  routeEligibility: VascularAccessRoute[];
  fdaApprovedPopulations: string[];
  hardAgeExclusionUnderYears: number;
  pediatricNote: string;
  adultDailyVolumeRangeMlKgDay: [number, number];
  adultMaxDailyVolumeMlKgDay: number;
  maxInfusionRateAdultMlKgHr: number;
  infusionDurationHoursRange: [number, number];
  perLiter: Mcb3ChamberPerLiter;
  bags: Mcb3ChamberBag[];
  sourceCitation: string;
}

export interface IleOilCompositionPercent {
  soybean: number;
  mct: number;
  olive: number;
  fish: number;
}

export interface IleEssentialFattyAcidsMgPerMl {
  linoleicMean: number;
  linoleicRange?: [number, number];
  alphaLinolenicMean: number;
  alphaLinolenicRange?: [number, number];
  epaRangePct?: [number, number];
  dhaRangePct?: [number, number];
  arachidonicRangePct?: [number, number];
}

export interface IleDosingBounds {
  adultRecommendedGKgDay?: [number, number];
  adultStableGKgDay?: [number, number];
  adultCriticallyIllMaxGKgDay?: number;
  adultMaxGKgDay?: number;
  adultMaxRatePiGKgHr?: number;
  adultMaxRateAspenGKgHr?: number;
  adultEfadMinGramsPerKcal?: number;
  pediatricBirthTo2YrInitGKgDay?: [number, number];
  pediatricBirthTo2YrMaxGKgDay?: number;
  pediatric2To12YrInitGKgDay?: [number, number];
  pediatric2To12YrMaxGKgDay?: number;
  pediatric2To17YrMaxGKgDay?: number;
  adolescent12To17YrInitGKgDay?: [number, number];
  adolescent12To17YrMaxGKgDay?: number;
  pediatricLabeledGKgDay?: number;
  pediatricOffLabelMaxReportedGKgDay?: number;
  pediatricMaxRateGKgHr?: number;
  pediatricMaxRateMlKgHr?: number;
  pretermEfadFloorGKgDay?: number;
}

export interface IleTnaValidatedRange {
  aa: [number, number];
  dextrose: [number, number];
  lipid: [number, number];
}

export interface IleContainer {
  volumeMl: number;
  type: string;
  ndcEach?: string;
  ndcCarton?: string;
}

export interface LipidEmulsionProduct {
  id: string;
  name: string;
  genericClass: string;
  manufacturer: string;
  concentrationPercent: number;
  lipidGramsPerMl: number;
  kcalPerMl: number;
  kcalPerGramLipid: number;
  directInfusionAllowed?: boolean;
  oilCompositionPercent: IleOilCompositionPercent;
  essentialFattyAcidsMgPerMl?: IleEssentialFattyAcidsMgPerMl;
  omega6ToOmega3Ratio?: string;
  phytosterolsMgPerL?: number;
  alphaTocopherolMgPer100MlRange?: [number, number];
  intrinsicPhosphateMmolPerL: number;
  osmolarityMOsmPerL: number;
  osmolalityMOsmPerKg: number;
  pHRange: [number, number];
  maxAluminumMcgPerL: number;
  allergens: string[];
  fdaApprovedPopulations: string[];
  tnaAllowed?: boolean;
  requiresVentedSpike?: boolean;
  dosing?: IleDosingBounds;
  tnaValidatedBoundsPercent?: Record<string, IleTnaValidatedRange>;
  containers: IleContainer[];
  sourceCitation: string;
}

export interface MviNutrientProfile {
  vitaminAMcgRae: number;
  vitaminAIu: number;
  vitaminDMcg: number;
  vitaminDIu: number;
  vitaminEMg: number;
  vitaminK1Mcg: number;
  ascorbicAcidMg: number;
  thiamineMg: number;
  riboflavinMg: number;
  niacinamideMg: number;
  pyridoxineMg: number;
  dexpanthenolMg: number;
  folicAcidMcg: number;
  biotinMcg: number;
  cyanocobalaminMcg: number;
}

export interface PediatricMviWeightBracket {
  minKg: number;
  maxKgExclusive: number | null;
  doseMl?: number;
  doseMlPerKg?: number;
}

export interface AdultMultivitaminProduct {
  id: string;
  name: string;
  manufacturer: string;
  population: 'adult_and_pediatric_11yr_plus';
  standardDoseMl: number;
  containsVitaminK: boolean;
  perStandardDose: MviNutrientProfile;
  sourceCitation: string;
}

export interface PediatricMultivitaminProduct {
  id: string;
  name: string;
  manufacturer: string;
  population: 'neonate_and_pediatric_under_11yr';
  standardFullDoseMl: number;
  containsVitaminK: boolean;
  weightDosingFdaPi: PediatricMviWeightBracket[];
  weightDosingAspenNagAma: PediatricMviWeightBracket[];
  per5MlFullDose: MviNutrientProfile;
  sourceCitation: string;
}

export type MultivitaminProduct = AdultMultivitaminProduct | PediatricMultivitaminProduct;

export interface TraceElementPerMl {
  zincMcg: number;
  copperMcg: number;
  manganeseMcg: number;
  seleniumMcg: number;
  chromiumMcg: number;
}

export interface TralementWeightBracket {
  minKg: number;
  maxKg: number | null;
  doseMlDay: number;
}

export interface SingleTraceStrength {
  concentrationMcgPerMl: number;
  label: string;
}

export interface MultiTraceProduct {
  id: string;
  name: string;
  manufacturer: string;
  type: 'multi_trace';
  minWeightKg: number;
  maxWeightKgExclusive?: number;
  vialVolumeMl: number;
  perMl: TraceElementPerMl;
  weightDosingBrackets?: TralementWeightBracket[];
  dosingRule?: string;
  sourceCitation: string;
}

export interface SingleTraceProduct {
  id: string;
  name: string;
  type: 'single_trace';
  element: 'zinc' | 'selenium' | 'copper' | 'manganese' | 'chromium';
  availableStrengths: SingleTraceStrength[];
  sourceCitation: string;
}

export type TraceElementProduct = MultiTraceProduct | SingleTraceProduct;

export interface CompoundingBaseStock {
  id: string;
  name: string;
  category: 'dextrose' | 'diluent' | 'amino_acid_adult' | 'amino_acid_peds';
  gramsPerMl: number;
  kcalPerMl: number;
  intrinsicAcetateMeqPerL?: number;
  intrinsicChlorideMeqPerL?: number;
  osmolarityMOsmPerMl: number;
  sourceCitation: string;
}

export interface ElectrolyteConcentrate {
  id: string;
  name: string;
  sodiumMeqPerMl?: number;
  potassiumMeqPerMl?: number;
  calciumMeqPerMl?: number;
  calciumMgPerMl?: number;
  magnesiumMeqPerMl?: number;
  phosphorusMmolPerMl?: number;
  potassiumPerMmolPhos?: number;
  sodiumPerMmolPhos?: number;
  chlorideMeqPerMl?: number;
  acetateMeqPerMl?: number;
  sulfateMeqPerMl?: number;
  osmolarityMOsmPerMl: number;
}

export interface CommonAdditiveOrConcomitantLipid {
  id: string;
  name: string;
  concentration?: string;
  tnaCompatible?: boolean;
  twoInOneCompatible?: boolean;
  minBagUnits?: number;
  adultDailyDoseMg?: [number, number];
  renalCrClUnder50DoseMg?: number;
  refeedingAdultDoseMg?: number;
  standardSupplementDoseMg?: number;
  chlorideAcidLoadMeqPerMl?: number;
  fdaNeonatalDoseMgHclPerGramAa?: number;
  solubilityCurveAltMgHclPerGramAa?: [number, number];
  maxAluminumMcgPerL?: number;
  pediatricDoseMgKgDay?: [number, number];
  neonatalConcentrationUnitsPerMlBag?: [number, number];
  adultCentralRecommended?: boolean;
  admixInPnAllowed?: boolean;
  advisory?: string;
  lipidVehicle?: string;
  lipidGramsPerMl?: number;
  kcalPerMl?: number;
  intrinsicPhosphateMmolPerL?: number;
  sourceCitation: string;
}

export interface CohortDosingGuideline {
  cohort: PatientCohort;
  label: string;
  proteinGKgDayRange: [number, number];
  energyKcalKgDayRange: [number, number];
  girMaxMgKgMin: number;
  girTypicalRangeMgKgMin: [number, number];
  soIleMaxGKgDay: number;
  multiOilIleRangeGKgDay: [number, number];
  fluidMlKgDayRange: [number, number];
  dosingWeightNote: string;
  clinicalNotes: string;
}

export interface PediatricDosingGuideline {
  cohort: Extract<
    PatientCohort,
    'adolescent_11_17y' | 'pediatric_1_10y' | 'term_neonate_infant' | 'preterm_neonate'
  >;
  label: string;
  aaInitGKgDayRange: [number, number];
  aaGoalGKgDayRange: [number, number];
  aaHardMaxGKgDay: number;
  girInitRangeMgKgMin: [number, number];
  girGoalRangeMgKgMin: [number, number];
  girHardMaxMgKgMin: number;
  ileInitRangeGKgDay: [number, number];
  ileGoalRangeGKgDay: [number, number];
  ileHardMaxGKgDay: number;
  ileMaxRateGKgHr: number;
  sourceCitation: string;
}

export interface ElectrolyteDosingGuideline {
  electrolyte: 'sodium' | 'potassium' | 'calcium' | 'phosphorus' | 'magnesium';
  unit: 'mEq' | 'mmol';
  adultDailyRange: [number, number];
  adultDailyIsPerKg: boolean;
  adultConcentrationCeilingPerL?: number;
  adultDailyMaxCeiling: number;
  pretermPerKgRange: [number, number];
  pediatricUnder50KgPerKgRange: [number, number];
  adolescentOver50KgRange: [number, number];
}

export interface Hco3ClAcetateBracket {
  minBicarbonateMeqPerL: number | null;
  maxBicarbonateMeqPerL: number | null;
  acidBaseLabel: string;
  recommendedChloridePct: number;
  recommendedAcetatePct: number;
}
