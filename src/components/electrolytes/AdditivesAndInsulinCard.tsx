import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Pill, Syringe } from 'lucide-react';
import { MULTIVITAMIN_CATALOG, TRACE_ELEMENT_CATALOG } from '../../data/micronutrientCatalog';
import type { TraceRecommendation } from '../../engine';
import type { InsulinTitrationOptions } from '../../hooks/usePnCalculation';
import type { AdditiveOrders, InsulinTitrationResult } from '../../types/pn';

export interface AdditivesAndInsulinCardProps {
  additives: AdditiveOrders;
  traceRecommendation: TraceRecommendation;
  insulinResult: InsulinTitrationResult;
  insulinOptions: InsulinTitrationOptions;
  isTna: boolean;
  onChangeAdditives: (updater: (prev: AdditiveOrders) => AdditiveOrders) => void;
  onChangeInsulinOptions: (
    updater: (prev: InsulinTitrationOptions) => InsulinTitrationOptions,
  ) => void;
}

const ADULT_MVIS = MULTIVITAMIN_CATALOG.filter((m) => m.id !== 'infuvite-pediatric');
const ADULT_TRACES = TRACE_ELEMENT_CATALOG.filter((t) => t.id !== 'multrys');

export const AdditivesAndInsulinCard: React.FC<AdditivesAndInsulinCardProps> = ({
  additives,
  traceRecommendation,
  insulinResult,
  insulinOptions,
  isTna,
  onChangeAdditives,
  onChangeInsulinOptions,
}) => {
  const [showInsulinTitration, setShowInsulinTitration] = useState(false);

  return (
    <section
      aria-label="Micronutrients, additives, and insulin titration"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Pill className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            4. Micronutrients, Additives &amp; Insulin Titration
          </h2>
        </div>

        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            traceRecommendation.holdMultiTraceForCholestasis
              ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
          }`}
        >
          {traceRecommendation.holdMultiTraceForCholestasis
            ? 'Cholestasis: Hold Multi-Trace (Cu/Mn)'
            : 'Trace Elements: Full Tralement Eligible'}
        </span>
      </div>

      {/* MVI & Trace */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="additive-mvi"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Adult Multivitamin (MVI)
          </label>
          <select
            id="additive-mvi"
            value={additives.multivitaminId}
            onChange={(e) =>
              onChangeAdditives((prev) => ({
                ...prev,
                multivitaminId: e.target.value,
                multivitaminVolumeMl: 10,
              }))
            }
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
          >
            {ADULT_MVIS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="additive-trace"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Trace Element Product
          </label>
          <select
            id="additive-trace"
            value={additives.traceElementId}
            onChange={(e) =>
              onChangeAdditives((prev) => ({
                ...prev,
                traceElementId: e.target.value,
                traceElementVolumeMl: e.target.value === 'none' ? 0 : 1,
              }))
            }
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="none">None / Held (Cholestasis)</option>
            {ADULT_TRACES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="additive-trace-vol"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Trace Volume (mL/day)
          </label>
          <input
            id="additive-trace-vol"
            type="number"
            min={0}
            max={5}
            step={0.1}
            value={additives.traceElementVolumeMl}
            onChange={(e) =>
              onChangeAdditives((prev) => ({
                ...prev,
                traceElementVolumeMl: Math.max(0, Number(e.target.value) || 0),
              }))
            }
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div>
          <label
            htmlFor="additive-thiamine"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Thiamine HCl (mg/day)
          </label>
          <input
            id="additive-thiamine"
            type="number"
            min={0}
            step={25}
            value={additives.thiamineMg}
            onChange={(e) =>
              onChangeAdditives((prev) => ({
                ...prev,
                thiamineMg: Math.max(0, Number(e.target.value) || 0),
              }))
            }
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
      </div>

      {/* Additional Micronutrients & Regular Insulin */}
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {(
          [
            { key: 'extraZincMg', label: 'Extra Zn (mg)', step: 1 },
            { key: 'extraSeleniumMcg', label: 'Extra Se (mcg)', step: 10 },
            { key: 'folicAcidMg', label: 'Folic Acid (mg)', step: 0.5 },
            { key: 'phytonadioneMg', label: 'Vit K1 (mg)', step: 0.5 },
            { key: 'famotidineMg', label: 'Famotidine (mg)', step: 10 },
            { key: 'regularInsulinUnits', label: 'Reg Insulin (units)', step: 1 },
          ] as const
        ).map(({ key, label, step }) => (
          <div key={key}>
            <label
              htmlFor={`add-${key}`}
              className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
            >
              {label}
            </label>
            <input
              id={`add-${key}`}
              type="number"
              min={0}
              step={step}
              value={additives[key]}
              onChange={(e) => {
                const val = Math.max(0, Number(e.target.value) || 0);
                onChangeAdditives((prev) => ({ ...prev, [key]: val }));
              }}
              className="mt-0.5 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        ))}
      </div>

      {/* TNA Contraindicated Additive Flags */}
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-700 dark:text-slate-300">
        {(
          [
            { key: 'ironDextranIncluded', label: 'Iron Dextran (TNA Contraindicated)' },
            { key: 'albuminIncluded', label: 'Albumin in Bag (TNA Contraindicated)' },
            { key: 'octreotideRequestedInBag', label: 'Octreotide in Bag (Adsorption Warning)' },
          ] as const
        ).map(({ key, label }) => (
          <label key={key} className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={additives[key]}
              onChange={(e) =>
                onChangeAdditives((prev) => ({ ...prev, [key]: e.target.checked }))
              }
              className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
            />
            <span className={isTna && additives[key] ? 'font-semibold text-red-600 dark:text-red-400' : ''}>
              {label}
            </span>
          </label>
        ))}
      </div>

      {/* Insulin Titration Helper */}
      <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setShowInsulinTitration((v) => !v)}
          className="flex w-full items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200"
        >
          <span className="flex items-center gap-1.5">
            <Syringe className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            Insulin Initiation &amp; Day-2+ (PNi + CFi) Titration Calculator
            <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] tabular-nums text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
              Suggested: {insulinResult.recommendedTitratedUnits} units
            </span>
          </span>
          {showInsulinTitration ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </button>

        {showInsulinTitration && (
          <div className="mt-3 space-y-3 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-800/40">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="prev-pni"
                  className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                >
                  Previous Bag Insulin (PNi units)
                </label>
                <input
                  id="prev-pni"
                  type="number"
                  min={0}
                  step={1}
                  placeholder="Day 1 = blank"
                  value={insulinOptions.previousBagInsulinUnits ?? ''}
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    onChangeInsulinOptions((prev) => ({
                      ...prev,
                      previousBagInsulinUnits: raw === '' ? undefined : Math.max(0, Number(raw) || 0),
                    }));
                  }}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label
                  htmlFor="prev-dex"
                  className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                >
                  Previous Bag Dextrose (g)
                </label>
                <input
                  id="prev-dex"
                  type="number"
                  min={0}
                  step={10}
                  placeholder="Optional"
                  value={insulinOptions.previousBagDextroseGrams ?? ''}
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    onChangeInsulinOptions((prev) => ({
                      ...prev,
                      previousBagDextroseGrams: raw === '' ? undefined : Math.max(0, Number(raw) || 0),
                    }));
                  }}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label
                  htmlFor="prev-cfi"
                  className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                >
                  Prior 24h Correctional Insulin (CFi units)
                </label>
                <input
                  id="prev-cfi"
                  type="number"
                  min={0}
                  step={1}
                  placeholder="0"
                  value={insulinOptions.previous24hCorrectionalInsulinUnits ?? ''}
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    onChangeInsulinOptions((prev) => ({
                      ...prev,
                      previous24hCorrectionalInsulinUnits:
                        raw === '' ? undefined : Math.max(0, Number(raw) || 0),
                    }));
                  }}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-slate-700 dark:text-slate-300">
                <div>
                  <strong>Recommendation:</strong> {insulinResult.recommendedTitratedUnits} units
                  regular insulin (ICR {insulinResult.recommendedInitialIcrUnitsPerGramDex.toFixed(3)}{' '}
                  U/g Dex)
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                  {insulinResult.rationale}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onChangeAdditives((prev) => ({
                    ...prev,
                    regularInsulinUnits: insulinResult.recommendedTitratedUnits,
                  }))
                }
                className="rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Apply {insulinResult.recommendedTitratedUnits} Units
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
