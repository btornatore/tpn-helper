import React from 'react';
import { Scale, Sparkles } from 'lucide-react';
import type { Mcb2ChamberResult, Mcb3ChamberResult } from '../../engine';
import type {
  ElectrolyteSaltBreakdown,
  ElectrolyteTargets,
  PnDeliveryModality,
} from '../../types/pn';

export interface SaltBalancerPanelProps {
  modality: PnDeliveryModality;
  electrolytes: ElectrolyteTargets;
  saltBreakdown?: ElectrolyteSaltBreakdown;
  mcb2Result?: Mcb2ChamberResult;
  mcb3Result?: Mcb3ChamberResult;
  serumBicarbonateMeqPerL?: number;
  suggestedRatioPct: number;
  suggestedRatioRationale: string;
  onChangeElectrolytes: (updater: (prev: ElectrolyteTargets) => ElectrolyteTargets) => void;
}

export const SaltBalancerPanel: React.FC<SaltBalancerPanelProps> = ({
  modality,
  electrolytes,
  saltBreakdown,
  mcb2Result,
  mcb3Result,
  serumBicarbonateMeqPerL,
  suggestedRatioPct,
  suggestedRatioRationale,
  onChangeElectrolytes,
}) => {
  const isMcb = modality === 'mcb_2chamber' || modality === 'mcb_3chamber';
  const mcbElectrolytes = mcb2Result ?? mcb3Result;

  return (
    <section
      aria-label="Electrolyte salt balancer and acid-base panel"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            3. Electrolyte 5-Step Salt Balancer &amp; Acid-Base (Cl:Acetate)
          </h2>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          Phosphorus strictly in mmol
        </span>
      </div>

      {isMcb && mcbElectrolytes ? (
        <div className="space-y-3">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Multi-chamber bags deliver fixed intrinsic electrolytes per liter. Review delivered
            amounts below (any additional electrolytes require pharmacy verification):
          </p>
          <div className="grid grid-cols-2 gap-2.5 text-xs tabular-nums sm:grid-cols-4 lg:grid-cols-7">
            {[
              { label: 'Na+', val: `${mcbElectrolytes.sodiumMeq.toFixed(1)} mEq` },
              { label: 'K+', val: `${mcbElectrolytes.potassiumMeq.toFixed(1)} mEq` },
              { label: 'Phos', val: `${mcbElectrolytes.phosphateMmol.toFixed(1)} mmol` },
              { label: 'Mg2+', val: `${mcbElectrolytes.magnesiumMeq.toFixed(1)} mEq` },
              { label: 'Ca2+', val: `${mcbElectrolytes.calciumMeq.toFixed(1)} mEq` },
              { label: 'Acetate-', val: `${mcbElectrolytes.acetateMeq.toFixed(1)} mEq` },
              { label: 'Cl-', val: `${mcbElectrolytes.chlorideMeq.toFixed(1)} mEq` },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-800/50"
              >
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.label}</div>
                <div className="mt-0.5 font-bold text-slate-900 dark:text-slate-100">{item.val}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Daily Electrolyte Targets */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {(
              [
                { key: 'phosphorusMmol', label: 'Phosphorus (mmol/d)', step: 3 },
                { key: 'potassiumMeq', label: 'Potassium (mEq/d)', step: 5 },
                { key: 'sodiumMeq', label: 'Sodium (mEq/d)', step: 5 },
                { key: 'magnesiumMeq', label: 'Magnesium (mEq/d)', step: 2 },
                { key: 'calciumMeq', label: 'Calcium (mEq/d)', step: 2 },
              ] as const
            ).map(({ key, label, step }) => (
              <div key={key}>
                <label
                  htmlFor={`elyte-${key}`}
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  {label}
                </label>
                <input
                  id={`elyte-${key}`}
                  type="number"
                  min={0}
                  step={step}
                  value={electrolytes[key]}
                  onChange={(e) => {
                    const val = Math.max(0, Number(e.target.value) || 0);
                    onChangeElectrolytes((prev) => ({ ...prev, [key]: val }));
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            ))}
          </div>

          {/* HCO3- Driven Cl:Acetate Slider + Prefer NaPhos */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label
                  htmlFor="cl-acetate-slider"
                  className="text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  Added Salt Chloride : Acetate Ratio —{' '}
                  <span className="tabular-nums text-indigo-700 dark:text-indigo-300">
                    {electrolytes.chlorideToAcetateRatioPct}% Cl /{' '}
                    {100 - electrolytes.chlorideToAcetateRatioPct}% Acetate
                  </span>
                </label>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {serumBicarbonateMeqPerL !== undefined
                    ? `Serum HCO3- = ${serumBicarbonateMeqPerL} mEq/L → `
                    : 'No serum HCO3- entered → '}
                  {suggestedRatioRationale}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={electrolytes.preferSodiumPhosphate}
                    onChange={(e) =>
                      onChangeElectrolytes((prev) => ({
                        ...prev,
                        preferSodiumPhosphate: e.target.checked,
                      }))
                    }
                    className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                  />
                  Prefer NaPhos
                </label>

                <button
                  type="button"
                  onClick={() =>
                    onChangeElectrolytes((prev) => ({
                      ...prev,
                      chlorideToAcetateRatioPct: suggestedRatioPct,
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Sparkles className="h-3 w-3" />
                  Apply {suggestedRatioPct}% Cl Bracket
                </button>
              </div>
            </div>

            <input
              id="cl-acetate-slider"
              type="range"
              min={0}
              max={100}
              step={5}
              aria-valuetext={`${electrolytes.chlorideToAcetateRatioPct}% Chloride, ${100 - electrolytes.chlorideToAcetateRatioPct}% Acetate`}
              value={electrolytes.chlorideToAcetateRatioPct}
              onChange={(e) =>
                onChangeElectrolytes((prev) => ({
                  ...prev,
                  chlorideToAcetateRatioPct: Number(e.target.value),
                }))
              }
              className="mt-2 w-full accent-indigo-600"
            />
          </div>

          {/* 5-Step Salt Breakdown Table (mEq Primary, mL Secondary) */}
          {saltBreakdown && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                <span>
                  5-Step Minimal-Salt Allocation (<strong>mEq / mmol primary</strong>, compounding mL secondary)
                </span>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                  Active Salts: {saltBreakdown.distinctSaltCount}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs tabular-nums sm:grid-cols-4">
                {[
                  {
                    name: 'KPhos',
                    primary: `${saltBreakdown.kPhosPhosphateMmol.toFixed(1)} mmol P / ${saltBreakdown.kPhosPotassiumMeq.toFixed(1)} mEq K`,
                    secondary: `${saltBreakdown.kPhosMl.toFixed(2)} mL`,
                    active: saltBreakdown.kPhosPhosphateMmol > 1e-6,
                  },
                  {
                    name: 'NaPhos',
                    primary: `${saltBreakdown.naPhosPhosphateMmol.toFixed(1)} mmol P / ${saltBreakdown.naPhosSodiumMeq.toFixed(1)} mEq Na`,
                    secondary: `${saltBreakdown.naPhosMl.toFixed(2)} mL`,
                    active: saltBreakdown.naPhosPhosphateMmol > 1e-6,
                  },
                  {
                    name: 'KCl (2 mEq/mL)',
                    primary: `${saltBreakdown.kClMeq.toFixed(1)} mEq`,
                    secondary: `${saltBreakdown.kClMl.toFixed(2)} mL`,
                    active: saltBreakdown.kClMeq > 1e-6,
                  },
                  {
                    name: 'K Acetate (2 mEq/mL)',
                    primary: `${saltBreakdown.kAcetateMeq.toFixed(1)} mEq`,
                    secondary: `${saltBreakdown.kAcetateMl.toFixed(2)} mL`,
                    active: saltBreakdown.kAcetateMeq > 1e-6,
                  },
                  {
                    name: 'NaCl (4 mEq/mL)',
                    primary: `${saltBreakdown.naClMeq.toFixed(1)} mEq`,
                    secondary: `${saltBreakdown.naClMl.toFixed(2)} mL`,
                    active: saltBreakdown.naClMeq > 1e-6,
                  },
                  {
                    name: 'Na Acetate (2 mEq/mL)',
                    primary: `${saltBreakdown.naAcetateMeq.toFixed(1)} mEq`,
                    secondary: `${saltBreakdown.naAcetateMl.toFixed(2)} mL`,
                    active: saltBreakdown.naAcetateMeq > 1e-6,
                  },
                  {
                    name: 'MgSO4 50%',
                    primary: `${saltBreakdown.mgSulfateMeq.toFixed(1)} mEq`,
                    secondary: `${saltBreakdown.mgSulfateMl.toFixed(2)} mL`,
                    active: saltBreakdown.mgSulfateMeq > 1e-6,
                  },
                  {
                    name: 'Ca Gluconate 10%',
                    primary: `${saltBreakdown.caGluconateMeq.toFixed(1)} mEq`,
                    secondary: `${saltBreakdown.caGluconateMl.toFixed(2)} mL`,
                    active: saltBreakdown.caGluconateMeq > 1e-6,
                  },
                ].map((s) => (
                  <div
                    key={s.name}
                    className={`rounded-lg border p-2 ${
                      s.active
                        ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950'
                        : 'border-slate-200/60 bg-slate-50/50 opacity-60 dark:border-slate-800/60 dark:bg-slate-900/40'
                    }`}
                  >
                    <div className="font-medium text-slate-700 dark:text-slate-300">{s.name}</div>
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {s.primary}
                    </div>
                    <div className="text-[11px] text-slate-500">Compounding: {s.secondary}</div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs tabular-nums text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                <span>
                  Intrinsic AA Acetate: <strong>{saltBreakdown.intrinsicAaAcetateMeq.toFixed(1)} mEq</strong>{' '}
                  • Intrinsic AA Cl: <strong>{saltBreakdown.intrinsicAaChlorideMeq.toFixed(1)} mEq</strong>
                </span>
                <span>
                  Total Bag Acetate: <strong>{saltBreakdown.totalAcetateMeq.toFixed(1)} mEq</strong> •
                  Total Cl: <strong>{saltBreakdown.totalChlorideMeq.toFixed(1)} mEq</strong>
                </span>
              </div>

              {saltBreakdown.coupledCationFloorExceeded && (
                <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                  Coupled phosphate cation floor exceeded: Na/K from KPhos/NaPhos exceeds target
                  Na/K (Na shortfall {saltBreakdown.unfulfilledSodiumShortfallMeq.toFixed(1)} mEq, K
                  shortfall {saltBreakdown.unfulfilledPotassiumShortfallMeq.toFixed(1)} mEq).
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
