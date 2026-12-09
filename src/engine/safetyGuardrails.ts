import { getIleById } from '../data/ileCatalog';
import { getMcb3ById } from '../data/mcbCatalog';
import type {
  PatientClinicalContext,
  PatientCohort,
  PnDeliveryModality,
  TraceElementOrderItem,
  VascularAccessRoute,
} from '../types/pn';
import type {
  CaPhosScreenResult,
  SafetyAlert,
  TnaStabilityScreenResult,
} from '../types/safety';
import { getEffectiveTraceElementOrders } from './customCompounding';
import { getEffectiveAdultModifiers, isPediatricOrNeonatalCohort } from './dosingTargets';
import type { EfadEvaluationResult } from './efadCheck';

export function isPeripheralAccessRoute(route: VascularAccessRoute): boolean {
  return route === 'peripheral' || route === 'midline';
}

export interface SafetyGuardrailInput {
  context: PatientClinicalContext;
  modality: PnDeliveryModality;
  mcbProductId?: string;
  ileProductId?: string;
  osmolarityMOsmPerL: number;
  volumeExceededBySolutes?: boolean;
  minimumAchievableVolumeMl?: number;
  caPhosScreen?: CaPhosScreenResult;
  tnaScreen?: TnaStabilityScreenResult;
  efadResult?: EfadEvaluationResult;
  peakPotassiumRateMeqHr: number;
  peakIleRateGKgHr: number;
  mcbInfusionRateMlKgHr?: number;
  peakGirMgKgMin: number;
  aminoAcidsGKgDay: number;
  isPretermDay1?: boolean;
  totalEnergyKcalKgDay: number;
  totalDailyChoGramsInclDrips: number;
  thiamineMg: number;
  traceElementId: string;
  traceElementVolumeMl: number;
  traceElementOrders?: TraceElementOrderItem[];
  ileSeparateInfusionHours?: number;
  ileLipidGramsDay?: number;
}

/**
 * Master Deterministic Safety Guardrail Evaluator (all 20 SafetyAlertCode rules).
 * Sources: ASPEN 2014/2017/2020/2021/2023/2024 Guidelines; US FDA DailyMed PIs.
 */
export function evaluateSafetyGuardrails(
  input: SafetyGuardrailInput,
): SafetyAlert[] {
  const alerts: SafetyAlert[] = [];
  const { context } = input;
  const { labs } = context;
  const isPedsOrNeonatal = isPediatricOrNeonatalCohort(context.cohort);

  // 1. BG_CRITICAL_HOLD
  if (labs.glucoseMgPerDl !== undefined && labs.glucoseMgPerDl > 300) {
    alerts.push({
      code: 'BG_CRITICAL_HOLD',
      tier: 'HARD_STOP',
      title: 'Critical Hyperglycemia (BG > 300 mg/dL)',
      message: `Baseline BG is ${labs.glucoseMgPerDl} mg/dL (> 300 mg/dL).`,
      action: 'Do NOT initiate PN until blood glucose is treated and < 200 mg/dL.',
      sourceCitation: 'ASPEN 2017 Appropriateness & PN Insulin Protocol',
    });
  }

  // 2 & 3. TG_CONTRAINDICATED / TG_HOLD_ILE
  const hasLipid = (input.ileLipidGramsDay ?? 0) > 0 || input.modality === 'mcb_3chamber';
  if (labs.triglyceridesMgPerDl !== undefined) {
    if (labs.triglyceridesMgPerDl > 1000) {
      alerts.push({
        code: 'TG_CONTRAINDICATED',
        tier: 'HARD_STOP',
        title: 'Severe Hypertriglyceridemia (TG > 1,000 mg/dL)',
        message: `Baseline TG is ${labs.triglyceridesMgPerDl} mg/dL (> 1,000 mg/dL).`,
        action:
          'All ILEs are contraindicated (acute pancreatitis / fat overload risk); order lipid-free 2-in-1 PN.',
        sourceCitation: 'ASPEN Adult & Pediatric ILE Safety (2020/2021)',
      });
    } else if (
      hasLipid &&
      ((isPedsOrNeonatal && labs.triglyceridesMgPerDl > 200) ||
        (!isPedsOrNeonatal && labs.triglyceridesMgPerDl > 400))
    ) {
      alerts.push({
        code: 'TG_HOLD_ILE',
        tier: 'CRITICAL_WARNING',
        title: 'Hypertriglyceridemia — Hold/Reduce ILE',
        message: `TG is ${labs.triglyceridesMgPerDl} mg/dL (threshold > ${isPedsOrNeonatal ? 200 : 400} mg/dL).`,
        action:
          'Hold or reduce ILE and monitor for EFAD if held > 7-14 days (adults) or > 2-3 days (preterm).',
        sourceCitation: 'ASPEN Adult & Pediatric ILE Safety (2020/2021)',
      });
    }
  }

  // 4. ALLERGY_ILE_CONFLICT
  if (context.allergies.length > 0) {
    const ile = input.ileProductId ? getIleById(input.ileProductId) : undefined;
    const mcb3 = input.mcbProductId ? getMcb3ById(input.mcbProductId) : undefined;
    const productAllergens = [
      ...(ile?.allergens ?? []),
      ...(mcb3?.allergens ?? []),
    ];
    const conflicts = context.allergies.filter((flag) =>
      productAllergens.some((a) => a.startsWith(flag)),
    );
    if (conflicts.length > 0) {
      alerts.push({
        code: 'ALLERGY_ILE_CONFLICT',
        tier: 'HARD_STOP',
        title: 'Allergen Conflict with Selected Lipid / 3-Chamber MCB',
        message: `Patient allergy (${conflicts.join(', ')}) conflicts with selected product (${ile?.name ?? mcb3?.name}).`,
        action: 'Select an allergen-free lipid emulsion or order lipid-free 2-in-1 PN.',
        sourceCitation: 'US FDA DailyMed ILE & Kabiven/Perikabiven PIs',
      });
    }
  }

  // 5 & 6. PPN_OSMO_EXCEEDED (Midline reclassified as Peripheral access <= 900 mOsm/L)
  if (isPeripheralAccessRoute(context.route) && input.osmolarityMOsmPerL > 900) {
    alerts.push({
      code: 'PPN_OSMO_EXCEEDED',
      tier: 'HARD_STOP',
      title: 'Peripheral / Midline PN Osmolarity Limit Exceeded (> 900 mOsm/L)',
      message: `Osmolarity is ${Math.round(input.osmolarityMOsmPerL)} mOsm/L (> 900 mOsm/L ASPEN peripheral access ceiling; Midline catheters terminate in peripheral veins).`,
      action: 'Switch to Central Venous Access or dilute/reformulate <= 900 mOsm/L.',
      sourceCitation: 'ASPEN 2014 Clinical Guidelines Q2; 2017 Appropriateness Rec 6C',
    });
  }

  // 7. VOLUME_EXCEEDED_BY_SOLUTES
  if (input.volumeExceededBySolutes) {
    alerts.push({
      code: 'VOLUME_EXCEEDED_BY_SOLUTES',
      tier: 'HARD_STOP',
      title: 'Target Bag Volume Exceeded by Solutes',
      message: `Ordered solute volumes exceed target bag volume (minimum achievable: ${input.minimumAchievableVolumeMl ?? 0} mL).`,
      action:
        'Increase total volume to >= minimum achievable volume or use higher-concentration stocks (ProSol 20% / D70%).',
      sourceCitation: 'ASPEN Order Review & Compounding Competencies (2016)',
    });
  }

  // 8 & 9. TNA_UNSTABLE_ADDITIVE / TNA_MACRO_OUT_OF_RANGE
  if (input.modality === 'custom_3in1_tna' && input.tnaScreen) {
    if (input.tnaScreen.contraindicatedReasons.length > 0) {
      alerts.push({
        code: 'TNA_UNSTABLE_ADDITIVE',
        tier: 'HARD_STOP',
        title: '3-in-1 TNA Hard Contraindication',
        message: input.tnaScreen.rationale,
        action: 'Convert immediately to 2-in-1 PN + separate Y-site ILE.',
        sourceCitation: 'ASPEN 2014 Clinical Guidelines Q6; Skills Lab 8.0',
      });
    } else if (input.tnaScreen.status !== 'COMPATIBLE') {
      alerts.push({
        code: 'TNA_MACRO_OUT_OF_RANGE',
        tier: 'CRITICAL_WARNING',
        title: '3-in-1 TNA Emulsion Stability Warning',
        message: input.tnaScreen.rationale,
        action:
          'Convert to 2-in-1 + separate ILE or adjust macronutrient/divalent cation concentrations.',
        sourceCitation: '2020 ASPEN Adult ILE Safety; Skills Lab 8.0 Appendix A',
      });
    }
  }

  // 10. CA_PHOS_PRECIPITATION_RISK
  if (input.caPhosScreen && input.caPhosScreen.status !== 'COMPATIBLE') {
    alerts.push({
      code: 'CA_PHOS_PRECIPITATION_RISK',
      tier: 'CRITICAL_WARNING',
      title: 'Calcium-Phosphate Precipitation Risk',
      message: input.caPhosScreen.rationale,
      action:
        'Verify against exact pharmacy AA-brand solubility curve or reduce Ca/Phos concentrations.',
      sourceCitation: 'ASPEN 2014 Clinical Guidelines Q7 (Table 13)',
    });
  }

  // 11. K_INFUSION_RATE_EXCEEDED
  if (input.peakPotassiumRateMeqHr > 20) {
    alerts.push({
      code: 'K_INFUSION_RATE_EXCEEDED',
      tier: 'HARD_STOP',
      title: 'Critical Potassium Infusion Rate (> 20 mEq/hr)',
      message: `Peak K+ infusion rate is ${input.peakPotassiumRateMeqHr.toFixed(2)} mEq/hr (> 20 mEq/hr monitored ceiling).`,
      action: 'Lengthen infusion/cycle duration or reduce PN potassium.',
      sourceCitation: 'ASPEN 5.0 K and Mg; Safe IV Potassium Guidelines',
    });
  } else if (
    input.peakPotassiumRateMeqHr > 10 &&
    (isPeripheralAccessRoute(context.route) || context.isUnmonitoredOrFloorLine)
  ) {
    alerts.push({
      code: 'K_INFUSION_RATE_EXCEEDED',
      tier: 'CRITICAL_WARNING',
      title: 'Unmonitored / PPN Potassium Rate Exceeded (> 10 mEq/hr)',
      message: `Peak K+ rate is ${input.peakPotassiumRateMeqHr.toFixed(2)} mEq/hr (> 10 mEq/hr unmonitored ceiling).`,
      action: 'Lengthen cycle duration, reduce PN potassium, or use ECG monitoring.',
      sourceCitation: 'ASPEN 5.0 K and Mg',
    });
  }

  // 12. ILE_INFUSION_RATE_EXCEEDED
  const ile = input.ileProductId ? getIleById(input.ileProductId) : undefined;
  const maxIleRate = isPedsOrNeonatal
    ? (ile?.dosing?.pediatricMaxRateGKgHr ?? 0.15)
    : (ile?.dosing?.adultMaxRatePiGKgHr ?? 0.1);
  if (input.peakIleRateGKgHr > maxIleRate + 1e-4) {
    alerts.push({
      code: 'ILE_INFUSION_RATE_EXCEEDED',
      tier: 'CRITICAL_WARNING',
      title: 'ILE Infusion Rate Ceiling Exceeded',
      message: `Peak ILE rate is ${input.peakIleRateGKgHr.toFixed(3)} g/kg/hr (limit ${maxIleRate.toFixed(2)} g/kg/hr).`,
      action: 'Lengthen infusion duration or reduce ILE dose to prevent fat overload.',
      sourceCitation: 'ASPEN Adult & Pediatric ILE Safety (2020/2021); DailyMed PI',
    });
  }

  // 13. MCB_MAX_RATE_EXCEEDED
  if (input.modality === 'mcb_3chamber' && input.mcbProductId) {
    const mcb3 = getMcb3ById(input.mcbProductId);
    if (mcb3 && context.ageYears < mcb3.hardAgeExclusionUnderYears) {
      alerts.push({
        code: 'MCB_MAX_RATE_EXCEEDED',
        tier: 'HARD_STOP',
        title: `${mcb3.name} Pediatric Age Exclusion (< ${mcb3.hardAgeExclusionUnderYears} yr)`,
        message: `${mcb3.name} is contraindicated/unapproved under ${mcb3.hardAgeExclusionUnderYears} years of age.`,
        action: 'Use custom compounded pediatric/neonatal 2-in-1 PN + approved ILE.',
        sourceCitation: mcb3.sourceCitation,
      });
    } else if (
      mcb3 &&
      input.mcbInfusionRateMlKgHr !== undefined &&
      input.mcbInfusionRateMlKgHr > mcb3.maxInfusionRateAdultMlKgHr
    ) {
      alerts.push({
        code: 'MCB_MAX_RATE_EXCEEDED',
        tier: 'CRITICAL_WARNING',
        title: 'MCB Max Infusion Rate Exceeded',
        message: `Rate ${input.mcbInfusionRateMlKgHr.toFixed(2)} mL/kg/hr exceeds PI limit ${mcb3.maxInfusionRateAdultMlKgHr} mL/kg/hr.`,
        action: 'Extend infusion duration or reduce bag volume.',
        sourceCitation: mcb3.sourceCitation,
      });
    }
  }

  // 14. GIR_CEILING_EXCEEDED
  const effectiveMods = getEffectiveAdultModifiers(context);
  const hasStrictAdultGirCap =
    effectiveMods.some(
      (m) =>
        m === 'adult_icu_sepsis_trauma' ||
        m === 'adult_tbi' ||
        m === 'adult_open_abdomen' ||
        m === 'adult_crrt' ||
        m === 'adult_obese' ||
        m === 'adult_hepatic',
    ) || Boolean(context.isDiabetesOrHighRiskInsulin);
  const girCeiling =
    context.cohort === 'preterm_neonate' || context.cohort === 'term_neonate_infant'
      ? 18.0
      : context.cohort === 'pediatric_1_10y'
        ? 12.0
        : context.cohort === 'adolescent_11_17y'
          ? 8.0
          : hasStrictAdultGirCap
            ? 4.0
            : 5.0;
  if (input.peakGirMgKgMin > girCeiling + 1e-4) {
    alerts.push({
      code: 'GIR_CEILING_EXCEEDED',
      tier: 'CRITICAL_WARNING',
      title: 'Glucose Infusion Rate (GIR) Ceiling Exceeded',
      message: `Peak GIR is ${input.peakGirMgKgMin.toFixed(2)} mg/kg/min (ceiling ${girCeiling.toFixed(1)} mg/kg/min).`,
      action:
        'Reduce dextrose or lengthen infusion duration to prevent hyperglycemia and hepatic steatosis.',
      sourceCitation: 'ASPEN PN Dosing 1-Sheet (2020)',
    });
  }

  // 15. PRETERM_AA_CEILING
  if (context.cohort === 'preterm_neonate') {
    if (
      (input.isPretermDay1 && input.aminoAcidsGKgDay > 3.0 + 1e-4) ||
      input.aminoAcidsGKgDay > 3.5 + 1e-4
    ) {
      alerts.push({
        code: 'PRETERM_AA_CEILING',
        tier: 'CRITICAL_WARNING',
        title: 'Preterm Neonate AA Ceiling Exceeded (2023 ASPEN)',
        message: `Ordered AA is ${input.aminoAcidsGKgDay.toFixed(2)} g/kg/d (2023 ASPEN ceiling: <= 3.0 Day 1, <= 3.5 max).`,
        action: 'Reduce preterm parenteral amino acids within 2023 ASPEN limits.',
        sourceCitation: '2023 ASPEN Preterm Infant Guidelines (JPEN 2023;47:830-858)',
      });
    }
  }

  // 16. REFEEDING_PROTOCOL_CHECK (da Silva et al., NCP 2020: Day 1 100-150 g/d dextrose or 10-20 kcal/kg/d)
  const hasRefeedingLabRisk =
    (labs.phosphorusMgPerDl !== undefined && labs.phosphorusMgPerDl < 2.0) ||
    (labs.potassiumMeqPerL !== undefined && labs.potassiumMeqPerL < 3.0) ||
    (labs.magnesiumMgPerDl !== undefined && labs.magnesiumMgPerDl < 1.3);
  const isRefeedingActive =
    context.cohort === 'adult_refeeding_risk' ||
    effectiveMods.includes('adult_refeeding_risk') ||
    Boolean(context.isSevereRefeedingRisk) ||
    hasRefeedingLabRisk;
  const maxChoDay1 = 150;
  if (
    isRefeedingActive &&
    (hasRefeedingLabRisk ||
      input.totalEnergyKcalKgDay > 20 + 1e-4 ||
      input.totalDailyChoGramsInclDrips > maxChoDay1 + 1e-4 ||
      input.thiamineMg < 100)
  ) {
    alerts.push({
      code: 'REFEEDING_PROTOCOL_CHECK',
      tier: 'CRITICAL_WARNING',
      title: 'Refeeding Syndrome Protocol Check',
      message:
        'Refeeding risk active (da Silva et al., 2020): Day-1 target is 100-150 g/day dextrose (or 10-20 kcal/kg/day) incl. IV drips + Thiamine 100 mg; Day-1 dextrose > 150 g/day or unaddressed K/P/Mg deficit requires adjustment.',
      action:
        'Replete low K/P/Mg prior to PN start, keep Day-1 dextrose 100-150 g/day (10-20 kcal/kg/d), include Thiamine 100 mg, and reduce dextrose/energy by 50% if electrolytes drop precipitously.',
      sourceCitation: 'ASPEN Refeeding Consensus (da Silva et al., NCP 2020)',
    });
  }

  // 17 & 18. CHOLESTASIS_TRACE_HOLD / ISOLATED_ALK_PHOS_KEEP_TRACE
  const isCholestatic =
    (labs.directBilirubinMgPerDl !== undefined && labs.directBilirubinMgPerDl > 2.0) ||
    (labs.totalBilirubinMgPerDl !== undefined && labs.totalBilirubinMgPerDl >= 2.5);
  const activeTraceOrders = getEffectiveTraceElementOrders({
    traceElementId: input.traceElementId,
    traceElementVolumeMl: input.traceElementVolumeMl,
    traceElementOrders: input.traceElementOrders,
  });
  const hasCholestasisRestrictedTrace = activeTraceOrders.some(
    (item) =>
      item.doseMl > 0 &&
      (item.productId === 'tralement' ||
        item.productId === 'multrys' ||
        item.productId === 'cupric-chloride' ||
        item.productId === 'manganese-chloride'),
  );
  if (isCholestatic && hasCholestasisRestrictedTrace) {
    alerts.push({
      code: 'CHOLESTASIS_TRACE_HOLD',
      tier: 'CLINICAL_ADVISORY',
      title: 'Hepatobiliary Cholestasis — Hold Multi-Trace (Cu/Mn)',
      message: `Direct Bili (${labs.directBilirubinMgPerDl ?? 'N/A'}) > 2.0 or Total Bili (${labs.totalBilirubinMgPerDl ?? 'N/A'}) >= 2.5 mg/dL with multi-trace active.`,
      action:
        'Hold Tralement/Multrys (Cu/Mn accumulate in cholestasis) and provide individual Zinc + Selenium.',
      sourceCitation: 'ASPEN PN Dosing 1-Sheet (2020); Tralement/Multrys PIs',
    });
  } else if (
    !isCholestatic &&
    labs.alkalinePhosphataseUPerL !== undefined &&
    labs.alkalinePhosphataseUPerL > 150
  ) {
    alerts.push({
      code: 'ISOLATED_ALK_PHOS_KEEP_TRACE',
      tier: 'INFO',
      title: 'Isolated Alkaline Phosphatase Elevation — Keep Trace Elements',
      message: `Alk Phos is elevated (${labs.alkalinePhosphataseUPerL} U/L) with normal bilirubin (Total < 2.5 & Direct <= 2.0 mg/dL).`,
      action:
        'Keep standard trace elements; isolated Alk Phos is often bone-derived (confirm hepatic origin via GGT/5-nucleotidase first).',
      sourceCitation: 'ASPEN Trace Element Clinical Pearl',
    });
  }

  // 19. EFAD_RISK
  if (input.efadResult && !input.efadResult.meetsEfadThreshold) {
    alerts.push({
      code: 'EFAD_RISK',
      tier: 'CLINICAL_ADVISORY',
      title: 'Essential Fatty Acid Deficiency (EFAD) Risk',
      message: input.efadResult.rationale,
      action:
        'Increase ILE dose to meet product-specific EFAD floor or monitor fatty acid profile if prolonged > 7-14 days.',
      sourceCitation: 'ASPEN Adult ILE Safety Table 7 (2020)',
    });
  }

  // 20. SEPARATE_ILE_HANG_TIME
  const isSeparateIle =
    input.modality === 'mcb_2chamber' || input.modality === 'custom_2in1';
  if (
    isSeparateIle &&
    (input.ileLipidGramsDay ?? 0) > 0 &&
    (input.ileSeparateInfusionHours ?? 0) > 12
  ) {
    alerts.push({
      code: 'SEPARATE_ILE_HANG_TIME',
      tier: 'CLINICAL_ADVISORY',
      title: 'Separate ILE 12-Hour Hang-Time Limit',
      message: `Separate ILE is ordered over ${input.ileSeparateInfusionHours} hours (> 12 hr single-container max).`,
      action: 'Dispense in 2 divided containers/syringes hung q12h with tubing change at 12 hr.',
      sourceCitation: 'ASPEN 2014/2020 ILE Hang-Time Standard',
    });
  }

  return alerts;
}

export interface UniversalAdministrationStandards {
  filterSpec: string;
  filterPlacement: string;
  pnHangTimeHours: number;
  ileHangTimeHours: number;
  tubingMaterial: string;
  photoprotectionRequired: boolean;
  photoprotectionNote: string;
  budStandard: string;
  pharmacyDisclaimer: string;
}

export function getUniversalAdministrationStandards(
  cohort: PatientCohort,
  modality: PnDeliveryModality,
  route: VascularAccessRoute,
): UniversalAdministrationStandards {
  const isNeonate = cohort === 'preterm_neonate' || cohort === 'term_neonate_infant';
  const hasYSiteIle = modality === 'mcb_2chamber' || modality === 'custom_2in1';

  return {
    filterSpec: 'Single 1.2-micron air-eliminating in-line filter (NEVER 0.22-micron on lipids)',
    filterPlacement: hasYSiteIle
      ? `Below the Y-site, closest to the ${route} catheter hub`
      : `Closest to the ${route} catheter hub`,
    pnHangTimeHours: 24,
    ileHangTimeHours: 12,
    tubingMaterial: 'DEHP-free administration sets required for all ILE and TNA infusions',
    photoprotectionRequired: isNeonate,
    photoprotectionNote: isNeonate
      ? 'MANDATORY: Complete light protection (amber overwrap bag + amber DEHP-free tubing) for neonatal/preterm PN & ILE.'
      : 'Recommended for light-sensitive admixed components per manufacturer PI.',
    budStandard: 'USP <797>: <= 30 hr at 25C or <= 9 days refrigerated (2-8C) + 24 hr infusion.',
    pharmacyDisclaimer:
      'Decision-support only; final Ca-Phos solubility curves, TNA stability, and Y-site compatibility require institutional pharmacist verification.',
  };
}
