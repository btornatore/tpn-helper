import type { InsulinTitrationResult, PatientCohort } from '../types/pn';

export interface InsulinRecommendationInput {
  cohort: PatientCohort;
  baselineGlucoseMgPerDl?: number;
  hba1cPercent?: number;
  isDiabetesOrHighRiskInsulin?: boolean;
  isOnHighDoseSteroids?: boolean;
  bmiKgPerM2?: number;
  currentDextroseGrams: number;
  previousBagInsulinUnits?: number;
  previousBagDextroseGrams?: number;
  previous24hCorrectionalInsulinUnits?: number;
  isAdvancingCalories?: boolean;
  roundToNearest5Units?: boolean;
}

/**
 * Regular Human Insulin in PN Initiation & Daily (PNi + CFi) Titration Calculator.
 * Pre-initiation hold if BG > 300 mg/dL until BG < 200 mg/dL.
 * Preterm neonates: hard advisory AGAINST routine insulin addition for growth.
 * Sources: PN Insulin Guideline.KB.docx (2019); ASPEN 2017 Appropriateness; 2023 Preterm Guidelines Q12.
 */
export function calculateInsulinRecommendation(
  input: InsulinRecommendationInput,
): InsulinTitrationResult {
  const bg = input.baselineGlucoseMgPerDl;

  if (input.cohort === 'preterm_neonate') {
    return {
      recommendedInitialIcrUnitsPerGramDex: 0,
      recommendedInitialUnits: 0,
      recommendedTitratedUnits: 0,
      titrationAction: 'avoid_routine_preterm',
      rationale:
        '2023 ASPEN Preterm Guidelines Q12 advise AGAINST routine insulin addition to PN for growth.',
    };
  }

  if (bg !== undefined && bg > 300) {
    return {
      recommendedInitialIcrUnitsPerGramDex: 0,
      recommendedInitialUnits: 0,
      recommendedTitratedUnits: 0,
      titrationAction: 'hold_pn',
      rationale:
        'Baseline BG > 300 mg/dL: HOLD PN initiation until BG is treated and < 200 mg/dL.',
    };
  }

  const isIcu =
    input.cohort === 'adult_icu_sepsis_trauma' ||
    input.cohort === 'adult_tbi' ||
    input.cohort === 'adult_burns' ||
    input.cohort === 'adult_open_abdomen' ||
    input.cohort === 'adult_crrt';

  const isHighRisk = Boolean(
    input.isDiabetesOrHighRiskInsulin ||
      input.isOnHighDoseSteroids ||
      isIcu ||
      (input.hba1cPercent !== undefined && input.hba1cPercent >= 5.7) ||
      (input.bmiKgPerM2 !== undefined && input.bmiKgPerM2 > 30),
  );

  // Initial ICR calculation
  let initialIcr = 0;
  if (bg !== undefined) {
    if (!isHighRisk) {
      if (bg >= 160) initialIcr = 1 / 15;
      else if (bg >= 141) initialIcr = 1 / 20;
      else initialIcr = 0;
    } else {
      if (bg > 200) initialIcr = 1 / 8;
      else if (bg >= 160) initialIcr = 1 / 10;
      else if (bg >= 141) initialIcr = 1 / 15;
      else if (bg >= 101) initialIcr = 1 / 20;
      else initialIcr = 0;
    }
  }

  const rawInitialUnits = input.currentDextroseGrams * initialIcr;
  const round5 = (u: number) =>
    input.roundToNearest5Units ? Math.round(u / 5) * 5 : u;

  // Daily titration if previous bag insulin is provided
  if (input.previousBagInsulinUnits !== undefined && bg !== undefined) {
    const pni = Math.max(0, input.previousBagInsulinUnits);
    const cfi = Math.max(0, input.previous24hCorrectionalInsulinUnits ?? 0);
    const prevDex =
      input.previousBagDextroseGrams && input.previousBagDextroseGrams > 0
        ? input.previousBagDextroseGrams
        : input.currentDextroseGrams;
    const dexScale = prevDex > 0 ? input.currentDextroseGrams / prevDex : 1;

    if (bg < 90) {
      const reduced = round5(pni * 0.5 * dexScale);
      return {
        recommendedInitialIcrUnitsPerGramDex: initialIcr,
        recommendedInitialUnits: round5(rawInitialUnits),
        recommendedTitratedUnits: reduced,
        titrationAction: 'reduce_50_or_remove',
        rationale:
          'BG < 90 mg/dL: reduce PN Regular Insulin by 50% (or remove entirely).',
      };
    }

    if (bg <= 115) {
      const reduced = round5(pni * 0.8 * dexScale);
      return {
        recommendedInitialIcrUnitsPerGramDex: initialIcr,
        recommendedInitialUnits: round5(rawInitialUnits),
        recommendedTitratedUnits: reduced,
        titrationAction: 'reduce_20',
        rationale: 'BG 91-115 mg/dL: reduce PN Regular Insulin by 20%.',
      };
    }

    if (bg <= 160) {
      const maintained = round5(pni * dexScale);
      return {
        recommendedInitialIcrUnitsPerGramDex: initialIcr,
        recommendedInitialUnits: round5(rawInitialUnits),
        recommendedTitratedUnits: maintained,
        titrationAction: 'maintain_icr',
        rationale: 'BG 116-160 mg/dL: maintain current ICR when advancing CHO.',
      };
    }

    // BG 161-200 or >200: New PNi = PNi + p * (PNi + CFi) on previous CHO, then scaled
    let p = 0.1;
    if (bg <= 200) {
      if (!isHighRisk) p = 0.1;
      else if (input.isAdvancingCalories) p = 0.25;
      else p = 0.15;
    } else {
      if (!isHighRisk) p = 0.2;
      else if (input.isAdvancingCalories) p = 0.25;
      else p = 0.25;
    }

    const adjustedBase = pni + p * (pni + cfi);
    const scaled = adjustedBase * dexScale;
    const finalUnits = round5(scaled);
    const newIcr = prevDex > 0 && adjustedBase > 0 ? adjustedBase / prevDex : initialIcr;

    return {
      recommendedInitialIcrUnitsPerGramDex: newIcr,
      recommendedInitialUnits: round5(rawInitialUnits),
      recommendedTitratedUnits: finalUnits,
      titrationAction: 'increase',
      rationale: `BG ${bg} mg/dL: New base = ${pni} + ${(p * 100).toFixed(0)}% * (${pni} + ${cfi}) = ${adjustedBase.toFixed(2)} u; scaled to ${input.currentDextroseGrams} g Dex = ${scaled.toFixed(2)} u.`,
    };
  }

  const finalInitialUnits = round5(rawInitialUnits);
  const sorptionNote =
    finalInitialUnits > 0 && finalInitialUnits < 5
      ? ' Note: <5 units/bag may be clinically negligible due to bag/tubing adsorption.'
      : '';

  return {
    recommendedInitialIcrUnitsPerGramDex: initialIcr,
    recommendedInitialUnits: finalInitialUnits,
    recommendedTitratedUnits: finalInitialUnits,
    titrationAction: finalInitialUnits > 0 ? 'increase' : 'zero',
    rationale:
      (finalInitialUnits > 0
        ? `Initial ICR 1:${Math.round(1 / initialIcr)} -> ${finalInitialUnits.toFixed(1)} units Regular Insulin.`
        : 'No initial PN Regular Insulin indicated at current BG.') + sorptionNote,
  };
}
