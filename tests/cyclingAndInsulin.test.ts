import { describe, expect, it } from 'vitest';
import { calculateCyclingSchedule } from '../src/engine/cyclingCalculator';
import { calculateInsulinRecommendation } from '../src/engine/insulinTitration';

describe('Cyclic PN Ramp & Regular Insulin Titration', () => {
  it('computes continuous, Stanford 2-hr ramp, and 1-hr half-rate taper with <1% volume error', () => {
    const cont = calculateCyclingSchedule({
      protocol: 'continuous_24h',
      totalVolumeMl: 1800,
      durationHours: 24,
      weightKg: 75,
      dextroseHydrousGrams: 250,
      ileInBagGrams: 0,
      potassiumMeq: 80,
    });
    expect(cont.peakRateMlHr).toBeCloseTo(75.0, 2);
    expect(cont.scheduleSteps).toHaveLength(1);

    const stanford = calculateCyclingSchedule({
      protocol: 'stanford_2hr_ramp',
      totalVolumeMl: 1400,
      durationHours: 20,
      weightKg: 70,
      dextroseHydrousGrams: 200,
      ileInBagGrams: 50,
      potassiumMeq: 60,
    });
    expect(stanford.basalRateF_MlHr).toBeCloseTo(20.0, 2);
    expect(stanford.peakRateMlHr).toBeCloseTo(80.0, 2);
    expect(stanford.volumeErrorPercent).toBeLessThan(1.0);
    expect(stanford.scheduleSteps).toHaveLength(5);

    const half = calculateCyclingSchedule({
      protocol: 'adult_1hr_halfrate',
      totalVolumeMl: 1500,
      durationHours: 11,
      weightKg: 70,
      dextroseHydrousGrams: 200,
      ileInBagGrams: 50,
      potassiumMeq: 60,
    });
    expect(half.peakRateMlHr).toBeCloseTo(150.0, 2);
    expect(half.basalRateF_MlHr).toBeCloseTo(75.0, 2);
    expect(half.volumeErrorPercent).toBeLessThan(1.0);
  });

  it('throws on invalid short cycle durations', () => {
    expect(() =>
      calculateCyclingSchedule({
        protocol: 'stanford_2hr_ramp',
        totalVolumeMl: 1000,
        durationHours: 5,
        weightKg: 70,
        dextroseHydrousGrams: 100,
        ileInBagGrams: 0,
        potassiumMeq: 40,
      }),
    ).toThrow();
    expect(() =>
      calculateCyclingSchedule({
        protocol: 'adult_1hr_halfrate',
        totalVolumeMl: 1000,
        durationHours: 3,
        weightKg: 70,
        dextroseHydrousGrams: 100,
        ileInBagGrams: 0,
        potassiumMeq: 40,
      }),
    ).toThrow();
  });

  it('calculates initial ICR tiers, daily titration, BG > 300 hold, and preterm neonate advisory', () => {
    const noDm = calculateInsulinRecommendation({
      cohort: 'adult_stable',
      baselineGlucoseMgPerDl: 120,
      currentDextroseGrams: 150,
    });
    expect(noDm.recommendedInitialUnits).toBe(0);

    const stress = calculateInsulinRecommendation({
      cohort: 'adult_stable',
      baselineGlucoseMgPerDl: 150,
      currentDextroseGrams: 200,
    });
    expect(stress.recommendedInitialUnits).toBeCloseTo(10.0, 2);

    const hypoReduce = calculateInsulinRecommendation({
      cohort: 'adult_stable',
      baselineGlucoseMgPerDl: 85,
      currentDextroseGrams: 150,
      previousBagInsulinUnits: 20,
    });
    expect(hypoReduce.titrationAction).toBe('reduce_50_or_remove');
    expect(hypoReduce.recommendedTitratedUnits).toBeCloseTo(10.0, 2);

    const mildReduce = calculateInsulinRecommendation({
      cohort: 'adult_stable',
      baselineGlucoseMgPerDl: 105,
      currentDextroseGrams: 150,
      previousBagInsulinUnits: 20,
    });
    expect(mildReduce.titrationAction).toBe('reduce_20');
    expect(mildReduce.unroundedTitratedUnits).toBeCloseTo(16.0, 2);
    expect(mildReduce.recommendedTitratedUnits).toBe(15);

    const maintain = calculateInsulinRecommendation({
      cohort: 'adult_stable',
      baselineGlucoseMgPerDl: 140,
      currentDextroseGrams: 200,
      previousBagInsulinUnits: 15,
      previousBagDextroseGrams: 150,
    });
    expect(maintain.titrationAction).toBe('maintain_icr');
    expect(maintain.recommendedTitratedUnits).toBeCloseTo(20.0, 2);

    expect(
      calculateInsulinRecommendation({
        cohort: 'adult_stable',
        baselineGlucoseMgPerDl: 310,
        currentDextroseGrams: 150,
      }).titrationAction,
    ).toBe('hold_pn');

    expect(
      calculateInsulinRecommendation({
        cohort: 'preterm_neonate',
        baselineGlucoseMgPerDl: 180,
        currentDextroseGrams: 15,
      }).titrationAction,
    ).toBe('avoid_routine_preterm');
  });
});
