import type {
  ElectrolyteSaltBreakdown,
  PatientClinicalContext,
  PnDeliveryModality,
} from '../types/pn';
import type { NoteTemplateStatements } from '../types/preferences';
import type { SafetyAlert } from '../types/safety';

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
  noteFormat?: RdNoteFormat;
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

  const lines: string[] = [
    input.templates.headerStatement,
    `Modality: ${input.regimenLabel} (${input.modality}) | Route: ${input.context.route.toUpperCase()} | Dosing Wt: ${wt.toFixed(1)} kg`,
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
    lines.push(
      `Salts: KPhos ${s.kPhosMl.toFixed(2)} mL | NaPhos ${s.naPhosMl.toFixed(2)} mL | KCl ${s.kClMl.toFixed(2)} mL | KAc ${s.kAcetateMl.toFixed(2)} mL | NaCl ${s.naClMl.toFixed(2)} mL | NaAc ${s.naAcetateMl.toFixed(2)} mL | MgSO4 ${s.mgSulfateMl.toFixed(2)} mL | CaGluc ${s.caGluconateMl.toFixed(2)} mL`,
    );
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

  const ileDetail =
    input.ileSeparateVolumeMl !== undefined &&
    input.ileSeparateVolumeMl > 0 &&
    input.ileSeparateRateMlHr !== undefined
      ? ` Separate ILE: ${input.ileSeparateVolumeMl.toFixed(0)} mL/d at ${input.ileSeparateRateMlHr.toFixed(1)} mL/hr (${input.ileSeparateInfusionHours ?? 12} hr).`
      : '';

  const additivesDetail = input.additivesSummary
    ? ` Additives: ${input.additivesSummary}.`
    : '';

  const alertsDetail =
    input.alerts.length > 0
      ? ` Safety Guardrails (${input.alerts.length}): ${input.alerts.map((a) => `[${a.tier}] ${a.code}`).join(', ')}.`
      : '';

  if (format === 'soap') {
    const lines: string[] = [
      `S/O: ${input.templates.indicationPrefix} Cohort=${input.context.cohort}; Dosing Wt=${wt.toFixed(1)} kg; Access=${input.context.route.toUpperCase()}; Osmolarity=${Math.round(input.osmolarityMOsmPerL)} mOsm/L.`,
      `A: Estimated PN delivery ${Math.round(input.totalKcal)} kcal/day (${totalKcalKg.toFixed(1)} kcal/kg/d) and ${input.aminoAcidsGrams.toFixed(1)} g protein (${aaGKg.toFixed(2)} g/kg/d) with GIR ${input.girMgKgMin.toFixed(2)} mg/kg/min and ${input.lipidGrams.toFixed(1)} g lipid (${lipidGKg.toFixed(2)} g/kg/d).${alertsDetail}`,
      `P: Initiate/continue ${input.regimenLabel} (${input.totalVolumeMl.toFixed(0)} mL over ${input.infusionDurationHours} hr @ ${bagRateMlHr.toFixed(1)} mL/hr${input.cyclingSummary ? `; ${input.cyclingSummary}` : ''}).${ileDetail}${additivesDetail}`,
      `Monitoring: ${input.templates.monitoringStatement}`,
      input.templates.filterAndHangTimeFooter,
      input.templates.pharmacyVerificationDisclaimer,
    ];
    return lines.join('\n');
  }

  const lines: string[] = [
    `${input.templates.indicationPrefix} ${input.context.cohort} (Dosing Wt: ${wt.toFixed(1)} kg, Route: ${input.context.route}).`,
    `PN Regimen: ${input.regimenLabel} (${input.totalVolumeMl.toFixed(0)} mL over ${input.infusionDurationHours} hr @ ${bagRateMlHr.toFixed(1)} mL/hr${input.cyclingSummary ? `; ${input.cyclingSummary}` : ''}) providing ${Math.round(input.totalKcal)} kcal/day (${totalKcalKg.toFixed(1)} kcal/kg/d), ${input.aminoAcidsGrams.toFixed(1)} g protein (${aaGKg.toFixed(2)} g/kg/d), GIR ${input.girMgKgMin.toFixed(2)} mg/kg/min, and ${input.lipidGrams.toFixed(1)} g lipid (${lipidGKg.toFixed(2)} g/kg/d); Osmolarity ${Math.round(input.osmolarityMOsmPerL)} mOsm/L.${ileDetail}${additivesDetail}${alertsDetail}`,
    `Monitoring & Evaluation: ${input.templates.monitoringStatement}`,
    input.templates.filterAndHangTimeFooter,
    input.templates.pharmacyVerificationDisclaimer,
  ];
  return lines.join('\n');
}
