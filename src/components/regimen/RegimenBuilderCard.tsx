import React, { useState } from 'react';
import { ArrowLeftRight, Beaker, Sparkles } from 'lucide-react';
import { COMPOUNDING_BASE_STOCKS } from '../../data/baseStocksCatalog';
import { getMcb3ById } from '../../data/mcbCatalog';
import {
  calculateGir24h,
  calculateMcb2Chamber,
  calculateRecommendedTargets,
  type CustomCompoundingResult,
  type Mcb2ChamberResult,
  type Mcb3ChamberResult,
  type RecommendedMacroTargets,
} from '../../engine';
import type {
  LipidEmulsionProduct,
  Mcb2ChamberProduct,
  Mcb3ChamberProduct,
} from '../../types/formulary';
import type {
  McbSizingMethod,
  PnDeliveryModality,
  PnRegimenOrder,
} from '../../types/pn';

export interface RegimenBuilderCardProps {
  regimen: PnRegimenOrder;
  weightKg: number;
  targets: RecommendedMacroTargets;
  mcb2Products: readonly Mcb2ChamberProduct[];
  mcb3Products: readonly Mcb3ChamberProduct[];
  ileProducts: readonly LipidEmulsionProduct[];
  mcb2PreferredContainerMl: 1000 | 2000;
  mcb2IleVolumeMlDay: number;
  mcb3BagVolumeMl: number;
  mcb3InfusedVolumeMl?: number;
  mcb2Result?: Mcb2ChamberResult;
  mcb3Result?: Mcb3ChamberResult;
  customResult?: CustomCompoundingResult;
  onChangeRegimen: (updater: (prev: PnRegimenOrder) => PnRegimenOrder) => void;
  onChangeMcb2Container: (vol: 1000 | 2000) => void;
  onChangeMcb2IleVolume: (vol: number) => void;
  onChangeMcb3BagVolume: (vol: number) => void;
  onChangeMcb3InfusedVolume: (vol: number | undefined) => void;
}

const MODALITY_TABS: { id: PnDeliveryModality; label: string; sub: string }[] = [
  { id: 'custom_3in1_tna', label: 'Custom 3-in-1 TNA', sub: 'Default All-in-One Admixture' },
  { id: 'custom_2in1', label: 'Custom 2-in-1', sub: 'Central/PPN + Separate ILE' },
  { id: 'mcb_2chamber', label: '2-Chamber MCB', sub: 'Clinimix / Clinimix E' },
  { id: 'mcb_3chamber', label: '3-Chamber MCB', sub: 'Kabiven / Perikabiven' },
];

const ADULT_AA_STOCKS = COMPOUNDING_BASE_STOCKS.filter(
  (s) => s.category === 'amino_acid_adult',
);
const DEXTROSE_STOCKS = COMPOUNDING_BASE_STOCKS.filter((s) => s.category === 'dextrose');

export const RegimenBuilderCard: React.FC<RegimenBuilderCardProps> = ({
  regimen,
  weightKg,
  targets,
  mcb2Products,
  mcb3Products,
  ileProducts,
  mcb2PreferredContainerMl,
  mcb2IleVolumeMlDay,
  mcb3BagVolumeMl,
  mcb3InfusedVolumeMl,
  mcb2Result,
  mcb3Result,
  customResult,
  onChangeRegimen,
  onChangeMcb2Container,
  onChangeMcb2IleVolume,
  onChangeMcb3BagVolume,
  onChangeMcb3InfusedVolume,
}) => {
  const [showCompare, setShowCompare] = useState(false);

  const safeWeight = Math.max(1, weightKg);
  const midProtein = Math.round((targets.proteinGramsDayRange[0] + targets.proteinGramsDayRange[1]) / 2);
  const midKcal = Math.round((targets.energyKcalDayRange[0] + targets.energyKcalDayRange[1]) / 2);
  const midFluid = Math.round((targets.fluidMlDayRange[0] + targets.fluidMlDayRange[1]) / 2);

  const applyRecommendedTargets = () => {
    const targetLipidG = Math.round(safeWeight * 0.8);
    const lipidKcal = targetLipidG * 10;
    const aaKcal = midProtein * 4;
    const remainingDexKcal = Math.max(340, midKcal - lipidKcal - aaKcal);
    const rawTargetDexG = Math.round(remainingDexKcal / 3.4);
    const targetDexG =
      targets.day1ChoCapGrams !== undefined
        ? Math.min(rawTargetDexG, targets.day1ChoCapGrams)
        : rawTargetDexG;

    onChangeRegimen((prev) => ({
      ...prev,
      mcbTargetValue:
        prev.mcbSizingMethod === 'energy'
          ? midKcal
          : prev.mcbSizingMethod === 'volume'
            ? midFluid
            : prev.mcbSizingMethod === 'dextrose'
              ? targetDexG
              : midProtein,
      macros: {
        aminoAcidsGrams: midProtein,
        dextroseHydrousGrams: targetDexG,
        lipidGrams: targetLipidG,
        totalVolumeMl: midFluid,
      },
    }));
    onChangeMcb2IleVolume(Math.round(targetLipidG * 5));
  };

  const selectedMcb3 = getMcb3ById(regimen.mcbProductId ?? '') ?? mcb3Products[0];

  // Alternate MCB preview for side-by-side comparison
  const comparisonMcbPreview = (() => {
    if (!showCompare) return null;
    const previewId = mcb2Products[0]?.id ?? 'clinimix-e-5-15';
    return calculateMcb2Chamber({
      mcbProductId: previewId,
      sizingMethod: 'protein',
      targetValue: regimen.macros.aminoAcidsGrams,
      weightKg: safeWeight,
      infusionDurationHours: regimen.infusionDurationHours,
      ileProductId: regimen.ileProductId,
      ileVolumeMlDay: Math.round(regimen.macros.lipidGrams * 5),
      ileInfusionDurationHours: regimen.ileSeparateInfusionHours ?? 12,
    });
  })();

  const handleModalitySwitch = (next: PnDeliveryModality) => {
    onChangeRegimen((prev) => {
      if (next === 'mcb_2chamber') {
        const defaultMcb2 = mcb2Products.some((p) => p.id === prev.mcbProductId)
          ? prev.mcbProductId
          : (mcb2Products[0]?.id ?? 'clinimix-e-5-15');
        return {
          ...prev,
          modality: next,
          mcbProductId: defaultMcb2,
          mcbSizingMethod: prev.mcbSizingMethod ?? 'protein',
          mcbTargetValue: prev.mcbTargetValue ?? prev.macros.aminoAcidsGrams,
        };
      }
      if (next === 'mcb_3chamber') {
        const defaultMcb3 = mcb3Products.some((p) => p.id === prev.mcbProductId)
          ? prev.mcbProductId
          : (mcb3Products[0]?.id ?? 'kabiven');
        const prod = getMcb3ById(defaultMcb3 ?? 'kabiven');
        if (prod && prod.bags[0]) {
          onChangeMcb3BagVolume(prod.bags[0].volumeMl);
          onChangeMcb3InfusedVolume(undefined);
        }
        return {
          ...prev,
          modality: next,
          mcbProductId: defaultMcb3,
        };
      }
      return { ...prev, modality: next };
    });
  };

  // Suppress unused import warning on calculateRecommendedTargets if needed
  void calculateRecommendedTargets;

  return (
    <section
      aria-label="Parenteral nutrition regimen builder"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Beaker className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            2. Regimen Builder (MCB-PN vs. Custom Compounded)
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowCompare((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" />
          {showCompare ? 'Hide MCB Comparison' : 'Compare MCB vs. Custom'}
        </button>
      </div>

      {/* Recommended ASPEN Targets Banner */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs dark:border-indigo-900 dark:bg-indigo-950/40">
        <div className="space-y-0.5 text-indigo-950 dark:text-indigo-100">
          <div className="font-semibold">
            Reference Dosing Targets ({safeWeight.toFixed(1)} kg dosing weight):{' '}
            <span className="tabular-nums">
              {targets.energyKcalDayRange[0]}–{targets.energyKcalDayRange[1]} kcal/d •{' '}
              {targets.proteinGramsDayRange[0].toFixed(0)}–{targets.proteinGramsDayRange[1].toFixed(0)} g AA/d •{' '}
              {targets.fluidMlDayRange[0]}–{targets.fluidMlDayRange[1]} mL/d
            </span>
          </div>
          <div className="text-[11px] text-indigo-800 dark:text-indigo-300">
            {targets.dosingBasisNote} (GIR ceiling &le; {targets.girMaxMgKgMin} mg/kg/min
            {targets.day1ChoCapGrams !== undefined ? `, Day-1 CHO cap ≤ ${targets.day1ChoCapGrams} g` : ''})
          </div>
          {targets.conflictBadge && (
            <div className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
              {targets.conflictBadge}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={applyRecommendedTargets}
          className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Apply Targets
        </button>
      </div>

      {/* Modality Tabs */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {MODALITY_TABS.map((tab) => {
          const active = regimen.modality === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleModalitySwitch(tab.id)}
              className={`rounded-lg border p-2.5 text-left transition ${
                active
                  ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 ring-1 ring-indigo-600 dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-indigo-100 dark:ring-indigo-400'
                  : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300'
              }`}
            >
              <div className="text-xs font-bold">{tab.label}</div>
              <div className="text-[11px] opacity-80">{tab.sub}</div>
            </button>
          );
        })}
      </div>

      {/* 2-CHAMBER MCB CONTROLS */}
      {regimen.modality === 'mcb_2chamber' && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="mcb2-product"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                2-Chamber MCB Product (Filtered Formulary)
              </label>
              <select
                id="mcb2-product"
                value={regimen.mcbProductId ?? mcb2Products[0]?.id ?? ''}
                onChange={(e) =>
                  onChangeRegimen((prev) => ({ ...prev, mcbProductId: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {mcb2Products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.perLiter.osmolarityMOsm} mOsm/L)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="mcb2-driver"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Sizing Driver
              </label>
              <select
                id="mcb2-driver"
                value={regimen.mcbSizingMethod ?? 'protein'}
                onChange={(e) =>
                  onChangeRegimen((prev) => ({
                    ...prev,
                    mcbSizingMethod: e.target.value as McbSizingMethod,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="protein">Protein (g AA/day)</option>
                <option value="energy">Total Energy (kcal/day)</option>
                <option value="dextrose">Dextrose (g/day)</option>
                <option value="volume">Volume (mL/day)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="mcb2-target"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Driver Target Value
              </label>
              <input
                id="mcb2-target"
                type="number"
                min={1}
                step={10}
                value={regimen.mcbTargetValue ?? 80}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value) || 0);
                  onChangeRegimen((prev) => ({ ...prev, mcbTargetValue: val }));
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="mcb2-container"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Preferred Bag Size
              </label>
              <select
                id="mcb2-container"
                value={mcb2PreferredContainerMl}
                onChange={(e) =>
                  onChangeMcb2Container(Number(e.target.value) === 1000 ? 1000 : 2000)
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value={1000}>1000 mL</option>
                <option value={2000}>2000 mL</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="mcb2-ile-product"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Separate Y-Site ILE
              </label>
              <select
                id="mcb2-ile-product"
                value={regimen.ileProductId ?? ileProducts[0]?.id ?? 'smoflipid-20'}
                onChange={(e) =>
                  onChangeRegimen((prev) => ({ ...prev, ileProductId: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {ileProducts.map((ile) => (
                  <option key={ile.id} value={ile.id}>
                    {ile.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="mcb2-ile-vol"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Separate ILE (mL/day)
              </label>
              <input
                id="mcb2-ile-vol"
                type="number"
                min={0}
                step={25}
                value={mcb2IleVolumeMlDay}
                onChange={(e) => onChangeMcb2IleVolume(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="mcb2-ile-hrs"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                ILE Infusion Hours
              </label>
              <input
                id="mcb2-ile-hrs"
                type="number"
                min={1}
                max={24}
                step={1}
                value={regimen.ileSeparateInfusionHours ?? 12}
                onChange={(e) =>
                  onChangeRegimen((prev) => ({
                    ...prev,
                    ileSeparateInfusionHours: Math.max(1, Math.min(24, Number(e.target.value) || 12)),
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          {mcb2Result && (
            <div className="rounded-lg bg-slate-50 p-3 text-xs tabular-nums text-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <span>
                  Bags: <strong>{mcb2Result.containersNeeded} &times; {mcb2Result.containerVolumeMl} mL</strong>
                </span>
                <span>
                  Required Vol: <strong>{mcb2Result.requiredVolumeMl.toFixed(0)} mL</strong>
                </span>
                <span>
                  Waste: <strong>{mcb2Result.wasteVolumeMl.toFixed(0)} mL</strong>
                </span>
                <span>
                  Rate: <strong>{mcb2Result.infusionRateMlHr.toFixed(1)} mL/hr</strong> ({mcb2Result.infusionRateMlKgHr.toFixed(2)} / max {mcb2Result.maxInfusionRateAdultMlKgHr} mL/kg/hr)
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3-CHAMBER MCB CONTROLS */}
      {regimen.modality === 'mcb_3chamber' && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="mcb3-product"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                3-Chamber MCB Brand
              </label>
              <select
                id="mcb3-product"
                value={selectedMcb3?.id ?? 'kabiven'}
                onChange={(e) => {
                  const nextId = e.target.value;
                  const prod = getMcb3ById(nextId);
                  onChangeRegimen((prev) => ({ ...prev, mcbProductId: nextId }));
                  if (prod && prod.bags[0]) {
                    onChangeMcb3BagVolume(prod.bags[0].volumeMl);
                    onChangeMcb3InfusedVolume(undefined);
                  }
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {mcb3Products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.perLiter.osmolarityMOsm} mOsm/L)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="mcb3-bag"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Commercial Bag Size (mL)
              </label>
              <select
                id="mcb3-bag"
                value={mcb3BagVolumeMl}
                onChange={(e) => {
                  onChangeMcb3BagVolume(Number(e.target.value));
                  onChangeMcb3InfusedVolume(undefined);
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
              >
                {(selectedMcb3?.bags ?? []).map((b) => (
                  <option key={b.volumeMl} value={b.volumeMl}>
                    {b.volumeMl} mL ({b.totalKcal} kcal, {b.aminoAcidsGrams} g AA)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="mcb3-infused"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Infused Volume (mL, optional partial)
              </label>
              <input
                id="mcb3-infused"
                type="number"
                min={100}
                max={mcb3BagVolumeMl}
                step={50}
                placeholder={`${mcb3BagVolumeMl} (Full bag)`}
                value={mcb3InfusedVolumeMl ?? ''}
                onChange={(e) => {
                  const raw = e.target.value.trim();
                  onChangeMcb3InfusedVolume(raw === '' ? undefined : Math.max(0, Number(raw) || 0));
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          {mcb3Result && (
            <div className="rounded-lg bg-slate-50 p-3 text-xs tabular-nums text-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <span>
                  Infused: <strong>{mcb3Result.infusedVolumeMl.toFixed(0)} mL</strong> (Waste:{' '}
                  {mcb3Result.wasteVolumeMl.toFixed(0)} mL)
                </span>
                <span>
                  Dex Hydrous / Anhydrous: <strong>{mcb3Result.dextroseHydrousGrams.toFixed(1)} g</strong> /{' '}
                  {mcb3Result.dextroseAnhydrousGrams.toFixed(1)} g
                </span>
                <span>
                  Rate: <strong>{mcb3Result.infusionRateMlHr.toFixed(1)} mL/hr</strong> ({mcb3Result.infusionRateMlKgHr.toFixed(2)} / max {mcb3Result.maxInfusionRateAdultMlKgHr} mL/kg/hr)
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CUSTOM 2-IN-1 OR 3-IN-1 TNA CONTROLS */}
      {(regimen.modality === 'custom_2in1' || regimen.modality === 'custom_3in1_tna') && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="custom-aa-stock"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Amino Acid Stock
              </label>
              <select
                id="custom-aa-stock"
                value={regimen.aaStockId}
                onChange={(e) =>
                  onChangeRegimen((prev) => ({ ...prev, aaStockId: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                {ADULT_AA_STOCKS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="custom-dex-stock"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Dextrose Stock
              </label>
              <select
                id="custom-dex-stock"
                value={regimen.dextroseStockId}
                onChange={(e) =>
                  onChangeRegimen((prev) => ({ ...prev, dextroseStockId: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                {DEXTROSE_STOCKS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="custom-ile-product"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Lipid Emulsion (ILE)
              </label>
              <select
                id="custom-ile-product"
                value={regimen.ileProductId ?? ileProducts[0]?.id ?? 'smoflipid-20'}
                onChange={(e) =>
                  onChangeRegimen((prev) => ({ ...prev, ileProductId: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                {ileProducts.map((ile) => (
                  <option key={ile.id} value={ile.id}>
                    {ile.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="custom-ile-days"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                ILE Days / Week
              </label>
              <select
                id="custom-ile-days"
                value={regimen.ileDaysPerWeek ?? 7}
                onChange={(e) =>
                  onChangeRegimen((prev) => ({
                    ...prev,
                    ileDaysPerWeek: Number(e.target.value),
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
              >
                {[7, 5, 3, 2, 1, 0].map((d) => (
                  <option key={d} value={d}>
                    {d} days/wk
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Macronutrient & Volume Sliders + Inputs */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="macro-aa" className="font-medium text-slate-700 dark:text-slate-300">
                  Amino Acids (g/d)
                </label>
                <span className="tabular-nums text-slate-500">
                  {(regimen.macros.aminoAcidsGrams / safeWeight).toFixed(2)} g/kg
                </span>
              </div>
              <input
                id="macro-aa"
                type="number"
                min={20}
                max={250}
                step={5}
                value={regimen.macros.aminoAcidsGrams}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  onChangeRegimen((prev) => ({
                    ...prev,
                    macros: { ...prev.macros, aminoAcidsGrams: val },
                  }));
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold tabular-nums dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="range"
                aria-label="Amino acids slider"
                min={20}
                max={220}
                step={5}
                value={Math.min(220, regimen.macros.aminoAcidsGrams)}
                onChange={(e) =>
                  onChangeRegimen((prev) => ({
                    ...prev,
                    macros: { ...prev.macros, aminoAcidsGrams: Number(e.target.value) },
                  }))
                }
                className="mt-1 w-full accent-indigo-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="macro-dex" className="font-medium text-slate-700 dark:text-slate-300">
                  Dextrose (g/d)
                </label>
                <span className="tabular-nums text-slate-500">
                  GIR {calculateGir24h(regimen.macros.dextroseHydrousGrams, safeWeight).toFixed(2)}
                </span>
              </div>
              <input
                id="macro-dex"
                type="number"
                min={50}
                max={600}
                step={10}
                value={regimen.macros.dextroseHydrousGrams}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  onChangeRegimen((prev) => ({
                    ...prev,
                    macros: { ...prev.macros, dextroseHydrousGrams: val },
                  }));
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold tabular-nums dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="range"
                aria-label="Dextrose slider"
                min={50}
                max={500}
                step={10}
                value={Math.min(500, regimen.macros.dextroseHydrousGrams)}
                onChange={(e) =>
                  onChangeRegimen((prev) => ({
                    ...prev,
                    macros: { ...prev.macros, dextroseHydrousGrams: Number(e.target.value) },
                  }))
                }
                className="mt-1 w-full accent-indigo-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="macro-lipid" className="font-medium text-slate-700 dark:text-slate-300">
                  Lipid (g/d)
                </label>
                <span className="tabular-nums text-slate-500">
                  {(regimen.macros.lipidGrams / safeWeight).toFixed(2)} g/kg
                </span>
              </div>
              <input
                id="macro-lipid"
                type="number"
                min={0}
                max={200}
                step={5}
                value={regimen.macros.lipidGrams}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  onChangeRegimen((prev) => ({
                    ...prev,
                    macros: { ...prev.macros, lipidGrams: val },
                  }));
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold tabular-nums dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="range"
                aria-label="Lipid slider"
                min={0}
                max={150}
                step={5}
                value={Math.min(150, regimen.macros.lipidGrams)}
                onChange={(e) =>
                  onChangeRegimen((prev) => ({
                    ...prev,
                    macros: { ...prev.macros, lipidGrams: Number(e.target.value) },
                  }))
                }
                className="mt-1 w-full accent-indigo-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="macro-vol" className="font-medium text-slate-700 dark:text-slate-300">
                  Bag Volume (mL/d)
                </label>
                <span className="tabular-nums text-slate-500">
                  {(regimen.macros.totalVolumeMl / safeWeight).toFixed(1)} mL/kg
                </span>
              </div>
              <input
                id="macro-vol"
                type="number"
                min={500}
                max={4500}
                step={50}
                value={regimen.macros.totalVolumeMl}
                onChange={(e) => {
                  const val = Math.max(250, Number(e.target.value) || 0);
                  onChangeRegimen((prev) => ({
                    ...prev,
                    macros: { ...prev.macros, totalVolumeMl: val },
                  }));
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold tabular-nums dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="range"
                aria-label="Total bag volume slider"
                min={800}
                max={3500}
                step={50}
                value={Math.min(3500, Math.max(800, regimen.macros.totalVolumeMl))}
                onChange={(e) =>
                  onChangeRegimen((prev) => ({
                    ...prev,
                    macros: { ...prev.macros, totalVolumeMl: Number(e.target.value) },
                  }))
                }
                className="mt-1 w-full accent-indigo-600"
              />
            </div>
          </div>

          {regimen.modality === 'custom_2in1' && (
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <span>Separate ILE Infusion Hours:</span>
                <input
                  type="number"
                  min={1}
                  max={24}
                  step={1}
                  value={regimen.ileSeparateInfusionHours ?? 12}
                  onChange={(e) =>
                    onChangeRegimen((prev) => ({
                      ...prev,
                      ileSeparateInfusionHours: Math.max(1, Math.min(24, Number(e.target.value) || 12)),
                    }))
                  }
                  className="w-16 rounded-md border border-slate-300 bg-white px-2 py-1 tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
                <span className="text-slate-500">hr (12h max hang time/container)</span>
              </label>
            </div>
          )}

          {customResult && (
            <div className="rounded-lg bg-slate-50 p-3 text-xs tabular-nums text-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <span>
                  AA Stock: <strong>{customResult.volumes.aaStockVolumeMl.toFixed(1)} mL</strong>
                </span>
                <span>
                  Dex Stock: <strong>{customResult.volumes.dextroseStockVolumeMl.toFixed(1)} mL</strong>
                </span>
                {customResult.volumes.ileInBagVolumeMl > 0 && (
                  <span>
                    In-Bag ILE: <strong>{customResult.volumes.ileInBagVolumeMl.toFixed(1)} mL</strong>
                  </span>
                )}
                <span>
                  SWFI q.s.: <strong>{customResult.volumes.swfiVolumeMl.toFixed(1)} mL</strong>
                </span>
                <span>
                  Final %: <strong>{customResult.volumes.finalAaPercent.toFixed(1)}% AA</strong> /{' '}
                  <strong>{customResult.volumes.finalDextrosePercent.toFixed(1)}% Dex</strong>
                  {regimen.modality === 'custom_3in1_tna' &&
                    ` / ${customResult.volumes.finalLipidPercent.toFixed(1)}% Lipid`}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Side-by-Side Comparison Strip */}
      {showCompare && comparisonMcbPreview && (
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/40">
          <div className="mb-1.5 font-semibold text-slate-800 dark:text-slate-200">
            Quick Comparison vs. {comparisonMcbPreview.productName} (Protein-Matched to{' '}
            {regimen.macros.aminoAcidsGrams.toFixed(0)} g AA)
          </div>
          <div className="grid gap-2 tabular-nums sm:grid-cols-4">
            <div>
              Vol: <strong>{comparisonMcbPreview.requiredVolumeMl.toFixed(0)} mL</strong> (
              {comparisonMcbPreview.containersNeeded} &times; {comparisonMcbPreview.containerVolumeMl} mL)
            </div>
            <div>
              Dex: <strong>{comparisonMcbPreview.dextroseHydrousGrams.toFixed(1)} g</strong> (GIR{' '}
              {comparisonMcbPreview.gir24hMgKgMin.toFixed(2)})
            </div>
            <div>
              Total Energy: <strong>{Math.round(comparisonMcbPreview.totalRegimenKcal)} kcal</strong>
            </div>
            <div>
              Osmolarity: <strong>{Math.round(comparisonMcbPreview.osmolarityMOsmPerL)} mOsm/L</strong>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
