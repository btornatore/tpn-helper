export interface Day1PnInsulinGuidelineRow {
  id: string;
  riskCategory: string;
  bloodGlucoseRange: string;
  recommendedIcr: string;
  unitsPerGramDex: string;
  clinicalNote: string;
}

export const DAY1_PN_INSULIN_RECOMMENDATIONS: readonly Day1PnInsulinGuidelineRow[] = [
  {
    id: 'non-high-risk-bg-140',
    riskCategory: 'Non-High-Risk',
    bloodGlucoseRange: '<= 140 mg/dL',
    recommendedIcr: '0 units',
    unitsPerGramDex: '0 U/g Dex',
    clinicalNote: 'Monitor POC BG q6h',
  },
  {
    id: 'non-high-risk-bg-141-159',
    riskCategory: 'Non-High-Risk',
    bloodGlucoseRange: '141-159 mg/dL',
    recommendedIcr: '1:20',
    unitsPerGramDex: '0.050 U/g Dex',
    clinicalNote: 'Stress/PN-induced mild hyperglycemia',
  },
  {
    id: 'non-high-risk-bg-160-300',
    riskCategory: 'Non-High-Risk',
    bloodGlucoseRange: '160-300 mg/dL',
    recommendedIcr: '1:15',
    unitsPerGramDex: '0.067 U/g Dex',
    clinicalNote: 'Stress/PN-induced moderate hyperglycemia',
  },
  {
    id: 'high-risk-bg-100',
    riskCategory: 'High-Risk',
    bloodGlucoseRange: '< 100 mg/dL',
    recommendedIcr: '0 units',
    unitsPerGramDex: '0 U/g Dex',
    clinicalNote: 'Avoid hypoglycemia',
  },
  {
    id: 'high-risk-bg-101-140',
    riskCategory: 'High-Risk',
    bloodGlucoseRange: '101-140 mg/dL',
    recommendedIcr: '1:20',
    unitsPerGramDex: '0.050 U/g Dex',
    clinicalNote: 'Proactive basal coverage in high-risk patient',
  },
  {
    id: 'high-risk-bg-141-159',
    riskCategory: 'High-Risk',
    bloodGlucoseRange: '141-159 mg/dL',
    recommendedIcr: '1:15',
    unitsPerGramDex: '0.067 U/g Dex',
    clinicalNote: 'High-risk mild hyperglycemia',
  },
  {
    id: 'high-risk-bg-160-200',
    riskCategory: 'High-Risk',
    bloodGlucoseRange: '160-200 mg/dL',
    recommendedIcr: '1:10',
    unitsPerGramDex: '0.100 U/g Dex',
    clinicalNote: 'High-risk moderate hyperglycemia',
  },
  {
    id: 'high-risk-bg-201-300',
    riskCategory: 'High-Risk',
    bloodGlucoseRange: '201-300 mg/dL',
    recommendedIcr: '1:8 to 1:6',
    unitsPerGramDex: '0.125-0.167 U/g Dex',
    clinicalNote: 'Treat BG < 200 mg/dL; 1:8 initial default',
  },
  {
    id: 'critical-hold-bg-300',
    riskCategory: 'Critical Hold',
    bloodGlucoseRange: '> 300 mg/dL',
    recommendedIcr: 'HOLD PN',
    unitsPerGramDex: '0 units',
    clinicalNote: 'Do NOT initiate PN until BG is treated and < 200 mg/dL.',
  },
];
