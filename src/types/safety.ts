export type SafetyAlertTier =
  | 'HARD_STOP'
  | 'CRITICAL_WARNING'
  | 'CLINICAL_ADVISORY'
  | 'INFO';

export type SafetyAlertCode =
  | 'BG_CRITICAL_HOLD'
  | 'TG_CONTRAINDICATED'
  | 'TG_HOLD_ILE'
  | 'ALLERGY_ILE_CONFLICT'
  | 'PPN_OSMO_EXCEEDED'
  | 'MIDLINE_OSMO_CAUTION'
  | 'VOLUME_EXCEEDED_BY_SOLUTES'
  | 'TNA_UNSTABLE_ADDITIVE'
  | 'TNA_MACRO_OUT_OF_RANGE'
  | 'CA_PHOS_PRECIPITATION_RISK'
  | 'K_INFUSION_RATE_EXCEEDED'
  | 'ILE_INFUSION_RATE_EXCEEDED'
  | 'MCB_MAX_RATE_EXCEEDED'
  | 'GIR_CEILING_EXCEEDED'
  | 'PRETERM_AA_CEILING'
  | 'REFEEDING_PROTOCOL_CHECK'
  | 'CHOLESTASIS_TRACE_HOLD'
  | 'ISOLATED_ALK_PHOS_KEEP_TRACE'
  | 'EFAD_RISK'
  | 'SEPARATE_ILE_HANG_TIME';

export interface SafetyAlert {
  code: SafetyAlertCode;
  tier: SafetyAlertTier;
  title: string;
  message: string;
  action: string;
  sourceCitation?: string;
}

export type CompatibilityStatus = 'COMPATIBLE' | 'CAUTION' | 'INCOMPATIBLE';

export interface CaPhosScreenResult {
  status: CompatibilityStatus;
  calciumMeqPerL: number;
  inorganicPhosphateMmolPerL: number;
  hiddenIlePhosphateMmolPerDay: number;
  finalAaPercent: number;
  caPlusPhosSum: number;
  caTimesPhosProduct: number;
  requiresPharmacyCurveVerification: boolean;
  rationale: string;
}

export interface TnaStabilityScreenResult {
  status: CompatibilityStatus;
  divalentCationsMeqPerL: number;
  finalAaPercent: number;
  finalDextrosePercent: number;
  finalLipidPercent: number;
  contraindicatedReasons: string[];
  validatedBrandRuleApplied: string;
  rationale: string;
}
