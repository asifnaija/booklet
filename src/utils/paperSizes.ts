import { PaperDimensions, PaperFormat, PaperThickness } from '../types/booklet';

// 1 inch = 72 PostScript points
// 1 mm = 72 / 25.4 points ≈ 2.83464567 points
export const MM_TO_PT = 72 / 25.4;
export const PT_TO_MM = 25.4 / 72;
export const IN_TO_PT = 72;

export const STANDARD_PAPERS: Record<PaperFormat, PaperDimensions> = {
  US_LETTER: {
    name: 'US Letter',
    code: 'US_LETTER',
    widthPt: 8.5 * 72, // 612 pt
    heightPt: 11 * 72, // 792 pt
    widthMm: 215.9,
    heightMm: 279.4,
    widthIn: 8.5,
    heightIn: 11,
    description: '8.5 × 11 in (Creates 5.5 × 8.5 in Statement Booklet)',
  },
  US_TABLOID: {
    name: 'US Tabloid / Ledger',
    code: 'US_TABLOID',
    widthPt: 11 * 72,  // 792 pt
    heightPt: 17 * 72, // 1224 pt
    widthMm: 279.4,
    heightMm: 431.8,
    widthIn: 11,
    heightIn: 17,
    description: '11 × 17 in (Creates standard 8.5 × 11 in Letter Booklet)',
  },
  US_LEGAL: {
    name: 'US Legal',
    code: 'US_LEGAL',
    widthPt: 8.5 * 72, // 612 pt
    heightPt: 14 * 72, // 1008 pt
    widthMm: 215.9,
    heightMm: 355.6,
    widthIn: 8.5,
    heightIn: 14,
    description: '8.5 × 14 in (Creates 7 × 8.5 in Booklet)',
  },
  A4: {
    name: 'ISO A4',
    code: 'A4',
    widthPt: 595.28,
    heightPt: 841.89,
    widthMm: 210,
    heightMm: 297,
    widthIn: 8.27,
    heightIn: 11.69,
    description: '210 × 297 mm (Creates ISO A5 Booklet: 148 × 210 mm)',
  },
  A3: {
    name: 'ISO A3',
    code: 'A3',
    widthPt: 841.89,
    heightPt: 1190.55,
    widthMm: 297,
    heightMm: 420,
    widthIn: 11.69,
    heightIn: 16.54,
    description: '297 × 420 mm (Creates ISO A4 Booklet: 210 × 297 mm)',
  },
  A5: {
    name: 'ISO A5',
    code: 'A5',
    widthPt: 419.53,
    heightPt: 595.28,
    widthMm: 148,
    heightMm: 210,
    widthIn: 5.83,
    heightIn: 8.27,
    description: '148 × 210 mm (Creates ISO A6 Pocket Booklet: 105 × 148 mm)',
  },
  CUSTOM: {
    name: 'Custom Dimensions',
    code: 'CUSTOM',
    widthPt: 612,
    heightPt: 792,
    widthMm: 215.9,
    heightMm: 279.4,
    widthIn: 8.5,
    heightIn: 11,
    description: 'User specified sheet dimensions',
  },
};

export const STANDARD_PAPER_WEIGHTS: PaperThickness[] = [
  { name: '70 gsm (Lightweight / Newsprint)', weightGsm: 70, thicknessMm: 0.088 },
  { name: '80 gsm (Standard Copy / Office Paper)', weightGsm: 80, thicknessMm: 0.100 },
  { name: '90 gsm (Premium Laser Paper)', weightGsm: 90, thicknessMm: 0.112 },
  { name: '100 gsm (High-Quality Presentation)', weightGsm: 100, thicknessMm: 0.125 },
  { name: '120 gsm (Heavyweight / Brochure)', weightGsm: 120, thicknessMm: 0.150 },
  { name: '150 gsm (Cardstock / Cover)', weightGsm: 150, thicknessMm: 0.185 },
];

export function getPaperDimensions(
  format: PaperFormat,
  customWidthMm = 215.9,
  customHeightMm = 279.4,
  landscape = true
): { widthPt: number; heightPt: number; widthMm: number; heightMm: number } {
  let wMm = 0;
  let hMm = 0;

  if (format === 'CUSTOM') {
    wMm = customWidthMm;
    hMm = customHeightMm;
  } else {
    const std = STANDARD_PAPERS[format];
    wMm = std.widthMm;
    hMm = std.heightMm;
  }

  // If landscape is desired for 2-up imposition (standard booklet sheet is landscape with 2 portrait half-pages):
  const shortMm = Math.min(wMm, hMm);
  const longMm = Math.max(wMm, hMm);

  const finalWidthMm = landscape ? longMm : shortMm;
  const finalHeightMm = landscape ? shortMm : longMm;

  return {
    widthMm: finalWidthMm,
    heightMm: finalHeightMm,
    widthPt: finalWidthMm * MM_TO_PT,
    heightPt: finalHeightMm * MM_TO_PT,
  };
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}
