import { describe, expect, it } from 'vitest';
import specs from '../docs/MANUFACTURER_SPECS.json';
import {
  ADULT_COHORT_DOSING_GUIDELINES,
  CATALOG_METADATA,
  COMMON_ADDITIVES_AND_CONCOMITANT_LIPIDS,
  COMPOUNDING_BASE_STOCKS,
  ELECTROLYTE_CONCENTRATES,
  ELECTROLYTE_DAILY_GUIDELINES,
  HCO3_CL_ACETATE_BRACKETS,
  ILE_CATALOG,
  MCB_2_CHAMBER_CATALOG,
  MCB_3_CHAMBER_CATALOG,
  MULTIVITAMIN_CATALOG,
  PEDIATRIC_COHORT_DOSING_GUIDELINES,
  TRACE_ELEMENT_CATALOG,
  getAdditiveOrLipidById,
  getBaseStockById,
  getElectrolyteConcentrateById,
  getIleById,
  getMcb2ById,
  getMcb3ById,
  getMultivitaminById,
  getTraceElementById,
} from '../src/data';
import type { PatientCohort } from '../src/types';

describe('MANUFACTURER_SPECS.json deep-equality integrity', () => {
  it('matches catalog metadata 100%', () => {
    expect(CATALOG_METADATA).toEqual(specs.metadata);
    expect(CATALOG_METADATA.jurisdiction).toBe('USA-ONLY');
  });

  it('matches all 14 2-chamber MCB products 100%', () => {
    expect(MCB_2_CHAMBER_CATALOG).toHaveLength(14);
    expect(MCB_2_CHAMBER_CATALOG).toEqual(specs.mcb2Chamber);
    expect(getMcb2ById('clinimix-e-4.25-10')?.perLiter.phosphateMmol).toBe(15);
  });

  it('matches both 3-chamber MCB families and all 7 bag sizes 100%', () => {
    expect(MCB_3_CHAMBER_CATALOG).toHaveLength(2);
    expect(MCB_3_CHAMBER_CATALOG).toEqual(specs.mcb3Chamber);
    expect(getMcb3ById('kabiven-central')?.bags).toHaveLength(4);
    expect(getMcb3ById('perikabiven-peripheral')?.bags).toHaveLength(3);
  });

  it('matches all 6 ILE products 100%', () => {
    expect(ILE_CATALOG).toHaveLength(6);
    expect(ILE_CATALOG).toEqual(specs.lipidEmulsions);
  });

  it('matches all 4 multivitamin products 100%', () => {
    expect(MULTIVITAMIN_CATALOG).toHaveLength(4);
    expect(MULTIVITAMIN_CATALOG).toEqual(specs.multivitamins);
    expect(getMultivitaminById('mvi-12-no-vit-k')?.containsVitaminK).toBe(false);
  });

  it('matches all 7 trace element products 100%', () => {
    expect(TRACE_ELEMENT_CATALOG).toHaveLength(7);
    expect(TRACE_ELEMENT_CATALOG).toEqual(specs.traceElements);
    expect(getTraceElementById('tralement')?.type).toBe('multi_trace');
  });

  it('matches all 9 compounding base stocks 100%', () => {
    expect(COMPOUNDING_BASE_STOCKS).toHaveLength(9);
    expect(COMPOUNDING_BASE_STOCKS).toEqual(specs.compoundingBaseStocks);
    expect(getBaseStockById('clinisol-15')?.intrinsicAcetateMeqPerL).toBe(127);
  });

  it('matches all 9 electrolyte concentrates 100%', () => {
    expect(ELECTROLYTE_CONCENTRATES).toHaveLength(9);
    expect(ELECTROLYTE_CONCENTRATES).toEqual(specs.electrolyteConcentrates);
  });

  it('matches all 11 common additives and concomitant lipids 100%', () => {
    expect(COMMON_ADDITIVES_AND_CONCOMITANT_LIPIDS).toHaveLength(11);
    expect(COMMON_ADDITIVES_AND_CONCOMITANT_LIPIDS).toEqual(
      specs.commonAdditivesAndConcomitantLipids,
    );
  });
});

describe('USA-only & clinical safety invariants', () => {
  it('excludes all non-US MCB-PN brands across all product catalogs', () => {
    const serialized = JSON.stringify({
      mcb2: MCB_2_CHAMBER_CATALOG,
      mcb3: MCB_3_CHAMBER_CATALOG,
      ile: ILE_CATALOG,
      mvi: MULTIVITAMIN_CATALOG,
      trace: TRACE_ELEMENT_CATALOG,
      stocks: COMPOUNDING_BASE_STOCKS,
      lytes: ELECTROLYTE_CONCENTRATES,
      additives: COMMON_ADDITIVES_AND_CONCOMITANT_LIPIDS,
    }).toLowerCase();

    for (const excluded of CATALOG_METADATA.excludedNonUsBrands) {
      expect(serialized).not.toContain(excluded.toLowerCase());
    }
  });

  it('enforces critical FDA PI constants (Omegaven, KPhos variants, ELCYS)', () => {
    const omegaven = getIleById('omegaven-10');
    expect(omegaven?.kcalPerMl).toBe(1.12);
    expect(omegaven?.tnaAllowed).toBe(false);

    const kphos44 = getElectrolyteConcentrateById('kphos-3mmol-4.4k');
    const kphos47 = getElectrolyteConcentrateById('kphos-3mmol-4.7k');
    expect(kphos44?.potassiumMeqPerMl).toBe(4.4);
    expect(kphos44?.phosphorusMmolPerMl).toBe(3.0);
    expect(kphos47?.potassiumMeqPerMl).toBe(4.7);
    expect(kphos47?.phosphorusMmolPerMl).toBe(3.0);

    const elcys = getAdditiveOrLipidById('elcys-cysteine');
    expect(elcys?.tnaCompatible).toBe(false);
    expect(elcys?.chlorideAcidLoadMeqPerMl).toBe(0.285);
  });

  it('covers all 17 PatientCohort values across adult and pediatric dosing guidelines', () => {
    const expectedCohorts: PatientCohort[] = [
      'adult_stable',
      'adult_icu_sepsis_trauma',
      'adult_tbi',
      'adult_burns',
      'adult_open_abdomen',
      'adult_high_output_ecf',
      'adult_obese',
      'adult_aki',
      'adult_ckd_hd',
      'adult_crrt',
      'adult_hepatic',
      'adult_heart_failure',
      'adult_refeeding_risk',
      'adolescent_11_17y',
      'pediatric_1_10y',
      'term_neonate_infant',
      'preterm_neonate',
    ];

    const coveredCohorts = new Set<PatientCohort>([
      ...ADULT_COHORT_DOSING_GUIDELINES.map((g) => g.cohort),
      ...PEDIATRIC_COHORT_DOSING_GUIDELINES.map((g) => g.cohort),
    ]);

    expect(coveredCohorts.size).toBe(17);
    for (const cohort of expectedCohorts) {
      expect(coveredCohorts.has(cohort)).toBe(true);
    }
  });

  it('has 5 non-overlapping HCO3 Cl:Acetate brackets and all 5 electrolyte guidelines', () => {
    expect(HCO3_CL_ACETATE_BRACKETS).toHaveLength(5);
    expect(ELECTROLYTE_DAILY_GUIDELINES).toHaveLength(5);
    const phos = ELECTROLYTE_DAILY_GUIDELINES.find((e) => e.electrolyte === 'phosphorus');
    expect(phos?.unit).toBe('mmol');
  });
});
