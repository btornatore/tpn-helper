import { parseTemplateToSegments } from './pillSerializer';
import type {
  NoteBlock,
  NoteLayoutConfig,
  RenderedNoteSegment,
  SmartPillDefinition,
} from './types';

const TOKEN_REGEX = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

export function resolveSmartPillValue(
  pill: SmartPillDefinition,
  rawTokens: Record<string, string>,
  rawTokenKeys?: Set<string>,
): string {
  if (pill.hideIfEmptyToken) {
    const guardVal = rawTokens[pill.hideIfEmptyToken];
    if (typeof guardVal !== 'string' || guardVal.trim() === '') {
      return '';
    }
  }

  return pill.template.replace(TOKEN_REGEX, (_match, key: string) => {
    if (rawTokenKeys && !rawTokenKeys.has(key)) {
      return '';
    }
    return rawTokens[key] ?? '';
  });
}

export function expandSmartPills(
  rawTokens: Record<string, string>,
  smartPills?: Record<string, SmartPillDefinition>,
  rawTokenKeys?: Set<string>,
): Record<string, string> {
  if (!smartPills) return { ...rawTokens };
  const expanded: Record<string, string> = { ...rawTokens };

  for (const [key, pill] of Object.entries(smartPills)) {
    if (!pill.isBuiltIn || pill.isCustomized || expanded[key] === undefined) {
      expanded[key] = resolveSmartPillValue(pill, rawTokens, rawTokenKeys);
    }
  }

  return expanded;
}

function isBlockInScope(block: NoteBlock, activeMode?: string): boolean {
  if (!block.enabled) return false;
  if (!block.modeScope || block.modeScope.length === 0 || !activeMode) {
    return true;
  }
  return block.modeScope.includes(activeMode);
}

function shouldHideForEmptyTokens(
  block: NoteBlock,
  tokenValues: Record<string, string>,
): boolean {
  if (!block.hideIfEmptyTokens || block.hideIfEmptyTokens.length === 0) {
    return false;
  }
  return block.hideIfEmptyTokens.every((key) => {
    const val = tokenValues[key];
    return typeof val !== 'string' || val.trim() === '';
  });
}

function renderTemplateStructured(
  blockId: string,
  template: string,
  tokenValues: Record<string, string>,
): RenderedNoteSegment[] {
  const rawLines = template
    .replace(/\r\n/g, '\n')
    .replace(/\{\{[\s\u00A0]*([a-zA-Z0-9_]+)[\s\u00A0]*\}\}/g, '{{$1}}')
    .split('\n');
  const linesSegments: RenderedNoteSegment[][] = [];

  for (const rawLine of rawLines) {
    const parsed = parseTemplateToSegments(rawLine);
    let hadToken = false;
    let hadNonEmptyToken = false;
    const lineSegs: RenderedNoteSegment[] = [];

    for (const seg of parsed) {
      if (seg.type === 'token') {
        hadToken = true;
        const val = tokenValues[seg.key] ?? '';
        if (val.trim().length > 0) {
          hadNonEmptyToken = true;
          lineSegs.push({ blockId, pillKey: seg.key, text: val });
        }
      } else if (seg.value.length > 0) {
        lineSegs.push({ blockId, text: seg.value });
      }
    }

    // Trim trailing whitespace on the line
    while (lineSegs.length > 0) {
      const last = lineSegs[lineSegs.length - 1];
      if (!last || last.pillKey) break;
      const trimmed = last.text.replace(/[ \t]+$/g, '');
      if (trimmed.length === 0) {
        lineSegs.pop();
      } else {
        last.text = trimmed;
        break;
      }
    }

    const lineText = lineSegs.map((s) => s.text).join('');
    if (hadToken && (!hadNonEmptyToken || lineText.trim() === '')) {
      continue;
    }

    linesSegments.push(lineSegs);
  }

  // Trim leading/trailing empty lines within block
  while (linesSegments.length > 0 && (linesSegments[0]?.length ?? 0) === 0) {
    linesSegments.shift();
  }
  while (
    linesSegments.length > 0 &&
    (linesSegments[linesSegments.length - 1]?.length ?? 0) === 0
  ) {
    linesSegments.pop();
  }

  if (linesSegments.length === 0) return [];

  const result: RenderedNoteSegment[] = [];
  let consecutiveEmpty = 0;

  for (const lineSegs of linesSegments) {
    if (lineSegs.length === 0) {
      consecutiveEmpty += 1;
      if (consecutiveEmpty > 1) continue;
    } else {
      consecutiveEmpty = 0;
    }

    if (result.length > 0) {
      result.push({ blockId, text: '\n' });
    }
    result.push(...lineSegs);
  }

  return result;
}

export function renderNoteBlocksStructured(
  config: NoteLayoutConfig,
  tokenValues: Record<string, string>,
  activeMode?: string,
  smartPills?: Record<string, SmartPillDefinition>,
  rawTokenKeys?: Set<string>,
): RenderedNoteSegment[] {
  const expandedTokens = expandSmartPills(tokenValues, smartPills, rawTokenKeys);
  const separator = typeof config.separator === 'string' ? config.separator : '\n';
  const allSegments: RenderedNoteSegment[] = [];
  let hasBlocks = false;

  for (const block of config.blocks) {
    if (!isBlockInScope(block, activeMode)) continue;
    if (shouldHideForEmptyTokens(block, expandedTokens)) continue;

    const blockSegments = renderTemplateStructured(
      block.id,
      block.template,
      expandedTokens,
    );
    const blockText = blockSegments.map((s) => s.text).join('');
    if (blockText.trim() === '') continue;

    if (hasBlocks && separator.length > 0) {
      allSegments.push({ blockId: block.id, text: separator });
    }
    allSegments.push(...blockSegments);
    hasBlocks = true;
  }

  return allSegments;
}

export function joinRenderedSegments(segments: RenderedNoteSegment[]): string {
  return segments
    .map((s) => s.text)
    .join('')
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+|\n+$/g, '');
}

export function renderNoteBlocks(
  config: NoteLayoutConfig,
  tokenValues: Record<string, string>,
  activeMode?: string,
  smartPills?: Record<string, SmartPillDefinition>,
  rawTokenKeys?: Set<string>,
): string {
  return joinRenderedSegments(
    renderNoteBlocksStructured(config, tokenValues, activeMode, smartPills, rawTokenKeys),
  );
}
