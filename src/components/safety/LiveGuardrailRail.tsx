import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Info,
  ShieldCheck,
} from 'lucide-react';
import type { EfadEvaluationResult } from '../../engine';
import type {
  CaPhosScreenResult,
  CompatibilityStatus,
  SafetyAlert,
  SafetyAlertTier,
  TnaStabilityScreenResult,
} from '../../types/safety';

export interface LiveGuardrailRailProps {
  alerts: SafetyAlert[];
  caPhosScreen?: CaPhosScreenResult;
  tnaScreen?: TnaStabilityScreenResult;
  efadResult: EfadEvaluationResult;
}

const TIER_STYLES: Record<
  SafetyAlertTier,
  {
    container: string;
    badge: string;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  HARD_STOP: {
    container:
      'border-red-300 bg-red-50/90 text-red-950 dark:border-red-800 dark:bg-red-950/50 dark:text-red-100',
    badge: 'bg-red-600 text-white',
    label: 'HARD STOP',
    Icon: AlertOctagon,
  },
  CRITICAL_WARNING: {
    container:
      'border-amber-300 bg-amber-50/90 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100',
    badge: 'bg-amber-600 text-white',
    label: 'CRITICAL',
    Icon: AlertTriangle,
  },
  CLINICAL_ADVISORY: {
    container:
      'border-sky-300 bg-sky-50/90 text-sky-950 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-100',
    badge: 'bg-sky-600 text-white',
    label: 'ADVISORY',
    Icon: Info,
  },
  INFO: {
    container:
      'border-slate-300 bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100',
    badge: 'bg-slate-600 text-white',
    label: 'INFO',
    Icon: Info,
  },
};

function statusPillClass(status: CompatibilityStatus): string {
  switch (status) {
    case 'COMPATIBLE':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300';
    case 'CAUTION':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300';
    case 'INCOMPATIBLE':
      return 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300';
  }
}

export const LiveGuardrailRail: React.FC<LiveGuardrailRailProps> = ({
  alerts,
  caPhosScreen,
  tnaScreen,
  efadResult,
}) => {
  const hardStopCount = alerts.filter((a) => a.tier === 'HARD_STOP').length;
  const criticalCount = alerts.filter((a) => a.tier === 'CRITICAL_WARNING').length;

  return (
    <section
      aria-label="Live clinical safety guardrails"
      className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Live Safety Guardrail Rail
          </h2>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-semibold">
          {hardStopCount > 0 && (
            <span className="rounded-full bg-red-600 px-2 py-0.5 text-white tabular-nums">
              {hardStopCount} Stop
            </span>
          )}
          {criticalCount > 0 && (
            <span className="rounded-full bg-amber-600 px-2 py-0.5 text-white tabular-nums">
              {criticalCount} Crit
            </span>
          )}
          {alerts.length === 0 && (
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              All Clear
            </span>
          )}
        </div>
      </div>

      {/* Compatibility & EFAD Mini-Cards */}
      <div className="space-y-2">
        {caPhosScreen && (
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <FlaskConical className="h-3.5 w-3.5" />
                Ca-Phos Solubility
              </span>
              <span
                className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${statusPillClass(caPhosScreen.status)}`}
              >
                {caPhosScreen.status}
              </span>
            </div>
            <div className="mt-1 grid grid-cols-3 gap-1 text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
              <span>Ca: {caPhosScreen.calciumMeqPerL.toFixed(1)} mEq/L</span>
              <span>P: {caPhosScreen.inorganicPhosphateMmolPerL.toFixed(1)} mmol/L</span>
              <span>AA: {caPhosScreen.finalAaPercent.toFixed(1)}%</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
              {caPhosScreen.rationale}
            </p>
          </div>
        )}

        {tnaScreen && (
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                3-in-1 TNA Stability
              </span>
              <span
                className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${statusPillClass(tnaScreen.status)}`}
              >
                {tnaScreen.status}
              </span>
            </div>
            <div className="mt-1 text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
              AA {tnaScreen.finalAaPercent.toFixed(1)}% • Dex {tnaScreen.finalDextrosePercent.toFixed(1)}% • Lipid {tnaScreen.finalLipidPercent.toFixed(1)}% • Ca+Mg {tnaScreen.divalentCationsMeqPerL.toFixed(1)} mEq/L
            </div>
            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
              {tnaScreen.rationale}
            </p>
          </div>
        )}

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              EFAD Prevention (LA &ge; 2% kcal)
            </span>
            <span
              className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                efadResult.meetsEfadThreshold
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
              }`}
            >
              {efadResult.meetsEfadThreshold ? 'ADEQUATE' : 'EFAD RISK'}
            </span>
          </div>
          <div className="mt-1 text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
            Delivered LA: {efadResult.linoleicAcidPercentOfTotalKcal.toFixed(2)}% kcal (Min ILE:{' '}
            {efadResult.requiredMinIleGramsDay.toFixed(1)} g/day)
          </div>
        </div>
      </div>

      {/* Prioritized Safety Alerts */}
      <div aria-live="polite">
      {alerts.length === 0 ? (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>No active clinical reference or FDA PI safety guardrail violations detected.</span>
        </div>
      ) : (
        <div className="space-y-2">
          {alerts.map((alert, index) => {
            const style = TIER_STYLES[alert.tier];
            const Icon = style.Icon;
            return (
              <div
                key={`${alert.code}-${index}`}
                role="alert"
                className={`rounded-lg border p-3 text-xs ${style.container}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{alert.title}</span>
                  </div>
                  <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${style.badge}`}>
                    {style.label}
                  </span>
                </div>
                <p className="mt-1.5 leading-relaxed opacity-90">{alert.message}</p>
                <p className="mt-1.5 font-medium">Action: {alert.action}</p>
                {alert.sourceCitation && (
                  <p className="mt-1 text-[10px] opacity-75">Source: {alert.sourceCitation}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
      </div>
    </section>
  );
};
