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
  AdultDiseaseModifier,
  AnthropometricResult,
  PatientClinicalContext,
  PatientCohort,
  PatientLabs,
} from '../types/pn';

export const ADULT_DISEASE_MODIFIER_IDS: readonly AdultDiseaseModifier[] = [
  'adult_icu_sepsis_trauma',
  'adult_tbi',
  'adult_burns',
  'adult_open_abdomen',
  'adult_high_output_ecf',
  'adult_obese',
  'adult_aki',
  'adult_ckd_hd',
  'adult_crrt',
  'adult_hepatic',
  'adult_heart_failure',
  'adult_refeeding_risk',
];

const ADULT_MODIFIER_SET = new Set<string>(ADULT_DISEASE_MODIFIER_IDS);

export function getEffectiveAdultModifiers(
  context: PatientClinicalContext,
  isObeseAnthro = false,
): AdultDiseaseModifier[] {
  const result: AdultDiseaseModifier[] = [];
  const seen = new Set<AdultDiseaseModifier>();

  if (context.activeModifiers !== undefined) {
    for (const mod of context.activeModifiers) {
      if (ADULT_MODIFIER_SET.has(mod) && !seen.has(mod)) {
        seen.add(mod);
        result.push(mod);
      }
    }
  } else if (ADULT_MODIFIER_SET.has(context.cohort)) {
    const mod = context.cohort as AdultDiseaseModifier;
    seen.add(mod);
    result.push(mod);
  }

  if (isObeseAnthro && !seen.has('adult_obese')) {
    seen.add('adult_obese');
    result.push('adult_obese');
  }

  return result;
}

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
  _activeModifiers?: AdultDiseaseModifier[],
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
  activeModifiers?: AdultDiseaseModifier[];
  conflictBadge?: string;
}

export interface TargetCalculationOptions {
  useSccmIcuObesityAbw?: boolean;
  crrtBaseProteinGKgDay?: number;
}

interface ModifierTargetCandidate {
  mod: AdultDiseaseModifier;
  label: string;
  energyRange: [number, number];
  proteinRange: [number, number];
  girMax: number;
  fluidRange: [number, number];
  day1ChoCap?: number;
  note: string;
}

function buildModifierCandidate(
  mod: AdultDiseaseModifier,
  anthro: AnthropometricResult,
  options: TargetCalculationOptions,
): ModifierTargetCandidate {
  const guideline = getAdultCohortGuideline(mod) ?? ADULT_COHORT_DOSING_GUIDELINES[0]!;
  const wt = anthro.effectiveDosingWeightKg;

  if (mod === 'adult_obese') {
    const ibw = anthro.ibwKg;
    const abw = anthro.actualWeightKg;
    const proteinPerKg = anthro.bmiKgPerM2 > 40 ? 2.5 : 2.0;
    const energyRange: [number, number] =
      options.useSccmIcuObesityAbw && anthro.bmiKgPerM2 <= 50
        ? [11 * abw, 14 * abw]
        : [22 * ibw, 25 * ibw];
    return {
      mod,
      label: guideline.label,
      energyRange,
      proteinRange: [2.0 * ibw, proteinPerKg * ibw],
      girMax: 4.0,
      fluidRange: [30 * anthro.adjustedBw25Kg, 35 * anthro.adjustedBw25Kg],
      note:
        options.useSccmIcuObesityAbw && anthro.bmiKgPerM2 <= 50
          ? 'SCCM/ASPEN ICU Obesity: 11-14 kcal/kg ABW; 2.0-2.5 g/kg IBW protein.'
          : 'ASPEN Obesity: 22-25 kcal/kg IBW; 2.0-2.5 g/kg IBW protein.',
    };
  }

  if (mod === 'adult_crrt') {
    const baseGKg = options.crrtBaseProteinGKgDay ?? 2.0;
    const targetGKg = Math.min(2.5, baseGKg + 0.2);
    return {
      mod,
      label: guideline.label,
      energyRange: [
        guideline.energyKcalKgDayRange[0] * wt,
        guideline.energyKcalKgDayRange[1] * wt,
      ],
      proteinRange: [targetGKg * wt, 2.5 * wt],
      girMax: guideline.girMaxMgKgMin,
      fluidRange: [
        guideline.fluidMlKgDayRange[0] * wt,
        guideline.fluidMlKgDayRange[1] * wt,
      ],
      note: 'CRRT: base protein + 0.2 g/kg/d (capped at 2.5 g/kg/d).',
    };
  }

  if (mod === 'adult_refeeding_risk') {
    return {
      mod,
      label: guideline.label,
      energyRange: [10 * wt, 20 * wt],
      proteinRange: [
        guideline.proteinGKgDayRange[0] * wt,
        guideline.proteinGKgDayRange[1] * wt,
      ],
      girMax: guideline.girMaxMgKgMin,
      fluidRange: [
        guideline.fluidMlKgDayRange[0] * wt,
        guideline.fluidMlKgDayRange[1] * wt,
      ],
      day1ChoCap: 150,
      note:
        'Refeeding Risk Day 1 (da Silva et al., 2020): 10-20 kcal/kg/d, 100-150 g/d total dextrose (incl. IV drips) + Thiamine 100 mg; reduce by 50% if electrolytes drop precipitously.',
    };
  }

  return {
    mod,
    label: guideline.label,
    energyRange: [
      guideline.energyKcalKgDayRange[0] * wt,
      guideline.energyKcalKgDayRange[1] * wt,
    ],
    proteinRange: [
      guideline.proteinGKgDayRange[0] * wt,
      guideline.proteinGKgDayRange[1] * wt,
    ],
    girMax: guideline.girMaxMgKgMin,
    fluidRange: [
      guideline.fluidMlKgDayRange[0] * wt,
      guideline.fluidMlKgDayRange[1] * wt,
    ],
    note: guideline.dosingWeightNote,
  };
}

/**
 * Compute cohort-stratified daily energy, protein, GIR ceiling, and fluid targets.
 * Supports multi-modifier conflict resolution (strictest safety ceiling wins).
 * Sources: ASPEN PN Dosing 1-Sheet (2020); SCCM/ASPEN ICU (2016); ASPEN Refeeding Consensus (da Silva et al., 2020); 2023 Preterm Guidelines.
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

  const modifiers = getEffectiveAdultModifiers(context, anthro.isObese);
  if (modifiers.length === 0) {
    const stableGuideline = ADULT_COHORT_DOSING_GUIDELINES[0]!;
    const wt = anthro.effectiveDosingWeightKg;
    return {
      energyKcalDayRange: [
        stableGuideline.energyKcalKgDayRange[0] * wt,
        stableGuideline.energyKcalKgDayRange[1] * wt,
      ],
      proteinGramsDayRange: [
        stableGuideline.proteinGKgDayRange[0] * wt,
        stableGuideline.proteinGKgDayRange[1] * wt,
      ],
      girMaxMgKgMin: stableGuideline.girMaxMgKgMin,
      fluidMlDayRange: [
        stableGuideline.fluidMlKgDayRange[0] * wt,
        stableGuideline.fluidMlKgDayRange[1] * wt,
      ],
      dosingBasisNote: stableGuideline.dosingWeightNote,
      activeModifiers: [],
    };
  }

  const candidates = modifiers.map((mod) => buildModifierCandidate(mod, anthro, options));

  if (candidates.length === 1) {
    const single = candidates[0]!;
    return {
      energyKcalDayRange: single.energyRange,
      proteinGramsDayRange: single.proteinRange,
      girMaxMgKgMin: single.girMax,
      fluidMlDayRange: single.fluidRange,
      ...(single.day1ChoCap !== undefined ? { day1ChoCapGrams: single.day1ChoCap } : {}),
      dosingBasisNote: single.note,
      activeModifiers: modifiers,
    };
  }

  // Multi-modifier deterministic resolution: strictest safety ceiling wins
  const hasRefeeding = modifiers.includes('adult_refeeding_risk');
  const maxEnergy = Math.min(...candidates.map((c) => c.energyRange[1]));
  const refeedingCand = candidates.find((c) => c.mod === 'adult_refeeding_risk');
  const minEnergy =
    hasRefeeding && refeedingCand
      ? Math.min(maxEnergy, refeedingCand.energyRange[0])
      : Math.min(maxEnergy, Math.max(...candidates.map((c) => c.energyRange[0])));

  const girMaxMgKgMin = Math.min(...candidates.map((c) => c.girMax));
  const choCaps = candidates
    .map((c) => c.day1ChoCap)
    .filter((v): v is number => v !== undefined);
  const day1ChoCapGrams = choCaps.length > 0 ? Math.min(...choCaps) : undefined;

  const maxFluid = Math.min(...candidates.map((c) => c.fluidRange[1]));
  const hasFluidRestriction = modifiers.some(
    (m) =>
      m === 'adult_heart_failure' ||
      m === 'adult_ckd_hd' ||
      m === 'adult_hepatic' ||
      m === 'adult_aki' ||
      m === 'adult_refeeding_risk',
  );
  const minFluid = hasFluidRestriction
    ? Math.min(maxFluid, Math.min(...candidates.map((c) => c.fluidRange[0])))
    : Math.min(maxFluid, Math.max(...candidates.map((c) => c.fluidRange[0])));

  const hasCrrt = modifiers.includes('adult_crrt');
  const restrictiveProteinMods = candidates.filter(
    (c) => c.mod === 'adult_ckd_hd' || c.mod === 'adult_heart_failure',
  );
  let maxProtein =
    !hasCrrt && restrictiveProteinMods.length > 0
      ? Math.min(...restrictiveProteinMods.map((c) => c.proteinRange[1]))
      : Math.max(...candidates.map((c) => c.proteinRange[1]));

  if (hasRefeeding && maxEnergy > 0) {
    maxProtein = Math.min(maxProtein, (0.85 * maxEnergy) / 4);
  }
  const minProtein = Math.min(
    maxProtein,
    Math.max(...candidates.map((c) => c.proteinRange[0])),
  );

  // Conflict detection when active modifiers pull in opposite directions
  const hypermetabolicSet = new Set<AdultDiseaseModifier>([
    'adult_icu_sepsis_trauma',
    'adult_tbi',
    'adult_burns',
    'adult_open_abdomen',
    'adult_high_output_ecf',
  ]);
  const fluidRestrictiveSet = new Set<AdultDiseaseModifier>([
    'adult_heart_failure',
    'adult_ckd_hd',
    'adult_hepatic',
    'adult_aki',
  ]);
  const highFluidSet = new Set<AdultDiseaseModifier>([
    'adult_burns',
    'adult_high_output_ecf',
    'adult_open_abdomen',
  ]);
  const hypercatabolicProteinSet = new Set<AdultDiseaseModifier>([
    'adult_icu_sepsis_trauma',
    'adult_tbi',
    'adult_burns',
    'adult_open_abdomen',
    'adult_high_output_ecf',
    'adult_obese',
  ]);

  const clauses: string[] = [];
  if (hasRefeeding && modifiers.some((m) => hypermetabolicSet.has(m))) {
    clauses.push(
      'Refeeding Day-1 cap (≤20 kcal/kg, ≤150 g Dex) overrides hypermetabolic energy target',
    );
  } else if (
    !hasRefeeding &&
    modifiers.includes('adult_obese') &&
    modifiers.some((m) => highFluidSet.has(m))
  ) {
    clauses.push('Hypocaloric obesity ceiling overrides hypermetabolic kcal range');
  }

  if (
    modifiers.some((m) => fluidRestrictiveSet.has(m)) &&
    modifiers.some((m) => highFluidSet.has(m))
  ) {
    clauses.push('Fluid restriction ceiling overrides high-output/resuscitation fluid range');
  }

  if (hasCrrt && (modifiers.includes('adult_ckd_hd') || modifiers.includes('adult_aki'))) {
    clauses.push(
      'CRRT high-protein target overrides non-CRRT renal protein cap (verify active RRT modality)',
    );
  } else if (
    !hasCrrt &&
    restrictiveProteinMods.length > 0 &&
    modifiers.some((m) => hypercatabolicProteinSet.has(m))
  ) {
    clauses.push('Restrictive protein ceiling caps hypercatabolic protein target');
  }

  const conflictBadge =
    clauses.length > 0
      ? `Modifier conflict resolved (strictest ceiling): ${clauses.join(' • ')}`
      : undefined;

  return {
    energyKcalDayRange: [minEnergy, maxEnergy],
    proteinGramsDayRange: [minProtein, maxProtein],
    girMaxMgKgMin,
    fluidMlDayRange: [minFluid, maxFluid],
    ...(day1ChoCapGrams !== undefined ? { day1ChoCapGrams } : {}),
    dosingBasisNote: `Active modifiers (${candidates.map((c) => c.label).join(' + ')}): resolved via strictest safety ceiling.`,
    activeModifiers: modifiers,
    ...(conflictBadge ? { conflictBadge } : {}),
  };
}
