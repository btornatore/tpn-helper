import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_FORMULARY_PROFILE } from '../src/hooks/useLocalStoragePreferences';
import {
  ALL_KNOWN_PN_TOKEN_KEYS,
  buildPnNoteTokens,
  cloneNoteStudio,
  DEFAULT_PN_NOTE_STUDIO,
  DEFAULT_SMART_PILLS,
  expandSmartPills,
  exportNoteStudioJson,
  findForbiddenPhiKeysInNoteStudio,
  generatePnProgressNote,
  generatePnProgressNoteStructured,
  getAllTokensForProfile,
  getExamplePreviewForProfile,
  joinRenderedSegments,
  NOTE_PROFILE_IDS,
  parseImportedNoteStudioJson,
  parseTemplateToSegments,
  PN_NOTE_TOKENS,
  RAW_TOKEN_KEYS,
  renderNoteBlocks,
  renderNoteBlocksStructured,
  resolveActiveNoteProfile,
  resolveSmartPillValue,
  serializeSegmentsToTemplate,
  validateNoteStudioConfig,
} from '../src/note-blocks';
import type { NoteLayoutConfig, SmartPillDefinition } from '../src/note-blocks/types';

describe('pillSerializer', () => {
  it('round-trips mixed plain text, newlines, and {{token}} placeholders', () => {
    const template =
      'PN Regimen: {{pn_bag_schedule}}.\nCycling: {{cyclic_ramp_phrase}}\nOsmolarity: {{osmolarity_mosm_l}} mOsm/L';
    const segments = parseTemplateToSegments(template);
    expect(segments.some((s) => s.type === 'token' && s.key === 'pn_bag_schedule')).toBe(true);
    expect(serializeSegmentsToTemplate(segments)).toBe(template);
  });

  it('normalizes CRLF to LF on parse', () => {
    const segments = parseTemplateToSegments('Line 1 {{route}}\r\nLine 2');
    expect(serializeSegmentsToTemplate(segments)).toBe('Line 1 {{route}}\nLine 2');
  });
});

describe('renderer & Smart Pills', () => {
  it('resolveSmartPillValue substitutes Tier 1 raw tokens and enforces 1-level nesting', () => {
    const pill: SmartPillDefinition = {
      key: 'custom_test_pill',
      label: 'Custom Test',
      category: 'PN Regimen & Rates',
      template: 'Bag: {{regimen_label}} | Nested: {{pn_bag_schedule}}',
      isBuiltIn: false,
    };
    const resolved = resolveSmartPillValue(
      pill,
      { regimen_label: 'Custom 2-in-1', pn_bag_schedule: 'SHOULD_NOT_EXPAND' },
      RAW_TOKEN_KEYS,
    );
    expect(resolved).toBe('Bag: Custom 2-in-1 | Nested: ');
  });

  it('resolveSmartPillValue returns empty string when hideIfEmptyToken is blank', () => {
    const pill = DEFAULT_SMART_PILLS.cyclic_ramp_phrase!;
    const resolved = resolveSmartPillValue(
      pill,
      { cycling_protocol: '', peak_rate_ml_hr: '150', peak_gir_mg_kg_min: '4.1' },
      RAW_TOKEN_KEYS,
    );
    expect(resolved).toBe('');
  });

  it('expandSmartPills expands built-in and custom smart pills', () => {
    const expanded = expandSmartPills(
      {
        regimen_label: 'Clinimix 5/15',
        total_volume_ml: '2000',
        infusion_hours: '24',
        bag_rate_ml_hr: '83.3',
      },
      DEFAULT_SMART_PILLS,
      RAW_TOKEN_KEYS,
    );
    expect(expanded.pn_bag_schedule).toBe('Clinimix 5/15 (2000 mL over 24 hr @ 83.3 mL/hr)');
  });

  it('renderNoteBlocksStructured omits lines where all tokens are empty and tracks pillKey', () => {
    const layout: NoteLayoutConfig = {
      schemaVersion: 1,
      separator: '\n\n',
      blocks: [
        {
          id: 'b1',
          title: 'Block 1',
          enabled: true,
          isBuiltIn: true,
          template: 'Route: {{route}}\nCycling: {{cycling_protocol}}\nEnd',
        },
        {
          id: 'b2',
          title: 'Disabled',
          enabled: false,
          isBuiltIn: true,
          template: 'Hidden',
        },
      ],
    };

    const segs = renderNoteBlocksStructured(layout, { route: 'CENTRAL', cycling_protocol: '' });
    expect(segs.some((s) => s.blockId === 'b1' && s.pillKey === 'route' && s.text === 'CENTRAL')).toBe(
      true,
    );
    const text = joinRenderedSegments(segs);
    expect(text).toBe('Route: CENTRAL\nEnd');
    expect(text).not.toContain('Cycling:');
    expect(text).not.toContain('Hidden');
  });

  it('honors hideIfEmptyTokens and modeScope on blocks', () => {
    const layout: NoteLayoutConfig = {
      schemaVersion: 1,
      separator: '\n\n',
      blocks: [
        {
          id: 'opt',
          title: 'Optional',
          enabled: true,
          isBuiltIn: true,
          hideIfEmptyTokens: ['alerts_summary'],
          template: 'Alerts: {{alerts_summary}}',
        },
        {
          id: 'scoped',
          title: 'Scoped',
          enabled: true,
          isBuiltIn: true,
          modeScope: ['icu'],
          template: 'ICU Only',
        },
      ],
    };
    expect(renderNoteBlocks(layout, { alerts_summary: '' }, 'floor')).toBe('');
    expect(renderNoteBlocks(layout, { alerts_summary: '1 active' }, 'icu')).toBe(
      'Alerts: 1 active\n\nICU Only',
    );
  });
});

describe('PN registry, sample data, and 4-profile rendering', () => {
  it('resolves active PN note profile based on route and ICU cohort', () => {
    expect(resolveActiveNoteProfile({ cohort: 'adult_stable', route: 'central' })).toBe(
      'adult_central',
    );
    expect(resolveActiveNoteProfile({ cohort: 'adult_icu_sepsis_trauma', route: 'central' })).toBe(
      'adult_icu',
    );
    expect(resolveActiveNoteProfile({ cohort: 'adult_icu_sepsis_trauma', route: 'peripheral' })).toBe(
      'adult_peripheral',
    );
    expect(resolveActiveNoteProfile({ cohort: 'adult_stable', route: 'midline' })).toBe(
      'adult_peripheral',
    );
  });

  it('renders all 4 PN profiles cleanly with zero unresolved {{tokens}} and zero TF/EN text', () => {
    const forbiddenTfTerms = /\b(enteral|tube feeding|relizorb|nutren|peptamen|pediasure|similac|bolus|flush)\b/i;

    for (const profileId of NOTE_PROFILE_IDS) {
      const calc = getExamplePreviewForProfile(
        profileId,
        DEFAULT_FORMULARY_PROFILE.noteTemplateStatements,
      );
      const note = generatePnProgressNote(
        calc,
        DEFAULT_FORMULARY_PROFILE.noteTemplateStatements,
        DEFAULT_PN_NOTE_STUDIO,
        profileId,
      );
      expect(note.length).toBeGreaterThan(80);
      expect(note).not.toMatch(/\{\{[^}]*\}\}/);
      expect(note).not.toMatch(forbiddenTfTerms);

      const segments = generatePnProgressNoteStructured(
        calc,
        DEFAULT_FORMULARY_PROFILE.noteTemplateStatements,
        DEFAULT_PN_NOTE_STUDIO,
        profileId,
      );
      expect(segments.length).toBeGreaterThan(0);
    }
  });

  it('getAllTokensForProfile returns Tier 2 smart pills followed by Tier 1 raw tokens', () => {
    const tokens = getAllTokensForProfile('adult_central', DEFAULT_SMART_PILLS);
    const smartCount = tokens.filter((t) => t.tier === 'smart').length;
    const rawCount = tokens.filter((t) => t.tier === 'raw').length;
    expect(smartCount).toBe(Object.keys(DEFAULT_SMART_PILLS).length);
    expect(rawCount).toBe(PN_NOTE_TOKENS.length);
  });

  it('buildPnNoteTokens produces expected PN token values', () => {
    const calc = getExamplePreviewForProfile(
      'adult_icu',
      DEFAULT_FORMULARY_PROFILE.noteTemplateStatements,
    );
    const tokens = buildPnNoteTokens(calc, DEFAULT_FORMULARY_PROFILE.noteTemplateStatements);
    expect(tokens.route).toBe('CENTRAL');
    expect(tokens.dosing_weight_kg).toBe('80.0');
    expect(Number(tokens.concomitant_kcal)).toBeGreaterThan(0);
    expect(tokens.insulin_guidance).toContain('units/bag');
  });
});

describe('storage, Zero-PHI validation, auto-healing & v1 migration', () => {
  it('round-trips NoteStudioConfig via JSON export/import', () => {
    const studio = cloneNoteStudio(DEFAULT_PN_NOTE_STUDIO);
    const json = exportNoteStudioJson(studio);
    const imported = parseImportedNoteStudioJson(
      json,
      DEFAULT_PN_NOTE_STUDIO,
      ALL_KNOWN_PN_TOKEN_KEYS,
    );
    expect(imported).not.toBeNull();
    expect(imported?.profiles.adult_central.blocks.length).toBe(
      DEFAULT_PN_NOTE_STUDIO.profiles.adult_central.blocks.length,
    );
  });

  it('rejects any NoteStudioConfig containing forbidden PHI keys', () => {
    const withPhi = {
      ...cloneNoteStudio(DEFAULT_PN_NOTE_STUDIO),
      patientName: 'Jane Doe',
      mrn: '12345',
    };
    expect(findForbiddenPhiKeysInNoteStudio(withPhi)).toEqual(['patientName', 'mrn']);
    expect(validateNoteStudioConfig(withPhi, DEFAULT_PN_NOTE_STUDIO)).toBeNull();
  });

  it('auto-heals corrupt built-in tokens while preserving custom blocks', () => {
    const corrupted = cloneNoteStudio(DEFAULT_PN_NOTE_STUDIO);
    corrupted.profiles.adult_central.blocks[0]!.template = 'Corrupt {{nonexistent_en_token}}';
    corrupted.profiles.adult_central.blocks.push({
      id: 'custom_rd_block',
      title: 'Custom RD Block',
      enabled: true,
      isBuiltIn: false,
      template: 'Custom text {{route}}',
    });

    const validated = validateNoteStudioConfig(
      corrupted,
      DEFAULT_PN_NOTE_STUDIO,
      ALL_KNOWN_PN_TOKEN_KEYS,
    );
    expect(validated).not.toBeNull();
    const centralBlocks = validated!.profiles.adult_central.blocks;
    expect(centralBlocks[0]?.template).toBe(
      DEFAULT_PN_NOTE_STUDIO.profiles.adult_central.blocks[0]?.template,
    );
    expect(centralBlocks.some((b) => b.id === 'custom_rd_block')).toBe(true);
  });

  it('migrates legacy v1 NoteLayoutDocument (with isCustom) into v2 studio preserving custom blocks', () => {
    const legacyV1 = {
      schemaVersion: 1,
      blocks: [
        {
          id: 'indication',
          title: 'Legacy Built-In',
          enabled: true,
          isCustom: false,
          template: 'Legacy {{route}}',
        },
        {
          id: 'custom_1',
          title: 'My Custom Block',
          enabled: true,
          isCustom: true,
          template: 'Follow up {{dosing_weight_kg}} kg',
        },
      ],
    };

    const migrated = parseImportedNoteStudioJson(
      JSON.stringify(legacyV1),
      DEFAULT_PN_NOTE_STUDIO,
      ALL_KNOWN_PN_TOKEN_KEYS,
    );
    expect(migrated).not.toBeNull();
    expect(migrated?.schemaVersion).toBe(2);
    expect(
      migrated?.profiles.adult_icu.blocks.some((b) => b.id === 'custom_1' && !b.isBuiltIn),
    ).toBe(true);
  });
});

describe('architectural decoupling', () => {
  it('core note-blocks files do not import from ../engine, ../data, or ../types', () => {
    const basePath = resolve(__dirname, '../src/note-blocks');
    const files: readonly string[] = ['pillSerializer.ts', 'renderer.ts', 'storage.ts', 'types.ts'];
    const forbiddenPatterns: ReadonlyArray<RegExp> = [
      /from\s+['"]\.\.\/engine['"]/g,
      /from\s+['"]\.\.\/data['"]/g,
      /from\s+['"]\.\.\/types['"]/g,
    ];

    for (const file of files) {
      const content = readFileSync(resolve(basePath, file), 'utf-8');
      for (const pattern of forbiddenPatterns) {
        expect(content).not.toMatch(pattern);
      }
    }
  });
});
