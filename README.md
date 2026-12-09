# TPN Helper — US Adult Parenteral Nutrition Decision Support

**License:** Apache License 2.0 (`Apache-2.0`)  
**Architecture:** 100% Static Client-Side React + TypeScript + Vite (`Zero-PHI`, `Zero-Backend`, `Zero-Telemetry`)

## Clinical Reference & Non-Endorsement Notice
TPN Helper is an independent clinical decision-support calculator for US Adult Parenteral Nutrition. Published ASPEN clinical literature and US FDA DailyMed Prescribing Information (PIs) are used strictly as clinical references. **This project is not authored, sponsored, affiliated with, or endorsed by ASPEN.**

Calculations support—and do not replace—professional clinical judgment. Final compounding compatibility (Calcium-Phosphate solubility curves, 3-in-1 TNA emulsion stability, and Y-site compatibility) requires institutional pharmacist verification.

## Key Capabilities (`v1.1`)
- **Compounding & MCB-PN:** Custom 3-in-1 TNA (default), Custom 2-in-1 + separate ILE, 2-Chamber MCB (`Clinimix` / `Clinimix E`), and 3-Chamber MCB (`Kabiven` / `Perikabiven`).
- **Vascular Access & Safety Guardrails:** Central, Midline (classified as peripheral access `<= 900 mOsm/L`), and Peripheral PIV (`<= 900 mOsm/L`), refeeding protocol checks (`da Silva et al., 2020`), cholestasis trace-hold logic, and hypertriglyceridemia / hyperglycemia holds.
- **5-Step Minimal-Salt Acid-Base Balancer:** `mEq`-primary electrolyte salt allocation minimizing distinct salt ingredients per cation.
- **Multi-Select Trace Element Additives:** Combine multi-trace bases (`Tralement`) with individual trace products or build individual-only cholestasis regimens (`Zinc` + `Selenium`).
- **Multi-Select Disease-State Modifiers:** Deterministic strictest-safety-ceiling resolution with concise conflict badges.
- **Insulin & Cyclic Ramp Calculators:** Adult nearest-5-unit insulin rounding with read-only Day 1 KB reference table, plus Continuous, Stanford 2-hr, 2-hr Up / 1-hr Down, and 1-hr Half-Rate cyclic schedules.
- **Zero-PHI Institutional Formulary & Note Studio:** Local-only `localStorage` persistence, `.json` / `#formulary=` sharing, concise ADIME/SOAP progress notes, and a copyable Markdown electrolytes & additives table.

## Development
```bash
npm install
npx tsc --noEmit
npx vitest run
npm run build
```
