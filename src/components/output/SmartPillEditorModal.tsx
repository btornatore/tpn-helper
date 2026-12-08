import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import {
  DEFAULT_SMART_PILLS,
  getRawTokensForProfile,
  PN_TOKEN_CATEGORIES,
  RAW_TOKEN_KEYS,
} from '../../note-blocks/pnRegistry';
import { resolveSmartPillValue } from '../../note-blocks/renderer';
import type {
  NoteProfileId,
  NoteTokenDefinition,
  SmartPillDefinition,
} from '../../note-blocks/types';
import { PillEditor } from './PillEditor';

interface SmartPillEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPill: SmartPillDefinition | null;
  profileId: NoteProfileId;
  previewRawTokens: Record<string, string>;
  onSave: (pill: SmartPillDefinition) => void;
  onDelete?: (key: string) => void;
}

export function SmartPillEditorModal({
  isOpen,
  onClose,
  initialPill,
  profileId,
  previewRawTokens,
  onSave,
  onDelete,
}: SmartPillEditorModalProps) {
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState<string>('PN Regimen & Rates');
  const [template, setTemplate] = useState('');
  const [hideIfEmptyToken, setHideIfEmptyToken] = useState('');
  const [isInsertOpen, setIsInsertOpen] = useState(false);
  const [search, setSearch] = useState('');
  const insertRef = useRef<((key: string) => void) | null>(null);

  const rawTokens = useMemo(() => getRawTokensForProfile(profileId), [profileId]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialPill) {
      setLabel(initialPill.label);
      setCategory(initialPill.category);
      setTemplate(initialPill.template);
      setHideIfEmptyToken(initialPill.hideIfEmptyToken ?? '');
    } else {
      setLabel('Custom PN Clinical Phrase');
      setCategory('PN Regimen & Rates');
      setTemplate('');
      setHideIfEmptyToken('');
    }
    setIsInsertOpen(false);
    setSearch('');
  }, [isOpen, initialPill]);

  const filteredTokensByCategory = useMemo(() => {
    const q = search.trim().toLowerCase();
    const grouped = new Map<string, NoteTokenDefinition[]>();
    for (const tok of rawTokens) {
      if (
        q &&
        !tok.label.toLowerCase().includes(q) &&
        !tok.category.toLowerCase().includes(q) &&
        !tok.example.toLowerCase().includes(q)
      ) {
        continue;
      }
      const list = grouped.get(tok.category) ?? [];
      list.push(tok);
      grouped.set(tok.category, list);
    }
    return Array.from(grouped.entries());
  }, [rawTokens, search]);

  const livePreview = useMemo(() => {
    const draft: SmartPillDefinition = {
      key: initialPill?.key ?? 'custom_preview',
      label: label.trim() || 'Custom Pill',
      category,
      template,
      hideIfEmptyToken: hideIfEmptyToken || undefined,
      isBuiltIn: initialPill?.isBuiltIn ?? false,
      isCustomized: true,
    };
    return resolveSmartPillValue(draft, previewRawTokens, RAW_TOKEN_KEYS);
  }, [initialPill, label, category, template, hideIfEmptyToken, previewRawTokens]);

  if (!isOpen) return null;

  const isBuiltIn = Boolean(initialPill?.isBuiltIn);
  const builtInDefault = initialPill?.key ? DEFAULT_SMART_PILLS[initialPill.key] : undefined;

  const handleSave = () => {
    const cleanLabel = label.trim() || 'Custom Pill';
    const key =
      initialPill?.key ??
      `custom_pill_${cleanLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'item'}_${Date.now().toString().slice(-4)}`;

    onSave({
      key,
      label: cleanLabel,
      category,
      template,
      ...(hideIfEmptyToken ? { hideIfEmptyToken } : {}),
      isBuiltIn,
      isCustomized: isBuiltIn ? true : undefined,
      profiles: initialPill?.profiles,
    });
    onClose();
  };

  const handleResetToDefault = () => {
    if (!builtInDefault) return;
    setLabel(builtInDefault.label);
    setCategory(builtInDefault.category);
    setTemplate(builtInDefault.template);
    setHideIfEmptyToken(builtInDefault.hideIfEmptyToken ?? '');
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-[2px] dark:bg-slate-950/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="smart-pill-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div>
            <h3
              id="smart-pill-modal-title"
              className="text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              {initialPill ? `Edit "${initialPill.label}" Pill` : 'Create Custom Smart Pill'}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Combine plain English with Raw PN Data Pills for reusable clinical phrasing.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pill editor"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="smart-pill-label"
                className="mb-1 block text-[11px] font-medium text-slate-700 dark:text-slate-300"
              >
                Display Label
              </label>
              <input
                id="smart-pill-label"
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 caret-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:caret-slate-100 dark:focus:border-teal-400 dark:focus:bg-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="smart-pill-category"
                className="mb-1 block text-[11px] font-medium text-slate-700 dark:text-slate-300"
              >
                Category
              </label>
              <select
                id="smart-pill-category"
                value={category}
                disabled={isBuiltIn}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-500 focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {PN_TOKEN_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Pill Template */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                Pill Wording (Plain English + Raw Data Pills)
              </span>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setIsInsertOpen((prev) => !prev);
                    setSearch('');
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-100 cursor-pointer dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200 dark:hover:bg-teal-900/70"
                >
                  <Plus className="h-3 w-3" />
                  Insert Raw Data
                </button>

                {isInsertOpen && (
                  <div className="absolute right-0 top-full z-50 mt-1.5 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                    <div className="relative mb-2">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search raw PN data..."
                        autoFocus
                        className="w-full rounded-md border border-slate-300 bg-slate-50 py-1 pl-8 pr-2 text-xs text-slate-900 caret-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:caret-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-950"
                      />
                    </div>
                    <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                      {filteredTokensByCategory.map(([cat, toks]) => (
                        <div key={cat} className="space-y-0.5">
                          <div className="px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            {cat}
                          </div>
                          {toks.map((tok) => (
                            <button
                              key={tok.key}
                              type="button"
                              onClick={() => {
                                insertRef.current?.(tok.key);
                                setIsInsertOpen(false);
                              }}
                              className="flex w-full items-center justify-between rounded px-2 py-1 text-left hover:bg-teal-50 cursor-pointer dark:hover:bg-teal-950/60"
                            >
                              <span className="text-xs font-medium text-slate-900 dark:text-slate-100">
                                {tok.label}
                              </span>
                              <span className="ml-2 truncate text-[10px] text-slate-400">
                                {tok.example}
                              </span>
                            </button>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <PillEditor
              value={template}
              tokens={rawTokens}
              placeholder="Type phrasing and click 'Insert Raw Data' above..."
              onChange={setTemplate}
              insertRef={insertRef}
              ariaLabel="Smart pill wording editor"
            />
          </div>

          {/* Auto-hide if empty */}
          <div>
            <label
              htmlFor="smart-pill-autohide"
              className="mb-1 block text-[11px] font-medium text-slate-700 dark:text-slate-300"
            >
              Auto-hide if empty (optional)
            </label>
            <select
              id="smart-pill-autohide"
              value={hideIfEmptyToken}
              onChange={(e) => setHideIfEmptyToken(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">Always show this pill</option>
              {rawTokens.map((tok) => (
                <option key={tok.key} value={tok.key}>
                  Hide if {tok.label} is blank
                </option>
              ))}
            </select>
          </div>

          {/* 1-Line Live Pill Preview */}
          <div>
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Live Pill Preview
            </span>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100">
              {livePreview || (
                <span className="italic text-slate-400 dark:text-slate-500">
                  (Empty / auto-hidden with current sample data)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            {isBuiltIn && builtInDefault && (
              <button
                type="button"
                onClick={handleResetToDefault}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset to Default
              </button>
            )}
            {!isBuiltIn && initialPill && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete(initialPill.key);
                  onClose();
                }}
                className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Pill
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="rounded-md bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 cursor-pointer"
            >
              Save Pill
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
