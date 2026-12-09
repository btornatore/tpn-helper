import { useMemo } from 'react';
import { getIleById } from '../data/ileCatalog';
import { getMcb2ById, getMcb3ById } from '../data/mcbCatalog';
import {
  calculateAnionGap,
  calculateAnthropometrics,
  calculateConcomitantDeductions,
  calculateCustomCompounding,
  calculateCyclingSchedule,
  calculateInsulinRecommendation,
  calculateMcb2Chamber,
  calculateMcb3Chamber,
  calculateMultiTraceRecommendation,
  calculateRecommendedTargets,
  evaluateEfad,
  evaluateSafetyGuardrails,
  formatAdditivesMarkdownTable,
  formatEhrOrderSummary,
  formatRdProgressNote,
  formatTraceElementOrderLabel,
  getEffectiveTraceElementOrders,
  getRecommendedClAcetateBracket,
  getUniversalAdministrationStandards,
  screenCaPhosCompatibility,
  screenTnaStability,
  type AnionGapResult,
  type ConcomitantDeductionsResult,
  type CustomCompoundingResult,
  type EfadEvaluationResult,
  type Mcb2ChamberResult,
  type Mcb3ChamberResult,
  type RecommendedMacroTargets,
  type TraceRecommendation,
  type UniversalAdministrationStandards,
} from '../engine';
import type {
  AnthropometricResult,
  CyclingResult,
  IbwFormula,
  InsulinTitrationResult,
  PatientClinicalContext,
  PnRegimenOrder,
} from '../types/pn';
import type { NoteTemplateStatements } from '../types/preferences';
import type {
  CaPhosScreenResult,
  SafetyAlert,
  TnaStabilityScreenResult,
} from '../types/safety';

export interface InsulinTitrationOptions {
  previousBagInsulinUnits?: number;
  previousBagDextroseGrams?: number;
  previous24hCorrectionalInsulinUnits?: number;
  isAdvancingCalories?: boolean;
  roundToNearest5Units?: boolean;
}

export interface UsePnCalculationInput {
  context: PatientClinicalContext;
  regimen: PnRegimenOrder;
  ibwFormula: IbwFormula;
  potassiumPhosphateStockId: 'kphos-3mmol-4.4k' | 'kphos-3mmol-4.7k';
  noteTemplates: NoteTemplateStatements;
  mcb3BagVolumeMl?: number;
  mcb3InfusedVolumeMl?: number;
  mcb2PreferredContainerMl?: 1000 | 2000;
  mcb2IleVolumeMlDay?: number;
  insulinOptions?: InsulinTitrationOptions;
}

export interface PnCalculationBundle {
  anthro: AnthropometricResult;
  effectiveContext: PatientClinicalContext;
  concomitant: ConcomitantDeductionsResult;
  targets: RecommendedMacroTargets;
  anionGap: AnionGapResult;
  clAcetateSuggestion: ReturnType<typeof getRecommendedClAcetateBracket>;
  traceRecommendation: TraceRecommendation;
  mcb2Result?: Mcb2ChamberResult;
  mcb3Result?: Mcb3ChamberResult;
  customResult?: CustomCompoundingResult;
  caPhosScreen?: CaPhosScreenResult;
  tnaScreen?: TnaStabilityScreenResult;
  efadResult: EfadEvaluationResult;
  cyclingResult: CyclingResult;
  insulinResult: InsulinTitrationResult;
  alerts: SafetyAlert[];
  adminStandards: UniversalAdministrationStandards;
  regimenLabel: string;
  totalVolumeMl: number;
  aminoAcidsGrams: number;
  dextroseHydrousGrams: number;
  dextroseAnhydrousGrams?: number;
  lipidGrams: number;
  pnKcal: number;
  totalKcalWithConcomitant: number;
  gir24hMgKgMin: number;
  osmolarityMOsmPerL: number;
  empiricalOsmolarityMOsmPerL?: number;
  bagInfusionRateMlHr: number;
  ileSeparateRateMlHr: number;
  ileSeparateVolumeMl: number;
  ileSeparateContainersPerDay: number;
  additivesSummary: string;
  additivesTableMarkdown: string;
  ehrOrderText: string;
  rdProgressNoteText: string;
  rdProgressNoteAdimeText: string;
  rdProgressNoteSoapText: string;
}

export function computePnCalculation(input: UsePnCalculationInput): PnCalculationBundle {
  const { context, regimen } = input;

    const anthro = calculateAnthropometrics({
      actualWeightKg: context.actualWeightKg,
      heightCm: context.heightCm,
      sex: context.sex,
      ageYears: context.ageYears,
      dosingWeightBasis: context.dosingWeightBasis,
      ibwFormula: input.ibwFormula,
    });

    const effectiveContext: PatientClinicalContext = {
      ...context,
      effectiveDosingWeightKg: anthro.effectiveDosingWeightKg,
    };

    const weightKg = anthro.effectiveDosingWeightKg;
    const concomitant = calculateConcomitantDeductions(effectiveContext.concomitantInfusions);
    const targets = calculateRecommendedTargets(effectiveContext, anthro);
    const anionGap = calculateAnionGap(effectiveContext.labs);
    const clAcetateSuggestion = getRecommendedClAcetateBracket(
      effectiveContext.labs.bicarbonateMeqPerL,
    );
    const traceRecommendation = calculateMultiTraceRecommendation(
      weightKg,
      effectiveContext.labs,
      effectiveContext.cohort,
    );

    let mcb2Result: Mcb2ChamberResult | undefined;
    let mcb3Result: Mcb3ChamberResult | undefined;
    let customResult: CustomCompoundingResult | undefined;
    let caPhosScreen: CaPhosScreenResult | undefined;
    let tnaScreen: TnaStabilityScreenResult | undefined;

    let regimenLabel = '';
    let totalVolumeMl = 0;
    let aminoAcidsGrams = 0;
    let dextroseHydrousGrams = 0;
    let dextroseAnhydrousGrams: number | undefined;
    let lipidGrams = 0;
    let pnKcal = 0;
    let gir24hMgKgMin = 0;
    let osmolarityMOsmPerL = 0;
    let empiricalOsmolarityMOsmPerL: number | undefined;
    let bagInfusionRateMlHr = 0;
    let ileSeparateRateMlHr = 0;
    let ileSeparateVolumeMl = 0;
    let ileSeparateContainersPerDay = 0;
    let ileInBagGrams = 0;
    let deliveredPotassiumMeq = regimen.electrolytes.potassiumMeq;
    let mcbInfusionRateMlKgHr: number | undefined;
    let effectiveIleId = regimen.ileProductId ?? 'smoflipid-20';
    let ileDaysPerWeek = regimen.ileDaysPerWeek ?? 7;

    if (regimen.modality === 'mcb_2chamber') {
      const mcb2Product = getMcb2ById(regimen.mcbProductId ?? 'clinimix-e-5-15');
      const productId = mcb2Product?.id ?? 'clinimix-e-5-15';
      mcb2Result = calculateMcb2Chamber({
        mcbProductId: productId,
        sizingMethod: regimen.mcbSizingMethod ?? 'protein',
        targetValue: regimen.mcbTargetValue ?? regimen.macros.aminoAcidsGrams,
        weightKg,
        infusionDurationHours: regimen.infusionDurationHours,
        ileProductId: regimen.ileProductId,
        ileVolumeMlDay: input.mcb2IleVolumeMlDay ?? Math.round(regimen.macros.lipidGrams * 5),
        ileInfusionDurationHours: regimen.ileSeparateInfusionHours ?? 12,
        concomitantKcalDay: concomitant.totalNonPnKcalDay,
        preferredContainerMl: input.mcb2PreferredContainerMl,
      });
      regimenLabel = mcb2Result.productName;
      totalVolumeMl = mcb2Result.requiredVolumeMl;
      aminoAcidsGrams = mcb2Result.aminoAcidsGrams;
      dextroseHydrousGrams = mcb2Result.dextroseHydrousGrams;
      lipidGrams = mcb2Result.ileLipidGrams;
      pnKcal = mcb2Result.totalRegimenKcal;
      gir24hMgKgMin = mcb2Result.gir24hMgKgMin;
      osmolarityMOsmPerL = mcb2Result.osmolarityMOsmPerL;
      bagInfusionRateMlHr = mcb2Result.infusionRateMlHr;
      ileSeparateRateMlHr = mcb2Result.ileInfusionRateMlHr;
      ileSeparateVolumeMl = mcb2Result.ileVolumeMlDay;
      ileSeparateContainersPerDay = mcb2Result.ileContainersPerDay;
      deliveredPotassiumMeq = mcb2Result.potassiumMeq;
      mcbInfusionRateMlKgHr = mcb2Result.infusionRateMlKgHr;
    } else if (regimen.modality === 'mcb_3chamber') {
      const mcb3Product = getMcb3ById(regimen.mcbProductId ?? 'kabiven');
      const productId = mcb3Product?.id ?? 'kabiven';
      const defaultBag = mcb3Product?.bags[0]?.volumeMl ?? 1026;
      const bagVolumeMl = input.mcb3BagVolumeMl ?? defaultBag;
      mcb3Result = calculateMcb3Chamber({
        mcbProductId: productId,
        bagVolumeMl,
        infusedVolumeMl: input.mcb3InfusedVolumeMl,
        weightKg,
        infusionDurationHours: regimen.infusionDurationHours,
      });
      regimenLabel = `${mcb3Result.productName} (${mcb3Result.bagVolumeMl} mL bag)`;
      totalVolumeMl = mcb3Result.infusedVolumeMl;
      aminoAcidsGrams = mcb3Result.aminoAcidsGrams;
      dextroseHydrousGrams = mcb3Result.dextroseHydrousGrams;
      dextroseAnhydrousGrams = mcb3Result.dextroseAnhydrousGrams;
      lipidGrams = mcb3Result.lipidGrams;
      pnKcal = mcb3Result.totalKcal;
      gir24hMgKgMin = mcb3Result.gir24hMgKgMin;
      osmolarityMOsmPerL = mcb3Result.osmolarityMOsmPerL;
      bagInfusionRateMlHr = mcb3Result.infusionRateMlHr;
      ileInBagGrams = mcb3Result.lipidGrams;
      deliveredPotassiumMeq = mcb3Result.potassiumMeq;
      mcbInfusionRateMlKgHr = mcb3Result.infusionRateMlKgHr;
      effectiveIleId = 'intralipid-20'; // 3-chamber US Kabiven/Perikabiven uses Intralipid 20%
      ileDaysPerWeek = 7;
    } else {
      customResult = calculateCustomCompounding({
        modality: regimen.modality,
        aaStockId: regimen.aaStockId,
        dextroseStockId: regimen.dextroseStockId,
        ileProductId: regimen.ileProductId,
        potassiumPhosphateStockId: input.potassiumPhosphateStockId,
        macros: regimen.macros,
        electrolytes: regimen.electrolytes,
        additives: regimen.additives,
        weightKg,
        infusionDurationHours: regimen.infusionDurationHours,
        ileSeparateInfusionHours: regimen.ileSeparateInfusionHours,
      });

      const ileProduct = regimen.ileProductId ? getIleById(regimen.ileProductId) : undefined;
      regimenLabel =
        regimen.modality === 'custom_3in1_tna'
          ? 'Custom 3-in-1 TNA'
          : 'Custom 2-in-1 + Separate ILE';
      totalVolumeMl = customResult.volumes.finalBagVolumeMl;
      aminoAcidsGrams = regimen.macros.aminoAcidsGrams;
      dextroseHydrousGrams = regimen.macros.dextroseHydrousGrams;
      lipidGrams = regimen.macros.lipidGrams;
      pnKcal = customResult.totalKcal;
      gir24hMgKgMin = customResult.gir24hMgKgMin;
      osmolarityMOsmPerL = customResult.stockOsmolarityMOsmPerL;
      empiricalOsmolarityMOsmPerL = customResult.empiricalOsmolarityMOsmPerL;
      bagInfusionRateMlHr = customResult.bagInfusionRateMlHr;
      ileSeparateRateMlHr = customResult.ileSeparateRateMlHr;
      ileSeparateVolumeMl = customResult.volumes.ileSeparateVolumeMl;
      ileSeparateContainersPerDay = customResult.ileSeparateContainersPerDay;
      ileInBagGrams =
        regimen.modality === 'custom_3in1_tna' ? regimen.macros.lipidGrams : 0;

      caPhosScreen = screenCaPhosCompatibility({
        calciumMeq: regimen.electrolytes.calciumMeq,
        inorganicPhosphateMmol: regimen.electrolytes.phosphorusMmol,
        finalBagVolumeMl: customResult.volumes.finalBagVolumeMl,
        finalAaPercent: customResult.volumes.finalAaPercent,
        isTna: regimen.modality === 'custom_3in1_tna',
        ileTotalVolumeMlDay:
          customResult.volumes.ileInBagVolumeMl + customResult.volumes.ileSeparateVolumeMl,
        ileIntrinsicPhosphateMmolPerL: ileProduct?.intrinsicPhosphateMmolPerL ?? 15,
      });

      if (regimen.modality === 'custom_3in1_tna') {
        tnaScreen = screenTnaStability({
          cohort: effectiveContext.cohort,
          ileProductId: effectiveIleId,
          aaStockId: regimen.aaStockId,
          finalAaPercent: customResult.volumes.finalAaPercent,
          finalDextrosePercent: customResult.volumes.finalDextrosePercent,
          finalLipidPercent: customResult.volumes.finalLipidPercent,
          calciumMeq: regimen.electrolytes.calciumMeq,
          magnesiumMeq: regimen.electrolytes.magnesiumMeq,
          finalBagVolumeMl: customResult.volumes.finalBagVolumeMl,
          lCysteineHclMgPerGramAa: regimen.additives.lCysteineHclMgPerGramAa,
          heparinUnitsPerMlBag: regimen.additives.heparinUnitsPerMlBag,
          ironDextranIncluded: regimen.additives.ironDextranIncluded,
          albuminIncluded: regimen.additives.albuminIncluded,
        });
      }
    }

    const totalKcalWithConcomitant = pnKcal + concomitant.totalNonPnKcalDay;

    const efadResult = evaluateEfad({
      ileProductId: effectiveIleId,
      ileDailyGrams: lipidGrams,
      ileDaysPerWeek,
      totalDailyKcal: totalKcalWithConcomitant,
      weightKg,
      cohort: effectiveContext.cohort,
      concomitantLinoleicAcidMgDay: concomitant.totalNonPnLinoleicAcidMgDay,
    });

    const cyclingResult = calculateCyclingSchedule({
      protocol: regimen.cyclingProtocol,
      totalVolumeMl,
      durationHours: regimen.infusionDurationHours,
      weightKg,
      dextroseHydrousGrams,
      ileInBagGrams,
      potassiumMeq: deliveredPotassiumMeq,
    });

    const peakIleRateGKgHr =
      regimen.modality === 'mcb_2chamber'
        ? (mcb2Result?.ileRateGKgHr ?? 0)
        : regimen.modality === 'custom_2in1'
          ? (customResult?.ileSeparateRateGKgHr ?? 0)
          : cyclingResult.peakIleRateGKgHr;

    const insulinResult = calculateInsulinRecommendation({
      cohort: effectiveContext.cohort,
      activeModifiers: effectiveContext.activeModifiers,
      baselineGlucoseMgPerDl: effectiveContext.labs.glucoseMgPerDl,
      hba1cPercent: effectiveContext.labs.hba1cPercent,
      isDiabetesOrHighRiskInsulin: effectiveContext.isDiabetesOrHighRiskInsulin,
      isOnHighDoseSteroids: effectiveContext.isOnHighDoseSteroids,
      bmiKgPerM2: anthro.bmiKgPerM2,
      currentDextroseGrams: dextroseHydrousGrams,
      previousBagInsulinUnits: input.insulinOptions?.previousBagInsulinUnits,
      previousBagDextroseGrams: input.insulinOptions?.previousBagDextroseGrams,
      previous24hCorrectionalInsulinUnits:
        input.insulinOptions?.previous24hCorrectionalInsulinUnits,
      isAdvancingCalories: input.insulinOptions?.isAdvancingCalories,
      roundToNearest5Units: input.insulinOptions?.roundToNearest5Units,
    });

    const alerts = evaluateSafetyGuardrails({
      context: effectiveContext,
      modality: regimen.modality,
      mcbProductId: regimen.mcbProductId,
      ileProductId: effectiveIleId,
      osmolarityMOsmPerL,
      volumeExceededBySolutes: customResult?.volumes.volumeExceededBySolutes,
      minimumAchievableVolumeMl: customResult?.volumes.minimumAchievableVolumeMl,
      caPhosScreen,
      tnaScreen,
      efadResult,
      peakPotassiumRateMeqHr: cyclingResult.peakPotassiumRateMeqHr,
      peakIleRateGKgHr,
      mcbInfusionRateMlKgHr,
      peakGirMgKgMin: cyclingResult.peakGirMgKgMin,
      aminoAcidsGKgDay: weightKg > 0 ? aminoAcidsGrams / weightKg : 0,
      totalEnergyKcalKgDay: weightKg > 0 ? totalKcalWithConcomitant / weightKg : 0,
      totalDailyChoGramsInclDrips:
        dextroseHydrousGrams + concomitant.totalNonPnDextroseGramsDay,
      thiamineMg: regimen.additives.thiamineMg,
      traceElementId: regimen.additives.traceElementId,
      traceElementVolumeMl: regimen.additives.traceElementVolumeMl,
      traceElementOrders: regimen.additives.traceElementOrders,
      ileSeparateInfusionHours: regimen.ileSeparateInfusionHours,
      ileLipidGramsDay: lipidGrams,
    });

    const adminStandards = getUniversalAdministrationStandards(
      effectiveContext.cohort,
      regimen.modality,
      effectiveContext.route,
    );

    const traceOrders = getEffectiveTraceElementOrders(regimen.additives);
    const traceSummaryText =
      traceOrders.length > 0
        ? traceOrders.map(formatTraceElementOrderLabel).join(' + ')
        : 'Trace Held';
    const additiveParts: string[] = [
      `MVI ${regimen.additives.multivitaminId} (${regimen.additives.multivitaminVolumeMl} mL)`,
      `Trace: ${traceSummaryText}`,
    ];
    if (regimen.additives.regularInsulinUnits > 0) {
      additiveParts.push(`Regular Insulin ${regimen.additives.regularInsulinUnits} units`);
    }
    if (regimen.additives.thiamineMg > 0) {
      additiveParts.push(`Thiamine ${regimen.additives.thiamineMg} mg`);
    }
    if (regimen.additives.famotidineMg > 0) {
      additiveParts.push(`Famotidine ${regimen.additives.famotidineMg} mg`);
    }
    if (regimen.additives.folicAcidMg > 0) {
      additiveParts.push(`Folic Acid ${regimen.additives.folicAcidMg} mg`);
    }
    if (regimen.additives.phytonadioneMg > 0) {
      additiveParts.push(`Phytonadione ${regimen.additives.phytonadioneMg} mg`);
    }
    if (regimen.additives.extraZincMg > 0) {
      additiveParts.push(`Extra Zn ${regimen.additives.extraZincMg} mg`);
    }
    if (regimen.additives.extraSeleniumMcg > 0) {
      additiveParts.push(`Extra Se ${regimen.additives.extraSeleniumMcg} mcg`);
    }

    const cyclingSummary =
      regimen.cyclingProtocol === 'continuous_24h'
        ? undefined
        : `${
            regimen.cyclingProtocol === 'stanford_2hr_ramp'
              ? 'Stanford 2h Ramp'
              : regimen.cyclingProtocol === 'ramp_2hr_up_1hr_down'
                ? '2h Up / 1h Down Ramp'
                : '1h Half-Rate Taper'
          } (Peak ${cyclingResult.peakRateMlHr.toFixed(1)} mL/hr, Peak GIR ${cyclingResult.peakGirMgKgMin.toFixed(2)} mg/kg/min)`;

    const mcbElectrolytesSummary = mcb2Result
      ? `Na ${mcb2Result.sodiumMeq.toFixed(1)} mEq | K ${mcb2Result.potassiumMeq.toFixed(1)} mEq | Mg ${mcb2Result.magnesiumMeq.toFixed(1)} mEq | Ca ${mcb2Result.calciumMeq.toFixed(1)} mEq | P ${mcb2Result.phosphateMmol.toFixed(1)} mmol | Ac ${mcb2Result.acetateMeq.toFixed(1)} mEq | Cl ${mcb2Result.chlorideMeq.toFixed(1)} mEq`
      : mcb3Result
        ? `Na ${mcb3Result.sodiumMeq.toFixed(1)} mEq | K ${mcb3Result.potassiumMeq.toFixed(1)} mEq | Mg ${mcb3Result.magnesiumMeq.toFixed(1)} mEq | Ca ${mcb3Result.calciumMeq.toFixed(1)} mEq | P ${mcb3Result.phosphateMmol.toFixed(1)} mmol | Ac ${mcb3Result.acetateMeq.toFixed(1)} mEq | Cl ${mcb3Result.chlorideMeq.toFixed(1)} mEq`
        : undefined;

    const mcbElectrolytes = mcb2Result
      ? {
          sodiumMeq: mcb2Result.sodiumMeq,
          potassiumMeq: mcb2Result.potassiumMeq,
          magnesiumMeq: mcb2Result.magnesiumMeq,
          calciumMeq: mcb2Result.calciumMeq,
          phosphateMmol: mcb2Result.phosphateMmol,
          acetateMeq: mcb2Result.acetateMeq,
          chlorideMeq: mcb2Result.chlorideMeq,
        }
      : mcb3Result
        ? {
            sodiumMeq: mcb3Result.sodiumMeq,
            potassiumMeq: mcb3Result.potassiumMeq,
            magnesiumMeq: mcb3Result.magnesiumMeq,
            calciumMeq: mcb3Result.calciumMeq,
            phosphateMmol: mcb3Result.phosphateMmol,
            acetateMeq: mcb3Result.acetateMeq,
            chlorideMeq: mcb3Result.chlorideMeq,
          }
        : undefined;

    const additivesSummary = additiveParts.join(' | ');
    const summaryInput = {
      context: effectiveContext,
      modality: regimen.modality,
      regimenLabel,
      totalVolumeMl,
      infusionDurationHours: regimen.infusionDurationHours,
      aminoAcidsGrams,
      dextroseHydrousGrams,
      dextroseAnhydrousGrams,
      lipidGrams,
      totalKcal: totalKcalWithConcomitant,
      pnKcal,
      concomitantKcal: concomitant.totalNonPnKcalDay,
      girMgKgMin: gir24hMgKgMin,
      osmolarityMOsmPerL,
      ileSeparateVolumeMl,
      ileSeparateRateMlHr,
      ileSeparateInfusionHours: regimen.ileSeparateInfusionHours,
      ileSeparateContainersPerDay,
      cyclingSummary,
      additivesSummary,
      mcbElectrolytesSummary,
      mcbElectrolytes,
      additives: regimen.additives,
      traceElementOrders: regimen.additives.traceElementOrders,
      saltBreakdown: customResult?.electrolyteBreakdown,
      alerts,
      templates: input.noteTemplates,
    };

    const additivesTableMarkdown = formatAdditivesMarkdownTable(summaryInput);
    const ehrOrderText = formatEhrOrderSummary(summaryInput);
    const rdProgressNoteAdimeText = formatRdProgressNote({
      ...summaryInput,
      noteFormat: 'adime',
    });
    const rdProgressNoteSoapText = formatRdProgressNote({
      ...summaryInput,
      noteFormat: 'soap',
    });
    const rdProgressNoteText = rdProgressNoteAdimeText;

    return {
      anthro,
      effectiveContext,
      concomitant,
      targets,
      anionGap,
      clAcetateSuggestion,
      traceRecommendation,
      mcb2Result,
      mcb3Result,
      customResult,
      caPhosScreen,
      tnaScreen,
      efadResult,
      cyclingResult,
      insulinResult,
      alerts,
      adminStandards,
      regimenLabel,
      totalVolumeMl,
      aminoAcidsGrams,
      dextroseHydrousGrams,
      dextroseAnhydrousGrams,
      lipidGrams,
      pnKcal,
      totalKcalWithConcomitant,
      gir24hMgKgMin,
      osmolarityMOsmPerL,
      empiricalOsmolarityMOsmPerL,
      bagInfusionRateMlHr,
      ileSeparateRateMlHr,
      ileSeparateVolumeMl,
      ileSeparateContainersPerDay,
      additivesSummary,
      additivesTableMarkdown,
    ehrOrderText,
    rdProgressNoteText,
    rdProgressNoteAdimeText,
    rdProgressNoteSoapText,
  };
}

export function usePnCalculation(input: UsePnCalculationInput): PnCalculationBundle {
  return useMemo(() => computePnCalculation(input), [input]);
}
