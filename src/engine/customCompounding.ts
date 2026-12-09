import { getBaseStockById } from '../data/baseStocksCatalog';
import { getIleById } from '../data/ileCatalog';
import { getTraceElementById } from '../data/micronutrientCatalog';
import type {
  AdditiveOrders,
  CompoundingVolumesResult,
  ElectrolyteSaltBreakdown,
  ElectrolyteTargets,
  MacroTargets,
  PnDeliveryModality,
  TraceElementOrderItem,
} from '../types/pn';
import { calculateGir24h } from './dosingTargets';
import { balanceElectrolytes } from './electrolyteBalancer';
import { calculateEmpiricalOsmolarity, calculateStockOsmolarity } from './osmolarity';

export interface AdditiveVolumesBreakdown {
  multivitaminMl: number;
  traceElementMl: number;
  extraZincMl: number;
  extraSeleniumMl: number;
  regularInsulinMl: number;
  famotidineMl: number;
  thiamineMl: number;
  folicAcidMl: number;
  phytonadioneMl: number;
  elcysMl: number;
  levocarnitineMl: number;
  heparinMl: number;
  totalAdditivesMl: number;
}

export interface AdditiveConcentrationOptions {
  zincStrengthMcgPerMl?: number;
  seleniumStrengthMcgPerMl?: number;
  phytonadioneStrengthMgPerMl?: number;
}

const SINGLE_TRACE_STANDARD_STRENGTH: Record<
  string,
  { unit: string; perMl: number }
> = {
  'zinc-sulfate': { unit: 'mg', perMl: 5 },
  'selenious-acid': { unit: 'mcg', perMl: 60 },
  'cupric-chloride': { unit: 'mcg', perMl: 400 },
  'manganese-chloride': { unit: 'mcg', perMl: 100 },
  'chromic-chloride': { unit: 'mcg', perMl: 4 },
};

export function getEffectiveTraceElementOrders(
  additives: Pick<
    AdditiveOrders,
    'traceElementId' | 'traceElementVolumeMl' | 'traceElementOrders'
  >,
): TraceElementOrderItem[] {
  if (additives.traceElementOrders !== undefined) {
    const seen = new Set<string>();
    const normalized: TraceElementOrderItem[] = [];
    for (const item of additives.traceElementOrders) {
      if (!item || !item.productId || item.productId === 'none' || seen.has(item.productId)) {
        continue;
      }
      if (!getTraceElementById(item.productId)) {
        continue;
      }
      seen.add(item.productId);
      normalized.push({
        productId: item.productId,
        doseMl: Math.max(0, Number.isFinite(item.doseMl) ? item.doseMl : 0),
      });
    }
    return normalized;
  }

  if (additives.traceElementId && additives.traceElementId !== 'none') {
    return [
      {
        productId: additives.traceElementId,
        doseMl: Math.max(0, additives.traceElementVolumeMl),
      },
    ];
  }
  return [];
}

export function hasMultipleMultiTraceBases(
  orders: readonly TraceElementOrderItem[],
): boolean {
  let multiTraceCount = 0;
  for (const item of orders) {
    if (item.doseMl <= 0) continue;
    const product = getTraceElementById(item.productId);
    if (product?.type === 'multi_trace') {
      multiTraceCount += 1;
      if (multiTraceCount > 1) return true;
    }
  }
  return false;
}

export function formatTraceElementOrderLabel(item: TraceElementOrderItem): string {
  const product = getTraceElementById(item.productId);
  const baseName = product?.name.split(' (')[0] ?? item.productId;
  const std = SINGLE_TRACE_STANDARD_STRENGTH[item.productId];
  if (std) {
    const elemental = item.doseMl * std.perMl;
    const doseStr = std.unit === 'mg' ? elemental.toFixed(1) : Math.round(elemental).toString();
    return `${baseName} ${doseStr} ${std.unit} (${item.doseMl.toFixed(1)} mL)`;
  }
  return `${baseName} (${item.doseMl.toFixed(1)} mL)`;
}

/**
 * Exact additive volume calculations (mL) from US FDA DailyMed stock concentrations.
 */
export function calculateAdditiveVolumes(
  additives: AdditiveOrders,
  aminoAcidsGrams: number,
  totalBagVolumeMl: number,
  options: AdditiveConcentrationOptions = {},
): AdditiveVolumesBreakdown {
  const multivitaminMl = Math.max(0, additives.multivitaminVolumeMl);
  const traceOrders = getEffectiveTraceElementOrders(additives);
  const traceElementMl = traceOrders.reduce((sum, item) => sum + Math.max(0, item.doseMl), 0);
  const znStrengthMgPerMl = (options.zincStrengthMcgPerMl ?? 5000) / 1000;
  const extraZincMl = Math.max(0, additives.extraZincMg) / znStrengthMgPerMl;
  const seStrengthMcgPerMl = options.seleniumStrengthMcgPerMl ?? 60;
  const extraSeleniumMl = Math.max(0, additives.extraSeleniumMcg) / seStrengthMcgPerMl;
  const regularInsulinMl = Math.max(0, additives.regularInsulinUnits) / 100;
  const famotidineMl = Math.max(0, additives.famotidineMg) / 10;
  const thiamineMl = Math.max(0, additives.thiamineMg) / 100;
  const folicAcidMl = Math.max(0, additives.folicAcidMg) / 5;
  const phytonadioneStrength = options.phytonadioneStrengthMgPerMl ?? 10;
  const phytonadioneMl = Math.max(0, additives.phytonadioneMg) / phytonadioneStrength;
  const elcysMl =
    (Math.max(0, additives.lCysteineHclMgPerGramAa) * Math.max(0, aminoAcidsGrams)) / 50;
  const levocarnitineMl = Math.max(0, additives.levocarnitineMg) / 200;
  const heparinMl =
    (Math.max(0, additives.heparinUnitsPerMlBag) * Math.max(0, totalBagVolumeMl)) / 100;

  const totalAdditivesMl =
    multivitaminMl +
    traceElementMl +
    extraZincMl +
    extraSeleniumMl +
    regularInsulinMl +
    famotidineMl +
    thiamineMl +
    folicAcidMl +
    phytonadioneMl +
    elcysMl +
    levocarnitineMl +
    heparinMl;

  return {
    multivitaminMl,
    traceElementMl,
    extraZincMl,
    extraSeleniumMl,
    regularInsulinMl,
    famotidineMl,
    thiamineMl,
    folicAcidMl,
    phytonadioneMl,
    elcysMl,
    levocarnitineMl,
    heparinMl,
    totalAdditivesMl,
  };
}

export interface CustomCompoundingInput {
  modality: Extract<PnDeliveryModality, 'custom_2in1' | 'custom_3in1_tna'>;
  aaStockId: string;
  dextroseStockId: string;
  ileProductId?: string;
  potassiumPhosphateStockId?: 'kphos-3mmol-4.4k' | 'kphos-3mmol-4.7k';
  macros: MacroTargets;
  electrolytes: ElectrolyteTargets;
  additives: AdditiveOrders;
  weightKg: number;
  infusionDurationHours: number;
  ileSeparateInfusionHours?: number;
  additiveOptions?: AdditiveConcentrationOptions;
}

export interface CustomCompoundingResult {
  volumes: CompoundingVolumesResult;
  electrolyteBreakdown: ElectrolyteSaltBreakdown;
  additiveBreakdown: AdditiveVolumesBreakdown;
  kcalFromAminoAcids: number;
  kcalFromDextrose: number;
  kcalFromLipid: number;
  totalKcal: number;
  gir24hMgKgMin: number;
  stockOsmolarityMOsmPerL: number;
  empiricalOsmolarityMOsmPerL: number;
  bagInfusionRateMlHr: number;
  ileSeparateRateMlHr: number;
  ileSeparateRateGKgHr: number;
  ileSeparateContainersPerDay: number;
  ileOrganicPhosphateMmolDay: number;
}

/**
 * Custom Compounded PN (2-in-1 and 3-in-1 TNA) Stock Volume, SWFI, Energy & Osmolarity Engine.
 * Sources: ASPEN PN Dosing 1-Sheet (2020); FDA DailyMed Base Stock & ILE PIs.
 */
export function calculateCustomCompounding(
  input: CustomCompoundingInput,
): CustomCompoundingResult {
  const aaStock = getBaseStockById(input.aaStockId);
  if (!aaStock || aaStock.gramsPerMl <= 0) {
    throw new Error(`Invalid amino acid stock ID: ${input.aaStockId}`);
  }
  const dexStock = getBaseStockById(input.dextroseStockId);
  if (!dexStock || dexStock.gramsPerMl <= 0) {
    throw new Error(`Invalid dextrose stock ID: ${input.dextroseStockId}`);
  }

  const ile = input.ileProductId ? getIleById(input.ileProductId) : undefined;
  const isTna = input.modality === 'custom_3in1_tna';

  const aaStockVolumeMl = Math.max(0, input.macros.aminoAcidsGrams) / aaStock.gramsPerMl;
  const dextroseStockVolumeMl =
    Math.max(0, input.macros.dextroseHydrousGrams) / dexStock.gramsPerMl;

  const totalIleVolumeMl =
    ile && ile.lipidGramsPerMl > 0
      ? Math.max(0, input.macros.lipidGrams) / ile.lipidGramsPerMl
      : 0;
  const ileInBagVolumeMl = isTna ? totalIleVolumeMl : 0;
  const ileSeparateVolumeMl = isTna ? 0 : totalIleVolumeMl;

  const additiveBreakdown = calculateAdditiveVolumes(
    input.additives,
    input.macros.aminoAcidsGrams,
    input.macros.totalVolumeMl,
    input.additiveOptions,
  );

  const electrolyteBreakdown = balanceElectrolytes({
    targets: input.electrolytes,
    aaStockId: input.aaStockId,
    aaStockVolumeMl,
    potassiumPhosphateStockId: input.potassiumPhosphateStockId,
    elcysVolumeMl: additiveBreakdown.elcysMl,
  });

  const electrolyteAndAdditiveVolumeMl =
    electrolyteBreakdown.totalElectrolyteVolumeMl + additiveBreakdown.totalAdditivesMl;

  const totalSolutesVolumeMl =
    aaStockVolumeMl +
    dextroseStockVolumeMl +
    ileInBagVolumeMl +
    electrolyteAndAdditiveVolumeMl;

  const targetVol = Math.max(0, input.macros.totalVolumeMl);
  const volumeExceededBySolutes = totalSolutesVolumeMl > targetVol + 1e-6;
  const swfiVolumeMl = Math.max(0, targetVol - totalSolutesVolumeMl);
  const minimumAchievableVolumeMl = Math.ceil(totalSolutesVolumeMl);
  const finalBagVolumeMl = targetVol;

  const finalAaPercent =
    finalBagVolumeMl > 0 ? (input.macros.aminoAcidsGrams / finalBagVolumeMl) * 100 : 0;
  const finalDextrosePercent =
    finalBagVolumeMl > 0 ? (input.macros.dextroseHydrousGrams / finalBagVolumeMl) * 100 : 0;
  const finalLipidPercent =
    finalBagVolumeMl > 0 && isTna ? (input.macros.lipidGrams / finalBagVolumeMl) * 100 : 0;

  const kcalFromAminoAcids = input.macros.aminoAcidsGrams * 4.0;
  const kcalFromDextrose = input.macros.dextroseHydrousGrams * 3.4;
  const kcalFromLipid = ile ? totalIleVolumeMl * ile.kcalPerMl : 0;
  const totalKcal = kcalFromAminoAcids + kcalFromDextrose + kcalFromLipid;

  const stockOsmolarityMOsmPerL = calculateStockOsmolarity({
    aaStockId: input.aaStockId,
    aaStockVolumeMl,
    dextroseStockId: input.dextroseStockId,
    dextroseStockVolumeMl,
    ileProductId: input.ileProductId,
    ileInBagVolumeMl,
    totalElectrolyteOsmolarityMOsm: electrolyteBreakdown.totalElectrolyteOsmolarityMOsm,
    finalBagVolumeMl,
  });

  const empiricalOsmolarityMOsmPerL = calculateEmpiricalOsmolarity({
    aminoAcidsGrams: input.macros.aminoAcidsGrams,
    dextroseHydrousGrams: input.macros.dextroseHydrousGrams,
    lipidInBagGrams: isTna ? input.macros.lipidGrams : 0,
    sodiumMeq: input.electrolytes.sodiumMeq,
    potassiumMeq: input.electrolytes.potassiumMeq,
    calciumMeq: input.electrolytes.calciumMeq,
    magnesiumMeq: input.electrolytes.magnesiumMeq,
    finalBagVolumeMl,
  });

  const durationHours = Math.max(1, input.infusionDurationHours);
  const bagInfusionRateMlHr = finalBagVolumeMl / durationHours;

  const ileSepHours = Math.max(1, input.ileSeparateInfusionHours ?? 12);
  const ileSeparateRateMlHr =
    ileSeparateVolumeMl > 0 ? ileSeparateVolumeMl / ileSepHours : 0;
  const ileSeparateRateGKgHr =
    ileSeparateVolumeMl > 0 && input.weightKg > 0
      ? input.macros.lipidGrams / ileSepHours / input.weightKg
      : 0;
  const ileSeparateContainersPerDay =
    ileSeparateVolumeMl > 0 ? Math.ceil(ileSepHours / 12) : 0;
  const ileOrganicPhosphateMmolDay = ile
    ? (totalIleVolumeMl / 1000) * ile.intrinsicPhosphateMmolPerL
    : 0;

  return {
    volumes: {
      aaStockVolumeMl,
      dextroseStockVolumeMl,
      ileInBagVolumeMl,
      ileSeparateVolumeMl,
      electrolyteAndAdditiveVolumeMl,
      totalSolutesVolumeMl,
      swfiVolumeMl,
      finalBagVolumeMl,
      volumeExceededBySolutes,
      minimumAchievableVolumeMl,
      finalAaPercent,
      finalDextrosePercent,
      finalLipidPercent,
    },
    electrolyteBreakdown,
    additiveBreakdown,
    kcalFromAminoAcids,
    kcalFromDextrose,
    kcalFromLipid,
    totalKcal,
    gir24hMgKgMin: calculateGir24h(input.macros.dextroseHydrousGrams, input.weightKg),
    stockOsmolarityMOsmPerL,
    empiricalOsmolarityMOsmPerL,
    bagInfusionRateMlHr,
    ileSeparateRateMlHr,
    ileSeparateRateGKgHr,
    ileSeparateContainersPerDay,
    ileOrganicPhosphateMmolDay,
  };
}
