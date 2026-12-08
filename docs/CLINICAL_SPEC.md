# Parenteral Nutrition Decision-Support & Ordering Calculator — Master Clinical Specification (`docs/CLINICAL_SPEC.md`)

**Scope:** USA-Only Clinical Practice (`ASPEN` Primary Clinical Authority + `US FDA DailyMed` Prescribing Information)  
**Release Roadmap:** `v1.0` Adult Parenteral Nutrition · `v1.1` Pediatric & Term/Preterm NICU Parenteral Nutrition  
**License:** Apache-2.0 · **Privacy:** 100% Client-Side, Zero-PHI

> **Clinical Decision-Support Disclaimer:** This specification defines deterministic clinician decision-support calculations. Final compounding compatibility—especially product-specific calcium-phosphate solubility curves, 3-in-1 Total Nutrient Admixture (TNA) emulsion stability, and medication compatibility—requires verification by an institutional nutrition support pharmacist prior to compounding and administration (*ASPEN PN Safety Consensus Recommendations, JPEN 2014;38:296–333; International PN Summit, AJHP 2024;81(S3):S75–S88*).

---

## 1. Anthropometrics, Unit Conversions & Dosing Weight Selection

### 1.1 Exact Unit Conversions (Internal Engine Always Computes in Metric)
*Source: ASPEN Order Review & Compounding Competencies (Boullata et al., NCP 2016;31:548–555)*
- **Weight:**
  - $\text{Weight (kg)} = \frac{\text{Weight (lb)}}{2.20462262}$ (UI displays rounded to `0.1 kg` for adults, `0.01 kg` for pediatrics, `0.001 kg` [`1 g`] for neonates)
  - Neonatal/Infant `lb + oz`: $\text{Weight (kg)} = \frac{\text{lb} + (\text{oz} / 16)}{2.20462262}$
- **Height / Length:**
  - $\text{Height (cm)} = \text{Height (in)} \times 2.54$
- **Body Mass Index (BMI):**
  - $\text{BMI (kg/m}^2\text{)} = \frac{\text{Actual Weight (kg)}}{[\text{Height (cm)} / 100]^2}$
- **Body Surface Area (Mosteller Formula):** (*ASPEN Skills Lab 4.0 Fluid & Sodium, 2023*)
  - $\text{BSA (m}^2\text{)} = \sqrt{\frac{\text{Height (cm)} \times \text{Weight (kg)}}{3600}}$

### 1.2 Ideal Body Weight (IBW), Adjusted Body Weight (AdjBW) & Dosing Weight Rules
*Sources: ASPEN Adult Nutrition Support Core Curriculum, 3rd Ed. (2017); ASPEN PN Dosing 1-Sheet (2020); SCCM/ASPEN Critical Care Guidelines (2016); ASPEN-FELANPE ECF Guidelines (2017)*
- **Hamwi IBW (Standard RD Clinical Default for Adults $\ge 60\text{ in}$):**
  - **Male:** $\text{IBW (kg)} = 48.0 + 2.7 \times (\text{Height}_{\text{in}} - 60)$ *(or $106\text{ lb} + 6\text{ lb/in over }60\text{ in}$, divided by $2.2$)* — **Note:** Support clinician preference toggle between exact metric Hamwi ($48.0 + 2.7\Delta\text{in}$ male / $45.5 + 2.2\Delta\text{in}$ female), classic US pound Hamwi ($(106 + 6\Delta\text{in})/2.2$ male / $(100 + 5\Delta\text{in})/2.2$ female), and **Devine IBW** ($50.0 + 2.3\Delta\text{in}$ male / $45.5 + 2.3\Delta\text{in}$ female). For height $< 60\text{ in}$, subtract $2.5\text{ lb/in}$ ($1.13\text{ kg/in}$) per standard Hamwi adjustment.
- **Adjusted Body Weight (for Fluid & Optional Non-ICU Obese Estimation when $\text{ABW} > 120\%\text{ IBW}$ or $\text{BMI} \ge 30$):**
  - $\text{AdjBW}_{0.25}\text{ (kg)} = \text{IBW} + 0.25 \times (\text{ABW} - \text{IBW})$ *(clinician-selectable coefficient `0.25` or `0.40`)*
- **Dosing Weight Selection Hierarchy:**
  1. **Underweight / Normal / Overweight ($\text{BMI} < 30\text{ kg/m}^2$):** Use **Actual Body Weight (ABW)** (or estimated dry/euvolemic weight in edema, ascites, anasarca, or hepatic/heart/renal fluid overload).
  2. **Obesity ($\text{BMI} \ge 30\text{ kg/m}^2$):**
     - **ASPEN 2020 General Adult PN Dosing:** Energy `22–25 kcal/kg IBW/day`; Protein `2.0–2.5 g/kg IBW/day`.
     - **SCCM/ASPEN ICU & ECF Hypocaloric High-Protein Option:**
       - Energy: $\text{BMI } 30\text{–}50\text{ kg/m}^2 \implies 11\text{–}14\text{ kcal/kg ABW/day}$; $\text{BMI} > 50\text{ kg/m}^2 \implies 22\text{–}25\text{ kcal/kg IBW/day}$.
       - Protein: $\text{BMI } 30\text{–}40\text{ kg/m}^2 \implies 2.0\text{ g/kg IBW/day}$; $\text{BMI} > 40\text{ kg/m}^2 \implies 2.5\text{ g/kg IBW/day}$.
     - **Fluid in Obesity:** Use **IBW or AdjBW** (never raw ABW, which overestimates fluid needs; *ASPEN Fluid & Electrolytes 2023*).
     - **GIR & Max ILE Infusion Rate (`g/kg/hr`):** Compute on **Dosing Weight** and display parallel check on **IBW** in obesity so hyperglycemia/hypertriglyceridemia ceilings are never masked by excess adipose mass.

---

## 2. Substrate Caloric Densities, GIR & Concomitant Lipid Medication Deductions

### 2.1 Verified US Macronutrient Caloric Factors
*Sources: ASPEN PN Dosing 1-Sheet (2020); ASPEN Adult ILE Safety (Mirtallo et al., NCP 2020;35:769–782); FDA DailyMed PIs*

| Nutrient / Product | US Caloric Factor | Basis & FDA PI Notes |
| :--- | :---: | :--- |
| **Crystalline Amino Acids (Protein)** | **`4.0 kcal/g`** | Total energy always includes protein calories in US ASPEN practice (`1 g Nitrogen ≈ 6.25 g Protein`, or product-specific N ratio in PI). |
| **Dextrose Hydrous, USP** (`D70`, `D50`, `Clinimix` stocks) | **`3.4 kcal/g`** | Monohydrate ($\text{C}_6\text{H}_{12}\text{O}_6 \cdot \text{H}_2\text{O}$, MW `198.17`). Note: Baxter `Clinimix 8/10` (`100 g/L`) & `8/14` (`140 g/L`) PIs print `343` & `477 kcal/L` from dextrose; use exact PI label kcal for MCBs. |
| **Dextrose Anhydrous** (dual-listed in `Kabiven` / `Perikabiven` PIs) | **`~3.74 kcal/g`** (`= 3.4 / 0.9091`) | $1.00\text{ g anhydrous} = 1.10\text{ g monohydrate} \times 3.4\text{ kcal/g} = 3.74\text{ kcal}$. |
| **20% Lipid Injectable Emulsions** (`Intralipid 20%`, `Nutrilipid 20%`, `Clinolipid 20%`, `SMOFlipid 20%`) | **`2.0 kcal/mL`** (`10.0 kcal/g` lipid) | `0.20 g lipid/mL`; `2,000 kcal/L` includes triglyceride (`~1.8 kcal/mL`) + egg phospholipid & glycerol (`~0.2 kcal/mL`). |
| **30% Lipid Injectable Emulsion** (`Intralipid 30%` Bulk for TNA only) | **`3.0 kcal/mL`** (`10.0 kcal/g` lipid) | `0.30 g lipid/mL`; pharmacy bulk package ONLY (never direct IV infusion). |
| **10% Fish Oil ILE** (`Omegaven 10%`) | **`1.12 kcal/mL`** (`11.2 kcal/g` lipid) | `0.10 g fish oil/mL`; FDA PI Section 11: `112 kcal/100 mL` (`1,120 kcal/L`) due to glycerol + egg phospholipid emulsifier in 10% concentration. |
| **10% Soybean Oil ILE** (`Intralipid 10%` / `Propofol 1%` vehicle) | **`1.1 kcal/mL`** (`11.0 kcal/g` lipid) | `0.10 g soybean oil/mL`; discouraged as nutritional ILE in neonates due to high phospholipid:TG ratio. |

### 2.2 Glucose Infusion Rate (GIR) — Continuous & Cyclic
*Sources: ASPEN PN Dosing 1-Sheet (2020), p. 3; ASPEN Skills Lab 2.0 Dosing Macros (2023), p. 3*
- **Continuous 24-Hour GIR (`mg/kg/min`):**
  $$\text{GIR}_{24\text{h}}\text{ (mg/kg/min)} = \frac{\text{Dextrose}_{\text{hydrous}}\text{ (g/day)} \times 1000}{\text{Weight (kg)} \times 24\text{ hr} \times 60\text{ min/hr}} = \frac{\text{Dextrose}_{\text{hydrous}}\text{ (g/day)} \times 1000}{\text{Weight (kg)} \times 1440}$$
- **Instantaneous / Peak Infusion Rate GIR (for Cyclic PN or Custom Duration $T_{\text{hr}} < 24\text{ hr}$):**
  $$\text{GIR}_{\text{rate}}\text{ (mg/kg/min)} = \frac{\text{Dextrose Concentration (g/mL)} \times \text{Flow Rate (mL/hr)} \times 1000}{\text{Weight (kg)} \times 60}$$
- **Inverse Formula (Target GIR $\to$ Max Daily Dextrose Grams over 24 h):**
  $$\text{Dextrose (g/day)} = \frac{\text{GIR}_{\text{target}} \times \text{Weight (kg)} \times 1440}{1000} = 1.44 \times \text{GIR}_{\text{target}} \times \text{Weight (kg)}$$
  *(Quick clinical check: `4 mg/kg/min` = `5.76 × kg`; `5 mg/kg/min` = `7.20 × kg`)*

### 2.3 Propofol, Clevidipine & Non-PN Dextrose Carrier Deductions
*Sources: 2024 International PN Summit Statement 11b & 11c (AJHP 2024); SMOFlipid PI Sec 2.3; 2.0 Macronutrients.pptx Slide 9*
1. **Propofol 1% (`10 mg/mL` in 10% Soybean Oil ILE = `1.1 kcal/mL`, `0.10 g SO-lipid/mL`):**
   - $\text{Propofol Volume (mL/day)} = \text{Rate (mL/hr)} \times \text{Infusion Hours/day}$ *(or if entered in $\text{mcg/kg/min}$: $\text{Rate}_{\text{mL/hr}} = \frac{\text{Dose}_{\text{mcg/kg/min}} \times \text{Weight}_{\text{kg}} \times 60}{10,000}$)*
   - $\text{Propofol kcal/day} = \text{Volume}_{\text{mL/day}} \times 1.1\text{ kcal/mL}$
   - $\text{Propofol Soybean Lipid (g/day)} = \text{Volume}_{\text{mL/day}} \times 0.10\text{ g/mL}$
   - $\text{Propofol Inherent Phosphorus (mmol/day)} = \frac{\text{Volume}_{\text{mL/day}}}{1000} \times 15\text{ mmol/L}$
2. **Clevidipine (`0.5 mg/mL` in 20% Soybean Oil ILE = `2.0 kcal/mL`, `0.20 g SO-lipid/mL`):**
   - $\text{Clevidipine kcal/day} = \text{Volume}_{\text{mL/day}} \times 2.0\text{ kcal/mL}$; $\text{Lipid (g/day)} = \text{Volume}_{\text{mL/day}} \times 0.20\text{ g/mL}$
3. **Deduction Rule:**
   - Subtract concomitant lipid-medication `kcal/day` and `lipid g/day` from the PN lipid target first (reducing or holding PN ILE if Propofol/Clevidipine meets or exceeds daily lipid/EFA targets; note pure SO-ILE vehicle in Propofol provides `~10.8 mg LA/mL`, so `≥204 mL/day` Propofol covers adult EFAD for a 1,000 kcal regimen, `≥408 mL/day` for a 2,000 kcal regimen!).
   - Subtract concomitant continuous IV dextrose carrier fluids (e.g., `D5W` medication drips = `50 g/L` dextrose = `170 kcal/L`) from daily PN dextrose & fluid allotment—**mandatory** in Refeeding Syndrome and ICU glycemic control.

---

## 3. Age- & Condition-Stratified Dosing Ranges (ASPEN Verified)

### 3.1 Adult Dosing Matrix (`v1.0` Core)
*Sources: ASPEN PN Dosing 1-Sheet (Nov 2020); ASPEN Refeeding Consensus (da Silva et al., NCP 2020); ASPEN Adult ILE Safety (Mirtallo et al., NCP 2020); ASPEN-FELANPE ECF Guidelines (JPEN 2017); ASPEN Fluid & Electrolytes (2023)*

| Adult Cohort / Condition | Protein / AA (`g/kg/d`) | Total Energy (`kcal/kg/d`) | Dextrose / GIR Ceiling | ILE (`g/kg/d`) | Fluid (`mL/kg/d`) |
| :--- | :---: | :---: | :--- | :--- | :---: |
| **Stable Adult (Maintenance)** | `0.8 – 1.5` | `20 – 30` | GIR `4 – 5 mg/kg/min` (Day 1 central PN: `100–150 g` CHO, max `200 g`) | SO-ILE: `1.0` (max `2.5`)<br>SMOFlipid: `1.0 – 2.0` (max `2.5`)<br>Clinolipid: `1.0 – 1.5` (max `2.5`) | `30 – 40` (`35` age 18–55; `30` age 56–75; `25` age >75) |
| **Critically Ill / Trauma / Sepsis** | `1.2 – 2.5` | `20 – 30` *(Early acute ICU Days 1–2: `15–20`)* | GIR `< 4 mg/kg/min` | SO-ILE: `< 1.0` (or hold/limit `≤100 g/wk` wk 1)<br>Multi-oil (`SMOF`/`Clinolipid`): `1.0 – 1.5` (max `2.5`) | Minimal to deliver macros |
| **Traumatic Brain Injury (TBI)** | `1.5 – 2.5` | `20 – 30` | GIR `< 4 mg/kg/min` | As ICU | Euvolemic / Na goal |
| **Burns** | `1.5 – 2.0` | `20 – 30` (or IC) | GIR `≤ 5 mg/kg/min` | `< 1.0` SO-ILE; `1.0–1.5` multi-oil | Per burn resuscitation |
| **Open Abdomen** | Base + `15–30 g AA / L` exudate | `20 – 30` | GIR `< 4 mg/kg/min` | As ICU | Account for exudate loss |
| **High-Output Enterocutaneous Fistula (`>500 mL/d`)** | `1.5 – 2.0` (up to `2.5` in EAF) | `25 – 30` | GIR `≤ 4–5 mg/kg/min` | `≤ 1.0` SO-ILE; `1.0–1.5` multi-oil | `30–40` + GI effluent replacement |
| **Obese (`BMI ≥ 30 kg/m²`)** | `2.0 – 2.5` **(IBW)** *(BMI 30–40: `2.0`; >40: `2.5` IBW)* | **IBW:** `22 – 25`<br>*(ICU ABW alt: BMI 30–50: `11–14` ABW; >50: `22–25` IBW)* | GIR `≤ 4 mg/kg/min` (check IBW) | `≤ 1.0` **(IBW)** | `30–35` **(IBW or AdjBW)** |
| **AKI (Non-Dialysis)** | `0.8 – 2.0` | `20 – 30` | GIR `≤ 4–5 mg/kg/min` | `1.0` (max `2.5`) | Per volume / UOP status |
| **CKD on Maintenance Hemodialysis** | `1.2` *(up to `1.2–1.5`)* | `20 – 30` | GIR `≤ 4–5 mg/kg/min` | `1.0` (max `2.5`) | Restricted (`~1000 mL` + UOP) |
| **CRRT** | Base + `0.2 g/kg/d` (**not to exceed `2.5 g/kg/d`**) | `20 – 30` *(account for citrate kcal if regional citrate)* | GIR `< 4 mg/kg/min` | As ICU | Per CRRT net ultrafiltration |
| **Hepatic Failure** | `1.2 – 2.0` (**dry weight**) | `20 – 30` (**dry weight**) | GIR `≤ 4 mg/kg/min` | `≤ 1.0` (prefer multi-oil) | `20 – 25` (fluid/Na restricted if ascites) |
| **Heart Failure / Fluid-Restricted / >75 yr Comorbid** | Per clinical status | `20 – 30` | GIR `≤ 4–5 mg/kg/min` | `1.0 – 1.5` (concentrated TNA/2-in-1) | `20 – 25` |
| **Refeeding Syndrome Risk (Day 1 Start)** | Up to `1.2 – 1.5` (may start at/near goal) | **`10 – 20 kcal/kg/d`** *(severe risk: `~10 kcal/kg/d` or `33%` goal)* | **`100 – 150 g/d` total CHO** *(severe risk: **`≤ 100 g/d`** incl. IV drips)*; advance `+33%` goal q1–2d | `≤ 1.0` (keep total kcal within `10–20 kcal/kg/d`) | Conservative (`20–30`, avoid Na/water overload) |

### 3.2 Neonatal & Pediatric Macronutrient Dosing Matrix (`v1.1` Ready)
*Sources: ASPEN PN Dosing 1-Sheet (Nov 2020); 2023 ASPEN Preterm Infant Guidelines (Robinson et al., JPEN 2023;47:830–858); SMOFlipid PI (03/2022); Clinolipid PI (2024); ASPEN Pediatric ILE Safety (Cober et al., NCP 2021)*

| Age Group | AA Initiation (`g/kg/d`) | AA Goal (`g/kg/d`) | GIR Init → Advance → Goal (`mg/kg/min`) | ILE Init → Advance → Goal (`g/kg/d`) | Max ILE Rate |
| :--- | :---: | :---: | :---: | :--- | :---: |
| **Preterm Neonate (`<37 wk`)** | `1.5 – 3.0` (**NEVER `>3.0`** on Day 1) | **`3.0 – 3.5`** (**Max `3.5`** per 2023 ASPEN) | `6 – 8` → `+1–2/d` → `10 – 14` (max `14–18`) | `0.5 – 1.0` → `+0.5–1.0/d` → **`3.0`** *(SMOFlipid EFAD floor: `2.2`; Omegaven PNAC: `1.0`)* | **`0.15 g/kg/hr`** (`0.75 mL/kg/hr` 20%; `1.5 mL/kg/hr` 10% Omegaven); infuse over `20–24 h` |
| **Term Neonate (`<1 yr`)** | `2.5 – 3.0` | `2.5 – 3.0` | `6 – 8` → `+1–2/d` → `10 – 14` (max `14–18`) | `0.5 – 1.0` → `+0.5–1.0/d` → `2.5 – 3.0` (max `3.0`; Omegaven PNAC: `1.0`) | **`0.15 g/kg/hr`** (`12–24 h`; `20–24 h` neonates) |
| **Children (`1 – 10 yr`)** | `1.5 – 2.5` | `1.5 – 2.5` | `3 – 6` → `+1–2/d` → `8 – 10` | `1.0 – 2.0` → `+0.5–1.0/d` → `2.5 – 3.0` (SO-ILE `2.5`; SMOF/Clinolipid max `3.0`; Omegaven `1.0`) | **`0.15 g/kg/hr`** (`12–24 h`) |
| **Adolescents (`11 – 17 yr`)** | `0.8 – 2.0` | `0.8 – 2.0` | `2.5 – 3.0` → `+1–2/d` → `5 – 6` | `1.0` → `+1.0/d` → `2.0 – 2.5` (max `2.5`; Omegaven `1.0`) | **`0.15 g/kg/hr`** (`0.10–0.15` per PI; `12–24 h`) |

- **Pediatric Maintenance Fluid (Holliday-Segar):**
  - First `10 kg`: `100 mL/kg/day`
  - Next `10 kg` (`10.1–20 kg`): `1,000 mL + 50 mL/kg` for each kg `> 10 kg`
  - Above `20 kg`: `1,500 mL + 20 mL/kg` for each kg `> 20 kg` *(Adult age-adjusted Holliday-Segar: `+20 mL/kg` >20 kg if `≤50 yr`; `+15 mL/kg` >20 kg if `>50 yr`)*

### 3.3 Electrolyte Daily Dosing & Suggested Safety Ceilings
*Sources: ASPEN PN Dosing 1-Sheet (2020) Tables 2 & 6; 3.0 Fluid & Electrolytes.pptx Slides 17–18; 5.0 K and Mg.pdf*

| Electrolyte | Ordering Unit | Adult Standard Daily Dose | Adult Suggested Max Ceiling (Soft/Hard Alert) | Preterm Neonates | Infants / Children (`≤50 kg`) | Adolescents / Children `>50 kg` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Sodium (`Na+`)** | `mEq` | `1 – 2 mEq/kg/d` | `154 mEq/L` (isotonic NS ceiling; `>154 mEq/L` hypertonic alert) | `2 – 5 mEq/kg/d` | `2 – 5 mEq/kg/d` | `1 – 2 mEq/kg/d` |
| **Potassium (`K+`)** | `mEq` | `1 – 2 mEq/kg/d` | `100 mEq/L` conc; `400 mEq/d` total; **Rate: `≤10 mEq/hr` unmonitored / PPN, `≤20 mEq/hr` central w/ ECG** | `2 – 4 mEq/kg/d` | `2 – 4 mEq/kg/d` | `1 – 2 mEq/kg/d` |
| **Calcium (`Ca2+`)** | `mEq` | `10 – 15 mEq/d` | `25 mEq/d` (subject to Ca-Phos & TNA limits) | `2 – 4 mEq/kg/d` (`~3.8 mEq/kg/d` = `76 mg/kg/d` optimal short-term bone) | `0.5 – 4 mEq/kg/d` | `10 – 20 mEq/d` |
| **Phosphorus (`P`)** | **`mmol` ONLY** | `20 – 40 mmol/d` | `60 mmol/d` (include hidden `15 mmol/L` ILE P in clinical review) | `1 – 2 mmol/kg/d` *(Optimal Ca:P = `1.7:1 mg:mg` = `1.3:1 mmol:mmol`)* | `0.5 – 2 mmol/kg/d` | `10 – 40 mmol/d` |
| **Magnesium (`Mg2+`)** | `mEq` | `8 – 20 mEq/d` | `48 mEq/d` (TNA divalent `Ca + Mg < 20 mEq/L`) | `0.3 – 0.5 mEq/kg/d` | `0.3 – 0.5 mEq/kg/d` | `10 – 30 mEq/d` |
| **Chloride (`Cl-`) & Acetate (`Ac-`)** | `mEq` | As needed for acid-base balance | Balanced against total Na + K cations | As needed for acid-base | As needed for acid-base | As needed for acid-base |

---

## 4. Essential Fatty Acid Deficiency (EFAD) Minimum Check

*Sources: ASPEN Adult ILE Safety Table 7 (Mirtallo et al., NCP 2020;35:778, July 2020 Revision); Skills Lab 3.0 PN Lipids Basics (2023); SMOFlipid Pediatric Dosing (2022)*

### 4.1 Adult EFAD Prevention Thresholds
To prevent adult EFAD, the regimen must deliver **`≥ 2%` of total daily calories from Linoleic Acid (LA, $\omega$-6)** AND **`≥ 0.25%` of total daily calories from $\alpha$-Linolenic Acid (ALA, $\omega$-3)** (at `9 kcal/g` pure fatty acid: $\text{Min LA}_{\text{mg/d}} = \frac{0.02 \times \text{Total kcal}}{9} \times 1000 = 2.222 \times \text{Total kcal}$):

| Adult ILE Product | Mean LA (`mg/mL`) | Mean ALA (`mg/mL`) | Minimum ILE `g/day` Formula | Min `% of Total kcal` from ILE | Example @ `1,500 kcal/d` | Example @ `2,000 kcal/d` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **`Intralipid 20%` / `Nutrilipid 20%`** (100% Soy) | `108` | `16` | $\text{kcal}_{\text{total}} \times 0.0041$ (`mL = g × 5`) | **`≥ 4.1%`** | `6.1 g` (`30.6 mL`) | `8.2 g` (`40.8 mL`) |
| **`SMOFlipid 20%`** (30/30/25/15 Multi-oil) | `35` | `4.5` | $\text{kcal}_{\text{total}} \times 0.0126$ (`mL = g × 5`) | **`≥ 12.6%`** | `18.9 g` (`94.3 mL`) | `25.1 g` (`125.7 mL`) |
| **`Clinolipid 20%`** (80% Olive / 20% Soy) | `35.8` | `4.7` | $\text{kcal}_{\text{total}} \times 0.0123$ (`mL = g × 5`) | **`≥ 12.3%`** | `18.4 g` (`92.2 mL`) | `24.6 g` (`122.9 mL`) |

- **Intermittent / Weekly ILE Support:** If ILE is dosed `<7 days/week` (e.g., `250 mL` twice weekly in HPN or ICU SO-ILE restriction `≤100 g/week`), compute average daily ILE `g/day = Weekly_g / 7` against the product's EFAD floor! Warn if ILE is completely omitted for `> 7–14 days` in adults (`> 2–3 days` in preterm infants).
- **Pediatric / Preterm SMOFlipid EFAD Floor (`v1.1`):** Preterm infants require **`≥ 2.2 g/kg/day`** of `SMOFlipid`; term neonates through 17 years require **`≥ 30% of total kcal`** from `SMOFlipid` when `SMOFlipid` is the sole lipid source (never apply `1 g/kg/d` SO-ILE lipid-minimization dosing to `SMOFlipid` or `Clinolipid`!). For `Omegaven 10%` in pediatric PNAC, `1.0 g/kg/day` prevents/reverses EFAD via direct downstream `ARA` + `DHA`/`EPA`.

---

## 5. Multi-Chamber Bag (MCB-PN) & Custom Compounding Math

### 5.1 US Multi-Chamber Bag (MCB-PN) Sizing Algorithms
*Sources: Clinimix calculation sheet.xlsx (audited & corrected); Baxter Clinimix PI; Fresenius Kabi Kabiven & Perikabiven PIs*
- **2-Chamber Bags (`Clinimix` & `Clinimix E`):** Clinician selects 1 of 4 sizing drivers (plus optional separate Y-site or pharmacy-admixed ILE of volume $V_{\text{ILE}}$ providing $E_{\text{ILE}} = V_{\text{ILE}} \times \text{kcalPerMl}_{\text{ILE}}$):
  1. **Energy-Driven:** $V_{\text{MCB}}\text{ (mL)} = \frac{\text{Target kcal/d} - E_{\text{ILE}} - E_{\text{propofol}}}{\text{Bag kcal/L}} \times 1000$
  2. **Protein-Driven:** $V_{\text{MCB}}\text{ (mL)} = \frac{\text{Target AA (g/d)}}{\text{Bag AA (g/L)}} \times 1000$
  3. **Dextrose-Driven:** $V_{\text{MCB}}\text{ (mL)} = \frac{\text{Target Dextrose (g/d)}}{\text{Bag Dextrose (g/L)}} \times 1000$
  4. **Volume-Driven:** $V_{\text{MCB}}\text{ (mL)} = \text{Target MCB Volume (mL/d)}$
  - Delivered nutrients scale linearly by $\frac{V_{\text{MCB}}}{1000}$ (plus bag-count selection: `1 L` vs `2 L` container wastage display).
- **3-Chamber Bags (`Kabiven` & `Perikabiven`):**
  - May be infused as a **full commercial bag** (`1026`, `1540`, `2053`, `2566 mL` for `Kabiven`; `1440`, `1920`, `2400 mL` for `Perikabiven`) OR **partial bag volume** $V_{\text{infused}} \le V_{\text{bag}}$ over $T$ hours (`12–24 hr`), subject to FDA PI max infusion rates (**`Kabiven ≤ 2.6 mL/kg/hr`**, **`Perikabiven ≤ 3.7 mL/kg/hr`**, and max daily volume **`≤ 40 mL/kg/day`**).
  - **Mandatory MCB Safety Prompts:**
    - Pharmacy must activate/roll vertical seals and add daily **MVI + Trace Elements** under USP `<797>` sterile conditions prior to dispensing.
    - **Electrolyte-Containing MCBs (`Clinimix E`, `Kabiven`, `Perikabiven`) contain `CaCl2`:** Flag hard warning if clinician attempts to add extra Calcium Gluconate or extra Phosphate to an electrolyte-containing MCB without pharmacy verification against manufacturer `CaCl2` stability limits (*Skills Lab 8.0 Compounding, 2023*).

### 5.2 Custom Compounded PN (`2-in-1` & `3-in-1 TNA`) Stock Volume Equations
Given selected base stocks (`AA Stock` concentration $C_{\text{AA}}\text{ g/mL}$, `Dextrose Stock` $C_{\text{Dex}}\text{ g/mL}$ [default `D70` = `0.70 g/mL`], optional `ILE Stock` $C_{\text{ILE}}\text{ g/mL}$ [default `20%` = `0.20 g/mL` in 3-in-1 TNA, or `0 mL` in bag if infused separately via Y-site in 2-in-1]):
1. **Macronutrient Stock Volumes:**
   $$V_{\text{AA}}\text{ (mL)} = \frac{\text{Ordered AA (g)}}{C_{\text{AA}}}, \quad V_{\text{Dex}}\text{ (mL)} = \frac{\text{Ordered Dextrose (g)}}{C_{\text{Dex}}}, \quad V_{\text{ILE\_in\_bag}}\text{ (mL)} = \frac{\text{Ordered Admixed Lipid (g)}}{C_{\text{ILE}}}$$
2. **Electrolyte & Additive Volumes ($V_{\text{additives}}$):** Sum exact `mL` of each salt concentrate (Section 6), MVI (`10 mL` adult / `1.5–5 mL` peds), Trace Elements (`1 mL` Tralement / `0.2–1 mL` Multrys + single-entity vials), Insulin (`units / 100`), Famotidine, Thiamine, L-Cysteine, Levocarnitine.
3. **Minimum Compoundable Volume Check & Sterile Water for Injection (`SWFI`):**
   $$V_{\text{solutes}} = V_{\text{AA}} + V_{\text{Dex}} + V_{\text{ILE\_in\_bag}} + V_{\text{additives}}$$
   - If $V_{\text{target}} < V_{\text{solutes}}$: Trigger **`VOLUME_EXCEEDED_BY_SOLUTES` error** showing exact minimum achievable volume $\lceil V_{\text{solutes}} \rceil\text{ mL}$ (and suggesting switching to higher-concentration stocks like `ProSol 20%` + `D70%`).
   - Otherwise: $V_{\text{SWFI}}\text{ (mL)} = V_{\text{target}} - V_{\text{solutes}}$.
4. **Final Admixture Percentages (g/100 mL of Final Bag Volume $V_{\text{target}}$):**
   $$\%\text{AA}_{\text{final}} = \frac{\text{AA (g)}}{V_{\text{target}}} \times 100, \quad \%\text{Dex}_{\text{final}} = \frac{\text{Dex (g)}}{V_{\text{target}}} \times 100, \quad \%\text{Lipid}_{\text{final}} = \frac{\text{Lipid}_{\text{in\_bag}}\text{ (g)}}{V_{\text{target}}} \times 100$$

---

## 6. 5-Step Electrolyte Salt Balancing & Acid-Base Algorithm

*Sources: 3.0 Fluid & Electrolytes.pptx Slide 19; 4.0 Acid-Base Balance.pptx Slide 9; 5.0 K and Mg.pdf p. 6; FDA DailyMed Electrolyte PIs*

### 6.1 Exact Salt Stoichiometry & Stock Concentrates
1. **Phosphate Salts (Step 1 — Always Dose Phosphorus First in `mmol`):**
   - **Potassium Phosphates Injection, USP:**
     - Formulary Option A (Default — Fresenius Kabi / American Regent): **`3.0 mmol P/mL` + `4.4 mEq K/mL`** (`1 mmol P = 1.4667 mEq K`, `7.4 mOsm/mL`)
     - Formulary Option B (CMP Pharma NDA): **`3.0 mmol P/mL` + `4.7 mEq K/mL`** (`1 mmol P = 1.5667 mEq K`, `~7.7 mOsm/mL`)
   - **Sodium Phosphates Injection, USP:**
     - **`3.0 mmol P/mL` + `4.0 mEq Na/mL`** (`1 mmol P = 1.3333 mEq Na`, `7.0 mOsm/mL`)
   - *Selection Logic:* Default to `Potassium Phosphates` unless `K+` requirement is low/zero (e.g., hyperkalemia / renal failure) or `K_from_KPhos` would exceed total desired `K+`—in which case split or switch to `Sodium Phosphates` automatically!
2. **Residual Potassium (`K+`) & Sodium (`Na+`) Allocation (Steps 2 & 3):**
   - $\text{K}_{\text{rem}}\text{ (mEq)} = \max(0,\; \text{K}_{\text{target}} - \text{K}_{\text{from\_KPhos}})$
   - $\text{Na}_{\text{rem}}\text{ (mEq)} = \max(0,\; \text{Na}_{\text{target}} - \text{Na}_{\text{from\_NaPhos}})$
   - *Note:* If $\text{K}_{\text{from\_KPhos}} > \text{K}_{\text{target}}$, automatically cap `KPhos` at $\frac{\text{K}_{\text{target}}}{k_{\text{ratio}}}$ and fulfill remaining phosphorus with `NaPhos` (if $\text{Na}_{\text{target}}$ permits; otherwise alert clinician of coupled Na/K floor from ordered phosphorus!).
3. **Chloride : Acetate Ratio Selection by Serum $\text{HCO}_3^-$ (`CO2` on BMP):**
   *Source: 4.0 Acid-Base Balance.pptx Slide 9*
   | Measured Serum $\text{HCO}_3^-$ (`mEq/L`) | Acid-Base State | Target Added Salt `Cl : Acetate` Ratio |
   | :---: | :--- | :---: |
   | **`≤ 19`** | Significant Metabolic Acidosis | **`0% Cl : 100% Acetate`** (Max Acetate) |
   | **`20 – 22`** | Mild Metabolic Acidosis | **`25% Cl : 75% Acetate`** |
   | **`23 – 25`** *(or no lab entered)* | Normal Acid-Base Balance | **`50% Cl : 50% Acetate`** (`1:1` Balanced) |
   | **`26 – 28`** | Mild Metabolic Alkalosis | **`75% Cl : 25% Acetate`** |
   | **`≥ 29`** | Significant Metabolic Alkalosis | **`100% Cl : 0% Acetate`** (Max Chloride) |
   - *Clinician Manual Slider Override:* Clinicians can always drag/override the `Cl : Acetate` split (`0:100` to `100:0` in 5% or exact `mEq` steps).
   - *Salt Concentrates:* `NaCl 4 mEq/mL` (`8 mOsm/mL`), `NaAcetate 2 mEq/mL` (`4 mOsm/mL`), `KCl 2 mEq/mL` (`4 mOsm/mL`), `KAcetate 2 mEq/mL` (`4 mOsm/mL`).
   - *Intrinsic Amino Acid Buffer Disclosure:* Always display **both** `Added Salt Acetate (mEq)` AND `Total Acetate incl. Amino Acid Stock Buffer (mEq)` (e.g., `Clinisol 15%` = `127 mEq/L`, `Plenamine 15%` = `147.4 mEq/L`, `Travasol 10%` = `88 mEq/L`, `ProSol 20%` = `140 mEq/L`, `TrophAmine 10%` = `96.2 mEq/L`, `Premasol 10%` = `94 mEq/L`)—noting per ASPEN that even at `100% Cl : 0% Acetate`, intrinsic AA acetate remains present, and warning if elevated Anion Gap acidosis (`AG = Na - [Cl + HCO3] > 12`, or albumin-corrected `AG_corr = AG + 2.5 * [4.0 - Albumin] > 12`) is present because acute lactic/ketoacidosis must be treated etiologically rather than masked with PN acetate!
4. **Magnesium (Step 4):** Exclusively **`Magnesium Sulfate 50%`** (`4.06 mEq Mg/mL` = `0.5 g/mL`, `4.06 mOsm/mL`).
5. **Calcium (Step 5):** Exclusively **`Calcium Gluconate 10%`** (`0.465 mEq Ca/mL` = `4.65 mEq/g`, `0.68 mOsm/mL`). **NEVER** offer `Calcium Chloride` as a custom PN additive (*ASPEN PN Myths 2023; Skills Lab 6.0*).

---

## 7. Osmolarity, Calcium-Phosphate & TNA Stability Guardrails

### 7.1 Dual Osmolarity Calculation Engine
1. **Exact USP Stock-Volume Osmolarity (Primary when Compounding Stocks Selected):**
   $$\text{Osmolarity}_{\text{stock}}\text{ (mOsm/L)} = \frac{\sum_{i} \left(V_{i,\text{mL}} \times \text{mOsmPerMl}_{i}\right)}{V_{\text{bag,L}}}$$
   *(Note: For 2-in-1 PN with Y-site ILE, compute aqueous 2-in-1 bag osmolarity directly; also display effective Y-site co-infused osmolarity weighted by hourly flow rates when evaluating peripheral vein tolerance).*
2. **ASPEN Empirical Bedside Check Formula (Displayed in Calculation Breakdown & Fallback):**
   $$\text{Osmolarity}_{\text{empirical}}\text{ (mOsm/L)} = \frac{(10 \times \text{AA}_{\text{g}}) + (5 \times \text{Dex}_{\text{g}}) + (1.35 \times \text{Lipid}_{\text{in\_bag,g}}) + (2 \times [\text{Na}_{\text{mEq}} + \text{K}_{\text{mEq}} + \text{Ca}_{\text{mEq}} + \text{Mg}_{\text{mEq}}])}{V_{\text{bag,L}}}$$
3. **Route Osmolarity Thresholds:**
   - **Peripheral IV (PPN):** Hard ceiling **`≤ 900 mOsm/L`** (*ASPEN 2014 Clinical Guidelines Q2; 2017 Appropriateness Rec 6C*). Also check peripheral osmolarity rate **`< 100 mOsm/hr`** ($\text{Osmolarity}_{\text{L}} \times \text{Rate}_{\text{L/hr}}$).
   - **Midline Catheter:** Soft INS clinical advisory at **`850 – 900 mOsm/L`**, hard ceiling **`> 900 mOsm/L`** (*Skills Lab 1.0 Vascular Access*).
   - **Central Venous Access (PICC, Tunneled, Non-Tunneled CVC, Port):** Unrestricted osmolarity (`> 900 mOsm/L` permitted).

### 7.2 Calcium-Phosphate Compatibility Screening
*Sources: 2014 ASPEN Clinical Guidelines Q7 (Table 13); Skills Lab 6.0 Ca & Phos (2023) pp. 7–11*
Because calcium monohydrogen phosphate ($\text{CaHPO}_4$) precipitation is temperature-, pH-, and amino-acid-brand dependent and **can be fatal**, the calculator implements a **two-tier defense**:
1. **Always-Visible Pharmacy Curve Verification Notice** + **Compounding Sequence Mandate** (`Add Phosphate FIRST, dilute/mix, add Calcium Gluconate LAST`).
2. **Quantitative AA%-Stratified Screening Envelope (Inorganic Phosphate + Ca Gluconate):**
   - Compute final bag concentrations: $[\text{Ca}]_{\text{mEq/L}}$, $[\text{P}_{\text{inorganic}}]_{\text{mmol/L}}$ *(plus separately display hidden ILE organic phospholipid P = `15 mmol/L ILE`, which is covalently bound as lecithin and does not precipitate as inorganic $\text{CaHPO}_4$, though inherent inorganic P in specialty AA stocks MUST be counted)*, and $\%\text{AA}_{\text{final}}$.
   - **Hard Incompatible / Danger Zone Alerts:**
     - If $\%\text{AA}_{\text{final}} < 1.0\%$ with both Ca and P present $\implies$ **`CRITICAL_WARNING` (Unstable Ca-Phos)**
     - If $1.0\% \le \%\text{AA}_{\text{final}} < 2.5\%$ (typical PPN): warn if $[\text{Ca}]_{\text{mEq/L}} > 5\text{–}7\text{ mEq/L}$ with $[\text{P}]_{\text{mmol/L}} > 15\text{ mmol/L}$ or $[\text{Ca}]_{\text{mEq/L}} + [\text{P}]_{\text{mmol/L}} > 20$ (*Boullata 2014 Table 13*).
     - If $2.5\% \le \%\text{AA}_{\text{final}} < 4.0\%$: warn in caution zone ($[\text{Ca}]_{\text{mEq/L}} + [\text{P}]_{\text{mmol/L}} > 30$) and critical zone ($> 38$).
     - If $\%\text{AA}_{\text{final}} \ge 4.0\%$ (central 2-in-1 with Clinisol/Travasol/Plenamine): caution zone when $[\text{Ca}]_{\text{mEq/L}} + [\text{P}]_{\text{mmol/L}} > 40$ or $[\text{Ca}]_{\text{mEq/L}} \times [\text{P}]_{\text{mmol/L}} > 300$, critical zone when sum $> 45$ or $[\text{Ca}] > 15\text{ mEq/L}$ with $[\text{P}] > 25\text{ mmol/L}$ (*calibrated conservatively inside the Clinisol 4%–5% curve on Skills Lab 6.0 p. 10*).
     - In **3-in-1 TNA** (higher pH reduces Ca-Phos solubility AND opalescence hides precipitates!): tighten thresholds by `20%` and enforce divalent cation cap below.
     - In **Preterm/Neonatal 2-in-1 (`TrophAmine`/`Premasol`, `v1.1`)**: apply Premasol `1%–3%` ± `L-Cysteine` solubility curve envelopes (*Skills Lab 6.0 p. 11*).

### 7.3 3-in-1 (TNA) Emulsion Stability Guardrails
*Sources: 2014 ASPEN Clinical Guidelines Q6; 2020 ASPEN Adult ILE Safety; Skills Lab 8.0 Compounding Appendix A (2023)*
- **Hard Contraindications to 3-in-1 TNA:** Neonates/infants, any bag containing **L-Cysteine HCl** (acidic pH cracks emulsion), **Iron Dextran** (trivalent $\text{Fe}^{3+}$ collapses zeta potential), **Heparin** (calcium-heparin flocculation/creaming), or **Albumin**.
- **Divalent Cation Ceiling:** $[\text{Ca}^{2+}]_{\text{mEq/L}} + [\text{Mg}^{2+}]_{\text{mEq/L}} \ge 20\text{ mEq/L}$ (`16–20 mEq/L` caution; `>20 mEq/L` critical cracking risk).
- **Manufacturer-Specific Final Macronutrient Concentration Bounds (`% w/v` in Final TNA Bag):**
  - **`Intralipid 20%` / `Nutrilipid 20%` (ASPEN Standard Floor):** $\%\text{AA} \ge 4.0\%$, $\%\text{Dex} \ge 10.0\%$, $\%\text{Lipid} \ge 2.0\%$.
  - **`SMOFlipid 20%` (Fresenius Kabi Validated Ranges by AA Brand):**
    - w/ `Clinisol 15%`: $\%\text{AA } 2.0\text{–}9.5\%$, $\%\text{Dex } 5.0\text{–}34.2\%$, $\%\text{Lipid } 0.6\text{–}6.7\%$
    - w/ `Travasol 10%`: $\%\text{AA } 2.1\text{–}7.9\%$, $\%\text{Dex } 6.9\text{–}30.0\%$, $\%\text{Lipid } 0.9\text{–}5.7\%$
    - w/ `Plenamine 15%` or `ProSol 20%`: $\%\text{AA } 3.3\text{–}9.2\%$, $\%\text{Dex } 8.8\text{–}34.2\%$, $\%\text{Lipid } 1.2\text{–}6.7\%$
  - **`Clinolipid 20%` (Baxter Validated Ranges by AA Brand):**
    - w/ `Travasol 10%`: $\%\text{AA } 2.2\text{–}6.2\%$, $\%\text{Dex } 5.0\text{–}20.0\%$, $\%\text{Lipid } 2.0\text{–}3.9\%$
    - w/ `Clinisol 15%`: $\%\text{AA } 2.5\text{–}7.5\%$, $\%\text{Dex } 5.0\text{–}20.0\%$, $\%\text{Lipid } 2.0\text{–}3.9\%$
    - w/ `ProSol 20%`: $\%\text{AA } 3.0\text{–}6.0\%$, $\%\text{Dex } 15.0\text{–}25.0\%$, $\%\text{Lipid } 1.0\text{–}5.0\%$
  - **`Omegaven 10%`:** Y-site / separate infusion ONLY (not validated for 3-in-1 TNA compounding).

---

## 8. Cyclic PN Ramp Calculator (Stanford / ASPEN Fail-Safe Algorithm)

*Sources: Longhurst et al., Nutr Clin Pract 2003;18:517–520 (`A Practical Guideline for Calculating Parenteral Nutrition Cycles.pdf`); 01.Checklist; PN Insulin Guideline.KB.docx*

### 8.1 Standard 2-Hour Step-Up / 2-Hour Step-Down Protocol (Default, $T \ge 6\text{ hr}$)
For total daily PN volume $V\text{ (mL)}$ cycled over $T\text{ hours}$ ($4 < T < 24$; typical adult goal `10–14 hr` after stepping down by `4–6 hr/day`, e.g., `24h → 18h → 12h`):
- **Basal Flow Rate ($F$):**
  $$F\text{ (mL/hr)} = \frac{V}{4T - 10}$$
- **Hourly Infusion Schedule:**
  - **Hour 1:** $1F\text{ (mL/hr)}$
  - **Hour 2:** $2F\text{ (mL/hr)}$
  - **Hours 3 through $T - 2$ ($T - 4$ peak hours):** $\text{Peak Rate} = 4F\text{ (mL/hr)}$
  - **Hour $T - 1$ (penultimate hour):** $2F\text{ (mL/hr)}$
  - **Hour $T$ (final hour):** $1F\text{ (mL/hr)}$
- **Exact Volume Verification:** $1F + 2F + 4F(T - 4) + 2F + 1F = (4T - 10)F = V$ (**100.0% volume accuracy**; eliminates the legacy Faubion `0.9V/(T-4)` volume error!).
- **Pump Rounding Adjustment:** Because infusion pumps program to `0.1 mL/hr` (or `1 mL/hr` in adults), compute rounded step rates $R_1, R_2$ and adjust peak rate $R_{\text{peak}} = \frac{V - 2(R_1 + R_2)}{T - 4}$ (displaying both exact unrounded and pump-programmable rates + delivered volume within `<1%`).

### 8.2 Optional 1-Hour Step-Up / 1-Hour Step-Down Adult Protocol ($T \ge 4\text{ hr}$)
Many adult HPN protocols use a 1-hour half-rate taper (`0.5 × Peak` in Hour 1 and Hour $T$, `Peak` for $T - 2$ hours):
$$\text{Volume } V = 0.5P + P(T - 2) + 0.5P = P(T - 1) \implies P = \frac{V}{T - 1}, \quad R_{\text{taper}} = 0.5P$$
*(Both `2-hr Stanford/ASPEN 1x-2x-4x` [default] and `1-hr Half-Rate 0.5x-1x` are supported via a clean toggle; mandatory taper-down alert enforced for all children `< 3 years` per ASPEN 2017 Appropriateness).*

### 8.3 Mandatory Peak-Rate Safety Checks During Cycling
At $\text{Peak Rate}\text{ (mL/hr)}$, automatically verify:
1. **Peak GIR (`mg/kg/min`):** Alert if adult Peak GIR `> 5.0 mg/kg/min` (`> 4.0` in ICU/hyperglycemia) or pediatric/neonatal Peak GIR exceeds age ceiling!
2. **Peak ILE Rate (`g/kg/hr`):** Alert if Peak ILE rate exceeds **`0.10–0.11 g/kg/hr` (adult)** or **`0.15 g/kg/hr` (peds/neonate)**!
3. **Peak Potassium Rate (`mEq/hr`):** Alert if Peak $\text{K}^+$ rate exceeds **`10.0 mEq/hr`** (unmonitored / floor / HPN) or **`20.0 mEq/hr`** (monitored ICU)!
4. **Cyclic Glycemic & Readiness Checks:** Warn against cycling critically ill/unstable patients or if `BG ≥ 160–180 mg/dL`; display POC glucose monitoring reminder (`1 hr after reaching peak rate` and `1 hr after cycle completion`).

---

## 9. Micronutrients, Common US Additives & Hepatobiliary/Insulin Protocols

### 9.1 Multivitamins (MVI)
*Sources: ASPEN Dosing-Multivitamins-PN (2023); Infuvite & M.V.I. DailyMed PIs*
- **Adult (`≥ 11 years`):** **`10 mL/day`** (`Infuvite Adult` or `M.V.I. Adult`, both containing **`150 mcg` Vitamin K1**; or `M.V.I.-12` `10 mL/day` **without Vitamin K** if explicitly required for brittle warfarin management, noting ILEs also contain intrinsic phylloquinone).
- **Pediatric / Neonatal (`< 11 years`, `v1.1`):** `Infuvite Pediatric` or `M.V.I. Pediatric`:
  - **FDA PI Dosing:** `< 1 kg`: **`1.5 mL/d`** · `1 to < 3 kg`: **`3.25 mL/d`** · `≥ 3 kg`: **`5.0 mL/d`**.
  - **ASPEN / NAG-AMA Option:** `< 2.5 kg`: **`2.0 mL/kg/d`** · `≥ 2.5 kg`: **`5.0 mL/d`**.

### 9.2 Trace Elements & Hepatobiliary Cholestasis Rule
*Sources: Tralement & Multrys DailyMed PIs; ASPEN PN Dosing 1-Sheet (2020); `TAKING OUT TRACE WHEN ALK PHOS IS ELEVATED.docx`; 2023 ASPEN Preterm Guidelines*
- **Standard Multi-Trace Dosing:**
  - **`Tralement` (`≥ 10 kg`):** `≥ 50 kg`: **`1.0 mL/day`** (`Zn 3 mg`, `Cu 0.3 mg`, `Mn 55 mcg`, `Se 60 mcg`); `40–49 kg`: `0.8 mL/d`; `30–39 kg`: `0.6 mL/d`; `20–29 kg`: `0.4 mL/d`; `10–19 kg`: `0.2 mL/d` *(plus single-entity Zn/Se/Cu top-up if needed to meet ASPEN per-kg pediatric goals)*.
  - **`Multrys` (`< 10 kg`, `v1.1`):** `0.6 to < 10 kg`: **`0.3 mL/kg/day`** rounded to nearest `0.1 mL` (**max `1.0 mL/day`**, where `1 mL` = `Zn 1,000 mcg`, `Cu 60 mcg`, `Mn 3 mcg`, `Se 6 mcg`); `0.4–0.59 kg`: `0.2 mL QOD` + daily individual `Zn`/`Se`.
- **Hepatobiliary / Cholestasis Trace-Hold Logic (`Cu` & `Mn` Biliary Excretion):**
  - **IF Direct (Conjugated) Bilirubin `> 2.0 mg/dL` OR Total Bilirubin `≥ 2.5 mg/dL`:** Trigger **`CHOLESTASIS_TRACE_HOLD` alert** recommending **discontinuing fixed multi-trace (`Tralement`/`Multrys`)** and switching to **individual `Zinc` (`3–5 mg/d` adult) + `Selenium` (`60–100 mcg/d` adult)** while holding/reducing hepatobiliary-excreted **Copper (`Cu`)** and **Manganese (`Mn`)** (with periodic serum Cu monitoring in long-term PN to prevent Cu-deficiency anemia/neutropenia).
  - **IF Alkaline Phosphatase is Elevated with Normal Bilirubin (`Total Bili < 2.5 mg/dL` and `Direct Bili ≤ 2.0 mg/dL`):** Trigger **`ISOLATED_ALK_PHOS_KEEP_TRACE` clinical pearl** — **DO NOT remove trace elements (`Tralement`)!** Isolated Alk Phos elevation frequently reflects bone turnover (fractures/trauma, bone metastases, osteomalacia, hyperparathyroidism/thyroid disease); confirm hepatic origin via **GGT** or **5'-nucleotidase** first.
- **Renal Impairment Trace Note:** Flag caution on excess **Selenium** and **Zinc** supplementation beyond standard maintenance in severe anuric renal failure without CRRT; highlight **Aluminum `< 5 mcg/kg/day`** FDA ceiling in renal impairment & neonates.
- **Increased GI Loss Zinc Supplementation:** Flag optional extra elemental **Zinc** (`+12 mg Zn/L` small bowel/fistula output; `+17 mg Zn/L` stool/ileostomy output in metabolic balance studies, or standard clinical `+5–10 mg/d` single-entity `Zinc Sulfate`) for high-output diarrhea/ECF.

### 9.3 Regular Human Insulin in PN Protocol
*Source: `PN Insulin Guideline.KB.docx` (2019); ASPEN 2017 Appropriateness; 2023 Preterm Guidelines Q12*
- **Pre-Initiation Hold:** If baseline `BG > 300 mg/dL`, **HOLD PN initiation** until `BG < 200 mg/dL` (`BG Goal: 80–150` or `140–180 mg/dL` inpatient).
- **Initial PN Insulin-to-Carbohydrate Ratio (`ICR`, units Regular Insulin per `g` Dextrose):**
  - **No Diabetes, `HbA1c < 5.7%`, `BG < 140 mg/dL`:** `0 units`
  - **Acute Stress / PN-Induced Hyperglycemia (no prior DM/steroids/obesity):** `BG ≤ 140`: `0 u` · `BG 141–159`: `1 : 20` (`0.05 u/g CHO`) · `BG ≥ 160`: `1 : 15` (`0.067 u/g CHO`)
  - **High-Risk (`Diabetes`, `HbA1c ≥ 5.7%`, `BMI > 30`, `High-Dose Steroids`, or `ICU`) AND `BG ≤ 200 mg/dL`:** `BG < 100`: `0 u` · `BG 101–140`: `1 : 20` · `BG 141–159`: `1 : 15` · `BG 160–200`: `1 : 10` (`0.10 u/g CHO`)
  - **High-Risk AND `BG > 200 mg/dL`:** `1 : 8` to `1 : 6` (`0.125 – 0.167 u/g CHO`)
- **Bag Sorption Minimum & Rounding:** Minimum **`5 – 10 units/bag`** (below 5–10 units, bag/tubing adsorption renders dose clinically negligible); optional rounding to nearest **`5 units`** (unless insulin-sensitive).
- **Daily Titration Calculator (given previous bag insulin $\text{PN}_i$ and 24-hr SubQ correctional insulin $\text{CF}_i$):**
  - `BG < 90 mg/dL`: Reduce $\text{PN}_i$ by **`50%` or remove**
  - `BG 91 – 115 mg/dL`: Reduce $\text{PN}_i$ by **`20%`**
  - `BG 116 – 160 mg/dL`: Maintain current `ICR` when advancing CHO
  - `BG 161 – 200 mg/dL`: $\text{New PN}_i = \text{PN}_i + p \times (\text{PN}_i + \text{CF}_i)$, where $p = 10\%$ (stress), $10\text{–}15\%$ (stable high-risk), or $25\%$ (advancing kcal in high-risk)
  - `BG > 200 mg/dL`: $\text{New PN}_i = \text{PN}_i + p \times (\text{PN}_i + \text{CF}_i)$, where $p = 20\%$ (stress), $20\text{–}25\%$ (stable high-risk), or $25\text{–}30\%$ (advancing kcal in high-risk)
- **Preterm Neonates (`v1.1`):** **Hard advisory AGAINST routine insulin addition for growth** (*2023 ASPEN Preterm Guidelines Q12*).

### 9.4 Other Common US PN Additives & Compatibility Advisories
| Additive | Population / Indication | Verified US Dose & Stock | Compatibility & Safety Rule |
| :--- | :--- | :--- | :--- |
| **Thiamine HCl (`Vit B1`)** | Refeeding risk, EtOH use disorder, malnutrition, hyperemesis, MVI shortage | **`100 mg/day` IV/in PN × `5–7 days`** (`100 mg/mL` stock; `2 mg/kg` peds up to `100 mg`) | Compatible in 2-in-1 & TNA; administer first dose **prior to** starting dextrose if severe Wernicke/refeeding risk. |
| **Folic Acid (`Vit B9`)** | Optional refeeding / macrocytic deficiency / MVI shortage | **`1 mg/day`** (`0.4–1 mg/d`; `5 mg/mL` stock) | Compatible in 2-in-1 & TNA (note Adult MVI already supplies `600 mcg`). |
| **Phytonadione (`Vit K1`)** | Coagulopathy / extra Vit K need | `0.5 – 10 mg` (`2` or `10 mg/mL`) | Adult MVI already supplies `150 mcg/d` (`M.V.I.-12` has `0 mcg`); monitor INR with warfarin. |
| **Famotidine (`Pepcid`)** | Stress ulcer prophylaxis / GI hypersecretion when enteral route unavailable | Adult: **`20 – 40 mg/day`** in PN (`20 mg/d` if `CrCl < 50 mL/min`); `10 mg/mL` stock | **Compatible** in 2-in-1 & 3-in-1 TNA over 24 h (*2014 ASPEN Clinical Guidelines Q9; Skills Lab 8.0*). Never add PPIs (omeprazole/pantoprazole) to PN (**Incompatible**). |
| **L-Cysteine HCl (`ELCYS`)** | Neonates (`<1 mo`) / young infants (`v1.1`) | FDA PI: **`22 mg HCl/g AA`** (`0.44 mL/g AA` of `50 mg/mL`); Solubility curve alt: `30–40 mg/g AA` | **2-in-1 ONLY — HARD CONTRAINDICATION in 3-in-1 TNA** (lowers pH and cracks lipid emulsion!). Adds **`0.285 mEq Cl- (HCl) per mL`** (`5.7 mEq HCl/g` cysteine HCl) → warn for metabolic acidosis! Max Al `120 mcg/L`. |
| **Levocarnitine (`Carnitor`)** | Preterm/neonatal PN `>7–14 d`, hypertriglyceridemia, long-term carnitine deficiency | Neonates/Peds: **`10 – 20 mg/kg/day`** (`2–5 mg/kg/d` starter up to `20–30 mg/kg/d`); Adults (deficiency): `0.5–1 g/d` (`200 mg/mL` stock) | Compatible in 2-in-1 PN; facilitates mitochondrial long-chain FA $\beta$-oxidation. |
| **Heparin Sodium** | Optional neonatal UVC/PICC (`0.5–1 unit/mL`) or institutional PPN flag | Neonatal (`v1.1`): **`0.5 – 1.0 unit/mL`** | **ASPEN recommends AGAINST routine heparin in adult CPN** (*2014 Guidelines Q10*); **HARD CONTRAINDICATION in 3-in-1 TNA** (calcium-heparin interaction causes lipid flocculation/oiling out!). |
| **Octreotide** | High-output ECF (`>500 mL/d`) / chylous / SBS | `100 mcg` SubQ TID (`q8h`) or separate continuous IV infusion | **DO NOT ADD TO PN BAG (Advisory / Block):** Unreliable peptide stability in PN, adsorbed to bags/filters, alters insulin/glucagon balance causing hypo-/hyperglycemia, and stops abruptly if PN is held (*2016 ASPEN-FELANPE ECF Guidelines Q6; 2014 Guidelines Q9; Skills Lab 8.0*). |

---

## 10. Administration Standards & Master Safety Guardrail Matrix

### 10.1 Universal Administration Requirements (Displayed on Every Order Output)
1. **Filter Standard:** **Single `1.2-micron` air-eliminating in-line filter for ALL PN formulations** (3-in-1 TNA closest to catheter hub; 2-in-1 + separate ILE placed **below the Y-site** closest to catheter hub; 2-in-1 alone at hub). **Never** use `0.22-micron` filters on lipid-containing lines; **never** remove an occluded filter to run unfiltered PN (*2021 ASPEN Filter Position Paper*).
2. **Hang-Time & Tubing Change Caps:**
   - **3-in-1 TNA & 2-in-1 Dextrose/AA Bag + Tubing + Filter:** Maximum **`24 hours`**.
   - **Separate ILE Container + Tubing + Filter:** Maximum **`12 hours`** (if separate ILE is ordered over `13–24 hours`, automatically instruct dispensing in **2 divided containers** with container/tubing changed at `12 hours`).
   - **Tubing Material:** **DEHP-free** administration sets required for all ILE and TNA infusions.
3. **Photoprotection:** **Complete light protection** (amber overwrap bag + amber DEHP-free tubing) **MANDATORY** banner for all **neonatal and preterm infant PN & ILE** (*2021 ASPEN Photoprotection Position Paper*); recommended per PI (`SMOFlipid PI Sec 2.2`) for admixed light-sensitive components.
4. **Beyond-Use Date (2023 USP `<797>` Physical/Chemical Cap):** Compounded PN physical/chemical BUD must not exceed **`30 hours` at room temperature (`25°C`)** or **`9 days` refrigerated (`2–8°C`) followed by `24 hours` infusion**.

### 10.2 Deterministic Safety Guardrail Severity Matrix
| Alert Code | Trigger Condition | Tier | Clinical Message & Action |
| :--- | :--- | :---: | :--- |
| `BG_CRITICAL_HOLD` | Baseline `BG > 300 mg/dL` | `HARD_STOP` | Do NOT initiate PN until blood glucose is treated and `< 200 mg/dL`. |
| `TG_CONTRAINDICATED` | Baseline `TG > 1,000 mg/dL` | `HARD_STOP` | All ILEs contraindicated at `TG > 1,000 mg/dL` (acute pancreatitis / fat overload risk); order lipid-free 2-in-1 PN. |
| `TG_HOLD_ILE` | Adult `TG > 400 mg/dL` (or Peds/NICU `TG > 200 mg/dL`) | `CRITICAL_WARNING` | Hold/reduce ILE in adults when `TG > 400 mg/dL` (`> 200 mg/dL` in pediatrics/neonates); monitor for EFAD if held `> 7–14 d`. |
| `ALLERGY_ILE_CONFLICT` | Documented allergy to `Egg` (all ILEs), `Soy`/`Peanut` (Intralipid/Nutrilipid/Clinolipid/SMOF/Kabiven), or `Fish` (SMOF/Omegaven) | `HARD_STOP` | Contraindicated allergen present in selected ILE / 3-chamber MCB. |
| `PPN_OSMO_EXCEEDED` | Route = `Peripheral` AND `Osmolarity > 900 mOsm/L` | `HARD_STOP` | Exceeds ASPEN `900 mOsm/L` peripheral limit; switch to Central Venous Access or dilute/reformulate. |
| `MIDLINE_OSMO_CAUTION` | Route = `Midline` AND `850 < Osmolarity ≤ 900 mOsm/L` | `CLINICAL_ADVISORY` | Exceeds INS `850 mOsm/L` Midline comfort threshold (within ASPEN `900` PPN cap); monitor closely for phlebitis/infiltration. |
| `VOLUME_EXCEEDED_BY_SOLUTES` | `V_solutes > V_target` | `HARD_STOP` | Ordered solute volumes exceed target bag volume; increase total volume to `≥ V_solutes` or use higher-concentration stocks (`ProSol 20%` / `D70`). |
| `TNA_UNSTABLE_ADDITIVE` | 3-in-1 TNA contains `L-Cysteine`, `Heparin`, `Iron Dextran`, `Albumin`, or `Neonate` cohort | `HARD_STOP` | Selected patient/additive destabilizes 3-in-1 lipid emulsion (pulmonary fat embolism risk); convert to 2-in-1 + separate ILE. |
| `TNA_MACRO_OUT_OF_RANGE` | 3-in-1 TNA `%AA`, `%Dex`, or `%Lipid` outside ILE manufacturer validated bounds or `Ca + Mg ≥ 20 mEq/L` | `CRITICAL_WARNING` | TNA macronutrient % or divalent cation load (`Ca+Mg ≥ 20 mEq/L`) risks emulsion cracking; convert to 2-in-1 or adjust concentrations. |
| `CA_PHOS_PRECIPITATION_RISK` | `[Ca]` & `[P]` exceed AA%-stratified solubility envelope (or Ca/P added to `CaCl2` MCB) | `CRITICAL_WARNING` | High risk of fatal microvascular $\text{CaHPO}_4$ precipitation; verify against exact pharmacy AA-brand solubility curve or reduce Ca/Phos. |
| `K_INFUSION_RATE_EXCEEDED` | `K+ Rate > 10 mEq/hr` (unmonitored/PPN/HPN) or `> 20 mEq/hr` (central monitored) | `HARD_STOP` (`>20`) / `CRITICAL_WARNING` (`>10`) | Exceeds safe IV potassium infusion ceiling (arrhythmia/phlebitis risk); lengthen cycle time or reduce PN potassium. |
| `ILE_INFUSION_RATE_EXCEEDED` | Hourly ILE `> PI max` or `> 0.11 g/kg/hr` (adult) / `> 0.15 g/kg/hr` (peds) | `CRITICAL_WARNING` | Exceeds lipid clearance ceiling (fat overload syndrome / hypertriglyceridemia risk). |
| `MCB_MAX_RATE_EXCEEDED` | MCB flow rate exceeds FDA PI `maxRateMlKgHr` (e.g., `Kabiven > 2.6`, `Perikabiven > 3.7`, `Clinimix 5/20 > 1.25 mL/kg/hr`) or `<2 yr` on Kabiven/Perikabiven | `HARD_STOP` (`<2 yr`) / `CRITICAL_WARNING` (rate) | Infusion rate or patient age violates FDA Prescribing Information limits. |
| `GIR_CEILING_EXCEEDED` | Adult GIR `> 5.0 mg/kg/min` (`> 4.0` in ICU/DM) or Preterm/Peds GIR above age ceiling | `CRITICAL_WARNING` | Exceeds glucose oxidation capacity (hyperglycemia, hepatic steatosis, hypercapnia/$\uparrow \text{pCO}_2$ risk). |
| `PRETERM_AA_CEILING` | Preterm Neonate initial AA `> 3.0 g/kg/d` or target AA `> 3.5 g/kg/d` | `CRITICAL_WARNING` | Exceeds 2023 ASPEN Preterm Guideline ceiling (`≤3.0` start; `3.0–3.5 g/kg/d` max). |
| `REFEEDING_PROTOCOL_CHECK` | Refeeding risk active (`P < 2.0`, `K < 3.0`, `Mg < 1.3`, severe malnutrition) AND (`kcal > 20 kcal/kg` or `CHO > 150 g` or no `Thiamine 100 mg`) | `CRITICAL_WARNING` | Replete `K/P/Mg` prior to start, cap Day-1 energy at `10–20 kcal/kg` (`100–150 g` CHO incl. drips), and add `Thiamine 100 mg`. |
| `CHOLESTASIS_TRACE_HOLD` | `Direct Bili > 2.0 mg/dL` or `Total Bili ≥ 2.5 mg/dL` with `Tralement`/`Multrys`/`Cu`/`Mn` active | `CLINICAL_ADVISORY` | Hepatobiliary cholestasis: hold multi-trace (`Cu`/`Mn` accumulate) and provide individual `Zn` + `Se`. |
| `ISOLATED_ALK_PHOS_KEEP_TRACE` | Elevated `Alk Phos` with `Total Bili < 2.5` & `Direct Bili ≤ 2.0 mg/dL` | `INFO` | Isolated Alk Phos elevation is commonly bone-derived: **keep standard trace elements** unless hepatic cholestasis is confirmed via GGT / 5'-nucleotidase. |
| `EFAD_RISK` | Average daily LA `< 2%` total kcal (`ALA < 0.25%`) or Preterm SMOFlipid `< 2.2 g/kg/d` | `CLINICAL_ADVISORY` | Lipid dose is below product-specific EFAD prevention threshold; increase ILE or monitor fatty acid profile if prolonged `> 7–14 d`. |
| `SEPARATE_ILE_HANG_TIME` | Separate ILE infusion duration `> 12 hours` from a single container | `CLINICAL_ADVISORY` | Separate ILE max hang time is `12 hours` — split daily volume into 2 containers hung `q12h`. |
