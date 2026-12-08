# Phase 1–6 Master Execution Plan (`docs/EXECUTION_PLAN.md`)

**Project:** USA-Only FOSS Parenteral Nutrition Decision-Support & Ordering Calculator (`Apache-2.0`)  
**Stack:** `TypeScript 5.x (strict)` · `React 19` · `Vite` · `Tailwind CSS v4` · `Vitest` + `React Testing Library` · `Cloudflare Pages` (100% Static, Zero-PHI, Zero-Backend)  
**Release Scope:** **`v1.0` Adult PN** (Phases 1–5) $\longrightarrow$ **`v1.1` Pediatric & Term/Preterm NICU PN** (Phase 6)

---

## 1. Planned Repository File Tree

```text
tpn-helper/
├── .antigravity/
│   └── rules.md                          # [Phase 0 Done] Binding clinical, USA-only, zero-PHI & Qwen rules
├── .antigravityignore                    # [Phase 0 Done] Blocks _reference_docs/ from deployment
├── .gitignore                            # [Phase 0 Done] Blocks _reference_docs/ & Office binaries from Git
├── LICENSE                               # [Phase 1] Apache License 2.0
├── index.html                            # [Phase 1] Zero-telemetry HTML shell w/ flash-free dark-mode init
├── package.json                          # [Phase 1] React, Vite, Tailwind, Lucide icons, Vitest
├── tsconfig.json                         # [Phase 1] strict: true, noUncheckedIndexedAccess: true, noImplicitAny: true
├── vite.config.ts                        # [Phase 1] Static Cloudflare Pages build + Vitest config
├── docs/
│   ├── SOURCE_AUDIT.md                   # [Phase 0 Done] 59 parsed docs, exclusions, 16 resolved conflicts
│   ├── CLINICAL_SPEC.md                  # [Phase 0 Done] Dual-verified equations, dosing & guardrails
│   ├── MANUFACTURER_SPECS.json           # [Phase 0 Done] 100% FDA DailyMed PI US product tables
│   ├── GOLDEN_CASES.md                   # [Phase 0 Done] 12 hand-calculated golden test scenarios
│   └── EXECUTION_PLAN.md                 # [Phase 0 Done] Phase 1–6 architecture, types & offload matrix
├── src/
│   ├── types/
│   │   ├── pn.ts                         # Core patient, anthropometric, order, compounding & cyclic types
│   │   ├── formulary.ts                  # Strictly typed MCB, ILE, MVI, Trace, Stock & Additive interfaces
│   │   ├── safety.ts                     # Guardrail alert codes, severity tiers & Ca-Phos/TNA status types
│   │   └── preferences.ts                # Clinician UI, note template & shareable institutional formulary types
│   ├── data/
│   │   ├── mcbCatalog.ts                 # Typed Clinimix, Clinimix E, Kabiven & Perikabiven catalog
│   │   ├── ileCatalog.ts                 # Typed SMOFlipid, Clinolipid, Intralipid, Nutrilipid & Omegaven catalog
│   │   ├── micronutrientCatalog.ts       # Typed Infuvite/M.V.I., Tralement, Multrys & single-entity traces
│   │   ├── baseStocksCatalog.ts          # Typed D70/D50/SWFI, AA stocks, electrolyte salts & additives
│   │   └── dosingGuidelines.ts           # ASPEN cohort dosing ranges (Adult v1.0 + Peds/NICU v1.1)
│   ├── engine/                           # 100% PURE DETERMINISTIC TYPESCRIPT (ZERO REACT IMPORTS)
│   │   ├── anthropometrics.ts            # Unit conversions, BMI, Mosteller BSA, Hamwi/Devine IBW, AdjBW
│   │   ├── dosingTargets.ts              # Cohort kcal/AA/GIR/ILE/fluid/electrolyte target ranges
│   │   ├── concomitantDeductions.ts      # Propofol (1.1 kcal/mL), Clevidipine (2.0 kcal/mL) & D5W deductions
│   │   ├── efadCheck.ts                  # Product-specific LA/ALA & g/kg EFAD prevention checks
│   │   ├── mcbCalculator.ts              # 2CB (Energy/Protein/Dex/Volume) & 3CB sizing + bag/rate math
│   │   ├── customCompounding.ts          # 2-in-1 & 3-in-1 TNA stock mL, SWFI q.s. & final % w/v math
│   │   ├── electrolyteBalancer.ts        # 5-step P -> K -> Na -> Mg -> Ca & HCO3- Cl:Acetate salt solver
│   │   ├── osmolarity.ts                 # Dual stock-volume mOsm/L + ASPEN empirical check
│   │   ├── compatibilityScreen.ts        # AA%-stratified Ca-Phos envelope & brand-specific TNA bounds
│   │   ├── cyclingCalculator.ts          # Stanford/ASPEN F=V/(4T-10) & 1-hr half-rate + peak GIR/ILE/K checks
│   │   ├── insulinTitration.ts           # Initial ICR & Day-2+ (PNi + CFi) titration engine
│   │   ├── safetyGuardrails.ts           # Master deterministic evaluator emitting prioritized SafetyAlert[]
│   │   └── noteFormatter.ts              # Copy-ready EHR Order Table + customizable RD ADIME/SOAP note builder
│   ├── hooks/
│   │   ├── useLocalStoragePreferences.ts # Zero-PHI localStorage persistence & schema migration
│   │   ├── useFormularyProfile.ts        # Active institutional formulary filtering + JSON/URL export/import
│   │   └── useTheme.ts                   # Browser prefers-color-scheme sync + manual light/dark toggle
│   ├── components/
│   │   ├── layout/                       # Header, ThemeToggle, FormularyDrawerTrigger, ClinicalDisclaimerBanner
│   │   ├── patient/                      # PatientAssessmentCard (Weight/Height/Labs/Access/Condition/Concomitant)
│   │   ├── regimen/                      # ModeSelector (MCB vs Custom 2-in-1 vs 3-in-1), MacroSliders, ProductPicker
│   │   ├── electrolytes/                 # SaltBalancerPanel, Hco3RatioSlider, IntrinsicAcetateBadge, AdditivesCard
│   │   ├── cycling/                      # CyclicRampPanel (2-hr Stanford vs 1-hr taper schedule + peak badges)
│   │   ├── safety/                       # LiveGuardrailRail (Hard Stops, Critical Warnings, Advisories, Ca-Phos/TNA)
│   │   ├── output/                       #StickySummaryCard, EhrOrderPreview, ProgressNoteBuilder (1-click copy)
│   │   └── formulary/                    # InstitutionalFormularyModal (Toggle org products, Export/Import JSON/Link)
│   ├── App.tsx
│   └── main.tsx
└── tests/
    ├── goldenCases.test.ts               # Exact assertions for all 12 scenarios in docs/GOLDEN_CASES.md
    ├── anthropometrics.test.ts
    ├── electrolyteBalancer.test.ts
    ├── compatibilityAndTna.test.ts
    ├── cyclingAndInsulin.test.ts
    ├── safetyGuardrails.test.ts
    └── zeroPhiAndFormularyShare.test.ts  # Verifies zero PHI keys in storage/exports & URL/JSON round-trip
```

---

## 2. Core TypeScript Domain Architecture (`src/types/`)

All numeric properties carry **explicit clinical unit suffixes** to make unit-confusion bugs (`mEq` vs `mmol`, `g` vs `mg`, `hydrous` vs `anhydrous` dextrose) impossible at compile time:

```typescript
// src/types/pn.ts (Preview — Authored 100% in Cloud in Phase 1)
export type PatientCohort =
  | 'adult_stable'
  | 'adult_icu_sepsis_trauma'
  | 'adult_tbi'
  | 'adult_burns'
  | 'adult_open_abdomen'
  | 'adult_high_output_ecf'
  | 'adult_obese'
  | 'adult_aki'
  | 'adult_ckd_hd'
  | 'adult_crrt'
  | 'adult_hepatic'
  | 'adult_heart_failure'
  | 'adult_refeeding_risk'
  // Reserved for v1.1 (Phase 6) — zero breaking schema changes:
  | 'adolescent_11_17y'
  | 'pediatric_1_10y'
  | 'term_neonate_infant'
  | 'preterm_neonate';

export type VascularAccessRoute = 'peripheral' | 'midline' | 'central';
export type PnDeliveryModality = 'mcb_2chamber' | 'mcb_3chamber' | 'custom_2in1' | 'custom_3in1_tna';
export type McbSizingMethod = 'energy' | 'protein' | 'dextrose' | 'volume';
export type CyclingProtocol = 'continuous_24h' | 'stanford_2hr_ramp' | 'adult_1hr_halfrate';
export type AllergenFlag = 'egg' | 'soybean' | 'peanut' | 'fish';

export interface PatientClinicalContext {
  cohort: PatientCohort;
  ageYears: number;                 // Fractional for <2 yr in v1.1; >=18 in v1.0 Adult UI
  gestationalAgeWeeks?: number;     // v1.1 Preterm NICU
  sex: 'male' | 'female';
  actualWeightKg: number;
  dosingWeightBasis: 'actual' | 'dry' | 'ibw' | 'adjusted_0.25' | 'adjusted_0.40';
  effectiveDosingWeightKg: number;
  heightCm: number;
  route: VascularAccessRoute;
  allergies: AllergenFlag[];
  labs: {
    sodiumMeqPerL?: number;
    potassiumMeqPerL?: number;
    chlorideMeqPerL?: number;
    bicarbonateMeqPerL?: number;    // Serum CO2 / HCO3- on BMP -> drives Cl:Acetate suggestion
    calciumMgPerDl?: number;
    ionizedCalciumMgPerDl?: number;
    phosphorusMgPerDl?: number;     // MANDATORY mg/dL lab vs mmol/day PN order separation!
    magnesiumMgPerDl?: number;
    glucoseMgPerDl?: number;
    bunMgPerDl?: number;
    creatinineMgPerDl?: number;
    triglyceridesMgPerDl?: number;
    totalBilirubinMgPerDl?: number;
    directBilirubinMgPerDl?: number;
    alkalinePhosphataseUPerL?: number;
    ggtUPerL?: number;
    albuminGPerDl?: number;
    hba1cPercent?: number;
  };
  concomitantInfusions: {
    propofol1PctRateMlHr: number;
    propofolHoursPerDay: number;
    clevidipineRateMlHr: number;
    clevidipineHoursPerDay: number;
    dextrose5PctCarrierMlDay: number;
  };
}

export interface ElectrolyteTargets {
  sodiumMeq: number;
  potassiumMeq: number;
  calciumMeq: number;
  magnesiumMeq: number;
  phosphorusMmol: number;           // Strictly mmol — never mEq!
  chlorideToAcetateRatioPct: number; // 0 (all Acetate) to 100 (all Chloride), e.g., 50 = 50:50
  preferSodiumPhosphate: boolean;
}
```

### Shareable Institutional Formulary & Clinician Preferences (`src/types/preferences.ts`)
To satisfy the clinician customizability & organization-sharing mandate with **zero server-side state**:
```typescript
export interface InstitutionalFormularyProfile {
  schemaVersion: 1;
  profileName: string;              // e.g., "Community Hospital Formulary" (sanitized user label, zero PHI)
  enabledMcbIds: string[];          // Subset of Clinimix / Clinimix E / Kabiven / Perikabiven IDs
  enabledIleIds: string[];          // Subset of SMOFlipid / Clinolipid / Intralipid / Nutrilipid / Omegaven
  defaultAdultAaStockId: string;    // e.g., 'clinisol-15' | 'plenamine-15' | 'travasol-10' | 'prosol-20'
  defaultDextroseStockId: string;   // 'dextrose-70' | 'dextrose-50'
  potassiumPhosphateStockId: 'kphos-3mmol-4.4k' | 'kphos-3mmol-4.7k';
  defaultAdultMviId: 'infuvite-adult' | 'mvi-adult' | 'mvi-12-no-vit-k';
  defaultTraceId: 'tralement';
  ibwFormula: 'hamwi_metric' | 'hamwi_us_lb' | 'devine';
  noteTemplateStatements: {
    headerStatement: string;
    indicationPrefix: string;
    monitoringStatement: string;
    filterAndHangTimeFooter: string;
    pharmacyVerificationDisclaimer: string;
  };
}
```
- **Sharing Mechanism:** Stored locally in `localStorage` (`pn_helper_prefs_v1`). Clinicians can export a `.json` formulary preset file OR copy a compact, base64url-encoded `#formulary=...` share link so an entire RD department can adopt their hospital's exact stocked products and progress-note format in 1 click—with **zero backend** and **zero PHI**!

---

## 3. Phase-by-Phase Implementation Plan (Phases 1–6)

### Phase 1 — Project Scaffolding, Strict Domain Types & Verified Formulary Data (`v1.0`)
1. Initialize Vite + React + TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) + Tailwind CSS + Vitest + Apache-2.0 `LICENSE`.
2. Author all `src/types/*.ts` interfaces in cloud.
3. Populate `src/data/*.ts` directly from verified `docs/MANUFACTURER_SPECS.json` and `docs/CLINICAL_SPEC.md`, plus write schema-integrity tests verifying every product constant against `docs/MANUFACTURER_SPECS.json`.

### Phase 2 — Pure Clinical Calculation, Salt Balancing & Safety Guardrail Engine (`v1.0` + `v1.1` Engine Core)
1. Implement all pure TypeScript modules in `src/engine/` (`anthropometrics`, `dosingTargets`, `concomitantDeductions`, `efadCheck`, `mcbCalculator`, `customCompounding`, `electrolyteBalancer`, `osmolarity`, `compatibilityScreen`, `cyclingCalculator`, `insulinTitration`, `safetyGuardrails`, `noteFormatter`).
2. Implement `tests/goldenCases.test.ts` covering all **12 scenarios (`GC-01`–`GC-12`)** in `docs/GOLDEN_CASES.md` plus boundary/edge unit tests (`100%` branch coverage on safety guardrails).

### Phase 3 — Clinician-First Hospital Workstation UI (`<5-Minute` Adult `v1.0` Workflow)
1. Build responsive 2-column hospital-workstation layout (left: rapid clinical workflow cards; right: sticky real-time Macro/Electrolyte/Osmolarity/Rate Summary + Live Safety Guardrail Rail) with browser-matched toggleable Dark Mode.
2. Implement Patient Assessment & Readiness Card (dual `lb`/`kg` & `in`/`cm` inputs, IBW/AdjBW selector, BMP/Mg/Phos/TG/Bili/AlkPhos/BG quick-entry pills, Propofol/Clevidipine/D5W deduction drawer).
3. Implement Regimen Builder supporting instant switching and side-by-side comparison between **Filtered Institutional MCB-PN** (`Clinimix`/`Clinimix E`/`Kabiven`/`Perikabiven` + optional Y-site ILE) and **Custom Compounded PN** (`2-in-1` & `3-in-1 TNA`), interactive 5-step Salt Balancer (`HCO3-`-driven `Cl:Acetate` slider + intrinsic AA acetate readout), Additives & Insulin Titration Calculator, and Stanford/ASPEN Cycling Ramp Calculator.

### Phase 4 — Shareable Institutional Formulary Manager & Copy-Ready EHR / RD Progress Note Suite (`v1.0`)
1. Build `InstitutionalFormularyModal`: toggle stocked MCBs, ILEs, AA stocks, `KPhos` strength (`4.4` vs `4.7 mEq K/mL`), and MVI; export/import `.json` profile or copy shareable `#formulary=...` department link.
2. Build 1-click Copy **Standardized ASPEN EHR Order Summary** (macronutrients in `g/day`, electrolytes as complete salt forms, exact rates, `1.2 µm` filter & `12h`/`24h` hang-time instructions) + customizable **RD Progress Note Generator** (`localStorage`-cached custom template statements).

### Phase 5 — Accessibility, Security/Zero-PHI Audit & Cloudflare Pages Deployment Readiness (`v1.0` Release)
1. Keyboard navigation, ARIA labels on all numeric inputs/sliders/alerts, print-friendly CSS stylesheet, and mobile/tablet breakpoint polish.
2. Automated repository hygiene verification: confirm `_reference_docs/` is untracked, scan bundle for zero institutional/PII strings, verify zero external network calls in production build (`npm run build`), and validate Cloudflare Pages static output (`dist/`).
3. Implement a modular, zero-dependency, block-based progress note system (`src/note-blocks/`) that is intentionally decoupled from PN math so the same core engine can be mirrored in `en-calculator`. Users must be able to: (1) reorder blocks (up/down buttons + optional drag), (2) toggle blocks on/off, (3) edit any built-in block's template using clickable `{{token}}` chips, (4) create/delete custom blocks, (5) reset individual blocks or all blocks to defaults, and (6) export/import note layouts as JSON. Persist in versioned `localStorage` (`pn_note_blocks_v1`) with smart blank-line cleanup for empty optional tokens.

### Phase 6 — `v1.1` Pediatric & Term/Preterm NICU UI Expansion
1. Unlock Pediatric (`1–10 yr`, `11–17 yr`), Term Neonate, and Preterm NICU (`<37 wk`) cohorts in the UI (`lb + oz` / `g` entry, Holliday-Segar fluid card, `g/kg/day` & `mEq/kg/day` ordering mode).
2. Activate NICU/Pediatric UI panels already backed by the verified engine (`GC-11` & `GC-12`): `TrophAmine`/`Premasol` + `ELCYS` L-Cysteine (`22` vs `30/40 mg/g AA` + acid-load check), `Multrys` (`0.3 mL/kg` rounded), `Infuvite Pediatric` (`FDA PI` vs `NAG-AMA` toggle), `Omegaven 10%` (`1.12 kcal/mL`), `Levocarnitine`, neonatal `Heparin` flag, `Ca:P 1.7:1 mg:mg` bone ratio badge, 12-hr divided syringe/container split, and mandatory **Complete Photoprotection** banner.

---

## 4. Strict `local-qwen` (`Qwen 3.6 35B A3B`) Offloading Eligibility Matrix

Per `.antigravity/rules.md` Section 4, `local-qwen` is **NEVER** used when cloud execution is safer, more accurate, or higher quality. Below is the exact task-level gate for Phases 1–6:

| Phase & Module | Execution Target | Rationale & Verification Gate |
| :--- | :---: | :--- |
| **Phase 1:** `src/types/*.ts` & `vite/tsconfig` | **100% CLOUD ONLY** | Domain type safety (`mmol` vs `mEq`, `hydrous` vs `anhydrous`) is the foundation of the entire app. |
| **Phase 1:** `src/data/*Catalog.ts` (formatting `docs/MANUFACTURER_SPECS.json` into typed TS arrays) | **ELIGIBLE (`local-qwen`)** | Purely mechanical JSON-to-TS formatting against existing cloud-written interfaces + `docs/MANUFACTURER_SPECS.json` as `reference_files`. **Gate:** `tsc --noEmit` + automated Vitest deep-equality test against `docs/MANUFACTURER_SPECS.json` + cloud numeric diff review. |
| **Phase 2:** `src/engine/*.ts` (ALL clinical math, salt solver, Ca-Phos, TNA, cycling, insulin, safety guardrails) | **100% CLOUD ONLY** | Clinical formulas and safety logic require zero-defect reasoning; **NEVER** offloaded to local LLM. |
| **Phase 2:** Expanding repetitive Vitest test-case boilerplate (`tests/*.test.ts`) from `docs/GOLDEN_CASES.md` | **ELIGIBLE (`local-qwen`)** | Mechanical translation of already-computed cloud tables in `docs/GOLDEN_CASES.md` into `describe/it/expect` blocks (up to 2 concurrent calls). **Gate:** `npx vitest run` + cloud review of every `expect(...)` threshold. |
| **Phase 3 & 4:** Core stateful UX (`App.tsx`, `RegimenBuilder`, `SaltBalancer`, `FormularyShare` encode/decode, `NoteFormatter`) | **100% CLOUD ONLY** | Multi-component clinical state synchronization, `<5-min` UX ergonomics, and security-sensitive import validation stay in cloud. |
| **Phase 3 & 4:** Repetitive presentational UI shells, ARIA attribute passes, or static reference tables (`GiFluidLossTable`, `VitaminBreakdownModal`) | **ELIGIBLE (`local-qwen`)** | Time-for-tokens mechanical Tailwind/ARIA scaffolding cloned from a cloud-authored template component. **Gate:** `tsc --noEmit` + Vitest component render test + cloud UX/copy review. |
| **Phase 5 & 6:** Security/Zero-PHI audit, NICU clinical rules & final verification | **100% CLOUD ONLY** | High-risk neonatal safety logic and final regulatory/privacy verification stay strictly in cloud. |

---

## 5. Clinical Sign-Off Checklist for User Review (Before Starting Phase 1)

1. **Scope & Staging (`v1.0` Adult $\to$ `v1.1` Peds/NICU):** Confirm agreement with building the unified type/engine foundation now while focusing the Phase 3–5 UI on streamlined **Adult `v1.0`**, followed by **Pediatric + NICU `v1.1`** in Phase 6.
2. **Resolved Discrepancies (`docs/SOURCE_AUDIT.md` C-01 through C-16):** Confirm agreement with the 16 clinical/PI conflict resolutions—particularly:
   - Universal **`1.2-micron` filter** across all PN types (`C-01`),
   - Dual **`KPhos` formulary toggle** (`4.4 mEq K / 3 mmol P` default vs `4.7 mEq K / 3 mmol P`, `C-07`),
   - Hard PPN ceiling at **`≤ 900 mOsm/L`** with Midline advisory at **`850–900 mOsm/L`** (`C-11`),
   - Cholestasis `Cu`/`Mn` trace hold **ONLY when bilirubin is elevated** (`Direct > 2.0` or `Total ≥ 2.5 mg/dL`) and **keeping full trace elements in isolated Alk Phos elevation** (`C-16` / `GC-07`).
3. **Shareable Institutional Formulary Design:** Confirm agreement with `localStorage` caching + **1-click JSON preset export/import & `#formulary=...` URL-hash link sharing** for zero-server organization-wide formulary sharing.


