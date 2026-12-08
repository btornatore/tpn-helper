import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Download,
  Link2,
  RotateCcw,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { COMPOUNDING_BASE_STOCKS } from '../../data/baseStocksCatalog';
import { ILE_CATALOG } from '../../data/ileCatalog';
import { MCB_2_CHAMBER_CATALOG, MCB_3_CHAMBER_CATALOG } from '../../data/mcbCatalog';
import { MULTIVITAMIN_CATALOG } from '../../data/micronutrientCatalog';
import type { IbwFormula } from '../../types/pn';
import type { InstitutionalFormularyProfile } from '../../types/preferences';
import {
  buildFormularyShareUrl,
  decodeFormularyFromHash,
  exportFormularyToJson,
  importFormularyFromJson,
  validateAndNormalizeFormularyProfile,
} from '../../utils/formularyShare';

export interface InstitutionalFormularyModalProps {
  isOpen: boolean;
  profile: InstitutionalFormularyProfile;
  onClose: () => void;
  onSaveProfile: (next: InstitutionalFormularyProfile) => void;
  onResetDefault: () => void;
}

type ModalTab = 'stocks' | 'products' | 'share';

const ADULT_AA_STOCKS = COMPOUNDING_BASE_STOCKS.filter(
  (s) => s.category === 'amino_acid_adult',
);
const DEXTROSE_STOCKS = COMPOUNDING_BASE_STOCKS.filter((s) => s.category === 'dextrose');
const ADULT_MVIS = MULTIVITAMIN_CATALOG.filter(
  (m) => m.population === 'adult_and_pediatric_11yr_plus',
);
const ADULT_ILES = ILE_CATALOG.filter((p) => p.id !== 'omegaven-10');

export const InstitutionalFormularyModal: React.FC<InstitutionalFormularyModalProps> = ({
  isOpen,
  profile,
  onClose,
  onSaveProfile,
  onResetDefault,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('stocks');
  const [draft, setDraft] = useState<InstitutionalFormularyProfile>(profile);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [importText, setImportText] = useState('');

  useEffect(() => {
    if (isOpen) {
      setDraft(profile);
      setErrorMsg(null);
      setStatusMsg(null);
      setCopiedLink(false);
      setImportText('');
    }
  }, [isOpen, profile]);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') {
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const enabledMcbSet = new Set(draft.enabledMcbIds);
  const enabledIleSet = new Set(draft.enabledIleIds);
  const enabledAdultIleCount = ADULT_ILES.filter((p) => enabledIleSet.has(p.id)).length;

  const toggleMcbId = (id: string) => {
    setErrorMsg(null);
    setDraft((prev) => {
      const exists = prev.enabledMcbIds.includes(id);
      return {
        ...prev,
        enabledMcbIds: exists
          ? prev.enabledMcbIds.filter((item) => item !== id)
          : [...prev.enabledMcbIds, id],
      };
    });
  };

  const toggleIleId = (id: string) => {
    setErrorMsg(null);
    setDraft((prev) => {
      const exists = prev.enabledIleIds.includes(id);
      return {
        ...prev,
        enabledIleIds: exists
          ? prev.enabledIleIds.filter((item) => item !== id)
          : [...prev.enabledIleIds, id],
      };
    });
  };

  const handleSave = () => {
    const validated = validateAndNormalizeFormularyProfile(draft);
    if (!validated.ok) {
      setErrorMsg(validated.error);
      return;
    }
    onSaveProfile(validated.profile);
    onClose();
  };

  const handleCopyShareLink = async () => {
    const validated = validateAndNormalizeFormularyProfile(draft);
    if (!validated.ok) {
      setErrorMsg(validated.error);
      return;
    }
    try {
      const baseHref =
        typeof window !== 'undefined' ? window.location.href : 'https://tpn-helper.pages.dev/';
      const url = buildFormularyShareUrl(validated.profile, baseHref);
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setErrorMsg(null);
      setStatusMsg(`Copied shareable #formulary= link (${url.length} chars).`);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setErrorMsg('Clipboard access unavailable. You can still download the .json preset.');
    }
  };

  const handleDownloadJson = () => {
    const validated = validateAndNormalizeFormularyProfile(draft);
    if (!validated.ok) {
      setErrorMsg(validated.error);
      return;
    }
    const json = exportFormularyToJson(validated.profile);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const slug = validated.profile.profileName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${slug || 'institutional-formulary'}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    setErrorMsg(null);
    setStatusMsg(`Exported "${validated.profile.profileName}" as zero-PHI JSON.`);
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }
    try {
      const text = await file.text();
      const result = importFormularyFromJson(text);
      if (!result.ok) {
        setErrorMsg(result.error);
        setStatusMsg(null);
      } else {
        setDraft(result.profile);
        setErrorMsg(null);
        setStatusMsg(
          `Loaded "${result.profile.profileName}" from ${file.name}. Click Save Formulary to apply.`,
        );
      }
    } catch {
      setErrorMsg('Could not read the selected JSON file.');
    }
    e.target.value = '';
  };

  const handlePasteImport = () => {
    const trimmed = importText.trim();
    if (!trimmed) {
      setErrorMsg('Paste a .json formulary preset or #formulary= share URL first.');
      return;
    }
    const result = trimmed.includes('formulary=')
      ? decodeFormularyFromHash(trimmed)
      : importFormularyFromJson(trimmed);
    if (!result.ok) {
      setErrorMsg(result.error);
      setStatusMsg(null);
      return;
    }
    setDraft(result.profile);
    setErrorMsg(null);
    setStatusMsg(
      `Validated "${result.profile.profileName}". Click Save Formulary to apply.`,
    );
  };

  const shareUrlPreview = (() => {
    const validated = validateAndNormalizeFormularyProfile(draft);
    if (!validated.ok) return null;
    const baseHref =
      typeof window !== 'undefined' ? window.location.href : 'https://tpn-helper.pages.dev/';
    return buildFormularyShareUrl(validated.profile, baseHref);
  })();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="formulary-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2
              id="formulary-modal-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              Institutional Formulary &amp; Department Sharing
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              100% static client-side presets • Saved in localStorage • Zero PHI enforced
            </p>
          </div>
          <button
            type="button"
            aria-label="Close formulary modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Formulary configuration sections"
          className="flex gap-1 border-b border-slate-200 bg-slate-50 px-5 pt-2.5 dark:border-slate-800 dark:bg-slate-950/40"
        >
          {(
            [
              { id: 'stocks', label: 'Stocks & Defaults' },
              {
                id: 'products',
                label: `Stocked MCB & ILE (${draft.enabledMcbIds.length} MCB / ${enabledAdultIleCount} ILE)`,
              },
              { id: 'share', label: 'Share & Import / Export' },
            ] as const
          ).map(({ id, label }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`rounded-t-lg border border-b-0 px-3 py-2 text-xs font-semibold transition ${
                  active
                    ? 'border-slate-200 bg-white text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-indigo-400'
                    : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {statusMsg && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          {activeTab === 'stocks' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs sm:col-span-2">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Formulary Profile Label (Zero PHI)
                </span>
                <input
                  type="text"
                  maxLength={80}
                  value={draft.profileName}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, profileName: e.target.value }))
                  }
                  placeholder="e.g., Community Hospital Adult Formulary"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </label>

              <label className="block text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Default Adult Amino Acid Stock
                </span>
                <select
                  value={draft.defaultAdultAaStockId}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      defaultAdultAaStockId: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {ADULT_AA_STOCKS.map((stock) => (
                    <option key={stock.id} value={stock.id}>
                      {stock.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Default Dextrose Stock
                </span>
                <select
                  value={draft.defaultDextroseStockId}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      defaultDextroseStockId: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {DEXTROSE_STOCKS.map((stock) => (
                    <option key={stock.id} value={stock.id}>
                      {stock.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Potassium Phosphates Strength (USP)
                </span>
                <select
                  value={draft.potassiumPhosphateStockId}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      potassiumPhosphateStockId: e.target
                        .value as InstitutionalFormularyProfile['potassiumPhosphateStockId'],
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="kphos-3mmol-4.4k">
                    4.4 mEq K / 3 mmol P per mL (Default USP)
                  </option>
                  <option value="kphos-3mmol-4.7k">
                    4.7 mEq K / 3 mmol P per mL (Alternate USP)
                  </option>
                </select>
              </label>

              <label className="block text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Default Adult Multivitamin (MVI)
                </span>
                <select
                  value={draft.defaultAdultMviId}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      defaultAdultMviId: e.target
                        .value as InstitutionalFormularyProfile['defaultAdultMviId'],
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {ADULT_MVIS.map((mvi) => (
                    <option key={mvi.id} value={mvi.id}>
                      {mvi.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Ideal Body Weight (IBW) Formula
                </span>
                <select
                  value={draft.ibwFormula}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      ibwFormula: e.target.value as IbwFormula,
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="hamwi_metric">Hamwi (Metric 2.7 kg/in)</option>
                  <option value="hamwi_us_lb">Hamwi (US lb-converted)</option>
                  <option value="devine">Devine (2.3 kg/in)</option>
                </select>
              </label>

              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/40">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Default Adult Trace Element
                </span>
                <div className="mt-1 flex items-center justify-between">
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    Tralement (1 mL/day • Zero Cr)
                  </span>
                  <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                    Adult v1.0 US Std
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'products' && (
            <div className="space-y-4">
              {(draft.enabledMcbIds.length === 0 || enabledAdultIleCount === 0) && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                  At least 1 MCB-PN bag and 1 adult-eligible ILE must remain enabled.
                </div>
              )}

              {/* Adult ILEs */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Adult Lipid Emulsions (ILE)
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        enabledIleIds: ADULT_ILES.map((p) => p.id),
                      }))
                    }
                    className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Select All Adult ILEs
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {ADULT_ILES.map((ile) => {
                    const checked = enabledIleSet.has(ile.id);
                    return (
                      <label
                        key={ile.id}
                        className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleIleId(ile.id)}
                          className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                        />
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {ile.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {ile.genericClass} • Allergens: {ile.allergens.join(', ')}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* 3-Chamber MCBs */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    3-Chamber MCB-PN (Kabiven / Perikabiven)
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        enabledMcbIds: Array.from(
                          new Set([
                            ...prev.enabledMcbIds,
                            ...MCB_3_CHAMBER_CATALOG.map((p) => p.id),
                          ]),
                        ),
                      }))
                    }
                    className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Select All 3-Chamber
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {MCB_3_CHAMBER_CATALOG.map((mcb) => {
                    const checked = enabledMcbSet.has(mcb.id);
                    return (
                      <label
                        key={mcb.id}
                        className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleMcbId(mcb.id)}
                          className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                        />
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {mcb.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {mcb.bags.length} bag sizes •{' '}
                            {mcb.routeEligibility.join(', ')}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* 2-Chamber MCBs */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    2-Chamber MCB-PN (Clinimix / Clinimix E)
                  </h3>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          enabledMcbIds: Array.from(
                            new Set([
                              ...prev.enabledMcbIds,
                              ...MCB_2_CHAMBER_CATALOG.map((p) => p.id),
                            ]),
                          ),
                        }))
                      }
                      className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      Select All 2-Chamber
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          enabledMcbIds: prev.enabledMcbIds.filter((id) =>
                            MCB_3_CHAMBER_CATALOG.some((m) => m.id === id),
                          ),
                        }))
                      }
                      className="text-xs font-medium text-slate-500 hover:underline dark:text-slate-400"
                    >
                      Clear 2-Chamber
                    </button>
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {MCB_2_CHAMBER_CATALOG.map((mcb) => {
                    const checked = enabledMcbSet.has(mcb.id);
                    return (
                      <label
                        key={mcb.id}
                        className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2 text-xs hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleMcbId(mcb.id)}
                          className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                        />
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {mcb.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {mcb.perLiter.osmolarityMOsm} mOsm/L •{' '}
                            {mcb.hasElectrolytes ? 'With Electrolytes' : 'Electrolyte-Free'}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'share' && (
            <div className="space-y-4">
              <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Shareable links and <code>.json</code> presets encode only US formulary
                  IDs, defaults, and note templates—zero server storage and strict
                  rejection of any patient-identifier keys.
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied Share Link
                    </>
                  ) : (
                    <>
                      <Link2 className="h-3.5 w-3.5" />
                      Copy Shareable Department Link
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export .json Preset
                </button>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">
                  <Upload className="h-3.5 w-3.5" />
                  Import .json File
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileImport}
                    className="sr-only"
                  />
                </label>
              </div>

              {shareUrlPreview && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px] dark:border-slate-800 dark:bg-slate-950">
                  <div className="font-semibold text-slate-600 dark:text-slate-400">
                    Share Link Preview ({shareUrlPreview.length} chars)
                  </div>
                  <div className="mt-1 truncate font-mono text-slate-700 dark:text-slate-300">
                    {shareUrlPreview}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Import from Pasted JSON or <code>#formulary=...</code> Link
                  </span>
                  <textarea
                    rows={4}
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder="Paste exported JSON or a colleague's #formulary=... share link..."
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </label>
                <button
                  type="button"
                  onClick={handlePasteImport}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-200 dark:hover:bg-indigo-900/50"
                >
                  Validate &amp; Load Preset
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/40">
          <button
            type="button"
            onClick={() => {
              onResetDefault();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to US Adult Defaults
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              Save Formulary
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
