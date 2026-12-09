import { useCallback, useEffect, useState } from 'react';
import { ILE_CATALOG } from '../data/ileCatalog';
import { MCB_2_CHAMBER_CATALOG, MCB_3_CHAMBER_CATALOG } from '../data/mcbCatalog';
import {
  PN_HELPER_PREFS_STORAGE_KEY,
  type ClinicianPreferences,
  type InstitutionalFormularyProfile,
  type ThemePreference,
} from '../types/preferences';
import {
  decodeFormularyFromHash,
  FORMULARY_HASH_PREFIX,
  validateAndNormalizeFormularyProfile,
} from '../utils/formularyShare';

export type ShareImportStatus =
  | { kind: 'success'; profileName: string }
  | { kind: 'error'; message: string }
  | null;

export const DEFAULT_FORMULARY_PROFILE: InstitutionalFormularyProfile = {
  schemaVersion: 1,
  profileName: 'Default US Adult Formulary',
  enabledMcbIds: [
    ...MCB_2_CHAMBER_CATALOG.map((p) => p.id),
    ...MCB_3_CHAMBER_CATALOG.map((p) => p.id),
  ],
  enabledIleIds: ILE_CATALOG.filter((p) => p.id !== 'omegaven-10').map((p) => p.id),
  defaultAdultAaStockId: 'clinisol-15',
  defaultDextroseStockId: 'dextrose-70',
  potassiumPhosphateStockId: 'kphos-3mmol-4.4k',
  defaultAdultMviId: 'infuvite-adult',
  defaultTraceId: 'tralement',
  defaultTraceIds: ['tralement'],
  ibwFormula: 'hamwi_metric',
  noteTemplateStatements: {
    headerStatement: 'Parenteral Nutrition Order & Clinical Assessment (Zero-PHI)',
    indicationPrefix: 'PN Indication & Clinical Summary:',
    monitoringStatement:
      'Monitor daily BMP, Mg, Phos, capillary BG q6h (or per ICU protocol), weekly TG, and LFTs/bilirubin.',
    filterAndHangTimeFooter:
      'Filter & Hang Time: Single 1.2-micron air-eliminating in-line filter (DEHP-free tubing). Max hang time: 24 hr for PN/TNA; 12 hr per container for separate ILE.',
    pharmacyVerificationDisclaimer:
      'Independent clinical decision-support tool using published ASPEN literature and US FDA DailyMed PIs strictly as references (not ASPEN-endorsed); final Ca-Phos solubility, TNA stability, and Y-site compatibility require institutional pharmacist verification.',
  },
};

export const DEFAULT_CLINICIAN_PREFERENCES: ClinicianPreferences = {
  schemaVersion: 1,
  theme: 'system',
  activeFormulary: DEFAULT_FORMULARY_PROFILE,
};

function loadPreferencesFromStorage(): ClinicianPreferences {
  if (typeof window === 'undefined') {
    return DEFAULT_CLINICIAN_PREFERENCES;
  }
  try {
    const raw = window.localStorage.getItem(PN_HELPER_PREFS_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_CLINICIAN_PREFERENCES;
    }
    const parsed = JSON.parse(raw) as Partial<ClinicianPreferences>;
    if (parsed.schemaVersion !== 1 || !parsed.activeFormulary) {
      return DEFAULT_CLINICIAN_PREFERENCES;
    }

    const mergedCandidate: InstitutionalFormularyProfile = {
      ...DEFAULT_FORMULARY_PROFILE,
      ...parsed.activeFormulary,
      noteTemplateStatements: {
        ...DEFAULT_FORMULARY_PROFILE.noteTemplateStatements,
        ...(parsed.activeFormulary.noteTemplateStatements ?? {}),
      },
    };
    const validated = validateAndNormalizeFormularyProfile(mergedCandidate);

    return {
      schemaVersion: 1,
      theme:
        parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system'
          ? parsed.theme
          : 'system',
      activeFormulary: validated.ok ? validated.profile : DEFAULT_FORMULARY_PROFILE,
    };
  } catch {
    return DEFAULT_CLINICIAN_PREFERENCES;
  }
}

export function useLocalStoragePreferences() {
  const [preferences, setPreferences] = useState<ClinicianPreferences>(() =>
    loadPreferencesFromStorage(),
  );
  const [shareImportStatus, setShareImportStatus] = useState<ShareImportStatus>(null);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const hash = window.location.hash;
    if (!hash || !hash.startsWith(FORMULARY_HASH_PREFIX)) {
      return;
    }

    const decoded = decodeFormularyFromHash(hash);
    if (decoded.ok) {
      setPreferences((prev) => ({
        ...prev,
        activeFormulary: decoded.profile,
      }));
      setShareImportStatus({
        kind: 'success',
        profileName: decoded.profile.profileName,
      });
    } else {
      setShareImportStatus({
        kind: 'error',
        message: decoded.error,
      });
    }

    try {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}`,
      );
    } catch {
      // Ignore history API restrictions in embedded contexts.
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    try {
      window.localStorage.setItem(
        PN_HELPER_PREFS_STORAGE_KEY,
        JSON.stringify(preferences),
      );
    } catch {
      // Ignore storage quota or private-browsing write errors cleanly.
    }
  }, [preferences]);

  const setTheme = useCallback((theme: ThemePreference) => {
    setPreferences((prev) => ({ ...prev, theme }));
  }, []);

  const updateFormulary = useCallback(
    (updater: (prev: InstitutionalFormularyProfile) => InstitutionalFormularyProfile) => {
      setPreferences((prev) => ({
        ...prev,
        activeFormulary: updater(prev.activeFormulary),
      }));
    },
    [],
  );

  const replaceFormulary = useCallback((profile: InstitutionalFormularyProfile) => {
    setPreferences((prev) => ({
      ...prev,
      activeFormulary: profile,
    }));
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences(DEFAULT_CLINICIAN_PREFERENCES);
  }, []);

  const dismissShareImportStatus = useCallback(() => {
    setShareImportStatus(null);
  }, []);

  return {
    preferences,
    setTheme,
    updateFormulary,
    replaceFormulary,
    resetPreferences,
    shareImportStatus,
    dismissShareImportStatus,
  };
}
