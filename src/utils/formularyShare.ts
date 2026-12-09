import { COMPOUNDING_BASE_STOCKS } from '../data/baseStocksCatalog';
import { ILE_CATALOG } from '../data/ileCatalog';
import { MCB_2_CHAMBER_CATALOG, MCB_3_CHAMBER_CATALOG } from '../data/mcbCatalog';
import { TRACE_ELEMENT_CATALOG } from '../data/micronutrientCatalog';
import type { IbwFormula } from '../types/pn';
import type {
  InstitutionalFormularyProfile,
  NoteTemplateStatements,
} from '../types/preferences';

export const FORMULARY_HASH_PREFIX = '#formulary=' as const;

export const VALID_MCB_IDS: readonly string[] = [
  ...MCB_2_CHAMBER_CATALOG.map((p) => p.id),
  ...MCB_3_CHAMBER_CATALOG.map((p) => p.id),
];

export const VALID_ILE_IDS: readonly string[] = ILE_CATALOG.map((p) => p.id);

export const VALID_ADULT_ILE_IDS: readonly string[] = ILE_CATALOG.filter(
  (p) => p.id !== 'omegaven-10',
).map((p) => p.id);

export const VALID_ADULT_AA_IDS: readonly string[] = COMPOUNDING_BASE_STOCKS.filter(
  (s) => s.category === 'amino_acid_adult',
).map((s) => s.id);

export const VALID_DEXTROSE_IDS = ['dextrose-70', 'dextrose-50'] as const;
export const VALID_KPHOS_IDS = ['kphos-3mmol-4.4k', 'kphos-3mmol-4.7k'] as const;
export const VALID_ADULT_MVI_IDS = [
  'infuvite-adult',
  'mvi-adult',
  'mvi-12-no-vit-k',
] as const;
export const VALID_TRACE_IDS = ['tralement'] as const;
export const VALID_TRACE_CATALOG_IDS: readonly string[] = TRACE_ELEMENT_CATALOG.map((t) => t.id);
export const VALID_IBW_FORMULAS: readonly IbwFormula[] = [
  'hamwi_metric',
  'hamwi_us_lb',
  'devine',
];

const VALID_MCB_SET = new Set<string>(VALID_MCB_IDS);
const VALID_ILE_SET = new Set<string>(VALID_ILE_IDS);
const VALID_ADULT_ILE_SET = new Set<string>(VALID_ADULT_ILE_IDS);
const VALID_ADULT_AA_SET = new Set<string>(VALID_ADULT_AA_IDS);
const VALID_DEXTROSE_SET = new Set<string>(VALID_DEXTROSE_IDS);
const VALID_KPHOS_SET = new Set<string>(VALID_KPHOS_IDS);
const VALID_ADULT_MVI_SET = new Set<string>(VALID_ADULT_MVI_IDS);
const VALID_TRACE_SET = new Set<string>(VALID_TRACE_IDS);
const VALID_TRACE_CATALOG_SET = new Set<string>(VALID_TRACE_CATALOG_IDS);
const VALID_IBW_SET = new Set<string>(VALID_IBW_FORMULAS);

/**
 * Safely migrates legacy single-string or array trace-element selections
 * from localStorage or older formulary profiles without crashing.
 */
export function migrateTraceElementSelection(raw: unknown): string[] {
  const candidates =
    typeof raw === 'string'
      ? [raw]
      : Array.isArray(raw)
        ? raw
        : [];
  const seen = new Set<string>();
  const valid: string[] = [];
  for (const entry of candidates) {
    if (typeof entry !== 'string') continue;
    const trimmed = entry.trim();
    if (!trimmed || trimmed === 'none' || seen.has(trimmed)) continue;
    if (VALID_TRACE_CATALOG_SET.has(trimmed)) {
      seen.add(trimmed);
      valid.push(trimmed);
    }
  }
  return valid;
}

const ALLOWED_TOP_LEVEL_KEYS = new Set<string>([
  'schemaVersion',
  'profileName',
  'enabledMcbIds',
  'enabledIleIds',
  'defaultAdultAaStockId',
  'defaultDextroseStockId',
  'potassiumPhosphateStockId',
  'defaultAdultMviId',
  'defaultTraceId',
  'defaultTraceIds',
  'ibwFormula',
  'noteTemplateStatements',
]);

const ALLOWED_NOTE_TEMPLATE_KEYS = new Set<string>([
  'headerStatement',
  'indicationPrefix',
  'monitoringStatement',
  'filterAndHangTimeFooter',
  'pharmacyVerificationDisclaimer',
]);

export const FORBIDDEN_PHI_KEY_PATTERN =
  /^(patient|patient[_-]?name|first[_-]?name|last[_-]?name|full[_-]?name|mrn|medical[_-]?record|dob|date[_-]?of[_-]?birth|birth[_-]?date|ssn|room|room[_-]?number|bed|dos|date[_-]?of[_-]?service|admit[_-]?date|account[_-]?number|phone|email|address)$/i;

export type FormularyValidationResult =
  | { ok: true; profile: InstitutionalFormularyProfile }
  | { ok: false; error: string };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Recursively inspects any parsed JSON value for forbidden PHI key names.
 * Explicitly exempts the allowlisted `profileName` key.
 */
export function findForbiddenPhiKeys(value: unknown, path = ''): string[] {
  const hits: string[] = [];

  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      hits.push(...findForbiddenPhiKeys(item, `${path}[${index}]`));
    });
    return hits;
  }

  if (!isPlainObject(value)) {
    return hits;
  }

  for (const [key, nested] of Object.entries(value)) {
    const currentPath = path ? `${path}.${key}` : key;
    if (key !== 'profileName' && FORBIDDEN_PHI_KEY_PATTERN.test(key)) {
      hits.push(currentPath);
    }
    hits.push(...findForbiddenPhiKeys(nested, currentPath));
  }

  return hits;
}

function validateTemplateField(
  obj: Record<string, unknown>,
  key: keyof NoteTemplateStatements,
): { ok: true; value: string } | { ok: false; error: string } {
  const raw = obj[key];
  if (typeof raw !== 'string') {
    return { ok: false, error: `noteTemplateStatements.${key} must be a string.` };
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: `noteTemplateStatements.${key} cannot be empty.` };
  }
  if (trimmed.length > 500) {
    return {
      ok: false,
      error: `noteTemplateStatements.${key} exceeds the 500-character limit.`,
    };
  }
  return { ok: true, value: trimmed };
}

export function validateAndNormalizeFormularyProfile(
  raw: unknown,
): FormularyValidationResult {
  const phiHits = findForbiddenPhiKeys(raw);
  if (phiHits.length > 0) {
    return {
      ok: false,
      error: `Zero-PHI policy violation: forbidden patient-identifier key(s) detected (${phiHits.join(', ')}).`,
    };
  }

  if (!isPlainObject(raw)) {
    return { ok: false, error: 'Formulary profile must be a JSON object.' };
  }

  for (const key of Object.keys(raw)) {
    if (!ALLOWED_TOP_LEVEL_KEYS.has(key)) {
      return {
        ok: false,
        error: `Unsupported formulary key "${key}" rejected by strict zero-PHI schema.`,
      };
    }
  }

  if (raw.schemaVersion !== 1) {
    return {
      ok: false,
      error: `Unsupported formulary schemaVersion (${String(raw.schemaVersion)}). Expected 1.`,
    };
  }

  if (typeof raw.profileName !== 'string') {
    return { ok: false, error: 'profileName must be a non-empty string.' };
  }
  const profileName = raw.profileName.trim();
  if (profileName.length === 0 || profileName.length > 80) {
    return {
      ok: false,
      error: 'profileName must be between 1 and 80 characters.',
    };
  }

  if (!Array.isArray(raw.enabledMcbIds)) {
    return { ok: false, error: 'enabledMcbIds must be an array of US MCB product IDs.' };
  }
  const normalizedMcbs: string[] = [];
  const seenMcbs = new Set<string>();
  for (const id of raw.enabledMcbIds) {
    if (typeof id !== 'string' || !VALID_MCB_SET.has(id)) {
      return {
        ok: false,
        error: `Invalid or non-US MCB product ID in enabledMcbIds: "${String(id)}".`,
      };
    }
    if (!seenMcbs.has(id)) {
      seenMcbs.add(id);
      normalizedMcbs.push(id);
    }
  }
  if (normalizedMcbs.length === 0) {
    return { ok: false, error: 'At least 1 US MCB-PN product must remain enabled.' };
  }

  if (!Array.isArray(raw.enabledIleIds)) {
    return { ok: false, error: 'enabledIleIds must be an array of US ILE product IDs.' };
  }
  const normalizedIles: string[] = [];
  const seenIles = new Set<string>();
  for (const id of raw.enabledIleIds) {
    if (typeof id !== 'string' || !VALID_ILE_SET.has(id)) {
      return {
        ok: false,
        error: `Invalid or non-US ILE product ID in enabledIleIds: "${String(id)}".`,
      };
    }
    if (!seenIles.has(id)) {
      seenIles.add(id);
      normalizedIles.push(id);
    }
  }
  const hasAdultIle = normalizedIles.some((id) => VALID_ADULT_ILE_SET.has(id));
  if (!hasAdultIle) {
    return {
      ok: false,
      error: 'At least 1 adult-eligible US ILE product must remain enabled.',
    };
  }

  if (
    typeof raw.defaultAdultAaStockId !== 'string' ||
    !VALID_ADULT_AA_SET.has(raw.defaultAdultAaStockId)
  ) {
    return {
      ok: false,
      error: `Invalid defaultAdultAaStockId: "${String(raw.defaultAdultAaStockId)}".`,
    };
  }

  if (
    typeof raw.defaultDextroseStockId !== 'string' ||
    !VALID_DEXTROSE_SET.has(raw.defaultDextroseStockId)
  ) {
    return {
      ok: false,
      error: `Invalid defaultDextroseStockId: "${String(raw.defaultDextroseStockId)}".`,
    };
  }

  if (
    typeof raw.potassiumPhosphateStockId !== 'string' ||
    !VALID_KPHOS_SET.has(raw.potassiumPhosphateStockId)
  ) {
    return {
      ok: false,
      error: `Invalid potassiumPhosphateStockId: "${String(raw.potassiumPhosphateStockId)}".`,
    };
  }

  if (
    typeof raw.defaultAdultMviId !== 'string' ||
    !VALID_ADULT_MVI_SET.has(raw.defaultAdultMviId)
  ) {
    return {
      ok: false,
      error: `Invalid defaultAdultMviId: "${String(raw.defaultAdultMviId)}".`,
    };
  }

  if (
    typeof raw.defaultTraceId !== 'string' ||
    !VALID_TRACE_SET.has(raw.defaultTraceId)
  ) {
    return {
      ok: false,
      error: `Invalid defaultTraceId: "${String(raw.defaultTraceId)}".`,
    };
  }

  if (typeof raw.ibwFormula !== 'string' || !VALID_IBW_SET.has(raw.ibwFormula)) {
    return {
      ok: false,
      error: `Invalid ibwFormula: "${String(raw.ibwFormula)}".`,
    };
  }

  if (!isPlainObject(raw.noteTemplateStatements)) {
    return { ok: false, error: 'noteTemplateStatements must be an object.' };
  }

  for (const key of Object.keys(raw.noteTemplateStatements)) {
    if (!ALLOWED_NOTE_TEMPLATE_KEYS.has(key)) {
      return {
        ok: false,
        error: `Unsupported noteTemplateStatements key "${key}" rejected by zero-PHI schema.`,
      };
    }
  }

  const headerStatement = validateTemplateField(raw.noteTemplateStatements, 'headerStatement');
  if (!headerStatement.ok) return headerStatement;
  const indicationPrefix = validateTemplateField(raw.noteTemplateStatements, 'indicationPrefix');
  if (!indicationPrefix.ok) return indicationPrefix;
  const monitoringStatement = validateTemplateField(
    raw.noteTemplateStatements,
    'monitoringStatement',
  );
  if (!monitoringStatement.ok) return monitoringStatement;
  const filterAndHangTimeFooter = validateTemplateField(
    raw.noteTemplateStatements,
    'filterAndHangTimeFooter',
  );
  if (!filterAndHangTimeFooter.ok) return filterAndHangTimeFooter;
  const pharmacyVerificationDisclaimer = validateTemplateField(
    raw.noteTemplateStatements,
    'pharmacyVerificationDisclaimer',
  );
  if (!pharmacyVerificationDisclaimer.ok) return pharmacyVerificationDisclaimer;

  const normalizedTraceIds =
    raw.defaultTraceIds !== undefined
      ? migrateTraceElementSelection(raw.defaultTraceIds)
      : undefined;

  return {
    ok: true,
    profile: {
      schemaVersion: 1,
      profileName,
      enabledMcbIds: normalizedMcbs,
      enabledIleIds: normalizedIles,
      defaultAdultAaStockId: raw.defaultAdultAaStockId,
      defaultDextroseStockId: raw.defaultDextroseStockId,
      potassiumPhosphateStockId:
        raw.potassiumPhosphateStockId as InstitutionalFormularyProfile['potassiumPhosphateStockId'],
      defaultAdultMviId:
        raw.defaultAdultMviId as InstitutionalFormularyProfile['defaultAdultMviId'],
      defaultTraceId: raw.defaultTraceId as InstitutionalFormularyProfile['defaultTraceId'],
      ...(normalizedTraceIds !== undefined ? { defaultTraceIds: normalizedTraceIds } : {}),
      ibwFormula: raw.ibwFormula as IbwFormula,
      noteTemplateStatements: {
        headerStatement: headerStatement.value,
        indicationPrefix: indicationPrefix.value,
        monitoringStatement: monitoringStatement.value,
        filterAndHangTimeFooter: filterAndHangTimeFooter.value,
        pharmacyVerificationDisclaimer: pharmacyVerificationDisclaimer.value,
      },
    },
  };
}

export function exportFormularyToJson(profile: InstitutionalFormularyProfile): string {
  const validated = validateAndNormalizeFormularyProfile(profile);
  if (!validated.ok) {
    throw new Error(validated.error);
  }
  return JSON.stringify(validated.profile, null, 2);
}

export function importFormularyFromJson(jsonText: string): FormularyValidationResult {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    return validateAndNormalizeFormularyProfile(parsed);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid JSON syntax';
    return { ok: false, error: `Failed to parse formulary JSON: ${msg}` };
  }
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(base64Url: string): Uint8Array {
  const padded = base64Url
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(base64Url.length + ((4 - (base64Url.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeFormularyToHash(profile: InstitutionalFormularyProfile): string {
  const validated = validateAndNormalizeFormularyProfile(profile);
  if (!validated.ok) {
    throw new Error(validated.error);
  }
  const json = JSON.stringify(validated.profile);
  const bytes = new TextEncoder().encode(json);
  return `${FORMULARY_HASH_PREFIX}${bytesToBase64Url(bytes)}`;
}

export function buildFormularyShareUrl(
  profile: InstitutionalFormularyProfile,
  baseHref: string,
): string {
  const hashIndex = baseHref.indexOf('#');
  const cleanBase = hashIndex >= 0 ? baseHref.slice(0, hashIndex) : baseHref;
  return `${cleanBase}${encodeFormularyToHash(profile)}`;
}

export function decodeFormularyFromHash(hashOrUrl: string): FormularyValidationResult {
  const trimmed = hashOrUrl.trim();
  const markerIndex = trimmed.indexOf('formulary=');
  if (markerIndex < 0) {
    return {
      ok: false,
      error: 'No "#formulary=" payload found in share link.',
    };
  }

  const encoded = trimmed.slice(markerIndex + 'formulary='.length).split(/[&#\s]/)[0] ?? '';
  if (!encoded) {
    return {
      ok: false,
      error: 'Formulary share link payload is empty.',
    };
  }

  try {
    const bytes = base64UrlToBytes(encoded);
    const jsonText = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return importFormularyFromJson(jsonText);
  } catch {
    return {
      ok: false,
      error: 'Invalid or corrupted base64url "#formulary=" link payload.',
    };
  }
}
