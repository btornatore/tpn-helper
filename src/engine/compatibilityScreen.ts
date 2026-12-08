import { getIleById } from '../data/ileCatalog';
import type { PatientCohort } from '../types/pn';
import type {
  CaPhosScreenResult,
  CompatibilityStatus,
  TnaStabilityScreenResult,
} from '../types/safety';

export interface CaPhosScreenInput {
  calciumMeq: number;
  inorganicPhosphateMmol: number;
  finalBagVolumeMl: number;
  finalAaPercent: number;
  isTna: boolean;
  ileTotalVolumeMlDay?: number;
  ileIntrinsicPhosphateMmolPerL?: number;
  isMcbWithCalciumChloride?: boolean;
  extraCaOrPhosAddedToMcb?: boolean;
}

/**
 * Two-Tier Calcium-Phosphate Compatibility Screening.
 * Applies AA%-stratified solubility envelopes (tightened 20% in 3-in-1 TNA)
 * and blocks unverified Ca/Phos additions to CaCl2-containing MCBs.
 * Sources: ASPEN 2014 Clinical Guidelines Q7 (Table 13); Skills Lab 6.0 Ca & Phos (2023) pp. 7-11.
 */
export function screenCaPhosCompatibility(
  input: CaPhosScreenInput,
): CaPhosScreenResult {
  const volumeL = input.finalBagVolumeMl > 0 ? input.finalBagVolumeMl / 1000 : 1;
  const calciumMeqPerL = input.calciumMeq / volumeL;
  const inorganicPhosphateMmolPerL = input.inorganicPhosphateMmol / volumeL;
  const caPlusPhosSum = calciumMeqPerL + inorganicPhosphateMmolPerL;
  const caTimesPhosProduct = calciumMeqPerL * inorganicPhosphateMmolPerL;
  const hiddenIlePhosphateMmolPerDay =
    ((input.ileTotalVolumeMlDay ?? 0) / 1000) *
    (input.ileIntrinsicPhosphateMmolPerL ?? 15.0);

  if (input.isMcbWithCalciumChloride && input.extraCaOrPhosAddedToMcb) {
    return {
      status: 'INCOMPATIBLE',
      calciumMeqPerL,
      inorganicPhosphateMmolPerL,
      hiddenIlePhosphateMmolPerDay,
      finalAaPercent: input.finalAaPercent,
      caPlusPhosSum,
      caTimesPhosProduct,
      requiresPharmacyCurveVerification: true,
      rationale:
        'Extra Calcium or Phosphate cannot be added directly to CaCl2-containing MCBs (Clinimix E / Kabiven / Perikabiven) without manufacturer stability verification.',
    };
  }

  if (calciumMeqPerL <= 0 || inorganicPhosphateMmolPerL <= 0) {
    return {
      status: 'COMPATIBLE',
      calciumMeqPerL,
      inorganicPhosphateMmolPerL,
      hiddenIlePhosphateMmolPerDay,
      finalAaPercent: input.finalAaPercent,
      caPlusPhosSum,
      caTimesPhosProduct,
      requiresPharmacyCurveVerification: true,
      rationale:
        'Single ion only (Ca or P absent); no inorganic CaHPO4 precipitation risk.',
    };
  }

  const tnaFactor = input.isTna ? 0.8 : 1.0;
  let status: CompatibilityStatus = 'COMPATIBLE';
  let rationale = `Within conservative AA%-stratified screening envelope (${input.finalAaPercent.toFixed(2)}% AA). Always verify against product-specific pharmacy curve.`;

  if (input.finalAaPercent < 1.0) {
    status = 'INCOMPATIBLE';
    rationale = `Final AA% (${input.finalAaPercent.toFixed(2)}%) < 1.0% with both Ca and P present: critical CaHPO4 precipitation risk.`;
  } else if (input.finalAaPercent < 2.5) {
    if (
      calciumMeqPerL > 7 * tnaFactor ||
      inorganicPhosphateMmolPerL > 15 * tnaFactor ||
      caPlusPhosSum > 20 * tnaFactor
    ) {
      status = 'INCOMPATIBLE';
      rationale = `Low AA% (${input.finalAaPercent.toFixed(2)}%): Ca (${calciumMeqPerL.toFixed(1)} mEq/L) / P (${inorganicPhosphateMmolPerL.toFixed(1)} mmol/L) exceeds PPN solubility envelope.`;
    } else if (calciumMeqPerL > 5 * tnaFactor) {
      status = 'CAUTION';
      rationale = `Low AA% (${input.finalAaPercent.toFixed(2)}%): Ca (${calciumMeqPerL.toFixed(1)} mEq/L) is in caution zone (>5 mEq/L).`;
    }
  } else if (input.finalAaPercent < 4.0) {
    if (caPlusPhosSum > 38 * tnaFactor) {
      status = 'INCOMPATIBLE';
      rationale = `Moderate AA% (${input.finalAaPercent.toFixed(2)}%): [Ca]+[P] = ${caPlusPhosSum.toFixed(1)} exceeds critical ceiling (${(38 * tnaFactor).toFixed(1)}).`;
    } else if (caPlusPhosSum > 30 * tnaFactor) {
      status = 'CAUTION';
      rationale = `Moderate AA% (${input.finalAaPercent.toFixed(2)}%): [Ca]+[P] = ${caPlusPhosSum.toFixed(1)} is in caution zone (>${(30 * tnaFactor).toFixed(1)}).`;
    }
  } else {
    if (
      caPlusPhosSum > 45 * tnaFactor ||
      (calciumMeqPerL > 15 * tnaFactor && inorganicPhosphateMmolPerL > 25 * tnaFactor)
    ) {
      status = 'INCOMPATIBLE';
      rationale = `High AA% (${input.finalAaPercent.toFixed(2)}%): Ca/P exceeds critical solubility threshold ([Ca]+[P]=${caPlusPhosSum.toFixed(1)}).`;
    } else if (
      caPlusPhosSum > 40 * tnaFactor ||
      caTimesPhosProduct > 300 * tnaFactor
    ) {
      status = 'CAUTION';
      rationale = `High AA% (${input.finalAaPercent.toFixed(2)}%): [Ca]+[P]=${caPlusPhosSum.toFixed(1)} or product=${caTimesPhosProduct.toFixed(0)} in caution zone.`;
    }
  }

  return {
    status,
    calciumMeqPerL,
    inorganicPhosphateMmolPerL,
    hiddenIlePhosphateMmolPerDay,
    finalAaPercent: input.finalAaPercent,
    caPlusPhosSum,
    caTimesPhosProduct,
    requiresPharmacyCurveVerification: true,
    rationale,
  };
}

export interface TnaStabilityScreenInput {
  cohort: PatientCohort;
  ileProductId: string;
  aaStockId: string;
  finalAaPercent: number;
  finalDextrosePercent: number;
  finalLipidPercent: number;
  calciumMeq: number;
  magnesiumMeq: number;
  finalBagVolumeMl: number;
  lCysteineHclMgPerGramAa: number;
  heparinUnitsPerMlBag: number;
  ironDextranIncluded: boolean;
  albuminIncluded: boolean;
}

/**
 * 3-in-1 Total Nutrient Admixture (TNA) Emulsion Stability Guardrail.
 * Enforces hard contraindications (neonates, L-Cysteine, Heparin, Iron Dextran, Albumin, Omegaven),
 * divalent cation ceiling (Ca + Mg < 20 mEq/L), and manufacturer-validated %AA/%Dex/%Lipid bounds.
 * Sources: ASPEN 2014 Clinical Guidelines Q6; 2020 Adult ILE Safety; Skills Lab 8.0 Appendix A (2023).
 */
export function screenTnaStability(
  input: TnaStabilityScreenInput,
): TnaStabilityScreenResult {
  const ile = getIleById(input.ileProductId);
  const volumeL = input.finalBagVolumeMl > 0 ? input.finalBagVolumeMl / 1000 : 1;
  const divalentCationsMeqPerL = (input.calciumMeq + input.magnesiumMeq) / volumeL;

  const contraindicatedReasons: string[] = [];
  if (input.cohort === 'preterm_neonate' || input.cohort === 'term_neonate_infant') {
    contraindicatedReasons.push('Neonates/infants (3-in-1 TNA contraindicated)');
  }
  if (input.lCysteineHclMgPerGramAa > 0) {
    contraindicatedReasons.push('L-Cysteine HCl (acidic pH cracks emulsion)');
  }
  if (input.heparinUnitsPerMlBag > 0) {
    contraindicatedReasons.push('Heparin (calcium-heparin lipid flocculation/creaming)');
  }
  if (input.ironDextranIncluded) {
    contraindicatedReasons.push('Iron Dextran (trivalent Fe3+ collapses zeta potential)');
  }
  if (input.albuminIncluded) {
    contraindicatedReasons.push('Albumin (destabilizes emulsion & plugs filter)');
  }
  if (ile && ile.tnaAllowed === false) {
    contraindicatedReasons.push(`${ile.name} is Y-site/separate infusion ONLY`);
  }

  if (contraindicatedReasons.length > 0) {
    return {
      status: 'INCOMPATIBLE',
      divalentCationsMeqPerL,
      finalAaPercent: input.finalAaPercent,
      finalDextrosePercent: input.finalDextrosePercent,
      finalLipidPercent: input.finalLipidPercent,
      contraindicatedReasons,
      validatedBrandRuleApplied: ile?.name ?? input.ileProductId,
      rationale: `Hard contraindication to 3-in-1 TNA: ${contraindicatedReasons.join('; ')}. Convert to 2-in-1 + separate ILE.`,
    };
  }

  if (divalentCationsMeqPerL >= 20) {
    return {
      status: 'INCOMPATIBLE',
      divalentCationsMeqPerL,
      finalAaPercent: input.finalAaPercent,
      finalDextrosePercent: input.finalDextrosePercent,
      finalLipidPercent: input.finalLipidPercent,
      contraindicatedReasons: [],
      validatedBrandRuleApplied: ile?.name ?? input.ileProductId,
      rationale: `Divalent cations [Ca + Mg] = ${divalentCationsMeqPerL.toFixed(1)} mEq/L >= 20 mEq/L critical emulsion cracking ceiling.`,
    };
  }

  // Resolve manufacturer-validated %w/v bounds
  let ruleName = 'ASPEN Standard Floor (AA >=4%, Dex >=10%, Lipid >=2%)';
  let aaBounds: [number, number] = [4.0, 10.0];
  let dexBounds: [number, number] = [10.0, 35.0];
  let lipidBounds: [number, number] = [2.0, 6.0];

  if (ile?.tnaValidatedBoundsPercent) {
    const bounds = ile.tnaValidatedBoundsPercent;
    if (ile.id === 'smoflipid-20') {
      if (input.aaStockId === 'clinisol-15' && bounds.clinisol15) {
        aaBounds = bounds.clinisol15.aa;
        dexBounds = bounds.clinisol15.dextrose;
        lipidBounds = bounds.clinisol15.lipid;
        ruleName = 'SMOFlipid 20% + Clinisol 15% Validated Bounds';
      } else if (input.aaStockId === 'travasol-10' && bounds.travasol10) {
        aaBounds = bounds.travasol10.aa;
        dexBounds = bounds.travasol10.dextrose;
        lipidBounds = bounds.travasol10.lipid;
        ruleName = 'SMOFlipid 20% + Travasol 10% Validated Bounds';
      } else if (bounds.plenamine15OrProsol20) {
        aaBounds = bounds.plenamine15OrProsol20.aa;
        dexBounds = bounds.plenamine15OrProsol20.dextrose;
        lipidBounds = bounds.plenamine15OrProsol20.lipid;
        ruleName = 'SMOFlipid 20% + Plenamine 15% / ProSol 20% Validated Bounds';
      }
    } else if (ile.id === 'clinolipid-20') {
      if (input.aaStockId === 'travasol-10' && bounds.travasol10) {
        aaBounds = bounds.travasol10.aa;
        dexBounds = bounds.travasol10.dextrose;
        lipidBounds = bounds.travasol10.lipid;
        ruleName = 'Clinolipid 20% + Travasol 10% Validated Bounds';
      } else if (input.aaStockId === 'clinisol-15' && bounds.clinisol15) {
        aaBounds = bounds.clinisol15.aa;
        dexBounds = bounds.clinisol15.dextrose;
        lipidBounds = bounds.clinisol15.lipid;
        ruleName = 'Clinolipid 20% + Clinisol 15% Validated Bounds';
      } else if (bounds.prosol20) {
        aaBounds = bounds.prosol20.aa;
        dexBounds = bounds.prosol20.dextrose;
        lipidBounds = bounds.prosol20.lipid;
        ruleName = 'Clinolipid 20% + ProSol 20% Validated Bounds';
      }
    } else if (bounds.aspenStandardFloor) {
      aaBounds = bounds.aspenStandardFloor.aa;
      dexBounds = bounds.aspenStandardFloor.dextrose;
      lipidBounds = bounds.aspenStandardFloor.lipid;
    }
  }

  const outOfRange: string[] = [];
  if (input.finalAaPercent < aaBounds[0] || input.finalAaPercent > aaBounds[1]) {
    outOfRange.push(
      `AA ${input.finalAaPercent.toFixed(2)}% outside [${aaBounds[0]}, ${aaBounds[1]}]%`,
    );
  }
  if (
    input.finalDextrosePercent < dexBounds[0] ||
    input.finalDextrosePercent > dexBounds[1]
  ) {
    outOfRange.push(
      `Dex ${input.finalDextrosePercent.toFixed(2)}% outside [${dexBounds[0]}, ${dexBounds[1]}]%`,
    );
  }
  if (input.finalLipidPercent < lipidBounds[0] || input.finalLipidPercent > lipidBounds[1]) {
    outOfRange.push(
      `Lipid ${input.finalLipidPercent.toFixed(2)}% outside [${lipidBounds[0]}, ${lipidBounds[1]}]%`,
    );
  }

  if (outOfRange.length > 0) {
    return {
      status: 'INCOMPATIBLE',
      divalentCationsMeqPerL,
      finalAaPercent: input.finalAaPercent,
      finalDextrosePercent: input.finalDextrosePercent,
      finalLipidPercent: input.finalLipidPercent,
      contraindicatedReasons: [],
      validatedBrandRuleApplied: ruleName,
      rationale: `TNA macronutrient concentration outside ${ruleName}: ${outOfRange.join('; ')}.`,
    };
  }

  if (divalentCationsMeqPerL >= 16) {
    return {
      status: 'CAUTION',
      divalentCationsMeqPerL,
      finalAaPercent: input.finalAaPercent,
      finalDextrosePercent: input.finalDextrosePercent,
      finalLipidPercent: input.finalLipidPercent,
      contraindicatedReasons: [],
      validatedBrandRuleApplied: ruleName,
      rationale: `Divalent cations [Ca + Mg] = ${divalentCationsMeqPerL.toFixed(1)} mEq/L in 16-20 mEq/L caution zone.`,
    };
  }

  return {
    status: 'COMPATIBLE',
    divalentCationsMeqPerL,
    finalAaPercent: input.finalAaPercent,
    finalDextrosePercent: input.finalDextrosePercent,
    finalLipidPercent: input.finalLipidPercent,
    contraindicatedReasons: [],
    validatedBrandRuleApplied: ruleName,
    rationale: `Passes ${ruleName} and divalent cation limit (${divalentCationsMeqPerL.toFixed(1)} < 20 mEq/L).`,
  };
}
