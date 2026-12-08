import { getIleById } from '../data/ileCatalog';
import type { PatientCohort } from '../types/pn';

export interface EfadEvaluationInput {
  ileProductId: string;
  ileDailyGrams: number;
  ileDaysPerWeek?: number;
  totalDailyKcal: number;
  weightKg: number;
  cohort: PatientCohort;
  concomitantLinoleicAcidMgDay?: number;
}

export interface EfadEvaluationResult {
  meetsEfadThreshold: boolean;
  effectiveDailyIleGrams: number;
  requiredMinIleGramsDay: number;
  requiredLinoleicAcidMgDay: number;
  deliveredLinoleicAcidMgDay: number;
  linoleicAcidPercentOfTotalKcal: number;
  pretermSmoflipidFloorMet?: boolean;
  rationale: string;
}

/**
 * Evaluate Essential Fatty Acid Deficiency (EFAD) prevention thresholds.
 * Adult: >= 2% total kcal from Linoleic Acid (LA) & >= 0.25% from ALA (9 kcal/g fatty acid).
 * Preterm SMOFlipid floor: >= 2.2 g/kg/day.
 * Pediatric PNAC Omegaven 10%: >= 1.0 g/kg/day prevents/reverses EFAD via downstream ARA/DHA/EPA.
 * Sources: ASPEN Adult ILE Safety Table 7 (Mirtallo et al., NCP 2020;35:778); SMOFlipid Pediatric Dosing (2022).
 */
export function evaluateEfad(input: EfadEvaluationInput): EfadEvaluationResult {
  const ile = getIleById(input.ileProductId);
  const daysPerWeek = Math.max(0, Math.min(7, input.ileDaysPerWeek ?? 7));
  const effectiveDailyIleGrams = input.ileDailyGrams * (daysPerWeek / 7);
  const concomitantLaMg = Math.max(0, input.concomitantLinoleicAcidMgDay ?? 0);

  const requiredLinoleicAcidMgDay =
    input.totalDailyKcal > 0 ? ((0.02 * input.totalDailyKcal) / 9) * 1000 : 0;

  if (!ile) {
    const laPct =
      input.totalDailyKcal > 0
        ? ((concomitantLaMg / 1000) * 9 * 100) / input.totalDailyKcal
        : 0;
    const meets = concomitantLaMg >= requiredLinoleicAcidMgDay && input.totalDailyKcal > 0;
    return {
      meetsEfadThreshold: meets,
      effectiveDailyIleGrams: 0,
      requiredMinIleGramsDay: 0,
      requiredLinoleicAcidMgDay,
      deliveredLinoleicAcidMgDay: concomitantLaMg,
      linoleicAcidPercentOfTotalKcal: laPct,
      rationale: meets
        ? 'Concomitant non-PN SO-ILE lipid vehicle meets adult >= 2% LA EFAD threshold.'
        : 'No PN ILE selected and concomitant LA is below 2% of total daily calories.',
    };
  }

  const effectiveMlDay =
    ile.lipidGramsPerMl > 0 ? effectiveDailyIleGrams / ile.lipidGramsPerMl : 0;
  const ileLaMgPerMl = ile.essentialFattyAcidsMgPerMl?.linoleicMean ?? 0;
  const deliveredLinoleicAcidMgDay = effectiveMlDay * ileLaMgPerMl + concomitantLaMg;
  const linoleicAcidPercentOfTotalKcal =
    input.totalDailyKcal > 0
      ? ((deliveredLinoleicAcidMgDay / 1000) * 9 * 100) / input.totalDailyKcal
      : 0;

  // Special case: Omegaven 10% in pediatric PNAC/IFALD prevents EFAD at >= 1.0 g/kg/d via ARA/DHA/EPA
  if (ile.id === 'omegaven-10') {
    const minOmegavenG = 1.0 * input.weightKg;
    const meets = effectiveDailyIleGrams + 1e-6 >= minOmegavenG;
    return {
      meetsEfadThreshold: meets,
      effectiveDailyIleGrams,
      requiredMinIleGramsDay: minOmegavenG,
      requiredLinoleicAcidMgDay,
      deliveredLinoleicAcidMgDay,
      linoleicAcidPercentOfTotalKcal,
      rationale: meets
        ? 'Omegaven 10% >= 1.0 g/kg/day prevents/reverses EFAD via downstream ARA, DHA, and EPA.'
        : `Omegaven 10% (${effectiveDailyIleGrams.toFixed(1)} g/d) is below 1.0 g/kg/day (${minOmegavenG.toFixed(1)} g/d) PNAC EFAD floor.`,
    };
  }

  // Preterm neonate SMOFlipid 20% floor: >= 2.2 g/kg/day
  if (input.cohort === 'preterm_neonate' && ile.id === 'smoflipid-20') {
    const floorGrams = (ile.dosing?.pretermEfadFloorGKgDay ?? 2.2) * input.weightKg;
    const meets = effectiveDailyIleGrams + 1e-6 >= floorGrams;
    return {
      meetsEfadThreshold: meets,
      effectiveDailyIleGrams,
      requiredMinIleGramsDay: floorGrams,
      requiredLinoleicAcidMgDay,
      deliveredLinoleicAcidMgDay,
      linoleicAcidPercentOfTotalKcal,
      pretermSmoflipidFloorMet: meets,
      rationale: meets
        ? `Preterm SMOFlipid >= 2.2 g/kg/d (${floorGrams.toFixed(2)} g/d) EFAD floor met.`
        : `Preterm SMOFlipid (${effectiveDailyIleGrams.toFixed(2)} g/d) is below mandatory >= 2.2 g/kg/d (${floorGrams.toFixed(2)} g/d) EFAD floor.`,
    };
  }

  // Adult EFAD check: product-specific min g/kcal or LA >= 2% total kcal (including concomitant SO-ILE)
  const minGramsPerKcal = ile.dosing?.adultEfadMinGramsPerKcal ?? 0.0041;
  const requiredMinIleGramsDay = input.totalDailyKcal * minGramsPerKcal;
  const meetsByProductGrams = effectiveDailyIleGrams + 1e-6 >= requiredMinIleGramsDay;
  const meetsByLa = deliveredLinoleicAcidMgDay + 1e-3 >= requiredLinoleicAcidMgDay;
  const meets = meetsByProductGrams || meetsByLa;

  return {
    meetsEfadThreshold: meets,
    effectiveDailyIleGrams,
    requiredMinIleGramsDay,
    requiredLinoleicAcidMgDay,
    deliveredLinoleicAcidMgDay,
    linoleicAcidPercentOfTotalKcal,
    rationale: meets
      ? `EFAD threshold met (${linoleicAcidPercentOfTotalKcal.toFixed(2)}% kcal from LA >= 2.0%).`
      : `EFAD risk: ${effectiveDailyIleGrams.toFixed(1)} g/d (${linoleicAcidPercentOfTotalKcal.toFixed(2)}% LA kcal) is below minimum ${requiredMinIleGramsDay.toFixed(1)} g/d.`,
  };
}
