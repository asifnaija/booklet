import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';
import {
  ImpositionConfig,
  ImpositionPlan,
  DocumentPageInfo,
  ExportSideMode,
} from '../types/booklet';
import { getPaperDimensions, MM_TO_PT } from './paperSizes';
import { calculateImpositionPlan } from './impositionEngine';

export interface DocumentAnalysisResult {
  pageCount: number;
  pages: DocumentPageInfo[];
  isEncrypted: boolean;
  warnings: string[];
  fontsEmbedded: boolean;
  unembeddedFonts: string[];
}

/**
 * Inspects a PDF file and extracts page geometry, orientation, and font embedding status.
 */
export async function analyzePdfDocument(pdfBytes: Uint8Array): Promise<DocumentAnalysisResult> {
  const warnings: string[] = [];
  let pdfDoc: PDFDocument;

  try {
    pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: false });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes('encrypt') || msg.toLowerCase().includes('password')) {
      return {
        pageCount: 0,
        pages: [],
        isEncrypted: true,
        warnings: ['This PDF is password-protected. Please remove the password to impose.'],
        fontsEmbedded: true,
        unembeddedFonts: [],
      };
    }
    throw new Error(`Failed to parse PDF document: ${msg}`);
  }

  const pageCount = pdfDoc.getPageCount();
  const pages: DocumentPageInfo[] = [];

  let hasPortrait = false;
  let hasLandscape = false;

  for (let i = 0; i < pageCount; i++) {
    const page = pdfDoc.getPage(i);
    const { width, height } = page.getSize();
    const isLand = width > height;

    if (isLand) hasLandscape = true;
    else hasPortrait = true;

    pages.push({
      pageNumber: i + 1,
      widthPt: width,
      heightPt: height,
      isLandscape: isLand,
      hasBleedCandidate: false,
    });
  }

  if (hasPortrait && hasLandscape) {
    warnings.push(
      'Document contains mixed page orientations (both Portrait and Landscape). Pages will be scaled proportionally to fit the booklet half-sheets.'
    );
  }

  // Check embedded fonts across PDF context objects
  const unembeddedFonts: string[] = [];
  try {
    const objects = pdfDoc.context.enumerateIndirectObjects();
    const standard14 = [
      'times', 'helvetica', 'courier', 'symbol', 'zapfdingbats',
      'times-roman', 'times-bold', 'times-italic', 'times-bolditalic',
      'helvetica-bold', 'helvetica-oblique', 'helvetica-boldoblique',
      'courier-bold', 'courier-oblique', 'courier-boldoblique'
    ];

    for (const [, obj] of objects) {
      if (obj && typeof (obj as any).get === 'function') {
        const typeObj = (obj as any).get(PDFDocument.prototype.context?.obj('Type') || 'Type');
        const typeStr = typeObj?.toString?.() || '';

        if (typeStr.includes('Font') && !typeStr.includes('FontDescriptor')) {
          const baseFontObj = (obj as any).get(PDFDocument.prototype.context?.obj('BaseFont') || 'BaseFont');
          const baseFontStr = baseFontObj?.toString?.()?.replace(/^\//, '') || '';

          const descriptorObj = (obj as any).get(PDFDocument.prototype.context?.obj('FontDescriptor') || 'FontDescriptor');
          let hasFontFile = false;

          if (descriptorObj && typeof descriptorObj.get === 'function') {
            const f1 = descriptorObj.get('FontFile');
            const f2 = descriptorObj.get('FontFile2');
            const f3 = descriptorObj.get('FontFile3');
            if (f1 || f2 || f3) hasFontFile = true;
          }

          if (!hasFontFile && baseFontStr) {
            const cleanName = baseFontStr.replace(/^[A-Z]{6}\+/, ''); // strip subset prefix
            if (!unembeddedFonts.includes(cleanName)) {
              unembeddedFonts.push(cleanName);
            }
          }
        }
      }
    }
  } catch (e) {
    // Non-critical font check fallback
    console.warn('Font embedding inspection encountered non-fatal issue:', e);
  }

  const fontsEmbedded = unembeddedFonts.length === 0;
  if (!fontsEmbedded) {
    warnings.push(
      `Non-embedded fonts detected (${unembeddedFonts.slice(0, 3).join(', ')}${unembeddedFonts.length > 3 ? '...' : ''}). Document appearance may vary on systems lacking these fonts.`
    );
  }

  return {
    pageCount,
    pages,
    isEncrypted: false,
    warnings,
    fontsEmbedded,
    unembeddedFonts,
  };
}

/**
 * Creates the print-ready 2-up imposed booklet PDF using pdf-lib.
 * Supports:
 * - 'ALL': Both sides interleaved (1A, 1B, 2A, 2B...)
 * - 'SIDE_A_ONLY': Front sides only (1A, 2A, 3A...)
 * - 'SIDE_B_ONLY': Back sides only (1B, 2B, 3B...)
 */
export async function generateImposedPdf(
  sourcePdfBytes: Uint8Array,
  config: ImpositionConfig,
  onProgress?: (percent: number, status: string) => void,
  exportSideMode: ExportSideMode = 'ALL'
): Promise<{ pdfBytes: Uint8Array; plan: ImpositionPlan; pageCount: number }> {
  onProgress?.(5, 'Loading source document...');

  const srcDoc = await PDFDocument.load(sourcePdfBytes);
  const originalPageCount = srcDoc.getPageCount();

  const plan = calculateImpositionPlan(originalPageCount, config);
  const outDoc = await PDFDocument.create();

  // Load font for trim mark annotations
  const helvetica = await outDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await outDoc.embedFont(StandardFonts.HelveticaBold);

  // Target paper dimensions for landscape sheet (2-up)
  const paperDim = getPaperDimensions(
    config.targetPaper,
    config.customWidthMm,
    config.customHeightMm,
    true // booklet sheets are landscape
  );

  const sheetWidth = paperDim.widthPt;
  const sheetHeight = paperDim.heightPt;
  const halfWidth = sheetWidth / 2;

  const totalSheets = plan.sheets.length;
  const gutterPt = config.gutterMarginMm * MM_TO_PT;
  const outerMarginPt = config.outerMarginMm * MM_TO_PT;
  const bleedPt = config.enableBleed ? config.bleedMm * MM_TO_PT : 0;
  const manualScale = (config.manualScalePercent || 100) / 100;

  const includeSideA = exportSideMode === 'ALL' || exportSideMode === 'SIDE_A_ONLY';
  const includeSideB = exportSideMode === 'ALL' || exportSideMode === 'SIDE_B_ONLY';

  let renderedPages = 0;

  for (let idx = 0; idx < totalSheets; idx++) {
    const sheet = plan.sheets[idx];
    const progressBase = 10 + Math.round((idx / totalSheets) * 80);
    const modeLabel =
      exportSideMode === 'SIDE_A_ONLY'
        ? ' (Side A - Fronts)'
        : exportSideMode === 'SIDE_B_ONLY'
        ? ' (Side B - Backs)'
        : '';
    onProgress?.(
      progressBase,
      `Imposing Sheet ${idx + 1} of ${totalSheets}${modeLabel}...`
    );

    // ==========================================
    // 1. SIDE A (FRONT SIDE OF SHEET)
    // ==========================================
    if (includeSideA) {
      const pageA = outDoc.addPage([sheetWidth, sheetHeight]);
      renderedPages++;

      // Draw Left Slot (Side A)
      await renderPageSlot({
        outPage: pageA,
        srcDoc,
        outDoc,
        slot: sheet.sideA.left,
        slotBounds: { x: 0, y: 0, width: halfWidth, height: sheetHeight },
        isLeftSlot: true,
        gutterPt,
        outerMarginPt,
        bleedPt,
        manualScale,
        fitMode: config.fitMode,
      });

      // Draw Right Slot (Side A)
      await renderPageSlot({
        outPage: pageA,
        srcDoc,
        outDoc,
        slot: sheet.sideA.right,
        slotBounds: { x: halfWidth, y: 0, width: halfWidth, height: sheetHeight },
        isLeftSlot: false,
        gutterPt,
        outerMarginPt,
        bleedPt,
        manualScale,
        fitMode: config.fitMode,
      });

      // Guides and marks for Side A
      drawSheetGuides({
        page: pageA,
        sheetWidth,
        sheetHeight,
        halfWidth,
        config,
        font: helvetica,
        fontBold: helveticaBold,
        sheetNumber: idx + 1,
        totalSheets,
        sideName: 'Side A (Front)',
        leftPageNum: sheet.sideA.left.sourcePageNumber,
        rightPageNum: sheet.sideA.right.sourcePageNumber,
        signatureIndex: sheet.signatureIndex,
      });
    }

    // ==========================================
    // 2. SIDE B (BACK SIDE OF SHEET)
    // ==========================================
    if (includeSideB) {
      const pageB = outDoc.addPage([sheetWidth, sheetHeight]);
      renderedPages++;

      // Draw Left Slot (Side B)
      await renderPageSlot({
        outPage: pageB,
        srcDoc,
        outDoc,
        slot: sheet.sideB.left,
        slotBounds: { x: 0, y: 0, width: halfWidth, height: sheetHeight },
        isLeftSlot: true,
        gutterPt,
        outerMarginPt,
        bleedPt,
        manualScale,
        fitMode: config.fitMode,
      });

      // Draw Right Slot (Side B)
      await renderPageSlot({
        outPage: pageB,
        srcDoc,
        outDoc,
        slot: sheet.sideB.right,
        slotBounds: { x: halfWidth, y: 0, width: halfWidth, height: sheetHeight },
        isLeftSlot: false,
        gutterPt,
        outerMarginPt,
        bleedPt,
        manualScale,
        fitMode: config.fitMode,
      });

      // Guides and marks for Side B
      drawSheetGuides({
        page: pageB,
        sheetWidth,
        sheetHeight,
        halfWidth,
        config,
        font: helvetica,
        fontBold: helveticaBold,
        sheetNumber: idx + 1,
        totalSheets,
        sideName: 'Side B (Back)',
        leftPageNum: sheet.sideB.left.sourcePageNumber,
        rightPageNum: sheet.sideB.right.sourcePageNumber,
        signatureIndex: sheet.signatureIndex,
      });
    }
  }

  onProgress?.(95, 'Finalizing booklet PDF...');
  const outPdfBytes = await outDoc.save();
  onProgress?.(100, 'Complete!');

  return {
    pdfBytes: outPdfBytes,
    plan,
    pageCount: renderedPages,
  };
}

interface SlotRenderParams {
  outPage: any;
  srcDoc: PDFDocument;
  outDoc: PDFDocument;
  slot: any;
  slotBounds: { x: number; y: number; width: number; height: number };
  isLeftSlot: boolean;
  gutterPt: number;
  outerMarginPt: number;
  bleedPt: number;
  manualScale: number;
  fitMode: string;
}

async function renderPageSlot(params: SlotRenderParams) {
  const {
    outPage,
    srcDoc,
    outDoc,
    slot,
    slotBounds,
    isLeftSlot,
    gutterPt,
    outerMarginPt,
    bleedPt,
    manualScale,
    fitMode,
  } = params;

  if (!slot.sourcePageNumber) {
    // Blank padding page: nothing to draw inside slot
    return;
  }

  const srcPageIndex = slot.sourcePageNumber - 1;
  const [embeddedPage] = await outDoc.embedPages([srcDoc.getPage(srcPageIndex)]);
  const srcWidth = embeddedPage.width;
  const srcHeight = embeddedPage.height;

  // Printable target area inside the half sheet (accounting for gutter and margins)
  // For left slot: spine is on the right edge (x = slotBounds.width)
  // For right slot: spine is on the left edge (x = 0 relative)
  const effectiveSlotWidth = Math.max(10, slotBounds.width - outerMarginPt - gutterPt / 2);
  const effectiveSlotHeight = Math.max(10, slotBounds.height - outerMarginPt * 2);

  // Scaling factor
  let scale = 1.0;
  if (fitMode === 'FIT_PROPORTIONAL') {
    const scaleX = effectiveSlotWidth / srcWidth;
    const scaleY = effectiveSlotHeight / srcHeight;
    scale = Math.min(scaleX, scaleY) * manualScale;
  } else if (fitMode === 'FILL_CROP') {
    const scaleX = effectiveSlotWidth / srcWidth;
    const scaleY = effectiveSlotHeight / srcHeight;
    scale = Math.max(scaleX, scaleY) * manualScale;
  } else {
    // Proportional fit default
    const scaleX = effectiveSlotWidth / srcWidth;
    const scaleY = effectiveSlotHeight / srcHeight;
    scale = Math.min(scaleX, scaleY) * manualScale;
  }

  const drawnWidth = srcWidth * scale;
  const drawnHeight = srcHeight * scale;

  // Base centering coordinates within slot
  let targetX = 0;
  if (isLeftSlot) {
    // Left slot: outer margin on left, spine/gutter on right
    // Align content nicely inside its half slot
    targetX = slotBounds.x + outerMarginPt + (effectiveSlotWidth - drawnWidth) / 2;
  } else {
    // Right slot: spine/gutter on left, outer margin on right
    targetX = slotBounds.x + gutterPt / 2 + (effectiveSlotWidth - drawnWidth) / 2;
  }

  let targetY = slotBounds.y + outerMarginPt + (effectiveSlotHeight - drawnHeight) / 2;

  // Apply Creep Shift
  // Left slot: shifts toward spine (+X)
  // Right slot: shifts toward spine (-X)
  targetX += slot.creepShiftPt;

  // Rotation handling
  const rotation = slot.rotationDeg || 0;

  if (rotation === 180) {
    // For 180 rotation, adjust anchor position
    outPage.drawPage(embeddedPage, {
      x: targetX + drawnWidth,
      y: targetY + drawnHeight,
      width: drawnWidth,
      height: drawnHeight,
      rotate: degrees(180),
    });
  } else {
    outPage.drawPage(embeddedPage, {
      x: targetX,
      y: targetY,
      width: drawnWidth,
      height: drawnHeight,
    });
  }
}

interface GuidesParams {
  page: any;
  sheetWidth: number;
  sheetHeight: number;
  halfWidth: number;
  config: ImpositionConfig;
  font: any;
  fontBold: any;
  sheetNumber: number;
  totalSheets: number;
  sideName: string;
  leftPageNum: number | null;
  rightPageNum: number | null;
  signatureIndex: number;
}

function drawSheetGuides(p: GuidesParams) {
  const {
    page,
    sheetWidth,
    sheetHeight,
    halfWidth,
    config,
    font,
    fontBold,
    sheetNumber,
    totalSheets,
    sideName,
    leftPageNum,
    rightPageNum,
    signatureIndex,
  } = p;

  const markColor = rgb(0.55, 0.55, 0.6);
  const textColor = rgb(0.35, 0.35, 0.4);

  // 1. Center Spine Fold Line / Ticks
  if (config.showSpineFoldLine) {
    // Draw top tick mark
    page.drawLine({
      start: { x: halfWidth, y: sheetHeight },
      end: { x: halfWidth, y: sheetHeight - 12 },
      thickness: 0.75,
      color: markColor,
      opacity: 0.7,
    });

    // Draw bottom tick mark
    page.drawLine({
      start: { x: halfWidth, y: 0 },
      end: { x: halfWidth, y: 12 },
      thickness: 0.75,
      color: markColor,
      opacity: 0.7,
    });
  }

  // 2. Corner Crop / Trim Marks
  if (config.showCropMarks) {
    const markLen = 14;
    const offset = 6;

    // Top-Left
    page.drawLine({
      start: { x: offset, y: sheetHeight - offset },
      end: { x: offset + markLen, y: sheetHeight - offset },
      thickness: 0.5,
      color: markColor,
    });
    page.drawLine({
      start: { x: offset, y: sheetHeight - offset },
      end: { x: offset, y: sheetHeight - offset - markLen },
      thickness: 0.5,
      color: markColor,
    });

    // Top-Right
    page.drawLine({
      start: { x: sheetWidth - offset, y: sheetHeight - offset },
      end: { x: sheetWidth - offset - markLen, y: sheetHeight - offset },
      thickness: 0.5,
      color: markColor,
    });
    page.drawLine({
      start: { x: sheetWidth - offset, y: sheetHeight - offset },
      end: { x: sheetWidth - offset, y: sheetHeight - offset - markLen },
      thickness: 0.5,
      color: markColor,
    });

    // Bottom-Left
    page.drawLine({
      start: { x: offset, y: offset },
      end: { x: offset + markLen, y: offset },
      thickness: 0.5,
      color: markColor,
    });
    page.drawLine({
      start: { x: offset, y: offset },
      end: { x: offset, y: offset + markLen },
      thickness: 0.5,
      color: markColor,
    });

    // Bottom-Right
    page.drawLine({
      start: { x: sheetWidth - offset, y: offset },
      end: { x: sheetWidth - offset - markLen, y: offset },
      thickness: 0.5,
      color: markColor,
    });
    page.drawLine({
      start: { x: sheetWidth - offset, y: offset },
      end: { x: sheetWidth - offset, y: offset + markLen },
      thickness: 0.5,
      color: markColor,
    });
  }

  // 3. Technical Sheet Margin Verification Label
  if (config.showPageNumbersOnSheet) {
    const leftLabel = leftPageNum ? `[Page ${leftPageNum}]` : '[Blank]';
    const rightLabel = rightPageNum ? `[Page ${rightPageNum}]` : '[Blank]';
    const text = `Sheet ${sheetNumber}/${totalSheets} • ${sideName} • Layout: ${leftLabel} + ${rightLabel}${signatureIndex > 1 ? ` • Sig ${signatureIndex}` : ''}`;

    page.drawText(text, {
      x: 18,
      y: 6,
      size: 6.5,
      font,
      color: textColor,
      opacity: 0.8,
    });
  }
}
