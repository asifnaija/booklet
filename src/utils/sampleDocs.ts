import { jsPDF } from 'jspdf';

export interface SampleDocPreset {
  id: string;
  title: string;
  description: string;
  pageCount: number;
  badge: string;
}

export const SAMPLE_PRESETS: SampleDocPreset[] = [
  {
    id: 'zine-8p',
    title: '8-Page Festival Program & Guide',
    description: 'Perfect 8-page booklet (2 physical sheets). Includes cover, schedule, artist lineup, map, and back cover.',
    pageCount: 8,
    badge: 'Exact 8 Pages (2 Sheets)',
  },
  {
    id: 'handbook-16p',
    title: '16-Page Field Guide & Manifesto',
    description: 'Ideal 16-page booklet (4 physical sheets). Showcases creep compensation, typography, chapters, and illustrations.',
    pageCount: 16,
    badge: '16 Pages (4 Sheets + Creep)',
  },
  {
    id: 'unpadded-6p',
    title: '6-Page Report (Needs Auto-Padding)',
    description: 'Test automatic padding! 6 pages automatically padded to 8 pages with 2 blank pages.',
    pageCount: 6,
    badge: '6 Pages → 8 Padded',
  },
];

/**
 * Generates sample PDF bytes on the fly using jsPDF.
 */
export async function generateSamplePdf(presetId: string): Promise<{ pdfBytes: Uint8Array; name: string }> {
  const preset = SAMPLE_PRESETS.find((p) => p.id === presetId) || SAMPLE_PRESETS[0];
  const count = preset.pageCount;

  // Use half-letter / A5 styled portrait pages: 396 x 612 pt (5.5 x 8.5 in)
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: [396, 612], // 5.5 x 8.5 inches (standard booklet half-letter)
  });

  const width = 396;
  const height = 612;
  const margin = 36;
  const contentW = width - margin * 2;

  const colorPalettes = [
    { primary: [30, 58, 138], bg: [248, 250, 252], accent: [219, 39, 119] }, // Cover Blue
    { primary: [15, 23, 42], bg: [255, 255, 255], accent: [59, 130, 246] },  // Inside
    { primary: [15, 23, 42], bg: [255, 255, 255], accent: [16, 185, 129] },
    { primary: [15, 23, 42], bg: [255, 255, 255], accent: [245, 158, 11] },
    { primary: [15, 23, 42], bg: [255, 255, 255], accent: [139, 92, 246] },
    { primary: [15, 23, 42], bg: [255, 255, 255], accent: [236, 72, 153] },
    { primary: [15, 23, 42], bg: [255, 255, 255], accent: [6, 182, 212] },
    { primary: [30, 58, 138], bg: [241, 245, 249], accent: [219, 39, 119] }, // Back Cover
  ];

  for (let p = 1; p <= count; p++) {
    if (p > 1) pdf.addPage([396, 612], 'portrait');

    const pal = colorPalettes[(p - 1) % colorPalettes.length];

    // Page background
    pdf.setFillColor(pal.bg[0], pal.bg[1], pal.bg[2]);
    pdf.rect(0, 0, width, height, 'F');

    // Page Border decoration
    pdf.setDrawColor(226, 232, 240);
    pdf.setLineWidth(1);
    pdf.rect(margin / 2, margin / 2, width - margin, height - margin, 'S');

    if (p === 1) {
      // Front Cover
      pdf.setFillColor(pal.primary[0], pal.primary[1], pal.primary[2]);
      pdf.rect(margin, margin + 20, contentW, 140, 'F');

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(22);
      pdf.setTextColor(255, 255, 255);
      pdf.text(preset.title.split('&')[0].trim(), width / 2, margin + 70, { align: 'center' });

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(12);
      pdf.setTextColor(226, 232, 240);
      pdf.text('PRINT-READY SADDLE-STITCH EDITION', width / 2, margin + 105, { align: 'center' });

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(14);
      pdf.setTextColor(15, 23, 42);
      pdf.text('FRONT COVER • PAGE 1', width / 2, height / 2 + 30, { align: 'center' });

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      pdf.setTextColor(100, 116, 139);
      pdf.text('This will appear on the front right of Sheet 1 Side A.', width / 2, height / 2 + 55, { align: 'center' });
      pdf.text('When folded, this becomes the outer face.', width / 2, height / 2 + 72, { align: 'center' });

      // Graphic decorative bar
      pdf.setFillColor(pal.accent[0], pal.accent[1], pal.accent[2]);
      pdf.rect(margin + 40, height - 120, contentW - 80, 4, 'F');
    } else if (p === count) {
      // Back Cover
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(18);
      pdf.setTextColor(pal.primary[0], pal.primary[1], pal.primary[2]);
      pdf.text('BACK COVER', width / 2, margin + 60, { align: 'center' });

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(12);
      pdf.setTextColor(71, 85, 105);
      pdf.text(`PAGE ${p} OF ${count}`, width / 2, margin + 85, { align: 'center' });

      pdf.setDrawColor(203, 213, 225);
      pdf.line(margin + 20, margin + 105, width - margin - 20, margin + 105);

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      pdf.setTextColor(51, 65, 85);
      pdf.text('This will print on the left side of Sheet 1 Side A.', width / 2, height / 2 - 20, { align: 'center' });
      pdf.text('Alongside Page 1 on the same physical sheet side.', width / 2, height / 2, { align: 'center' });

      // Barcode / Stamp simulation
      pdf.setFillColor(241, 245, 249);
      pdf.rect(width / 2 - 60, height - 140, 120, 50, 'F');
      pdf.setDrawColor(148, 163, 184);
      pdf.rect(width / 2 - 60, height - 140, 120, 50, 'S');

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8);
      pdf.setTextColor(100, 116, 139);
      pdf.text('ISBN 978-0-123456-78-9', width / 2, height - 110, { align: 'center' });
    } else {
      // Content Pages
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(16);
      pdf.setTextColor(pal.accent[0], pal.accent[1], pal.accent[2]);
      pdf.text(`Chapter ${p - 1}: Page ${p}`, margin, margin + 40);

      pdf.setDrawColor(pal.accent[0], pal.accent[1], pal.accent[2]);
      pdf.setLineWidth(2);
      pdf.line(margin, margin + 50, margin + 120, margin + 50);

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10.5);
      pdf.setTextColor(51, 65, 85);

      const sampleParagraphs = [
        `This is page ${p} of your sample booklet. In standard 2-up saddle stitch imposition, this page is paired with its opposing sheet partner so that upon folding, it seamlessly follows page ${p - 1}.`,
        `Gutter margins and spine spacing keep your text clear of the staples. Creep compensation ensures this page stays perfectly aligned after the outer edge is trimmed.`,
        `Try switching paper formats (e.g. US Letter, Tabloid, or ISO A4) to see how the imposition engine recalculates scales and physical sheet layouts in real-time.`,
      ];

      let yPos = margin + 80;
      for (const para of sampleParagraphs) {
        const lines = pdf.splitTextToSize(para, contentW);
        for (const line of lines) {
          pdf.text(line, margin, yPos);
          yPos += 14;
        }
        yPos += 10;
      }

      // Feature highlight card
      pdf.setFillColor(248, 250, 252);
      pdf.rect(margin, yPos + 10, contentW, 70, 'F');
      pdf.setDrawColor(226, 232, 240);
      pdf.rect(margin, yPos + 10, contentW, 70, 'S');

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9.5);
      pdf.setTextColor(15, 23, 42);
      pdf.text(`IMPOSITION METRICS (PAGE ${p})`, margin + 12, yPos + 30);

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8.5);
      pdf.setTextColor(100, 116, 139);
      pdf.text(`Reading Sequence: ${p}/${count}`, margin + 12, yPos + 46);
      pdf.text(`Spine Binding Edge: ${p % 2 === 0 ? 'Right Edge (Even Page)' : 'Left Edge (Odd Page)'}`, margin + 12, yPos + 60);
    }

    // Page Number Footer
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    pdf.setTextColor(148, 163, 184);
    pdf.text(`— Page ${p} —`, width / 2, height - 20, { align: 'center' });
  }

  const arrayBuffer = pdf.output('arraybuffer');
  return {
    pdfBytes: new Uint8Array(arrayBuffer),
    name: `${preset.id}.pdf`,
  };
}
