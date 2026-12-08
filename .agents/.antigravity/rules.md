# PN-Calculator — Antigravity Project Rules

> Canonical workspace rules mirrored from `.antigravity/rules.md`. See `.antigravity/rules.md` as the primary Phase 0 deliverable.

## 0.5. Rule Precedence & User Escalation Supremacy
- If contradicting rules exist between this document and any global or other workspace rule files (including global offloading rules), **refer to this document first**. If still unclear, **refer to the user**.
- **Zero "Fringe" Assumptions:** Whenever any clinical specification, manufacturer Prescribing Information (PI) value, dosing boundary, or compatibility threshold is ambiguous or unclear even after cloud verification against ASPEN guidelines and FDA DailyMed PIs, **STOP and flag it for user verification before encoding**. Apply this rule to all cases—there are no cases that are "fringe" for the cloud agent without final say from the user.

## 1. Clinical Accuracy & Dual-Verification Mandate (ZERO TOLERANCE)
- **ASPEN Primary Clinical Authority:** Weight official ASPEN guidelines and position papers as primary clinical authority, prioritizing latest updates (2024 International PN Safety & Quality Summit, 2023 Preterm Infant Guidelines, 2023 Early vs. Delayed EN/PN, 2021 Updated In-Line Filter Position Paper, 2021 Neonatal Photoprotection Position Paper, 2020/2021 Adult & Pediatric ILE Safety Recommendations, 2020 PN Dosing 1-Sheet, 2017 PN Appropriateness, 2014 PN Safety Consensus & Ordering/Compounding Clinical Guidelines, and Longhurst/ASPEN Cycling Guidelines).
- **100% Manufacturer PI Verification:** Every MCB-PN bag (`Clinimix`, `Clinimix E`, `Kabiven`, `Perikabiven`), ILE (`Intralipid`, `Nutrilipid`, `Clinolipid`, `SMOFlipid`, `Omegaven`), MVI (`Infuvite Adult`, `Infuvite Pediatric`, `M.V.I. Adult`, `M.V.I.-12`, `M.V.I. Pediatric`), Trace Element (`Tralement`, `Multrys`, single-entity `Zn`/`Cu`/`Mn`/`Se`/`Cr`), base stock (`D70`, `Clinisol`, `Plenamine`, `Travasol`, `ProSol`, `TrophAmine`, `Premasol`, `SWFI`), electrolyte concentrate, and common additive (`ELCYS` L-cysteine HCl, Levocarnitine, Regular Insulin, Famotidine, Heparin, Thiamine, Folic Acid, Phytonadione, Propofol/Clevidipine lipid deductions) MUST match its official **US FDA DailyMed Prescribing Information 100%**. Never guess or interpolate manufacturer values.
- **Discrepancy Flagging:** Any conflict between older reference slides, handouts, or spreadsheets and current FDA DailyMed PIs or 2021–2024 ASPEN updates MUST be explicitly documented in `docs/SOURCE_AUDIT.md` and resolved in favor of current FDA PI / ASPEN standards (or escalated to the user if clinical practice options coexist).
- **Deterministic Dual-Checked Code:** Every clinical formula (kcal/g factors, hydrous vs. anhydrous dextrose, GIR in `mg/kg/min`, osmolarity estimation, `mEq`↔`mmol` conversions, Stanford/ASPEN cycling ramp rates, Ca-Phos solubility guardrails, Cl:Acetate acid-base balancing, refeeding thresholds, cholestasis trace-hold logic, propofol/clevidipine lipid-calorie deduction) MUST cite its exact ASPEN or FDA PI source in code comments and have deterministic Vitest unit tests verified against hand-calculated golden cases (`docs/GOLDEN_CASES.md`).

## 2. USA-Only Regulatory & Clinical Scope
- **FDA-Approved US Products Only:** Include ONLY US FDA-approved parenteral nutrition products and additives.
- **US Clinical Units Only:** Use strictly US clinical units: `kcal`, `g`, `mg`, `mcg`, `mEq` (for `Na+`, `K+`, `Ca2+`, `Mg2+`, `Cl-`, `Acetate-`), `mmol` (MANDATORY for Phosphorus—never prescribe or display phosphorus in `mEq`), `mOsm/L`, `mg/kg/min` (GIR), `mL/hr`, `g/kg/hr` & `mL/kg/hr`, `cm`/`in`, and `kg` + `lb`/`oz`.
- **Hard Exclusions:** Strictly EXCLUDE international/non-US MCB-PN brands (`Olimel`, `SmofKabiven`, `Numeta`, `Nutriflex`, `Finomel`, `Triomel`) and non-US nutrition society guidelines (`ESPEN`, `NICE`, `BAPEN`, `ESPGHAN`, `AuSPEN`) as clinical authorities.

## 3. Privacy, FOSS Licensing (`Apache-2.0`) & Reference Hygiene
- **Zero PHI & Zero Backend:** 100% static client-side execution on Cloudflare Pages. No backend database, no authentication/login, no analytics/telemetry, and zero network transmission of clinical inputs. Never prompt for, store, log, or export patient names, MRNs, DOBs, room numbers, or dates of service.
- **Strict Reference & PII Sanitization:**
  - Never read, parse, or embed prohibited files (`Thumbs.db`, `~$*` Office lock files, `*-SP.pdf` Spanish duplicates, `Shortages/Expired/*`, `Clinical Pharmacist Contact Information.docx`, `opt in group instructions.png`, `RD Clinical Oversight at NELC.pdf`, `PN mini huddle.docx`, `RE adult PN fu on practice changes for D70 shortage.msg`).
  - Strip all institutional identifiers (hospital acronyms, internal network drive paths, internal reporting URLs, clinician personal names, phone numbers) encountered in allowed teaching slides or checklists—extract ONLY generic ASPEN clinical and shortage-conservation principles.
- **Copyright & Build Protection:** Keep `./_reference_docs/` strictly listed in `.gitignore` and `.antigravityignore` so raw PDFs, PPTXs, DOCXs, and XLSXs are NEVER committed to Git or bundled into Cloudflare Pages deployments.
- **FOSS License:** Project is licensed under **Apache License 2.0 (`Apache-2.0`)**.
- **Clinical Decision-Support Disclaimer:** Display a clear, non-intrusive clinician decision-support notice stating that calculations support—and do not replace—professional clinical judgment, and that final compounding compatibility (especially Ca-Phos precipitation curves, TNA emulsion stability, and Y-site/admixture medication stability) requires institutional pharmacy verification.

## 4. Strict Local LLM Offloading Policy (`Qwen 3.6 35B A3B` via `local-qwen` MCP)
- **Context Budget for `local-qwen`:** Each slot has a 65536-token ceiling (prompt + output combined) across max 1 concurrent calls. Keep prompts under **~24,000 tokens** by passing ONLY the relevant slice of a JSON/spec file and the exact target interface—never dump an entire multi-section JSON file into one `local-qwen` call.
Local offloading exists **EXCLUSIVELY** to conserve cloud API token quota when the **ONLY** tradeoff is execution time and **ZERO** drop in accuracy, safety, or code quality occurs. This rule overrides any broader global offloading defaults.
- **STRICTLY PROHIBITED Offloading (Cloud-Only):**
  1. Never call `local-qwen` simply because it is available.
  2. **ZERO local offloading during Phase 0** (planning, reference extraction, DailyMed PI verification, conflict auditing, clinical specification authoring, golden case hand-calculations, or system architecture).
  3. Never offload any task where the cloud LLM performs more accurately, thoroughly, or safely—specifically: clinical math/formula implementation, safety guardrail & Ca-Phos/TNA compatibility logic, domain TypeScript type design (`src/types/`), complex React state/workflow logic, multi-file debugging, or clinical/security reviews.
  4. Never accept reduced accuracy, incomplete edge-case coverage, or loose TypeScript types to save cloud tokens.
- **PERMITTED Offloading (Phases 2–4, Time-for-Tokens Tradeoff Only):**
  1. Expanding repetitive Vitest unit-test boilerplate from an explicit, cloud-authored table of inputs and hand-verified expected outputs (`docs/GOLDEN_CASES.md`).
  2. Formatting already-verified `docs/MANUFACTURER_SPECS.json` product records into typed TypeScript constant modules adhering to a pre-written strict TypeScript interface.
  3. Mechanical Tailwind CSS styling passes, ARIA accessibility attribute scaffolding, or repetitive UI input-row boilerplate cloned from an existing cloud-authored reference component.
- **Execution & Mandatory Post-Offload Verification Gate:**
  - Run up to 2 concurrent `local-qwen` calls at a time (never more than 2). Pass `reference_files` rather than pasting large file blocks.
  - Every `local-qwen` output MUST immediately pass `npx tsc --noEmit` and `npx vitest run`, followed by a **mandatory cloud diff review of every numeric constant, unit label, and threshold** before acceptance.

## 5. Architecture, Clinician UX & Release Scope Standards
- **Release Roadmap:**
  - **v1.0:** Adult Parenteral Nutrition (PPN, Central 2-chamber & 3-chamber MCB-PN, Custom 2-in-1 & 3-in-1 TNA, Acid-Base Salt Balancing, Cycling Ramp Calculator, Propofol/Clevidipine Lipid Deduction, Insulin/Refeeding/Cholestasis/Osmolarity/Filter/Hang-Time Safety Guardrails, Copy-Ready EHR Order Summary & RD Progress Note).
  - **v1.1:** Pediatric & Term/Preterm NICU Parenteral Nutrition (`Multrys`, `Infuvite`/`M.V.I. Pediatric`, `Omegaven`, `TrophAmine`/`Premasol`, `ELCYS` L-Cysteine, Levocarnitine, Heparin flags, Neonatal Photoprotection, 12-hr Syringe Repackaging & Pediatric Rate Caps). Core TypeScript schemas and engine architecture must accommodate age-stratified v1.1 expansion cleanly without breaking refactors.
- **Decoupled Pure Engine:** Pure, deterministic, zero-dependency TypeScript calculation engine (`src/engine/`) 100% decoupled from React UI components (`src/components/`).
- **Strict Type Safety:** `strict: true`, zero `any`, explicit unit-suffixed property names (e.g., `dextroseHydrousGrams`, `phosphorusMmol`, `potassiumMeq`, `girMgKgMin`, `osmolarityMOsmPerL`) so `mEq` vs. `mmol` or `g` vs. `mg` mix-ups are impossible.
- **Clinician-First Workstation UX (<5-Minute Workflow):**
  - Modeled on `en-calculator`: rapid, low-friction hospital-workstation responsive layout (desktop + tablet), keyboard-friendly numeric entry, real-time guardrail badges, and toggleable browser-matched light/dark mode.
  - High clinician customizability without sacrificing a sleek, uncluttered UI.
  - **Shareable Institutional Formulary & Preferences (`localStorage` + Zero-PHI Import/Export):** Clinicians can demarcate exact MCB-PN bags, ILEs, base stocks, MVIs, and trace elements stocked at their organization, filter calculations/recommendations strictly to their active institutional formulary, customize progress-note statement templates, and export/import these zero-PHI institutional preference profiles (via portable JSON file or shareable encoded config) with colleagues—with zero server-side storage.

## 6. Phase-End Handoff Protocol (Fresh Conversation Per Phase)
- Each phase runs in a fresh Antigravity conversation.
- Before declaring any phase complete, update `docs/HANDOFF.md` with:
  1. Completed phase number and summary of files created/modified.
  2. Verification proof (`npx tsc --noEmit`, `npx vitest run`, and any clinical sign-off notes).
  3. Key clinical or architectural decisions made (so the next session does not re-litigate them).
  4. Exact scope and entry files for the next phase.
- Never start the next phase until the user confirms sign-off and opens a fresh conversation.
