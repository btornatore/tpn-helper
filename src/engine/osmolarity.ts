import { getBaseStockById } from '../data/baseStocksCatalog';
import { getIleById } from '../data/ileCatalog';

export interface StockOsmolarityInput {
  aaStockId: string;
  aaStockVolumeMl: number;
  dextroseStockId: string;
  dextroseStockVolumeMl: number;
  ileProductId?: string;
  ileInBagVolumeMl: number;
  totalElectrolyteOsmolarityMOsm: number;
  finalBagVolumeMl: number;
}

/**
 * Exact USP Stock-Volume Osmolarity (mOsm/L).
 * Sums (V_i,mL * mOsmPerMl_i) / V_bag,L.
 * Source: ASPEN Clinical Spec Section 7.1; DailyMed Stock PIs.
 */
export function calculateStockOsmolarity(input: StockOsmolarityInput): number {
  const volumeL = input.finalBagVolumeMl / 1000;
  if (volumeL <= 0) {
    return 0;
  }

  const aaStock = getBaseStockById(input.aaStockId);
  const dexStock = getBaseStockById(input.dextroseStockId);
  const ile = input.ileProductId ? getIleById(input.ileProductId) : undefined;

  const aaMOsm = input.aaStockVolumeMl * (aaStock?.osmolarityMOsmPerMl ?? 0);
  const dexMOsm = input.dextroseStockVolumeMl * (dexStock?.osmolarityMOsmPerMl ?? 0);
  const ileMOsm =
    ile && input.ileInBagVolumeMl > 0
      ? (input.ileInBagVolumeMl / 1000) * ile.osmolarityMOsmPerL
      : 0;

  return (aaMOsm + dexMOsm + ileMOsm + input.totalElectrolyteOsmolarityMOsm) / volumeL;
}

export interface EmpiricalOsmolarityInput {
  aminoAcidsGrams: number;
  dextroseHydrousGrams: number;
  lipidInBagGrams: number;
  sodiumMeq: number;
  potassiumMeq: number;
  calciumMeq: number;
  magnesiumMeq: number;
  finalBagVolumeMl: number;
}

/**
 * ASPEN Empirical Bedside Osmolarity Check Formula (mOsm/L).
 * [(10 * AA_g) + (5 * Dex_g) + (1.35 * Lipid_in_bag_g) + 2 * (Na + K + Ca + Mg)] / V_bag,L.
 * Source: ASPEN PN Dosing 1-Sheet (2020); ASPEN Skills Lab 1.0 Vascular Access.
 */
export function calculateEmpiricalOsmolarity(input: EmpiricalOsmolarityInput): number {
  const volumeL = input.finalBagVolumeMl / 1000;
  if (volumeL <= 0) {
    return 0;
  }
  const cationMOsm =
    2 * (input.sodiumMeq + input.potassiumMeq + input.calciumMeq + input.magnesiumMeq);
  const totalMOsm =
    10 * input.aminoAcidsGrams +
    5 * input.dextroseHydrousGrams +
    1.35 * input.lipidInBagGrams +
    cationMOsm;
  return totalMOsm / volumeL;
}

/**
 * Flow-rate-weighted effective osmolarity at a Y-site (2-in-1 + separate ILE).
 */
export function calculateYSiteEffectiveOsmolarity(
  aqueousOsmolarityMOsmPerL: number,
  aqueousRateMlHr: number,
  ileOsmolarityMOsmPerL: number,
  ileRateMlHr: number,
): number {
  const totalRate = aqueousRateMlHr + ileRateMlHr;
  if (totalRate <= 0) {
    return aqueousOsmolarityMOsmPerL;
  }
  return (
    (aqueousOsmolarityMOsmPerL * aqueousRateMlHr + ileOsmolarityMOsmPerL * ileRateMlHr) /
    totalRate
  );
}

/**
 * Osmolarity delivery rate (mOsm/hr) for peripheral vein tolerance check (< 100 mOsm/hr).
 */
export function calculateOsmolarityDeliveryRateMOsmHr(
  osmolarityMOsmPerL: number,
  infusionRateMlHr: number,
): number {
  return (osmolarityMOsmPerL / 1000) * infusionRateMlHr;
}
