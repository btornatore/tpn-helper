import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, ClipboardCopy, FileText, Filter } from 'lucide-react';
import type { PnCalculationBundle } from '../../hooks/usePnCalculation';
import type { VascularAccessRoute } from '../../types/pn';

export interface StickySummaryCardProps {
  calc: PnCalculationBundle;
  route: VascularAccessRoute;
  customRdNoteText?: string;
  onJumpToOutputSuite?: () => void;
}

export const StickySummaryCard: React.FC<StickySummaryCardProps> = ({
  calc,
  route,
  customRdNoteText,
  onJumpToOutputSuite,
}) => {
  const [copiedType, setCopiedType] = useState<'ehr' | 'note' | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const weightKg = Math.max(0.1, calc.anthro.effectiveDosingWeightKg);
  const totalKcalKg = calc.totalKcalWithConcomitant / weightKg;
  const pnKcalKg = calc.pnKcal / weightKg;
  const aaGKg = calc.aminoAcidsGrams / weightKg;
  const lipidGKg = calc.lipidGrams / weightKg;

  const osmoExceeded =
    (route === 'peripheral' && calc.osmolarityMOsmPerL > 900) ||
    (route === 'midline' && calc.osmolarityMOsmPerL > 900);
  const osmoCaution =
    route === 'midline' &&
    calc.osmolarityMOsmPerL >= 850 &&
    calc.osmolarityMOsmPerL <= 900;

  const handleCopy = async (type: 'ehr' | 'note', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 2000);
    } catch {
      setCopiedType(null);
    }
  };

  return (
    <section
      aria-label="Real-time PN regimen summary"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Live Regimen Summary
          </span>
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {calc.regimenLabel}
          </h2>
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${
            osmoExceeded
              ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
              : osmoCaution
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          {route}
        </span>
      </div>

      {/* Key Metric Grid */}
      <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/50">
          <div className="text-slate-500 dark:text-slate-400">Total Energy (incl. drips)</div>
          <div className="mt-0.5 text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {Math.round(calc.totalKcalWithConcomitant)} kcal/d
          </div>
          <div className="text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
            {totalKcalKg.toFixed(1)} kcal/kg • PN: {Math.round(calc.pnKcal)} ({pnKcalKg.toFixed(1)}/kg)
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/50">
          <div className="text-slate-500 dark:text-slate-400">Amino Acids</div>
          <div className="mt-0.5 text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {calc.aminoAcidsGrams.toFixed(1)} g/d
          </div>
          <div className="text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
            {aaGKg.toFixed(2)} g/kg/d
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/50">
          <div className="text-slate-500 dark:text-slate-400">Dextrose (Hydrous) &amp; GIR</div>
          <div className="mt-0.5 text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {calc.dextroseHydrousGrams.toFixed(1)} g/d
          </div>
          <div className="text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
            24h GIR: {calc.gir24hMgKgMin.toFixed(2)} mg/kg/min
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/50">
          <div className="text-slate-500 dark:text-slate-400">Lipid (ILE)</div>
          <div className="mt-0.5 text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {calc.lipidGrams.toFixed(1)} g/d
          </div>
          <div className="text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
            {lipidGKg.toFixed(2)} g/kg/d
            {calc.ileSeparateVolumeMl > 0 && ` • ${calc.ileSeparateRateMlHr.toFixed(1)} mL/hr`}
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/50">
          <div className="text-slate-500 dark:text-slate-400">PN Bag Volume &amp; Rate</div>
          <div className="mt-0.5 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {Math.round(calc.totalVolumeMl)} mL/d
          </div>
          <div className="text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
            {calc.bagInfusionRateMlHr.toFixed(1)} mL/hr ({calc.cyclingResult.durationHours} hr)
          </div>
        </div>

        <div
          className={`rounded-lg p-2.5 ${
            osmoExceeded
              ? 'bg-red-50 dark:bg-red-950/40'
              : osmoCaution
                ? 'bg-amber-50 dark:bg-amber-950/40'
                : 'bg-slate-50 dark:bg-slate-800/50'
          }`}
        >
          <div className="text-slate-500 dark:text-slate-400">Osmolarity</div>
          <div className="mt-0.5 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {Math.round(calc.osmolarityMOsmPerL)} mOsm/L
          </div>
          <div className="text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
            {calc.empiricalOsmolarityMOsmPerL !== undefined
              ? `Empirical: ${Math.round(calc.empiricalOsmolarityMOsmPerL)}`
              : 'PPN ceiling ≤ 900'}
          </div>
        </div>
      </div>

      {/* Administration Standards */}
      <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-[11px] text-slate-700 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300">
        <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
          <Filter className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
          Administration Standards
        </div>
        <p className="mt-1">{calc.adminStandards.filterSpec}</p>
        <p className="mt-0.5 text-slate-600 dark:text-slate-400">
          Hang time: PN/TNA {calc.adminStandards.pnHangTimeHours}h • Separate ILE{' '}
          {calc.adminStandards.ileHangTimeHours}h/container
        </p>
      </div>

      {/* 1-Click Copy Actions */}
      <div className="print:hidden mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => handleCopy('ehr', calc.ehrOrderText)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {copiedType === 'ehr' ? (
            <>
              <Check className="h-3.5 w-3.5" />
              Copied Order
            </>
          ) : (
            <>
              <ClipboardCopy className="h-3.5 w-3.5" />
              Copy EHR Order
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleCopy('note', customRdNoteText ?? calc.rdProgressNoteText)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
        >
          {copiedType === 'note' ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-500" />
              Copied Note
            </>
          ) : (
            <>
              <FileText className="h-3.5 w-3.5" />
              Copy RD Note
            </>
          )}
        </button>
      </div>

      <button
        type="button"
        onClick={() => setShowPreview((v) => !v)}
        className="mt-2 flex w-full items-center justify-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
      >
        {showPreview ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" /> Hide Order / Note Preview
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" /> Preview Generated Order &amp; Note
          </>
        )}
      </button>

      {showPreview && (
        <pre className="mt-2 max-h-56 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-[11px] whitespace-pre-wrap text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
          {calc.ehrOrderText}
        </pre>
      )}

      {onJumpToOutputSuite && (
        <button
          type="button"
          onClick={onJumpToOutputSuite}
          className="mt-2 flex w-full items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200 dark:hover:bg-indigo-900/50"
        >
          Open Full Order &amp; Note Suite
        </button>
      )}
    </section>
  );
};
