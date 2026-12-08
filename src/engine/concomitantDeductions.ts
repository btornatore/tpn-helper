import type { ConcomitantInfusions } from '../types/pn';

export interface ConcomitantDeductionsResult {
  propofolVolumeMlDay: number;
  propofolKcalDay: number;
  propofolLipidGramsDay: number;
  propofolPhosphateMmolDay: number;
  propofolLinoleicAcidMgDay: number;
  clevidipineVolumeMlDay: number;
  clevidipineKcalDay: number;
  clevidipineLipidGramsDay: number;
  clevidipinePhosphateMmolDay: number;
  clevidipineLinoleicAcidMgDay: number;
  d5wCarrierVolumeMlDay: number;
  d5wDextroseGramsDay: number;
  d5wKcalDay: number;
  totalNonPnLipidKcalDay: number;
  totalNonPnLipidGramsDay: number;
  totalNonPnDextroseGramsDay: number;
  totalNonPnDextroseKcalDay: number;
  totalNonPnKcalDay: number;
  totalNonPnVolumeMlDay: number;
  totalNonPnPhospholipidPhosMmolDay: number;
  totalNonPnLinoleicAcidMgDay: number;
}

/**
 * Convert Propofol 1% (10 mg/mL) weight-based dose (mcg/kg/min) to mL/hr.
 * Formula: (dose_mcg_kg_min * weight_kg * 60) / 10,000.
 * Source: 2024 International PN Summit Statement 11b; Diprivan/Propofol 1% PI (DailyMed).
 */
export function propofolMcgKgMinToMlHr(doseMcgKgMin: number, weightKg: number): number {
  return (doseMcgKgMin * weightKg * 60) / 10000;
}

/**
 * Calculate non-PN caloric, lipid, dextrose, fluid, and hidden organic phospholipid deductions
 * from Propofol 1% (10% SO-ILE = 1.1 kcal/mL, 0.10 g/mL, 15 mmol/L P, 10.8 mg LA/mL),
 * Clevidipine 0.5 mg/mL (20% SO-ILE = 2.0 kcal/mL, 0.20 g/mL, 15 mmol/L P, 21.6 mg LA/mL),
 * and D5W continuous carrier fluids (50 g/L = 0.05 g/mL dextrose hydrous = 3.4 kcal/g).
 * Sources: 2024 International PN Summit Statements 11b & 11c; SMOFlipid PI Sec 2.3; ASPEN Refeeding Consensus (2020).
 */
export function calculateConcomitantDeductions(
  infusions: ConcomitantInfusions,
): ConcomitantDeductionsResult {
  const propofolHours = Math.max(0, Math.min(24, infusions.propofolHoursPerDay));
  const propofolVolumeMlDay = Math.max(0, infusions.propofol1PctRateMlHr) * propofolHours;
  const propofolKcalDay = propofolVolumeMlDay * 1.1;
  const propofolLipidGramsDay = propofolVolumeMlDay * 0.1;
  const propofolPhosphateMmolDay = (propofolVolumeMlDay / 1000) * 15.0;
  const propofolLinoleicAcidMgDay = propofolVolumeMlDay * 10.8;

  const clevidipineHours = Math.max(0, Math.min(24, infusions.clevidipineHoursPerDay));
  const clevidipineVolumeMlDay = Math.max(0, infusions.clevidipineRateMlHr) * clevidipineHours;
  const clevidipineKcalDay = clevidipineVolumeMlDay * 2.0;
  const clevidipineLipidGramsDay = clevidipineVolumeMlDay * 0.2;
  const clevidipinePhosphateMmolDay = (clevidipineVolumeMlDay / 1000) * 15.0;
  const clevidipineLinoleicAcidMgDay = clevidipineVolumeMlDay * 21.6;

  const d5wCarrierVolumeMlDay = Math.max(0, infusions.dextrose5PctCarrierMlDay);
  const d5wDextroseGramsDay = d5wCarrierVolumeMlDay * 0.05;
  const d5wKcalDay = d5wDextroseGramsDay * 3.4;

  const totalNonPnLipidKcalDay = propofolKcalDay + clevidipineKcalDay;
  const totalNonPnLipidGramsDay = propofolLipidGramsDay + clevidipineLipidGramsDay;
  const totalNonPnDextroseGramsDay = d5wDextroseGramsDay;
  const totalNonPnDextroseKcalDay = d5wKcalDay;
  const totalNonPnKcalDay = totalNonPnLipidKcalDay + totalNonPnDextroseKcalDay;
  const totalNonPnVolumeMlDay =
    propofolVolumeMlDay + clevidipineVolumeMlDay + d5wCarrierVolumeMlDay;
  const totalNonPnPhospholipidPhosMmolDay =
    propofolPhosphateMmolDay + clevidipinePhosphateMmolDay;
  const totalNonPnLinoleicAcidMgDay =
    propofolLinoleicAcidMgDay + clevidipineLinoleicAcidMgDay;

  return {
    propofolVolumeMlDay,
    propofolKcalDay,
    propofolLipidGramsDay,
    propofolPhosphateMmolDay,
    propofolLinoleicAcidMgDay,
    clevidipineVolumeMlDay,
    clevidipineKcalDay,
    clevidipineLipidGramsDay,
    clevidipinePhosphateMmolDay,
    clevidipineLinoleicAcidMgDay,
    d5wCarrierVolumeMlDay,
    d5wDextroseGramsDay,
    d5wKcalDay,
    totalNonPnLipidKcalDay,
    totalNonPnLipidGramsDay,
    totalNonPnDextroseGramsDay,
    totalNonPnDextroseKcalDay,
    totalNonPnKcalDay,
    totalNonPnVolumeMlDay,
    totalNonPnPhospholipidPhosMmolDay,
    totalNonPnLinoleicAcidMgDay,
  };
}
