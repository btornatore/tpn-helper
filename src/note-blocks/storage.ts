import type {
  NoteBlock,
  NoteLayoutConfig,
  NoteProfileId,
  NoteStudioConfig,
  SmartPillDefinition,
} from './types';

export const NOTE_BLOCKS_STORAGE_KEY = 'pn_note_blocks_v1';
export const NOTE_BLOCKS_SCHEMA_VERSION = 1;

export const NOTE_STUDIO_STORAGE_KEY = 'pn_note_studio_v2';
export const NOTE_STUDIO_SCHEMA_VERSION = 2;

export const NOTE_PROFILE_IDS: NoteProfileId[] = [
  'adult_central',
  'adult_icu',
  'adult_peripheral',
  'soap_concise',
];

const FORBIDDEN_PHI_KEYS = new Set([
  'patientname',
  'firstname',
  'lastname',
  'mrn',
  'dob',
  'dateofbirth',
  'roomnumber',
  'bednumber',
  'dateofservice',
  'ssn',
  'address',
  'phone',
  'email',
]);

export function findForbiddenPhiKeysInNoteStudio(value: unknown): string[] {
  const found: string[] = [];
  const visit = (node: unknown, path: string): void => {
    if (Array.isArray(node)) {
      node.forEach((item, index) => visit(item, `${path}[${index}]`));
      return;
    }
    if (node && typeof node === 'object') {
      for (const [key, val] of Object.entries(node as Record<string, unknown>)) {
        const nextPath = path ? `${path}.${key}` : key;
        if (FORBIDDEN_PHI_KEYS.has(key.toLowerCase())) {
          found.push(nextPath);
        }
        visit(val, nextPath);
      }
    }
  };
  visit(value, '');
  return found;
}

export function cloneNoteLayout(config: NoteLayoutConfig): NoteLayoutConfig {
  return {
    schemaVersion: config.schemaVersion,
    separator: config.separator,
    blocks: config.blocks.map((block) => ({
      ...block,
      hideIfEmptyTokens: block.hideIfEmptyTokens ? [...block.hideIfEmptyTokens] : undefined,
      modeScope: block.modeScope ? [...block.modeScope] : undefined,
    })),
  };
}

function sanitizeSmartPills(
  raw: unknown,
  defaultSmartPills?: Record<string, SmartPillDefinition>,
): Record<string, SmartPillDefinition> | undefined {
  const base: Record<string, SmartPillDefinition> = {};
  if (defaultSmartPills) {
    for (const [key, pill] of Object.entries(defaultSmartPills)) {
      base[key] = { ...pill, profiles: pill.profiles ? [...pill.profiles] : undefined };
    }
  }
  if (typeof raw !== 'object' || raw === null) {
    return Object.keys(base).length > 0 ? base : undefined;
  }
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof val !== 'object' || val === null) continue;
    const r = val as Record<string, unknown>;
    if (
      typeof r.key !== 'string' ||
      r.key.trim().length === 0 ||
      typeof r.label !== 'string' ||
      typeof r.category !== 'string' ||
      typeof r.template !== 'string' ||
      typeof r.isBuiltIn !== 'boolean'
    ) {
      continue;
    }
    const profiles = Array.isArray(r.profiles)
      ? (r.profiles.filter((p): p is NoteProfileId =>
          NOTE_PROFILE_IDS.includes(p as NoteProfileId),
        ) as NoteProfileId[])
      : undefined;
    base[key] = {
      key: r.key,
      label: r.label,
      category: r.category,
      template: r.template,
      isBuiltIn: r.isBuiltIn,
      ...(typeof r.isCustomized === 'boolean' ? { isCustomized: r.isCustomized } : {}),
      ...(typeof r.hideIfEmptyToken === 'string' && r.hideIfEmptyToken.length > 0
        ? { hideIfEmptyToken: r.hideIfEmptyToken }
        : {}),
      ...(profiles && profiles.length > 0 ? { profiles } : {}),
    };
  }
  return Object.keys(base).length > 0 ? base : undefined;
}

export function cloneNoteStudio(config: NoteStudioConfig): NoteStudioConfig {
  return {
    schemaVersion: config.schemaVersion,
    profiles: {
      adult_central: cloneNoteLayout(config.profiles.adult_central),
      adult_icu: cloneNoteLayout(config.profiles.adult_icu),
      adult_peripheral: cloneNoteLayout(config.profiles.adult_peripheral),
      soap_concise: cloneNoteLayout(config.profiles.soap_concise),
    },
    ...(config.smartPills
      ? { smartPills: sanitizeSmartPills(config.smartPills) }
      : {}),
  };
}

function sanitizeBlock(raw: unknown): NoteBlock | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const record = raw as Record<string, unknown>;

  const isBuiltIn =
    typeof record.isBuiltIn === 'boolean'
      ? record.isBuiltIn
      : typeof record.isCustom === 'boolean'
        ? !record.isCustom
        : null;

  if (
    typeof record.id !== 'string' ||
    record.id.trim().length === 0 ||
    typeof record.title !== 'string' ||
    typeof record.enabled !== 'boolean' ||
    isBuiltIn === null ||
    typeof record.template !== 'string'
  ) {
    return null;
  }

  const hideIfEmptyTokens = Array.isArray(record.hideIfEmptyTokens)
    ? record.hideIfEmptyTokens.filter(
        (item): item is string => typeof item === 'string' && item.length > 0,
      )
    : undefined;

  const modeScope = Array.isArray(record.modeScope)
    ? record.modeScope.filter(
        (item): item is string => typeof item === 'string' && item.length > 0,
      )
    : undefined;

  return {
    id: record.id,
    title: record.title,
    enabled: record.enabled,
    isBuiltIn,
    template: record.template,
    ...(hideIfEmptyTokens && hideIfEmptyTokens.length > 0 ? { hideIfEmptyTokens } : {}),
    ...(modeScope && modeScope.length > 0 ? { modeScope } : {}),
  };
}

export function validateNoteLayoutConfig(raw: unknown): NoteLayoutConfig | null {
  if (typeof raw !== 'object' || raw === null) return null;
  if (findForbiddenPhiKeysInNoteStudio(raw).length > 0) return null;

  const record = raw as Record<string, unknown>;

  if (
    typeof record.schemaVersion !== 'number' ||
    !Number.isFinite(record.schemaVersion) ||
    !Array.isArray(record.blocks)
  ) {
    return null;
  }

  const blocks: NoteBlock[] = [];
  for (const item of record.blocks) {
    const sanitized = sanitizeBlock(item);
    if (!sanitized) return null;
    blocks.push(sanitized);
  }

  if (blocks.length === 0) return null;

  return {
    schemaVersion: NOTE_BLOCKS_SCHEMA_VERSION,
    separator: typeof record.separator === 'string' ? record.separator : '\n\n',
    blocks,
  };
}

const TOKEN_KEY_EXTRACT_REGEX = /\{\{[\s\u00A0]*([a-zA-Z0-9_]+)[\s\u00A0]*\}\}/g;
const ANY_PLACEHOLDER_REGEX = /\{\{[^}]*\}\}/g;

const BUILTIN_KNOWN_TOKEN_KEYS = new Set<string>([
  // Tier 1 Raw: Patient & Access
  'cohort',
  'dosing_weight_kg',
  'dosing_weight_basis',
  'bmi',
  'route',
  'concomitant_kcal',
  'concomitant_volume_ml',
  'concomitant_summary',
  // Tier 1 Raw: PN Regimen & Rates
  'regimen_label',
  'modality',
  'total_volume_ml',
  'infusion_hours',
  'bag_rate_ml_hr',
  'cycling_protocol',
  'peak_rate_ml_hr',
  'peak_gir_mg_kg_min',
  'ile_separate_volume_ml',
  'ile_separate_rate_ml_hr',
  'ile_separate_containers',
  // Tier 1 Raw: Macros & Energy
  'total_kcal',
  'total_kcal_kg',
  'pn_kcal',
  'amino_acids_g',
  'aa_g_kg',
  'dextrose_hydrous_g',
  'dextrose_anhydrous_g',
  'gir_mg_kg_min',
  'lipid_g',
  'lipid_g_kg',
  'osmolarity_mosm_l',
  // Tier 1 Raw: Electrolytes & Additives
  'electrolytes_summary',
  'acid_base_summary',
  'additives_summary',
  'insulin_guidance',
  // Tier 1 Raw: Safety & Monitoring
  'alerts_summary',
  'ca_phos_status',
  'tna_status',
  'efad_status',
  'header_statement',
  'indication_prefix',
  'monitoring_statement',
  'filter_hang_time_footer',
  'pharmacy_disclaimer',
  // Tier 2 Smart Pills
  'pn_bag_schedule',
  'cyclic_ramp_phrase',
  'separate_ile_phrase',
  'macro_delivery_phrase',
  'concomitant_drips_phrase',
  'dex_anhydrous_phrase',
]);

function hasInvalidTokensInBuiltInBlocks(
  layout: NoteLayoutConfig,
  smartPills?: Record<string, SmartPillDefinition>,
  knownTokenKeys: Set<string> = BUILTIN_KNOWN_TOKEN_KEYS,
): boolean {
  for (const block of layout.blocks) {
    if (!block.isBuiltIn) continue;
    const placeholders = block.template.match(ANY_PLACEHOLDER_REGEX);
    if (!placeholders) continue;

    for (const rawPlaceholder of placeholders) {
      TOKEN_KEY_EXTRACT_REGEX.lastIndex = 0;
      const match = TOKEN_KEY_EXTRACT_REGEX.exec(rawPlaceholder);
      if (!match || !match[1]) return true;
      const key = match[1];
      if (!knownTokenKeys.has(key) && !(smartPills && key in smartPills)) {
        return true;
      }
    }
  }
  return false;
}

function healProfileLayout(
  candidate: NoteLayoutConfig,
  fallback: NoteLayoutConfig,
  smartPills?: Record<string, SmartPillDefinition>,
  knownTokenKeys?: Set<string>,
): NoteLayoutConfig {
  if (!hasInvalidTokensInBuiltInBlocks(candidate, smartPills, knownTokenKeys)) {
    return candidate;
  }
  const healed = cloneNoteLayout(fallback);
  const customBlocks = candidate.blocks.filter((b) => !b.isBuiltIn);
  if (customBlocks.length > 0) {
    healed.blocks.push(...customBlocks.map((b) => ({ ...b })));
  }
  return healed;
}

export function validateNoteStudioConfig(
  raw: unknown,
  defaultStudio: NoteStudioConfig,
  knownTokenKeys?: Set<string>,
): NoteStudioConfig | null {
  if (typeof raw !== 'object' || raw === null) return null;
  if (findForbiddenPhiKeysInNoteStudio(raw).length > 0) return null;

  const record = raw as Record<string, unknown>;

  if (
    typeof record.schemaVersion !== 'number' ||
    !Number.isFinite(record.schemaVersion) ||
    typeof record.profiles !== 'object' ||
    record.profiles === null
  ) {
    return null;
  }

  const smartPills = sanitizeSmartPills(record.smartPills, defaultStudio.smartPills);
  const rawProfiles = record.profiles as Record<string, unknown>;
  const profiles = {} as Record<NoteProfileId, NoteLayoutConfig>;
  let validProfileCount = 0;

  for (const profileId of NOTE_PROFILE_IDS) {
    const validated = validateNoteLayoutConfig(rawProfiles[profileId]);
    if (validated) {
      profiles[profileId] = healProfileLayout(
        validated,
        defaultStudio.profiles[profileId],
        smartPills,
        knownTokenKeys,
      );
      validProfileCount += 1;
    } else {
      profiles[profileId] = cloneNoteLayout(defaultStudio.profiles[profileId]);
    }
  }

  if (validProfileCount === 0) return null;

  return {
    schemaVersion: NOTE_STUDIO_SCHEMA_VERSION,
    profiles,
    ...(smartPills ? { smartPills } : {}),
  };
}

function migrateV1LayoutToStudio(
  v1Layout: NoteLayoutConfig,
  defaultStudio: NoteStudioConfig,
  knownTokenKeys?: Set<string>,
): NoteStudioConfig {
  const migrated = cloneNoteStudio(defaultStudio);
  migrated.profiles.adult_central = healProfileLayout(
    cloneNoteLayout(v1Layout),
    defaultStudio.profiles.adult_central,
    migrated.smartPills,
    knownTokenKeys,
  );

  const customBlocks = v1Layout.blocks.filter((b) => !b.isBuiltIn);
  if (customBlocks.length > 0) {
    for (const profileId of NOTE_PROFILE_IDS) {
      if (profileId === 'adult_central') continue;
      const existingIds = new Set(migrated.profiles[profileId].blocks.map((b) => b.id));
      for (const custom of customBlocks) {
        if (!existingIds.has(custom.id)) {
          migrated.profiles[profileId].blocks.push({ ...custom });
        }
      }
    }
  }

  return migrated;
}

export function loadNoteLayout(
  defaultConfig: NoteLayoutConfig,
  storageKey = NOTE_BLOCKS_STORAGE_KEY,
): NoteLayoutConfig {
  const fallback = cloneNoteLayout(defaultConfig);

  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    return validateNoteLayoutConfig(parsed) ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveNoteLayout(
  config: NoteLayoutConfig,
  storageKey = NOTE_BLOCKS_STORAGE_KEY,
): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }

  try {
    window.localStorage.setItem(storageKey, JSON.stringify(config));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function exportNoteLayoutJson(config: NoteLayoutConfig): string {
  return JSON.stringify(config, null, 2);
}

export function parseImportedNoteLayoutJson(raw: string): NoteLayoutConfig | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return validateNoteLayoutConfig(parsed);
  } catch {
    return null;
  }
}

export function loadNoteStudio(
  defaultStudio: NoteStudioConfig,
  studioKey = NOTE_STUDIO_STORAGE_KEY,
  legacyV1Key = NOTE_BLOCKS_STORAGE_KEY,
  knownTokenKeys?: Set<string>,
): NoteStudioConfig {
  const fallback = cloneNoteStudio(defaultStudio);

  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }

  try {
    const rawV2 = window.localStorage.getItem(studioKey);
    if (rawV2) {
      const parsedV2: unknown = JSON.parse(rawV2);
      const validatedV2 = validateNoteStudioConfig(parsedV2, defaultStudio, knownTokenKeys);
      if (validatedV2) return validatedV2;
    }

    const rawV1 = window.localStorage.getItem(legacyV1Key);
    if (rawV1) {
      const parsedV1: unknown = JSON.parse(rawV1);
      const validatedV1 = validateNoteLayoutConfig(parsedV1);
      if (validatedV1) {
        return migrateV1LayoutToStudio(validatedV1, defaultStudio, knownTokenKeys);
      }
    }

    return fallback;
  } catch {
    return fallback;
  }
}

export function saveNoteStudio(
  config: NoteStudioConfig,
  studioKey = NOTE_STUDIO_STORAGE_KEY,
): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }

  try {
    window.localStorage.setItem(studioKey, JSON.stringify(config));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function exportNoteStudioJson(config: NoteStudioConfig): string {
  return JSON.stringify(config, null, 2);
}

export function parseImportedNoteStudioJson(
  raw: string,
  defaultStudio: NoteStudioConfig,
  knownTokenKeys?: Set<string>,
): NoteStudioConfig | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    const asV2 = validateNoteStudioConfig(parsed, defaultStudio, knownTokenKeys);
    if (asV2) return asV2;

    const asV1 = validateNoteLayoutConfig(parsed);
    if (asV1) return migrateV1LayoutToStudio(asV1, defaultStudio, knownTokenKeys);

    return null;
  } catch {
    return null;
  }
}
