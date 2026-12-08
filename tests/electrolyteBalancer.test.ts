import { describe, expect, it } from 'vitest';
import {
  balanceElectrolytes,
  calculateAnionGap,
  getRecommendedClAcetateBracket,
} from '../src/engine/electrolyteBalancer';

describe('5-Step Electrolyte Balancer & Acid-Base Engine', () => {
  it('maps all 5 HCO3- brackets to exact Cl:Acetate ratios', () => {
    expect(getRecommendedClAcetateBracket(18).recommendedChloridePct).toBe(0);
    expect(getRecommendedClAcetateBracket(19).recommendedAcetatePct).toBe(100);
    expect(getRecommendedClAcetateBracket(21).recommendedChloridePct).toBe(25);
    expect(getRecommendedClAcetateBracket(24).recommendedChloridePct).toBe(50);
    expect(getRecommendedClAcetateBracket(undefined).recommendedChloridePct).toBe(50);
    expect(getRecommendedClAcetateBracket(27).recommendedChloridePct).toBe(75);
    expect(getRecommendedClAcetateBracket(29).recommendedChloridePct).toBe(100);
    expect(getRecommendedClAcetateBracket(32).recommendedAcetatePct).toBe(0);
  });

  it('computes raw and albumin-corrected Anion Gap', () => {
    const normal = calculateAnionGap({
      sodiumMeqPerL: 134,
      chlorideMeqPerL: 106,
      bicarbonateMeqPerL: 18,
    });
    expect(normal.rawAnionGap).toBe(10);
    expect(normal.isElevatedAnionGap).toBe(false);

    const hypoAlb = calculateAnionGap({
      sodiumMeqPerL: 138,
      chlorideMeqPerL: 104,
      bicarbonateMeqPerL: 22,
      albuminGPerDl: 2.0,
    });
    expect(hypoAlb.rawAnionGap).toBe(12);
    expect(hypoAlb.correctedAnionGap).toBe(17);
    expect(hypoAlb.isElevatedAnionGap).toBe(true);
  });

  it('supports both 4.4 mEq K / 3 mmol P and 4.7 mEq K / 3 mmol P KPhos concentrates', () => {
    const base = {
      targets: {
        sodiumMeq: 100,
        potassiumMeq: 80,
        calciumMeq: 10,
        magnesiumMeq: 12,
        phosphorusMmol: 30,
        chlorideToAcetateRatioPct: 50,
        preferSodiumPhosphate: false,
      },
      aaStockId: 'clinisol-15',
      aaStockVolumeMl: 600,
    };

    const optA = balanceElectrolytes({
      ...base,
      potassiumPhosphateStockId: 'kphos-3mmol-4.4k',
    });
    expect(optA.kPhosPotassiumMeq).toBeCloseTo(44.0, 2);
    expect(optA.kClMeq + optA.kAcetateMeq).toBeCloseTo(36.0, 2);

    const optB = balanceElectrolytes({
      ...base,
      potassiumPhosphateStockId: 'kphos-3mmol-4.7k',
    });
    expect(optB.kPhosPotassiumMeq).toBeCloseTo(47.0, 2);
    expect(optB.kClMeq + optB.kAcetateMeq).toBeCloseTo(33.0, 2);
  });

  it('auto-splits KPhos -> NaPhos when KPhos K exceeds target K, and flags coupled cation floor if Na exceeded', () => {
    const split = balanceElectrolytes({
      targets: {
        sodiumMeq: 80,
        potassiumMeq: 22,
        calciumMeq: 10,
        magnesiumMeq: 10,
        phosphorusMmol: 30,
        chlorideToAcetateRatioPct: 50,
        preferSodiumPhosphate: false,
      },
      aaStockId: 'clinisol-15',
      aaStockVolumeMl: 500,
    });
    expect(split.kPhosPhosphateMmol).toBeCloseTo(15.0, 2);
    expect(split.kPhosPotassiumMeq).toBeCloseTo(22.0, 2);
    expect(split.naPhosPhosphateMmol).toBeCloseTo(15.0, 2);
    expect(split.naPhosSodiumMeq).toBeCloseTo(20.0, 2);
    expect(split.coupledCationFloorExceeded).toBe(false);

    const exceeded = balanceElectrolytes({
      targets: {
        sodiumMeq: 10,
        potassiumMeq: 0,
        calciumMeq: 10,
        magnesiumMeq: 10,
        phosphorusMmol: 30,
        chlorideToAcetateRatioPct: 50,
        preferSodiumPhosphate: false,
      },
      aaStockId: 'clinisol-15',
      aaStockVolumeMl: 500,
    });
    expect(exceeded.coupledCationFloorExceeded).toBe(true);
    expect(exceeded.unfulfilledSodiumShortfallMeq).toBeCloseTo(30.0, 2);
  });

  it('accounts for Travasol intrinsic chloride/acetate and ELCYS 0.285 mEq Cl-/mL acid load', () => {
    const res = balanceElectrolytes({
      targets: {
        sodiumMeq: 40,
        potassiumMeq: 30,
        calciumMeq: 10,
        magnesiumMeq: 8,
        phosphorusMmol: 15,
        chlorideToAcetateRatioPct: 0,
        preferSodiumPhosphate: false,
      },
      aaStockId: 'travasol-10',
      aaStockVolumeMl: 1000,
      elcysVolumeMl: 2.0,
    });
    expect(res.intrinsicAaAcetateMeq).toBeCloseTo(88.0, 2);
    expect(res.intrinsicAaChlorideMeq).toBeCloseTo(40.0, 2);
    expect(res.elcysChlorideAcidLoadMeq).toBeCloseTo(0.57, 2);
    expect(res.totalChlorideMeq).toBeCloseTo(40.57, 2);
  });
});
