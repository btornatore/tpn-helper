import { getBaseStockById, getElectrolyteConcentrateById } from '../data/baseStocksCatalog';
import { HCO3_CL_ACETATE_BRACKETS } from '../data/dosingGuidelines';
import type { Hco3ClAcetateBracket } from '../types/formulary';
import type {
  ElectrolyteSaltBreakdown,
  ElectrolyteTargets,
  PatientLabs,
} from '../types/pn';

export interface AnionGapResult {
  rawAnionGap: number | null;
  correctedAnionGap: number | null;
  isElevatedAnionGap: boolean;
}

/**
 * Serum Anion Gap & Albumin-Corrected Anion Gap.
 * AG = Na - (Cl + HCO3); AG_corr = AG + 2.5 * (4.0 - Albumin).
 * Elevated if > 12 mEq/L (acute lactic/ketoacidosis requires etiological treatment, not PN acetate masking).
 * Source: ASPEN Acid-Base Balance (4.0 Acid-Base Balance.pptx).
 */
export function calculateAnionGap(labs: PatientLabs): AnionGapResult {
  if (
    labs.sodiumMeqPerL === undefined ||
    labs.chlorideMeqPerL === undefined ||
    labs.bicarbonateMeqPerL === undefined
  ) {
    return {
      rawAnionGap: null,
      correctedAnionGap: null,
      isElevatedAnionGap: false,
    };
  }

  const rawAnionGap = labs.sodiumMeqPerL - (labs.chlorideMeqPerL + labs.bicarbonateMeqPerL);
  const correctedAnionGap =
    labs.albuminGPerDl !== undefined
      ? rawAnionGap + 2.5 * (4.0 - labs.albuminGPerDl)
      : null;

  const effectiveAg = correctedAnionGap ?? rawAnionGap;
  return {
    rawAnionGap,
    correctedAnionGap,
    isElevatedAnionGap: effectiveAg > 12,
  };
}

/**
 * Recommend added-salt Chloride : Acetate ratio (%) from measured serum HCO3-.
 * Source: 4.0 Acid-Base Balance.pptx Slide 9.
 */
export function getRecommendedClAcetateBracket(
  bicarbonateMeqPerL?: number,
): Hco3ClAcetateBracket {
  if (bicarbonateMeqPerL === undefined || Number.isNaN(bicarbonateMeqPerL)) {
    return HCO3_CL_ACETATE_BRACKETS[2]!; // 50:50 normal default
  }

  for (const bracket of HCO3_CL_ACETATE_BRACKETS) {
    const minOk =
      bracket.minBicarbonateMeqPerL === null ||
      bicarbonateMeqPerL >= bracket.minBicarbonateMeqPerL;
    const maxOk =
      bracket.maxBicarbonateMeqPerL === null ||
      bicarbonateMeqPerL <= bracket.maxBicarbonateMeqPerL;
    if (minOk && maxOk) {
      return bracket;
    }
  }

  return HCO3_CL_ACETATE_BRACKETS[2]!;
}

export interface ElectrolyteBalancerInput {
  targets: ElectrolyteTargets;
  aaStockId: string;
  aaStockVolumeMl: number;
  potassiumPhosphateStockId?: 'kphos-3mmol-4.4k' | 'kphos-3mmol-4.7k';
  elcysVolumeMl?: number;
}

/**
 * 5-Step Electrolyte Salt Balancing & Acid-Base Algorithm.
 * Step 1: Dose Phosphorus (mmol) first (KPhos 4.4 or 4.7 mEq K / 3 mmol P; auto-split/switch to NaPhos 4.0 mEq Na / 3 mmol P if K target is 0 or exceeded).
 * Step 2: Residual K+ split into KCl & KAcetate per Cl:Acetate ratio.
 * Step 3: Residual Na+ split into NaCl & NaAcetate per Cl:Acetate ratio.
 * Step 4: Magnesium Sulfate 50% (4.06 mEq Mg/mL).
 * Step 5: Calcium Gluconate 10% (0.465 mEq Ca/mL; NEVER Calcium Chloride).
 * Sources: ASPEN 3.0 Fluid & Electrolytes; 4.0 Acid-Base Balance; 5.0 K and Mg; FDA DailyMed PIs.
 */
export function balanceElectrolytes(
  input: ElectrolyteBalancerInput,
): ElectrolyteSaltBreakdown {
  const kPhosId = input.potassiumPhosphateStockId ?? 'kphos-3mmol-4.4k';
  const kPhosStock = getElectrolyteConcentrateById(kPhosId)!;
  const naPhosStock = getElectrolyteConcentrateById('naphos-3mmol-4na')!;
  const kClStock = getElectrolyteConcentrateById('kcl-2meq')!;
  const kAcetateStock = getElectrolyteConcentrateById('k-acetate-2meq')!;
  const naClStock = getElectrolyteConcentrateById('nacl-4meq')!;
  const naAcetateStock = getElectrolyteConcentrateById('na-acetate-2meq')!;
  const mgStock = getElectrolyteConcentrateById('mg-sulfate-50pct')!;
  const caStock = getElectrolyteConcentrateById('ca-gluconate-10pct')!;

  const phosTarget = Math.max(0, input.targets.phosphorusMmol);
  const kTarget = Math.max(0, input.targets.potassiumMeq);
  const naTarget = Math.max(0, input.targets.sodiumMeq);
  const mgTarget = Math.max(0, input.targets.magnesiumMeq);
  const caTarget = Math.max(0, input.targets.calciumMeq);

  const clPct = Math.max(0, Math.min(100, input.targets.chlorideToAcetateRatioPct));
  const clFraction = clPct / 100;

  // Step 1: Phosphorus allocation
  const kPerMmol =
    (kPhosStock.potassiumMeqPerMl ?? 4.4) / (kPhosStock.phosphorusMmolPerMl ?? 3.0);

  let kPhosPhosphateMmol = 0;
  let naPhosPhosphateMmol = 0;

  if (phosTarget > 0) {
    if (input.targets.preferSodiumPhosphate || kTarget <= 0) {
      naPhosPhosphateMmol = phosTarget;
    } else {
      const maxPhosFromK = kTarget / kPerMmol;
      if (phosTarget <= maxPhosFromK + 1e-9) {
        kPhosPhosphateMmol = phosTarget;
      } else {
        kPhosPhosphateMmol = maxPhosFromK;
        naPhosPhosphateMmol = phosTarget - kPhosPhosphateMmol;
      }
    }
  }

  const kPhosMl = kPhosPhosphateMmol / (kPhosStock.phosphorusMmolPerMl ?? 3.0);
  const kPhosPotassiumMeq = kPhosMl * (kPhosStock.potassiumMeqPerMl ?? 4.4);

  const naPhosMl = naPhosPhosphateMmol / (naPhosStock.phosphorusMmolPerMl ?? 3.0);
  const naPhosSodiumMeq = naPhosMl * (naPhosStock.sodiumMeqPerMl ?? 4.0);

  // Step 2 & 3: Residual K+ and Na+ — Minimize Distinct Salt Ingredients per Cation
  const kDiff = kTarget - kPhosPotassiumMeq;
  const kRemainingMeq = Math.max(0, kDiff);
  const unfulfilledPotassiumShortfallMeq = kDiff < -1e-6 ? Math.abs(kDiff) : 0;

  const naDiff = naTarget - naPhosSodiumMeq;
  const naRemainingMeq = Math.max(0, naDiff);
  const unfulfilledSodiumShortfallMeq = naDiff < -1e-6 ? Math.abs(naDiff) : 0;

  const totalRemMeq = naRemainingMeq + kRemainingMeq;
  const targetClMeq = totalRemMeq * clFraction;

  // Candidate 1 (NaCl-first): allocate Cl- to Na+ first, then K+
  const naCl1 = Math.min(naRemainingMeq, targetClMeq);
  const naAc1 = Math.max(0, naRemainingMeq - naCl1);
  const kCl1 = Math.max(0, targetClMeq - naCl1);
  const kAc1 = Math.max(0, kRemainingMeq - kCl1);
  const count1 = [naCl1, naAc1, kCl1, kAc1].filter((v) => v > 1e-6).length;

  // Candidate 2 (KCl-first): allocate Cl- to K+ first, then Na+
  const kCl2 = Math.min(kRemainingMeq, targetClMeq);
  const kAc2 = Math.max(0, kRemainingMeq - kCl2);
  const naCl2 = Math.max(0, targetClMeq - kCl2);
  const naAc2 = Math.max(0, naRemainingMeq - naCl2);
  const count2 = [naCl2, naAc2, kCl2, kAc2].filter((v) => v > 1e-6).length;

  const useCand2 = count2 < count1;
  const kClMeq = useCand2 ? kCl2 : kCl1;
  const kAcetateMeq = useCand2 ? kAc2 : kAc1;
  const naClMeq = useCand2 ? naCl2 : naCl1;
  const naAcetateMeq = useCand2 ? naAc2 : naAc1;

  const kClMl = kClMeq / (kClStock.potassiumMeqPerMl ?? 2.0);
  const kAcetateMl = kAcetateMeq / (kAcetateStock.potassiumMeqPerMl ?? 2.0);
  const naClMl = naClMeq / (naClStock.sodiumMeqPerMl ?? 4.0);
  const naAcetateMl = naAcetateMeq / (naAcetateStock.sodiumMeqPerMl ?? 2.0);

  const coupledCationFloorExceeded =
    unfulfilledPotassiumShortfallMeq > 1e-6 || unfulfilledSodiumShortfallMeq > 1e-6;

  // Step 4: Magnesium Sulfate 50%
  const mgSulfateMeq = mgTarget;
  const mgSulfateMl = mgSulfateMeq / (mgStock.magnesiumMeqPerMl ?? 4.06);

  // Step 5: Calcium Gluconate 10%
  const caGluconateMeq = caTarget;
  const caGluconateMl = caGluconateMeq / (caStock.calciumMeqPerMl ?? 0.465);

  // Acid-Base Totals (Added Salts + Intrinsic AA Buffer + ELCYS HCl load)
  const addedSaltChlorideMeq = kClMeq + naClMeq;
  const addedSaltAcetateMeq = kAcetateMeq + naAcetateMeq;

  const aaStock = getBaseStockById(input.aaStockId);
  const aaLiters = Math.max(0, input.aaStockVolumeMl) / 1000;
  const intrinsicAaAcetateMeq = (aaStock?.intrinsicAcetateMeqPerL ?? 0) * aaLiters;
  const intrinsicAaChlorideMeq = (aaStock?.intrinsicChlorideMeqPerL ?? 0) * aaLiters;
  const elcysChlorideAcidLoadMeq = Math.max(0, input.elcysVolumeMl ?? 0) * 0.285;

  const totalAcetateMeq = addedSaltAcetateMeq + intrinsicAaAcetateMeq;
  const totalChlorideMeq =
    addedSaltChlorideMeq + intrinsicAaChlorideMeq + elcysChlorideAcidLoadMeq;

  const totalElectrolyteVolumeMl =
    kPhosMl + naPhosMl + kClMl + kAcetateMl + naClMl + naAcetateMl + mgSulfateMl + caGluconateMl;

  const totalElectrolyteOsmolarityMOsm =
    kPhosMl * kPhosStock.osmolarityMOsmPerMl +
    naPhosMl * naPhosStock.osmolarityMOsmPerMl +
    kClMl * kClStock.osmolarityMOsmPerMl +
    kAcetateMl * kAcetateStock.osmolarityMOsmPerMl +
    naClMl * naClStock.osmolarityMOsmPerMl +
    naAcetateMl * naAcetateStock.osmolarityMOsmPerMl +
    mgSulfateMl * mgStock.osmolarityMOsmPerMl +
    caGluconateMl * caStock.osmolarityMOsmPerMl;

  const distinctSaltCount = [
    kPhosPhosphateMmol,
    naPhosPhosphateMmol,
    kClMeq,
    kAcetateMeq,
    naClMeq,
    naAcetateMeq,
    mgSulfateMeq,
    caGluconateMeq,
  ].filter((v) => v > 1e-6).length;

  return {
    kPhosMl,
    kPhosPhosphateMmol,
    kPhosPotassiumMeq,
    naPhosMl,
    naPhosPhosphateMmol,
    naPhosSodiumMeq,
    kClMl,
    kClMeq,
    kAcetateMl,
    kAcetateMeq,
    naClMl,
    naClMeq,
    naAcetateMl,
    naAcetateMeq,
    mgSulfateMl,
    mgSulfateMeq,
    caGluconateMl,
    caGluconateMeq,
    addedSaltChlorideMeq,
    addedSaltAcetateMeq,
    intrinsicAaAcetateMeq,
    intrinsicAaChlorideMeq,
    elcysChlorideAcidLoadMeq,
    totalAcetateMeq,
    totalChlorideMeq,
    totalElectrolyteVolumeMl,
    totalElectrolyteOsmolarityMOsm,
    unfulfilledSodiumShortfallMeq,
    unfulfilledPotassiumShortfallMeq,
    coupledCationFloorExceeded,
    distinctSaltCount,
  };
}

export function formatElectrolyteSaltSummaryMeqPrimary(
  s: ElectrolyteSaltBreakdown,
): string {
  const parts: string[] = [];
  if (s.kPhosPhosphateMmol > 1e-6) {
    parts.push(
      `KPhos ${s.kPhosPhosphateMmol.toFixed(1)} mmol P / ${s.kPhosPotassiumMeq.toFixed(1)} mEq K (${s.kPhosMl.toFixed(2)} mL)`,
    );
  }
  if (s.naPhosPhosphateMmol > 1e-6) {
    parts.push(
      `NaPhos ${s.naPhosPhosphateMmol.toFixed(1)} mmol P / ${s.naPhosSodiumMeq.toFixed(1)} mEq Na (${s.naPhosMl.toFixed(2)} mL)`,
    );
  }
  if (s.kClMeq > 1e-6) {
    parts.push(`KCl ${s.kClMeq.toFixed(1)} mEq (${s.kClMl.toFixed(2)} mL)`);
  }
  if (s.kAcetateMeq > 1e-6) {
    parts.push(`KAc ${s.kAcetateMeq.toFixed(1)} mEq (${s.kAcetateMl.toFixed(2)} mL)`);
  }
  if (s.naClMeq > 1e-6) {
    parts.push(`NaCl ${s.naClMeq.toFixed(1)} mEq (${s.naClMl.toFixed(2)} mL)`);
  }
  if (s.naAcetateMeq > 1e-6) {
    parts.push(`NaAc ${s.naAcetateMeq.toFixed(1)} mEq (${s.naAcetateMl.toFixed(2)} mL)`);
  }
  if (s.mgSulfateMeq > 1e-6) {
    parts.push(`MgSO4 ${s.mgSulfateMeq.toFixed(1)} mEq (${s.mgSulfateMl.toFixed(2)} mL)`);
  }
  if (s.caGluconateMeq > 1e-6) {
    parts.push(`CaGluc ${s.caGluconateMeq.toFixed(1)} mEq (${s.caGluconateMl.toFixed(2)} mL)`);
  }
  return parts.length > 0 ? parts.join(' | ') : 'None';
}
