import { getIleById } from '../data/ileCatalog';
import { getMcb2ById, getMcb3ById } from '../data/mcbCatalog';
import type { McbSizingMethod } from '../types/pn';
import { calculateGir24h } from './dosingTargets';

export interface Mcb2ChamberCalculationInput {
  mcbProductId: string;
  sizingMethod: McbSizingMethod;
  targetValue: number;
  weightKg: number;
  infusionDurationHours: number;
  ileProductId?: string;
  ileVolumeMlDay?: number;
  ileInfusionDurationHours?: number;
  concomitantKcalDay?: number;
  preferredContainerMl?: 1000 | 2000;
}

export interface Mcb2ChamberResult {
  productId: string;
  productName: string;
  hasElectrolytes: boolean;
  requiredVolumeMl: number;
  containerVolumeMl: number;
  containersNeeded: number;
  wasteVolumeMl: number;
  infusionRateMlHr: number;
  infusionRateMlKgHr: number;
  maxInfusionRateAdultMlKgHr: number;
  exceedsMaxInfusionRate: boolean;
  aminoAcidsGrams: number;
  dextroseHydrousGrams: number;
  kcalFromAminoAcids: number;
  kcalFromDextrose: number;
  mcbTotalKcal: number;
  ileVolumeMlDay: number;
  ileLipidGrams: number;
  ileKcal: number;
  ileInfusionRateMlHr: number;
  ileRateGKgHr: number;
  ileContainersPerDay: number;
  ileOrganicPhosphateMmol: number;
  totalRegimenKcal: number;
  gir24hMgKgMin: number;
  sodiumMeq: number;
  potassiumMeq: number;
  magnesiumMeq: number;
  calciumMeq: number;
  phosphateMmol: number;
  acetateMeq: number;
  chlorideMeq: number;
  osmolarityMOsmPerL: number;
  osmolarityDeliveryRateMOsmHr: number;
}

/**
 * 2-Chamber Multi-Chamber Bag (Clinimix / Clinimix E) Sizing Calculator.
 * Supports Energy-, Protein-, Dextrose-, and Volume-driven sizing.
 * Sources: Baxter Clinimix / Clinimix E PIs (DailyMed); Clinimix calculation sheet (audited).
 */
export function calculateMcb2Chamber(input: Mcb2ChamberCalculationInput): Mcb2ChamberResult {
  const product = getMcb2ById(input.mcbProductId);
  if (!product) {
    throw new Error(`Unknown 2-chamber MCB product ID: ${input.mcbProductId}`);
  }

  const ile = input.ileProductId ? getIleById(input.ileProductId) : undefined;
  const ileVolumeMlDay = Math.max(0, input.ileVolumeMlDay ?? 0);
  const ileKcal = ile ? ileVolumeMlDay * ile.kcalPerMl : 0;
  const ileLipidGrams = ile ? ileVolumeMlDay * ile.lipidGramsPerMl : 0;
  const ileOrganicPhosphateMmol = ile
    ? (ileVolumeMlDay / 1000) * ile.intrinsicPhosphateMmolPerL
    : 0;
  const concomitantKcal = Math.max(0, input.concomitantKcalDay ?? 0);

  let requiredVolumeMl = 0;
  switch (input.sizingMethod) {
    case 'energy': {
      const mcbKcalNeeded = Math.max(0, input.targetValue - ileKcal - concomitantKcal);
      requiredVolumeMl = (mcbKcalNeeded / product.perLiter.totalKcal) * 1000;
      break;
    }
    case 'protein': {
      requiredVolumeMl = (Math.max(0, input.targetValue) / product.perLiter.aminoAcidsGrams) * 1000;
      break;
    }
    case 'dextrose': {
      requiredVolumeMl =
        (Math.max(0, input.targetValue) / product.perLiter.dextroseHydrousGrams) * 1000;
      break;
    }
    case 'volume':
    default: {
      requiredVolumeMl = Math.max(0, input.targetValue);
      break;
    }
  }

  const availableSizes = product.containers.map((c) => c.volumeMl).sort((a, b) => a - b);
  const defaultContainer =
    input.preferredContainerMl && availableSizes.includes(input.preferredContainerMl)
      ? input.preferredContainerMl
      : requiredVolumeMl <= 1000 && availableSizes.includes(1000)
        ? 1000
        : (availableSizes[availableSizes.length - 1] ?? 2000);

  const containersNeeded =
    requiredVolumeMl > 0 ? Math.ceil(requiredVolumeMl / defaultContainer) : 0;
  const wasteVolumeMl = Math.max(0, containersNeeded * defaultContainer - requiredVolumeMl);

  const durationHours = Math.max(1, input.infusionDurationHours);
  const infusionRateMlHr = requiredVolumeMl / durationHours;
  const infusionRateMlKgHr = input.weightKg > 0 ? infusionRateMlHr / input.weightKg : 0;
  const exceedsMaxInfusionRate = infusionRateMlKgHr > product.maxInfusionRateAdultMlKgHr;

  const liters = requiredVolumeMl / 1000;
  const aminoAcidsGrams = product.perLiter.aminoAcidsGrams * liters;
  const dextroseHydrousGrams = product.perLiter.dextroseHydrousGrams * liters;
  const kcalFromAminoAcids = product.perLiter.kcalFromAminoAcids * liters;
  const kcalFromDextrose = product.perLiter.kcalFromDextrose * liters;
  const mcbTotalKcal = product.perLiter.totalKcal * liters;

  const ileHours = Math.max(1, input.ileInfusionDurationHours ?? 12);
  const ileInfusionRateMlHr = ileVolumeMlDay > 0 ? ileVolumeMlDay / ileHours : 0;
  const ileRateGKgHr =
    ileVolumeMlDay > 0 && input.weightKg > 0 ? ileLipidGrams / ileHours / input.weightKg : 0;
  const ileContainersPerDay = ileVolumeMlDay > 0 ? Math.ceil(ileHours / 12) : 0;

  return {
    productId: product.id,
    productName: product.name,
    hasElectrolytes: product.hasElectrolytes,
    requiredVolumeMl,
    containerVolumeMl: defaultContainer,
    containersNeeded,
    wasteVolumeMl,
    infusionRateMlHr,
    infusionRateMlKgHr,
    maxInfusionRateAdultMlKgHr: product.maxInfusionRateAdultMlKgHr,
    exceedsMaxInfusionRate,
    aminoAcidsGrams,
    dextroseHydrousGrams,
    kcalFromAminoAcids,
    kcalFromDextrose,
    mcbTotalKcal,
    ileVolumeMlDay,
    ileLipidGrams,
    ileKcal,
    ileInfusionRateMlHr,
    ileRateGKgHr,
    ileContainersPerDay,
    ileOrganicPhosphateMmol,
    totalRegimenKcal: mcbTotalKcal + ileKcal,
    gir24hMgKgMin: calculateGir24h(dextroseHydrousGrams, input.weightKg),
    sodiumMeq: product.perLiter.sodiumMeq * liters,
    potassiumMeq: product.perLiter.potassiumMeq * liters,
    magnesiumMeq: product.perLiter.magnesiumMeq * liters,
    calciumMeq: product.perLiter.calciumMeq * liters,
    phosphateMmol: product.perLiter.phosphateMmol * liters,
    acetateMeq: product.perLiter.acetateMeq * liters,
    chlorideMeq: product.perLiter.chlorideMeq * liters,
    osmolarityMOsmPerL: product.perLiter.osmolarityMOsm,
    osmolarityDeliveryRateMOsmHr: (product.perLiter.osmolarityMOsm / 1000) * infusionRateMlHr,
  };
}

export interface Mcb3ChamberCalculationInput {
  mcbProductId: string;
  bagVolumeMl: number;
  infusedVolumeMl?: number;
  weightKg: number;
  infusionDurationHours: number;
}

export interface Mcb3ChamberResult {
  productId: string;
  productName: string;
  hasElectrolytes: boolean;
  bagVolumeMl: number;
  infusedVolumeMl: number;
  wasteVolumeMl: number;
  infusionRateMlHr: number;
  infusionRateMlKgHr: number;
  maxInfusionRateAdultMlKgHr: number;
  exceedsMaxInfusionRate: boolean;
  dailyVolumeMlKgDay: number;
  exceedsMaxDailyVolume: boolean;
  aminoAcidsGrams: number;
  dextroseHydrousGrams: number;
  dextroseAnhydrousGrams: number;
  lipidGrams: number;
  totalKcal: number;
  gir24hMgKgMin: number;
  sodiumMeq: number;
  potassiumMeq: number;
  magnesiumMeq: number;
  calciumMeq: number;
  phosphateMmol: number;
  acetateMeq: number;
  chlorideMeq: number;
  osmolarityMOsmPerL: number;
  osmolarityDeliveryRateMOsmHr: number;
}

/**
 * 3-Chamber Multi-Chamber Bag (Kabiven / Perikabiven) Calculator.
 * Supports full commercial bag or partial bag infusion.
 * Sources: Fresenius Kabi Kabiven & Perikabiven PIs (DailyMed).
 */
export function calculateMcb3Chamber(input: Mcb3ChamberCalculationInput): Mcb3ChamberResult {
  const product = getMcb3ById(input.mcbProductId);
  if (!product) {
    throw new Error(`Unknown 3-chamber MCB product ID: ${input.mcbProductId}`);
  }

  const bag = product.bags.find((b) => b.volumeMl === input.bagVolumeMl);
  if (!bag) {
    throw new Error(
      `Invalid bag volume ${input.bagVolumeMl} mL for ${product.name}. Available: ${product.bags.map((b) => b.volumeMl).join(', ')}`,
    );
  }

  const infusedVolumeMl = Math.min(
    bag.volumeMl,
    Math.max(0, input.infusedVolumeMl ?? bag.volumeMl),
  );
  const scale = infusedVolumeMl / bag.volumeMl;
  const durationHours = Math.max(1, input.infusionDurationHours);
  const infusionRateMlHr = infusedVolumeMl / durationHours;
  const infusionRateMlKgHr = input.weightKg > 0 ? infusionRateMlHr / input.weightKg : 0;
  const dailyVolumeMlKgDay = input.weightKg > 0 ? infusedVolumeMl / input.weightKg : 0;

  const dextroseHydrousGrams = bag.dextroseHydrousGrams * scale;

  return {
    productId: product.id,
    productName: product.name,
    hasElectrolytes: product.hasElectrolytes,
    bagVolumeMl: bag.volumeMl,
    infusedVolumeMl,
    wasteVolumeMl: bag.volumeMl - infusedVolumeMl,
    infusionRateMlHr,
    infusionRateMlKgHr,
    maxInfusionRateAdultMlKgHr: product.maxInfusionRateAdultMlKgHr,
    exceedsMaxInfusionRate: infusionRateMlKgHr > product.maxInfusionRateAdultMlKgHr,
    dailyVolumeMlKgDay,
    exceedsMaxDailyVolume: dailyVolumeMlKgDay > product.adultMaxDailyVolumeMlKgDay,
    aminoAcidsGrams: bag.aminoAcidsGrams * scale,
    dextroseHydrousGrams,
    dextroseAnhydrousGrams: bag.dextroseAnhydrousGrams * scale,
    lipidGrams: bag.lipidGrams * scale,
    totalKcal: bag.totalKcal * scale,
    gir24hMgKgMin: calculateGir24h(dextroseHydrousGrams, input.weightKg),
    sodiumMeq: bag.sodiumMeq * scale,
    potassiumMeq: bag.potassiumMeq * scale,
    magnesiumMeq: bag.magnesiumMeq * scale,
    calciumMeq: bag.calciumMeq * scale,
    phosphateMmol: bag.phosphateMmol * scale,
    acetateMeq: bag.acetateMeq * scale,
    chlorideMeq: bag.chlorideMeq * scale,
    osmolarityMOsmPerL: product.perLiter.osmolarityMOsm,
    osmolarityDeliveryRateMOsmHr: (product.perLiter.osmolarityMOsm / 1000) * infusionRateMlHr,
  };
}
