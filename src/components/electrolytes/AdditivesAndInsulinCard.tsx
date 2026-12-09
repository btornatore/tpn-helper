import React, { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Pill, Plus, Syringe, Trash2 } from 'lucide-react';
import { DAY1_PN_INSULIN_RECOMMENDATIONS } from '../../data/insulinGuidelines';
import {
  getTraceElementById,
  MULTIVITAMIN_CATALOG,
  TRACE_ELEMENT_CATALOG,
} from '../../data/micronutrientCatalog';
import {
  formatTraceElementOrderLabel,
  getEffectiveTraceElementOrders,
  hasMultipleMultiTraceBases,
  type TraceRecommendation,
} from '../../engine';
import type { InsulinTitrationOptions } from '../../hooks/usePnCalculation';
import type {
  AdditiveOrders,
  InsulinTitrationResult,
  TraceElementOrderItem,
} from '../../types/pn';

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

  const traceOrders = getEffectiveTraceElementOrders(additives);
  const selectedTraceIds = new Set(traceOrders.map((o) => o.productId));
  const multipleMultiTraceBases = hasMultipleMultiTraceBases(traceOrders);

  const commitTraceOrders = (nextOrders: TraceElementOrderItem[]) => {
    const totalMl = nextOrders.reduce((sum, item) => sum + Math.max(0, item.doseMl), 0);
    onChangeAdditives((prev) => ({
      ...prev,
      traceElementOrders: nextOrders,
      traceElementId: nextOrders[0]?.productId ?? 'none',
      traceElementVolumeMl: Number(totalMl.toFixed(2)),
    }));
  };

  const handleAddTraceProduct = (productId: string) => {
    if (!productId || selectedTraceIds.has(productId)) return;
    commitTraceOrders([...traceOrders, { productId, doseMl: 1.0 }]);
  };

  const handleUpdateTraceDose = (productId: string, doseMl: number) => {
    const safeDose = Math.max(0, Number.isFinite(doseMl) ? doseMl : 0);
    commitTraceOrders(
      traceOrders.map((item) =>
        item.productId === productId ? { ...item, doseMl: safeDose } : item,
      ),
    );
  };

  const handleRemoveTraceProduct = (productId: string) => {
    commitTraceOrders(traceOrders.filter((item) => item.productId !== productId));
  };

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

      {/* MVI & Multi-Select Trace Elements */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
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
            htmlFor="additive-trace-add"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Add Trace Element
          </label>
          <div className="mt-1 flex items-center gap-1.5">
            <select
              id="additive-trace-add"
              value=""
              onChange={(e) => handleAddTraceProduct(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="">+ Select trace product...</option>
              {ADULT_TRACES.map((t) => (
                <option
                  key={t.id}
                  value={t.id}
                  disabled={selectedTraceIds.has(t.id)}
                >
                  {t.name}
                  {selectedTraceIds.has(t.id) ? ' (Added)' : ''}
                </option>
              ))}
            </select>
          </div>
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

      {/* Active Trace Element Additives List */}
      <div className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/30">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Active Trace Element Additives ({traceOrders.length})
          </span>
          {traceRecommendation.holdMultiTraceForCholestasis && (
            <button
              type="button"
              onClick={() =>
                commitTraceOrders([
                  { productId: 'zinc-sulfate', doseMl: 1.0 },
                  { productId: 'selenious-acid', doseMl: 1.0 },
                ])
              }
              className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
            >
              <Plus className="h-3 w-3" />
              Switch to Cholestasis Regimen (Zn + Se)
            </button>
          )}
        </div>

        {multipleMultiTraceBases && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Multiple multi-trace base products selected. Verify cumulative Copper and Manganese dosing to avoid trace element excess.
            </span>
          </div>
        )}

        {traceOrders.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No trace elements selected (held). Use &ldquo;Add Trace Element&rdquo; above to add a multi-trace base or individual trace products.
          </p>
        ) : (
          <div className="space-y-1.5">
            {traceOrders.map((item) => {
              const product = getTraceElementById(item.productId);
              const isMulti = product?.type === 'multi_trace';
              return (
                <div
                  key={item.productId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {formatTraceElementOrderLabel(item)}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        isMulti
                          ? 'bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {isMulti ? 'Multi-Trace Base' : 'Individual'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400">
                      <span>mL/d</span>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        step={0.1}
                        aria-label={`${product?.name ?? item.productId} volume mL per day`}
                        value={item.doseMl}
                        onChange={(e) =>
                          handleUpdateTraceDose(item.productId, Number(e.target.value))
                        }
                        className="w-16 rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs tabular-nums dark:border-slate-700 dark:bg-slate-900"
                      />
                    </label>
                    <button
                      type="button"
                      aria-label={`Remove ${product?.name ?? item.productId}`}
                      onClick={() => handleRemoveTraceProduct(item.productId)}
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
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
                  <strong>Recommendation (Rounded Nearest 5):</strong>{' '}
                  {insulinResult.recommendedTitratedUnits} units regular insulin
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                  Unrounded ratio: {insulinResult.recommendedInitialIcrUnitsPerGramDex.toFixed(3)} units/g dextrose
                  {' • '}Unrounded dose: {insulinResult.unroundedTitratedUnits.toFixed(1)} units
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

            {/* Read-Only Day 1 PN Insulin Recommendations Reference Table */}
            <div className="border-t border-slate-200 pt-3 dark:border-slate-700">
              <div className="mb-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                Day 1 PN Insulin Recommendations (KB Reference — Read-Only)
              </div>
              <div className="overflow-x-auto rounded-md border border-slate-200 dark:border-slate-700">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                    <tr>
                      <th className="px-2 py-1.5 font-semibold">Risk Group</th>
                      <th className="px-2 py-1.5 font-semibold">Baseline BG</th>
                      <th className="px-2 py-1.5 font-semibold">Initial ICR</th>
                      <th className="px-2 py-1.5 font-semibold">U / g Dex</th>
                      <th className="px-2 py-1.5 font-semibold">Clinical Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-slate-950">
                    {DAY1_PN_INSULIN_RECOMMENDATIONS.map((row) => (
                      <tr key={row.id}>
                        <td className="px-2 py-1 font-medium text-slate-800 dark:text-slate-200">
                          {row.riskCategory}
                        </td>
                        <td className="px-2 py-1 tabular-nums text-slate-700 dark:text-slate-300">
                          {row.bloodGlucoseRange}
                        </td>
                        <td className="px-2 py-1 font-semibold tabular-nums text-indigo-700 dark:text-indigo-300">
                          {row.recommendedIcr}
                        </td>
                        <td className="px-2 py-1 tabular-nums text-slate-600 dark:text-slate-400">
                          {row.unitsPerGramDex}
                        </td>
                        <td className="px-2 py-1 text-slate-600 dark:text-slate-400">
                          {row.clinicalNote}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
