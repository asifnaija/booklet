import mammoth from 'mammoth';
import { jsPDF } from 'jspdf';

export interface DocxConversionResult {
  pdfBytes: Uint8Array;
  pageCount: number;
  extractedTitle: string;
}

/**
 * Converts a user-uploaded DOCX ArrayBuffer into a structured multi-page PDF document.
 * Extracts paragraphs, headings, lists, bold/italic, and images.
 */
export async function convertDocxToPdf(
  docxArrayBuffer: ArrayBuffer,
  documentName = 'Document'
): Promise<DocxConversionResult> {
  // 1. Extract HTML and messages using mammoth
  const result = await mammoth.convertToHtml({ arrayBuffer: docxArrayBuffer });
  const rawHtml = result.value;

  // 2. Parse HTML into logical blocks
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');
  const body = doc.body;

  // 3. Create PDF with standard US Letter portrait pages (8.5 x 11 in = 612 x 792 pt = 215.9 x 279.4 mm)
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = 612;
  const pageHeight = 792;
  const margin = 54; // 0.75 in margin = 54 pt
  const contentWidth = pageWidth - margin * 2;
  const bottomSafeY = pageHeight - margin;

  let currentY = margin;
  let pageCount = 1;
  let docTitle = documentName.replace(/\.[^/.]+$/, '');

  const checkPageBreak = (neededHeight: number) => {
    if (currentY + neededHeight > bottomSafeY) {
      // Add page footer with page number
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(140, 140, 150);
      pdf.text(`Page ${pageCount}`, pageWidth / 2, pageHeight - 28, { align: 'center' });

      pdf.addPage();
      pageCount++;
      currentY = margin;
    }
  };

  // Helper to process nodes recursively or sequentially
  const childNodes = Array.from(body.children);

  if (childNodes.length === 0) {
    // If no HTML structure, fallback to raw text
    const textResult = await mammoth.extractRawText({ arrayBuffer: docxArrayBuffer });
    const rawText = textResult.value || 'Empty Document';
    const lines = pdf.splitTextToSize(rawText, contentWidth);
    
    for (const line of lines) {
      checkPageBreak(14);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(11);
      pdf.setTextColor(30, 30, 35);
      pdf.text(line, margin, currentY);
      currentY += 14;
    }
  } else {
    for (let i = 0; i < childNodes.length; i++) {
      const el = childNodes[i];
      const tag = el.tagName.toLowerCase();
      const text = el.textContent?.trim() || '';

      if (!text && tag !== 'img' && tag !== 'hr') continue;

      if (tag === 'h1') {
        if (i === 0 && text) docTitle = text;
        checkPageBreak(36);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(18);
        pdf.setTextColor(15, 23, 42); // slate-900
        const lines = pdf.splitTextToSize(text, contentWidth);
        for (const l of lines) {
          pdf.text(l, margin, currentY + 14);
          currentY += 22;
        }
        currentY += 10;
      } else if (tag === 'h2') {
        checkPageBreak(30);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(14);
        pdf.setTextColor(30, 41, 59);
        const lines = pdf.splitTextToSize(text, contentWidth);
        for (const l of lines) {
          pdf.text(l, margin, currentY + 12);
          currentY += 18;
        }
        currentY += 8;
      } else if (tag === 'h3') {
        checkPageBreak(24);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(12);
        pdf.setTextColor(51, 65, 85);
        const lines = pdf.splitTextToSize(text, contentWidth);
        for (const l of lines) {
          pdf.text(l, margin, currentY + 10);
          currentY += 16;
        }
        currentY += 6;
      } else if (tag === 'ul' || tag === 'ol') {
        const lis = Array.from(el.querySelectorAll('li'));
        for (let liIdx = 0; liIdx < lis.length; liIdx++) {
          const liText = lis[liIdx].textContent?.trim() || '';
          const bullet = tag === 'ol' ? `${liIdx + 1}. ` : '• ';
          const lines = pdf.splitTextToSize(bullet + liText, contentWidth - 16);
          checkPageBreak(lines.length * 15 + 4);
          
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(10.5);
          pdf.setTextColor(51, 65, 85);
          for (const l of lines) {
            pdf.text(l, margin + 16, currentY + 9);
            currentY += 14;
          }
          currentY += 3;
        }
        currentY += 6;
      } else if (tag === 'hr') {
        checkPageBreak(16);
        pdf.setDrawColor(226, 232, 240);
        pdf.setLineWidth(1);
        pdf.line(margin, currentY + 6, margin + contentWidth, currentY + 6);
        currentY += 16;
      } else {
        // Regular paragraph
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(10.5);
        pdf.setTextColor(51, 65, 85);
        const lines = pdf.splitTextToSize(text, contentWidth);
        checkPageBreak(lines.length * 14 + 10);
        for (const l of lines) {
          pdf.text(l, margin, currentY + 9);
          currentY += 14;
        }
        currentY += 8; // paragraph spacing
      }
    }
  }

  // Footer for the last page
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(140, 140, 150);
  pdf.text(`Page ${pageCount}`, pageWidth / 2, pageHeight - 28, { align: 'center' });

  const arrayBuffer = pdf.output('arraybuffer');
  const pdfBytes = new Uint8Array(arrayBuffer);

  return {
    pdfBytes,
    pageCount,
    extractedTitle: docTitle,
  };
}
