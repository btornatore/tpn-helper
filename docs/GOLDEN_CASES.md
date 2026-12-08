# Golden Clinical Verification Scenarios (`docs/GOLDEN_CASES.md`)

Every calculation in the `src/engine/` Vitest suite (`tests/goldenCases.test.ts`) **MUST** match the hand-calculated expected outputs below within the stated rounding tolerance (`±0.01` for `g`, `mL`, `mEq`, `mmol`, `mg/kg/min`, `mL/hr`; `±1` for `kcal` and `mOsm/L`).

All 12 scenarios (`GC-01`–`GC-10` for **v1.0 Adult**, `GC-11`–`GC-12` for **v1.1 Pediatric & Preterm NICU**) have been independently verified against `docs/CLINICAL_SPEC.md` and `docs/MANUFACTURER_SPECS.json`.

---

## `GC-01` — Adult Peripheral PN (PPN): `Perikabiven` vs. `Clinimix E 4.25/5` + Y-Site `SMOFlipid` & Osmolarity Guardrail

### Clinical Inputs
- **Patient:** Adult, `70.0 kg` (`154.3 lb`), `175.0 cm` (`68.9 in`), `BMI = 22.86 kg/m²`, Post-op prolonged ileus Day 5, well-hydrated.
- **Vascular Access:** Peripheral IV (`PIV`), anticipated duration `5 days` (`≤ 10–14 d` PPN window).

### Hand Calculations & Expected Engine Assertions
- **Subcase `GC-01A` (`Perikabiven 1,920 mL` Full Bag over `24 hr`):**
  - Infusion Rate = $1920 / 24 = \mathbf{80.00\text{ mL/hr}}$ ($80 / 70 = \mathbf{1.14\text{ mL/kg/hr}} \le 3.7\text{ mL/kg/hr}$ FDA PI max)
  - Delivered Macronutrients (per FDA PI): **`45.0 g` AA** ($0.64\text{ g/kg/d}$), **`143.0 g` hydrous / `130.0 g` anhydrous Dextrose**, **`68.0 g` Soybean Oil Lipid** ($0.97\text{ g/kg/d}$), Total Energy = **`1,346 kcal`** ($19.23\text{ kcal/kg/d}$)
  - Continuous $\text{GIR}_{24\text{h}} = \frac{143.0 \times 1000}{70.0 \times 1440} = \mathbf{1.42\text{ mg/kg/min}}$
  - Osmolarity = **`750 mOsm/L`** ($\le 900\text{ mOsm/L}$ PIV limit $\implies$ **PASS**; Osmolarity delivery rate = $0.750 \times 80 = 60.0\text{ mOsm/hr} < 100\text{ mOsm/hr}$)
  - Electrolytes Delivered: `Na 42 mEq`, `K 33 mEq`, `Mg 11 mEq`, `Ca 5 mEq`, `P 14 mmol`, `Ac 52 mEq`, `Cl 61 mEq` + `Infuvite Adult 10 mL` + `Tralement 1.0 mL`
  - Required Administration Flags: `1.2-micron in-line filter`, `24-hr max hang time`, `DEHP-free tubing`, `Pharmacy sterile seal activation + MVI/TE addition`.
- **Subcase `GC-01B` (`Clinimix E 4.25/5` `2,000 mL` over `24 hr` + Y-site `SMOFlipid 20%` `250 mL` over `12 hr`):**
  - `Clinimix E 4.25/5` Rate = $2000 / 24 = \mathbf{83.33\text{ mL/hr}}$ ($1.19\text{ mL/kg/hr} \le 2.4\text{ mL/kg/hr}$ PI max)
  - `SMOFlipid 20%` Rate = $250 / 12 = \mathbf{20.83\text{ mL/hr}}$ ($50\text{ g} / 12\text{ hr} / 70\text{ kg} = \mathbf{0.060\text{ g/kg/hr}} \le 0.10\text{ g/kg/hr}$ PI max; single container `12 hr` hang time **PASS**)
  - Delivered Totals: **`85.0 g` AA** ($340\text{ kcal}$), **`100.0 g` Dextrose** ($340\text{ kcal}$, $\text{GIR} = \mathbf{0.99\text{ mg/kg/min}}$), **`50.0 g` Lipid** ($500\text{ kcal}$, exceeds `SMOFlipid` EFAD min $1180 \times 0.0126 = \mathbf{14.87\text{ g}}$), Total Energy = **`1,180 kcal`**
  - Aqueous `Clinimix E 4.25/5` Osmolarity = **`815 mOsm/L`** ($\le 900$ PIV **PASS**; Midline `< 850` **PASS**)
  - Filter Rule: **Single `1.2-micron` filter placed BELOW the Y-site** closest to catheter hub.
- **Subcase `GC-01C` (Negative Peripheral Guardrail Test):**
  - Selecting `Clinimix 4.25/10` (`930 mOsm/L`) on `Peripheral` route $\implies$ MUST emit **`PPN_OSMO_EXCEEDED` (`HARD_STOP`)**.
  - Selecting `Clinimix 6/5` (`850 mOsm/L`) + electrolytes (`880 mOsm/L`) on `Midline` route $\implies$ MUST emit **`MIDLINE_OSMO_CAUTION` (`CLINICAL_ADVISORY`)** while remaining `< 900`.

---

## `GC-02` — Central MCB-PN: Energy-Driven `Clinimix E 5/15` + `Kabiven 2,053 mL` Comparison

### Clinical Inputs
- **Patient:** Adult, `75.0 kg`, `178.0 cm`, `BMI = 23.67 kg/m²`, Partial mechanical SBO with malnutrition, Single-lumen PICC (`Central` route).
- **Targets (Subcase 2A):** Energy-driven `Clinimix E 5/15` to meet **`1,875 kcal/day`** ($25.0\text{ kcal/kg/d}$) with separate Y-site `SMOFlipid 20%` `250 mL/day` ($50.0\text{ g}$ lipid = $500\text{ kcal}$) over `12 hr`.

### Hand Calculations & Expected Engine Assertions
- **Subcase `GC-02A` (`Clinimix E 5/15` Energy-Driven):**
  - Required `Clinimix E 5/15` Volume = $\frac{1875 - 500}{710\text{ kcal/L}} \times 1000 = \mathbf{1,936.6\text{ mL}}$ (from one `2,000 mL` bag; waste `63.4 mL`)
  - `Clinimix` Infusion Rate = $1936.6 / 24 = \mathbf{80.69\text{ mL/hr}}$ ($1.08\text{ mL/kg/hr} \le 1.67\text{ mL/kg/hr}$ PI max)
  - Delivered Nutrients:
    - AA = $1.9366 \times 50 = \mathbf{96.8\text{ g}}$ ($1.29\text{ g/kg/d}$, $387.3\text{ kcal}$)
    - Dextrose = $1.9366 \times 150 = \mathbf{290.5\text{ g}}$ ($987.7\text{ kcal}$, $\text{GIR} = \frac{290.5 \times 1000}{75 \times 1440} = \mathbf{2.69\text{ mg/kg/min}}$)
    - Lipid = **`50.0 g`** ($500.0\text{ kcal}$; EFAD min for `SMOFlipid` @ `1875 kcal` = $1875 \times 0.0126 = \mathbf{23.6\text{ g}}$ $\implies$ **PASS**)
    - Total Energy = $387.3 + 987.7 + 500.0 = \mathbf{1,875\text{ kcal}}$
    - Electrolytes from MCB: `Na 67.8 mEq`, `K 58.1 mEq`, `Mg 9.7 mEq`, `Ca 8.7 mEq`, `P 29.0 mmol`, `Ac 154.9 mEq`, `Cl 75.5 mEq` (plus `3.75 mmol` organic phospholipid P in `250 mL` `SMOFlipid`)
    - Osmolarity = **`1,395 mOsm/L`** (`Central` route $\implies$ **PASS**)
- **Subcase `GC-02B` (`Kabiven 2,053 mL` Full Bag over `24 hr`):**
  - Rate = $2053 / 24 = \mathbf{85.54\text{ mL/hr}}$ ($1.14\text{ mL/kg/hr} \le 2.6\text{ mL/kg/hr}$ PI max)
  - Delivered: **`68.0 g` AA**, **`220.0 g` hydrous / `200.0 g` anhydrous Dextrose** ($\text{GIR} = \mathbf{2.04\text{ mg/kg/min}}$), **`80.0 g` Lipid**, **`1,820 kcal`**, `1,060 mOsm/L`.
  - Attempting to add extra Calcium Gluconate directly to `Kabiven` or `Clinimix E` $\implies$ MUST emit **`CA_PHOS_PRECIPITATION_RISK`** (`CaCl2` MCB warning).

---

## `GC-03` — Custom Central `2-in-1` PN + Metabolic Alkalosis (`100% Cl : 0% Acetate`)

### Clinical Inputs
- **Patient:** Adult male, `80.0 kg`, `180.0 cm`, post-gastrectomy high NG output; Labs: `Na 137`, `K 3.3`, `Cl 91`, **`HCO3- 31 mEq/L`** (`≥ 29` $\implies$ **Metabolic Alkalosis**), `Phos 2.4 mg/dL`, `Mg 1.9 mg/dL`, `BG 128 mg/dL`.
- **Order (`Central` PICC):**
  - `2-in-1` Target Bag Volume = **`1,800 mL`** over `24 hr` (`75.00 mL/hr`)
  - Stocks: `Clinisol 15%`, `Dextrose 70%`, `KPhos (3 mmol P + 4.4 mEq K/mL)`, `KCl (2 mEq/mL)`, `NaCl (4 mEq/mL)`, `MgSO4 50% (4.06 mEq/mL)`, `Ca Gluconate 10% (0.465 mEq/mL)`, `SWFI`
  - Macros: `AA = 120.0 g` ($1.50\text{ g/kg}$), `Dextrose = 280.0 g`, Separate Y-site `Clinolipid 20%` = **`400 mL`** ($80.0\text{ g}$ lipid = $1.0\text{ g/kg}$) infused over `24 hr`
  - Electrolytes & Additives: `Phos = 30.0 mmol`, `K = 100.0 mEq`, `Na = 120.0 mEq`, `Mg = 16.0 mEq`, `Ca = 12.0 mEq`, `Infuvite Adult 10.0 mL`, `Tralement 1.0 mL`, `Famotidine 20 mg` (`2.0 mL` of `10 mg/mL`)

### Hand Calculations & Expected Engine Assertions
- **Energy & GIR:**
  - $\text{kcal} = (120 \times 4) + (280 \times 3.4) + (400 \times 2.0) = 480 + 952 + 800 = \mathbf{2,232\text{ kcal/day}}$ ($27.90\text{ kcal/kg/d}$)
  - $\text{GIR} = \frac{280 \times 1000}{80 \times 1440} = \mathbf{2.43\text{ mg/kg/min}}$
  - `Clinolipid` EFAD Min = $2232 \times 0.0123 = \mathbf{27.45\text{ g}}$ ($80.0\text{ g}$ ordered $\implies$ **PASS**)
  - Separate `Clinolipid` `400 mL` over `24 hr` $\implies$ MUST emit **`SEPARATE_ILE_HANG_TIME`** instructing **`2 × 200 mL` containers hung q12h** (`16.67 mL/hr` = `0.042 g/kg/hr`).
- **5-Step Salt Balancing (`HCO3- = 31 ≥ 29` $\implies$ `100% Cl : 0% Added Acetate`):**
  1. `KPhos`: $30.0 / 3.0 = \mathbf{10.00\text{ mL}}$ (contributes $10.00 \times 4.4 = \mathbf{44.00\text{ mEq K}}$)
  2. Remaining `K`: $100.0 - 44.0 = \mathbf{56.00\text{ mEq}}$ $\to$ `100% KCl` = $56.0 / 2.0 = \mathbf{28.00\text{ mL KCl}}$ (`0.00 mL KAcetate`)
  3. Remaining `Na`: $120.0 - 0 = \mathbf{120.00\text{ mEq}}$ $\to$ `100% NaCl` = $120.0 / 4.0 = \mathbf{30.00\text{ mL NaCl}}$ (`0.00 mL NaAcetate`)
  4. `MgSO4 50%`: $16.0 / 4.06 = \mathbf{3.94\text{ mL}}$
  5. `Ca Gluconate 10%`: $12.0 / 0.465 = \mathbf{25.81\text{ mL}}$
- **Exact Compounding Volumes & Osmolarity:**
  - $V_{\text{Clinisol}} = 120 / 0.15 = \mathbf{800.00\text{ mL}}$, $V_{\text{D70}} = 280 / 0.70 = \mathbf{400.00\text{ mL}}$
  - $V_{\text{solutes}} = 800 + 400 + 10 + 28 + 30 + 3.94 + 25.81 + 10 + 1 + 2 = \mathbf{1,310.75\text{ mL}}$
  - $V_{\text{SWFI}} = 1800 - 1310.75 = \mathbf{489.25\text{ mL}}$
  - Final 2-in-1 Concentrations: `6.67% AA`, `15.56% Dextrose`, `[Ca] = 6.67 mEq/L`, `[P] = 16.67 mmol/L` (`[Ca] + [P] = 23.3 < 40` @ `6.67% AA` $\implies$ Ca-Phos **PASS**)
  - Added Chloride = $56.0 + 120.0 = \mathbf{176.0\text{ mEq}}$; Added Acetate = **`0.0 mEq`**; Intrinsic `Clinisol` Acetate = $0.800\text{ L} \times 127 = \mathbf{101.6\text{ mEq}}$
  - Exact Stock Osmolarity = **`1,643 mOsm/L`** (ASPEN Empirical Check = **`1,720 mOsm/L`**).

---

## `GC-04` — Custom Central `3-in-1 TNA` with `SMOFlipid 20%` + Metabolic Acidosis (`0% Cl : 100% Acetate`)

### Clinical Inputs
- **Patient:** Adult female, `68.0 kg`, `165.0 cm`, High-output end-ileostomy (`1.4 L/d`); Labs: `Na 134`, `K 3.7`, `Cl 106`, **`HCO3- 18 mEq/L`** (`≤ 19`, Normal Anion Gap $134 - (106 + 18) = 10$ $\implies$ **Non-AG Metabolic Acidosis**).
- **Order (`Central` Tunneled Hickman):**
  - `3-in-1 TNA` Single Bag Volume = **`2,000 mL`** over `24 hr` (`83.33 mL/hr`)
  - Stocks: `Clinisol 15%`, `Dextrose 70%`, `SMOFlipid 20%` (admixed), `KPhos (3 mmol P + 4.4 mEq K/mL)`, `KAcetate (2 mEq/mL)`, `NaAcetate (2 mEq/mL)`, `MgSO4 50%`, `Ca Gluconate 10%`, `SWFI`
  - Macros: `AA = 102.0 g` ($1.50\text{ g/kg}$), `Dextrose = 250.0 g`, `SMOFlipid 20% = 68.0 g` ($1.00\text{ g/kg}$)
  - Electrolytes & Additives: `Phos = 24.0 mmol`, `K = 90.0 mEq`, `Na = 140.0 mEq`, `Mg = 16.0 mEq`, `Ca = 12.0 mEq`, `Infuvite Adult 10.0 mL`, `Tralement 1.0 mL`, extra `Zinc Sulfate 5.0 mg` (`1.0 mL` of `5 mg/mL`) for ostomy losses.

### Hand Calculations & Expected Engine Assertions
- **Energy & GIR:**
  - $\text{kcal} = (102 \times 4) + (250 \times 3.4) + (68 \times 10) = 408 + 850 + 680 = \mathbf{1,938\text{ kcal/day}}$ ($28.50\text{ kcal/kg/d}$)
  - $\text{GIR} = \frac{250 \times 1000}{68 \times 1440} = \mathbf{2.55\text{ mg/kg/min}}$
- **5-Step Salt Balancing (`HCO3- = 18 ≤ 19` $\implies$ `0% Cl : 100% Added Acetate`):**
  1. `KPhos`: $24.0 / 3.0 = \mathbf{8.00\text{ mL}}$ ($\mathbf{35.20\text{ mEq K}}$)
  2. Remaining `K`: $90.0 - 35.2 = \mathbf{54.80\text{ mEq}}$ $\to$ `100% KAcetate` = $54.8 / 2.0 = \mathbf{27.40\text{ mL}}$ (`0 mL KCl`)
  3. Remaining `Na`: $140.0\text{ mEq}$ $\to$ `100% NaAcetate` = $140.0 / 2.0 = \mathbf{70.00\text{ mL}}$ (`0 mL NaCl`)
  4. `MgSO4 50%`: $\mathbf{3.94\text{ mL}}$ · 5. `Ca Gluconate 10%`: $\mathbf{25.81\text{ mL}}$
- **Exact Volumes & 3-in-1 Stability Verification:**
  - $V_{\text{Clinisol}} = \mathbf{680.00\text{ mL}}$, $V_{\text{D70}} = \mathbf{357.14\text{ mL}}$, $V_{\text{SMOFlipid}} = \mathbf{340.00\text{ mL}}$
  - $V_{\text{solutes}} = 680 + 357.14 + 340 + 8 + 27.4 + 70 + 3.94 + 25.81 + 10 + 1 + 1 = \mathbf{1,524.29\text{ mL}}$
  - $V_{\text{SWFI}} = 2000 - 1524.29 = \mathbf{475.71\text{ mL}}$
  - Final TNA Macronutrient `%`: **`5.10% AA`** ($\in [2.0, 9.5\%]$), **`12.50% Dextrose`** ($\in [5.0, 34.2\%]$), **`3.40% Lipid`** ($\in [0.6, 6.7\%]$) $\implies$ `SMOFlipid + Clinisol` TNA bounds **PASS**!
  - Divalent Cations `[Ca + Mg]` = $(12 + 16) / 2.0\text{ L} = \mathbf{14.0\text{ mEq/L}} < 20.0\text{ mEq/L}$ $\implies$ **PASS**!
  - Added Acetate = $54.8 + 140.0 = \mathbf{194.80\text{ mEq}}$; Intrinsic `Clinisol` Acetate = $0.680 \times 127 = \mathbf{86.36\text{ mEq}}$; Total Acetate = **`281.16 mEq`** (`0 mEq` added Cl)
  - Total Elemental Zinc = `3.0 mg` (`Tralement`) + `5.0 mg` (`Zinc Sulfate`) = **`8.0 mg/day`**
  - Exact Stock Osmolarity = **`1,379 mOsm/L`**; Hang-time = **`24 hr`** (`3-in-1 TNA`); Filter = **`1.2-micron` at hub**.

---

## `GC-05` — Cyclic Home PN: Stanford/ASPEN Ramp Math & Peak-Rate Safety Guardrails

### Hand Calculations & Expected Engine Assertions
- **Subcase `GC-05A` (Exact Longhurst Paper Benchmark Verification):**
  - `V = 1,400 mL`, `T = 20 hr`: $F = \frac{1400}{4(20) - 10} = \frac{1400}{70} = \mathbf{20.00\text{ mL/hr}}$
    - Hr 1: **`20.0 mL/hr`** · Hr 2: **`40.0 mL/hr`** · Hrs 3–18 (`16 hr`): **`80.0 mL/hr`** · Hr 19: **`40.0 mL/hr`** · Hr 20: **`20.0 mL/hr`** $\implies$ Total Delivered = $20 + 40 + 1280 + 40 + 20 = \mathbf{1,400.0\text{ mL}}$ (`100.0%`).
  - `V = 1,400 mL`, `T = 12 hr`: $F = \frac{1400}{4(12) - 10} = \frac{1400}{38} = \mathbf{36.84\text{ mL/hr}}$
    - Hr 1: **`36.84 mL/hr`** · Hr 2: **`73.68 mL/hr`** · Hrs 3–10 (`8 hr`): **`147.37 mL/hr`** · Hr 11: **`73.68 mL/hr`** · Hr 12: **`36.84 mL/hr`**.
- **Subcase `GC-05B` (Peak-Rate Multi-Guardrail Stress Test on `65.0 kg` HPN Adult):**
  - Regimen: `2,000 mL` TNA containing `280 g` Dextrose, `68 g` `SMOFlipid 20%`, and `100 mEq` Potassium cycled aggressively to **`T = 12 hr`** (unmonitored home setting):
    - Stanford 2-hr Ramp: $F = 2000 / 38 = \mathbf{52.63\text{ mL/hr}}$, Peak Rate $4F = \mathbf{210.53\text{ mL/hr}}$ (fraction of bag/hr at peak = $4 / 38 = 0.105263$)
    - **Peak GIR** = $\frac{280 \times 0.105263 \times 1000}{65.0 \times 60} = \mathbf{7.56\text{ mg/kg/min}} > 5.0$ $\implies$ MUST emit **`GIR_CEILING_EXCEEDED`**!
    - **Peak ILE Rate** = $\frac{68 \times 0.105263}{65.0} = \mathbf{0.110\text{ g/kg/hr}} > 0.10\text{ g/kg/hr}$ (`SMOFlipid` adult PI max) $\implies$ MUST emit **`ILE_INFUSION_RATE_EXCEEDED`**!
    - **Peak K+ Rate** = $100 \times 0.105263 = \mathbf{10.53\text{ mEq/hr}} > 10.0\text{ mEq/hr}$ (unmonitored HPN max) $\implies$ MUST emit **`K_INFUSION_RATE_EXCEEDED`**!
  - Optional 1-Hr Half-Rate Taper Comparison (`T = 12 hr`): $P = 2000 / 11 = \mathbf{181.82\text{ mL/hr}}$ (`Hrs 2–11`), Taper = **`90.91 mL/hr`** (`Hr 1` & `Hr 12`), where Peak K+ drops to $100 / 11 = \mathbf{9.09\text{ mEq/hr}} \le 10.0$ and Peak ILE drops to $\mathbf{0.095\text{ g/kg/hr}} \le 0.10$!

---

## `GC-06` — Critically Ill ICU + `Propofol 1%` Lipid Deduction & Class II Obesity Variant

### Hand Calculations & Expected Engine Assertions
- **Subcase `GC-06A` (`85.0 kg` Intubated Trauma Male on `Propofol 1%` @ `25.0 mL/hr` × `24 hr`):**
  - Propofol Volume = $25 \times 24 = \mathbf{600.0\text{ mL/day}}$
  - Propofol Energy Deduction = $600 \times 1.1\text{ kcal/mL} = \mathbf{660.0\text{ kcal/day}}$
  - Propofol Soybean Lipid Delivered = $600 \times 0.10\text{ g/mL} = \mathbf{60.0\text{ g/day}}$ ($0.71\text{ g/kg/d}$ SO-ILE; inherent phospholipid P = $\mathbf{9.0\text{ mmol/day}}$; mean LA = $600 \times 10.8 = 6,480\text{ mg} \gg 4,155\text{ mg}$ EFAD min)
  - ICU Targets: Total Energy `22 kcal/kg` = **`1,870 kcal/d`**, Protein `2.0 g/kg` = **`170.0 g/d`** ($680.0\text{ kcal}$)
  - Remaining Dextrose Budget = $1870 - 680 - 660 = \mathbf{530.0\text{ kcal}} \implies 530 / 3.4 = \mathbf{155.88\text{ g}}$ (rounded **`156 g` Dextrose** = $530.4\text{ kcal}$, $\text{GIR} = \mathbf{1.27\text{ mg/kg/min}} < 4.0$)
  - Recommended Added PN ILE = **`0 g/day`** (avoids ω-6 / TG overload; combined `PN + Propofol` Energy = **`1,870.4 kcal/day`**).
- **Subcase `GC-06B` (Obese ICU Male: `125.0 kg` ABW, `170.0 cm` [`66.93 in`], `BMI = 43.3 kg/m²`):**
  - Metric Hamwi IBW = $48.0 + 2.7 \times (66.929 - 60) = \mathbf{66.7\text{ kg}}$; $\text{AdjBW}_{0.25} = 66.7 + 0.25(125 - 66.7) = \mathbf{81.3\text{ kg}}$
  - Protein Target (`BMI > 40`: `2.5 g/kg IBW`) = $2.5 \times 66.7 = \mathbf{166.8\text{ g}}$ (**`167 g/day`**)
  - Energy Target: SCCM/ASPEN ICU (`12.5 kcal/kg ABW`) = **`1,563 kcal/day`**; ASPEN 2020 General Obese (`23 kcal/kg IBW`) = **`1,534 kcal/day`**.

---

## `GC-07` — Hepatobiliary Cholestasis Trace Hold vs. Isolated Bone Alk Phos Rule

### Hand Calculations & Expected Engine Assertions
- **Subcase `GC-07A` (True Cholestasis — `62.0 kg` Adult):**
  - Labs: `Total Bilirubin = 4.8 mg/dL` (`≥ 2.5`), `Direct Bilirubin = 3.4 mg/dL` (`> 2.0`), `Alk Phos = 285 U/L`, `GGT = 240 U/L`
  - Expected Engine Behavior:
    - Emits **`CHOLESTASIS_TRACE_HOLD` (`CLINICAL_ADVISORY`)**
    - Removes `Tralement` (`0 mL`) so **`Copper = 0 mcg`** and **`Manganese = 0 mcg`**
    - Substitutes single-entity **`Zinc Sulfate` `4.0 mg`** (`0.80 mL` of `5 mg/mL` or `4.0 mL` of `1 mg/mL`) + **`Selenious Acid` `60 mcg`** (`1.00 mL` of `60 mcg/mL`)
    - Advises `SMOFlipid`/`Clinolipid` `≤ 1.0 g/kg/d` and cyclic PN when stable.
- **Subcase `GC-07B` (Isolated Alk Phos Elevation in Orthopedic Trauma — `78.0 kg` Adult with Pelvic/Femur Fractures):**
  - Labs: `Alk Phos = 310 U/L` (elevated), **`Total Bilirubin = 0.8 mg/dL`**, **`Direct Bilirubin = 0.2 mg/dL`**, `GGT = 28 U/L` (normal)
  - Expected Engine Behavior:
    - Does **NOT** emit `CHOLESTASIS_TRACE_HOLD`
    - Emits **`ISOLATED_ALK_PHOS_KEEP_TRACE` (`INFO`)** and **retains full `Tralement 1.0 mL/day`** (`Zn 3 mg`, `Cu 0.3 mg`, `Mn 55 mcg`, `Se 60 mcg`).

---

## `GC-08` — Severe Refeeding Syndrome Initiation + Continuous `D5W` Drip Deduction + Thiamine

### Clinical Inputs
- **Patient:** Adult female, `48.0 kg`, `165.0 cm`, `BMI = 17.63 kg/m²`, `14%` 2-month weight loss; Labs post-initial IV repletion: `Phos = 2.1 mg/dL`, `K = 3.6 mEq/L`, `Mg = 1.8 mg/dL`; receiving norepinephrine in **`D5W` at `15.0 mL/hr` × `24 hr`**.
- **Mode:** `Refeeding Syndrome Risk — Severe Day-1 Start` (`15.0 kcal/kg/d` target, **`100.0 g/day` strict total CHO cap**).

### Hand Calculations & Expected Engine Assertions
- **Non-PN `D5W` Deduction:** $15 \times 24 = \mathbf{360.0\text{ mL/day}}$ `D5W` $\implies$ **`18.0 g` Dextrose** = **`61.2 kcal/day`**.
- **Day-1 PN Macronutrients:**
  - Allowed PN Dextrose = $100.0 - 18.0 = \mathbf{82.0\text{ g/day}}$ ($278.8\text{ kcal}$; combined `PN + D5W` $\text{GIR} = \frac{100 \times 1000}{48 \times 1440} = \mathbf{1.45\text{ mg/kg/min}}$)
  - PN Amino Acids = **`60.0 g/day`** ($1.25\text{ g/kg/d}$, $240.0\text{ kcal}$)
  - PN `SMOFlipid 20%` = **`14.0 g/day`** (`70.0 mL` = $140.0\text{ kcal}$; meets `SMOFlipid` EFAD min $720 \times 0.0126 = \mathbf{9.07\text{ g}}$!)
  - Combined Total Energy (`PN + D5W`) = $278.8 + 240.0 + 140.0 + 61.2 = \mathbf{720.0\text{ kcal/day}}$ (**`15.00 kcal/kg/day` exact!**)
- **Mandatory Refeeding Micronutrients & Guardrails:**
  - Auto-includes **`Thiamine HCl 100 mg/day`** (`1.0 mL` of `100 mg/mL`) × `5–7 days` + `Infuvite Adult 10 mL` + `Tralement 1.0 mL` + optional `Folic Acid 1.0 mg` (`0.2 mL`) + high-normal `Phos 36 mmol`, `K 80 mEq`, `Mg 20 mEq`.
  - Negative Test: If baseline `Phos = 1.5 mg/dL` or `K = 2.7 mEq/L` is entered $\implies$ MUST emit **`REFEEDING_PROTOCOL_CHECK` (`CRITICAL_WARNING` — replete prior to initiating PN)**.

---

## `GC-09` — Hyperglycemia & Regular Insulin in PN: Day-1 Initiation, Day-2 `(PNi + CFi)` Titration & `BG > 300` Hold

### Hand Calculations & Expected Engine Assertions
- **Subcase `GC-09A` (Day 1 Initiation — `92.0 kg` Male with T2DM `HbA1c 8.1%`, Steroids, `BG = 185 mg/dL`):**
  - High-Risk Cohort + `BG 160–200 mg/dL` $\implies$ Initial **`ICR = 1 : 10`**
  - Initial CHO capped at **`150.0 g` Dextrose** $\implies \text{PN}_i = 150 / 10 = \mathbf{15.0\text{ units}}$ Regular Insulin (`0.15 mL` of `100 u/mL`, `≥ 5–10 u` sorption floor **PASS**).
- **Subcase `GC-09B` (Day 2 Titration & Caloric Advancement):**
  - 24-hr POC BGs predominantly `175–195 mg/dL` (`BG 161–200` tier) + received **`CFi = 12 units`** SubQ correctional insulin; advancing CHO to **`210.0 g`** (`+25%` high-risk calorie-advance column):
  - Adjusted Insulin on `150 g` base = $15 + 0.25 \times (15 + 12) = 15 + 6.75 = \mathbf{21.75\text{ units}}$ $\implies$ New `ICR` = $150 / 21.75 = \mathbf{1 : 6.90}$
  - Scaled to Day-2 `210 g` Dextrose = $210 / (150 / 21.75) = \mathbf{30.45\text{ units}}$ $\implies$ Rounded to nearest `5 units` = **`30 units` Regular Insulin/bag**!
- **Subcase `GC-09C` (Critical Hyperglycemia Hold):**
  - Entering `BG = 325 mg/dL` (`> 300 mg/dL`) $\implies$ MUST emit **`BG_CRITICAL_HOLD` (`HARD_STOP`)**.

---

## `GC-10` — Renal Spectrum: `CRRT` High-Protein vs. `Anuric CKD-HD` Hyperkalemic `NaPhos` Switch

### Hand Calculations & Expected Engine Assertions
- **Subcase `GC-10A` (`76.0 kg` ICU Adult on `CRRT`):**
  - Protein (`2.2 + 0.2` CRRT allowance = `2.4 g/kg/d` $\le 2.5$ max) = **`182.4 g`** (`182 g` via `ProSol 20%` = **`910.0 mL`**, reducing AA fluid load by `303 mL` vs 15% AA!).
- **Subcase `GC-10B` (`76.0 kg` Anuric Maintenance Hemodialysis Patient with `Serum K = 5.2 mEq/L`, `Phos = 2.2 mg/dL`):**
  - Protein (`1.2 g/kg/d`) = **`91.2 g`** (`91 g`), fluid-restricted `1,100 mL` 2-in-1 bag.
  - Because `Serum K = 5.2 > 5.0 mEq/L`, target **`K+ = 0 mEq`**, while `Phos = 18.0 mmol` and `Na = 50.0 mEq`:
    - Salt engine **MUST allocate `0.00 mL KPhos`** and fulfill all `18.0 mmol` P via **`Sodium Phosphates` (`6.00 mL` = `18.0 mmol P` + `24.00 mEq Na`)**!
    - Remaining `Na` = $50.0 - 24.0 = \mathbf{26.00\text{ mEq}}$ (split `50:50` at normal `HCO3- 24` $\to$ `13.0 mEq NaCl` [`3.25 mL`] + `13.0 mEq NaAcetate` [`6.50 mL`]).

---

## `GC-11` — Pediatric IFALD (`v1.1`): `18.0 kg` (`5-yr-old`) on `2-in-1` + `Omegaven 10%` (`1.12 kcal/mL`)

### Clinical Inputs
- **Patient:** `5-year-old` child, `18.0 kg`, `108.0 cm`, Short Bowel Syndrome with PNAC/IFALD (`Direct Bilirubin = 2.8 mg/dL`), Tunneled Broviac (`Central`).

### Hand Calculations & Expected Engine Assertions
- **Holliday-Segar Maintenance Fluid:** $1000 + 50 \times (18 - 10) = \mathbf{1,400.0\text{ mL/day}}$.
- **Macronutrients & Exact `Omegaven 10%` Energy:**
  - AA (`2.0 g/kg/d`): **`36.0 g`** ($144.0\text{ kcal}$)
  - Dextrose: **`156.0 g`** ($530.4\text{ kcal}$, $\text{GIR} = \frac{156 \times 1000}{18 \times 1440} = \mathbf{6.02\text{ mg/kg/min}}$ $\in [3, 10]$ child range)
  - **`Omegaven 10%`** (`1.0 g/kg/d` labeled PNAC dose): **`18.0 g` fish oil = `180.0 mL/day`** $\times \mathbf{1.12\text{ kcal/mL}} = \mathbf{201.6\text{ kcal/day}}$ *(strictly rejects wrong `10 kcal/g = 180 kcal` assumption!)*
  - Total Energy = $144.0 + 530.4 + 201.6 = \mathbf{876.0\text{ kcal/day}}$ ($48.67\text{ kcal/kg/d}$)
- **Administration & Micronutrient Rules:**
  - `Omegaven` CANNOT be compounded in a 3-in-1 TNA; infused via Y-site with **vented spike** (glass bottle) divided into **`2 × 90.0 mL` containers q12h** (`7.50 mL/hr` = `0.42 mL/kg/hr` $\le 1.5\text{ mL/kg/hr}$ PI max) through **`1.2-micron` filter below Y-site**.
  - `Infuvite Pediatric` (`≥ 3 kg`): **`5.0 mL/day`**.
  - Baseline `Tralement` bracket for `10–19 kg` = `0.2 mL/d`, **OVERRIDDEN by `CHOLESTASIS_TRACE_HOLD`** (`Direct Bili 2.8 > 2.0 mg/dL`) $\to$ `0 mL Tralement`, individual `Zinc 900 mcg/d` (`50 mcg/kg`) + `Selenium 36 mcg/d` (`2 mcg/kg`).

---

## `GC-12` — Preterm NICU (`v1.1`): `1.20 kg` (`29 wk GA`) on `TrophAmine 10%` + `ELCYS` + `Multrys` + `SMOFlipid` + Photoprotection

### Clinical Inputs
- **Patient:** Preterm neonate (`29 wk GA`), Day 4 of life, **`1.200 kg`** (`2 lb 10.33 oz`), Umbilical Venous Catheter (`Central`), Total Daily Fluid Target = `150 mL/kg/day` = **`180.0 mL/day`**.

### Hand Calculations & Expected Engine Assertions
- **Macronutrients (2023 ASPEN Preterm Guidelines Verified):**
  - **Parenteral AA (`3.5 g/kg/d` max target):** $3.5 \times 1.20 = \mathbf{4.20\text{ g}}$ via `TrophAmine 10%` = **`42.00 mL`** ($16.80\text{ kcal}$). *(Negative test: `3.6 g/kg/d` or Day-1 start `3.2 g/kg/d` MUST trigger **`PRETERM_AA_CEILING`**!)*
  - **Dextrose (`GIR = 10.0 mg/kg/min`):** $1.44 \times 10.0 \times 1.20 = \mathbf{17.28\text{ g}}$ via `D70%` = **`24.69 mL`** ($58.75\text{ kcal}$).
  - **Separate `SMOFlipid 20%` (`3.0 g/kg/d` $\ge 2.2\text{ g/kg/d}$ preterm EFAD floor):** $3.0 \times 1.20 = \mathbf{3.60\text{ g}}$ = **`18.00 mL/day`** ($36.00\text{ kcal}$), divided into **`2 × 9.00 mL` amber syringes q12h** over `24 hr` (`0.75 mL/hr` = `0.625 mL/kg/hr` = **`0.125 g/kg/hr` $\le 0.15\text{ g/kg/hr}$**).
  - **Total Energy:** $16.80 + 58.75 + 36.00 = \mathbf{111.55\text{ kcal/day}}$ (**`92.96 kcal/kg/day`**).
  - **2-in-1 Bag Volume:** $180.0 - 18.0 = \mathbf{162.00\text{ mL/day}}$ (`6.75 mL/hr`).
- **Neonatal Bone Mineralization (`Ca:P = 1.7 : 1 mg:mg` Exact Target) & Additives:**
  - `Calcium` (`3.80 mEq/kg`): **`4.56 mEq`** = **`91.38 mg` elemental Ca** (`Ca Gluconate 10%` = **`9.81 mL`**)
  - `Phosphorus` (`1.45 mmol/kg`): **`1.74 mmol`** = **`53.89 mg` elemental P** (`NaPhos` = **`0.58 mL`**, contributing `2.32 mEq Na`) $\implies \text{Ca:P Ratio} = 91.38 / 53.89 = \mathbf{1.70 : 1\text{ mg:mg}}$ (`1.31 : 1 mmol:mmol` — **PASS**!)
  - Remaining `Na` (`3.0 mEq/kg = 3.60 mEq` total): $3.60 - 2.32 = \mathbf{1.28\text{ mEq}}$ as `NaAcetate (2 mEq/mL)` = **`0.64 mL`**
  - `Potassium` (`2.5 mEq/kg = 3.00 mEq`): `KCl (2 mEq/mL)` = **`1.50 mL`**
  - `Magnesium` (`0.4 mEq/kg = 0.48 mEq`): `MgSO4 50%` = **`0.12 mL`**
  - `ELCYS` L-Cysteine HCl (`22 mg/g AA` × `4.20 g` = **`92.40 mg`**): $92.40 / 50 = \mathbf{1.85\text{ mL}}$ (contributes **`0.53 mEq Cl-`** acid load!)
  - `Levocarnitine` (`10 mg/kg` = **`12.0 mg`**): **`0.06 mL`** (`200 mg/mL`)
  - `Heparin` (`0.5 units/mL` × `162 mL` = **`81 units`**): **`0.81 mL`** (`100 u/mL` neonatal stock; allowed in 2-in-1, **hard-blocked** if 3-in-1 TNA attempted!)
  - `Infuvite Pediatric`: **`3.25 mL/day`** (FDA PI `1 to <3 kg`; or `2.40 mL/day` under NAG-AMA `2 mL/kg` toggle)
  - `Multrys` (`0.3 mL/kg = 0.36 mL` $\to$ rounded to nearest `0.1 mL`): **`0.40 mL/day`** (`Zn 400 mcg`, `Cu 24 mcg`, `Mn 1.2 mcg`, `Se 2.4 mcg`; note `Mn` stock contamination rule — zero extra Mn added!)
  - `SWFI`: $162.00 - 85.71 = \mathbf{76.29\text{ mL}}$ (`2.59% AA`, `10.67% Dex` in 2-in-1 bag).
  - **Mandatory Neonatal Banners:** **`Complete Photoprotection Required (Amber Bag + Amber DEHP-Free Tubing)`**, **`1.2-micron In-Line Filter Below Y-Site`**, **`No Routine Insulin for Preterm Growth`**.
