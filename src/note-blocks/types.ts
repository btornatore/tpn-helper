export type NoteProfileId =
  | 'adult_central'
  | 'adult_icu'
  | 'adult_peripheral'
  | 'soap_concise';

export type PillTier = 'raw' | 'smart';

export interface NoteProfileMeta {
  id: NoteProfileId;
  label: string;
  description: string;
}

export interface NoteTokenDefinition {
  key: string;
  label: string;
  category: string;
  example: string;
  tier?: PillTier;
  profiles?: NoteProfileId[];
}

export interface SmartPillDefinition {
  key: string;
  label: string;
  category: string;
  template: string;
  hideIfEmptyToken?: string;
  isBuiltIn: boolean;
  isCustomized?: boolean;
  profiles?: NoteProfileId[];
}

export interface NoteBlock {
  id: string;
  title: string;
  enabled: boolean;
  isBuiltIn: boolean;
  template: string;
  hideIfEmptyTokens?: string[];
  modeScope?: string[];
}

export interface NoteLayoutConfig {
  schemaVersion: number;
  separator: string;
  blocks: NoteBlock[];
}

export interface NoteStudioConfig {
  schemaVersion: number;
  profiles: Record<NoteProfileId, NoteLayoutConfig>;
  smartPills?: Record<string, SmartPillDefinition>;
}

export interface RenderedNoteSegment {
  blockId: string;
  pillKey?: string;
  text: string;
}
