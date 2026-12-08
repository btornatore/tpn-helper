import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Droplets,
  Filter,
} from 'lucide-react';

export interface EhrOrderPreviewProps {
  ehrOrderText: string;
  regimenLabel: string;
  totalVolumeMl: number;
  bagInfusionRateMlHr: number;
  ileSeparateVolumeMl: number;
  ileSeparateRateMlHr: number;
  ileSeparateContainersPerDay: number;
  filterSpec: string;
  pnHangTimeHours: number;
  ileHangTimeHours: number;
  alertCount: number;
  hardStopCount: number;
}

export const EhrOrderPreview: React.FC<EhrOrderPreviewProps> = ({
  ehrOrderText,
  regimenLabel,
  totalVolumeMl,
  bagInfusionRateMlHr,
  ileSeparateVolumeMl,
  ileSeparateRateMlHr,
  ileSeparateContainersPerDay,
  filterSpec,
  pnHangTimeHours,
  ileHangTimeHours,
  alertCount,
  hardStopCount,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(ehrOrderText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Standardized ASPEN EHR Order Summary
          </p>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {regimenLabel}
          </h3>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {copied ? (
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
      </div>

      {/* Key Rate, Filter, Hang-Time & Alert Pills */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <Droplets className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            PN Bag Rate
          </div>
          <div className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {Math.round(totalVolumeMl)} mL @ {bagInfusionRateMlHr.toFixed(1)} mL/hr
          </div>
        </div>

        {ileSeparateVolumeMl > 0 && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <Droplets className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              Separate ILE
            </div>
            <div className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {Math.round(ileSeparateVolumeMl)} mL @ {ileSeparateRateMlHr.toFixed(1)} mL/hr (
              {ileSeparateContainersPerDay}/d)
            </div>
          </div>
        )}

        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <Clock className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            Hang Time
          </div>
          <div className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            PN/TNA {pnHangTimeHours}h • ILE {ileHangTimeHours}h
          </div>
        </div>

        <div
          className={`rounded-lg border px-3 py-2 text-xs ${
            hardStopCount > 0
              ? 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200'
              : alertCount > 0
                ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
          }`}
        >
          <div className="flex items-center gap-1 text-[11px] font-medium opacity-80">
            {alertCount > 0 ? (
              <AlertTriangle className="h-3.5 w-3.5" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            Safety Alerts
          </div>
          <div className="mt-0.5 font-semibold tabular-nums">
            {alertCount} alert{alertCount === 1 ? '' : 's'}
            {hardStopCount > 0 ? ` (${hardStopCount} hard stop)` : ''}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-[11px] text-slate-700 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300">
        <Filter className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
        <span>{filterSpec}</span>
      </div>

      <pre
        aria-label="Standardized ASPEN EHR Order Summary"
        className="max-h-80 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
      >
        {ehrOrderText}
      </pre>
    </div>
  );
};
