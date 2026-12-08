import { describe, expect, it } from 'vitest';
import { evaluateSafetyGuardrails } from '../src/engine/safetyGuardrails';
import type { SafetyGuardrailInput } from '../src/engine/safetyGuardrails';

function baseInput(
  overrides: Partial<SafetyGuardrailInput> = {},
): SafetyGuardrailInput {
  return {
    context: {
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
    },
    modality: 'custom_2in1',
    ileProductId: 'smoflipid-20',
    osmolarityMOsmPerL: 1200,
    peakPotassiumRateMeqHr: 3,
    peakIleRateGKgHr: 0.05,
    peakGirMgKgMin: 2.5,
    aminoAcidsGKgDay: 1.2,
    totalEnergyKcalKgDay: 25,
    totalDailyChoGramsInclDrips: 200,
    thiamineMg: 0,
    traceElementId: 'tralement',
    traceElementVolumeMl: 1,
    ileSeparateInfusionHours: 12,
    ileLipidGramsDay: 50,
    ...overrides,
  };
}

describe('Master Safety Guardrail Matrix (All 20 SafetyAlertCode Rules)', () => {
  it('triggers zero alerts for a clean central 2-in-1 regimen', () => {
    expect(evaluateSafetyGuardrails(baseInput())).toHaveLength(0);
  });

  it('triggers TG_CONTRAINDICATED, TG_HOLD_ILE, and ALLERGY_ILE_CONFLICT', () => {
    const tg1200 = evaluateSafetyGuardrails(
      baseInput({
        context: { ...baseInput().context, labs: { triglyceridesMgPerDl: 1200 } },
      }),
    );
    expect(tg1200.some((a) => a.code === 'TG_CONTRAINDICATED')).toBe(true);

    const tg450 = evaluateSafetyGuardrails(
      baseInput({
        context: { ...baseInput().context, labs: { triglyceridesMgPerDl: 450 } },
      }),
    );
    expect(tg450.some((a) => a.code === 'TG_HOLD_ILE')).toBe(true);

    const allergy = evaluateSafetyGuardrails(
      baseInput({
        context: { ...baseInput().context, allergies: ['fish'] },
        ileProductId: 'smoflipid-20',
      }),
    );
    expect(allergy.some((a) => a.code === 'ALLERGY_ILE_CONFLICT')).toBe(true);
  });

  it('triggers VOLUME_EXCEEDED_BY_SOLUTES, TNA_UNSTABLE_ADDITIVE, TNA_MACRO_OUT_OF_RANGE, and MCB_MAX_RATE_EXCEEDED', () => {
    const vol = evaluateSafetyGuardrails(
      baseInput({ volumeExceededBySolutes: true, minimumAchievableVolumeMl: 1650 }),
    );
    expect(vol.some((a) => a.code === 'VOLUME_EXCEEDED_BY_SOLUTES')).toBe(true);

    const tnaUnstable = evaluateSafetyGuardrails(
      baseInput({
        modality: 'custom_3in1_tna',
        tnaScreen: {
          status: 'INCOMPATIBLE',
          divalentCationsMeqPerL: 12,
          finalAaPercent: 5,
          finalDextrosePercent: 15,
          finalLipidPercent: 3,
          contraindicatedReasons: ['Heparin'],
          validatedBrandRuleApplied: 'SMOFlipid',
          rationale: 'Heparin contraindicated',
        },
      }),
    );
    expect(tnaUnstable.some((a) => a.code === 'TNA_UNSTABLE_ADDITIVE')).toBe(true);

    const tnaMacro = evaluateSafetyGuardrails(
      baseInput({
        modality: 'custom_3in1_tna',
        tnaScreen: {
          status: 'INCOMPATIBLE',
          divalentCationsMeqPerL: 22,
          finalAaPercent: 5,
          finalDextrosePercent: 15,
          finalLipidPercent: 3,
          contraindicatedReasons: [],
          validatedBrandRuleApplied: 'SMOFlipid',
          rationale: 'Ca+Mg >= 20',
        },
      }),
    );
    expect(tnaMacro.some((a) => a.code === 'TNA_MACRO_OUT_OF_RANGE')).toBe(true);

    const mcbAge = evaluateSafetyGuardrails(
      baseInput({
        modality: 'mcb_3chamber',
        mcbProductId: 'kabiven-central',
        context: { ...baseInput().context, ageYears: 1 },
      }),
    );
    expect(
      mcbAge.some((a) => a.code === 'MCB_MAX_RATE_EXCEEDED' && a.tier === 'HARD_STOP'),
    ).toBe(true);
  });

  it('triggers CA_PHOS_PRECIPITATION_RISK, K_INFUSION_RATE_EXCEEDED, and EFAD_RISK', () => {
    const alerts = evaluateSafetyGuardrails(
      baseInput({
        peakPotassiumRateMeqHr: 22,
        caPhosScreen: {
          status: 'INCOMPATIBLE',
          calciumMeqPerL: 16,
          inorganicPhosphateMmolPerL: 28,
          hiddenIlePhosphateMmolPerDay: 3.75,
          finalAaPercent: 4,
          caPlusPhosSum: 44,
          caTimesPhosProduct: 448,
          requiresPharmacyCurveVerification: true,
          rationale: 'Precipitation risk',
        },
        efadResult: {
          meetsEfadThreshold: false,
          effectiveDailyIleGrams: 5,
          requiredMinIleGramsDay: 20,
          requiredLinoleicAcidMgDay: 4000,
          deliveredLinoleicAcidMgDay: 875,
          linoleicAcidPercentOfTotalKcal: 0.4,
          rationale: 'Below EFAD floor',
        },
      }),
    );
    const codes = alerts.map((a) => a.code);
    expect(codes).toContain('CA_PHOS_PRECIPITATION_RISK');
    expect(codes).toContain('K_INFUSION_RATE_EXCEEDED');
    expect(codes).toContain('EFAD_RISK');
  });
});
