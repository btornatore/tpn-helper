import { describe, expect, it } from 'vitest';
import {
  calculateAnthropometrics,
  calculateAnionGap,
  calculateConcomitantDeductions,
  calculateCustomCompounding,
  calculateCyclingSchedule,
  calculateGir24h,
  calculateHollidaySegarFluid,
  calculateInsulinRecommendation,
  calculateMcb2Chamber,
  calculateMcb3Chamber,
  calculateMultiTraceRecommendation,
  calculateOsmolarityDeliveryRateMOsmHr,
  calculatePediatricMviDoseMl,
  calculateRecommendedTargets,
  evaluateEfad,
  evaluateSafetyGuardrails,
  getRecommendedClAcetateBracket,
  getUniversalAdministrationStandards,
  screenCaPhosCompatibility,
  screenTnaStability,
} from '../src/engine';
import type { AdditiveOrders, PatientClinicalContext } from '../src/types';

function emptyAdditives(overrides: Partial<AdditiveOrders> = {}): AdditiveOrders {
  return {
    multivitaminId: 'infuvite-adult',
    multivitaminVolumeMl: 10,
    traceElementId: 'tralement',
    traceElementVolumeMl: 1,
    extraZincMg: 0,
    extraSeleniumMcg: 0,
    regularInsulinUnits: 0,
    famotidineMg: 0,
    thiamineMg: 0,
    folicAcidMg: 0,
    phytonadioneMg: 0,
    lCysteineHclMgPerGramAa: 0,
    levocarnitineMg: 0,
    heparinUnitsPerMlBag: 0,
    ironDextranIncluded: false,
    albuminIncluded: false,
    octreotideRequestedInBag: false,
    ...overrides,
  };
}

function baseAdultContext(
  overrides: Partial<PatientClinicalContext> = {},
): PatientClinicalContext {
  return {
    cohort: 'adult_stable',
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

describe('Golden Clinical Scenarios (GC-01 through GC-12)', () => {
  it('GC-01A: Adult PPN Perikabiven 1,920 mL full bag over 24 hr', () => {
    const res = calculateMcb3Chamber({
      mcbProductId: 'perikabiven-peripheral',
      bagVolumeMl: 1920,
      weightKg: 70,
      infusionDurationHours: 24,
    });
    expect(res.infusionRateMlHr).toBeCloseTo(80.0, 2);
    expect(res.infusionRateMlKgHr).toBeCloseTo(1.14, 2);
    expect(res.exceedsMaxInfusionRate).toBe(false);
    expect(res.aminoAcidsGrams).toBeCloseTo(45.0, 2);
    expect(res.dextroseHydrousGrams).toBeCloseTo(143.0, 2);
    expect(res.dextroseAnhydrousGrams).toBeCloseTo(130.0, 2);
    expect(res.lipidGrams).toBeCloseTo(68.0, 2);
    expect(res.totalKcal).toBeCloseTo(1346, 0);
    expect(res.gir24hMgKgMin).toBeCloseTo(1.42, 2);
    expect(res.osmolarityMOsmPerL).toBe(750);
    expect(res.osmolarityDeliveryRateMOsmHr).toBeCloseTo(60.0, 2);
    expect(res.sodiumMeq).toBe(42);
    expect(res.potassiumMeq).toBe(33);
    expect(res.magnesiumMeq).toBe(11);
    expect(res.calciumMeq).toBe(5);
    expect(res.phosphateMmol).toBe(14);
    expect(res.acetateMeq).toBe(52);
    expect(res.chlorideMeq).toBe(61);

    const std = getUniversalAdministrationStandards('adult_stable', 'mcb_3chamber', 'peripheral');
    expect(std.filterSpec).toContain('1.2-micron');
    expect(std.pnHangTimeHours).toBe(24);
    expect(std.tubingMaterial).toContain('DEHP-free');
  });

  it('GC-01B & GC-01C: Clinimix E 4.25/5 + Y-site SMOFlipid & PPN/Midline osmolarity guardrails', () => {
    const res = calculateMcb2Chamber({
      mcbProductId: 'clinimix-e-4.25-5',
      sizingMethod: 'volume',
      targetValue: 2000,
      weightKg: 70,
      infusionDurationHours: 24,
      ileProductId: 'smoflipid-20',
      ileVolumeMlDay: 250,
      ileInfusionDurationHours: 12,
    });
    expect(res.infusionRateMlHr).toBeCloseTo(83.33, 2);
    expect(res.infusionRateMlKgHr).toBeCloseTo(1.19, 2);
    expect(res.exceedsMaxInfusionRate).toBe(false);
    expect(res.ileInfusionRateMlHr).toBeCloseTo(20.83, 2);
    expect(res.ileRateGKgHr).toBeCloseTo(0.06, 2);
    expect(res.ileContainersPerDay).toBe(1);
    expect(res.aminoAcidsGrams).toBeCloseTo(85.0, 2);
    expect(res.dextroseHydrousGrams).toBeCloseTo(100.0, 2);
    expect(res.gir24hMgKgMin).toBeCloseTo(0.99, 2);
    expect(res.ileLipidGrams).toBeCloseTo(50.0, 2);
    expect(res.totalRegimenKcal).toBeCloseTo(1180, 0);
    expect(res.osmolarityMOsmPerL).toBe(815);

    const efad = evaluateEfad({
      ileProductId: 'smoflipid-20',
      ileDailyGrams: 50,
      totalDailyKcal: 1180,
      weightKg: 70,
      cohort: 'adult_stable',
    });
    expect(efad.requiredMinIleGramsDay).toBeCloseTo(14.87, 2);
    expect(efad.meetsEfadThreshold).toBe(true);

    const std = getUniversalAdministrationStandards('adult_stable', 'mcb_2chamber', 'peripheral');
    expect(std.filterPlacement).toContain('Below the Y-site');

    // GC-01C negative tests
    const ppnFail = evaluateSafetyGuardrails({
      context: baseAdultContext({ route: 'peripheral' }),
      modality: 'mcb_2chamber',
      mcbProductId: 'clinimix-4.25-10',
      osmolarityMOsmPerL: 930,
      peakPotassiumRateMeqHr: 2,
      peakIleRateGKgHr: 0,
      peakGirMgKgMin: 2,
      aminoAcidsGKgDay: 1.2,
      totalEnergyKcalKgDay: 20,
      totalDailyChoGramsInclDrips: 150,
      thiamineMg: 0,
      traceElementId: 'tralement',
      traceElementVolumeMl: 1,
    });
    expect(ppnFail.some((a) => a.code === 'PPN_OSMO_EXCEEDED' && a.tier === 'HARD_STOP')).toBe(
      true,
    );

    const midlineOk = evaluateSafetyGuardrails({
      context: baseAdultContext({ route: 'midline' }),
      modality: 'mcb_2chamber',
      mcbProductId: 'clinimix-6-5',
      osmolarityMOsmPerL: 880,
      peakPotassiumRateMeqHr: 2,
      peakIleRateGKgHr: 0,
      peakGirMgKgMin: 2,
      aminoAcidsGKgDay: 1.2,
      totalEnergyKcalKgDay: 20,
      totalDailyChoGramsInclDrips: 150,
      thiamineMg: 0,
      traceElementId: 'tralement',
      traceElementVolumeMl: 1,
    });
    expect(midlineOk).toHaveLength(0);

    const midlineFail = evaluateSafetyGuardrails({
      context: baseAdultContext({ route: 'midline' }),
      modality: 'mcb_2chamber',
      mcbProductId: 'clinimix-4.25-10',
      osmolarityMOsmPerL: 930,
      peakPotassiumRateMeqHr: 2,
      peakIleRateGKgHr: 0,
      peakGirMgKgMin: 2,
      aminoAcidsGKgDay: 1.2,
      totalEnergyKcalKgDay: 20,
      totalDailyChoGramsInclDrips: 150,
      thiamineMg: 0,
      traceElementId: 'tralement',
      traceElementVolumeMl: 1,
    });
    expect(
      midlineFail.some(
        (a) => a.code === 'PPN_OSMO_EXCEEDED' && a.tier === 'HARD_STOP',
      ),
    ).toBe(true);
  });

  it('GC-02A & GC-02B: Central MCB-PN Clinimix E 5/15 Energy-Driven & Kabiven 2,053 mL', () => {
    const res2a = calculateMcb2Chamber({
      mcbProductId: 'clinimix-e-5-15',
      sizingMethod: 'energy',
      targetValue: 1875,
      weightKg: 75,
      infusionDurationHours: 24,
      ileProductId: 'smoflipid-20',
      ileVolumeMlDay: 250,
      ileInfusionDurationHours: 12,
    });
    expect(res2a.requiredVolumeMl).toBeCloseTo(1936.62, 1);
    expect(res2a.wasteVolumeMl).toBeCloseTo(63.38, 1);
    expect(res2a.infusionRateMlHr).toBeCloseTo(80.69, 2);
    expect(res2a.infusionRateMlKgHr).toBeCloseTo(1.08, 2);
    expect(res2a.aminoAcidsGrams).toBeCloseTo(96.83, 1);
    expect(res2a.dextroseHydrousGrams).toBeCloseTo(290.49, 1);
    expect(res2a.gir24hMgKgMin).toBeCloseTo(2.69, 2);
    expect(res2a.totalRegimenKcal).toBeCloseTo(1875, 0);
    expect(res2a.sodiumMeq).toBeCloseTo(67.78, 1);
    expect(res2a.potassiumMeq).toBeCloseTo(58.1, 1);
    expect(res2a.magnesiumMeq).toBeCloseTo(9.68, 1);
    expect(res2a.calciumMeq).toBeCloseTo(8.71, 1);
    expect(res2a.phosphateMmol).toBeCloseTo(29.05, 1);
    expect(res2a.acetateMeq).toBeCloseTo(154.93, 1);
    expect(res2a.chlorideMeq).toBeCloseTo(75.53, 1);
    expect(res2a.ileOrganicPhosphateMmol).toBeCloseTo(3.75, 2);
    expect(res2a.osmolarityMOsmPerL).toBe(1395);

    const res2b = calculateMcb3Chamber({
      mcbProductId: 'kabiven-central',
      bagVolumeMl: 2053,
      weightKg: 75,
      infusionDurationHours: 24,
    });
    expect(res2b.infusionRateMlHr).toBeCloseTo(85.54, 2);
    expect(res2b.infusionRateMlKgHr).toBeCloseTo(1.14, 2);
    expect(res2b.aminoAcidsGrams).toBeCloseTo(68.0, 2);
    expect(res2b.dextroseHydrousGrams).toBeCloseTo(220.0, 2);
    expect(res2b.dextroseAnhydrousGrams).toBeCloseTo(200.0, 2);
    expect(res2b.gir24hMgKgMin).toBeCloseTo(2.04, 2);
    expect(res2b.lipidGrams).toBeCloseTo(80.0, 2);
    expect(res2b.totalKcal).toBeCloseTo(1820, 0);
    expect(res2b.osmolarityMOsmPerL).toBe(1060);

    const caPhosMcb = screenCaPhosCompatibility({
      calciumMeq: 10,
      inorganicPhosphateMmol: 20,
      finalBagVolumeMl: 2053,
      finalAaPercent: 3.31,
      isTna: true,
      isMcbWithCalciumChloride: true,
      extraCaOrPhosAddedToMcb: true,
    });
    expect(caPhosMcb.status).toBe('INCOMPATIBLE');
  });

  it('GC-03: Custom Central 2-in-1 PN + Metabolic Alkalosis (100% Cl : 0% Acetate)', () => {
    const bracket = getRecommendedClAcetateBracket(31);
    expect(bracket.recommendedChloridePct).toBe(100);
    expect(bracket.recommendedAcetatePct).toBe(0);

    const res = calculateCustomCompounding({
      modality: 'custom_2in1',
      aaStockId: 'clinisol-15',
      dextroseStockId: 'dextrose-70',
      ileProductId: 'clinolipid-20',
      potassiumPhosphateStockId: 'kphos-3mmol-4.4k',
      macros: {
        aminoAcidsGrams: 120,
        dextroseHydrousGrams: 280,
        lipidGrams: 80,
        totalVolumeMl: 1800,
      },
      electrolytes: {
        sodiumMeq: 120,
        potassiumMeq: 100,
        calciumMeq: 12,
        magnesiumMeq: 16,
        phosphorusMmol: 30,
        chlorideToAcetateRatioPct: bracket.recommendedChloridePct,
        preferSodiumPhosphate: false,
      },
      additives: emptyAdditives({ famotidineMg: 20 }),
      weightKg: 80,
      infusionDurationHours: 24,
      ileSeparateInfusionHours: 24,
    });

    expect(res.totalKcal).toBeCloseTo(2232, 0);
    expect(res.gir24hMgKgMin).toBeCloseTo(2.43, 2);
    expect(res.electrolyteBreakdown.kPhosMl).toBeCloseTo(10.0, 2);
    expect(res.electrolyteBreakdown.kPhosPotassiumMeq).toBeCloseTo(44.0, 2);
    expect(res.electrolyteBreakdown.kClMl).toBeCloseTo(28.0, 2);
    expect(res.electrolyteBreakdown.kAcetateMl).toBeCloseTo(0.0, 2);
    expect(res.electrolyteBreakdown.naClMl).toBeCloseTo(30.0, 2);
    expect(res.electrolyteBreakdown.naAcetateMl).toBeCloseTo(0.0, 2);
    expect(res.electrolyteBreakdown.mgSulfateMl).toBeCloseTo(3.94, 2);
    expect(res.electrolyteBreakdown.caGluconateMl).toBeCloseTo(25.81, 2);
    expect(res.volumes.aaStockVolumeMl).toBeCloseTo(800.0, 2);
    expect(res.volumes.dextroseStockVolumeMl).toBeCloseTo(400.0, 2);
    expect(res.volumes.totalSolutesVolumeMl).toBeCloseTo(1310.75, 2);
    expect(res.volumes.swfiVolumeMl).toBeCloseTo(489.25, 2);
    expect(res.volumes.finalAaPercent).toBeCloseTo(6.67, 2);
    expect(res.volumes.finalDextrosePercent).toBeCloseTo(15.56, 2);
    expect(res.electrolyteBreakdown.addedSaltChlorideMeq).toBeCloseTo(176.0, 1);
    expect(res.electrolyteBreakdown.addedSaltAcetateMeq).toBeCloseTo(0.0, 1);
    expect(res.electrolyteBreakdown.intrinsicAaAcetateMeq).toBeCloseTo(101.6, 1);
    expect(Math.round(res.stockOsmolarityMOsmPerL)).toBe(1643);
    expect(Math.round(res.empiricalOsmolarityMOsmPerL)).toBe(1720);

    const alerts = evaluateSafetyGuardrails({
      context: baseAdultContext({ actualWeightKg: 80, effectiveDosingWeightKg: 80 }),
      modality: 'custom_2in1',
      ileProductId: 'clinolipid-20',
      osmolarityMOsmPerL: res.stockOsmolarityMOsmPerL,
      peakPotassiumRateMeqHr: 100 / 24,
      peakIleRateGKgHr: res.ileSeparateRateGKgHr,
      peakGirMgKgMin: res.gir24hMgKgMin,
      aminoAcidsGKgDay: 1.5,
      totalEnergyKcalKgDay: res.totalKcal / 80,
      totalDailyChoGramsInclDrips: 280,
      thiamineMg: 0,
      traceElementId: 'tralement',
      traceElementVolumeMl: 1,
      ileSeparateInfusionHours: 24,
      ileLipidGramsDay: 80,
    });
    expect(alerts.some((a) => a.code === 'SEPARATE_ILE_HANG_TIME')).toBe(true);
    expect(res.ileSeparateContainersPerDay).toBe(2);
  });

  it('GC-04: Custom Central 3-in-1 TNA with SMOFlipid 20% + Metabolic Acidosis (0% Cl : 100% Acetate)', () => {
    const ag = calculateAnionGap({
      sodiumMeqPerL: 134,
      chlorideMeqPerL: 106,
      bicarbonateMeqPerL: 18,
    });
    expect(ag.rawAnionGap).toBe(10);
    expect(ag.isElevatedAnionGap).toBe(false);

    const bracket = getRecommendedClAcetateBracket(18);
    expect(bracket.recommendedChloridePct).toBe(0);
    expect(bracket.recommendedAcetatePct).toBe(100);

    const res = calculateCustomCompounding({
      modality: 'custom_3in1_tna',
      aaStockId: 'clinisol-15',
      dextroseStockId: 'dextrose-70',
      ileProductId: 'smoflipid-20',
      potassiumPhosphateStockId: 'kphos-3mmol-4.4k',
      macros: {
        aminoAcidsGrams: 102,
        dextroseHydrousGrams: 250,
        lipidGrams: 68,
        totalVolumeMl: 2000,
      },
      electrolytes: {
        sodiumMeq: 140,
        potassiumMeq: 90,
        calciumMeq: 12,
        magnesiumMeq: 16,
        phosphorusMmol: 24,
        chlorideToAcetateRatioPct: 0,
        preferSodiumPhosphate: false,
      },
      additives: emptyAdditives({ extraZincMg: 5 }),
      weightKg: 68,
      infusionDurationHours: 24,
    });

    expect(res.totalKcal).toBeCloseTo(1938, 0);
    expect(res.gir24hMgKgMin).toBeCloseTo(2.55, 2);
    expect(res.electrolyteBreakdown.kPhosMl).toBeCloseTo(8.0, 2);
    expect(res.electrolyteBreakdown.kPhosPotassiumMeq).toBeCloseTo(35.2, 2);
    expect(res.electrolyteBreakdown.kAcetateMl).toBeCloseTo(27.4, 2);
    expect(res.electrolyteBreakdown.naAcetateMl).toBeCloseTo(70.0, 2);
    expect(res.volumes.aaStockVolumeMl).toBeCloseTo(680.0, 2);
    expect(res.volumes.dextroseStockVolumeMl).toBeCloseTo(357.14, 2);
    expect(res.volumes.ileInBagVolumeMl).toBeCloseTo(340.0, 2);
    expect(res.volumes.totalSolutesVolumeMl).toBeCloseTo(1524.29, 2);
    expect(res.volumes.swfiVolumeMl).toBeCloseTo(475.71, 2);
    expect(res.volumes.finalAaPercent).toBeCloseTo(5.1, 2);
    expect(res.volumes.finalDextrosePercent).toBeCloseTo(12.5, 2);
    expect(res.volumes.finalLipidPercent).toBeCloseTo(3.4, 2);
    expect(res.electrolyteBreakdown.addedSaltAcetateMeq).toBeCloseTo(194.8, 2);
    expect(res.electrolyteBreakdown.intrinsicAaAcetateMeq).toBeCloseTo(86.36, 2);
    expect(res.electrolyteBreakdown.totalAcetateMeq).toBeCloseTo(281.16, 2);
    expect(Math.round(res.stockOsmolarityMOsmPerL)).toBe(1379);

    const tna = screenTnaStability({
      cohort: 'adult_high_output_ecf',
      ileProductId: 'smoflipid-20',
      aaStockId: 'clinisol-15',
      finalAaPercent: res.volumes.finalAaPercent,
      finalDextrosePercent: res.volumes.finalDextrosePercent,
      finalLipidPercent: res.volumes.finalLipidPercent,
      calciumMeq: 12,
      magnesiumMeq: 16,
      finalBagVolumeMl: 2000,
      lCysteineHclMgPerGramAa: 0,
      heparinUnitsPerMlBag: 0,
      ironDextranIncluded: false,
      albuminIncluded: false,
    });
    expect(tna.status).toBe('COMPATIBLE');
    expect(tna.divalentCationsMeqPerL).toBeCloseTo(14.0, 2);
  });

  it('GC-05A & GC-05B: Cyclic PN Stanford 2-hr Ramp & Peak-Rate Multi-Guardrail Stress Test', () => {
    const ramp20 = calculateCyclingSchedule({
      protocol: 'stanford_2hr_ramp',
      totalVolumeMl: 1400,
      durationHours: 20,
      weightKg: 65,
      dextroseHydrousGrams: 200,
      ileInBagGrams: 50,
      potassiumMeq: 60,
    });
    expect(ramp20.basalRateF_MlHr).toBeCloseTo(20.0, 2);
    expect(ramp20.peakRateMlHr).toBeCloseTo(80.0, 2);
    expect(ramp20.totalDeliveredVolumeMl).toBeCloseTo(1400.0, 1);

    const ramp12 = calculateCyclingSchedule({
      protocol: 'stanford_2hr_ramp',
      totalVolumeMl: 1400,
      durationHours: 12,
      weightKg: 65,
      dextroseHydrousGrams: 200,
      ileInBagGrams: 50,
      potassiumMeq: 60,
    });
    expect(ramp12.basalRateF_MlHr).toBeCloseTo(36.84, 2);
    expect(ramp12.peakRateMlHr).toBeCloseTo(147.37, 2);

    // GC-05B stress test
    const stress = calculateCyclingSchedule({
      protocol: 'stanford_2hr_ramp',
      totalVolumeMl: 2000,
      durationHours: 12,
      weightKg: 65,
      dextroseHydrousGrams: 280,
      ileInBagGrams: 68,
      potassiumMeq: 100,
    });
    expect(stress.basalRateF_MlHr).toBeCloseTo(52.63, 2);
    expect(stress.peakRateMlHr).toBeCloseTo(210.53, 2);
    expect(stress.peakGirMgKgMin).toBeCloseTo(7.56, 2);
    expect(stress.peakIleRateGKgHr).toBeCloseTo(0.11, 2);
    expect(stress.peakPotassiumRateMeqHr).toBeCloseTo(10.53, 2);

    const alerts = evaluateSafetyGuardrails({
      context: baseAdultContext({
        actualWeightKg: 65,
        effectiveDosingWeightKg: 65,
        isUnmonitoredOrFloorLine: true,
      }),
      modality: 'custom_3in1_tna',
      ileProductId: 'smoflipid-20',
      osmolarityMOsmPerL: 1200,
      peakPotassiumRateMeqHr: stress.peakPotassiumRateMeqHr,
      peakIleRateGKgHr: stress.peakIleRateGKgHr,
      peakGirMgKgMin: stress.peakGirMgKgMin,
      aminoAcidsGKgDay: 1.5,
      totalEnergyKcalKgDay: 25,
      totalDailyChoGramsInclDrips: 280,
      thiamineMg: 0,
      traceElementId: 'tralement',
      traceElementVolumeMl: 1,
    });
    const codes = alerts.map((a) => a.code);
    expect(codes).toContain('GIR_CEILING_EXCEEDED');
    expect(codes).toContain('ILE_INFUSION_RATE_EXCEEDED');
    expect(codes).toContain('K_INFUSION_RATE_EXCEEDED');

    const halfRate = calculateCyclingSchedule({
      protocol: 'adult_1hr_halfrate',
      totalVolumeMl: 2000,
      durationHours: 12,
      weightKg: 65,
      dextroseHydrousGrams: 280,
      ileInBagGrams: 68,
      potassiumMeq: 100,
    });
    expect(halfRate.peakRateMlHr).toBeCloseTo(181.82, 2);
    expect(halfRate.peakPotassiumRateMeqHr).toBeCloseTo(9.09, 2);
    expect(halfRate.peakIleRateGKgHr).toBeCloseTo(0.095, 2);
  });

  it('GC-06A & GC-06B: Critically Ill ICU Propofol Deduction & Class II Obesity', () => {
    const ded = calculateConcomitantDeductions({
      propofol1PctRateMlHr: 25,
      propofolHoursPerDay: 24,
      clevidipineRateMlHr: 0,
      clevidipineHoursPerDay: 0,
      dextrose5PctCarrierMlDay: 0,
    });
    expect(ded.propofolVolumeMlDay).toBeCloseTo(600, 2);
    expect(ded.propofolKcalDay).toBeCloseTo(660, 2);
    expect(ded.propofolLipidGramsDay).toBeCloseTo(60, 2);
    expect(ded.propofolPhosphateMmolDay).toBeCloseTo(9.0, 2);
    expect(ded.propofolLinoleicAcidMgDay).toBeCloseTo(6480, 1);

    const efad = evaluateEfad({
      ileProductId: '',
      ileDailyGrams: 0,
      totalDailyKcal: 1870,
      weightKg: 85,
      cohort: 'adult_icu_sepsis_trauma',
      concomitantLinoleicAcidMgDay: ded.propofolLinoleicAcidMgDay,
    });
    expect(efad.meetsEfadThreshold).toBe(true);
    expect(calculateGir24h(156, 85)).toBeCloseTo(1.27, 2);

    // GC-06B Obese ICU Male
    const anthro = calculateAnthropometrics({
      actualWeightKg: 125,
      heightCm: 170,
      sex: 'male',
      ibwFormula: 'hamwi_metric',
      dosingWeightBasis: 'ibw',
    });
    expect(anthro.bmiKgPerM2).toBeCloseTo(43.25, 1);
    expect(anthro.ibwKg).toBeCloseTo(66.71, 1);
    expect(anthro.adjustedBw25Kg).toBeCloseTo(81.28, 1);

    const sccmTargets = calculateRecommendedTargets(
      baseAdultContext({
        cohort: 'adult_obese',
        actualWeightKg: 125,
        heightCm: 170,
        effectiveDosingWeightKg: anthro.ibwKg,
      }),
      anthro,
      { useSccmIcuObesityAbw: true },
    );
    expect(sccmTargets.proteinGramsDayRange[1]).toBeCloseTo(166.77, 1);
    expect(sccmTargets.energyKcalDayRange[0]).toBeCloseTo(1375, 0);
    expect(sccmTargets.energyKcalDayRange[1]).toBeCloseTo(1750, 0);
  });

  it('GC-07A & GC-07B: Cholestasis Trace Hold vs Isolated Bone Alk Phos Rule', () => {
    const cholestasisTrace = calculateMultiTraceRecommendation(
      62,
      {
        totalBilirubinMgPerDl: 4.8,
        directBilirubinMgPerDl: 3.4,
        alkalinePhosphataseUPerL: 285,
        ggtUPerL: 240,
      },
      'adult_stable',
    );
    expect(cholestasisTrace.holdMultiTraceForCholestasis).toBe(true);
    expect(cholestasisTrace.recommendedMultiTraceMlDay).toBe(0);
    expect(cholestasisTrace.copperMcgDay).toBe(0);
    expect(cholestasisTrace.manganeseMcgDay).toBe(0);
    expect(cholestasisTrace.recommendedExtraZincMcgDay).toBe(4000);
    expect(cholestasisTrace.recommendedExtraSeleniumMcgDay).toBe(60);

    const cholestasisAlerts = evaluateSafetyGuardrails({
      context: baseAdultContext({
        actualWeightKg: 62,
        effectiveDosingWeightKg: 62,
        labs: { totalBilirubinMgPerDl: 4.8, directBilirubinMgPerDl: 3.4 },
      }),
      modality: 'custom_2in1',
      osmolarityMOsmPerL: 1200,
      peakPotassiumRateMeqHr: 3,
      peakIleRateGKgHr: 0.05,
      peakGirMgKgMin: 2.5,
      aminoAcidsGKgDay: 1.2,
      totalEnergyKcalKgDay: 22,
      totalDailyChoGramsInclDrips: 180,
      thiamineMg: 0,
      traceElementId: 'tralement',
      traceElementVolumeMl: 1,
    });
    expect(cholestasisAlerts.some((a) => a.code === 'CHOLESTASIS_TRACE_HOLD')).toBe(true);

    // GC-07B Isolated Alk Phos
    const isoTrace = calculateMultiTraceRecommendation(
      78,
      {
        alkalinePhosphataseUPerL: 310,
        totalBilirubinMgPerDl: 0.8,
        directBilirubinMgPerDl: 0.2,
        ggtUPerL: 28,
      },
      'adult_stable',
    );
    expect(isoTrace.holdMultiTraceForCholestasis).toBe(false);
    expect(isoTrace.recommendedMultiTraceMlDay).toBe(1.0);

    const isoAlerts = evaluateSafetyGuardrails({
      context: baseAdultContext({
        actualWeightKg: 78,
        effectiveDosingWeightKg: 78,
        labs: {
          alkalinePhosphataseUPerL: 310,
          totalBilirubinMgPerDl: 0.8,
          directBilirubinMgPerDl: 0.2,
        },
      }),
      modality: 'custom_2in1',
      osmolarityMOsmPerL: 1200,
      peakPotassiumRateMeqHr: 3,
      peakIleRateGKgHr: 0.05,
      peakGirMgKgMin: 2.5,
      aminoAcidsGKgDay: 1.2,
      totalEnergyKcalKgDay: 22,
      totalDailyChoGramsInclDrips: 180,
      thiamineMg: 0,
      traceElementId: 'tralement',
      traceElementVolumeMl: 1,
    });
    expect(isoAlerts.some((a) => a.code === 'CHOLESTASIS_TRACE_HOLD')).toBe(false);
    expect(isoAlerts.some((a) => a.code === 'ISOLATED_ALK_PHOS_KEEP_TRACE')).toBe(true);
  });

  it('GC-08: Severe Refeeding Syndrome Initiation + Continuous D5W Drip Deduction', () => {
    const ded = calculateConcomitantDeductions({
      propofol1PctRateMlHr: 0,
      propofolHoursPerDay: 0,
      clevidipineRateMlHr: 0,
      clevidipineHoursPerDay: 0,
      dextrose5PctCarrierMlDay: 15 * 24,
    });
    expect(ded.d5wCarrierVolumeMlDay).toBe(360);
    expect(ded.d5wDextroseGramsDay).toBeCloseTo(18.0, 2);
    expect(ded.d5wKcalDay).toBeCloseTo(61.2, 2);

    const combinedGir = calculateGir24h(82 + 18, 48);
    expect(combinedGir).toBeCloseTo(1.45, 2);

    const totalCombinedKcal = 82 * 3.4 + 60 * 4 + 14 * 10 + 61.2;
    expect(totalCombinedKcal).toBeCloseTo(720.0, 1);

    const efad = evaluateEfad({
      ileProductId: 'smoflipid-20',
      ileDailyGrams: 14,
      totalDailyKcal: 720,
      weightKg: 48,
      cohort: 'adult_refeeding_risk',
    });
    expect(efad.requiredMinIleGramsDay).toBeCloseTo(9.07, 2);
    expect(efad.meetsEfadThreshold).toBe(true);

    // Negative test: baseline Phos 1.5 mg/dL triggers REFEEDING_PROTOCOL_CHECK
    const negAlerts = evaluateSafetyGuardrails({
      context: baseAdultContext({
        cohort: 'adult_refeeding_risk',
        actualWeightKg: 48,
        effectiveDosingWeightKg: 48,
        isSevereRefeedingRisk: true,
        labs: { phosphorusMgPerDl: 1.5, potassiumMeqPerL: 2.7 },
      }),
      modality: 'custom_2in1',
      osmolarityMOsmPerL: 1100,
      peakPotassiumRateMeqHr: 3,
      peakIleRateGKgHr: 0.03,
      peakGirMgKgMin: 1.45,
      aminoAcidsGKgDay: 1.25,
      totalEnergyKcalKgDay: 15,
      totalDailyChoGramsInclDrips: 100,
      thiamineMg: 100,
      traceElementId: 'tralement',
      traceElementVolumeMl: 1,
    });
    expect(negAlerts.some((a) => a.code === 'REFEEDING_PROTOCOL_CHECK')).toBe(true);
  });

  it('GC-09A, GC-09B & GC-09C: Hyperglycemia & Regular Insulin in PN', () => {
    const day1 = calculateInsulinRecommendation({
      cohort: 'adult_stable',
      baselineGlucoseMgPerDl: 185,
      hba1cPercent: 8.1,
      isDiabetesOrHighRiskInsulin: true,
      isOnHighDoseSteroids: true,
      currentDextroseGrams: 150,
    });
    expect(day1.recommendedInitialIcrUnitsPerGramDex).toBeCloseTo(0.1, 3);
    expect(day1.recommendedInitialUnits).toBeCloseTo(15.0, 2);

    const day2 = calculateInsulinRecommendation({
      cohort: 'adult_stable',
      baselineGlucoseMgPerDl: 185,
      isDiabetesOrHighRiskInsulin: true,
      currentDextroseGrams: 210,
      previousBagInsulinUnits: 15,
      previousBagDextroseGrams: 150,
      previous24hCorrectionalInsulinUnits: 12,
      isAdvancingCalories: true,
      roundToNearest5Units: true,
    });
    expect(day2.recommendedTitratedUnits).toBe(30);

    const hold = calculateInsulinRecommendation({
      cohort: 'adult_stable',
      baselineGlucoseMgPerDl: 325,
      currentDextroseGrams: 150,
    });
    expect(hold.titrationAction).toBe('hold_pn');

    const holdAlerts = evaluateSafetyGuardrails({
      context: baseAdultContext({ labs: { glucoseMgPerDl: 325 } }),
      modality: 'custom_2in1',
      osmolarityMOsmPerL: 1200,
      peakPotassiumRateMeqHr: 3,
      peakIleRateGKgHr: 0.05,
      peakGirMgKgMin: 2.0,
      aminoAcidsGKgDay: 1.2,
      totalEnergyKcalKgDay: 20,
      totalDailyChoGramsInclDrips: 150,
      thiamineMg: 0,
      traceElementId: 'tralement',
      traceElementVolumeMl: 1,
    });
    expect(
      holdAlerts.some((a) => a.code === 'BG_CRITICAL_HOLD' && a.tier === 'HARD_STOP'),
    ).toBe(true);
  });

  it('GC-10A & GC-10B: Renal Spectrum CRRT & Anuric CKD-HD Hyperkalemic NaPhos Switch', () => {
    const anthro = calculateAnthropometrics({
      actualWeightKg: 76,
      heightCm: 175,
      sex: 'male',
    });
    const crrtTargets = calculateRecommendedTargets(
      baseAdultContext({
        cohort: 'adult_crrt',
        actualWeightKg: 76,
        effectiveDosingWeightKg: 76,
      }),
      anthro,
      { crrtBaseProteinGKgDay: 2.2 },
    );
    expect(crrtTargets.proteinGramsDayRange[0]).toBeCloseTo(182.4, 1);

    const crrtComp = calculateCustomCompounding({
      modality: 'custom_2in1',
      aaStockId: 'prosol-20',
      dextroseStockId: 'dextrose-70',
      macros: {
        aminoAcidsGrams: 182,
        dextroseHydrousGrams: 200,
        lipidGrams: 50,
        totalVolumeMl: 1800,
      },
      electrolytes: {
        sodiumMeq: 100,
        potassiumMeq: 60,
        calciumMeq: 10,
        magnesiumMeq: 12,
        phosphorusMmol: 24,
        chlorideToAcetateRatioPct: 50,
        preferSodiumPhosphate: false,
      },
      additives: emptyAdditives(),
      weightKg: 76,
      infusionDurationHours: 24,
    });
    expect(crrtComp.volumes.aaStockVolumeMl).toBeCloseTo(910.0, 2);

    // GC-10B Anuric CKD-HD with K = 5.2 -> K target = 0, NaPhos auto-switch
    const hdComp = calculateCustomCompounding({
      modality: 'custom_2in1',
      aaStockId: 'clinisol-15',
      dextroseStockId: 'dextrose-70',
      macros: {
        aminoAcidsGrams: 91.2,
        dextroseHydrousGrams: 180,
        lipidGrams: 0,
        totalVolumeMl: 1100,
      },
      electrolytes: {
        sodiumMeq: 50,
        potassiumMeq: 0,
        calciumMeq: 10,
        magnesiumMeq: 8,
        phosphorusMmol: 18,
        chlorideToAcetateRatioPct: 50,
        preferSodiumPhosphate: false,
      },
      additives: emptyAdditives(),
      weightKg: 76,
      infusionDurationHours: 24,
    });
    expect(hdComp.electrolyteBreakdown.kPhosMl).toBe(0);
    expect(hdComp.electrolyteBreakdown.naPhosMl).toBeCloseTo(6.0, 2);
    expect(hdComp.electrolyteBreakdown.naPhosSodiumMeq).toBeCloseTo(24.0, 2);
    expect(hdComp.electrolyteBreakdown.naClMl).toBeCloseTo(3.25, 2);
    expect(hdComp.electrolyteBreakdown.naAcetateMl).toBeCloseTo(6.5, 2);
  });

  it('GC-11: Pediatric IFALD (v1.1) 18.0 kg on 2-in-1 + Omegaven 10% (1.12 kcal/mL)', () => {
    expect(calculateHollidaySegarFluid(18)).toBe(1400);
    expect(calculateGir24h(156, 18)).toBeCloseTo(6.02, 2);
    expect(calculatePediatricMviDoseMl(18, 'fda_pi')).toBe(5.0);

    const comp = calculateCustomCompounding({
      modality: 'custom_2in1',
      aaStockId: 'trophamine-10',
      dextroseStockId: 'dextrose-70',
      ileProductId: 'omegaven-10',
      macros: {
        aminoAcidsGrams: 36,
        dextroseHydrousGrams: 156,
        lipidGrams: 18,
        totalVolumeMl: 1220,
      },
      electrolytes: {
        sodiumMeq: 45,
        potassiumMeq: 36,
        calciumMeq: 12,
        magnesiumMeq: 7,
        phosphorusMmol: 15,
        chlorideToAcetateRatioPct: 50,
        preferSodiumPhosphate: false,
      },
      additives: emptyAdditives({
        multivitaminId: 'infuvite-pediatric',
        multivitaminVolumeMl: 5,
        traceElementId: 'none',
        traceElementVolumeMl: 0,
        extraZincMg: 0.9,
        extraSeleniumMcg: 36,
      }),
      weightKg: 18,
      infusionDurationHours: 24,
      ileSeparateInfusionHours: 24,
    });
    expect(comp.kcalFromLipid).toBeCloseTo(201.6, 2);
    expect(comp.totalKcal).toBeCloseTo(876.0, 1);
    expect(comp.ileSeparateContainersPerDay).toBe(2);
    expect(comp.ileSeparateRateMlHr).toBeCloseTo(7.5, 2);

    const trace = calculateMultiTraceRecommendation(
      18,
      { directBilirubinMgPerDl: 2.8 },
      'pediatric_1_10y',
    );
    expect(trace.holdMultiTraceForCholestasis).toBe(true);
    expect(trace.recommendedExtraZincMcgDay).toBeCloseTo(900, 1);
    expect(trace.recommendedExtraSeleniumMcgDay).toBeCloseTo(36, 1);
  });

  it('GC-12: Preterm NICU (v1.1) 1.20 kg on TrophAmine 10% + ELCYS + Multrys + SMOFlipid', () => {
    const comp = calculateCustomCompounding({
      modality: 'custom_2in1',
      aaStockId: 'trophamine-10',
      dextroseStockId: 'dextrose-70',
      ileProductId: 'smoflipid-20',
      macros: {
        aminoAcidsGrams: 4.2,
        dextroseHydrousGrams: 17.28,
        lipidGrams: 3.6,
        totalVolumeMl: 162,
      },
      electrolytes: {
        sodiumMeq: 3.6,
        potassiumMeq: 3.0,
        calciumMeq: 4.56,
        magnesiumMeq: 0.48,
        phosphorusMmol: 1.74,
        chlorideToAcetateRatioPct: 0,
        preferSodiumPhosphate: true,
      },
      additives: emptyAdditives({
        multivitaminId: 'infuvite-pediatric',
        multivitaminVolumeMl: 3.25,
        traceElementId: 'multrys',
        traceElementVolumeMl: 0.4,
        lCysteineHclMgPerGramAa: 22,
        levocarnitineMg: 12,
        heparinUnitsPerMlBag: 0.5,
      }),
      weightKg: 1.2,
      infusionDurationHours: 24,
      ileSeparateInfusionHours: 24,
    });

    expect(comp.volumes.aaStockVolumeMl).toBeCloseTo(42.0, 2);
    expect(comp.volumes.dextroseStockVolumeMl).toBeCloseTo(24.69, 2);
    expect(comp.volumes.ileSeparateVolumeMl).toBeCloseTo(18.0, 2);
    expect(comp.totalKcal).toBeCloseTo(111.55, 2);
    expect(comp.electrolyteBreakdown.caGluconateMl).toBeCloseTo(9.81, 2);
    expect(comp.electrolyteBreakdown.naPhosMl).toBeCloseTo(0.58, 2);
    expect(comp.electrolyteBreakdown.naPhosSodiumMeq).toBeCloseTo(2.32, 2);
    expect(comp.electrolyteBreakdown.naAcetateMl).toBeCloseTo(0.64, 2);
    expect(comp.electrolyteBreakdown.mgSulfateMl).toBeCloseTo(0.12, 2);
    expect(comp.additiveBreakdown.elcysMl).toBeCloseTo(1.85, 2);
    expect(comp.electrolyteBreakdown.elcysChlorideAcidLoadMeq).toBeCloseTo(0.53, 2);
    expect(comp.additiveBreakdown.levocarnitineMl).toBeCloseTo(0.06, 2);
    expect(comp.additiveBreakdown.heparinMl).toBeCloseTo(0.81, 2);
    expect(comp.volumes.finalAaPercent).toBeCloseTo(2.59, 2);
    expect(comp.volumes.finalDextrosePercent).toBeCloseTo(10.67, 2);
    expect(calculatePediatricMviDoseMl(1.2, 'fda_pi')).toBe(3.25);
    expect(calculatePediatricMviDoseMl(1.2, 'aspen_nag_ama')).toBeCloseTo(2.4, 2);

    const std = getUniversalAdministrationStandards('preterm_neonate', 'custom_2in1', 'central');
    expect(std.photoprotectionRequired).toBe(true);
    expect(calculateOsmolarityDeliveryRateMOsmHr(750, 80)).toBeCloseTo(60, 2);

    // Negative test: Preterm AA 3.6 g/kg/d triggers PRETERM_AA_CEILING
    const negAa = evaluateSafetyGuardrails({
      context: baseAdultContext({
        cohort: 'preterm_neonate',
        ageYears: 0.01,
        actualWeightKg: 1.2,
        effectiveDosingWeightKg: 1.2,
      }),
      modality: 'custom_2in1',
      ileProductId: 'smoflipid-20',
      osmolarityMOsmPerL: 850,
      peakPotassiumRateMeqHr: 0.125,
      peakIleRateGKgHr: 0.125,
      peakGirMgKgMin: 10,
      aminoAcidsGKgDay: 3.6,
      totalEnergyKcalKgDay: 93,
      totalDailyChoGramsInclDrips: 17.28,
      thiamineMg: 0,
      traceElementId: 'multrys',
      traceElementVolumeMl: 0.4,
    });
    expect(negAa.some((a) => a.code === 'PRETERM_AA_CEILING')).toBe(true);

    const pretermInsulin = calculateInsulinRecommendation({
      cohort: 'preterm_neonate',
      baselineGlucoseMgPerDl: 180,
      currentDextroseGrams: 17.28,
    });
    expect(pretermInsulin.titrationAction).toBe('avoid_routine_preterm');
  });
});
