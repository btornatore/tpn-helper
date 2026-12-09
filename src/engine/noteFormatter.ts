import type {
  AdditiveOrders,
  ElectrolyteSaltBreakdown,
  PatientClinicalContext,
  PnDeliveryModality,
  TraceElementOrderItem,
} from '../types/pn';
import type { NoteTemplateStatements } from '../types/preferences';
import type { SafetyAlert } from '../types/safety';
import {
  formatTraceElementOrderLabel,
  getEffectiveTraceElementOrders,
} from './customCompounding';
import { formatElectrolyteSaltSummaryMeqPrimary } from './electrolyteBalancer';

export type RdNoteFormat = 'adime' | 'soap';

export interface OrderSummaryInput {
  context: PatientClinicalContext;
  modality: PnDeliveryModality;
  regimenLabel: string;
  totalVolumeMl: number;
  infusionDurationHours: number;
  aminoAcidsGrams: number;
  dextroseHydrousGrams: number;
  lipidGrams: number;
  totalKcal: number;
  girMgKgMin: number;
  osmolarityMOsmPerL: number;
  saltBreakdown?: ElectrolyteSaltBreakdown;
  alerts: SafetyAlert[];
  templates: NoteTemplateStatements;
  dextroseAnhydrousGrams?: number;
  pnKcal?: number;
  concomitantKcal?: number;
  ileSeparateVolumeMl?: number;
  ileSeparateRateMlHr?: number;
  ileSeparateInfusionHours?: number;
  ileSeparateContainersPerDay?: number;
  cyclingSummary?: string;
  additivesSummary?: string;
  mcbElectrolytesSummary?: string;
  mcbElectrolytes?: {
    sodiumMeq: number;
    potassiumMeq: number;
    magnesiumMeq: number;
    calciumMeq: number;
    phosphateMmol: number;
    acetateMeq: number;
    chlorideMeq: number;
  };
  additives?: AdditiveOrders;
  traceElementOrders?: TraceElementOrderItem[];
  noteFormat?: RdNoteFormat;
}

function formatClinicalConditionLabel(context: PatientClinicalContext): string {
  const mods = context.activeModifiers;
  if (mods && mods.length > 0) {
    return mods.join(' + ');
  }
  return context.cohort;
}

/**
 * Generates a copy-ready Markdown table for electrolytes (mEq primary) and
 * micronutrient/pharmacologic additives, keeping the main progress note prose scannable.
 */
export function formatAdditivesMarkdownTable(input: OrderSummaryInput): string {
  const rows: [string, string, string, string][] = [];

  if (input.saltBreakdown) {
    const s = input.saltBreakdown;
    if (s.kPhosPhosphateMmol > 1e-6) {
      rows.push([
        'Electrolyte',
        'Potassium Phosphate',
        `${s.kPhosPhosphateMmol.toFixed(1)} mmol P / ${s.kPhosPotassiumMeq.toFixed(1)} mEq K`,
        `${s.kPhosMl.toFixed(2)} mL`,
      ]);
    }
    if (s.naPhosPhosphateMmol > 1e-6) {
      rows.push([
        'Electrolyte',
        'Sodium Phosphate',
        `${s.naPhosPhosphateMmol.toFixed(1)} mmol P / ${s.naPhosSodiumMeq.toFixed(1)} mEq Na`,
        `${s.naPhosMl.toFixed(2)} mL`,
      ]);
    }
    if (s.kClMeq > 1e-6) {
      rows.push(['Electrolyte', 'Potassium Chloride', `${s.kClMeq.toFixed(1)} mEq`, `${s.kClMl.toFixed(2)} mL`]);
    }
    if (s.kAcetateMeq > 1e-6) {
      rows.push(['Electrolyte', 'Potassium Acetate', `${s.kAcetateMeq.toFixed(1)} mEq`, `${s.kAcetateMl.toFixed(2)} mL`]);
    }
    if (s.naClMeq > 1e-6) {
      rows.push(['Electrolyte', 'Sodium Chloride', `${s.naClMeq.toFixed(1)} mEq`, `${s.naClMl.toFixed(2)} mL`]);
    }
    if (s.naAcetateMeq > 1e-6) {
      rows.push(['Electrolyte', 'Sodium Acetate', `${s.naAcetateMeq.toFixed(1)} mEq`, `${s.naAcetateMl.toFixed(2)} mL`]);
    }
    if (s.mgSulfateMeq > 1e-6) {
      rows.push(['Electrolyte', 'Magnesium Sulfate', `${s.mgSulfateMeq.toFixed(1)} mEq`, `${s.mgSulfateMl.toFixed(2)} mL`]);
    }
    if (s.caGluconateMeq > 1e-6) {
      rows.push(['Electrolyte', 'Calcium Gluconate', `${s.caGluconateMeq.toFixed(1)} mEq`, `${s.caGluconateMl.toFixed(2)} mL`]);
    }
    rows.push([
      'Acid-Base',
      'Total Cl : Acetate',
      `${s.totalChlorideMeq.toFixed(1)} mEq Cl / ${s.totalAcetateMeq.toFixed(1)} mEq Ac`,
      `Added salts: ${s.addedSaltChlorideMeq.toFixed(1)} Cl / ${s.addedSaltAcetateMeq.toFixed(1)} Ac mEq`,
    ]);
  } else if (input.mcbElectrolytes) {
    const m = input.mcbElectrolytes;
    rows.push(['MCB Intrinsic', 'Sodium (Na+)', `${m.sodiumMeq.toFixed(1)} mEq`, 'Fixed in MCB bag']);
    rows.push(['MCB Intrinsic', 'Potassium (K+)', `${m.potassiumMeq.toFixed(1)} mEq`, 'Fixed in MCB bag']);
    rows.push(['MCB Intrinsic', 'Phosphorus', `${m.phosphateMmol.toFixed(1)} mmol`, 'Fixed in MCB bag']);
    rows.push(['MCB Intrinsic', 'Magnesium (Mg2+)', `${m.magnesiumMeq.toFixed(1)} mEq`, 'Fixed in MCB bag']);
    rows.push(['MCB Intrinsic', 'Calcium (Ca2+)', `${m.calciumMeq.toFixed(1)} mEq`, 'Fixed in MCB bag']);
    rows.push([
      'Acid-Base',
      'MCB Cl : Acetate',
      `${m.chlorideMeq.toFixed(1)} mEq Cl / ${m.acetateMeq.toFixed(1)} mEq Ac`,
      'Intrinsic buffer',
    ]);
  } else if (input.mcbElectrolytesSummary) {
    rows.push(['MCB Intrinsic', 'Electrolytes', input.mcbElectrolytesSummary, 'Fixed in MCB bag']);
  }

  if (input.additives) {
    const a = input.additives;
    rows.push(['Vitamin', `MVI (${a.multivitaminId})`, `${a.multivitaminVolumeMl} mL/day`, 'Daily standard']);
    const traceOrders = getEffectiveTraceElementOrders({
      traceElementId: a.traceElementId,
      traceElementVolumeMl: a.traceElementVolumeMl,
      traceElementOrders: input.traceElementOrders ?? a.traceElementOrders,
    });
    if (traceOrders.length === 0) {
      rows.push(['Trace Element', 'None / Held', '0 mL/day', 'Trace elements held']);
    } else {
      for (const item of traceOrders) {
        rows.push([
          'Trace Element',
          item.productId,
          formatTraceElementOrderLabel(item),
          `${item.doseMl.toFixed(1)} mL/day`,
        ]);
      }
    }
    if (a.regularInsulinUnits > 0) {
      rows.push(['Additive', 'Regular Insulin', `${a.regularInsulinUnits} units/bag`, 'In-bag']);
    }
    if (a.thiamineMg > 0) {
      rows.push(['Additive', 'Thiamine HCl', `${a.thiamineMg} mg/day`, 'Refeeding / B1']);
    }
    if (a.famotidineMg > 0) {
      rows.push(['Additive', 'Famotidine', `${a.famotidineMg} mg/day`, 'H2RA']);
    }
    if (a.folicAcidMg > 0) {
      rows.push(['Additive', 'Folic Acid', `${a.folicAcidMg} mg/day`, 'Supplement']);
    }
    if (a.phytonadioneMg > 0) {
      rows.push(['Additive', 'Phytonadione (Vit K1)', `${a.phytonadioneMg} mg/day`, 'Supplement']);
    }
    if (a.extraZincMg > 0) {
      rows.push(['Additive', 'Extra Elemental Zinc', `${a.extraZincMg} mg/day`, 'GI / wound loss']);
    }
    if (a.extraSeleniumMcg > 0) {
      rows.push(['Additive', 'Extra Selenium', `${a.extraSeleniumMcg} mcg/day`, 'Supplement']);
    }
  } else if (input.additivesSummary) {
    rows.push(['Additives', 'MVI, Trace & Additives', input.additivesSummary, 'Daily']);
  }

  const header = [
    '| Category | Ingredient | Dose (Primary) | Compounding / Note |',
    '| :--- | :--- | :--- | :--- |',
  ];
  const body = rows.map(
    ([cat, ing, dose, note]) => `| ${cat} | ${ing} | ${dose} | ${note} |`,
  );
  return [...header, ...body].join('\n');
}

/**
 * Zero-PHI EHR Order Summary & RD Progress Note Formatter.
 * Never includes patient name, MRN, DOB, room number, or date of service.
 */
export function formatEhrOrderSummary(input: OrderSummaryInput): string {
  const wt = Math.max(0.1, input.context.effectiveDosingWeightKg);
  const bagRateMlHr = input.totalVolumeMl / Math.max(1, input.infusionDurationHours);
  const aaGKg = input.aminoAcidsGrams / wt;
  const lipidGKg = input.lipidGrams / wt;
  const totalKcalKg = input.totalKcal / wt;

  const dexText =
    input.dextroseAnhydrousGrams !== undefined
      ? `${input.dextroseHydrousGrams.toFixed(1)} g hydrous (${input.dextroseAnhydrousGrams.toFixed(1)} g anhydrous)`
      : `${input.dextroseHydrousGrams.toFixed(1)} g`;

  const energyParts: string[] = [
    `${Math.round(input.totalKcal)} kcal/day (${totalKcalKg.toFixed(1)} kcal/kg/d)`,
  ];
  if (
    input.pnKcal !== undefined &&
    input.concomitantKcal !== undefined &&
    input.concomitantKcal > 0
  ) {
    energyParts.push(
      `PN ${Math.round(input.pnKcal)} kcal + Concomitant drips ${Math.round(input.concomitantKcal)} kcal`,
    );
  }

  const conditionLabel = formatClinicalConditionLabel(input.context);

  const lines: string[] = [
    input.templates.headerStatement,
    `Condition: ${conditionLabel} | Modality: ${input.regimenLabel} (${input.modality}) | Route: ${input.context.route.toUpperCase()} | Dosing Wt: ${wt.toFixed(1)} kg`,
    `PN Bag Volume & Rate: ${input.totalVolumeMl.toFixed(0)} mL over ${input.infusionDurationHours} hr (${bagRateMlHr.toFixed(1)} mL/hr)${input.cyclingSummary ? ` | ${input.cyclingSummary}` : ''}`,
  ];

  if (
    input.ileSeparateVolumeMl !== undefined &&
    input.ileSeparateVolumeMl > 0 &&
    input.ileSeparateRateMlHr !== undefined
  ) {
    const ileHours = input.ileSeparateInfusionHours ?? 12;
    const containers = input.ileSeparateContainersPerDay ?? (ileHours > 12 ? 2 : 1);
    lines.push(
      `Separate ILE: ${input.ileSeparateVolumeMl.toFixed(0)} mL/day over ${ileHours} hr (${input.ileSeparateRateMlHr.toFixed(1)} mL/hr) | ${containers} container(s)/day (max 12h hang time/container)`,
    );
  }

  lines.push(
    `Macros: AA ${input.aminoAcidsGrams.toFixed(1)} g (${aaGKg.toFixed(2)} g/kg/d) | Dex ${dexText} (GIR ${input.girMgKgMin.toFixed(2)} mg/kg/min) | Lipid ${input.lipidGrams.toFixed(1)} g (${lipidGKg.toFixed(2)} g/kg/d)`,
  );
  lines.push(
    `Energy: ${energyParts.join(' — ')} | Osmolarity: ${Math.round(input.osmolarityMOsmPerL)} mOsm/L`,
  );

  if (input.saltBreakdown) {
    const s = input.saltBreakdown;
    lines.push(`Salts: ${formatElectrolyteSaltSummaryMeqPrimary(s)}`);
    lines.push(
      `Acid-Base: Added Cl ${s.addedSaltChlorideMeq.toFixed(1)} mEq | Added Ac ${s.addedSaltAcetateMeq.toFixed(1)} mEq | Total Ac (incl. AA) ${s.totalAcetateMeq.toFixed(1)} mEq`,
    );
  } else if (input.mcbElectrolytesSummary) {
    lines.push(`MCB Electrolytes: ${input.mcbElectrolytesSummary}`);
  }

  if (input.additivesSummary) {
    lines.push(`Additives: ${input.additivesSummary}`);
  }

  if (input.alerts.length > 0) {
    lines.push(
      `Active Alerts (${input.alerts.length}): ${input.alerts.map((a) => `[${a.tier}] ${a.code}`).join(', ')}`,
    );
  }

  lines.push(input.templates.filterAndHangTimeFooter);
  lines.push(input.templates.pharmacyVerificationDisclaimer);
  return lines.join('\n');
}

export function formatRdProgressNote(input: OrderSummaryInput): string {
  const wt = Math.max(0.1, input.context.effectiveDosingWeightKg);
  const bagRateMlHr = input.totalVolumeMl / Math.max(1, input.infusionDurationHours);
  const totalKcalKg = input.totalKcal / wt;
  const aaGKg = input.aminoAcidsGrams / wt;
  const lipidGKg = input.lipidGrams / wt;
  const format: RdNoteFormat = input.noteFormat ?? 'adime';

  const conditionLabel = formatClinicalConditionLabel(input.context);

  const ileDetail =
    input.ileSeparateVolumeMl !== undefined &&
    input.ileSeparateVolumeMl > 0 &&
    input.ileSeparateRateMlHr !== undefined
      ? ` Separate ILE: ${input.ileSeparateVolumeMl.toFixed(0)} mL/day @ ${input.ileSeparateRateMlHr.toFixed(1)} mL/hr (${input.ileSeparateInfusionHours ?? 12} hr).`
      : '';

  const additivesDetail = input.additivesSummary
    ? ` Micronutrients & Additives: ${input.additivesSummary}.`
    : '';

  const alertsDetail =
    input.alerts.length > 0
      ? ` Active Safety Checks (${input.alerts.length}): ${input.alerts.map((a) => `[${a.tier}] ${a.title}`).join('; ')}.`
      : '';

  if (format === 'soap') {
    const lines: string[] = [
      `S/O: ${input.templates.indicationPrefix} Condition=${conditionLabel}; Dosing Wt=${wt.toFixed(1)} kg; Access=${input.context.route.toUpperCase()}; Osmolarity=${Math.round(input.osmolarityMOsmPerL)} mOsm/L.`,
      `A: Target PN delivery ${Math.round(input.totalKcal)} kcal/day (${totalKcalKg.toFixed(1)} kcal/kg/d), ${input.aminoAcidsGrams.toFixed(1)} g protein (${aaGKg.toFixed(2)} g/kg/d), GIR ${input.girMgKgMin.toFixed(2)} mg/kg/min, ${input.lipidGrams.toFixed(1)} g lipid (${lipidGKg.toFixed(2)} g/kg/d).${alertsDetail}`,
      `P: Initiate/continue ${input.regimenLabel} (${input.totalVolumeMl.toFixed(0)} mL over ${input.infusionDurationHours} hr @ ${bagRateMlHr.toFixed(1)} mL/hr${input.cyclingSummary ? `; ${input.cyclingSummary}` : ''}).${ileDetail}${additivesDetail}`,
      `Monitoring: ${input.templates.monitoringStatement}`,
      input.templates.filterAndHangTimeFooter,
      input.templates.pharmacyVerificationDisclaimer,
    ];
    return lines.join('\n');
  }

  const lines: string[] = [
    `${input.templates.indicationPrefix} ${conditionLabel} (Dosing Wt: ${wt.toFixed(1)} kg, Access: ${input.context.route.toUpperCase()}).`,
    `PN Prescription: ${input.regimenLabel} (${input.totalVolumeMl.toFixed(0)} mL over ${input.infusionDurationHours} hr @ ${bagRateMlHr.toFixed(1)} mL/hr${input.cyclingSummary ? `; ${input.cyclingSummary}` : ''}) delivering ${Math.round(input.totalKcal)} kcal/day (${totalKcalKg.toFixed(1)} kcal/kg/d), ${input.aminoAcidsGrams.toFixed(1)} g protein (${aaGKg.toFixed(2)} g/kg/d), GIR ${input.girMgKgMin.toFixed(2)} mg/kg/min, and ${input.lipidGrams.toFixed(1)} g lipid (${lipidGKg.toFixed(2)} g/kg/d); Osmolarity ${Math.round(input.osmolarityMOsmPerL)} mOsm/L.${ileDetail}${additivesDetail}${alertsDetail}`,
    `Monitoring & Evaluation: ${input.templates.monitoringStatement}`,
    input.templates.filterAndHangTimeFooter,
    input.templates.pharmacyVerificationDisclaimer,
  ];
  return lines.join('\n');
}
