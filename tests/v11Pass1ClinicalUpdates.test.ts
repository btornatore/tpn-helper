import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { DAY1_PN_INSULIN_RECOMMENDATIONS } from '../src/data/insulinGuidelines';
import { calculateAnthropometrics } from '../src/engine/anthropometrics';
import { calculateCyclingSchedule } from '../src/engine/cyclingCalculator';
import { calculateRecommendedTargets } from '../src/engine/dosingTargets';
import {
  balanceElectrolytes,
  formatElectrolyteSaltSummaryMeqPrimary,
} from '../src/engine/electrolyteBalancer';
import { calculateInsulinRecommendation } from '../src/engine/insulinTitration';
import { evaluateSafetyGuardrails } from '../src/engine/safetyGuardrails';
import type { PatientClinicalContext } from '../src/types/pn';

function baseAdultContext(
  overrides: Partial<PatientClinicalContext> = {},
): PatientClinicalContext {
  return {
    cohort: 'adult_stable',
    activeModifiers: [],
    ageYears: 55,
    sex: 'male',
    actualWeightKg: 70,
    dosingWeightBasis: 'actual',
    effectiveDosingWeightKg: 70,
    heightCm: 175,
    route: 'central',
    allergies: [],
    labs: {},
    concomitantInfusions: {
      propofol1PctRateMlHr: 0,
      propofolHoursPerDay: 0,
      clevidipineRateMlHr: 0,
      clevidipineHoursPerDay: 0,
      dextrose5PctCarrierMlDay: 0,
    },
    ...overrides,
  };
}

describe('v1.1 Pass 1 Clinical Updates', () => {
  it('defaults to Custom 3-in-1 TNA while keeping Custom 2-in-1 selectable', () => {
    const html = renderToStaticMarkup(React.createElement(App));
    expect(html).toContain('Custom 3-in-1 TNA');
    expect(html).toContain('Custom 2-in-1');
    expect(html).toContain('Insulin Initiation');
    expect(html).toContain('2-hr Up / 1-hr Down');
  });

  it('reclassifies Midline access as Peripheral (<= 900 mOsm/L ceiling & K+ <= 10 mEq/hr)', () => {
    const ok880 = evaluateSafetyGuardrails({
      context: baseAdultContext({ route: 'midline' }),
      modality: 'custom_3in1_tna',
      ileProductId: 'smoflipid-20',
      osmolarityMOsmPerL: 880,
      peakPotassiumRateMeqHr: 3,
      peakIleRateGKgHr: 0.05,
      peakGirMgKgMin: 2.5,
      aminoAcidsGKgDay: 1.2,
      totalEnergyKcalKgDay: 22,
      totalDailyChoGramsInclDrips: 150,
      thiamineMg: 0,
      traceElementId: 'tralement',
      traceElementVolumeMl: 1,
    });
    expect(ok880).toHaveLength(0);

    const fail905 = evaluateSafetyGuardrails({
      context: baseAdultContext({ route: 'midline' }),
      modality: 'custom_3in1_tna',
      ileProductId: 'smoflipid-20',
      osmolarityMOsmPerL: 905,
      peakPotassiumRateMeqHr: 3,
      peakIleRateGKgHr: 0.05,
      peakGirMgKgMin: 2.5,
      aminoAcidsGKgDay: 1.2,
      totalEnergyKcalKgDay: 22,
      totalDailyChoGramsInclDrips: 150,
      thiamineMg: 0,
      traceElementId: 'tralement',
      traceElementVolumeMl: 1,
    });
    const osmoAlert = fail905.find((a) => a.code === 'PPN_OSMO_EXCEEDED');
    expect(osmoAlert).toBeDefined();
    expect(osmoAlert?.tier).toBe('HARD_STOP');
    expect(osmoAlert?.action).toContain('Central Venous Access');

    const kRateFail = evaluateSafetyGuardrails({
      context: baseAdultContext({ route: 'midline' }),
      modality: 'custom_3in1_tna',
      ileProductId: 'smoflipid-20',
      osmolarityMOsmPerL: 800,
      peakPotassiumRateMeqHr: 12,
      peakIleRateGKgHr: 0.05,
      peakGirMgKgMin: 2.5,
      aminoAcidsGKgDay: 1.2,
      totalEnergyKcalKgDay: 22,
      totalDailyChoGramsInclDrips: 150,
      thiamineMg: 0,
      traceElementId: 'tralement',
      traceElementVolumeMl: 1,
    });
    expect(
      kRateFail.some(
        (a) => a.code === 'K_INFUSION_RATE_EXCEEDED' && a.tier === 'CRITICAL_WARNING',
      ),
    ).toBe(true);
  });

  it('enforces da Silva et al. (2020) 100-150 g/day refeeding dextrose threshold and 50% drop note', () => {
    const within140 = evaluateSafetyGuardrails({
      context: baseAdultContext({
        cohort: 'adult_refeeding_risk',
        activeModifiers: ['adult_refeeding_risk'],
        isSevereRefeedingRisk: true,
        labs: { phosphorusMgPerDl: 3.0, potassiumMeqPerL: 4.0, magnesiumMgPerDl: 2.0 },
      }),
      modality: 'custom_3in1_tna',
      ileProductId: 'smoflipid-20',
      osmolarityMOsmPerL: 1100,
      peakPotassiumRateMeqHr: 3,
      peakIleRateGKgHr: 0.03,
      peakGirMgKgMin: 1.5,
      aminoAcidsGKgDay: 1.2,
      totalEnergyKcalKgDay: 18,
      totalDailyChoGramsInclDrips: 140,
      thiamineMg: 100,
      traceElementId: 'tralement',
      traceElementVolumeMl: 1,
    });
    expect(within140.some((a) => a.code === 'REFEEDING_PROTOCOL_CHECK')).toBe(false);

    const over150 = evaluateSafetyGuardrails({
      context: baseAdultContext({
        cohort: 'adult_refeeding_risk',
        activeModifiers: ['adult_refeeding_risk'],
        labs: { phosphorusMgPerDl: 3.0, potassiumMeqPerL: 4.0, magnesiumMgPerDl: 2.0 },
      }),
      modality: 'custom_3in1_tna',
      ileProductId: 'smoflipid-20',
      osmolarityMOsmPerL: 1100,
      peakPotassiumRateMeqHr: 3,
      peakIleRateGKgHr: 0.03,
      peakGirMgKgMin: 1.5,
      aminoAcidsGKgDay: 1.2,
      totalEnergyKcalKgDay: 18,
      totalDailyChoGramsInclDrips: 155,
      thiamineMg: 100,
      traceElementId: 'tralement',
      traceElementVolumeMl: 1,
    });
    const refeedAlert = over150.find((a) => a.code === 'REFEEDING_PROTOCOL_CHECK');
    expect(refeedAlert).toBeDefined();
    expect(refeedAlert?.action).toContain('50%');
  });

  it('minimizes distinct salt ingredients per cation and formats mEq primary', () => {
    const exactNoSplit = balanceElectrolytes({
      targets: {
        sodiumMeq: 60,
        potassiumMeq: 20,
        calciumMeq: 0,
        magnesiumMeq: 0,
        phosphorusMmol: 0,
        chlorideToAcetateRatioPct: 25,
        preferSodiumPhosphate: false,
      },
      aaStockId: 'clinisol-15',
      aaStockVolumeMl: 500,
    });
    expect(exactNoSplit.kClMeq).toBeCloseTo(20, 4);
    expect(exactNoSplit.kAcetateMeq).toBeCloseTo(0, 4);
    expect(exactNoSplit.naClMeq).toBeCloseTo(0, 4);
    expect(exactNoSplit.naAcetateMeq).toBeCloseTo(60, 4);
    expect(exactNoSplit.distinctSaltCount).toBe(2);

    const singleCationSplit = balanceElectrolytes({
      targets: {
        sodiumMeq: 80,
        potassiumMeq: 20,
        calciumMeq: 0,
        magnesiumMeq: 0,
        phosphorusMmol: 0,
        chlorideToAcetateRatioPct: 50,
        preferSodiumPhosphate: false,
      },
      aaStockId: 'clinisol-15',
      aaStockVolumeMl: 500,
    });
    expect(singleCationSplit.kClMeq).toBeCloseTo(0, 4);
    expect(singleCationSplit.kAcetateMeq).toBeCloseTo(20, 4);
    expect(singleCationSplit.naClMeq).toBeCloseTo(50, 4);
    expect(singleCationSplit.naAcetateMeq).toBeCloseTo(30, 4);
    expect(singleCationSplit.distinctSaltCount).toBe(3);

    const formatted = formatElectrolyteSaltSummaryMeqPrimary(singleCationSplit);
    expect(formatted).toContain('KAc 20.0 mEq');
    expect(formatted).toContain('NaCl 50.0 mEq');
    expect(formatted).toContain('NaAc 30.0 mEq');
    expect(formatted).not.toContain('KCl');
  });

  it('rounds Adult insulin to nearest 5 units while preserving unrounded ratio & KB table', () => {
    const down = calculateInsulinRecommendation({
      cohort: 'adult_stable',
      baselineGlucoseMgPerDl: 175,
      currentDextroseGrams: 175,
    });
    expect(down.recommendedInitialIcrUnitsPerGramDex).toBeCloseTo(1 / 15, 4);
    expect(down.unroundedInitialUnits).toBeCloseTo(175 / 15, 2);
    expect(down.recommendedInitialUnits).toBe(10);

    const up = calculateInsulinRecommendation({
      cohort: 'adult_stable',
      baselineGlucoseMgPerDl: 175,
      currentDextroseGrams: 190,
    });
    expect(up.unroundedInitialUnits).toBeCloseTo(190 / 15, 2);
    expect(up.recommendedInitialUnits).toBe(15);

    expect(DAY1_PN_INSULIN_RECOMMENDATIONS).toHaveLength(9);
  });

  it('resolves multi-modifier conflicts deterministically with strictest ceiling and 1-line conflict badge', () => {
    const anthro = calculateAnthropometrics({
      actualWeightKg: 70,
      heightCm: 175,
      sex: 'male',
    });

    const refeedEcf = calculateRecommendedTargets(
      baseAdultContext({
        cohort: 'adult_high_output_ecf',
        activeModifiers: ['adult_high_output_ecf', 'adult_refeeding_risk'],
      }),
      anthro,
    );
    expect(refeedEcf.energyKcalDayRange[1]).toBeCloseTo(1400, 1);
    expect(refeedEcf.day1ChoCapGrams).toBe(150);
    expect(refeedEcf.girMaxMgKgMin).toBe(3.0);
    expect(refeedEcf.conflictBadge).toContain('Refeeding Day-1 cap');

    const burnsHf = calculateRecommendedTargets(
      baseAdultContext({
        cohort: 'adult_burns',
        activeModifiers: ['adult_burns', 'adult_heart_failure'],
      }),
      anthro,
    );
    expect(burnsHf.fluidMlDayRange[1]).toBeCloseTo(1750, 1);
    expect(burnsHf.conflictBadge).toContain('Fluid restriction ceiling');
  });

  it('calculates 2-hr ramp-up / 1-hr ramp-down cyclic schedule and validates duration >= 5 hr', () => {
    const res = calculateCyclingSchedule({
      protocol: 'ramp_2hr_up_1hr_down',
      totalVolumeMl: 2050,
      durationHours: 12,
      weightKg: 70,
      dextroseHydrousGrams: 200,
      ileInBagGrams: 50,
      potassiumMeq: 60,
    });
    expect(res.basalRateF_MlHr).toBeCloseTo(50.0, 2);
    expect(res.peakRateMlHr).toBeCloseTo(200.0, 2);
    expect(res.scheduleSteps).toHaveLength(4);
    expect(res.scheduleSteps[0]?.roundedRateMlHr).toBe(50);
    expect(res.scheduleSteps[1]?.roundedRateMlHr).toBe(100);
    expect(res.scheduleSteps[2]?.roundedRateMlHr).toBe(200);
    expect(res.scheduleSteps[2]?.hourEnd).toBe(11);
    expect(res.scheduleSteps[3]?.roundedRateMlHr).toBe(100);
    expect(res.totalDeliveredVolumeMl).toBeCloseTo(2050.0, 1);
    expect(res.volumeErrorPercent).toBeCloseTo(0, 2);

    expect(() =>
      calculateCyclingSchedule({
        protocol: 'ramp_2hr_up_1hr_down',
        totalVolumeMl: 1000,
        durationHours: 4,
        weightKg: 70,
        dextroseHydrousGrams: 100,
        ileInBagGrams: 0,
        potassiumMeq: 40,
      }),
    ).toThrow();
  });
});
