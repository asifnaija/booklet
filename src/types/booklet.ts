export type PaperFormat = 'US_LETTER' | 'US_TABLOID' | 'US_LEGAL' | 'A4' | 'A3' | 'A5' | 'CUSTOM';

export type DuplexMode = 'SHORT_EDGE' | 'LONG_EDGE';

export type ExportSideMode = 'ALL' | 'SIDE_A_ONLY' | 'SIDE_B_ONLY';

export type BlankPagePlacement = 'END' | 'INSIDE_COVER' | 'INSIDE_BACK' | 'CUSTOM_AFTER';

export type FitMode = 'FIT_PROPORTIONAL' | 'FILL_CROP' | 'STRETCH' | 'ORIGINAL_SCALE';

export type BindingType = 'SADDLE_STITCH' | 'SIDE_STAPLE' | 'MULTI_SIGNATURE';

export interface PaperDimensions {
  name: string;
  code: PaperFormat;
  widthPt: number;  // In PDF points (1/72 inch)
  heightPt: number;
  widthMm: number;
  heightMm: number;
  widthIn: number;
  heightIn: number;
  description: string;
}

export interface PaperThickness {
  name: string;
  weightGsm: number;
  thicknessMm: number; // Single sheet thickness in mm
}

export interface ImpositionConfig {
  targetPaper: PaperFormat;
  customWidthMm: number;
  customHeightMm: number;
  isLandscape: boolean;
  
  duplexMode: DuplexMode;
  fitMode: FitMode;
  
  // Binding & Signatures
  bindingType: BindingType;
  pagesPerSignature: number; // e.g. 4, 8, 12, 16, 24, 32, or 0 (all in 1 signature)
  
  // Padding & Blank Pages
  blankPagePlacement: BlankPagePlacement;
  customBlankAfterPage: number;
  
  // Creep / Shingling
  enableCreep: boolean;
  paperWeightGsm: number;
  customCreepMmPerSheet?: number;
  
  // Margins & Gutters
  gutterMarginMm: number;  // Extra spacing at the spine fold
  outerMarginMm: number;   // Outer edge safe margin
  
  // Bleed & Trim Marks
  enableBleed: boolean;
  bleedMm: number;
  showCropMarks: boolean;
  showSpineFoldLine: boolean;
  showPageNumbersOnSheet: boolean;
  
  // Scale
  manualScalePercent: number; // 100% default
}

export interface DocumentPageInfo {
  pageNumber: number;
  widthPt: number;
  heightPt: number;
  isLandscape: boolean;
  hasBleedCandidate?: boolean;
  thumbnailUrl?: string;
}

export interface LoadedDocument {
  name: string;
  fileType: 'pdf' | 'docx';
  sizeBytes: number;
  originalPageCount: number;
  paddedPageCount: number;
  pagesAdded: number;
  pages: DocumentPageInfo[];
  pdfBytes: Uint8Array;
  isPasswordProtected?: boolean;
  fontsEmbedded?: boolean;
  unembeddedFonts?: string[];
}

export interface SheetSlot {
  slotPosition: 'LEFT' | 'RIGHT';
  sourcePageNumber: number | null; // 1-indexed, or null for blank
  isPaddingPage: boolean;
  creepShiftPt: number; // Horizontal shift in points (+ is right, - is left)
  rotationDeg: number;  // 0, 90, 180, 270
}

export interface ImposedSheet {
  sheetIndex: number; // 0-indexed (0 = outermost / cover)
  totalSheets: number;
  signatureIndex: number;
  sideA: {
    sheetSide: 'FRONT';
    left: SheetSlot;
    right: SheetSlot;
    outputPageIndex: number; // 1-indexed page in final PDF
  };
  sideB: {
    sheetSide: 'BACK';
    left: SheetSlot;
    right: SheetSlot;
    outputPageIndex: number;
  };
}

export interface ImpositionPlan {
  totalOriginalPages: number;
  totalPaddedPages: number;
  blanksAdded: number;
  totalPhysicalSheets: number;
  totalOutputPdfPages: number;
  sheets: ImposedSheet[];
  maxCreepMm: number;
  config: ImpositionConfig;
  warnings: string[];
}
