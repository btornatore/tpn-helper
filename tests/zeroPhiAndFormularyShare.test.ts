import { describe, expect, it } from 'vitest';
import { balanceElectrolytes } from '../src/engine/electrolyteBalancer';
import { formatEhrOrderSummary, formatRdProgressNote } from '../src/engine/noteFormatter';
import { DEFAULT_FORMULARY_PROFILE } from '../src/hooks/useLocalStoragePreferences';
import type { PatientClinicalContext } from '../src/types/pn';
import type { InstitutionalFormularyProfile } from '../src/types/preferences';
import {
  buildFormularyShareUrl,
  decodeFormularyFromHash,
  encodeFormularyToHash,
  exportFormularyToJson,
  findForbiddenPhiKeys,
  importFormularyFromJson,
  validateAndNormalizeFormularyProfile,
} from '../src/utils/formularyShare';

const SAMPLE_CONTEXT: PatientClinicalContext = {
  cohort: 'adult_stable',
  ageYears: 62,
  sex: 'female',
  actualWeightKg: 65,
  dosingWeightBasis: 'actual',
  effectiveDosingWeightKg: 65,
  heightCm: 165,
  route: 'central',
  allergies: [],
  labs: {
    sodiumMeqPerL: 138,
    potassiumMeqPerL: 4.0,
    chlorideMeqPerL: 102,
    bicarbonateMeqPerL: 24,
  },
  concomitantInfusions: {
    propofol1PctRateMlHr: 0,
    propofolHoursPerDay: 24,
    clevidipineRateMlHr: 0,
    clevidipineHoursPerDay: 24,
    dextrose5PctCarrierMlDay: 0,
  },
};

describe('Zero-PHI Formulary Validation & Share Codec', () => {
  it('accepts DEFAULT_FORMULARY_PROFILE with zero forbidden PHI keys', () => {
    expect(findForbiddenPhiKeys(DEFAULT_FORMULARY_PROFILE)).toEqual([]);
    const result = validateAndNormalizeFormularyProfile(DEFAULT_FORMULARY_PROFILE);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.profile.profileName).toBe('Default US Adult Formulary');
      expect(result.profile.potassiumPhosphateStockId).toBe('kphos-3mmol-4.4k');
    }
  });

  it('rejects forbidden PHI keys at top-level or nested inside noteTemplateStatements', () => {
    const withTopLevelPhi = {
      ...DEFAULT_FORMULARY_PROFILE,
      patientName: 'Jane Doe',
      mrn: '123456',
    };
    const res1 = validateAndNormalizeFormularyProfile(withTopLevelPhi);
    expect(res1.ok).toBe(false);
    if (!res1.ok) {
      expect(res1.error).toContain('Zero-PHI');
    }

    const withNestedPhi = {
      ...DEFAULT_FORMULARY_PROFILE,
      noteTemplateStatements: {
        ...DEFAULT_FORMULARY_PROFILE.noteTemplateStatements,
        dob: '1960-01-01',
        roomNumber: '412B',
      },
    };
    const res2 = validateAndNormalizeFormularyProfile(withNestedPhi);
    expect(res2.ok).toBe(false);
    if (!res2.ok) {
      expect(res2.error).toContain('Zero-PHI');
    }
  });

  it('rejects non-US brands, invalid KPhos strength, invalid IBW formula, and wrong schemaVersion', () => {
    const nonUsMcb = {
      ...DEFAULT_FORMULARY_PROFILE,
      enabledMcbIds: ['olimel-n9e'],
    };
    expect(validateAndNormalizeFormularyProfile(nonUsMcb).ok).toBe(false);

    const badKphos = {
      ...DEFAULT_FORMULARY_PROFILE,
      potassiumPhosphateStockId: 'kphos-invalid',
    };
    expect(validateAndNormalizeFormularyProfile(badKphos).ok).toBe(false);

    const badIbw = {
      ...DEFAULT_FORMULARY_PROFILE,
      ibwFormula: 'lorentz',
    };
    expect(validateAndNormalizeFormularyProfile(badIbw).ok).toBe(false);

    const badSchema = {
      ...DEFAULT_FORMULARY_PROFILE,
      schemaVersion: 2,
    };
    expect(validateAndNormalizeFormularyProfile(badSchema).ok).toBe(false);
  });

  it('round-trips custom formulary via JSON export/import and #formulary= URL hash with Unicode', () => {
    const customProfile: InstitutionalFormularyProfile = {
      schemaVersion: 1,
      profileName: 'Regional Medical Center — Adult PN',
      enabledMcbIds: ['clinimix-e-5-15', 'kabiven-central'],
      enabledIleIds: ['smoflipid-20', 'clinolipid-20'],
      defaultAdultAaStockId: 'plenamine-15',
      defaultDextroseStockId: 'dextrose-50',
      potassiumPhosphateStockId: 'kphos-3mmol-4.7k',
      defaultAdultMviId: 'mvi-12-no-vit-k',
      defaultTraceId: 'tralement',
      ibwFormula: 'devine',
      noteTemplateStatements: {
        headerStatement: 'RMC ASPEN Adult PN Order — 1.2 µm Filter',
        indicationPrefix: 'Nutrition Support Indication:',
        monitoringStatement: 'BMP/Mg/Phos daily; TG weekly; BG q6h ≤ 180 mg/dL.',
        filterAndHangTimeFooter: '1.2 µm in-line filter; hang time ≤ 24h PN / ≤ 12h ILE.',
        pharmacyVerificationDisclaimer: 'Verify Ca-Phos & TNA stability per pharmacy SOP.',
      },
    };

    const json = exportFormularyToJson(customProfile);
    const jsonRoundTrip = importFormularyFromJson(json);
    expect(jsonRoundTrip.ok).toBe(true);
    if (jsonRoundTrip.ok) {
      expect(jsonRoundTrip.profile).toEqual(customProfile);
    }

    const hash = encodeFormularyToHash(customProfile);
    expect(hash.startsWith('#formulary=')).toBe(true);
    const hashRoundTrip = decodeFormularyFromHash(hash);
    expect(hashRoundTrip.ok).toBe(true);
    if (hashRoundTrip.ok) {
      expect(hashRoundTrip.profile).toEqual(customProfile);
    }

    const shareUrl = buildFormularyShareUrl(
      customProfile,
      'https://tpn-helper.pages.dev/?view=adult#oldhash',
    );
    expect(shareUrl.startsWith('https://tpn-helper.pages.dev/?view=adult#formulary=')).toBe(
      true,
    );
    const urlRoundTrip = decodeFormularyFromHash(shareUrl);
    expect(urlRoundTrip.ok).toBe(true);
    if (urlRoundTrip.ok) {
      expect(urlRoundTrip.profile).toEqual(customProfile);
    }
  });
});

describe('Zero-PHI Standardized EHR Order & RD Progress Note Formatter', () => {
  it('formats EHR order, ADIME note, and SOAP note with filter/hang-time instructions and zero PHI', () => {
    const baseInput = {
      context: SAMPLE_CONTEXT,
      modality: 'custom_2in1' as const,
      regimenLabel: 'Custom 2-in-1 + Separate ILE',
      totalVolumeMl: 1800,
      infusionDurationHours: 24,
      aminoAcidsGrams: 85,
      dextroseHydrousGrams: 220,
      lipidGrams: 40,
      totalKcal: 1488,
      pnKcal: 1488,
      concomitantKcal: 0,
      girMgKgMin: 2.35,
      osmolarityMOsmPerL: 1180,
      ileSeparateVolumeMl: 200,
      ileSeparateRateMlHr: 16.7,
      ileSeparateInfusionHours: 12,
      ileSeparateContainersPerDay: 1,
      additivesSummary: 'MVI infuvite-adult (10 mL) | Trace tralement (1 mL)',
      saltBreakdown: balanceElectrolytes({
        targets: {
          sodiumMeq: 80,
          potassiumMeq: 60,
          calciumMeq: 10,
          magnesiumMeq: 12,
          phosphorusMmol: 30,
          chlorideToAcetateRatioPct: 50,
          preferSodiumPhosphate: false,
        },
        aaStockId: 'clinisol-15',
        aaStockVolumeMl: 567,
        potassiumPhosphateStockId: 'kphos-3mmol-4.4k',
      }),
      alerts: [],
      templates: DEFAULT_FORMULARY_PROFILE.noteTemplateStatements,
    };

    const ehr = formatEhrOrderSummary(baseInput);
    expect(ehr).toContain('Custom 2-in-1 + Separate ILE');
    expect(ehr).toContain('Separate ILE: 200 mL/day over 12 hr (16.7 mL/hr)');
    expect(ehr).toContain('Salts: KPhos 30.0 mmol P / 44.0 mEq K (10.00 mL)');
    expect(ehr).toContain('1.2-micron');
    expect(ehr).not.toMatch(/\b(MRN|DOB|Patient Name|Room Number)\b/i);

    const adime = formatRdProgressNote({ ...baseInput, noteFormat: 'adime' });
    expect(adime).toContain('PN Indication & Clinical Summary:');
    expect(adime).toContain('Monitoring & Evaluation:');
    expect(adime).toContain('1.2-micron');

    const soap = formatRdProgressNote({ ...baseInput, noteFormat: 'soap' });
    expect(soap).toContain('S/O:');
    expect(soap).toContain('A:');
    expect(soap).toContain('P:');
    expect(soap).toContain('1.2-micron');
  });
});
