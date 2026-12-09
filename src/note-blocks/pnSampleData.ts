import { computePnCalculation, type PnCalculationBundle } from '../hooks/usePnCalculation';
import type { PatientClinicalContext, PnRegimenOrder } from '../types/pn';
import type { NoteTemplateStatements } from '../types/preferences';
import type { NoteProfileId } from './types';

function createBaseContext(): PatientClinicalContext {
  return {
    cohort: 'adult_stable',
    activeModifiers: [],
    ageYears: 58,
    sex: 'male',
    actualWeightKg: 70,
    dosingWeightBasis: 'actual',
    effectiveDosingWeightKg: 70,
    heightCm: 175,
    route: 'central',
    allergies: [],
    labs: {
      sodiumMeqPerL: 139,
      potassiumMeqPerL: 4.1,
      chlorideMeqPerL: 103,
      bicarbonateMeqPerL: 24,
      calciumMgPerDl: 9.1,
      phosphorusMgPerDl: 3.4,
      magnesiumMgPerDl: 2.0,
      glucoseMgPerDl: 132,
      triglyceridesMgPerDl: 145,
      totalBilirubinMgPerDl: 0.8,
      directBilirubinMgPerDl: 0.2,
      alkalinePhosphataseUPerL: 85,
      albuminGPerDl: 3.6,
    },
    concomitantInfusions: {
      propofol1PctRateMlHr: 0,
      propofolHoursPerDay: 24,
      clevidipineRateMlHr: 0,
      clevidipineHoursPerDay: 24,
      dextrose5PctCarrierMlDay: 0,
    },
    isSevereRefeedingRisk: false,
    isDiabetesOrHighRiskInsulin: false,
    isOnHighDoseSteroids: false,
    isUnmonitoredOrFloorLine: false,
  };
}

function createBaseRegimen(): PnRegimenOrder {
  return {
    modality: 'custom_3in1_tna',
    mcbProductId: 'clinimix-e-5-15',
    mcbSizingMethod: 'protein',
    mcbTargetValue: 90,
    ileProductId: 'smoflipid-20',
    ileSeparateInfusionHours: 12,
    ileDaysPerWeek: 7,
    aaStockId: 'clinisol-15',
    dextroseStockId: 'dextrose-70',
    macros: {
      aminoAcidsGrams: 90,
      dextroseHydrousGrams: 250,
      lipidGrams: 50,
      totalVolumeMl: 2000,
    },
    electrolytes: {
      sodiumMeq: 80,
      potassiumMeq: 60,
      calciumMeq: 10,
      magnesiumMeq: 12,
      phosphorusMmol: 30,
      chlorideToAcetateRatioPct: 50,
      preferSodiumPhosphate: false,
    },
    additives: {
      multivitaminId: 'infuvite-adult',
      multivitaminVolumeMl: 10,
      traceElementId: 'tralement',
      traceElementVolumeMl: 1,
      traceElementOrders: [{ productId: 'tralement', doseMl: 1 }],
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
    },
    cyclingProtocol: 'continuous_24h',
    infusionDurationHours: 24,
  };
}

export function getExamplePreviewForProfile(
  profileId: NoteProfileId,
  noteTemplates: NoteTemplateStatements,
): PnCalculationBundle {
  const context = createBaseContext();
  const regimen = createBaseRegimen();

  if (profileId === 'adult_icu') {
    context.cohort = 'adult_icu_sepsis_trauma';
    context.actualWeightKg = 80;
    context.effectiveDosingWeightKg = 80;
    context.isDiabetesOrHighRiskInsulin = true;
    context.labs.glucoseMgPerDl = 195;
    context.concomitantInfusions.propofol1PctRateMlHr = 15;
    context.concomitantInfusions.propofolHoursPerDay = 24;
    regimen.macros = {
      aminoAcidsGrams: 120,
      dextroseHydrousGrams: 220,
      lipidGrams: 40,
      totalVolumeMl: 1800,
    };
    regimen.additives.regularInsulinUnits = 20;

    return computePnCalculation({
      context,
      regimen,
      ibwFormula: 'hamwi_metric',
      potassiumPhosphateStockId: 'kphos-3mmol-4.4k',
      noteTemplates,
      insulinOptions: {
        isAdvancingCalories: false,
        roundToNearest5Units: true,
      },
    });
  }

  if (profileId === 'adult_peripheral') {
    context.cohort = 'adult_stable';
    context.actualWeightKg = 65;
    context.effectiveDosingWeightKg = 65;
    context.route = 'peripheral';
    regimen.modality = 'mcb_2chamber';
    regimen.mcbProductId = 'clinimix-4.25-5';
    regimen.ileProductId = 'smoflipid-20';

    return computePnCalculation({
      context,
      regimen,
      ibwFormula: 'hamwi_metric',
      potassiumPhosphateStockId: 'kphos-3mmol-4.4k',
      noteTemplates,
      mcb2PreferredContainerMl: 2000,
      mcb2IleVolumeMlDay: 250,
    });
  }

  // 'adult_central' or 'soap_concise'
  return computePnCalculation({
    context,
    regimen,
    ibwFormula: 'hamwi_metric',
    potassiumPhosphateStockId: 'kphos-3mmol-4.4k',
    noteTemplates,
  });
}
