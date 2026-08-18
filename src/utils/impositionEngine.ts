import {
  ImpositionConfig,
  ImpositionPlan,
  ImposedSheet,
  SheetSlot,
} from '../types/booklet';
import { MM_TO_PT, STANDARD_PAPER_WEIGHTS } from './paperSizes';

/**
 * Calculates the complete booklet imposition plan including:
 * - Divisibility-by-4 blank page padding
 * - Saddle-stitch sheet mapping (outermost to innermost)
 * - Multi-signature grouping (if enabled)
 * - Creep compensation displacement for each sheet
 * - Duplex layout assignments (Side A / Side B)
 */
export function calculateImpositionPlan(
  originalPageCount: number,
  config: ImpositionConfig
): ImpositionPlan {
  if (originalPageCount <= 0) {
    return {
      totalOriginalPages: 0,
      totalPaddedPages: 0,
      blanksAdded: 0,
      totalPhysicalSheets: 0,
      totalOutputPdfPages: 0,
      sheets: [],
      maxCreepMm: 0,
      config,
      warnings: ['No pages in document.'],
    };
  }

  const warnings: string[] = [];

  // 1. Calculate required multiple of 4
  const remainder = originalPageCount % 4;
  const blanksAdded = remainder === 0 ? 0 : 4 - remainder;
  const totalPaddedPages = originalPageCount + blanksAdded;
  const totalPhysicalSheets = totalPaddedPages / 4;
  const totalOutputPdfPages = totalPhysicalSheets * 2; // 2 sides per sheet

  // Warnings for thick booklets
  if (totalPaddedPages > 64) {
    warnings.push(
      `Document has ${totalPaddedPages} pages (${totalPhysicalSheets} sheets). Saddle-stitch booklets over 60–80 pages often suffer from spine bulge and heavy creep. Consider dividing into signatures or perfect binding.`
    );
  }

  // 2. Build the padded page sequence
  // Array of (originalPageNumber | null) representing sequential booklet pages 1..totalPaddedPages
  const sequence: (number | null)[] = [];
  
  if (blanksAdded === 0) {
    for (let i = 1; i <= originalPageCount; i++) {
      sequence.push(i);
    }
  } else {
    // Determine where to insert blanks
    const placement = config.blankPagePlacement;
    
    if (placement === 'END') {
      // 1..originalPageCount then blanks
      for (let i = 1; i <= originalPageCount; i++) sequence.push(i);
      for (let i = 0; i < blanksAdded; i++) sequence.push(null);
    } else if (placement === 'INSIDE_COVER') {
      // Insert blank at page 2 (inside front cover)
      sequence.push(1); // Page 1
      for (let i = 0; i < blanksAdded; i++) sequence.push(null);
      for (let i = 2; i <= originalPageCount; i++) sequence.push(i);
    } else if (placement === 'INSIDE_BACK') {
      // Insert blanks right before the last page
      for (let i = 1; i < originalPageCount; i++) sequence.push(i);
      for (let i = 0; i < blanksAdded; i++) sequence.push(null);
      sequence.push(originalPageCount);
    } else if (placement === 'CUSTOM_AFTER') {
      const after = Math.max(1, Math.min(originalPageCount, config.customBlankAfterPage || 1));
      for (let i = 1; i <= after; i++) sequence.push(i);
      for (let i = 0; i < blanksAdded; i++) sequence.push(null);
      for (let i = after + 1; i <= originalPageCount; i++) sequence.push(i);
    }
  }

  // 3. Creep calculation
  // Find sheet thickness
  let sheetThicknessMm = 0.1; // Default 80gsm
  if (config.customCreepMmPerSheet !== undefined && config.customCreepMmPerSheet > 0) {
    sheetThicknessMm = config.customCreepMmPerSheet;
  } else {
    const matchedWeight = STANDARD_PAPER_WEIGHTS.find(
      (w) => Math.abs(w.weightGsm - config.paperWeightGsm) < 5
    );
    if (matchedWeight) {
      sheetThicknessMm = matchedWeight.thicknessMm;
    } else {
      // Approx: 80gsm ~ 0.1mm, scaling linearly with weight
      sheetThicknessMm = (config.paperWeightGsm / 80) * 0.1;
    }
  }

  // 4. Handle Signatures
  // If bindingType is MULTI_SIGNATURE and pagesPerSignature > 0, split pages into signature chunks
  let signatureSize = totalPaddedPages;
  if (config.bindingType === 'MULTI_SIGNATURE' && config.pagesPerSignature >= 4) {
    // Must be a multiple of 4
    signatureSize = Math.floor(config.pagesPerSignature / 4) * 4;
  }

  const sheets: ImposedSheet[] = [];
  const numSignatures = Math.ceil(totalPaddedPages / signatureSize);

  let outputPageCounter = 1;
  let maxCreepMm = 0;

  for (let sigIdx = 0; sigIdx < numSignatures; sigIdx++) {
    const sigStart = sigIdx * signatureSize;
    const sigEnd = Math.min(sigStart + signatureSize, totalPaddedPages);
    const sigPages = sequence.slice(sigStart, sigEnd);
    const sigPageCount = sigPages.length;
    const sigSheetsCount = sigPageCount / 4;

    for (let s = 0; s < sigSheetsCount; s++) {
      // Outermost sheet in this signature is s = 0, innermost is s = sigSheetsCount - 1
      const creepDistMm = config.enableCreep ? s * sheetThicknessMm : 0;
      if (creepDistMm > maxCreepMm) {
        maxCreepMm = creepDistMm;
      }
      const creepShiftPt = creepDistMm * MM_TO_PT;

      // Saddle stitch indices (1-indexed within signature)
      // Side A (Front of sheet):
      // Left: K - 2s
      // Right: 1 + 2s
      const sideALeftLocal = sigPageCount - 2 * s; // 1-indexed
      const sideARightLocal = 1 + 2 * s;

      // Side B (Back of sheet):
      // Standard short-edge duplex:
      // Left: 2 + 2s
      // Right: K - 2s - 1
      const sideBLeftLocal = 2 + 2 * s;
      const sideBRightLocal = sigPageCount - 2 * s - 1;

      // Map to actual source page numbers (or null)
      const pALeft = sigPages[sideALeftLocal - 1];
      const pARight = sigPages[sideARightLocal - 1];
      const pBLeft = sigPages[sideBLeftLocal - 1];
      const pBRight = sigPages[sideBRightLocal - 1];

      // Left slots shift towards right (spine: +creepShiftPt)
      // Right slots shift towards left (spine: -creepShiftPt)
      const slotALeft: SheetSlot = {
        slotPosition: 'LEFT',
        sourcePageNumber: pALeft,
        isPaddingPage: pALeft === null,
        creepShiftPt: creepShiftPt, // moves right towards spine
        rotationDeg: 0,
      };

      const slotARight: SheetSlot = {
        slotPosition: 'RIGHT',
        sourcePageNumber: pARight,
        isPaddingPage: pARight === null,
        creepShiftPt: -creepShiftPt, // moves left towards spine
        rotationDeg: 0,
      };

      // Side B rotation depends on duplexMode:
      // If LONG_EDGE duplex, the back side may need 180 deg rotation depending on printer
      const isLongEdge = config.duplexMode === 'LONG_EDGE';
      const bRotation = isLongEdge ? 180 : 0;

      const slotBLeft: SheetSlot = {
        slotPosition: 'LEFT',
        sourcePageNumber: pBLeft,
        isPaddingPage: pBLeft === null,
        creepShiftPt: isLongEdge ? -creepShiftPt : creepShiftPt,
        rotationDeg: bRotation,
      };

      const slotBRight: SheetSlot = {
        slotPosition: 'RIGHT',
        sourcePageNumber: pBRight,
        isPaddingPage: pBRight === null,
        creepShiftPt: isLongEdge ? creepShiftPt : -creepShiftPt,
        rotationDeg: bRotation,
      };

      const sheetItem: ImposedSheet = {
        sheetIndex: sheets.length,
        totalSheets: totalPhysicalSheets,
        signatureIndex: sigIdx + 1,
        sideA: {
          sheetSide: 'FRONT',
          left: slotALeft,
          right: slotARight,
          outputPageIndex: outputPageCounter++,
        },
        sideB: {
          sheetSide: 'BACK',
          left: slotBLeft,
          right: slotBRight,
          outputPageIndex: outputPageCounter++,
        },
      };

      sheets.push(sheetItem);
    }
  }

  return {
    totalOriginalPages: originalPageCount,
    totalPaddedPages,
    blanksAdded,
    totalPhysicalSheets,
    totalOutputPdfPages,
    sheets,
    maxCreepMm: parseFloat(maxCreepMm.toFixed(2)),
    config,
    warnings,
  };
}
