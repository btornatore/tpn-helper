import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { App } from '../src/App';
import { InstitutionalFormularyModal } from '../src/components/formulary/InstitutionalFormularyModal';
import { NoteTemplateStudioModal } from '../src/components/output/NoteTemplateStudioModal';
import { ProgressNoteBuilder } from '../src/components/output/ProgressNoteBuilder';
import { SmartPillEditorModal } from '../src/components/output/SmartPillEditorModal';
import { DEFAULT_FORMULARY_PROFILE } from '../src/hooks/useLocalStoragePreferences';
import {
  DEFAULT_PN_NOTE_STUDIO,
  DEFAULT_SMART_PILLS,
  generatePnProgressNote,
  getExamplePreviewForProfile,
} from '../src/note-blocks';

describe('Phase 3, 4 & 5 UI Smoke Tests', () => {
  it('renders the full Adult v1.0 hospital workstation UI with accessibility & print controls', () => {
    const html = renderToStaticMarkup(React.createElement(App));
    expect(html).toContain('Skip to main content');
    expect(html).toContain('TPN Helper');
    expect(html).toContain('Formulary &amp; Share');
    expect(html).toContain('Print PN order and summary');
    expect(html).toContain('Clinical Decision Support &amp; Privacy Notice');
    expect(html).toContain('100% Client-Side');
    expect(html).toContain('1. Patient Assessment, Labs');
    expect(html).toContain('2. Regimen Builder');
    expect(html).toContain('3. Electrolyte 5-Step Salt Balancer');
    expect(html).toContain('4. Micronutrients, Additives');
    expect(html).toContain('5. Infusion Schedule');
    expect(html).toContain('6. Copy-Ready EHR Order &amp; RD Progress Note Suite');
    expect(html).toContain('Live Regimen Summary');
    expect(html).toContain('Live Safety Guardrail Rail');
    expect(html).toContain('Optional Clinical Labs (Safety &amp; Acid-Base)');
  });

  it('renders the InstitutionalFormularyModal when open with KPhos toggle and sharing controls', () => {
    const html = renderToStaticMarkup(
      React.createElement(InstitutionalFormularyModal, {
        isOpen: true,
        profile: DEFAULT_FORMULARY_PROFILE,
        onClose: () => undefined,
        onSaveProfile: () => undefined,
        onResetDefault: () => undefined,
      }),
    );
    expect(html).toContain('Institutional Formulary &amp; Department Sharing');
    expect(html).toContain('4.4 mEq K / 3 mmol P per mL');
    expect(html).toContain('4.7 mEq K / 3 mmol P per mL');
    expect(html).toContain('Share &amp; Import / Export');
    expect(html).toContain('Save Formulary');
  });

  it('renders ProgressNoteBuilder with ADIME/SOAP toggle and Customize Note Templates button', () => {
    const calc = getExamplePreviewForProfile(
      'adult_central',
      DEFAULT_FORMULARY_PROFILE.noteTemplateStatements,
    );
    const renderedNote = generatePnProgressNote(
      calc,
      DEFAULT_FORMULARY_PROFILE.noteTemplateStatements,
      DEFAULT_PN_NOTE_STUDIO,
      'adult_central',
    );

    const html = renderToStaticMarkup(
      React.createElement(ProgressNoteBuilder, {
        renderedNote,
        additivesTableMarkdown: calc.additivesTableMarkdown,
        activeProfileId: 'adult_central',
        autoProfileId: 'adult_central',
        useSoapProfile: false,
        onToggleSoapProfile: () => undefined,
        onOpenStudio: () => undefined,
        templates: DEFAULT_FORMULARY_PROFILE.noteTemplateStatements,
        onUpdateTemplates: () => undefined,
        onResetTemplates: () => undefined,
      }),
    );

    expect(html).toContain('ADIME — Adult Central TPN');
    expect(html).toContain('SOAP Note');
    expect(html).toContain('Customize Note Templates');
    expect(html).toContain('Copy RD Note');
    expect(html).toContain('Copy Additives Table');
    expect(html).toContain('Custom 3-in-1 TNA');
    expect(html).not.toContain('Cycling:');
  });

  it('renders NoteTemplateStudioModal and SmartPillEditorModal cleanly when open', () => {
    const liveCalc = getExamplePreviewForProfile(
      'adult_central',
      DEFAULT_FORMULARY_PROFILE.noteTemplateStatements,
    );

    const studioHtml = renderToStaticMarkup(
      React.createElement(NoteTemplateStudioModal, {
        isOpen: true,
        onClose: () => undefined,
        studio: DEFAULT_PN_NOTE_STUDIO,
        activeProfileId: 'adult_central',
        onSaveStudio: () => undefined,
        onResetStudio: () => undefined,
        liveCalc,
        noteTemplates: DEFAULT_FORMULARY_PROFILE.noteTemplateStatements,
      }),
    );

    expect(studioHtml).toContain('Note Template Studio');
    expect(studioHtml).toContain('Adult Central TPN');
    expect(studioHtml).toContain('Adult ICU PN');
    expect(studioHtml).toContain('Peripheral / Midline PPN');
    expect(studioHtml).toContain('SOAP Progress Note');
    expect(studioHtml).toContain('Live Example Preview');
    expect(studioHtml).toContain('Live Patient Data');

    const pillHtml = renderToStaticMarkup(
      React.createElement(SmartPillEditorModal, {
        isOpen: true,
        onClose: () => undefined,
        initialPill: DEFAULT_SMART_PILLS.pn_bag_schedule ?? null,
        profileId: 'adult_central',
        previewRawTokens: {
          regimen_label: 'Custom 2-in-1',
          total_volume_ml: '2000',
          infusion_hours: '24',
          bag_rate_ml_hr: '83.3',
        },
        onSave: () => undefined,
      }),
    );

    expect(pillHtml).toContain('PN Bag Schedule &amp; Rate');
    expect(pillHtml).toContain('Live Pill Preview');
    expect(pillHtml).toContain('Save Pill');
  });
});
