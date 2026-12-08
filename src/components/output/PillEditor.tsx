import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import {
  parseTemplateToSegments,
  serializeSegmentsToTemplate,
  type TemplateSegment,
} from '../../note-blocks/pillSerializer';
import type { NoteTokenDefinition, PillTier } from '../../note-blocks/types';

interface PillEditorProps {
  value: string;
  tokens: NoteTokenDefinition[];
  placeholder?: string;
  onChange: (next: string) => void;
  ariaLabel?: string;
  insertRef?: MutableRefObject<((tokenKey: string) => void) | null>;
  onHoverPill?: (pillKey: string | null) => void;
  onEditSmartPill?: (pillKey: string) => void;
}

function createPillElement(
  tokenKey: string,
  label: string,
  tier: PillTier,
  allowEdit: boolean,
): HTMLSpanElement {
  const pill = document.createElement('span');
  pill.contentEditable = 'false';
  pill.draggable = true;
  pill.spellcheck = false;
  pill.dataset.tokenKey = tokenKey;
  pill.dataset.pillTier = tier;

  const isSmart = tier === 'smart';
  pill.className = isSmart
    ? 'mx-0.5 inline-flex items-center gap-1 rounded-md border border-indigo-300 bg-indigo-100 px-1.5 py-0.5 align-baseline text-[11px] font-semibold leading-none text-indigo-900 select-none cursor-grab active:cursor-grabbing dark:border-indigo-700 dark:bg-indigo-900/70 dark:text-indigo-100'
    : 'mx-0.5 inline-flex items-center gap-1 rounded-md border border-teal-300 bg-teal-100 px-1.5 py-0.5 align-baseline text-[11px] font-semibold leading-none text-teal-900 select-none cursor-grab active:cursor-grabbing dark:border-teal-700 dark:bg-teal-900/70 dark:text-teal-100';

  const textSpan = document.createElement('span');
  textSpan.textContent = label;
  pill.appendChild(textSpan);

  if (isSmart && allowEdit) {
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.dataset.pillEdit = 'true';
    editBtn.setAttribute('aria-label', `Edit ${label} pill`);
    editBtn.title = 'Edit smart pill';
    editBtn.textContent = '✎';
    editBtn.className =
      'inline-flex h-3.5 w-3.5 items-center justify-center rounded text-[10px] leading-none text-indigo-700 hover:bg-indigo-200 hover:text-indigo-950 cursor-pointer dark:text-indigo-200 dark:hover:bg-indigo-800 dark:hover:text-white';
    pill.appendChild(editBtn);
  }

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.dataset.pillRemove = 'true';
  removeBtn.setAttribute('aria-label', `Remove ${label}`);
  removeBtn.textContent = '×';
  removeBtn.className = isSmart
    ? 'inline-flex h-3.5 w-3.5 items-center justify-center rounded text-[11px] leading-none text-indigo-700 hover:bg-indigo-200 hover:text-indigo-950 cursor-pointer dark:text-indigo-200 dark:hover:bg-indigo-800 dark:hover:text-white'
    : 'inline-flex h-3.5 w-3.5 items-center justify-center rounded text-[11px] leading-none text-teal-700 hover:bg-teal-200 hover:text-teal-950 cursor-pointer dark:text-teal-200 dark:hover:bg-teal-800 dark:hover:text-white';
  pill.appendChild(removeBtn);

  return pill;
}

function serializeEditorDom(root: HTMLElement): string {
  const segments: TemplateSegment[] = [];

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node.textContent ?? '').replace(/\u200B/g, '');
      if (text) {
        segments.push({ type: 'text', value: text });
      }
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;

    if (el.dataset.tokenKey) {
      segments.push({ type: 'token', key: el.dataset.tokenKey });
      return;
    }

    if (el.tagName === 'BR') {
      segments.push({ type: 'text', value: '\n' });
      return;
    }

    const isBlockElement = el.tagName === 'DIV' || el.tagName === 'P';
    if (isBlockElement && segments.length > 0) {
      const last = segments[segments.length - 1];
      if (!last || !(last.type === 'text' && last.value.endsWith('\n'))) {
        segments.push({ type: 'text', value: '\n' });
      }
    }

    el.childNodes.forEach((child) => walk(child));
  };

  root.childNodes.forEach((child) => walk(child));
  return serializeSegmentsToTemplate(segments).replace(/\n$/, '');
}

function getCaretRangeFromPoint(x: number, y: number): Range | null {
  const doc = document as Document & {
    caretPositionFromPoint?: (px: number, py: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (px: number, py: number) => Range | null;
  };
  if (typeof doc.caretRangeFromPoint === 'function') {
    return doc.caretRangeFromPoint(x, y);
  }
  if (typeof doc.caretPositionFromPoint === 'function') {
    const pos = doc.caretPositionFromPoint(x, y);
    if (!pos) return null;
    const range = document.createRange();
    range.setStart(pos.offsetNode, pos.offset);
    range.collapse(true);
    return range;
  }
  return null;
}

export function PillEditor({
  value,
  tokens,
  placeholder,
  onChange,
  ariaLabel = 'Note block template editor',
  insertRef,
  onHoverPill,
  onEditSmartPill,
}: PillEditorProps) {
  const editorId = useId();
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastEmittedRef = useRef<string>(value);
  const savedRangeRef = useRef<Range | null>(null);
  const draggedPillRef = useRef<HTMLElement | null>(null);
  const [isEmpty, setIsEmpty] = useState(value.length === 0);
  const [isDragOver, setIsDragOver] = useState(false);

  const tokenMap = useMemo(() => {
    const map = new Map<string, NoteTokenDefinition>();
    for (const token of tokens) {
      map.set(token.key, token);
    }
    return map;
  }, [tokens]);

  const getTokenMeta = useCallback(
    (key: string): { label: string; tier: PillTier } => {
      const found = tokenMap.get(key);
      if (found) {
        return { label: found.label, tier: found.tier ?? 'raw' };
      }
      const fallbackLabel = key
        .split('_')
        .map((part) => (part ? `${(part[0] ?? '').toUpperCase()}${part.slice(1)}` : ''))
        .join(' ');
      return { label: fallbackLabel, tier: 'raw' };
    },
    [tokenMap],
  );

  const renderDomFromValue = useCallback(
    (template: string) => {
      const root = editorRef.current;
      if (!root) return;

      root.innerHTML = '';
      const segments = parseTemplateToSegments(template);
      for (const seg of segments) {
        if (seg.type === 'token') {
          const meta = getTokenMeta(seg.key);
          root.appendChild(
            createPillElement(seg.key, meta.label, meta.tier, Boolean(onEditSmartPill)),
          );
        } else {
          const lines = seg.value.split('\n');
          lines.forEach((line, idx) => {
            if (idx > 0) {
              root.appendChild(document.createElement('br'));
            }
            if (line.length > 0) {
              root.appendChild(document.createTextNode(line));
            }
          });
        }
      }
      setIsEmpty(template.length === 0);
    },
    [getTokenMeta, onEditSmartPill],
  );

  useEffect(() => {
    if (value !== lastEmittedRef.current) {
      lastEmittedRef.current = value;
      renderDomFromValue(value);
    } else if (editorRef.current && editorRef.current.childNodes.length === 0 && value.length > 0) {
      renderDomFromValue(value);
    } else {
      setIsEmpty(value.length === 0);
    }
  }, [value, renderDomFromValue]);

  useEffect(() => {
    renderDomFromValue(value);
    // Initial mount hydration; subsequent external updates handled above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokens]);

  const emitDomChange = useCallback(() => {
    const root = editorRef.current;
    if (!root) return;
    const serialized = serializeEditorDom(root);
    lastEmittedRef.current = serialized;
    setIsEmpty(serialized.length === 0);
    onChange(serialized);
  }, [onChange]);

  const saveSelection = useCallback(() => {
    const root = editorRef.current;
    const sel = window.getSelection();
    if (!root || !sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (root.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  }, []);

  const insertTokenAtRange = useCallback(
    (tokenKey: string, targetRange?: Range | null) => {
      const root = editorRef.current;
      if (!root) return;
      root.focus();

      const meta = getTokenMeta(tokenKey);
      const pill = createPillElement(
        tokenKey,
        meta.label,
        meta.tier,
        Boolean(onEditSmartPill),
      );
      const sel = window.getSelection();
      let range = targetRange ?? null;

      if (
        !range &&
        sel &&
        sel.rangeCount > 0 &&
        root.contains(sel.getRangeAt(0).commonAncestorContainer)
      ) {
        range = sel.getRangeAt(0);
      } else if (
        !range &&
        savedRangeRef.current &&
        root.contains(savedRangeRef.current.commonAncestorContainer)
      ) {
        range = savedRangeRef.current.cloneRange();
      }

      if (range && root.contains(range.commonAncestorContainer)) {
        const insidePill = (range.commonAncestorContainer as HTMLElement).closest?.(
          '[data-token-key]',
        );
        if (insidePill && insidePill.parentNode) {
          const afterExisting = document.createRange();
          afterExisting.setStartAfter(insidePill);
          afterExisting.collapse(true);
          range = afterExisting;
        }
        range.deleteContents();
        range.insertNode(pill);
        const after = document.createRange();
        after.setStartAfter(pill);
        after.collapse(true);
        sel?.removeAllRanges();
        sel?.addRange(after);
        savedRangeRef.current = after.cloneRange();
      } else {
        root.appendChild(pill);
        const after = document.createRange();
        after.setStartAfter(pill);
        after.collapse(true);
        sel?.removeAllRanges();
        sel?.addRange(after);
        savedRangeRef.current = after.cloneRange();
      }

      emitDomChange();
    },
    [emitDomChange, getTokenMeta, onEditSmartPill],
  );

  useEffect(() => {
    if (!insertRef) return;
    insertRef.current = (key: string) => insertTokenAtRange(key);
    return () => {
      insertRef.current = null;
    };
  }, [insertRef, insertTokenAtRange]);

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.dataset.pillEdit === 'true') {
      event.preventDefault();
      event.stopPropagation();
      const pill = target.closest('[data-token-key]') as HTMLElement | null;
      const key = pill?.dataset.tokenKey;
      if (key && onEditSmartPill) {
        onEditSmartPill(key);
      }
      return;
    }

    if (target?.dataset.pillRemove === 'true') {
      event.preventDefault();
      event.stopPropagation();
      const pill = target.closest('[data-token-key]');
      if (pill && pill.parentNode) {
        pill.parentNode.removeChild(pill);
        emitDomChange();
        editorRef.current?.focus();
      }
      return;
    }
    saveSelection();
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    event.preventDefault();
    const plain = event.clipboardData.getData('text/plain');
    if (!plain) return;

    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    range.deleteContents();
    const textNode = document.createTextNode(plain);
    range.insertNode(textNode);
    range.setStartAfter(textNode);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
    savedRangeRef.current = range.cloneRange();
    emitDomChange();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Backspace' && event.key !== 'Delete') return;
    const root = editorRef.current;
    const sel = window.getSelection();
    if (!root || !sel || sel.rangeCount === 0 || !sel.isCollapsed) return;

    const range = sel.getRangeAt(0);
    const { startContainer, startOffset } = range;

    if (event.key === 'Backspace') {
      let prevNode: Node | null = null;
      if (startContainer === root && startOffset > 0) {
        prevNode = root.childNodes[startOffset - 1] ?? null;
      } else if (startContainer.nodeType === Node.TEXT_NODE && startOffset === 0) {
        prevNode = startContainer.previousSibling;
      }
      if (prevNode instanceof HTMLElement && prevNode.dataset.tokenKey) {
        event.preventDefault();
        prevNode.remove();
        emitDomChange();
        saveSelection();
      }
    } else if (event.key === 'Delete') {
      let nextNode: Node | null = null;
      if (startContainer === root && startOffset < root.childNodes.length) {
        nextNode = root.childNodes[startOffset] ?? null;
      } else if (
        startContainer.nodeType === Node.TEXT_NODE &&
        startOffset === (startContainer.textContent?.length ?? 0)
      ) {
        nextNode = startContainer.nextSibling;
      }
      if (nextNode instanceof HTMLElement && nextNode.dataset.tokenKey) {
        event.preventDefault();
        nextNode.remove();
        emitDomChange();
        saveSelection();
      }
    }
  };

  const handleMouseOver = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!onHoverPill) return;
    const target = event.target as HTMLElement | null;
    const pill = target?.closest?.('[data-token-key]') as HTMLElement | null;
    onHoverPill(pill?.dataset.tokenKey ?? null);
  };

  const handleDragStart = (event: React.DragEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    const pill = target?.closest?.('[data-token-key]') as HTMLElement | null;
    if (!pill || !pill.dataset.tokenKey) return;

    draggedPillRef.current = pill;
    event.dataTransfer.effectAllowed = 'copyMove';
    event.dataTransfer.setData('application/x-pn-pill-key', pill.dataset.tokenKey);
    event.dataTransfer.setData('application/x-pn-pill-source-editor', editorId);
    event.dataTransfer.setData('text/plain', pill.textContent ?? '');
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer.types.includes('application/x-pn-pill-key')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect =
      event.dataTransfer.types.includes('application/x-pn-pill-source-editor')
        ? 'move'
        : 'copy';
    setIsDragOver(true);

    const root = editorRef.current;
    const dropRange = getCaretRangeFromPoint(event.clientX, event.clientY);
    if (root && dropRange && root.contains(dropRange.commonAncestorContainer)) {
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(dropRange);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    const tokenKey = event.dataTransfer.getData('application/x-pn-pill-key');
    if (!tokenKey) return;

    event.preventDefault();
    event.stopPropagation();
    setIsDragOver(false);

    const sourceEditorId = event.dataTransfer.getData('application/x-pn-pill-source-editor');
    const dropRange = getCaretRangeFromPoint(event.clientX, event.clientY);

    if (sourceEditorId === editorId && draggedPillRef.current) {
      draggedPillRef.current.remove();
      draggedPillRef.current = null;
    }

    insertTokenAtRange(tokenKey, dropRange);
  };

  return (
    <div className="relative">
      {isEmpty && placeholder && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 px-3 py-2 text-xs leading-relaxed text-slate-400 dark:text-slate-500"
        >
          {placeholder}
        </div>
      )}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={ariaLabel}
        onInput={emitDomChange}
        onClick={handleClick}
        onKeyUp={saveSelection}
        onMouseUp={saveSelection}
        onFocus={saveSelection}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onMouseOver={handleMouseOver}
        onMouseLeave={() => onHoverPill?.(null)}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        onDragEnd={() => {
          draggedPillRef.current = null;
          setIsDragOver(false);
        }}
        className={`min-h-[68px] w-full whitespace-pre-wrap break-words rounded-md border px-3 py-2 text-xs leading-relaxed text-slate-900 caret-slate-900 transition-colors focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 selection:bg-teal-200 selection:text-slate-900 dark:text-slate-100 dark:caret-slate-100 dark:focus:border-teal-400 dark:focus:bg-slate-950 dark:selection:bg-teal-800 dark:selection:text-white ${
          isDragOver
            ? 'border-teal-500 bg-teal-50/40 ring-2 ring-teal-500/30 dark:border-teal-400 dark:bg-teal-950/40'
            : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-950'
        }`}
      />
    </div>
  );
}
