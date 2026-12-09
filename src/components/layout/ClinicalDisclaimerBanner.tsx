import React from 'react';
import { ShieldAlert, Info, Lock } from 'lucide-react';

interface ClinicalDisclaimerBannerProps {
  className?: string;
}

export const ClinicalDisclaimerBanner: React.FC<ClinicalDisclaimerBannerProps> = ({ className }) => {
  return (
    <div
      role="region"
      aria-label="Clinical decision support and privacy notice"
      className={`
        w-full rounded-lg border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-900
        dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100
        ${className || ''}
      `}
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
        <div className="space-y-3">
          <p className="font-semibold">
            Clinical Decision Support & Privacy Notice
          </p>

          <p className="leading-relaxed">
            TPN Helper is an independent clinical decision-support tool for US Adult Parenteral
            Nutrition and does NOT replace professional clinical judgment. Published ASPEN
            literature and US FDA DailyMed Prescribing Information are used strictly as clinical
            references; this tool is not authored, sponsored, or endorsed by ASPEN.
          </p>

          <div className="flex items-start gap-2 rounded-md bg-white/60 p-2.5 dark:bg-slate-900/40">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
            <p className="leading-relaxed">
              Final compounding compatibility (Ca-Phos solubility curves, 3-in-1 TNA emulsion stability,
              Y-site compatibility) requires institutional pharmacist verification.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-md bg-emerald-50/80 px-3 py-2 dark:bg-emerald-950/30">
            <Lock className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <p className="font-medium text-emerald-800 dark:text-emerald-300">
              100% Client-Side • Zero PHI • Zero Backend
            </p>
          </div>

          <p className="text-xs text-amber-700/80 dark:text-amber-300/70">
            Never enter patient names, MRNs, DOBs, or room numbers.
          </p>
        </div>
      </div>
    </div>
  );
};
