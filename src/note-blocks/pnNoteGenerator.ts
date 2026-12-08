import type { PnCalculationBundle } from '../hooks/usePnCalculation';
import type { NoteTemplateStatements } from '../types/preferences';
import {
  buildPnNoteTokens,
  DEFAULT_PN_NOTE_STUDIO,
  RAW_TOKEN_KEYS,
  resolveActiveNoteProfile,
} from './pnRegistry';
import { renderNoteBlocks, renderNoteBlocksStructured } from './renderer';
import type {
  NoteLayoutConfig,
  NoteProfileId,
  NoteStudioConfig,
  RenderedNoteSegment,
  SmartPillDefinition,
} from './types';

function isNoteStudioConfig(
  value: NoteLayoutConfig | NoteStudioConfig,
): value is NoteStudioConfig {
  return 'profiles' in value;
}

export function generatePnProgressNoteStructured(
  calc: PnCalculationBundle,
  templates: NoteTemplateStatements,
  layoutOrStudio?: NoteLayoutConfig | NoteStudioConfig,
  profileId?: NoteProfileId,
  overrideSmartPills?: Record<string, SmartPillDefinition>,
): RenderedNoteSegment[] {
  const tokens = buildPnNoteTokens(calc, templates);
  const resolvedProfile = profileId ?? resolveActiveNoteProfile(calc.effectiveContext);

  let activeLayout: NoteLayoutConfig;
  let smartPills = overrideSmartPills;

  if (!layoutOrStudio) {
    activeLayout = DEFAULT_PN_NOTE_STUDIO.profiles[resolvedProfile];
    smartPills = smartPills ?? DEFAULT_PN_NOTE_STUDIO.smartPills;
  } else if (isNoteStudioConfig(layoutOrStudio)) {
    activeLayout = layoutOrStudio.profiles[resolvedProfile];
    smartPills = smartPills ?? layoutOrStudio.smartPills;
  } else {
    activeLayout = layoutOrStudio;
  }

  return renderNoteBlocksStructured(
    activeLayout,
    tokens,
    undefined,
    smartPills,
    RAW_TOKEN_KEYS,
  );
}

export function generatePnProgressNote(
  calc: PnCalculationBundle,
  templates: NoteTemplateStatements,
  layoutOrStudio?: NoteLayoutConfig | NoteStudioConfig,
  profileId?: NoteProfileId,
): string {
  const tokens = buildPnNoteTokens(calc, templates);
  const resolvedProfile = profileId ?? resolveActiveNoteProfile(calc.effectiveContext);

  let activeLayout: NoteLayoutConfig;
  let smartPills: Record<string, SmartPillDefinition> | undefined;

  if (!layoutOrStudio) {
    activeLayout = DEFAULT_PN_NOTE_STUDIO.profiles[resolvedProfile];
    smartPills = DEFAULT_PN_NOTE_STUDIO.smartPills;
  } else if (isNoteStudioConfig(layoutOrStudio)) {
    activeLayout = layoutOrStudio.profiles[resolvedProfile];
    smartPills = layoutOrStudio.smartPills;
  } else {
    activeLayout = layoutOrStudio;
  }

  return renderNoteBlocks(
    activeLayout,
    tokens,
    undefined,
    smartPills,
    RAW_TOKEN_KEYS,
  );
}
