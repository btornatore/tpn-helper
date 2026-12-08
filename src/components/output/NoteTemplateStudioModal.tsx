import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  GripVertical,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { PnCalculationBundle } from '../../hooks/usePnCalculation';
import { generatePnProgressNoteStructured } from '../../note-blocks/pnNoteGenerator';
import {
  ALL_KNOWN_PN_TOKEN_KEYS,
  buildPnNoteTokens,
  cloneSmartPills,
  DEFAULT_PN_NOTE_STUDIO,
  DEFAULT_SMART_PILLS,
  getAllTokensForProfile,
  PN_NOTE_PROFILES,
} from '../../note-blocks/pnRegistry';
import { getExamplePreviewForProfile } from '../../note-blocks/pnSampleData';
import {
  cloneNoteLayout,
  cloneNoteStudio,
  exportNoteStudioJson,
  parseImportedNoteStudioJson,
} from '../../note-blocks/storage';
import type {
  NoteBlock,
  NoteLayoutConfig,
  NoteProfileId,
  NoteStudioConfig,
  NoteTokenDefinition,
  SmartPillDefinition,
} from '../../note-blocks/types';
import type { NoteTemplateStatements } from '../../types/preferences';
import { PillEditor } from './PillEditor';
import { SmartPillEditorModal } from './SmartPillEditorModal';

interface NoteTemplateStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  studio: NoteStudioConfig;
  activeProfileId: NoteProfileId;
  onSaveStudio: (next: NoteStudioConfig) => void;
  onResetStudio: () => void;
  liveCalc: PnCalculationBundle;
  noteTemplates: NoteTemplateStatements;
}

const CUSTOM_BLOCK_PLACEHOLDER =
  "Example: Will continue to monitor labs and advance parenteral nutrition as clinically indicated. Click '+ Insert Data' to place live values anywhere in your text.";

export function NoteTemplateStudioModal({
  isOpen,
  onClose,
  studio,
  activeProfileId,
  onSaveStudio,
  onResetStudio,
  liveCalc,
  noteTemplates,
}: NoteTemplateStudioModalProps) {
  const [draftStudio, setDraftStudio] = useState<NoteStudioConfig>(() =>
    cloneNoteStudio(studio),
  );
  const [selectedProfile, setSelectedProfile] = useState<NoteProfileId>(activeProfileId);
  const [openPopoverBlockId, setOpenPopoverBlockId] = useState<string | null>(null);
  const [popoverFlipUp, setPopoverFlipUp] = useState(false);
  const [tokenSearch, setTokenSearch] = useState('');
  const [importStatus, setImportStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(
    null,
  );

  // Hover-to-highlight state
  const [hoveredBlockId, setHoveredBlockId] = useState<string | null>(null);
  const [hoveredPill, setHoveredPill] = useState<{ blockId: string; pillKey: string } | null>(
    null,
  );

  // Drag-and-drop block reordering state
  const [draggedBlockIndex, setDraggedBlockIndex] = useState<number | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);

  // Smart Pill Editor modal state
  const [pillModalState, setPillModalState] = useState<{
    isOpen: boolean;
    initialPill: SmartPillDefinition | null;
  }>({ isOpen: false, initialPill: null });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const leftPaneRef = useRef<HTMLDivElement | null>(null);
  const firstHighlightRef = useRef<HTMLSpanElement | null>(null);
  const pillInsertRefs = useRef<Record<string, ((tokenKey: string) => void) | null>>({});

  useEffect(() => {
    if (isOpen) {
      setDraftStudio(cloneNoteStudio(studio));
      setSelectedProfile(activeProfileId);
      setOpenPopoverBlockId(null);
      setTokenSearch('');
      setImportStatus(null);
      setHoveredBlockId(null);
      setHoveredPill(null);
      setDraggedBlockIndex(null);
      setDropTargetIndex(null);
      setPillModalState({ isOpen: false, initialPill: null });
    }
  }, [isOpen, studio, activeProfileId]);

  const smartPills = useMemo(
    () => draftStudio.smartPills ?? cloneSmartPills(DEFAULT_SMART_PILLS),
    [draftStudio.smartPills],
  );

  const currentLayout: NoteLayoutConfig = draftStudio.profiles[selectedProfile];
  const profileTokens = useMemo(
    () => getAllTokensForProfile(selectedProfile, smartPills),
    [selectedProfile, smartPills],
  );

  const filteredTokensByCategory = useMemo(() => {
    const query = tokenSearch.trim().toLowerCase();
    const grouped = new Map<string, NoteTokenDefinition[]>();
    for (const tok of profileTokens) {
      if (
        query &&
        !tok.label.toLowerCase().includes(query) &&
        !tok.category.toLowerCase().includes(query) &&
        !tok.example.toLowerCase().includes(query)
      ) {
        continue;
      }
      const list = grouped.get(tok.category) ?? [];
      list.push(tok);
      grouped.set(tok.category, list);
    }
    return Array.from(grouped.entries());
  }, [profileTokens, tokenSearch]);

  const isLivePreview = selectedProfile === activeProfileId;

  const previewCalc = useMemo(() => {
    if (isLivePreview) {
      return liveCalc;
    }
    return getExamplePreviewForProfile(selectedProfile, noteTemplates);
  }, [isLivePreview, liveCalc, selectedProfile, noteTemplates]);

  const previewRawTokens = useMemo(
    () => buildPnNoteTokens(previewCalc, noteTemplates),
    [previewCalc, noteTemplates],
  );

  const previewSegments = useMemo(
    () =>
      generatePnProgressNoteStructured(
        previewCalc,
        noteTemplates,
        currentLayout,
        selectedProfile,
        smartPills,
      ),
    [previewCalc, noteTemplates, currentLayout, selectedProfile, smartPills],
  );

  useEffect(() => {
    if (hoveredPill && firstHighlightRef.current) {
      firstHighlightRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [hoveredPill]);

  if (!isOpen) return null;

  const selectedProfileMeta =
    PN_NOTE_PROFILES.find((p) => p.id === selectedProfile) ?? PN_NOTE_PROFILES[0];

  const updateCurrentLayout = (updater: (prev: NoteLayoutConfig) => NoteLayoutConfig) => {
    setDraftStudio((prev) => ({
      ...prev,
      profiles: {
        ...prev.profiles,
        [selectedProfile]: updater(prev.profiles[selectedProfile]),
      },
    }));
  };

  const updateBlock = (id: string, updater: (block: NoteBlock) => NoteBlock) => {
    updateCurrentLayout((layout) => ({
      ...layout,
      blocks: layout.blocks.map((b) => (b.id === id ? updater(b) : b)),
    }));
  };

  const moveBlock = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= currentLayout.blocks.length ||
      toIndex >= currentLayout.blocks.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    updateCurrentLayout((layout) => {
      const nextBlocks = [...layout.blocks];
      const [moved] = nextBlocks.splice(fromIndex, 1);
      if (!moved) return layout;
      nextBlocks.splice(toIndex, 0, moved);
      return { ...layout, blocks: nextBlocks };
    });
  };

  const handleAddCustomBlock = () => {
    const newId = `custom_block_${Date.now()}`;
    const newBlock: NoteBlock = {
      id: newId,
      title: 'Custom Clinical Note Block',
      enabled: true,
      isBuiltIn: false,
      template: '',
    };
    updateCurrentLayout((layout) => ({
      ...layout,
      blocks: [...layout.blocks, newBlock],
    }));
  };

  const handleDeleteBlock = (id: string) => {
    updateCurrentLayout((layout) => ({
      ...layout,
      blocks: layout.blocks.filter((b) => b.id !== id),
    }));
    if (openPopoverBlockId === id) {
      setOpenPopoverBlockId(null);
    }
  };

  const handleResetBlock = (id: string) => {
    const builtInDefault = DEFAULT_PN_NOTE_STUDIO.profiles[selectedProfile].blocks.find(
      (b) => b.id === id,
    );
    if (!builtInDefault) return;
    updateBlock(id, () => ({
      ...builtInDefault,
      hideIfEmptyTokens: builtInDefault.hideIfEmptyTokens
        ? [...builtInDefault.hideIfEmptyTokens]
        : undefined,
      modeScope: builtInDefault.modeScope ? [...builtInDefault.modeScope] : undefined,
    }));
  };

  const handleResetProfile = () => {
    const defaultProfile = cloneNoteLayout(DEFAULT_PN_NOTE_STUDIO.profiles[selectedProfile]);
    updateCurrentLayout(() => defaultProfile);
    setOpenPopoverBlockId(null);
  };

  const handleOpenInsertPopover = (
    blockId: string,
    buttonEl: HTMLButtonElement,
  ) => {
    if (openPopoverBlockId === blockId) {
      setOpenPopoverBlockId(null);
      return;
    }

    const container = leftPaneRef.current;
    if (container) {
      const containerRect = container.getBoundingClientRect();
      const btnRect = buttonEl.getBoundingClientRect();
      const spaceBelow = containerRect.bottom - btnRect.bottom;
      setPopoverFlipUp(spaceBelow < 320);
    } else {
      setPopoverFlipUp(false);
    }

    setOpenPopoverBlockId(blockId);
    setTokenSearch('');
  };

  const handleSaveSmartPill = (pill: SmartPillDefinition) => {
    setDraftStudio((prev) => ({
      ...prev,
      smartPills: {
        ...(prev.smartPills ?? cloneSmartPills(DEFAULT_SMART_PILLS)),
        [pill.key]: pill,
      },
    }));
  };

  const handleDeleteSmartPill = (key: string) => {
    setDraftStudio((prev) => {
      const nextPills = { ...(prev.smartPills ?? cloneSmartPills(DEFAULT_SMART_PILLS)) };
      delete nextPills[key];
      return {
        ...prev,
        smartPills: nextPills,
      };
    });
  };

  const handleExport = () => {
    const json = exportNoteStudioJson(draftStudio);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'tpn-note-template-studio.json';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportedNoteStudioJson(
        text,
        DEFAULT_PN_NOTE_STUDIO,
        ALL_KNOWN_PN_TOKEN_KEYS,
      );
      if (!parsed) {
        setImportStatus({
          type: 'err',
          msg: 'Invalid or rejected Note Template Studio JSON (zero-PHI validated).',
        });
        return;
      }
      setDraftStudio(parsed);
      setImportStatus({ type: 'ok', msg: 'Imported note templates.' });
      window.setTimeout(() => setImportStatus(null), 2500);
    } catch {
      setImportStatus({ type: 'err', msg: 'Could not read JSON file.' });
    }
  };

  const handleSaveAndClose = () => {
    onSaveStudio(draftStudio);
    onClose();
  };

  let highlightedAssigned = false;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[2px] dark:bg-slate-950/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-studio-title"
      onClick={onClose}
    >
      <div
        className="flex h-[88vh] w-[95vw] max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Studio Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2
              id="note-studio-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Note Template Studio
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Hover pills to highlight output, drag blocks or pills to reorder, or customize Smart Pills.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleResetProfile}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Profile
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Upload className="h-3.5 w-3.5" />
              Import
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
              aria-label="Import Note Template Studio JSON"
            />
            <button
              type="button"
              onClick={() => {
                onResetStudio();
                setDraftStudio(cloneNoteStudio(DEFAULT_PN_NOTE_STUDIO));
              }}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 hover:underline cursor-pointer dark:text-slate-400 dark:hover:text-slate-200"
            >
              Reset All
            </button>
            <button
              type="button"
              onClick={handleSaveAndClose}
              className="rounded-md bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 cursor-pointer"
            >
              Save &amp; Close
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Note Template Studio"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 4 Profile Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Clinical note profiles">
            {PN_NOTE_PROFILES.map((profile) => {
              const active = selectedProfile === profile.id;
              return (
                <button
                  key={profile.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedProfile(profile.id);
                    setOpenPopoverBlockId(null);
                    setTokenSearch('');
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-teal-600 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {profile.label}
                  {profile.id === activeProfileId && (
                    <span
                      className={`ml-1.5 rounded px-1 py-0.5 text-[9px] uppercase ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-200'
                      }`}
                    >
                      Active
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {selectedProfileMeta?.description ?? ''}
          </span>
        </div>

        {importStatus && (
          <div
            className={`px-5 py-1.5 text-xs font-medium ${
              importStatus.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                : 'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
            }`}
          >
            {importStatus.msg}
          </div>
        )}

        {/* 2-Column Body: Left (~60%) Block Editor, Right (~40%) Sticky Preview */}
        <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
          {/* Left Pane */}
          <div
            ref={leftPaneRef}
            className="flex flex-col overflow-y-auto border-b border-slate-200 bg-slate-50/70 p-4 lg:col-span-7 lg:border-b-0 lg:border-r dark:border-slate-800 dark:bg-slate-950/40"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Note Blocks ({currentLayout.blocks.length})
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-teal-100/80 px-1.5 py-0.5 text-[10px] font-medium text-teal-900 dark:bg-teal-900/50 dark:text-teal-200">
                  Raw Data
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-indigo-100/80 px-1.5 py-0.5 text-[10px] font-medium text-indigo-900 dark:bg-indigo-900/50 dark:text-indigo-200">
                  Smart Phrase ✎
                </span>
              </div>
              <button
                type="button"
                onClick={handleAddCustomBlock}
                className="inline-flex items-center gap-1 rounded-md bg-teal-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-teal-700 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Custom Block
              </button>
            </div>

            <div className="space-y-3">
              {currentLayout.blocks.map((block, index) => {
                const isPopoverOpen = openPopoverBlockId === block.id;
                const autoHides = Boolean(
                  block.hideIfEmptyTokens && block.hideIfEmptyTokens.length > 0,
                );
                const isDropTarget =
                  draggedBlockIndex !== null &&
                  dropTargetIndex === index &&
                  draggedBlockIndex !== index;

                return (
                  <div key={`${selectedProfile}-${block.id}`} className="relative">
                    {isDropTarget && (
                      <div className="mb-1.5 h-1 rounded-full bg-teal-500 dark:bg-teal-400" />
                    )}

                    <div
                      onMouseEnter={() => setHoveredBlockId(block.id)}
                      onMouseLeave={() => {
                        setHoveredBlockId((prev) => (prev === block.id ? null : prev));
                      }}
                      onDragOver={(e) => {
                        if (draggedBlockIndex === null) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dropTargetIndex !== index) {
                          setDropTargetIndex(index);
                        }
                      }}
                      onDrop={(e) => {
                        if (draggedBlockIndex === null) return;
                        e.preventDefault();
                        moveBlock(draggedBlockIndex, index);
                        setDraggedBlockIndex(null);
                        setDropTargetIndex(null);
                      }}
                      className={`rounded-xl border bg-white p-3.5 shadow-2xs transition-opacity dark:bg-slate-900 ${
                        block.enabled
                          ? 'border-slate-200 dark:border-slate-700'
                          : 'border-slate-200/70 opacity-65 dark:border-slate-800'
                      }`}
                    >
                      {/* Card Header */}
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-center gap-1.5">
                          <span
                            draggable
                            onDragStart={(e) => {
                              setDraggedBlockIndex(index);
                              e.dataTransfer.effectAllowed = 'move';
                              e.dataTransfer.setData('text/plain', block.title);
                            }}
                            onDragEnd={() => {
                              setDraggedBlockIndex(null);
                              setDropTargetIndex(null);
                            }}
                            title="Drag to reorder block"
                            aria-label={`Drag ${block.title} to reorder`}
                            className="cursor-grab rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 active:cursor-grabbing dark:hover:bg-slate-800 dark:hover:text-slate-300"
                          >
                            <GripVertical className="h-3.5 w-3.5" />
                          </span>

                          {block.isBuiltIn ? (
                            <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {block.title}
                            </span>
                          ) : (
                            <input
                              type="text"
                              aria-label="Custom block title"
                              value={block.title}
                              onChange={(e) =>
                                updateBlock(block.id, (b) => ({ ...b, title: e.target.value }))
                              }
                              className="w-full max-w-xs rounded border border-slate-300 bg-white px-2 py-0.5 text-xs font-semibold text-slate-900 caret-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:caret-slate-100 dark:focus:border-teal-400 dark:focus:bg-slate-950"
                            />
                          )}

                          {autoHides && (
                            <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              Auto-hides if N/A
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveBlock(index, index - 1)}
                            disabled={index === 0}
                            aria-label={`Move ${block.title} up`}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed dark:text-slate-400 dark:hover:bg-slate-800"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveBlock(index, index + 1)}
                            disabled={index === currentLayout.blocks.length - 1}
                            aria-label={`Move ${block.title} down`}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed dark:text-slate-400 dark:hover:bg-slate-800"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>

                          {block.isBuiltIn ? (
                            <button
                              type="button"
                              onClick={() => handleResetBlock(block.id)}
                              title="Reset block to default"
                              className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Reset
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleDeleteBlock(block.id)}
                              title="Delete custom block"
                              className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 cursor-pointer dark:text-rose-400 dark:hover:bg-rose-950/50"
                            >
                              <Trash2 className="h-3 w-3" />
                              Delete
                            </button>
                          )}

                          <button
                            type="button"
                            role="switch"
                            aria-checked={block.enabled}
                            aria-label={`Toggle ${block.title}`}
                            onClick={() =>
                              updateBlock(block.id, (b) => ({ ...b, enabled: !b.enabled }))
                            }
                            className={`relative ml-1 inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                              block.enabled ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-700'
                            }`}
                          >
                            <span
                              className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                                block.enabled ? 'translate-x-3.5' : 'translate-x-0.5'
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      {/* Inline Pill Editor */}
                      <PillEditor
                        value={block.template}
                        tokens={profileTokens}
                        placeholder={
                          block.isBuiltIn
                            ? 'Type note text or click + Insert Data to place live values...'
                            : CUSTOM_BLOCK_PLACEHOLDER
                        }
                        ariaLabel={`${block.title} template`}
                        onChange={(nextTemplate) =>
                          updateBlock(block.id, (b) => ({ ...b, template: nextTemplate }))
                        }
                        onHoverPill={(pillKey) =>
                          setHoveredPill(pillKey ? { blockId: block.id, pillKey } : null)
                        }
                        onEditSmartPill={(pillKey) => {
                          const found = smartPills[pillKey];
                          if (found) {
                            setPillModalState({ isOpen: true, initialPill: found });
                          }
                        }}
                        insertRef={{
                          get current() {
                            return pillInsertRefs.current[block.id] ?? null;
                          },
                          set current(fn) {
                            pillInsertRefs.current[block.id] = fn;
                          },
                        }}
                      />

                      {/* + Insert Data Popover */}
                      <div className="relative mt-2 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={(e) => handleOpenInsertPopover(block.id, e.currentTarget)}
                          className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-100 cursor-pointer dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200 dark:hover:bg-teal-900/70"
                        >
                          <Plus className="h-3 w-3" />
                          Insert Data
                        </button>

                        <span className="text-[10px] text-slate-400 dark:text-slate-500">
                          Hover or drag pills · Click ✎ to customize Smart Pills
                        </span>

                        {isPopoverOpen && (
                          <div
                            className={`absolute left-0 z-50 w-84 max-w-full rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xl dark:border-slate-700 dark:bg-slate-900 ${
                              popoverFlipUp ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setOpenPopoverBlockId(null);
                                setPillModalState({ isOpen: true, initialPill: null });
                              }}
                              className="mb-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 cursor-pointer dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200 dark:hover:bg-indigo-900/70"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Create Custom Pill
                            </button>

                            <div className="relative mb-2">
                              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                              <input
                                type="search"
                                value={tokenSearch}
                                onChange={(e) => setTokenSearch(e.target.value)}
                                placeholder="Search or drag data pills..."
                                autoFocus
                                className="w-full rounded-md border border-slate-300 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs text-slate-900 caret-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:caret-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400 dark:focus:bg-slate-950"
                              />
                            </div>

                            <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                              {filteredTokensByCategory.length === 0 ? (
                                <p className="py-3 text-center text-xs text-slate-500 dark:text-slate-400">
                                  No matching data fields.
                                </p>
                              ) : (
                                filteredTokensByCategory.map(([category, catTokens]) => (
                                  <div key={category} className="space-y-1">
                                    <div className="px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                      {category}
                                    </div>
                                    {catTokens.map((tok) => {
                                      const isSmart = tok.tier === 'smart';
                                      return (
                                        <div
                                          key={tok.key}
                                          draggable
                                          onDragStart={(e) => {
                                            e.dataTransfer.effectAllowed = 'copy';
                                            e.dataTransfer.setData(
                                              'application/x-pn-pill-key',
                                              tok.key,
                                            );
                                            e.dataTransfer.setData('text/plain', tok.label);
                                          }}
                                          className="flex items-center justify-between gap-1 rounded-md px-1.5 py-1 hover:bg-slate-100 dark:hover:bg-slate-800/70"
                                        >
                                          <button
                                            type="button"
                                            onClick={() => {
                                              pillInsertRefs.current[block.id]?.(tok.key);
                                              setOpenPopoverBlockId(null);
                                            }}
                                            className="flex min-w-0 flex-1 flex-col text-left cursor-pointer"
                                          >
                                            <div className="flex items-center gap-1.5">
                                              <span
                                                className={`h-2 w-2 shrink-0 rounded-full ${
                                                  isSmart ? 'bg-indigo-500' : 'bg-teal-500'
                                                }`}
                                              />
                                              <span className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                                                {tok.label}
                                              </span>
                                            </div>
                                            <span className="truncate pl-3.5 text-[10px] text-slate-500 dark:text-slate-400">
                                              e.g. {tok.example}
                                            </span>
                                          </button>

                                          {isSmart && smartPills[tok.key] && (
                                            <button
                                              type="button"
                                              title={`Edit ${tok.label}`}
                                              aria-label={`Edit ${tok.label}`}
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setOpenPopoverBlockId(null);
                                                setPillModalState({
                                                  isOpen: true,
                                                  initialPill: smartPills[tok.key] ?? null,
                                                });
                                              }}
                                              className="shrink-0 rounded p-1 text-indigo-600 hover:bg-indigo-100 cursor-pointer dark:text-indigo-300 dark:hover:bg-indigo-900/60"
                                            >
                                              <Pencil className="h-3 w-3" />
                                            </button>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Pane: Sticky Live Example Preview */}
          <div className="flex flex-col overflow-hidden bg-white p-4 lg:col-span-5 dark:bg-slate-900">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Live Example Preview
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                  isLivePreview
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800'
                    : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                {isLivePreview
                  ? 'Live Patient Data'
                  : `Showing Example ${selectedProfileMeta?.label ?? ''} Data`}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100">
              {previewSegments.length === 0 ? (
                <span className="italic text-slate-400 dark:text-slate-500">
                  Enable at least one block to preview the progress note.
                </span>
              ) : (
                previewSegments.map((seg, idx) => {
                  const isPillMatch =
                    hoveredPill !== null &&
                    seg.blockId === hoveredPill.blockId &&
                    seg.pillKey === hoveredPill.pillKey;
                  const isBlockMatch =
                    !isPillMatch && hoveredBlockId !== null && seg.blockId === hoveredBlockId;

                  const attachFirstRef = isPillMatch && !highlightedAssigned;
                  if (attachFirstRef) {
                    highlightedAssigned = true;
                  }

                  return (
                    <span
                      key={idx}
                      ref={attachFirstRef ? firstHighlightRef : undefined}
                      className={
                        isPillMatch
                          ? 'rounded bg-amber-300/90 px-0.5 text-slate-950 ring-1 ring-amber-500 dark:bg-amber-400/35 dark:text-amber-100 dark:ring-amber-400'
                          : isBlockMatch
                            ? 'bg-teal-100/70 dark:bg-teal-900/40'
                            : undefined
                      }
                    >
                      {seg.text}
                    </span>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      <SmartPillEditorModal
        isOpen={pillModalState.isOpen}
        onClose={() => setPillModalState({ isOpen: false, initialPill: null })}
        initialPill={pillModalState.initialPill}
        profileId={selectedProfile}
        previewRawTokens={previewRawTokens}
        onSave={handleSaveSmartPill}
        onDelete={handleDeleteSmartPill}
      />
    </div>
  );
}
