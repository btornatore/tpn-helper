import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Droplets, UserCheck } from 'lucide-react';
import { ADULT_COHORT_DOSING_GUIDELINES } from '../../data/dosingGuidelines';
import {
  cmToIn,
  inToCm,
  kgToLb,
  lbToKg,
  type AnionGapResult,
  type ConcomitantDeductionsResult,
} from '../../engine';
import type {
  AdultDiseaseModifier,
  AllergenFlag,
  AnthropometricResult,
  DosingWeightBasis,
  PatientClinicalContext,
  PatientLabs,
  Sex,
  VascularAccessRoute,
} from '../../types/pn';

export interface PatientAssessmentCardProps {
  context: PatientClinicalContext;
  anthro: AnthropometricResult;
  anionGap: AnionGapResult;
  concomitant: ConcomitantDeductionsResult;
  conflictBadge?: string;
  onChangeContext: (updater: (prev: PatientClinicalContext) => PatientClinicalContext) => void;
}

const ALLERGEN_OPTIONS: { id: AllergenFlag; label: string }[] = [
  { id: 'egg', label: 'Egg' },
  { id: 'soybean', label: 'Soybean' },
  { id: 'peanut', label: 'Peanut' },
  { id: 'fish', label: 'Fish' },
];

const DOSING_WEIGHT_OPTIONS: { id: DosingWeightBasis; label: string }[] = [
  { id: 'actual', label: 'Actual BW' },
  { id: 'dry', label: 'Dry BW' },
  { id: 'ibw', label: 'Ideal BW (IBW)' },
  { id: 'adjusted_0.25', label: 'Adjusted BW (25%)' },
  { id: 'adjusted_0.40', label: 'Adjusted BW (40%)' },
];

const ADULT_MODIFIER_OPTIONS = ADULT_COHORT_DOSING_GUIDELINES.filter(
  (g) => g.cohort !== 'adult_stable',
);

export const PatientAssessmentCard: React.FC<PatientAssessmentCardProps> = ({
  context,
  anthro,
  anionGap,
  concomitant,
  conflictBadge,
  onChangeContext,
}) => {
  const [showLabsDrawer, setShowLabsDrawer] = useState(false);
  const [showDripsDrawer, setShowDripsDrawer] = useState(
    concomitant.totalNonPnKcalDay > 0 || concomitant.totalNonPnVolumeMlDay > 0,
  );
  const enteredLabCount = Object.values(context.labs).filter(
    (v) => v !== undefined && Number.isFinite(v),
  ).length;
  const activeModifiers: AdultDiseaseModifier[] = context.activeModifiers ?? [];

  const toggleModifier = (mod: AdultDiseaseModifier) => {
    onChangeContext((prev) => {
      const current = prev.activeModifiers ?? [];
      const exists = current.includes(mod);
      const next = exists ? current.filter((m) => m !== mod) : [...current, mod];
      return {
        ...prev,
        activeModifiers: next,
        cohort: next[0] ?? 'adult_stable',
        isSevereRefeedingRisk: next.includes('adult_refeeding_risk')
          ? prev.isSevereRefeedingRisk
          : false,
      };
    });
  };

  const updateLab = (key: keyof PatientLabs, raw: string) => {
    const num = raw.trim() === '' ? undefined : Number(raw);
    onChangeContext((prev) => ({
      ...prev,
      labs: {
        ...prev.labs,
        [key]: num !== undefined && Number.isFinite(num) ? num : undefined,
      },
    }));
  };

  const applyPreset = (preset: 'stable' | 'refeeding' | 'hypertg' | 'cholestasis') => {
    onChangeContext((prev) => {
      if (preset === 'stable') {
        return {
          ...prev,
          cohort: 'adult_stable',
          activeModifiers: [],
          isSevereRefeedingRisk: false,
          labs: {
            sodiumMeqPerL: 139,
            potassiumMeqPerL: 4.1,
            chlorideMeqPerL: 103,
            bicarbonateMeqPerL: 24,
            calciumMgPerDl: 9.1,
            phosphorusMgPerDl: 3.4,
            magnesiumMgPerDl: 2.0,
            glucoseMgPerDl: 132,
            triglyceridesMgPerDl: 145,
            totalBilirubinMgPerDl: 0.8,
            directBilirubinMgPerDl: 0.2,
            alkalinePhosphataseUPerL: 85,
            albuminGPerDl: 3.6,
          },
        };
      }
      if (preset === 'refeeding') {
        return {
          ...prev,
          cohort: 'adult_refeeding_risk',
          activeModifiers: ['adult_refeeding_risk'],
          isSevereRefeedingRisk: true,
          labs: {
            ...prev.labs,
            potassiumMeqPerL: 3.0,
            phosphorusMgPerDl: 1.6,
            magnesiumMgPerDl: 1.3,
            bicarbonateMeqPerL: 25,
            glucoseMgPerDl: 118,
          },
        };
      }
      if (preset === 'hypertg') {
        return {
          ...prev,
          cohort: 'adult_icu_sepsis_trauma',
          activeModifiers: ['adult_icu_sepsis_trauma'],
          isSevereRefeedingRisk: false,
          labs: {
            ...prev.labs,
            triglyceridesMgPerDl: 480,
            glucoseMgPerDl: 168,
            bicarbonateMeqPerL: 20,
          },
        };
      }
      return {
        ...prev,
        cohort: 'adult_hepatic',
        activeModifiers: ['adult_hepatic'],
        isSevereRefeedingRisk: false,
        labs: {
          ...prev.labs,
          totalBilirubinMgPerDl: 4.2,
          directBilirubinMgPerDl: 2.8,
          alkalinePhosphataseUPerL: 340,
        },
      };
    });
  };

  const toggleAllergy = (flag: AllergenFlag) => {
    onChangeContext((prev) => {
      const exists = prev.allergies.includes(flag);
      return {
        ...prev,
        allergies: exists
          ? prev.allergies.filter((a) => a !== flag)
          : [...prev.allergies, flag],
      };
    });
  };

  return (
    <section
      aria-label="Patient assessment and clinical context"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            1. Patient Assessment, Labs &amp; Concomitant Drips
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'stable', label: 'Baseline Stable' },
              { id: 'refeeding', label: 'Refeeding Risk' },
              { id: 'hypertg', label: 'HyperTG >400' },
              { id: 'cholestasis', label: 'Cholestasis' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Demographics & Multi-Select Disease-State Modifiers */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Adult Disease-State Modifiers (Multi-Select)
          </span>
          <div
            role="group"
            aria-label="Adult Disease-State Modifiers"
            className="mt-1.5 flex flex-wrap gap-1.5"
          >
            <button
              type="button"
              aria-pressed={activeModifiers.length === 0}
              onClick={() =>
                onChangeContext((prev) => ({
                  ...prev,
                  cohort: 'adult_stable',
                  activeModifiers: [],
                  isSevereRefeedingRisk: false,
                }))
              }
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                activeModifiers.length === 0
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              Stable Adult (No Modifiers)
            </button>
            {ADULT_MODIFIER_OPTIONS.map((g) => {
              const mod = g.cohort as AdultDiseaseModifier;
              const active = activeModifiers.includes(mod);
              return (
                <button
                  key={g.cohort}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleModifier(mod)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-1 ring-indigo-600 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-100 dark:ring-indigo-400'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {g.label}
                </button>
              );
            })}
          </div>
          {conflictBadge && (
            <p
              role="status"
              className="mt-2 truncate rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
              title={conflictBadge}
            >
              {conflictBadge}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="patient-sex"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Sex (IBW)
          </label>
          <select
            id="patient-sex"
            value={context.sex}
            onChange={(e) =>
              onChangeContext((prev) => ({ ...prev, sex: e.target.value as Sex }))
            }
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="patient-age"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Age (years &ge; 18)
          </label>
          <input
            id="patient-age"
            type="number"
            min={18}
            max={120}
            value={context.ageYears}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val)) {
                onChangeContext((prev) => ({ ...prev, ageYears: Math.max(18, val) }));
              }
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Dual Weight / Height & Dosing Basis */}
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label
            htmlFor="weight-kg"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Actual Weight (kg)
          </label>
          <input
            id="weight-kg"
            type="number"
            min={25}
            max={350}
            step={0.5}
            value={Number(context.actualWeightKg.toFixed(1))}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val) && val > 0) {
                onChangeContext((prev) => ({ ...prev, actualWeightKg: val }));
              }
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor="weight-lb"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Weight (lb)
          </label>
          <input
            id="weight-lb"
            type="number"
            min={55}
            max={770}
            step={1}
            value={Number(kgToLb(context.actualWeightKg).toFixed(1))}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val) && val > 0) {
                onChangeContext((prev) => ({ ...prev, actualWeightKg: lbToKg(val) }));
              }
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor="height-cm"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Height (cm)
          </label>
          <input
            id="height-cm"
            type="number"
            min={100}
            max={240}
            step={0.5}
            value={Number(context.heightCm.toFixed(1))}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val) && val > 0) {
                onChangeContext((prev) => ({ ...prev, heightCm: val }));
              }
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor="height-in"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Height (in)
          </label>
          <input
            id="height-in"
            type="number"
            min={40}
            max={96}
            step={0.5}
            value={Number(cmToIn(context.heightCm).toFixed(1))}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val) && val > 0) {
                onChangeContext((prev) => ({ ...prev, heightCm: inToCm(val) }));
              }
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor="dosing-weight-basis"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Dosing Weight Basis
          </label>
          <select
            id="dosing-weight-basis"
            value={context.dosingWeightBasis}
            onChange={(e) =>
              onChangeContext((prev) => ({
                ...prev,
                dosingWeightBasis: e.target.value as DosingWeightBasis,
              }))
            }
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            {DOSING_WEIGHT_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Live Anthropometrics Readout */}
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <span className="rounded-md bg-indigo-50 px-2.5 py-1 font-semibold tabular-nums text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200">
          Dosing Wt: {anthro.effectiveDosingWeightKg.toFixed(1)} kg
        </span>
        <span className="rounded-md bg-slate-100 px-2.5 py-1 tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          BMI: {anthro.bmiKgPerM2.toFixed(1)} kg/m&sup2;{anthro.isObese ? ' (Obese)' : ''}
        </span>
        <span className="rounded-md bg-slate-100 px-2.5 py-1 tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          IBW: {anthro.ibwKg.toFixed(1)} kg
        </span>
        <span className="rounded-md bg-slate-100 px-2.5 py-1 tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          AdjBW (25%/40%): {anthro.adjustedBw25Kg.toFixed(1)} / {anthro.adjustedBw40Kg.toFixed(1)} kg
        </span>
        <span className="rounded-md bg-slate-100 px-2.5 py-1 tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          BSA: {anthro.bsaM2.toFixed(2)} m&sup2;
        </span>
      </div>

      {/* Access Route, Allergies & Risk Flags */}
      <div className="mt-4 grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2 dark:border-slate-800">
        <div>
          <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Vascular Access Route
          </span>
          <div className="mt-1.5 flex gap-2">
            {(
              [
                { id: 'central', label: 'Central' },
                { id: 'midline', label: 'Midline (Peripheral ≤900)' },
                { id: 'peripheral', label: 'Peripheral PIV (≤900)' },
              ] as { id: VascularAccessRoute; label: string }[]
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onChangeContext((prev) => ({ ...prev, route: r.id }))}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  context.route === r.id
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Allergies (ILE Safety Screening)
          </span>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {ALLERGEN_OPTIONS.map((a) => {
              const active = context.allergies.includes(a.id);
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => toggleAllergy(a.id)}
                  aria-pressed={active}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'border-red-500 bg-red-50 text-red-800 dark:border-red-700 dark:bg-red-950/60 dark:text-red-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {a.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Clinical Flags */}
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-700 dark:text-slate-300">
        {(
          [
            { key: 'isSevereRefeedingRisk', label: 'Refeeding High Risk / Precipitous Electrolyte Drop (-50%)' },
            { key: 'isDiabetesOrHighRiskInsulin', label: 'Diabetes / Insulin-Resistant' },
            { key: 'isOnHighDoseSteroids', label: 'High-Dose Steroids' },
            { key: 'isUnmonitoredOrFloorLine', label: 'Unmonitored / Floor Line (K ≤10 mEq/hr)' },
          ] as const
        ).map(({ key, label }) => (
          <label key={key} className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={Boolean(context[key])}
              onChange={(e) =>
                onChangeContext((prev) => ({ ...prev, [key]: e.target.checked }))
              }
              className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>{label}</span>
          </label>
        ))}
      </div>

      {/* Optional Clinical Labs Drawer (Collapsed by Default) */}
      <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800">
        <button
          type="button"
          aria-expanded={showLabsDrawer}
          onClick={() => setShowLabsDrawer((v) => !v)}
          className="flex w-full items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200"
        >
          <span className="flex items-center gap-2">
            <span>Optional Clinical Labs (Safety &amp; Acid-Base)</span>
            {enteredLabCount > 0 && (
              <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] tabular-nums text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                {enteredLabCount} entered
              </span>
            )}
            <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-normal tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Anion Gap:{' '}
              {anionGap.rawAnionGap !== null
                ? `${anionGap.rawAnionGap.toFixed(1)} mEq/L`
                : '—'}
              {anionGap.correctedAnionGap !== null &&
                ` (Corr: ${anionGap.correctedAnionGap.toFixed(1)})`}
              {anionGap.isElevatedAnionGap ? ' • HIGH AG' : ''}
            </span>
          </span>
          {showLabsDrawer ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showLabsDrawer && (
          <div className="mt-3 space-y-2.5 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/40">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
              <span>
                Only labs that drive safety alerts, acid-base Cl:Acetate ratio, or insulin titration are shown.
              </span>
              {enteredLabCount > 0 && (
                <button
                  type="button"
                  onClick={() => onChangeContext((prev) => ({ ...prev, labs: {} }))}
                  className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Clear Labs
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
              {(
                [
                  { key: 'sodiumMeqPerL', label: 'Na (mEq/L)' },
                  { key: 'potassiumMeqPerL', label: 'K (mEq/L)' },
                  { key: 'chlorideMeqPerL', label: 'Cl (mEq/L)' },
                  { key: 'bicarbonateMeqPerL', label: 'HCO3- (mEq/L)' },
                  { key: 'phosphorusMgPerDl', label: 'Phos (mg/dL)' },
                  { key: 'magnesiumMgPerDl', label: 'Mg (mg/dL)' },
                  { key: 'glucoseMgPerDl', label: 'BG (mg/dL)' },
                  { key: 'triglyceridesMgPerDl', label: 'TG (mg/dL)' },
                  { key: 'totalBilirubinMgPerDl', label: 'T.Bili (mg/dL)' },
                  { key: 'directBilirubinMgPerDl', label: 'D.Bili (mg/dL)' },
                  { key: 'alkalinePhosphataseUPerL', label: 'AlkPhos (U/L)' },
                ] as { key: keyof PatientLabs; label: string }[]
              ).map(({ key, label }) => (
                <div key={key}>
                  <label
                    htmlFor={`lab-${key}`}
                    className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                  >
                    {label}
                  </label>
                  <input
                    id={`lab-${key}`}
                    type="number"
                    step="0.1"
                    value={context.labs[key] ?? ''}
                    onChange={(e) => updateLab(key, e.target.value)}
                    className="mt-0.5 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Concomitant Infusions Drawer */}
      <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setShowDripsDrawer((v) => !v)}
          className="flex w-full items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200"
        >
          <span className="flex items-center gap-1.5">
            <Droplets className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            Concomitant Non-PN Infusions (Propofol / Clevidipine / D5W)
            {concomitant.totalNonPnKcalDay > 0 && (
              <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] tabular-nums text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                -{Math.round(concomitant.totalNonPnKcalDay)} kcal/d
              </span>
            )}
          </span>
          {showDripsDrawer ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showDripsDrawer && (
          <div className="mt-3 space-y-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/40">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label
                  htmlFor="propofol-rate"
                  className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                >
                  Propofol 1% (mL/hr)
                </label>
                <input
                  id="propofol-rate"
                  type="number"
                  min={0}
                  step={0.5}
                  value={context.concomitantInfusions.propofol1PctRateMlHr}
                  onChange={(e) => {
                    const val = Math.max(0, Number(e.target.value) || 0);
                    onChangeContext((prev) => ({
                      ...prev,
                      concomitantInfusions: {
                        ...prev.concomitantInfusions,
                        propofol1PctRateMlHr: val,
                      },
                    }));
                  }}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label
                  htmlFor="propofol-hours"
                  className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                >
                  Propofol (hr/day)
                </label>
                <input
                  id="propofol-hours"
                  type="number"
                  min={0}
                  max={24}
                  step={1}
                  value={context.concomitantInfusions.propofolHoursPerDay}
                  onChange={(e) => {
                    const val = Math.max(0, Math.min(24, Number(e.target.value) || 0));
                    onChangeContext((prev) => ({
                      ...prev,
                      concomitantInfusions: {
                        ...prev.concomitantInfusions,
                        propofolHoursPerDay: val,
                      },
                    }));
                  }}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label
                  htmlFor="clevidipine-rate"
                  className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                >
                  Clevidipine (mL/hr)
                </label>
                <input
                  id="clevidipine-rate"
                  type="number"
                  min={0}
                  step={0.5}
                  value={context.concomitantInfusions.clevidipineRateMlHr}
                  onChange={(e) => {
                    const val = Math.max(0, Number(e.target.value) || 0);
                    onChangeContext((prev) => ({
                      ...prev,
                      concomitantInfusions: {
                        ...prev.concomitantInfusions,
                        clevidipineRateMlHr: val,
                      },
                    }));
                  }}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label
                  htmlFor="clevidipine-hours"
                  className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                >
                  Clevidipine (hr/day)
                </label>
                <input
                  id="clevidipine-hours"
                  type="number"
                  min={0}
                  max={24}
                  step={1}
                  value={context.concomitantInfusions.clevidipineHoursPerDay}
                  onChange={(e) => {
                    const val = Math.max(0, Math.min(24, Number(e.target.value) || 0));
                    onChangeContext((prev) => ({
                      ...prev,
                      concomitantInfusions: {
                        ...prev.concomitantInfusions,
                        clevidipineHoursPerDay: val,
                      },
                    }));
                  }}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label
                  htmlFor="d5w-carrier"
                  className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                >
                  D5W Carrier (mL/day)
                </label>
                <input
                  id="d5w-carrier"
                  type="number"
                  min={0}
                  step={50}
                  value={context.concomitantInfusions.dextrose5PctCarrierMlDay}
                  onChange={(e) => {
                    const val = Math.max(0, Number(e.target.value) || 0);
                    onChangeContext((prev) => ({
                      ...prev,
                      concomitantInfusions: {
                        ...prev.concomitantInfusions,
                        dextrose5PctCarrierMlDay: val,
                      },
                    }));
                  }}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3 text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
              <span>
                Non-PN Energy: <strong>{Math.round(concomitant.totalNonPnKcalDay)} kcal/d</strong>
              </span>
              <span>
                Non-PN Lipid: <strong>{concomitant.totalNonPnLipidGramsDay.toFixed(1)} g/d</strong>
              </span>
              <span>
                Non-PN Dextrose: <strong>{concomitant.totalNonPnDextroseGramsDay.toFixed(1)} g/d</strong>
              </span>
              <span>
                Hidden Phospholipid P: <strong>{concomitant.totalNonPnPhospholipidPhosMmolDay.toFixed(1)} mmol/d</strong>
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
