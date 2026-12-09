import type { IbwFormula } from './pn';

export const PN_HELPER_PREFS_STORAGE_KEY = 'pn_helper_prefs_v1' as const;

export type ThemePreference = 'system' | 'light' | 'dark';

export interface NoteTemplateStatements {
  headerStatement: string;
  indicationPrefix: string;
  monitoringStatement: string;
  filterAndHangTimeFooter: string;
  pharmacyVerificationDisclaimer: string;
}

export interface InstitutionalFormularyProfile {
  schemaVersion: 1;
  profileName: string;
  enabledMcbIds: string[];
  enabledIleIds: string[];
  defaultAdultAaStockId: string;
  defaultDextroseStockId: string;
  potassiumPhosphateStockId: 'kphos-3mmol-4.4k' | 'kphos-3mmol-4.7k';
  defaultAdultMviId: 'infuvite-adult' | 'mvi-adult' | 'mvi-12-no-vit-k';
  defaultTraceId: 'tralement';
  defaultTraceIds?: string[];
  ibwFormula: IbwFormula;
  noteTemplateStatements: NoteTemplateStatements;
}

export interface ClinicianPreferences {
  schemaVersion: 1;
  theme: ThemePreference;
  activeFormulary: InstitutionalFormularyProfile;
}
