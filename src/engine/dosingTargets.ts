import {
  ADULT_COHORT_DOSING_GUIDELINES,
  PEDIATRIC_COHORT_DOSING_GUIDELINES,
} from '../data/dosingGuidelines';
import { getTraceElementById } from '../data/micronutrientCatalog';
import type {
  CohortDosingGuideline,
  MultiTraceProduct,
  PediatricDosingGuideline,
} from '../types/formulary';
import type {
  AnthropometricResult,
  PatientClinicalContext,
  PatientCohort,
  PatientLabs,
} from '../types/pn';

/**
 * Continuous 24-hour Glucose Infusion Rate (mg/kg/min).
 * Source: ASPEN PN Dosing 1-Sheet (2020), p. 3; ASPEN Skills Lab 2.0 (2023), p. 3.
 */
export function calculateGir24h(dextroseHydrousGrams: number, weightKg: number): number {
  if (weightKg <= 0) {
    return 0;
  }
  return (dextroseHydrousGrams * 1000) / (weightKg * 1440);
}

/**
 * Instantaneous / Peak Infusion Rate GIR (mg/kg/min) for cyclic or custom duration PN.
 */
export function calculateGirFromRate(
  dextroseConcentrationGPerMl: number,
  flowRateMlHr: number,
  weightKg: number,
): number {
  if (weightKg <= 0) {
    return 0;
  }
  return (dextroseConcentrationGPerMl * flowRateMlHr * 1000) / (weightKg * 60);
}

/**
 * Inverse GIR formula: Target GIR (mg/kg/min) -> Daily Dextrose Hydrous Grams over 24 h.
 * 1.44 * GIR * weightKg.
 */
export function calculateDextroseGramsFromGir(
  targetGirMgKgMin: number,
  weightKg: number,
): number {
  return 1.44 * targetGirMgKgMin * weightKg;
}

export function getAdultCohortGuideline(
  cohort: PatientCohort,
): CohortDosingGuideline | undefined {
  return ADULT_COHORT_DOSING_GUIDELINES.find((g) => g.cohort === cohort);
}

export function getPediatricCohortGuideline(
  cohort: PatientCohort,
): PediatricDosingGuideline | undefined {
  return PEDIATRIC_COHORT_DOSING_GUIDELINES.find((g) => g.cohort === cohort);
}

export function isPediatricOrNeonatalCohort(cohort: PatientCohort): boolean {
  return (
    cohort === 'adolescent_11_17y' ||
    cohort === 'pediatric_1_10y' ||
    cohort === 'term_neonate_infant' ||
    cohort === 'preterm_neonate'
  );
}

/**
 * Pediatric MVI volume recommendation (Infuvite Pediatric / M.V.I. Pediatric).
 * Supports FDA PI weight brackets vs ASPEN/NAG-AMA option.
 * Sources: Infuvite Pediatric PI (DailyMed); ASPEN PN Dosing 1-Sheet Table 7 (2020).
 */
export function calculatePediatricMviDoseMl(
  weightKg: number,
  mode: 'fda_pi' | 'aspen_nag_ama' = 'fda_pi',
): number {
  if (mode === 'aspen_nag_ama') {
    if (weightKg < 2.5) {
      return 2.0 * weightKg;
    }
    return 5.0;
  }
  if (weightKg < 1.0) {
    return 1.5;
  }
  if (weightKg < 3.0) {
    return 3.25;
  }
  return 5.0;
}

export interface TraceRecommendation {
  holdMultiTraceForCholestasis: boolean;
  recommendedMultiTraceId: 'tralement' | 'multrys' | 'none';
  recommendedMultiTraceMlDay: number;
  recommendedExtraZincMcgDay: number;
  recommendedExtraSeleniumMcgDay: number;
  copperMcgDay: number;
  manganeseMcgDay: number;
  rationale: string;
}

/**
 * Trace element dosing & hepatobiliary cholestasis rule.
 * Hold multi-trace (Cu/Mn) ONLY when Direct Bili > 2.0 mg/dL OR Total Bili >= 2.5 mg/dL.
 * Keep full trace elements in isolated Alk Phos elevation.
 * Sources: Tralement & Multrys DailyMed PIs; ASPEN PN Dosing 1-Sheet (2020); 2023 ASPEN Preterm Guidelines.
 */
export function calculateMultiTraceRecommendation(
  weightKg: number,
  labs: PatientLabs,
  cohort: PatientCohort,
): TraceRecommendation {
  const isCholestatic =
    (labs.directBilirubinMgPerDl !== undefined && labs.directBilirubinMgPerDl > 2.0) ||
    (labs.totalBilirubinMgPerDl !== undefined && labs.totalBilirubinMgPerDl >= 2.5);

  const isPedsOrNeonate =
    cohort === 'preterm_neonate' ||
    cohort === 'term_neonate_infant' ||
    cohort === 'pediatric_1_10y';

  if (isCholestatic) {
    const zincMcg = isPedsOrNeonate ? 50 * weightKg : 4000;
    const selMcg = isPedsOrNeonate ? 2 * weightKg : 60;
    return {
      holdMultiTraceForCholestasis: true,
      recommendedMultiTraceId: 'none',
      recommendedMultiTraceMlDay: 0,
      recommendedExtraZincMcgDay: zincMcg,
      recommendedExtraSeleniumMcgDay: selMcg,
      copperMcgDay: 0,
      manganeseMcgDay: 0,
      rationale:
        'Cholestasis criteria met (Direct Bili > 2.0 mg/dL or Total Bili >= 2.5 mg/dL): hold multi-trace (Cu/Mn) and supply individual Zinc + Selenium.',
    };
  }

  if (weightKg >= 10) {
    const tralement = getTraceElementById('tralement') as MultiTraceProduct | undefined;
    let doseMl = 1.0;
    if (weightKg < 20) doseMl = 0.2;
    else if (weightKg < 30) doseMl = 0.4;
    else if (weightKg < 40) doseMl = 0.6;
    else if (weightKg < 50) doseMl = 0.8;

    const perMl = tralement?.perMl;
    return {
      holdMultiTraceForCholestasis: false,
      recommendedMultiTraceId: 'tralement',
      recommendedMultiTraceMlDay: doseMl,
      recommendedExtraZincMcgDay: 0,
      recommendedExtraSeleniumMcgDay: 0,
      copperMcgDay: perMl ? perMl.copperMcg * doseMl : 300 * doseMl,
      manganeseMcgDay: perMl ? perMl.manganeseMcg * doseMl : 55 * doseMl,
      rationale: `Tralement weight-bracketed dose (${doseMl.toFixed(1)} mL/day).`,
    };
  }

  // < 10 kg: Multrys (0.3 mL/kg/d rounded to nearest 0.1 mL, max 1.0 mL/d; 0.4-0.59 kg: 0.2 mL QOD)
  const multrys = getTraceElementById('multrys') as MultiTraceProduct | undefined;
  const doseMl =
    weightKg < 0.6
      ? 0.1 // 0.2 mL QOD daily average
      : Math.min(1.0, Math.round(weightKg * 0.3 * 10) / 10);
  const perMl = multrys?.perMl;

  return {
    holdMultiTraceForCholestasis: false,
    recommendedMultiTraceId: 'multrys',
    recommendedMultiTraceMlDay: doseMl,
    recommendedExtraZincMcgDay: 0,
    recommendedExtraSeleniumMcgDay: 0,
    copperMcgDay: perMl ? perMl.copperMcg * doseMl : 60 * doseMl,
    manganeseMcgDay: perMl ? perMl.manganeseMcg * doseMl : 3 * doseMl,
    rationale:
      weightKg < 0.6
        ? 'Multrys 0.2 mL every other day (0.4-0.59 kg) plus individual daily Zn/Se.'
        : `Multrys 0.3 mL/kg/day rounded to nearest 0.1 mL (${doseMl.toFixed(1)} mL/day).`,
  };
}

export interface RecommendedMacroTargets {
  energyKcalDayRange: [number, number];
  proteinGramsDayRange: [number, number];
  girMaxMgKgMin: number;
  fluidMlDayRange: [number, number];
  day1ChoCapGrams?: number;
  dosingBasisNote: string;
}

export interface TargetCalculationOptions {
  useSccmIcuObesityAbw?: boolean;
  crrtBaseProteinGKgDay?: number;
}

/**
 * Compute cohort-stratified daily energy, protein, GIR ceiling, and fluid targets.
 * Sources: ASPEN PN Dosing 1-Sheet (2020); SCCM/ASPEN ICU (2016); ASPEN Refeeding Consensus (2020); 2023 Preterm Guidelines.
 */
export function calculateRecommendedTargets(
  context: PatientClinicalContext,
  anthro: AnthropometricResult,
  options: TargetCalculationOptions = {},
): RecommendedMacroTargets {
  const pedGuideline = getPediatricCohortGuideline(context.cohort);
  if (pedGuideline) {
    const wt = anthro.effectiveDosingWeightKg;
    const minGir = pedGuideline.girGoalRangeMgKgMin[0];
    const maxGir = pedGuideline.girGoalRangeMgKgMin[1];
    const minKcal = pedGuideline.aaGoalGKgDayRange[0] * 4 + calculateDextroseGramsFromGir(minGir, 1) * 3.4 + pedGuideline.ileGoalRangeGKgDay[0] * 10;
    const maxKcal = pedGuideline.aaGoalGKgDayRange[1] * 4 + calculateDextroseGramsFromGir(maxGir, 1) * 3.4 + pedGuideline.ileGoalRangeGKgDay[1] * 10;
    return {
      energyKcalDayRange: [Math.round(minKcal * wt), Math.round(maxKcal * wt)],
      proteinGramsDayRange: [
        pedGuideline.aaGoalGKgDayRange[0] * wt,
        pedGuideline.aaGoalGKgDayRange[1] * wt,
      ],
      girMaxMgKgMin: pedGuideline.girHardMaxMgKgMin,
      fluidMlDayRange: [
        anthro.hollidaySegarFluidMlDay * 0.8,
        anthro.hollidaySegarFluidMlDay * 1.2,
      ],
      dosingBasisNote: `${pedGuideline.label} (${wt.toFixed(2)} kg).`,
    };
  }

  const adultGuideline = getAdultCohortGuideline(context.cohort) ?? ADULT_COHORT_DOSING_GUIDELINES[0]!;
  const wt = anthro.effectiveDosingWeightKg;

  if (context.cohort === 'adult_obese' || anthro.isObese) {
    const ibw = anthro.ibwKg;
    const abw = anthro.actualWeightKg;
    const proteinPerKg = anthro.bmiKgPerM2 > 40 ? 2.5 : 2.0;
    const energyRange: [number, number] =
      options.useSccmIcuObesityAbw && anthro.bmiKgPerM2 <= 50
        ? [11 * abw, 14 * abw]
        : [22 * ibw, 25 * ibw];
    return {
      energyKcalDayRange: energyRange,
      proteinGramsDayRange: [2.0 * ibw, proteinPerKg * ibw],
      girMaxMgKgMin: 4.0,
      fluidMlDayRange: [30 * anthro.adjustedBw25Kg, 35 * anthro.adjustedBw25Kg],
      dosingBasisNote:
        options.useSccmIcuObesityAbw && anthro.bmiKgPerM2 <= 50
          ? 'SCCM/ASPEN ICU Obesity: 11-14 kcal/kg ABW; 2.0-2.5 g/kg IBW protein.'
          : 'ASPEN Obesity: 22-25 kcal/kg IBW; 2.0-2.5 g/kg IBW protein.',
    };
  }

  if (context.cohort === 'adult_crrt') {
    const baseGKg = options.crrtBaseProteinGKgDay ?? 2.0;
    const targetGKg = Math.min(2.5, baseGKg + 0.2);
    return {
      energyKcalDayRange: [
        adultGuideline.energyKcalKgDayRange[0] * wt,
        adultGuideline.energyKcalKgDayRange[1] * wt,
      ],
      proteinGramsDayRange: [targetGKg * wt, 2.5 * wt],
      girMaxMgKgMin: adultGuideline.girMaxMgKgMin,
      fluidMlDayRange: [
        adultGuideline.fluidMlKgDayRange[0] * wt,
        adultGuideline.fluidMlKgDayRange[1] * wt,
      ],
      dosingBasisNote: 'CRRT: base protein + 0.2 g/kg/d (capped at 2.5 g/kg/d).',
    };
  }

  if (context.cohort === 'adult_refeeding_risk') {
    const day1ChoCap = context.isSevereRefeedingRisk ? 100 : 150;
    const energyLow = context.isSevereRefeedingRisk ? 10 * wt : 10 * wt;
    const energyHigh = context.isSevereRefeedingRisk ? 15 * wt : 20 * wt;
    return {
      energyKcalDayRange: [energyLow, energyHigh],
      proteinGramsDayRange: [
        adultGuideline.proteinGKgDayRange[0] * wt,
        adultGuideline.proteinGKgDayRange[1] * wt,
      ],
      girMaxMgKgMin: adultGuideline.girMaxMgKgMin,
      fluidMlDayRange: [
        adultGuideline.fluidMlKgDayRange[0] * wt,
        adultGuideline.fluidMlKgDayRange[1] * wt,
      ],
      day1ChoCapGrams: day1ChoCap,
      dosingBasisNote: context.isSevereRefeedingRisk
        ? 'Severe Refeeding Day 1: 10-15 kcal/kg/d, <= 100 g/d total CHO (incl. IV drips) + Thiamine 100 mg.'
        : 'Refeeding Risk Day 1: 10-20 kcal/kg/d, 100-150 g/d total CHO (incl. IV drips) + Thiamine 100 mg.',
    };
  }

  return {
    energyKcalDayRange: [
      adultGuideline.energyKcalKgDayRange[0] * wt,
      adultGuideline.energyKcalKgDayRange[1] * wt,
    ],
    proteinGramsDayRange: [
      adultGuideline.proteinGKgDayRange[0] * wt,
      adultGuideline.proteinGKgDayRange[1] * wt,
    ],
    girMaxMgKgMin: adultGuideline.girMaxMgKgMin,
    fluidMlDayRange: [
      adultGuideline.fluidMlKgDayRange[0] * wt,
      adultGuideline.fluidMlKgDayRange[1] * wt,
    ],
    dosingBasisNote: adultGuideline.dosingWeightNote,
  };
}
