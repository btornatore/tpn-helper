import { describe, expect, it } from 'vitest';
import {
  screenCaPhosCompatibility,
  screenTnaStability,
} from '../src/engine/compatibilityScreen';

describe('Ca-Phos Compatibility & 3-in-1 TNA Emulsion Stability', () => {
  it('screens Ca-Phos across AA% strata and tightens thresholds 20% in 3-in-1 TNA', () => {
    const lowAa = screenCaPhosCompatibility({
      calciumMeq: 10,
      inorganicPhosphateMmol: 15,
      finalBagVolumeMl: 1000,
      finalAaPercent: 0.9,
      isTna: false,
    });
    expect(lowAa.status).toBe('INCOMPATIBLE');

    const ppnCaution = screenCaPhosCompatibility({
      calciumMeq: 12,
      inorganicPhosphateMmol: 20,
      finalBagVolumeMl: 2000,
      finalAaPercent: 2.0,
      isTna: false,
    });
    expect(ppnCaution.status).toBe('CAUTION');

    // High AA%: sum = 35 passes 2-in-1 (ceiling 40) but triggers CAUTION in TNA (40 * 0.8 = 32)
    const twoInOnePass = screenCaPhosCompatibility({
      calciumMeq: 20,
      inorganicPhosphateMmol: 50,
      finalBagVolumeMl: 2000,
      finalAaPercent: 5.0,
      isTna: false,
    });
    expect(twoInOnePass.status).toBe('COMPATIBLE');

    const tnaTightened = screenCaPhosCompatibility({
      calciumMeq: 20,
      inorganicPhosphateMmol: 50,
      finalBagVolumeMl: 2000,
      finalAaPercent: 5.0,
      isTna: true,
    });
    expect(tnaTightened.status).toBe('CAUTION');
  });

  it('blocks extra Ca/Phos added to CaCl2-containing MCBs', () => {
    const mcbBlock = screenCaPhosCompatibility({
      calciumMeq: 8,
      inorganicPhosphateMmol: 15,
      finalBagVolumeMl: 2000,
      finalAaPercent: 5.0,
      isTna: false,
      isMcbWithCalciumChloride: true,
      extraCaOrPhosAddedToMcb: true,
    });
    expect(mcbBlock.status).toBe('INCOMPATIBLE');
  });

  it('enforces hard contraindications for 3-in-1 TNA (neonate, L-Cysteine, Heparin, Iron Dextran, Albumin, Omegaven)', () => {
    const base = {
      cohort: 'adult_stable' as const,
      ileProductId: 'smoflipid-20',
      aaStockId: 'clinisol-15',
      finalAaPercent: 5.0,
      finalDextrosePercent: 15.0,
      finalLipidPercent: 3.0,
      calciumMeq: 10,
      magnesiumMeq: 12,
      finalBagVolumeMl: 2000,
      lCysteineHclMgPerGramAa: 0,
      heparinUnitsPerMlBag: 0,
      ironDextranIncluded: false,
      albuminIncluded: false,
    };

    expect(screenTnaStability({ ...base, cohort: 'preterm_neonate' }).status).toBe(
      'INCOMPATIBLE',
    );
    expect(screenTnaStability({ ...base, lCysteineHclMgPerGramAa: 22 }).status).toBe(
      'INCOMPATIBLE',
    );
    expect(screenTnaStability({ ...base, heparinUnitsPerMlBag: 0.5 }).status).toBe(
      'INCOMPATIBLE',
    );
    expect(screenTnaStability({ ...base, ironDextranIncluded: true }).status).toBe(
      'INCOMPATIBLE',
    );
    expect(screenTnaStability({ ...base, albuminIncluded: true }).status).toBe(
      'INCOMPATIBLE',
    );
    expect(screenTnaStability({ ...base, ileProductId: 'omegaven-10' }).status).toBe(
      'INCOMPATIBLE',
    );
  });

  it('enforces divalent cation ceiling (Ca + Mg >= 20 mEq/L) and brand-specific TNA bounds', () => {
    const base = {
      cohort: 'adult_stable' as const,
      ileProductId: 'clinolipid-20',
      aaStockId: 'clinisol-15',
      finalAaPercent: 5.0,
      finalDextrosePercent: 15.0,
      finalLipidPercent: 3.0,
      calciumMeq: 10,
      magnesiumMeq: 12,
      finalBagVolumeMl: 2000,
      lCysteineHclMgPerGramAa: 0,
      heparinUnitsPerMlBag: 0,
      ironDextranIncluded: false,
      albuminIncluded: false,
    };

    expect(screenTnaStability(base).status).toBe('COMPATIBLE');
    expect(
      screenTnaStability({ ...base, calciumMeq: 20, magnesiumMeq: 20 }).status,
    ).toBe('INCOMPATIBLE');
    expect(
      screenTnaStability({ ...base, calciumMeq: 16, magnesiumMeq: 18 }).status,
    ).toBe('CAUTION');
    expect(
      screenTnaStability({ ...base, finalLipidPercent: 4.5 }).status,
    ).toBe('INCOMPATIBLE');
  });
});
