import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Table2,
} from 'lucide-react';
import { PN_NOTE_PROFILES, type NoteProfileId } from '../../note-blocks';
import type { NoteTemplateStatements } from '../../types/preferences';

export interface ProgressNoteBuilderProps {
  renderedNote: string;
  additivesTableMarkdown: string;
  activeProfileId: NoteProfileId;
  autoProfileId: NoteProfileId;
  useSoapProfile: boolean;
  onToggleSoapProfile: (useSoap: boolean) => void;
  onOpenStudio: () => void;
  templates: NoteTemplateStatements;
  onUpdateTemplates: (next: NoteTemplateStatements) => void;
  onResetTemplates: () => void;
}

export const ProgressNoteBuilder: React.FC<ProgressNoteBuilderProps> = ({
  renderedNote,
  additivesTableMarkdown,
  activeProfileId,
  autoProfileId,
  useSoapProfile,
  onToggleSoapProfile,
  onOpenStudio,
  templates,
  onUpdateTemplates,
  onResetTemplates,
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedTable, setCopiedTable] = useState(false);
  const [includeTableInNote, setIncludeTableInNote] = useState(false);
  const [showStatementsEditor, setShowStatementsEditor] = useState(false);

  const autoProfileLabel =
    PN_NOTE_PROFILES.find((p) => p.id === autoProfileId)?.label ?? 'Adult Central TPN';
  const activeProfileLabel =
    PN_NOTE_PROFILES.find((p) => p.id === activeProfileId)?.label ?? autoProfileLabel;

  const combinedNoteText =
    includeTableInNote && additivesTableMarkdown
      ? `${renderedNote}\n\n${additivesTableMarkdown}`
      : renderedNote;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(combinedNoteText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleCopyTable = async () => {
    try {
      await navigator.clipboard.writeText(additivesTableMarkdown);
      setCopiedTable(true);
      window.setTimeout(() => setCopiedTable(false), 2000);
    } catch {
      setCopiedTable(false);
    }
  };

  const handleFieldChange = (
    field: keyof NoteTemplateStatements,
    value: string,
  ) => {
    onUpdateTemplates({
      ...templates,
      [field]: value,
    });
  };

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Note format profile"
          className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
        >
          <button
            type="button"
            onClick={() => onToggleSoapProfile(false)}
            className={`rounded-md px-3 py-1 text-xs font-semibold transition cursor-pointer ${
              !useSoapProfile
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            ADIME — {autoProfileLabel}
          </button>
          <button
            type="button"
            onClick={() => onToggleSoapProfile(true)}
            className={`rounded-md px-3 py-1 text-xs font-semibold transition cursor-pointer ${
              useSoapProfile
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            SOAP Note
          </button>
        </div>

        <div className="print:hidden flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenStudio}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 cursor-pointer dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200 dark:hover:bg-teal-900/70"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Customize Note Templates
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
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
      </div>

      {/* Active Profile Indicator */}
      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <span>
          Active Note Template:{' '}
          <strong className="font-semibold text-slate-700 dark:text-slate-200">
            {activeProfileLabel}
          </strong>
        </span>
        <span>Zero-PHI · Plain-text EHR ready</span>
      </div>

      {/* Rendered Preview */}
      <pre
        aria-label="RD Progress Note Preview"
        className="max-h-80 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
      >
        {combinedNoteText || 'All note blocks are disabled or empty. Open Customize Note Templates to enable blocks.'}
      </pre>

      {/* Separate Copyable Markdown Additives & Electrolytes Table */}
      <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/30">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Table2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Electrolytes (mEq) &amp; Micronutrient Additives Table (Markdown)
            </span>
          </div>

          <div className="print:hidden flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={includeTableInNote}
                onChange={(e) => setIncludeTableInNote(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-teal-600"
              />
              Include in Copied Note
            </label>

            <button
              type="button"
              onClick={handleCopyTable}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-xs font-semibold text-teal-800 transition hover:bg-teal-50 cursor-pointer dark:border-teal-800 dark:bg-slate-900 dark:text-teal-200 dark:hover:bg-teal-950/60"
            >
              {copiedTable ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied Table
                </>
              ) : (
                <>
                  <Table2 className="h-3.5 w-3.5" />
                  Copy Additives Table
                </>
              )}
            </button>
          </div>
        </div>

        <pre
          aria-label="Electrolytes and Additives Markdown Table"
          className="max-h-56 overflow-auto rounded-md border border-slate-200 bg-white p-2.5 font-mono text-[11px] leading-relaxed whitespace-pre text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
        >
          {additivesTableMarkdown}
        </pre>
      </div>

      {/* Shared Institutional Note Statements */}
      <div className="print:hidden rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/30">
        <button
          type="button"
          aria-expanded={showStatementsEditor}
          onClick={() => setShowStatementsEditor((v) => !v)}
          className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer dark:text-slate-200 dark:hover:text-white"
        >
          <span>Customize Shared Note Statements (Saved Locally)</span>
          {showStatementsEditor ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </button>

        {showStatementsEditor && (
          <div className="space-y-3 border-t border-slate-200 p-3 dark:border-slate-800">
            <div className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50/80 px-2.5 py-2 text-[11px] text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Statements are saved in <code>localStorage</code> only and exported with
                institutional formulary presets. Never enter patient names, MRNs, DOBs, or
                room numbers.
              </span>
            </div>

            <div className="grid gap-3">
              <label className="block text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  EHR Order Header Statement
                </span>
                <input
                  type="text"
                  maxLength={500}
                  value={templates.headerStatement}
                  onChange={(e) => handleFieldChange('headerStatement', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 caret-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:caret-slate-100 dark:focus:border-teal-400 dark:focus:bg-slate-900"
                />
              </label>

              <label className="block text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  RD Note Indication Prefix
                </span>
                <input
                  type="text"
                  maxLength={500}
                  value={templates.indicationPrefix}
                  onChange={(e) => handleFieldChange('indicationPrefix', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 caret-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:caret-slate-100 dark:focus:border-teal-400 dark:focus:bg-slate-900"
                />
              </label>

              <label className="block text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Monitoring &amp; Lab Schedule Statement
                </span>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={templates.monitoringStatement}
                  onChange={(e) => handleFieldChange('monitoringStatement', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 caret-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:caret-slate-100 dark:focus:border-teal-400 dark:focus:bg-slate-900"
                />
              </label>

              <label className="block text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Filter &amp; Hang-Time Footer
                </span>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={templates.filterAndHangTimeFooter}
                  onChange={(e) =>
                    handleFieldChange('filterAndHangTimeFooter', e.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 caret-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:caret-slate-100 dark:focus:border-teal-400 dark:focus:bg-slate-900"
                />
              </label>

              <label className="block text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Pharmacy Verification Disclaimer
                </span>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={templates.pharmacyVerificationDisclaimer}
                  onChange={(e) =>
                    handleFieldChange('pharmacyVerificationDisclaimer', e.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 caret-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:caret-slate-100 dark:focus:border-teal-400 dark:focus:bg-slate-900"
                />
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onResetTemplates}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Templates to Defaults
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
