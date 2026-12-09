import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ClinicalDisclaimerBanner } from '../src/components/layout/ClinicalDisclaimerBanner';
import { Header } from '../src/components/layout/Header';
import {
  calculateAdditiveVolumes,
  formatTraceElementOrderLabel,
  getEffectiveTraceElementOrders,
  hasMultipleMultiTraceBases,
} from '../src/engine/customCompounding';
import {
  formatAdditivesMarkdownTable,
  formatEhrOrderSummary,
  formatRdProgressNote,
} from '../src/engine/noteFormatter';
import { evaluateSafetyGuardrails } from '../src/engine/safetyGuardrails';
import { DEFAULT_FORMULARY_PROFILE } from '../src/hooks/useLocalStoragePreferences';
import type { AdditiveOrders, PatientClinicalContext } from '../src/types/pn';
import {
  migrateTraceElementSelection,
  validateAndNormalizeFormularyProfile,
} from '../src/utils/formularyShare';

function baseAdditives(overrides: Partial<AdditiveOrders> = {}): AdditiveOrders {
  return {
    multivitaminId: 'infuvite-adult',
    multivitaminVolumeMl: 10,
    traceElementId: 'tralement',
    traceElementVolumeMl: 1,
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
    ...overrides,
  };
}

function baseContext(
  overrides: Partial<PatientClinicalContext> = {},
): PatientClinicalContext {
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
    labs: {},
    concomitantInfusions: {
      propofol1PctRateMlHr: 0,
      propofolHoursPerDay: 0,
      clevidipineRateMlHr: 0,
      clevidipineHoursPerDay: 0,
      dextrose5PctCarrierMlDay: 0,
    },
    ...overrides,
  };
}

describe('v1.1 Pass 2 Updates', () => {
  it('supports combining multi-trace base with individual additives and prevents duplicates', () => {
    const orders = getEffectiveTraceElementOrders(
      baseAdditives({
        traceElementOrders: [
          { productId: 'tralement', doseMl: 1.0 },
          { productId: 'zinc-sulfate', doseMl: 2.0 },
          { productId: 'zinc-sulfate', doseMl: 1.0 }, // duplicate ignored
        ],
      }),
    );
    expect(orders).toHaveLength(2);
    expect(orders[0]).toEqual({ productId: 'tralement', doseMl: 1.0 });
    expect(orders[1]).toEqual({ productId: 'zinc-sulfate', doseMl: 2.0 });
    expect(hasMultipleMultiTraceBases(orders)).toBe(false);
    expect(formatTraceElementOrderLabel(orders[1]!)).toContain('10.0 mg');

    const vols = calculateAdditiveVolumes(
      baseAdditives({ traceElementOrders: orders }),
      90,
      2000,
    );
    expect(vols.traceElementMl).toBeCloseTo(3.0, 2);
  });

  it('flags multiple multi-trace base products and allows individual-only cholestasis regimen', () => {
    const multiBase = [
      { productId: 'tralement', doseMl: 1.0 },
      { productId: 'multrys', doseMl: 0.5 },
    ];
    expect(hasMultipleMultiTraceBases(multiBase)).toBe(true);

    const cholestasisIndivOnly = evaluateSafetyGuardrails({
      context: baseContext({
        labs: { totalBilirubinMgPerDl: 4.5, directBilirubinMgPerDl: 3.1 },
      }),
      modality: 'custom_3in1_tna',
      ileProductId: 'smoflipid-20',
      osmolarityMOsmPerL: 1200,
      peakPotassiumRateMeqHr: 3,
      peakIleRateGKgHr: 0.05,
      peakGirMgKgMin: 2.5,
      aminoAcidsGKgDay: 1.2,
      totalEnergyKcalKgDay: 22,
      totalDailyChoGramsInclDrips: 180,
      thiamineMg: 0,
      traceElementId: 'zinc-sulfate',
      traceElementVolumeMl: 2.0,
      traceElementOrders: [
        { productId: 'zinc-sulfate', doseMl: 1.0 },
        { productId: 'selenious-acid', doseMl: 1.0 },
      ],
    });
    expect(cholestasisIndivOnly.some((a) => a.code === 'CHOLESTASIS_TRACE_HOLD')).toBe(false);
  });

  it('safely migrates legacy single-value or corrupt trace selections from localStorage', () => {
    expect(migrateTraceElementSelection('tralement')).toEqual(['tralement']);
    expect(migrateTraceElementSelection(['tralement', 'zinc-sulfate', 'tralement'])).toEqual([
      'tralement',
      'zinc-sulfate',
    ]);
    expect(migrateTraceElementSelection(null)).toEqual([]);
    expect(migrateTraceElementSelection({ bad: true })).toEqual([]);
    expect(migrateTraceElementSelection(['nonexistent-brand', 'none', 42])).toEqual([]);

    const legacyProfile = {
      ...DEFAULT_FORMULARY_PROFILE,
    };
    delete (legacyProfile as Partial<typeof legacyProfile>).defaultTraceIds;
    const validated = validateAndNormalizeFormularyProfile(legacyProfile);
    expect(validated.ok).toBe(true);
  });

  it('uses non-endorsed ASPEN clinical-reference wording across UI and README.md', () => {
    const bannerHtml = renderToStaticMarkup(React.createElement(ClinicalDisclaimerBanner));
    expect(bannerHtml).toContain('not authored, sponsored, or endorsed by ASPEN');

    const headerHtml = renderToStaticMarkup(
      React.createElement(Header, {
        profileName: 'Default US Adult Formulary',
        themePreference: 'system',
        onChangeTheme: () => undefined,
        onResetAll: () => undefined,
      }),
    );
    expect(headerHtml).toContain('US Clinical Reference (ASPEN / FDA DailyMed)');

    const rootDir = path.resolve(__dirname, '..');
    const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
    expect(indexHtml).toContain('TPN Helper — US Adult Parenteral Nutrition Decision Support');
    const readme = fs.readFileSync(path.join(rootDir, 'README.md'), 'utf8');
    expect(readme).toContain('not authored, sponsored, affiliated with, or endorsed by ASPEN');
  });

  it('renders streamlined ADIME/SOAP notes, multi-modifier EHR summary, and copyable Markdown additives table', () => {
    const input = {
      context: baseContext({
        activeModifiers: ['adult_high_output_ecf', 'adult_refeeding_risk'],
      }),
      modality: 'custom_3in1_tna' as const,
      regimenLabel: 'Custom 3-in-1 TNA',
      totalVolumeMl: 1800,
      infusionDurationHours: 24,
      aminoAcidsGrams: 90,
      dextroseHydrousGrams: 140,
      lipidGrams: 40,
      totalKcal: 1236,
      girMgKgMin: 1.39,
      osmolarityMOsmPerL: 1150,
      additivesSummary: 'MVI infuvite-adult (10 mL) | Trace: Tralement (1.0 mL) + Zinc Sulfate 5.0 mg (1.0 mL)',
      additives: baseAdditives({
        traceElementOrders: [
          { productId: 'tralement', doseMl: 1.0 },
          { productId: 'zinc-sulfate', doseMl: 1.0 },
        ],
        thiamineMg: 100,
      }),
      traceElementOrders: [
        { productId: 'tralement', doseMl: 1.0 },
        { productId: 'zinc-sulfate', doseMl: 1.0 },
      ],
      alerts: [],
      templates: DEFAULT_FORMULARY_PROFILE.noteTemplateStatements,
    };

    const ehr = formatEhrOrderSummary(input);
    expect(ehr).toContain('adult_high_output_ecf + adult_refeeding_risk');
    expect(ehr).toContain('Zinc Sulfate 5.0 mg (1.0 mL)');

    const adime = formatRdProgressNote({ ...input, noteFormat: 'adime' });
    expect(adime).toContain('adult_high_output_ecf + adult_refeeding_risk');
    expect(adime).toContain('Micronutrients & Additives:');

    const tableMd = formatAdditivesMarkdownTable(input);
    expect(tableMd).toContain('| Category | Ingredient | Dose (Primary) | Compounding / Note |');
    expect(tableMd).toContain('| Trace Element | tralement | Tralement (1.0 mL) | 1.0 mL/day |');
    expect(tableMd).toContain('| Trace Element | zinc-sulfate | Zinc Sulfate Injection, USP 5.0 mg (1.0 mL) | 1.0 mL/day |');
    expect(tableMd).toContain('| Additive | Thiamine HCl | 100 mg/day | Refeeding / B1 |');
  });
});
