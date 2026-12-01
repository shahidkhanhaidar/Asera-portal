// Colours and fixed labels for the Intelligent Coding screens. The figures come from the API.
export const POS = 'oklch(0.76 0.13 162)';
export const POS_T = 'oklch(0.45 0.12 162)';
export const NEG = 'oklch(0.7 0.16 22)';
export const NEG_T = 'oklch(0.5 0.17 22)';
export const SKIP = '#8a8a8a';
export const MISS = '#555';
export const PURPLE = ['oklch(0.46 0.14 290)', 'oklch(0.56 0.15 290)', 'oklch(0.66 0.14 290)', 'oklch(0.76 0.11 290)', 'oklch(0.86 0.07 290)'];

export const SEGMENTS = ['North', 'East', 'South', 'West', 'Central', 'Southwest'];
export const STUDY = ['OB', 'NST', 'Pelvic Ultrasound', 'MFM', 'Fetal Echo', 'MFM Consult'];
export const PRESETS = ['Q1 2025', 'Q4 2024', 'Q3 2024', 'Last 6 Months', 'Last 12 Months'];

export const REV_GROUPS = [
  { title: 'Revenue Captured', colors: ['oklch(0.58 0.11 162)', 'oklch(0.72 0.13 162)', 'oklch(0.84 0.09 162)'], rows: [['Accepted CPT codes', 3600000], ['Accepted add-on CPT codes', 2200000], ['Accepted Bundled CPT codes', 1450000]] },
  { title: 'Denials Reduction', colors: PURPLE, rows: [['Reviewed CPT Deletions', 1200000], ['Reviewed ICD Deletions', 700000], ['Reviewed Add-on Additions', 500000], ['Reviewed Primary Additions', 500000], ['Reviewed Bundle Additions', 400000]],
    info: '• Reviewed CPT Deletions: (Count × Cost/CPT)\n• Reviewed ICD Deletions: (Count × Total Claim Cost)\n• Reviewed Add-on Additions: (Count × Cost/CPT)\n• Reviewed Primary Additions: (Count × Cost/CPT)\n• Reviewed Bundle Additions: (Count × Cost/CPT)' },
];
export const modelLabel = (m, v) => `${m} Model (v${v})`;
