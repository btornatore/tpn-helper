import type {
  AnthropometricResult,
  DosingWeightBasis,
  IbwFormula,
  Sex,
} from '../types/pn';

/** Exact pound-to-kilogram divisor per ASPEN Order Review & Compounding Competencies (Boullata et al., NCP 2016;31:548-555). */
export const LB_PER_KG = 2.20462262;

/** Exact inch-to-centimeter multiplier. */
export const CM_PER_INCH = 2.54;

export function lbToKg(weightLb: number): number {
  return weightLb / LB_PER_KG;
}

export function lbOzToKg(weightLb: number, weightOz: number): number {
  return (weightLb + weightOz / 16) / LB_PER_KG;
}

export function kgToLb(weightKg: number): number {
  return weightKg * LB_PER_KG;
}

export function inToCm(heightInches: number): number {
  return heightInches * CM_PER_INCH;
}

export function cmToIn(heightCm: number): number {
  return heightCm / CM_PER_INCH;
}

export function calculateBmi(actualWeightKg: number, heightCm: number): number {
  if (heightCm <= 0) {
    return 0;
  }
  const heightMeters = heightCm / 100;
  return actualWeightKg / (heightMeters * heightMeters);
}

/**
 * Mosteller Body Surface Area (m^2).
 * Source: ASPEN Skills Lab 4.0 Fluid & Sodium (2023).
 */
export function calculateBsaMosteller(actualWeightKg: number, heightCm: number): number {
  if (actualWeightKg <= 0 || heightCm <= 0) {
    return 0;
  }
  return Math.sqrt((heightCm * actualWeightKg) / 3600);
}

/**
 * Ideal Body Weight (kg) supporting Hamwi (metric & classic US lb) and Devine formulas.
 * For heights < 60 in, subtracts 1.13 kg/in (2.5 lb/in) per standard Hamwi adjustment.
 * Sources: ASPEN Adult Nutrition Support Core Curriculum, 3rd Ed. (2017); ASPEN PN Dosing 1-Sheet (2020).
 */
export function calculateIbw(
  heightCm: number,
  sex: Sex,
  formula: IbwFormula = 'hamwi_metric',
): number {
  const heightInches = cmToIn(heightCm);
  const deltaInches = heightInches - 60;

  if (formula === 'hamwi_us_lb') {
    const baseLb = sex === 'male' ? 106 : 100;
    const slopeLbPerIn = deltaInches >= 0 ? (sex === 'male' ? 6 : 5) : 2.5;
    return (baseLb + slopeLbPerIn * deltaInches) / 2.2;
  }

  if (formula === 'devine') {
    const baseKg = sex === 'male' ? 50.0 : 45.5;
    const slopeKgPerIn = deltaInches >= 0 ? 2.3 : 1.13;
    return baseKg + slopeKgPerIn * deltaInches;
  }

  // Default: hamwi_metric
  const baseKg = sex === 'male' ? 48.0 : 45.5;
  const slopeKgPerIn = deltaInches >= 0 ? (sex === 'male' ? 2.7 : 2.2) : 1.13;
  return baseKg + slopeKgPerIn * deltaInches;
}

/**
 * Adjusted Body Weight for obesity (BMI >= 30 or ABW > 120% IBW).
 * Source: ASPEN Adult Nutrition Support Core Curriculum (2017); ASPEN Fluid & Electrolytes (2023).
 */
export function calculateAdjustedBw(
  actualWeightKg: number,
  ibwKg: number,
  coefficient: 0.25 | 0.4 = 0.25,
): number {
  return ibwKg + coefficient * (actualWeightKg - ibwKg);
}

/**
 * Holliday-Segar maintenance fluid requirement (mL/day).
 * Pediatric: 100 mL/kg (<=10 kg) + 50 mL/kg (10-20 kg) + 20 mL/kg (>20 kg).
 * Adult age-adjusted: +20 mL/kg (>20 kg) if <= 50 yr; +15 mL/kg (>20 kg) if > 50 yr.
 * Source: ASPEN Fluid & Electrolytes (2023).
 */
export function calculateHollidaySegarFluid(weightKg: number, ageYears?: number): number {
  if (weightKg <= 0) {
    return 0;
  }
  if (weightKg <= 10) {
    return 100 * weightKg;
  }
  if (weightKg <= 20) {
    return 1000 + 50 * (weightKg - 10);
  }
  const over20Rate = ageYears !== undefined && ageYears > 50 ? 15 : 20;
  return 1500 + over20Rate * (weightKg - 20);
}

export interface AnthropometricInput {
  actualWeightKg: number;
  dryWeightKg?: number;
  heightCm: number;
  sex: Sex;
  ageYears?: number;
  dosingWeightBasis?: DosingWeightBasis;
  ibwFormula?: IbwFormula;
}

export function selectEffectiveDosingWeight(
  basis: DosingWeightBasis,
  actualWeightKg: number,
  ibwKg: number,
  adjustedBw25Kg: number,
  adjustedBw40Kg: number,
  dryWeightKg?: number,
): number {
  switch (basis) {
    case 'dry':
      return dryWeightKg ?? actualWeightKg;
    case 'ibw':
      return ibwKg;
    case 'adjusted_0.25':
      return adjustedBw25Kg;
    case 'adjusted_0.40':
      return adjustedBw40Kg;
    case 'actual':
    default:
      return actualWeightKg;
  }
}

export function calculateAnthropometrics(input: AnthropometricInput): AnthropometricResult {
  const heightInches = cmToIn(input.heightCm);
  const bmiKgPerM2 = calculateBmi(input.actualWeightKg, input.heightCm);
  const bsaM2 = calculateBsaMosteller(input.actualWeightKg, input.heightCm);
  const ibwKg = calculateIbw(input.heightCm, input.sex, input.ibwFormula ?? 'hamwi_metric');
  const adjustedBw25Kg = calculateAdjustedBw(input.actualWeightKg, ibwKg, 0.25);
  const adjustedBw40Kg = calculateAdjustedBw(input.actualWeightKg, ibwKg, 0.4);
  const isObese = bmiKgPerM2 >= 30;
  const basis = input.dosingWeightBasis ?? (isObese ? 'ibw' : 'actual');
  const effectiveDosingWeightKg = selectEffectiveDosingWeight(
    basis,
    input.actualWeightKg,
    ibwKg,
    adjustedBw25Kg,
    adjustedBw40Kg,
    input.dryWeightKg,
  );
  const hollidaySegarFluidMlDay = calculateHollidaySegarFluid(
    effectiveDosingWeightKg,
    input.ageYears,
  );

  return {
    actualWeightKg: input.actualWeightKg,
    heightCm: input.heightCm,
    heightInches,
    bmiKgPerM2,
    bsaM2,
    ibwKg,
    adjustedBw25Kg,
    adjustedBw40Kg,
    effectiveDosingWeightKg,
    hollidaySegarFluidMlDay,
    isObese,
  };
}
