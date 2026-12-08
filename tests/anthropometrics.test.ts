import { describe, expect, it } from 'vitest';
import {
  calculateAdjustedBw,
  calculateAnthropometrics,
  calculateBmi,
  calculateBsaMosteller,
  calculateHollidaySegarFluid,
  calculateIbw,
  cmToIn,
  inToCm,
  kgToLb,
  lbOzToKg,
  lbToKg,
} from '../src/engine/anthropometrics';

describe('Anthropometrics & Unit Conversions', () => {
  it('converts pounds, pounds+ounces, kilograms, inches, and centimeters accurately', () => {
    expect(lbToKg(154.3236)).toBeCloseTo(70.0, 2);
    expect(kgToLb(70.0)).toBeCloseTo(154.32, 2);
    expect(lbOzToKg(2, 10.33)).toBeCloseTo(1.2, 2);
    expect(inToCm(60)).toBeCloseTo(152.4, 2);
    expect(cmToIn(175)).toBeCloseTo(68.9, 2);
  });

  it('calculates BMI and Mosteller BSA', () => {
    expect(calculateBmi(70, 175)).toBeCloseTo(22.86, 2);
    expect(calculateBmi(70, 0)).toBe(0);
    expect(calculateBsaMosteller(70, 175)).toBeCloseTo(Math.sqrt((175 * 70) / 3600), 4);
    expect(calculateBsaMosteller(0, 175)).toBe(0);
  });

  it('calculates IBW across Hamwi metric, Hamwi US lb, and Devine for >=60 in and <60 in', () => {
    // >= 60 in (170 cm = 66.929 in)
    expect(calculateIbw(170, 'male', 'hamwi_metric')).toBeCloseTo(66.71, 2);
    expect(calculateIbw(165, 'female', 'hamwi_metric')).toBeCloseTo(56.41, 2);
    expect(calculateIbw(170, 'male', 'hamwi_us_lb')).toBeCloseTo(
      (106 + 6 * (170 / 2.54 - 60)) / 2.2,
      2,
    );
    expect(calculateIbw(165, 'female', 'hamwi_us_lb')).toBeCloseTo(
      (100 + 5 * (165 / 2.54 - 60)) / 2.2,
      2,
    );
    expect(calculateIbw(170, 'male', 'devine')).toBeCloseTo(
      50.0 + 2.3 * (170 / 2.54 - 60),
      2,
    );
    expect(calculateIbw(165, 'female', 'devine')).toBeCloseTo(
      45.5 + 2.3 * (165 / 2.54 - 60),
      2,
    );

    // < 60 in (145 cm = 57.087 in, delta = -2.913 in)
    const shortCm = 145;
    const delta = shortCm / 2.54 - 60;
    expect(calculateIbw(shortCm, 'male', 'hamwi_metric')).toBeCloseTo(48.0 + 1.13 * delta, 2);
    expect(calculateIbw(shortCm, 'female', 'hamwi_us_lb')).toBeCloseTo(
      (100 + 2.5 * delta) / 2.2,
      2,
    );
    expect(calculateIbw(shortCm, 'female', 'devine')).toBeCloseTo(45.5 + 1.13 * delta, 2);
  });

  it('calculates Adjusted Body Weight (0.25 and 0.40 coefficients)', () => {
    expect(calculateAdjustedBw(125, 66.7, 0.25)).toBeCloseTo(81.28, 2);
    expect(calculateAdjustedBw(125, 66.7, 0.4)).toBeCloseTo(90.02, 2);
  });

  it('calculates Holliday-Segar maintenance fluid for pediatric and age-adjusted adults', () => {
    expect(calculateHollidaySegarFluid(0)).toBe(0);
    expect(calculateHollidaySegarFluid(8)).toBe(800);
    expect(calculateHollidaySegarFluid(18)).toBe(1400);
    expect(calculateHollidaySegarFluid(70, 40)).toBe(1500 + 20 * 50);
    expect(calculateHollidaySegarFluid(70, 65)).toBe(1500 + 15 * 50);
  });

  it('selects effective dosing weight and obesity flag in calculateAnthropometrics', () => {
    const obese = calculateAnthropometrics({
      actualWeightKg: 125,
      heightCm: 170,
      sex: 'male',
      ageYears: 58,
    });
    expect(obese.isObese).toBe(true);
    expect(obese.effectiveDosingWeightKg).toBeCloseTo(obese.ibwKg, 4);

    const dry = calculateAnthropometrics({
      actualWeightKg: 82,
      dryWeightKg: 70,
      heightCm: 175,
      sex: 'male',
      dosingWeightBasis: 'dry',
    });
    expect(dry.isObese).toBe(false);
    expect(dry.effectiveDosingWeightKg).toBe(70);
  });
});
