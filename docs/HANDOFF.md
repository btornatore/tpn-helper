# Phase Handoff Log (`docs/HANDOFF.md`)

---

## Current Status: v1.1 Pass 2 Complete (Multi-Trace Additives, ASPEN Reference Wording, Lab Audit & Streamlined Notes)

---

## v1.1 Pass 2 Summary (UI, Micronutrient Additives, Compliance Wording, Lab Audit & Streamlined Notes)

### 1. Completed Updates & Files Modified
1. **Multiple Micronutrient Additives:**
   - `src/types/pn.ts`, `src/types/preferences.ts` — Added `TraceElementOrderItem`, `AdditiveOrders.traceElementOrders?: TraceElementOrderItem[]`, and `InstitutionalFormularyProfile.defaultTraceIds?: string[]`.
   - `src/engine/customCompounding.ts`, `src/engine/safetyGuardrails.ts` — Added `getEffectiveTraceElementOrders`, `hasMultipleMultiTraceBases`, and `formatTraceElementOrderLabel`; updated `calculateAdditiveVolumes` to sum across multiple trace items and updated `CHOLESTASIS_TRACE_HOLD` to inspect active trace items (allowing individual-only `zinc-sulfate` + `selenious-acid` without triggering cholestasis hold).
   - `src/utils/formularyShare.ts`, `src/hooks/useLocalStoragePreferences.ts` — Added `migrateTraceElementSelection` for safe migration of legacy single-string or array `localStorage` trace values.
   - `src/components/electrolytes/AdditivesAndInsulinCard.tsx`, `src/App.tsx`, `src/note-blocks/pnSampleData.ts` — Replaced single trace dropdown with multi-select additive list (duplicate prevention, amber warning when `>1` multi-trace base is selected, 1-click Cholestasis Zn+Se switch).
2. **ASPEN Reference Wording Cleanup:**
   - `index.html`, `README.md`, `src/components/layout/Header.tsx`, `src/components/layout/ClinicalDisclaimerBanner.tsx`, `src/components/patient/PatientAssessmentCard.tsx`, `src/components/regimen/RegimenBuilderCard.tsx`, `src/components/cycling/CyclicRampPanel.tsx`, `src/components/safety/LiveGuardrailRail.tsx`, `src/components/output/EhrOrderPreview.tsx`, `src/App.tsx`, `src/hooks/useLocalStoragePreferences.ts` — Clarified that published ASPEN literature and US FDA DailyMed PIs are used strictly as clinical references with zero implication of ASPEN authorship, sponsorship, or endorsement.
3. **Lab Entry Step Audit & Streamlining (`src/components/patient/PatientAssessmentCard.tsx`, `src/App.tsx`):**
   - **Logic-Driving Labs Retained in UI (11 fields):** `sodiumMeqPerL`, `chlorideMeqPerL`, `bicarbonateMeqPerL` (Anion Gap + `Cl:Acetate` ratio); `potassiumMeqPerL`, `phosphorusMgPerDl`, `magnesiumMgPerDl` (Refeeding check); `glucoseMgPerDl` (BG > 300 hold + Insulin titration); `triglyceridesMgPerDl` (TG > 400 hold / > 1000 contraindication); `totalBilirubinMgPerDl`, `directBilirubinMgPerDl` (Cholestasis trace hold); `alkalinePhosphataseUPerL` (Isolated AlkPhos pearl). *(Optional type fields `albuminGPerDl` and `hba1cPercent` remain supported in engine/types).*
   - **Dead-Weight / Display-Only Labs Removed from UI:** `calciumMgPerDl` (drove zero engine logic/alerts), alongside hidden `ionizedCalciumMgPerDl`, `bunMgPerDl`, `creatinineMgPerDl`, `ggtUPerL`.
   - Made lab entry an optional collapsible drawer (`showLabsDrawer` collapsed by default) and initialized `createInitialPatientContext().labs` to `{}`.
4. **Progress Note Overhaul & Copyable Markdown Additives Table:**
   - `src/engine/noteFormatter.ts`, `src/hooks/usePnCalculation.ts`, `src/note-blocks/pnRegistry.ts`, `src/components/output/ProgressNoteBuilder.tsx`, `src/App.tsx` — Streamlined ADIME/SOAP prose, added `formatAdditivesMarkdownTable` + `additives_table_md` token, rendered active disease-state modifiers and multi-trace additives cleanly across EHR Order & Notes, and added a dedicated **"Electrolytes (mEq) & Micronutrient Additives Table (Markdown)"** preview with **"Copy Additives Table"** and **"Include in Copied Note"** toggle.

### 2. Verification Proof
- **`npx.cmd tsc --noEmit`:** **PASSED** (`exit code 0`).
- **`npx.cmd vitest run` (`BypassSandbox: true`):** **PASSED** (`13` test files passed, `90/90` tests passed, including `tests/v11Pass2Updates.test.ts`).
- **`npm.cmd run build` (`BypassSandbox: true`):** **PASSED** (`dist/index.html` `1.14 kB`, `dist/assets/index-*.css` `63.65 kB`, `dist/assets/index-*.js` `551.28 kB`).

---

## v1.1 Pass 1 Summary (Clinical Engine, Defaults, Safety Logic & UI Alignment)

### 1. Completed Updates & Files Modified
1. **Default Solution Type (`custom_3in1_tna`):**
   - `src/App.tsx`, `src/note-blocks/pnSampleData.ts`, `src/components/regimen/RegimenBuilderCard.tsx` — Changed default compounding selection from `custom_2in1` to `custom_3in1_tna` (Custom 3-in-1 TNA) while keeping Custom 2-in-1 and MCB options selectable.
2. **Midline Access = Peripheral (`<= 900 mOsm/L`):**
   - `src/engine/safetyGuardrails.ts` — Added `isPeripheralAccessRoute` (`'peripheral' | 'midline'`), removed separate `850–900 mOsm/L` `MIDLINE_OSMO_CAUTION` advisory, and enforced the unified `> 900 mOsm/L` `PPN_OSMO_EXCEEDED` `HARD_STOP` + `> 10 mEq/hr` potassium ceiling for Midline catheters.
   - `src/components/output/StickySummaryCard.tsx`, `src/components/patient/PatientAssessmentCard.tsx` — Unified Midline and Peripheral UI badges/labels.
3. **Refeeding Dextrose Threshold Correction (da Silva et al., 2020):**
   - `src/engine/safetyGuardrails.ts`, `src/engine/dosingTargets.ts`, `src/data/dosingGuidelines.ts`, `src/components/patient/PatientAssessmentCard.tsx` — Removed the `<100 g/day` refeeding dextrose rule; aligned Day-1 target to `100–150 g/day` dextrose (or `10–20 kcal/kg/day`) incl. IV drips + `Thiamine 100 mg`, alerting when Day-1 dextrose exceeds `150 g/day` and noting a `50%` reduction if electrolytes drop precipitously.
4. **Acid-Base Minimal-Salt Solver + `mEq` Primary:**
   - `src/engine/electrolyteBalancer.ts`, `src/types/pn.ts` — Updated residual `K+` and `Na+` allocation to compare `NaCl`-first vs `KCl`-first corner solutions and minimize `distinctSaltCount` (never splitting both cations, and avoiding splitting either cation when exact). Added `formatElectrolyteSaltSummaryMeqPrimary`.
   - `src/engine/noteFormatter.ts`, `src/note-blocks/pnRegistry.ts`, `src/components/electrolytes/SaltBalancerPanel.tsx` — Made `mEq` (and `mmol P` + coupled `mEq K/Na`) the primary displayed unit with compounding `mL` secondary.
5. **Insulin Calculator (Nearest-5 Rounding + KB Reference Table):**
   - `src/engine/insulinTitration.ts`, `src/types/pn.ts`, `src/hooks/usePnCalculation.ts` — Defaulted `roundToNearest5Units` to `true` in Adult mode (`Math.round(u / 5) * 5`), while exposing `unroundedInitialUnits`, `unroundedTitratedUnits`, and exact `recommendedInitialIcrUnitsPerGramDex` (`units/g` dextrose).
   - `src/data/insulinGuidelines.ts` (generated via `local-qwen/generate_file` + `wait_for_job`), `src/data/index.ts`, `src/components/electrolytes/AdditivesAndInsulinCard.tsx` — Added `DAY1_PN_INSULIN_RECOMMENDATIONS` read-only reference table inside the Insulin Calculator panel.
6. **Multiple Disease-State Modifiers & Conflict Resolution:**
   - `src/types/pn.ts`, `src/engine/dosingTargets.ts`, `src/components/patient/PatientAssessmentCard.tsx`, `src/components/regimen/RegimenBuilderCard.tsx`, `src/note-blocks/pnRegistry.ts` — Converted adult cohort selection to multi-select `activeModifiers?: AdultDiseaseModifier[]` with deterministic strictest-safety-ceiling resolution and 1-line `conflictBadge` surfacing.
7. **Cyclic TPN `2 hr ramp-up / 1 hr ramp-down`:**
   - `src/types/pn.ts`, `src/engine/cyclingCalculator.ts`, `src/hooks/usePnCalculation.ts`, `src/note-blocks/pnRegistry.ts`, `src/components/cycling/CyclicRampPanel.tsx` — Added `'ramp_2hr_up_1hr_down'` (`P = V / (T - 1.75)`, `0.25P -> 0.5P -> P -> 0.5P`, `T >= 5 hr`).

### 2. Verification Proof
- **`npx.cmd tsc --noEmit`:** **PASSED** (`exit code 0`).
- **`npx.cmd vitest run` (`BypassSandbox: true`):** **PASSED** (`12` test files passed, `85/85` tests passed, including `tests/v11Pass1ClinicalUpdates.test.ts`).
- **`npm.cmd run build` (`BypassSandbox: true`):** **PASSED** (`dist/index.html` `1.14 kB`, `dist/assets/index-*.css` `62.16 kB`, `dist/assets/index-*.js` `538.77 kB`).
- **`local-qwen` Offloading Note:** `src/data/insulinGuidelines.ts` (`83` lines) was generated via `local-qwen/generate_file` + `local-qwen/wait_for_job` q90s polling (`job_id=b2c9e576`) and verified in cloud; `tests/v11Pass1ClinicalUpdates.test.ts` hit the 600s `local-qwen` ceiling with 7 reference files and was authored directly in cloud per fallback rules.

---

## Phase 5 Summary (Accessibility, Security/Zero-PHI Audit, Modular Note Blocks & Cloudflare Pages Readiness)

### 1. Completed Phase & Summary of Files Created/Modified
- **Completed Phase:** **Phase 5** — *Accessibility, Security/Zero-PHI Audit, Modular Note Blocks & Cloudflare Pages Deployment Readiness (`v1.0` Release)*.
- **Zero-Dependency Modular Note Blocks Engine (`src/note-blocks/`):**
  - `src/note-blocks/types.ts`, `src/note-blocks/renderer.ts`, `src/note-blocks/storage.ts`, `src/note-blocks/index.ts` — 100% decoupled from `src/engine/`, `src/data/`, and `src/types/` (ready to mirror in `en-calculator`). Includes `renderBlockTemplate` with smart blank-line cleanup for empty optional `{{token}}` lines, `renderNoteBlocks`, `insertTokenIntoTemplate`, `pn_note_blocks_v1` `localStorage` persistence, zero-PHI key validation, JSON export/import, and immutable block CRUD (`moveBlock`, `reorderBlocks`, `toggleBlock`, `updateBlock`, `addCustomBlock`, `deleteCustomBlock`, `resetSingleBlock`, `resetAllBlocks`).
  - `src/note-blocks/pnDefaultBlocks.ts` & `src/note-blocks/pnNoteContext.ts` — Built-in `DEFAULT_PN_ADIME_BLOCKS` and `DEFAULT_PN_SOAP_BLOCKS`, `PN_NOTE_TOKENS` grouped chip definitions, and `buildPnNoteTokenValues`.
- **Hooks & UI Integration:**
  - `src/hooks/useNoteBlocks.ts` — Manages `pn_note_blocks_v1` state and actions (`moveUp`, `moveDown`, `reorder`, `toggle`, `update`, `addCustom`, `deleteCustom`, `resetBlock`, `loadPreset`, `exportJson`, `importJson`).
  - `src/hooks/usePnCalculation.ts` — Exposes `additivesSummary` on `PnCalculationBundle` for note-block token rendering.
  - `src/components/output/ProgressNoteBuilder.tsx` — Rebuilt around Modular Note Blocks (ADIME/SOAP presets, drag/move-up/move-down reordering, enable/disable toggles, inline template editor with grouped clickable `{{token}}` chips, custom blocks, reset, JSON export/import, and shared `NoteTemplateStatements` editor).
  - `src/components/output/StickySummaryCard.tsx`, `src/App.tsx`, `src/components/layout/Header.tsx` — Wired `liveBlockNoteText` to StickySummaryCard's `"Copy RD Note"`, added `"Skip to main content"` link, proper `role="tabpanel"` / `aria-controls` on Section 6 tabs, and `Print` button in Header.
- **Accessibility & Print CSS:**
  - `src/index.css` — Added `focus-visible` outline styles and `@media print` stylesheet (light-mode print override, single-column layout, `break-inside: avoid`, full `<pre>` expansion).
  - `src/components/electrolytes/SaltBalancerPanel.tsx` & `src/components/safety/LiveGuardrailRail.tsx` — Added `aria-valuetext` on the `Cl:Acetate` slider and `aria-live="polite"` on the active guardrail alerts region.
- **Tests (`tests/`):**
  - `tests/noteBlocks.test.ts` (28 tests) — Generated via `local-qwen/generate_file` + `wait_for_job` q90s polling, then cloud-reviewed and fixed for strict TS and cursor/PHI expectations.
  - `tests/phase5HygieneAndDeployment.test.ts` (5 tests) — Verifies `.gitignore`/`.antigravityignore` exclusions, Apache-2.0 `LICENSE`, zero external network calls, zero non-US brands, and static `dist/index.html` Cloudflare Pages readiness.
  - `tests/uiSmoke.test.ts` (3 tests) — Updated to verify skip link, Print button, and modular `ProgressNoteBuilder`.

### 2. Verification Proof
- **`npx.cmd tsc --noEmit`:** **PASSED** (`exit code 0`, zero errors under `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitAny: true`).
- **`npx.cmd vitest run` (`BypassSandbox: true`):** **PASSED** (`11` test files passed, `89/89` tests passed).
- **`npm.cmd run build` (`BypassSandbox: true`):** **PASSED** (`tsc -b && vite build` emitted `dist/index.html`, `dist/assets/index-DGMUrIE3.css`, `dist/assets/index-Btb5rFkr.js` cleanly; zero `_reference_docs` leakage and zero external network calls in `src/`).
- **`local-qwen` Offloading Note:** `local-qwen/generate_file` for `tests/noteBlocks.test.ts` returned `IN_PROGRESS` (`job_id=d65aba74`) and completed cleanly via `local-qwen/wait_for_job` q90s polling (297 lines written), followed by cloud review/fixes and full `tsc` + `vitest` verification.

### 3. Exact Scope & Entry Files for Next Phase (Phase 6 — `v1.1` Pediatric & NICU UI)
> **Start Phase 6 in a fresh Antigravity conversation after confirming Phase 5 handoff.**

- **Entry Files to Read First in Phase 6:**
  1. `.antigravity/rules.md`
  2. `docs/HANDOFF.md`
  3. `docs/EXECUTION_PLAN.md` (Phase 6)
  4. `src/App.tsx`
  5. `src/components/patient/PatientAssessmentCard.tsx`
  6. `src/components/regimen/RegimenBuilderCard.tsx`
  7. `src/components/electrolytes/AdditivesAndInsulinCard.tsx`
- **Phase 6 Scope (`v1.1` Pediatric & Term/Preterm NICU UI Expansion):**
  1. Unlock Pediatric (`1–10 yr`, `11–17 yr`), Term Neonate, and Preterm NICU (`<37 wk`) cohorts in the UI (`lb + oz` / `g` entry, Holliday-Segar fluid card, `g/kg/day` & `mEq/kg/day` ordering mode).
  2. Activate NICU/Pediatric UI panels already backed by the verified engine (`GC-11` & `GC-12`): `TrophAmine`/`Premasol` + `ELCYS` L-Cysteine (`22` vs `30/40 mg/g AA` + acid-load check), `Multrys` (`0.3 mL/kg` rounded), `Infuvite Pediatric` (`FDA PI` vs `NAG-AMA` toggle), `Omegaven 10%` (`1.12 kcal/mL`), `Levocarnitine`, neonatal `Heparin` flag, `Ca:P 1.7:1 mg:mg` bone ratio badge, 12-hr divided syringe/container split, and mandatory **Complete Photoprotection** banner.

---

## Phase 4 Summary (Archived Reference)

### 1. Completed Phase & Summary of Files Created/Modified
- **Completed Phase:** **Phase 4** — *Shareable Institutional Formulary Manager & Copy-Ready EHR / RD Progress Note Suite (`v1.0`)*.
- **Zero-PHI Formulary Validation & Share Codec (`src/utils/`):**
  - `src/utils/formularyShare.ts` — Catalog allowlists (`VALID_MCB_IDS`, `VALID_ILE_IDS`, `VALID_ADULT_AA_IDS`, `VALID_DEXTROSE_IDS`, `VALID_KPHOS_IDS`, `VALID_ADULT_MVI_IDS`, `VALID_TRACE_IDS`, `VALID_IBW_FORMULAS`), recursive `findForbiddenPhiKeys` + strict schema allowlisting (`validateAndNormalizeFormularyProfile`), `.json` export/import, and UTF-8-safe base64url `#formulary=...` hash codec (`encodeFormularyToHash`, `buildFormularyShareUrl`, `decodeFormularyFromHash`).
- **Preferences, Engine & Calculation Hook Updates:**
  - `src/hooks/useLocalStoragePreferences.ts` — Validates loaded `localStorage` formulary, auto-imports `#formulary=` URL-hash presets on mount (clearing hash via `history.replaceState`), and exposes `replaceFormulary`, `shareImportStatus`, and `dismissShareImportStatus`.
  - `src/engine/noteFormatter.ts` — Enhanced `formatEhrOrderSummary` and `formatRdProgressNote` (`RdNoteFormat = 'adime' | 'soap'`) with backward-compatible optional fields (`dextroseAnhydrousGrams`, `pnKcal`, `concomitantKcal`, `ileSeparateVolumeMl`, `ileSeparateRateMlHr`, `ileSeparateInfusionHours`, `ileSeparateContainersPerDay`, `cyclingSummary`, `additivesSummary`, `mcbElectrolytesSummary`, `noteFormat`).
  - `src/hooks/usePnCalculation.ts` — Populates enriched order/note fields and returns `rdProgressNoteAdimeText` and `rdProgressNoteSoapText`.
- **Formulary Modal & Output Suite UI (`src/components/`):**
  - `src/components/formulary/InstitutionalFormularyModal.tsx` — 3-tab modal (`Stocks & Defaults`, `Stocked MCB & ILE`, `Share & Import / Export`) supporting `profileName`, Adult AA/Dextrose stocks, `KPhos` strength (`4.4` vs `4.7 mEq K/mL`), Adult MVI, IBW formula (`hamwi_metric` / `hamwi_us_lb` / `devine`), MCB/ILE toggles, `#formulary=` share-link copy, `.json` download/upload, and pasted JSON/URL validation.
  - `src/components/output/EhrOrderPreview.tsx` — Standardized ASPEN EHR Order Summary card with rate/filter/hang-time/alert pills and 1-click Copy.
  - `src/components/output/ProgressNoteBuilder.tsx` — ADIME / SOAP segmented toggle, 1-click Copy RD Note, and collapsible `localStorage`-backed `NoteTemplateStatements` editor with reset-to-defaults.
  - `src/components/layout/Header.tsx`, `src/components/output/StickySummaryCard.tsx`, `src/App.tsx` — Added `"Formulary & Share"` header trigger, dismissible share-import status banner, automatic regimen sync on formulary save/reset, `"Open Full Order & Note Suite"` jump button, and **Section 6: Copy-Ready EHR Order & RD Progress Note Suite**.
- **Tests (`tests/`):**
  - `tests/zeroPhiAndFormularyShare.test.ts` — Verifies zero-PHI key rejection (top-level & nested), non-US brand/invalid enum rejection, JSON & `#formulary=` Unicode round-trip, and EHR/ADIME/SOAP note formatting.
  - `tests/uiSmoke.test.ts` — Updated to verify `"Formulary & Share"`, Section 6 Output Suite, and `<InstitutionalFormularyModal isOpen={true} />` rendering.

### 2. Verification Proof
- **`npx.cmd tsc --noEmit`:** **PASSED** (`exit code 0`, zero errors under `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitAny: true`).
- **`npx.cmd vitest run` (`BypassSandbox: true`):** **PASSED** (`9` test files passed, `55/55` tests passed including `tests/zeroPhiAndFormularyShare.test.ts` and `tests/uiSmoke.test.ts`).
- **`npm.cmd run build` (`BypassSandbox: true`):** **PASSED** (`tsc -b && vite build` emitted `dist/index.html`, `dist/assets/index-*.css`, `dist/assets/index-*.js` cleanly).
- **`local-qwen` Offloading Note:** Attempted 2 concurrent `local-qwen/generate_file` calls for `EhrOrderPreview.tsx` and `ProgressNoteBuilder.tsx`; both timed out at the 3m0s MCP context deadline. Per the Phase 4 fallback plan, both components were authored directly in cloud and verified via `tsc`, `vitest`, and `vite build`.

### 3. Exact Scope & Entry Files for Next Phase (Phase 5)
> **Start Phase 5 in a fresh Antigravity conversation after confirming Phase 4 handoff.**

- **Entry Files to Read First in Phase 5:**
  1. `.antigravity/rules.md`
  2. `docs/HANDOFF.md`
  3. `docs/EXECUTION_PLAN.md` (Phase 5)
  4. `src/App.tsx`
  5. `src/hooks/useLocalStoragePreferences.ts`
  6. `src/engine/noteFormatter.ts`
- **Phase 5 Scope (Accessibility, Security/Zero-PHI Audit, Modular Note Blocks & Cloudflare Pages Deployment Readiness — `v1.0` Release):**
  1. Keyboard navigation, ARIA labels on all numeric inputs/sliders/alerts, print-friendly CSS (`src/index.css`), and mobile/tablet breakpoint polish.
  2. Automated repository hygiene verification: confirm `_reference_docs/` is untracked, scan bundle for zero institutional/PII strings, verify zero external network calls in production build (`npm.cmd run build`), and validate Cloudflare Pages static output (`dist/`).
  3. Implement the modular, zero-dependency block-based progress note system (`src/note-blocks/`) persisted in `pn_note_blocks_v1` with block reordering, toggles, `{{token}}` template editing, custom blocks, reset, JSON export/import, and smart blank-line cleanup.

---

## Phase 3 Summary (Archived Reference)

### 1. Completed Phase & Summary of Files Created/Modified
- **Completed Phase:** **Phase 3** — *Clinician-First Hospital Workstation UI (`<5-Minute` Adult `v1.0` Workflow)*.
- **Stylesheet & Entry Point:**
  - `src/index.css` — Tailwind CSS v4 import (`@import "tailwindcss";`), class-based dark-mode variant (`@custom-variant dark (&:where(.dark, .dark *));`), and `tabular-nums` numeric alignment.
  - `src/main.tsx` & `src/App.tsx` — Responsive 2-column hospital workstation layout (`lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_420px]`) with sticky right summary/guardrail rail.
- **State, Formulary & Calculation Hooks (`src/hooks/` — 100% Cloud-Authored):**
  - `src/hooks/useLocalStoragePreferences.ts` — Zero-PHI `localStorage` persistence (`pn_helper_prefs_v1`) with `DEFAULT_FORMULARY_PROFILE` and ASPEN `noteTemplateStatements`.
  - `src/hooks/useTheme.ts` — Browser `prefers-color-scheme` sync + manual `system`/`light`/`dark` toggle on `<html>`.
  - `src/hooks/useFormularyProfile.ts` — Filters MCB-PN (`Clinimix`/`Clinimix E`/`Kabiven`/`Perikabiven`) and adult-eligible ILE catalogs by active institutional formulary.
  - `src/hooks/usePnCalculation.ts` — `useMemo` orchestrator wiring all 13 `src/engine/` modules (`anthropometrics`, `concomitantDeductions`, `dosingTargets`, `mcbCalculator`, `customCompounding`, `electrolyteBalancer`, `compatibilityScreen`, `efadCheck`, `cyclingCalculator`, `insulinTitration`, `safetyGuardrails`, `noteFormatter`).
- **UI Components (`src/components/`):**
  - `src/components/layout/Header.tsx` & `src/components/layout/ClinicalDisclaimerBanner.tsx` (generated via `local-qwen/generate_file` + cloud review) — Top workstation bar, theme toggle, Reset Case, and zero-PHI / pharmacy verification notice.
  - `src/components/patient/PatientAssessmentCard.tsx` — All 13 Adult `v1.0` cohorts, dual `kg`/`lb` & `cm`/`in` entry, dosing weight basis selector, route/allergies/clinical flags, quick-scenario presets (`Baseline Stable`, `Refeeding Risk`, `HyperTG >400`, `Cholestasis`), BMP/Mg/Phos/TG/Bili/AlkPhos/BG quick-entry with live Anion Gap, and Propofol/Clevidipine/D5W deduction drawer.
  - `src/components/regimen/RegimenBuilderCard.tsx` — Instant switching across `Custom 2-in-1`, `Custom 3-in-1 TNA`, `2-Chamber MCB` (`energy`/`protein`/`dextrose`/`volume` drivers), and `3-Chamber MCB` (full/partial bag), ASPEN target banner + 1-click Apply, and collapsible MCB vs. Custom comparison strip.
  - `src/components/electrolytes/SaltBalancerPanel.tsx` & `src/components/electrolytes/AdditivesAndInsulinCard.tsx` — 5-step salt balancer (`mmol` P strictly enforced, `HCO3-`-driven `Cl:Acetate` slider, intrinsic AA acetate/Cl readout), MVI/trace elements with cholestasis trace-hold badge, TNA-incompatible additive flags, and Day-1/Day-2+ `(PNi + CFi)` insulin titration calculator.
  - `src/components/cycling/CyclicRampPanel.tsx`, `src/components/safety/LiveGuardrailRail.tsx`, & `src/components/output/StickySummaryCard.tsx` — Stanford 2-hr / 1-hr half-rate cycling table + peak GIR/ILE/K+ badges, prioritized `SafetyAlert[]` + Ca-Phos/TNA/EFAD status cards, and 1-click Copy EHR Order / RD Progress Note.
- **Tests:**
  - `tests/uiSmoke.test.ts` — SSR smoke test verifying `<App />` renders all workstation sections and zero-PHI disclaimer without errors.

### 2. Verification Proof
- **`npx.cmd tsc --noEmit`:** **PASSED** (`exit code 0`, zero errors under `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitAny: true`).
- **`npx.cmd vitest run` (`BypassSandbox: true`):** **PASSED** (`8` test files passed, `49/49` tests passed including `tests/uiSmoke.test.ts`).
- **`npm.cmd run build` (`BypassSandbox: true`):** **PASSED** (`tsc -b && vite build` produced `dist/index.html`, `dist/assets/index-*.css`, `dist/assets/index-*.js` cleanly; note Vite `realpath` on Windows requires `BypassSandbox: true`, same as `vitest`).
- **`local-qwen` Offloading Note:** Successfully generated `src/components/layout/ClinicalDisclaimerBanner.tsx` via `local-qwen/generate_file` (`verify: PASS`, 0 retries) and reviewed in cloud. Subsequent `local-qwen/generate_file` call for `CyclicRampPanel.tsx` timed out at the 3-minute MCP deadline; per the fallback plan, `CyclicRampPanel.tsx`, `LiveGuardrailRail.tsx`, and `StickySummaryCard.tsx` were authored directly in cloud and verified via `tsc`, `vitest`, and `vite build`.

### 3. Exact Scope & Entry Files for Next Phase (Phase 4)
> **Start Phase 4 in a fresh Antigravity conversation after confirming Phase 3 handoff.**

- **Entry Files to Read First in Phase 4:**
  1. `.antigravity/rules.md`
  2. `docs/HANDOFF.md`
  3. `docs/EXECUTION_PLAN.md` (Phase 4)
  4. `src/types/preferences.ts`
  5. `src/hooks/useLocalStoragePreferences.ts`
  6. `src/hooks/useFormularyProfile.ts`
  7. `src/engine/noteFormatter.ts`
  8. `src/App.tsx`
- **Phase 4 Scope (Shareable Institutional Formulary Manager & Copy-Ready EHR / RD Progress Note Suite):**
  1. Build `src/components/formulary/InstitutionalFormularyModal.tsx`: toggle stocked MCB-PN bags, ILEs, adult AA stocks, Dextrose stocks, `KPhos` strength (`4.4` vs `4.7 mEq K/mL`), adult MVIs, and IBW formula (`hamwi_metric` / `hamwi_us_lb` / `devine`); export/import `.json` profile or copy/load shareable `#formulary=...` base64url hash links with strict zero-PHI validation.
  2. Build `src/components/output/EhrOrderPreview.tsx` & `src/components/output/ProgressNoteBuilder.tsx` (customizable `localStorage`-cached `NoteTemplateStatements` editor + 1-click Copy Standardized ASPEN EHR Order Summary & RD ADIME/SOAP Progress Note).
  3. Add `tests/zeroPhiAndFormularyShare.test.ts` verifying zero PHI keys in storage/exports and `.json` / `#formulary=` URL-hash round-trip integrity.

---

## Phase 2 Summary (Archived Reference)

### 1. Completed Phase & Summary of Files Created/Modified
- **Completed Phase:** **Phase 2** — *Pure Clinical Calculation, Salt Balancing & Safety Guardrail Engine (`src/engine/` + Vitest Suite)*.
- **Pure Calculation Engine (`src/engine/` — 100% Cloud-Authored, Zero React Imports, Zero `any`):**
  - `src/engine/anthropometrics.ts` — Unit conversions (`lbToKg`, `lbOzToKg`, `kgToLb`, `inToCm`, `cmToIn`), BMI, Mosteller BSA, Hamwi (`hamwi_metric`, `hamwi_us_lb`) & `devine` IBW (supporting `<60 in` & `>=60 in`), `AdjBW` (`0.25` / `0.40`), Holliday-Segar maintenance fluid (pediatric & age-adjusted adult), and dosing weight selection.
  - `src/engine/concomitantDeductions.ts` — Propofol 1% (`1.1 kcal/mL`, `0.10 g/mL`, `15 mmol/L` P, `10.8 mg LA/mL`), Clevidipine (`2.0 kcal/mL`, `0.20 g/mL`, `15 mmol/L` P, `21.6 mg LA/mL`), and `D5W` continuous carrier deductions (`50 g/L`, `3.4 kcal/g`).
  - `src/engine/dosingTargets.ts` — Continuous & instantaneous GIR (`mg/kg/min`), inverse GIR, cohort-stratified adult/obese/CRRT/refeeding & pediatric/NICU dosing targets, pediatric MVI (`FDA PI` vs `ASPEN/NAG-AMA`), and trace element / cholestasis hold logic.
  - `src/engine/efadCheck.ts` — Product-specific EFAD thresholds (`Intralipid`/`Nutrilipid` `0.0041`, `SMOFlipid` `0.0126`, `Clinolipid` `0.0123`, preterm `SMOFlipid >= 2.2 g/kg/d`, `Omegaven >= 1.0 g/kg/d`), weekly averaging, and concomitant SO-ILE LA inclusion.
  - `src/engine/mcbCalculator.ts` — 2-chamber MCB (`Clinimix`/`Clinimix E`) 4-driver sizing (`energy`, `protein`, `dextrose`, `volume`) + 3-chamber MCB (`Kabiven`/`Perikabiven`) full/partial bag calculator with dual hydrous/anhydrous dextrose & PI rate limits.
  - `src/engine/electrolyteBalancer.ts` — 5-step salt balancer (`KPhos 4.4k`/`4.7k` -> `NaPhos` auto-split/switch, `HCO3-`-driven `Cl:Acetate` split, `MgSO4 50%`, `Ca Gluconate 10%`), intrinsic AA acetate/chloride, `ELCYS` `0.285 mEq Cl-/mL` acid load, and raw/albumin-corrected Anion Gap.
  - `src/engine/osmolarity.ts` — Dual exact USP stock-volume osmolarity and ASPEN empirical bedside check, Y-site effective osmolarity, and peripheral `mOsm/hr` rate check.
  - `src/engine/customCompounding.ts` — Custom `2-in-1` & `3-in-1 TNA` stock volumes, `SWFI` diluent, `VOLUME_EXCEEDED_BY_SOLUTES` check, final `%AA`/`%Dex`/`%Lipid`, and exact lipid energy (`Omegaven 10% = 1.12 kcal/mL`).
  - `src/engine/compatibilityScreen.ts` — AA%-stratified Ca-Phos solubility screening (20% tightened in TNA, `CaCl2` MCB block) + 3-in-1 TNA hard contraindications, divalent `Ca+Mg < 20 mEq/L`, and manufacturer-specific `SMOFlipid`/`Clinolipid`/`Intralipid` bounds.
  - `src/engine/cyclingCalculator.ts` — Stanford/ASPEN 2-hr ramp (`F = V / (4T - 10)`), 1-hr half-rate taper (`P = V / (T - 1)`), pump rounding (`<1%` error), and peak GIR/ILE/K+ rate checks.
  - `src/engine/insulinTitration.ts` — `BG > 300` hold, Day-1 ICR matrix, Day-2 `(PNi + CFi)` titration & CHO scaling, and preterm neonate insulin advisory.
  - `src/engine/safetyGuardrails.ts` — All 20 `SafetyAlertCode` rules (`HARD_STOP`, `CRITICAL_WARNING`, `CLINICAL_ADVISORY`, `INFO`) + `getUniversalAdministrationStandards`.
  - `src/engine/noteFormatter.ts` & `src/engine/index.ts` — Zero-PHI EHR Order Summary & RD Progress Note formatters and barrel export.
- **Vitest Test Suite (`tests/`):**
  - `tests/goldenCases.test.ts` — All 12 scenarios (`GC-01`–`GC-12`, including subcases A/B/C) verified within `±0.01` (`g`, `mL`, `mEq`, `mmol`, `mg/kg/min`, `mL/hr`) and `±1` (`kcal`, `mOsm/L`).
  - `tests/anthropometrics.test.ts`, `tests/electrolyteBalancer.test.ts`, `tests/compatibilityAndTna.test.ts`, `tests/cyclingAndInsulin.test.ts`, `tests/safetyGuardrails.test.ts`.

### 2. Verification Proof
- **`npx.cmd tsc --noEmit`:** **PASSED** (`exit code 0`, zero errors under `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitAny: true`).
- **`npx.cmd vitest run` (`BypassSandbox: true`):** **PASSED** (`7` test files passed, `48/48` tests passed across `catalogIntegrity.test.ts`, `goldenCases.test.ts`, `anthropometrics.test.ts`, `electrolyteBalancer.test.ts`, `compatibilityAndTna.test.ts`, `cyclingAndInsulin.test.ts`, and `safetyGuardrails.test.ts`).
- **`local-qwen` Offloading Note:** Attempted `local-qwen/generate_file` (1 concurrent call, short prompt) for `tests/anthropometrics.test.ts` with both `verify: true` and `verify: false`; both timed out at the 3-minute MCP deadline. Per the Phase 2 fallback plan, all 5 targeted unit test files were authored directly in cloud and verified via `tsc --noEmit` + `vitest run`.

### 3. Exact Scope & Entry Files for Next Phase (Phase 3)
> **Start Phase 3 in a fresh Antigravity conversation after confirming Phase 2 handoff.**

- **Entry Files to Read First in Phase 3:**
  1. `.antigravity/rules.md`
  2. `docs/HANDOFF.md`
  3. `docs/EXECUTION_PLAN.md` (Section 1 & Phase 3)
  4. `src/types/index.ts`
  5. `src/data/index.ts`
  6. `src/engine/index.ts`
- **Phase 3 Scope (Clinician-First Hospital Workstation UI — `<5-Minute` Adult `v1.0` Workflow):**
  1. Build responsive 2-column hospital-workstation layout (`src/App.tsx`, `src/main.tsx`, Tailwind v4 styling + browser-matched toggleable Dark Mode using `pn_helper_prefs_v1`).
  2. Implement Patient Assessment & Readiness Card (`src/components/patient/`): dual `lb`/`kg` & `in`/`cm` inputs, IBW/AdjBW selector, BMP/Mg/Phos/TG/Bili/AlkPhos/BG quick-entry pills, and Propofol/Clevidipine/D5W deduction drawer.
  3. Implement Regimen Builder (`src/components/regimen/`, `src/components/electrolytes/`, `src/components/cycling/`, `src/components/safety/`, `src/components/output/`): instant switching between Filtered Institutional MCB-PN and Custom `2-in-1` / `3-in-1 TNA`, interactive 5-step Salt Balancer (`HCO3-`-driven `Cl:Acetate` slider + intrinsic AA acetate readout), Additives & Insulin Titration Calculator, Stanford/ASPEN Cycling Ramp Calculator, and Sticky Summary + Live Safety Guardrail Rail.

---

## Phase 1 Summary (Archived Reference)

### 1. Completed Phase & Summary of Files Created/Modified
- **Completed Phase:** **Phase 1** — *Project Scaffolding, Strict Domain Types & Verified Formulary Data (`v1.0` + `v1.1`-ready schemas)*, following user clinical sign-off on Phase 0 (`C-01`–`C-16`).
- **Offloading Documentation Updates (`devstral` $\to$ `local-qwen`, up to 2 concurrent tasks):**
  - `C:\Users\bryan\.gemini\config\rules\devstral-offload.md` — Replaced `local-devstral/ask_devstral` with `local-qwen` (`generate_file`, `edit_file`, `usage_summary`), updated concurrency limit to **up to 2 concurrent calls**, and noted workspace rule precedence.
  - `.antigravity/rules.md` & `.agents/.antigravity/rules.md` — Updated Section 4 concurrency limit from sequential (`1 at a time`) to **up to 2 concurrent `local-qwen` calls**.
  - `.agents/.antigravity/local-offload.md` — Updated file references (`src/types/pn.ts`, `docs/CLINICAL_SPEC.md`), added 2-concurrent-call limit, and noted `.antigravity/rules.md` precedence (never offload `src/engine/` or `src/types/`).
  - `docs/EXECUTION_PLAN.md` — Updated Phase 2 Vitest boilerplate offloading note to `(up to 2 concurrent calls)`.
- **Phase 1 Files Created:**
  - `LICENSE` — Full `Apache-2.0` license text.
  - `package.json` & `package-lock.json` — `React 19`, `Vite 6`, `TypeScript 5.8`, `Tailwind CSS v4` (`@tailwindcss/vite`), `lucide-react`, and `Vitest 3.2`.
  - `tsconfig.json` — `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitAny: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `resolveJsonModule: true`.
  - `vite.config.ts` — Vite + React + Tailwind v4 + Vitest (`environment: 'node'`, `tests/**/*.test.ts`).
  - `index.html` — Zero-telemetry HTML5 shell with flash-free dark-mode initialization (`pn_helper_prefs_v1` / `prefers-color-scheme`).
  - `src/types/pn.ts`, `src/types/formulary.ts`, `src/types/safety.ts`, `src/types/preferences.ts`, `src/types/index.ts` — Strict unit-suffixed TypeScript domain interfaces (`dextroseHydrousGrams`, `phosphorusMmol`, `potassiumMeq`, `girMgKgMin`, `osmolarityMOsmPerL`) authored 100% in cloud with zero `any`.
  - `src/data/mcbCatalog.ts`, `src/data/ileCatalog.ts`, `src/data/micronutrientCatalog.ts`, `src/data/baseStocksCatalog.ts`, `src/data/dosingGuidelines.ts`, `src/data/index.ts` — Strongly typed US FDA DailyMed PI product catalogs and ASPEN adult (`v1.0`) + pediatric/NICU (`v1.1`) dosing matrices.
  - `tests/catalogIntegrity.test.ts` — Automated deep-equality & clinical invariant test suite against `docs/MANUFACTURER_SPECS.json`.

### 2. Verification Proof
- **`npx.cmd tsc --noEmit`:** **PASSED** (`exit code 0`, zero errors under `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitAny: true`).
- **`npx.cmd vitest run`:** **PASSED** (`1` test file passed, `13/13` tests passed in `tests/catalogIntegrity.test.ts`), verifying:
  - `100%` deep equality of `CATALOG_METADATA`, `MCB_2_CHAMBER_CATALOG` (`14` products), `MCB_3_CHAMBER_CATALOG` (`2` families, `7` bags), `ILE_CATALOG` (`6` products), `MULTIVITAMIN_CATALOG` (`4` products), `TRACE_ELEMENT_CATALOG` (`7` products), `COMPOUNDING_BASE_STOCKS` (`9` stocks), `ELECTROLYTE_CONCENTRATES` (`9` salts), and `COMMON_ADDITIVES_AND_CONCOMITANT_LIPIDS` (`11` entries) with `docs/MANUFACTURER_SPECS.json`.
  - Zero non-US brands (`Olimel`, `SmofKabiven`, `Numeta`, `Nutriflex`, `Finomel`, `Triomel`).
  - Critical FDA PI invariants (`Omegaven 10%` `1.12 kcal/mL`, both `kphos-3mmol-4.4k` and `kphos-3mmol-4.7k`, `ELCYS` `0.285 mEq Cl-/mL` & `tnaCompatible: false`, all `17` `PatientCohort` values covered, `5` `HCO3-` `Cl:Acetate` brackets).
- **`local-qwen` Offloading Note:** Attempted `local-qwen/generate_file` for `mcbCatalog.ts` and `ileCatalog.ts` (2 concurrent calls); both returned `400 Bad Request` from `http://127.0.0.1:1235/v1/chat/completions` due to the 1,263-line `MANUFACTURER_SPECS.json` context size. Per the fallback plan, all 4 JSON-to-TS catalog modules were authored directly in cloud and verified 100% against `docs/MANUFACTURER_SPECS.json` via Vitest.
- **Windows Execution Note:** PowerShell ExecutionPolicy blocks `npm.ps1` / `npx.ps1`; always use `npm.cmd` and `npx.cmd`. `vitest` requires `BypassSandbox: true` on Windows due to sandbox `realpath` `EPERM` on `node_modules\vitest\dist\spy.js`.

---

## Phase 0 Summary (Archived Reference)
- **Completed Phase:** **Phase 0** — *Clinical Architecture, Reference Audit & Dual Verification (Planning Only)*.
- **Clinical Sign-Off:** **Approved by user** (`C-01`–`C-16` locked in).
- **Reference Audit:** `59/59` allowed files in `_reference_docs/` parsed and sanitized; `7/7` excluded files (`5` `~$*` + `2` `*-SP.pdf`) verified 0 bytes read; `12` golden cases (`GC-01`–`GC-12`) verified in `docs/GOLDEN_CASES.md`.

---

## Key Clinical & Architectural Decisions Locked In (Do Not Re-Litigate)
- **License, Scope & Privacy:** `Apache-2.0`, USA-only (`ASPEN` + `US FDA DailyMed`), 100% static client-side Cloudflare Pages app, zero PHI, zero backend, zero telemetry.
- **Release Staging:** **`v1.0` Adult PN** (Phases 1–5) $\longrightarrow$ **`v1.1` Pediatric & Term/Preterm NICU PN** (Phase 6), with unified strict unit-suffixed TypeScript domain types (`dextroseHydrousGrams`, `phosphorusMmol`, `potassiumMeq`, `girMgKgMin`, `osmolarityMOsmPerL`).
- **Binding Conflict Resolutions (`C-01`–`C-16` in `docs/SOURCE_AUDIT.md`):**
  1. Universal **single `1.2-micron` filter** across all PN types (`C-01`).
  2. Current FDA pediatric/neonatal approvals for **`SMOFlipid 20%` (03/2022)** and **`Clinolipid 20%` (2024)** (`C-02`); **`Kabiven` & `Perikabiven`** adult-indicated with `< 2 years` hard block (`C-03`).
  3. **2023 ASPEN Preterm AA limits:** initial `≤ 3.0 g/kg/d`, maximal target `3.0–3.5 g/kg/d` (`C-04`).
  4. **`Omegaven 10%` exact `1.12 kcal/mL`** and correction of `Clinimix calculation sheet.xlsx` hardcoded `Lipid_g * 10` bug (`C-05`).
  5. Dual **`dextroseHydrousGrams`** and **`dextroseAnhydrousGrams`** tracking for MCBs (`C-06`).
  6. Dual **`Potassium Phosphates Injection, USP`** formulary option: **`4.4 mEq K / 3 mmol P`** (default) vs. **`4.7 mEq K / 3 mmol P`** (`C-07`).
  7. **`ELCYS` `22 mg/g AA`** FDA-labeled default with `30/40 mg/g AA` solubility-curve option + `0.285 mEq Cl-/mL` acid-load accounting (`C-08`).
  8. Pediatric MVI **`FDA PI` vs. `ASPEN/NAG-AMA`** preference toggle (`C-09`); `Tralement`/`Multrys` zero-Cr defaults (`C-10`).
  9. **PPN `≤ 900 mOsm/L`** hard ceiling + **Midline `850–900 mOsm/L`** advisory (`C-11`).
  10. **`12-hour` max hang time** per container for separate ILE (split into 2 containers q12h if >12 h) vs. **`24-hour` max** for TNA / 2-in-1 (`C-12`); dual FDA PI & ASPEN ILE rate caps (`C-13`).
  11. **2020 ASPEN Refeeding Protocol:** Day-1 `10–20 kcal/kg/d` & `100–150 g` (`≤ 100 g` severe) CHO including IV drips + `Thiamine 100 mg` (`C-14`).
  12. **ICU SO-ILE restriction** (`< 1 g/kg/d` or `≤ 100 g/wk`) when pure SO-ILE is used (`C-15`).
  13. **Cholestasis Trace Hold:** Hold `Tralement`/`Multrys` (`Cu`/`Mn`) **ONLY** when `Direct Bili > 2.0 mg/dL` or `Total Bili ≥ 2.5 mg/dL`; **retain full trace elements** in isolated Alk Phos elevation (`GC-07`).
- **Shareable Institutional Formulary:** `localStorage`-only preferences (`pn_helper_prefs_v1`) + portable `.json` export/import and compact `#formulary=...` URL-hash sharing.
- **Strict `local-qwen` Boundary:** Cloud-only for `src/types/`, `src/engine/`, stateful UX, and clinical/security reviews; `local-qwen` permitted (up to 2 concurrent calls) only for mechanical JSON-to-TS catalog formatting, Vitest golden-case boilerplate, and mechanical Tailwind/ARIA passes with mandatory `tsc --noEmit` + `vitest run` + cloud numeric diff verification.

---

## Exact Scope & Entry Files for Next Phase (Phase 2)
> **Start Phase 2 in a fresh Antigravity conversation after confirming Phase 1 handoff.**

- **Entry Files to Read First in Phase 2:**
  1. `.antigravity/rules.md`
  2. `docs/HANDOFF.md`
  3. `docs/CLINICAL_SPEC.md`
  4. `docs/GOLDEN_CASES.md`
  5. `src/types/index.ts`
  6. `src/data/index.ts`
- **Phase 2 Scope (Pure Calculation, Salt Balancing & Safety Guardrail Engine):**
  1. Author **100% in cloud** (zero React imports, zero `local-qwen` offloading) all pure TypeScript modules in `src/engine/`:
     - `anthropometrics.ts`, `dosingTargets.ts`, `concomitantDeductions.ts`, `efadCheck.ts`, `mcbCalculator.ts`, `customCompounding.ts`, `electrolyteBalancer.ts`, `osmolarity.ts`, `compatibilityScreen.ts`, `cyclingCalculator.ts`, `insulinTitration.ts`, `safetyGuardrails.ts`, `noteFormatter.ts`, and `index.ts`.
  2. Implement `tests/goldenCases.test.ts` covering all **12 scenarios (`GC-01`–`GC-12`)** in `docs/GOLDEN_CASES.md` plus targeted unit tests (`anthropometrics.test.ts`, `electrolyteBalancer.test.ts`, `compatibilityAndTna.test.ts`, `cyclingAndInsulin.test.ts`, `safetyGuardrails.test.ts`). Repetitive test-case boilerplate may use `local-qwen` (up to 2 concurrent calls) with mandatory cloud threshold review.
  3. Run `npx.cmd tsc --noEmit` and `npx.cmd vitest run`, then update `docs/HANDOFF.md` for Phase 2 completion.
