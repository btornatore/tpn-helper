import { formatElectrolyteSaltSummaryMeqPrimary } from '../engine/electrolyteBalancer';
import type { PnCalculationBundle } from '../hooks/usePnCalculation';
import type { PatientClinicalContext, PatientCohort, DosingWeightBasis } from '../types/pn';
import type { NoteTemplateStatements } from '../types/preferences';
import { NOTE_BLOCKS_SCHEMA_VERSION, NOTE_STUDIO_SCHEMA_VERSION } from './storage';
import type {
  NoteLayoutConfig,
  NoteProfileId,
  NoteProfileMeta,
  NoteStudioConfig,
  NoteTokenDefinition,
  SmartPillDefinition,
} from './types';

export const PN_NOTE_PROFILES: NoteProfileMeta[] = [
  {
    id: 'adult_central',
    label: 'Adult Central TPN',
    description: 'Standard adult central-line parenteral nutrition ADIME notes',
  },
  {
    id: 'adult_icu',
    label: 'Adult ICU PN',
    description: 'Critical care PN with concomitant drips, insulin, and intensive lab monitoring',
  },
  {
    id: 'adult_peripheral',
    label: 'Peripheral / Midline PPN',
    description: 'Peripheral & midline PN emphasizing osmolarity limits (≤900 mOsm/L) and vein safety',
  },
  {
    id: 'soap_concise',
    label: 'SOAP Progress Note',
    description: 'Concise S/O, A, P format for multidisciplinary floor and ICU rounds',
  },
];

export const PN_TOKEN_CATEGORIES = [
  'Patient & Access',
  'PN Regimen & Rates',
  'Macros & Energy',
  'Electrolytes & Additives',
  'Safety & Monitoring',
] as const;

const ICU_COHORTS: ReadonlySet<PatientCohort> = new Set([
  'adult_icu_sepsis_trauma',
  'adult_tbi',
  'adult_burns',
  'adult_open_abdomen',
  'adult_crrt',
]);

export function resolveActiveNoteProfile(
  context: Pick<PatientClinicalContext, 'cohort' | 'route' | 'activeModifiers'>,
): NoteProfileId {
  if (context.route === 'peripheral' || context.route === 'midline') {
    return 'adult_peripheral';
  }
  if (
    ICU_COHORTS.has(context.cohort) ||
    Boolean(context.activeModifiers?.some((m) => ICU_COHORTS.has(m)))
  ) {
    return 'adult_icu';
  }
  return 'adult_central';
}

export const PN_NOTE_TOKENS: NoteTokenDefinition[] = [
  // Patient & Access (Tier 1 Raw)
  { key: 'cohort', label: 'Clinical Cohort', category: 'Patient & Access', example: 'Adult Stable', tier: 'raw' },
  { key: 'dosing_weight_kg', label: 'Dosing Weight (kg)', category: 'Patient & Access', example: '70.0', tier: 'raw' },
  { key: 'dosing_weight_basis', label: 'Weight Basis', category: 'Patient & Access', example: 'Actual BW', tier: 'raw' },
  { key: 'bmi', label: 'BMI (kg/m²)', category: 'Patient & Access', example: '22.9', tier: 'raw' },
  { key: 'route', label: 'Vascular Access', category: 'Patient & Access', example: 'CENTRAL', tier: 'raw' },
  { key: 'concomitant_kcal', label: 'Concomitant Drips kcal', category: 'Patient & Access', example: '264', tier: 'raw' },
  { key: 'concomitant_volume_ml', label: 'Concomitant Drips mL', category: 'Patient & Access', example: '240', tier: 'raw' },
  { key: 'concomitant_summary', label: 'Concomitant Drips Summary', category: 'Patient & Access', example: '264 kcal/day, 240 mL/day', tier: 'raw' },

  // PN Regimen & Rates (Tier 1 Raw)
  { key: 'regimen_label', label: 'Regimen Name', category: 'PN Regimen & Rates', example: 'Custom 2-in-1 + Separate ILE', tier: 'raw' },
  { key: 'modality', label: 'PN Modality', category: 'PN Regimen & Rates', example: 'Custom 2-in-1', tier: 'raw' },
  { key: 'total_volume_ml', label: 'Bag Volume (mL)', category: 'PN Regimen & Rates', example: '2000', tier: 'raw' },
  { key: 'infusion_hours', label: 'Infusion Hours', category: 'PN Regimen & Rates', example: '24', tier: 'raw' },
  { key: 'bag_rate_ml_hr', label: 'Bag Rate (mL/hr)', category: 'PN Regimen & Rates', example: '83.3', tier: 'raw' },
  { key: 'cycling_protocol', label: 'Cycling Protocol', category: 'PN Regimen & Rates', example: 'Stanford 2h Ramp', tier: 'raw' },
  { key: 'peak_rate_ml_hr', label: 'Peak Rate (mL/hr)', category: 'PN Regimen & Rates', example: '190.5', tier: 'raw' },
  { key: 'peak_gir_mg_kg_min', label: 'Peak GIR (mg/kg/min)', category: 'PN Regimen & Rates', example: '4.80', tier: 'raw' },
  { key: 'ile_separate_volume_ml', label: 'Separate ILE Volume (mL)', category: 'PN Regimen & Rates', example: '250', tier: 'raw' },
  { key: 'ile_separate_rate_ml_hr', label: 'Separate ILE Rate (mL/hr)', category: 'PN Regimen & Rates', example: '20.8', tier: 'raw' },
  { key: 'ile_separate_containers', label: 'Separate ILE Containers/d', category: 'PN Regimen & Rates', example: '1', tier: 'raw' },

  // Macros & Energy (Tier 1 Raw)
  { key: 'total_kcal', label: 'Total kcal/day', category: 'Macros & Energy', example: '1710', tier: 'raw' },
  { key: 'total_kcal_kg', label: 'Total kcal/kg/day', category: 'Macros & Energy', example: '24.4', tier: 'raw' },
  { key: 'pn_kcal', label: 'PN-Only kcal/day', category: 'Macros & Energy', example: '1710', tier: 'raw' },
  { key: 'amino_acids_g', label: 'Amino Acids (g/day)', category: 'Macros & Energy', example: '90.0', tier: 'raw' },
  { key: 'aa_g_kg', label: 'AA (g/kg/day)', category: 'Macros & Energy', example: '1.29', tier: 'raw' },
  { key: 'dextrose_hydrous_g', label: 'Dextrose Hydrous (g/day)', category: 'Macros & Energy', example: '250.0', tier: 'raw' },
  { key: 'dextrose_anhydrous_g', label: 'Dextrose Anhydrous (g/day)', category: 'Macros & Energy', example: '227.3', tier: 'raw' },
  { key: 'gir_mg_kg_min', label: '24h GIR (mg/kg/min)', category: 'Macros & Energy', example: '2.48', tier: 'raw' },
  { key: 'lipid_g', label: 'Lipid (g/day)', category: 'Macros & Energy', example: '50.0', tier: 'raw' },
  { key: 'lipid_g_kg', label: 'Lipid (g/kg/day)', category: 'Macros & Energy', example: '0.71', tier: 'raw' },
  { key: 'osmolarity_mosm_l', label: 'Osmolarity (mOsm/L)', category: 'Macros & Energy', example: '1120', tier: 'raw' },

  // Electrolytes & Additives (Tier 1 Raw)
  { key: 'electrolytes_summary', label: 'Electrolytes & Salts', category: 'Electrolytes & Additives', example: 'KPhos 10.00 mL, KCl 21.0 mL, NaCl 17.5 mL...', tier: 'raw' },
  { key: 'acid_base_summary', label: 'Acid-Base (Cl:Ac)', category: 'Electrolytes & Additives', example: 'Added Cl 40.0 mEq, Added Ac 40.0 mEq', tier: 'raw' },
  { key: 'additives_summary', label: 'MVI, Trace & Additives', category: 'Electrolytes & Additives', example: 'MVI infuvite-adult (10 mL) | Trace: Tralement (1.0 mL)', tier: 'raw' },
  { key: 'additives_table_md', label: 'Additives Markdown Table', category: 'Electrolytes & Additives', example: '| Category | Ingredient | Dose | ... |', tier: 'raw' },
  { key: 'insulin_guidance', label: 'In-Bag Insulin Guidance', category: 'Electrolytes & Additives', example: 'Regular Insulin 20 units in bag (ICR 1 unit/12.5 g dex)', tier: 'raw' },

  // Safety & Monitoring (Tier 1 Raw)
  { key: 'alerts_summary', label: 'Safety Guardrail Alerts', category: 'Safety & Monitoring', example: '1 active ([WARNING] HIGH_OSMOLARITY)', tier: 'raw' },
  { key: 'ca_phos_status', label: 'Ca-Phos Solubility', category: 'Safety & Monitoring', example: 'COMPATIBLE (Ca 5.0 mEq/L, P 15.0 mmol/L, AA 4.5%)', tier: 'raw' },
  { key: 'tna_status', label: '3-in-1 TNA Stability', category: 'Safety & Monitoring', example: 'COMPATIBLE (AA 4.5%, Dex 12.5%, Lipid 2.5%)', tier: 'raw' },
  { key: 'efad_status', label: 'EFAD Status', category: 'Safety & Monitoring', example: 'Adequate (LA 5.26% kcal)', tier: 'raw' },
  { key: 'header_statement', label: 'Order Header Statement', category: 'Safety & Monitoring', example: 'ASPEN Parenteral Nutrition Order & Clinical Assessment (Zero-PHI)', tier: 'raw' },
  { key: 'indication_prefix', label: 'Indication Prefix', category: 'Safety & Monitoring', example: 'PN Indication & Clinical Summary:', tier: 'raw' },
  { key: 'monitoring_statement', label: 'Monitoring Statement', category: 'Safety & Monitoring', example: 'Monitor daily BMP, Mg, Phos, capillary BG q6h...', tier: 'raw' },
  { key: 'filter_hang_time_footer', label: 'Filter & Hang-Time Footer', category: 'Safety & Monitoring', example: 'Single 1.2-micron air-eliminating in-line filter...', tier: 'raw' },
  { key: 'pharmacy_disclaimer', label: 'Pharmacy Disclaimer', category: 'Safety & Monitoring', example: 'Decision-support only; requires pharmacist verification.', tier: 'raw' },
];

export const RAW_TOKEN_KEYS = new Set(PN_NOTE_TOKENS.map((t) => t.key));

export const DEFAULT_SMART_PILLS: Record<string, SmartPillDefinition> = {
  pn_bag_schedule: {
    key: 'pn_bag_schedule',
    label: 'PN Bag Schedule & Rate',
    category: 'PN Regimen & Rates',
    template:
      '{{regimen_label}} ({{total_volume_ml}} mL over {{infusion_hours}} hr @ {{bag_rate_ml_hr}} mL/hr)',
    isBuiltIn: true,
    isCustomized: false,
  },
  cyclic_ramp_phrase: {
    key: 'cyclic_ramp_phrase',
    label: 'Cyclic Taper / Ramp',
    category: 'PN Regimen & Rates',
    template:
      '{{cycling_protocol}} (Peak {{peak_rate_ml_hr}} mL/hr, Peak GIR {{peak_gir_mg_kg_min}} mg/kg/min)',
    hideIfEmptyToken: 'cycling_protocol',
    isBuiltIn: true,
    isCustomized: false,
  },
  separate_ile_phrase: {
    key: 'separate_ile_phrase',
    label: 'Separate ILE Infusion',
    category: 'PN Regimen & Rates',
    template:
      '{{ile_separate_volume_ml}} mL/day @ {{ile_separate_rate_ml_hr}} mL/hr ({{ile_separate_containers}} container/day, max 12h/container)',
    hideIfEmptyToken: 'ile_separate_volume_ml',
    isBuiltIn: true,
    isCustomized: false,
  },
  macro_delivery_phrase: {
    key: 'macro_delivery_phrase',
    label: 'Macro & Energy Breakdown',
    category: 'Macros & Energy',
    template:
      '{{total_kcal}} kcal/day ({{total_kcal_kg}} kcal/kg/d) | AA {{amino_acids_g}} g ({{aa_g_kg}} g/kg/d) | Dex {{dextrose_hydrous_g}} g (GIR {{gir_mg_kg_min}} mg/kg/min) | Lipid {{lipid_g}} g ({{lipid_g_kg}} g/kg/d) | Osmolarity {{osmolarity_mosm_l}} mOsm/L',
    isBuiltIn: true,
    isCustomized: false,
  },
  concomitant_drips_phrase: {
    key: 'concomitant_drips_phrase',
    label: 'Concomitant Drips (Propofol/D5W)',
    category: 'Patient & Access',
    template:
      'Non-PN Concomitant Drips: {{concomitant_kcal}} kcal/day, {{concomitant_volume_ml}} mL/day (PN-only: {{pn_kcal}} kcal/day)',
    hideIfEmptyToken: 'concomitant_kcal',
    isBuiltIn: true,
    isCustomized: false,
  },
  dex_anhydrous_phrase: {
    key: 'dex_anhydrous_phrase',
    label: 'Dextrose Anhydrous Equivalent',
    category: 'Macros & Energy',
    template: 'Dextrose Anhydrous Equivalent: {{dextrose_anhydrous_g}} g/day',
    hideIfEmptyToken: 'dextrose_anhydrous_g',
    isBuiltIn: true,
    isCustomized: false,
  },
};

export const ALL_KNOWN_PN_TOKEN_KEYS = new Set<string>([
  ...RAW_TOKEN_KEYS,
  ...Object.keys(DEFAULT_SMART_PILLS),
]);

export function cloneSmartPills(
  smartPills?: Record<string, SmartPillDefinition>,
): Record<string, SmartPillDefinition> {
  const source = smartPills ?? DEFAULT_SMART_PILLS;
  const cloned: Record<string, SmartPillDefinition> = {};
  for (const [key, pill] of Object.entries(source)) {
    cloned[key] = {
      ...pill,
      profiles: pill.profiles ? [...pill.profiles] : undefined,
    };
  }
  return cloned;
}

export function getRawTokensForProfile(profileId: NoteProfileId): NoteTokenDefinition[] {
  return PN_NOTE_TOKENS.filter(
    (token) => !token.profiles || token.profiles.includes(profileId),
  );
}

export function getAllTokensForProfile(
  profileId: NoteProfileId,
  smartPills?: Record<string, SmartPillDefinition>,
): NoteTokenDefinition[] {
  const raw = getRawTokensForProfile(profileId);
  const mergedSmart = smartPills ?? DEFAULT_SMART_PILLS;

  const smartTokens: NoteTokenDefinition[] = Object.values(mergedSmart)
    .filter((pill) => !pill.profiles || pill.profiles.includes(profileId))
    .map((pill) => ({
      key: pill.key,
      label: pill.label,
      category: pill.category,
      example: pill.template,
      tier: 'smart' as const,
      profiles: pill.profiles,
    }));

  return [...smartTokens, ...raw];
}

function createAdultCentralBlocks(): NoteLayoutConfig {
  return {
    schemaVersion: NOTE_BLOCKS_SCHEMA_VERSION,
    separator: '\n\n',
    blocks: [
      {
        id: 'indication',
        title: 'Indication & Clinical Assessment',
        enabled: true,
        isBuiltIn: true,
        template:
          '{{indication_prefix}} Cohort: {{cohort}} | Dosing Wt: {{dosing_weight_kg}} kg ({{dosing_weight_basis}}, BMI {{bmi}} kg/m²) | Access: {{route}}.\n{{concomitant_drips_phrase}}',
      },
      {
        id: 'regimen',
        title: 'PN Regimen & Macronutrients',
        enabled: true,
        isBuiltIn: true,
        template:
          'PN Regimen: {{pn_bag_schedule}}.\nCycling: {{cyclic_ramp_phrase}}\nSeparate ILE: {{separate_ile_phrase}}\nMacros & Energy: {{macro_delivery_phrase}}.\n{{dex_anhydrous_phrase}}',
      },
      {
        id: 'electrolytes_additives',
        title: 'Acid-Base, Electrolytes & Additives',
        enabled: true,
        isBuiltIn: true,
        template:
          'Acid-Base: {{acid_base_summary}}\nMicronutrients & Additives: {{additives_summary}}\nIn-Bag Insulin: {{insulin_guidance}}',
      },
      {
        id: 'safety_alerts',
        title: 'Safety Guardrails & Compatibility',
        enabled: true,
        isBuiltIn: true,
        template:
          'Safety Guardrails: {{alerts_summary}}\nCa-Phos Solubility: {{ca_phos_status}}\n3-in-1 TNA Stability: {{tna_status}}\nEFAD Status: {{efad_status}}',
      },
      {
        id: 'monitoring',
        title: 'Monitoring & Evaluation',
        enabled: true,
        isBuiltIn: true,
        template: 'Monitoring & Evaluation: {{monitoring_statement}}',
      },
      {
        id: 'standards_disclaimer',
        title: 'Filter, Hang-Time & Verification Footer',
        enabled: true,
        isBuiltIn: true,
        template: '{{filter_hang_time_footer}}\n{{pharmacy_disclaimer}}',
      },
    ],
  };
}

function createAdultIcuBlocks(): NoteLayoutConfig {
  return {
    schemaVersion: NOTE_BLOCKS_SCHEMA_VERSION,
    separator: '\n\n',
    blocks: [
      {
        id: 'indication',
        title: 'ICU Clinical Context & Concomitant Drips',
        enabled: true,
        isBuiltIn: true,
        template:
          '{{indication_prefix}} ICU Cohort: {{cohort}} | Dosing Wt: {{dosing_weight_kg}} kg ({{dosing_weight_basis}}, BMI {{bmi}} kg/m²) | Access: {{route}}.\n{{concomitant_drips_phrase}}',
      },
      {
        id: 'regimen',
        title: 'ICU PN Prescription & Delivery',
        enabled: true,
        isBuiltIn: true,
        template:
          'PN Regimen: {{pn_bag_schedule}}.\nCycling: {{cyclic_ramp_phrase}}\nSeparate ILE: {{separate_ile_phrase}}\nMacros & Energy: {{macro_delivery_phrase}}.',
      },
      {
        id: 'glycemic_electrolytes',
        title: 'Acid-Base, Additives & Glycemic Control',
        enabled: true,
        isBuiltIn: true,
        template:
          'Acid-Base: {{acid_base_summary}}\nMicronutrients & Additives: {{additives_summary}}\nGlycemic / Insulin: {{insulin_guidance}}',
      },
      {
        id: 'safety_alerts',
        title: 'Compatibility & Critical Care Guardrails',
        enabled: true,
        isBuiltIn: true,
        hideIfEmptyTokens: ['alerts_summary', 'ca_phos_status', 'tna_status'],
        template:
          'Safety Guardrails: {{alerts_summary}}\nCa-Phos Solubility: {{ca_phos_status}}\n3-in-1 TNA Stability: {{tna_status}}\nEFAD Status: {{efad_status}}',
      },
      {
        id: 'monitoring',
        title: 'ICU Monitoring Plan',
        enabled: true,
        isBuiltIn: true,
        template: 'ICU Monitoring: {{monitoring_statement}}',
      },
      {
        id: 'standards_disclaimer',
        title: 'Filter, Hang-Time & Verification Footer',
        enabled: true,
        isBuiltIn: true,
        template: '{{filter_hang_time_footer}}\n{{pharmacy_disclaimer}}',
      },
    ],
  };
}

function createPeripheralPpnBlocks(): NoteLayoutConfig {
  return {
    schemaVersion: NOTE_BLOCKS_SCHEMA_VERSION,
    separator: '\n\n',
    blocks: [
      {
        id: 'indication',
        title: 'Peripheral / Midline Access & Vein Safety',
        enabled: true,
        isBuiltIn: true,
        template:
          '{{indication_prefix}} Cohort: {{cohort}} | Dosing Wt: {{dosing_weight_kg}} kg ({{dosing_weight_basis}}) | Access: {{route}} (Final Osmolarity: {{osmolarity_mosm_l}} mOsm/L; peripheral limit ≤900 mOsm/L).\n{{concomitant_drips_phrase}}',
      },
      {
        id: 'regimen',
        title: 'PPN Regimen & Macronutrients',
        enabled: true,
        isBuiltIn: true,
        template:
          'PPN Regimen: {{pn_bag_schedule}}.\nSeparate ILE: {{separate_ile_phrase}}\nMacros & Energy: {{macro_delivery_phrase}}.',
      },
      {
        id: 'electrolytes_additives',
        title: 'Acid-Base & Additives',
        enabled: true,
        isBuiltIn: true,
        template:
          'Acid-Base: {{acid_base_summary}}\nMicronutrients & Additives: {{additives_summary}}',
      },
      {
        id: 'safety_alerts',
        title: 'Osmolarity & Compatibility Guardrails',
        enabled: true,
        isBuiltIn: true,
        template:
          'Safety Guardrails: {{alerts_summary}}\nCa-Phos Solubility: {{ca_phos_status}}\n3-in-1 TNA Stability: {{tna_status}}\nEFAD Status: {{efad_status}}',
      },
      {
        id: 'monitoring',
        title: 'Vein & Lab Monitoring',
        enabled: true,
        isBuiltIn: true,
        template:
          'Monitoring (inspect peripheral/midline site q shift for phlebitis): {{monitoring_statement}}',
      },
      {
        id: 'standards_disclaimer',
        title: 'Filter, Hang-Time & Verification Footer',
        enabled: true,
        isBuiltIn: true,
        template: '{{filter_hang_time_footer}}\n{{pharmacy_disclaimer}}',
      },
    ],
  };
}

function createSoapConciseBlocks(): NoteLayoutConfig {
  return {
    schemaVersion: NOTE_BLOCKS_SCHEMA_VERSION,
    separator: '\n\n',
    blocks: [
      {
        id: 'subjective_objective',
        title: 'S/O — Clinical Context & Access',
        enabled: true,
        isBuiltIn: true,
        template:
          'S/O: {{indication_prefix}} Cohort={{cohort}}; Dosing Wt={{dosing_weight_kg}} kg ({{dosing_weight_basis}}); Access={{route}}; Osmolarity={{osmolarity_mosm_l}} mOsm/L.\n{{concomitant_drips_phrase}}',
      },
      {
        id: 'assessment',
        title: 'A — Energy, Protein & Safety Assessment',
        enabled: true,
        isBuiltIn: true,
        template:
          'A: Estimated PN delivery {{macro_delivery_phrase}}.\nSafety Guardrails: {{alerts_summary}}\nCa-Phos Solubility: {{ca_phos_status}}\nEFAD Status: {{efad_status}}',
      },
      {
        id: 'plan',
        title: 'P — PN Order & Additives Plan',
        enabled: true,
        isBuiltIn: true,
        template:
          'P: Initiate/continue {{pn_bag_schedule}}.\nCycling: {{cyclic_ramp_phrase}}\nSeparate ILE: {{separate_ile_phrase}}\nAcid-Base: {{acid_base_summary}}\nMicronutrients & Additives: {{additives_summary}}\nIn-Bag Insulin: {{insulin_guidance}}',
      },
      {
        id: 'monitoring',
        title: 'Monitoring Plan',
        enabled: true,
        isBuiltIn: true,
        template: 'Monitoring: {{monitoring_statement}}',
      },
      {
        id: 'standards_disclaimer',
        title: 'Filter, Hang-Time & Verification Footer',
        enabled: true,
        isBuiltIn: true,
        template: '{{filter_hang_time_footer}}\n{{pharmacy_disclaimer}}',
      },
    ],
  };
}

export const DEFAULT_PN_NOTE_STUDIO: NoteStudioConfig = {
  schemaVersion: NOTE_STUDIO_SCHEMA_VERSION,
  profiles: {
    adult_central: createAdultCentralBlocks(),
    adult_icu: createAdultIcuBlocks(),
    adult_peripheral: createPeripheralPpnBlocks(),
    soap_concise: createSoapConciseBlocks(),
  },
  smartPills: cloneSmartPills(DEFAULT_SMART_PILLS),
};

const COHORT_LABELS: Record<PatientCohort, string> = {
  adult_stable: 'Adult Stable',
  adult_icu_sepsis_trauma: 'Adult ICU (Sepsis / Trauma)',
  adult_tbi: 'Adult Traumatic Brain Injury',
  adult_burns: 'Adult Severe Burns',
  adult_open_abdomen: 'Adult Open Abdomen',
  adult_high_output_ecf: 'Adult High-Output Fistula / GI Loss',
  adult_obese: 'Adult Obesity (BMI ≥30)',
  adult_aki: 'Adult Acute Kidney Injury (Non-Dialysis)',
  adult_ckd_hd: 'Adult CKD on Hemodialysis',
  adult_crrt: 'Adult CRRT',
  adult_hepatic: 'Adult Hepatic Failure',
  adult_heart_failure: 'Adult Heart Failure / Fluid Restricted',
  adult_refeeding_risk: 'Adult Refeeding Risk',
  adolescent_11_17y: 'Adolescent (11–17 yr)',
  pediatric_1_10y: 'Pediatric (1–10 yr)',
  term_neonate_infant: 'Term Neonate / Infant',
  preterm_neonate: 'Preterm Neonate',
};

const WEIGHT_BASIS_LABELS: Record<DosingWeightBasis, string> = {
  actual: 'Actual BW',
  dry: 'Dry BW',
  ibw: 'Ideal BW',
  'adjusted_0.25': 'Adjusted BW (25%)',
  'adjusted_0.40': 'Adjusted BW (40%)',
};

export function buildPnNoteTokens(
  calc: PnCalculationBundle,
  templates: NoteTemplateStatements,
): Record<string, string> {
  const wt = Math.max(0.1, calc.anthro.effectiveDosingWeightKg);
  const totalKcalKg = calc.totalKcalWithConcomitant / wt;
  const aaGKg = calc.aminoAcidsGrams / wt;
  const lipidGKg = calc.lipidGrams / wt;

  const hasConcomitant =
    calc.concomitant.totalNonPnKcalDay > 0 || calc.concomitant.totalNonPnVolumeMlDay > 0;
  const concomitantKcal = hasConcomitant
    ? Math.round(calc.concomitant.totalNonPnKcalDay).toString()
    : '';
  const concomitantVolumeMl = hasConcomitant
    ? Math.round(calc.concomitant.totalNonPnVolumeMlDay).toString()
    : '';
  const concomitantSummary = hasConcomitant
    ? `${concomitantKcal} kcal/day, ${concomitantVolumeMl} mL/day`
    : '';

  const isCyclic = calc.cyclingResult.protocol !== 'continuous_24h';
  const cyclingProtocol = isCyclic
    ? calc.cyclingResult.protocol === 'stanford_2hr_ramp'
      ? 'Stanford 2h Ramp'
      : calc.cyclingResult.protocol === 'ramp_2hr_up_1hr_down'
        ? '2h Up / 1h Down Ramp'
        : '1h Half-Rate Taper'
    : '';
  const peakRateMlHr = isCyclic ? calc.cyclingResult.peakRateMlHr.toFixed(1) : '';
  const peakGirMgKgMin = isCyclic ? calc.cyclingResult.peakGirMgKgMin.toFixed(2) : '';

  const hasSeparateIle = calc.ileSeparateVolumeMl > 0;
  const ileSeparateVolumeMl = hasSeparateIle
    ? Math.round(calc.ileSeparateVolumeMl).toString()
    : '';
  const ileSeparateRateMlHr = hasSeparateIle
    ? calc.ileSeparateRateMlHr.toFixed(1)
    : '';
  const ileSeparateContainers = hasSeparateIle
    ? calc.ileSeparateContainersPerDay.toString()
    : '';

  const dextroseAnhydrousG =
    calc.dextroseAnhydrousGrams !== undefined
      ? calc.dextroseAnhydrousGrams.toFixed(1)
      : '';

  let electrolytesSummary = '';
  let acidBaseSummary = '';

  if (calc.customResult) {
    const s = calc.customResult.electrolyteBreakdown;
    electrolytesSummary = formatElectrolyteSaltSummaryMeqPrimary(s);
    acidBaseSummary = `Added Cl ${s.addedSaltChlorideMeq.toFixed(1)} mEq, Added Ac ${s.addedSaltAcetateMeq.toFixed(1)} mEq, Total Ac (incl. AA) ${s.totalAcetateMeq.toFixed(1)} mEq`;
  } else if (calc.mcb2Result) {
    const m = calc.mcb2Result;
    electrolytesSummary = `Na ${m.sodiumMeq.toFixed(1)} mEq, K ${m.potassiumMeq.toFixed(1)} mEq, Mg ${m.magnesiumMeq.toFixed(1)} mEq, Ca ${m.calciumMeq.toFixed(1)} mEq, P ${m.phosphateMmol.toFixed(1)} mmol`;
    acidBaseSummary = `Intrinsic MCB Acetate ${m.acetateMeq.toFixed(1)} mEq, Cl ${m.chlorideMeq.toFixed(1)} mEq`;
  } else if (calc.mcb3Result) {
    const m = calc.mcb3Result;
    electrolytesSummary = `Na ${m.sodiumMeq.toFixed(1)} mEq, K ${m.potassiumMeq.toFixed(1)} mEq, Mg ${m.magnesiumMeq.toFixed(1)} mEq, Ca ${m.calciumMeq.toFixed(1)} mEq, P ${m.phosphateMmol.toFixed(1)} mmol`;
    acidBaseSummary = `Intrinsic MCB Acetate ${m.acetateMeq.toFixed(1)} mEq, Cl ${m.chlorideMeq.toFixed(1)} mEq`;
  }

  const insulinGuidance =
    calc.insulinResult.recommendedInitialUnits > 0 ||
    calc.insulinResult.recommendedTitratedUnits > 0
      ? `Initial ${calc.insulinResult.recommendedInitialUnits} units/bag; Titrated ${calc.insulinResult.recommendedTitratedUnits} units/bag (${calc.insulinResult.rationale})`
      : '';

  const alertsSummary =
    calc.alerts.length > 0
      ? `${calc.alerts.length} active (${calc.alerts.map((a) => `[${a.tier}] ${a.code}`).join(', ')})`
      : '';

  const caPhosStatus = calc.caPhosScreen
    ? `${calc.caPhosScreen.status} (Ca ${calc.caPhosScreen.calciumMeqPerL.toFixed(1)} mEq/L, P ${calc.caPhosScreen.inorganicPhosphateMmolPerL.toFixed(1)} mmol/L, AA ${calc.caPhosScreen.finalAaPercent.toFixed(1)}%)`
    : '';

  const tnaStatus = calc.tnaScreen
    ? `${calc.tnaScreen.status} (AA ${calc.tnaScreen.finalAaPercent.toFixed(1)}%, Dex ${calc.tnaScreen.finalDextrosePercent.toFixed(1)}%, Lipid ${calc.tnaScreen.finalLipidPercent.toFixed(1)}%, Ca+Mg ${calc.tnaScreen.divalentCationsMeqPerL.toFixed(1)} mEq/L)`
    : '';

  const efadStatus = calc.efadResult.meetsEfadThreshold
    ? `Adequate (LA ${calc.efadResult.linoleicAcidPercentOfTotalKcal.toFixed(2)}% kcal)`
    : `EFAD Risk (LA ${calc.efadResult.linoleicAcidPercentOfTotalKcal.toFixed(2)}% kcal; min ${calc.efadResult.requiredMinIleGramsDay.toFixed(1)} g/day)`;

  const modality = calc.mcb2Result
    ? '2-Chamber MCB'
    : calc.mcb3Result
      ? '3-Chamber MCB'
      : calc.tnaScreen
        ? 'Custom 3-in-1 TNA'
        : 'Custom 2-in-1';

  const activeMods = calc.effectiveContext.activeModifiers;
  const cohortDisplay =
    activeMods && activeMods.length > 0
      ? activeMods.map((m) => COHORT_LABELS[m] ?? m).join(' + ')
      : (COHORT_LABELS[calc.effectiveContext.cohort] ?? calc.effectiveContext.cohort);

  return {
    cohort: cohortDisplay,
    dosing_weight_kg: wt.toFixed(1),
    dosing_weight_basis:
      WEIGHT_BASIS_LABELS[calc.effectiveContext.dosingWeightBasis] ??
      calc.effectiveContext.dosingWeightBasis,
    bmi: calc.anthro.bmiKgPerM2.toFixed(1),
    route: calc.effectiveContext.route.toUpperCase(),
    concomitant_kcal: concomitantKcal,
    concomitant_volume_ml: concomitantVolumeMl,
    concomitant_summary: concomitantSummary,
    regimen_label: calc.regimenLabel,
    modality,
    total_volume_ml: Math.round(calc.totalVolumeMl).toString(),
    infusion_hours: calc.cyclingResult.durationHours.toString(),
    bag_rate_ml_hr: calc.bagInfusionRateMlHr.toFixed(1),
    cycling_protocol: cyclingProtocol,
    peak_rate_ml_hr: peakRateMlHr,
    peak_gir_mg_kg_min: peakGirMgKgMin,
    ile_separate_volume_ml: ileSeparateVolumeMl,
    ile_separate_rate_ml_hr: ileSeparateRateMlHr,
    ile_separate_containers: ileSeparateContainers,
    total_kcal: Math.round(calc.totalKcalWithConcomitant).toString(),
    total_kcal_kg: totalKcalKg.toFixed(1),
    pn_kcal: Math.round(calc.pnKcal).toString(),
    amino_acids_g: calc.aminoAcidsGrams.toFixed(1),
    aa_g_kg: aaGKg.toFixed(2),
    dextrose_hydrous_g: calc.dextroseHydrousGrams.toFixed(1),
    dextrose_anhydrous_g: dextroseAnhydrousG,
    gir_mg_kg_min: calc.gir24hMgKgMin.toFixed(2),
    lipid_g: calc.lipidGrams.toFixed(1),
    lipid_g_kg: lipidGKg.toFixed(2),
    osmolarity_mosm_l: Math.round(calc.osmolarityMOsmPerL).toString(),
    electrolytes_summary: electrolytesSummary,
    acid_base_summary: acidBaseSummary,
    additives_summary: calc.additivesSummary,
    additives_table_md: calc.additivesTableMarkdown,
    insulin_guidance: insulinGuidance,
    alerts_summary: alertsSummary,
    ca_phos_status: caPhosStatus,
    tna_status: tnaStatus,
    efad_status: efadStatus,
    header_statement: templates.headerStatement,
    indication_prefix: templates.indicationPrefix,
    monitoring_statement: templates.monitoringStatement,
    filter_hang_time_footer: templates.filterAndHangTimeFooter,
    pharmacy_disclaimer: templates.pharmacyVerificationDisclaimer,
  };
}
