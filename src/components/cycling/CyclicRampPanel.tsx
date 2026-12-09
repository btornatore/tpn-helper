import React from 'react';
import { Activity, Clock, Gauge } from 'lucide-react';
import type { CyclingProtocol, CyclingResult, CyclingScheduleStep } from '../../types/pn';

export interface CyclicRampPanelProps {
  protocol: CyclingProtocol;
  infusionDurationHours: number;
  cyclingResult: CyclingResult;
  onProtocolChange: (protocol: CyclingProtocol) => void;
  onDurationChange: (hours: number) => void;
}

const PROTOCOL_OPTIONS: {
  id: CyclingProtocol;
  label: string;
  subtitle: string;
}[] = [
  {
    id: 'continuous_24h',
    label: 'Continuous 24h',
    subtitle: 'Steady rate V / T',
  },
  {
    id: 'stanford_2hr_ramp',
    label: 'Stanford 2-hr Ramp',
    subtitle: 'F = V / (4T - 10) • 1F→2F→4F→2F→1F',
  },
  {
    id: 'ramp_2hr_up_1hr_down',
    label: '2-hr Up / 1-hr Down',
    subtitle: 'P = V / (T - 1.75) • 0.25P→0.5P→P→0.5P',
  },
  {
    id: 'adult_1hr_halfrate',
    label: '1-hr Half-Rate Taper',
    subtitle: 'P = V / (T - 1) • 0.5P→P→0.5P',
  },
];

const PHASE_LABELS: Record<CyclingScheduleStep['phase'], string> = {
  continuous: 'Continuous',
  step_up_1: 'Step Up 1 (1F / 0.25P / 0.5P)',
  step_up_2: 'Step Up 2 (2F / 0.5P)',
  peak: 'Peak Rate',
  step_down_2: 'Step Down 2 (2F)',
  step_down_1: 'Step Down 1 (1F / 0.5P)',
};

export const CyclicRampPanel: React.FC<CyclicRampPanelProps> = ({
  protocol,
  infusionDurationHours,
  cyclingResult,
  onProtocolChange,
  onDurationChange,
}) => {
  const highGir = cyclingResult.peakGirMgKgMin > 5.0;
  const highIle = cyclingResult.peakIleRateGKgHr > 0.11;
  const highK = cyclingResult.peakPotassiumRateMeqHr > 10;

  return (
    <section
      aria-label="Cyclic PN ramp calculator"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            5. Infusion Schedule &amp; Cyclic Ramp Calculator
          </h2>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          Longhurst / Cyclic Ramp Reference
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {PROTOCOL_OPTIONS.map((opt) => {
          const active = protocol === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onProtocolChange(opt.id)}
              className={`rounded-lg border p-3 text-left transition ${
                active
                  ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950 ring-1 ring-indigo-600 dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-indigo-100 dark:ring-indigo-400'
                  : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <div className="text-sm font-semibold">{opt.label}</div>
              <div className="mt-0.5 text-xs opacity-80">{opt.subtitle}</div>
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="pn-infusion-duration"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Infusion Duration (hr)
          </label>
          <input
            id="pn-infusion-duration"
            type="number"
            min={
              protocol === 'stanford_2hr_ramp'
                ? 6
                : protocol === 'ramp_2hr_up_1hr_down'
                  ? 5
                  : protocol === 'adult_1hr_halfrate'
                    ? 4
                    : 1
            }
            max={24}
            step={1}
            value={infusionDurationHours}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val)) {
                onDurationChange(Math.max(1, Math.min(24, val)));
              }
            }}
            aria-label="Infusion duration in hours"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          {protocol === 'stanford_2hr_ramp' && infusionDurationHours < 6 && (
            <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
              Stanford 2-hr ramp requires T &ge; 6 hr.
            </p>
          )}
          {protocol === 'ramp_2hr_up_1hr_down' && infusionDurationHours < 5 && (
            <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
              2-hr up / 1-hr down ramp requires T &ge; 5 hr.
            </p>
          )}
        </div>

        <div
          className={`rounded-lg border p-2.5 ${
            highGir
              ? 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/40'
              : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50'
          }`}
        >
          <div className="flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400">
            <Gauge className="h-3.5 w-3.5" />
            Peak GIR
          </div>
          <div className="mt-1 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {cyclingResult.peakGirMgKgMin.toFixed(2)} mg/kg/min
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Adult ceiling &le; 5.0 (ICU &le; 4.0)
          </div>
        </div>

        <div
          className={`rounded-lg border p-2.5 ${
            highIle
              ? 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40'
              : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50'
          }`}
        >
          <div className="flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400">
            <Activity className="h-3.5 w-3.5" />
            Peak In-Bag ILE Rate
          </div>
          <div className="mt-1 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {cyclingResult.peakIleRateGKgHr.toFixed(3)} g/kg/hr
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Reference ceiling &le; 0.11 g/kg/hr
          </div>
        </div>

        <div
          className={`rounded-lg border p-2.5 ${
            highK
              ? 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40'
              : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50'
          }`}
        >
          <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Peak K+ Rate
          </div>
          <div className="mt-1 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {cyclingResult.peakPotassiumRateMeqHr.toFixed(1)} mEq/hr
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Unmonitored &le; 10 (ICU &le; 20)
          </div>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
            <tr>
              <th className="px-3 py-2 font-semibold">Hours</th>
              <th className="px-3 py-2 font-semibold">Phase</th>
              <th className="px-3 py-2 text-right font-semibold">Exact Rate</th>
              <th className="px-3 py-2 text-right font-semibold">Pump Rate (0.1 mL/hr)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {cyclingResult.scheduleSteps.map((step, idx) => (
              <tr key={`${step.phase}-${idx}`} className="bg-white dark:bg-slate-900">
                <td className="px-3 py-2 font-medium tabular-nums text-slate-900 dark:text-slate-100">
                  Hr {step.hourStart}–{step.hourEnd}
                </td>
                <td className="px-3 py-2 text-slate-700 dark:text-slate-300">
                  {PHASE_LABELS[step.phase]}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-slate-600 dark:text-slate-400">
                  {step.exactRateMlHr.toFixed(2)} mL/hr
                </td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums text-indigo-700 dark:text-indigo-300">
                  {step.roundedRateMlHr.toFixed(1)} mL/hr
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
        <span className="tabular-nums">
          Delivered: <strong className="text-slate-900 dark:text-slate-200">{cyclingResult.totalDeliveredVolumeMl.toFixed(1)} mL</strong>{' '}
          vs Ordered {cyclingResult.totalVolumeMl.toFixed(0)} mL (Error:{' '}
          {cyclingResult.volumeErrorPercent.toFixed(2)}%)
        </span>
        {protocol !== 'continuous_24h' && (
          <span className="tabular-nums">
            Basal F: {cyclingResult.basalRateF_MlHr.toFixed(2)} mL/hr • Peak:{' '}
            {cyclingResult.roundedPeakRateMlHr.toFixed(1)} mL/hr
          </span>
        )}
      </div>
    </section>
  );
};
