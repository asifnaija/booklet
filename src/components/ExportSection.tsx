import React, { useState } from 'react';
import {
  Download,
  Printer,
  Check,
  Loader2,
  FileCheck2,
  Layers,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { ImpositionPlan, LoadedDocument, ExportSideMode } from '../types/booklet';
import { generateImposedPdf } from '../utils/pdfProcessor';

interface ExportSectionProps {
  document: LoadedDocument;
  plan: ImpositionPlan;
  onOpenPrintGuide: () => void;
}

export const ExportSection: React.FC<ExportSectionProps> = ({
  document,
  plan,
  onOpenPrintGuide,
}) => {
  const [activeExportMode, setActiveExportMode] = useState<ExportSideMode | null>(null);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatus, setExportStatus] = useState('');

  const handleDownload = async (sideMode: ExportSideMode) => {
    setActiveExportMode(sideMode);
    setExportProgress(10);

    const modeLabel =
      sideMode === 'ALL'
        ? 'Complete Double-Sided Booklet'
        : sideMode === 'SIDE_A_ONLY'
        ? 'Side A (Fronts Only)'
        : 'Side B (Backs Only)';

    setExportStatus(`Preparing ${modeLabel}...`);

    try {
      const { pdfBytes, pageCount } = await generateImposedPdf(
        document.pdfBytes,
        plan.config,
        (pct, msg) => {
          setExportProgress(pct);
          setExportStatus(msg);
        },
        sideMode
      );

      // Create blob and trigger download
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = window.document.createElement('a');
      link.href = url;

      const baseName = document.name.replace(/\.[^/.]+$/, '');
      const suffix =
        sideMode === 'ALL'
          ? `_Booklet_Imposed_${plan.config.targetPaper}`
          : sideMode === 'SIDE_A_ONLY'
          ? `_SideA_Fronts_${plan.config.targetPaper}`
          : `_SideB_Backs_${plan.config.targetPaper}`;

      link.download = `${baseName}${suffix}.pdf`;
      window.document.body.appendChild(link);
      link.click();
      window.document.body.removeChild(link);

      // Trigger celebration confetti
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.8 },
      });
    } catch (err: unknown) {
      console.error('Export error:', err);
      alert('Failed to generate imposed PDF: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setActiveExportMode(null);
    }
  };

  const isExporting = activeExportMode !== null;

  return (
    <div className="bg-[#FFFFFF] border border-[#E9E9E7] rounded-[8px] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] text-[#37352F] space-y-4">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-[16px] font-bold text-[#37352F]">
              Export Print-Ready PDF
            </h3>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-[4px] bg-[#2383E2]/10 text-[#2383E2] border border-[#2383E2]/20">
              {plan.totalPhysicalSheets} Sheet{plan.totalPhysicalSheets > 1 ? 's' : ''} ({plan.totalOutputPdfPages}p total)
            </span>
          </div>

          <p className="text-[13px] text-[#787774] mt-1 max-w-xl">
            Clean 2-up imposition without watermarks. Download the complete double-sided file or separate Side A and Side B PDFs for manual duplex printing.
          </p>
        </div>

        {/* Print Guide Button */}
        <button
          type="button"
          id="btn-open-instructions"
          onClick={onOpenPrintGuide}
          className="px-3 py-2 rounded-[6px] bg-[#F7F6F3] hover:bg-[#E9E9E7] text-[#37352F] border border-[#E9E9E7] text-[13px] font-medium transition-colors flex items-center justify-center gap-1.5 shrink-0"
        >
          <Printer className="w-4 h-4 text-[#787774]" />
          <span>Printing Guide</span>
        </button>
      </div>

      {/* Export Options Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
        {/* Option 1: Complete Both Sides */}
        <div className="border border-[#E9E9E7] rounded-[6px] p-3.5 bg-[#FFFFFF] hover:border-[#37352F]/30 transition-colors flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-medium text-[#2383E2] uppercase tracking-wide">
                Auto-Duplex
              </span>
              <span className="text-[11px] font-mono text-[#787774]">
                {plan.totalOutputPdfPages} Pages
              </span>
            </div>
            <h4 className="text-[14px] font-bold text-[#37352F]">
              Complete Booklet (Both Sides)
            </h4>
            <p className="text-[12px] text-[#787774] mt-1">
              Side A and Side B interleaved in sequence. Standard for double-sided printers.
            </p>
          </div>

          <button
            type="button"
            id="btn-download-complete-pdf"
            onClick={() => handleDownload('ALL')}
            disabled={isExporting}
            className="mt-3.5 w-full px-3 py-2 rounded-[6px] bg-[#37352F] hover:bg-[#2F2E2A] active:bg-[#1E1E1C] text-[#FFFFFF] text-[13px] font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-[0_1px_2px_rgba(0,0,0,0.1)]"
          >
            {activeExportMode === 'ALL' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#FFFFFF]" />
                <span>{exportStatus || 'Generating...'}</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Download Both Sides</span>
              </>
            )}
          </button>
        </div>

        {/* Option 2: Side A Only (Fronts) */}
        <div className="border border-[#E9E9E7] rounded-[6px] p-3.5 bg-[#FFFFFF] hover:border-[#37352F]/30 transition-colors flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-medium text-[#0F7B6C] uppercase tracking-wide">
                Step 1 (Manual Duplex)
              </span>
              <span className="text-[11px] font-mono text-[#787774]">
                {plan.totalPhysicalSheets} Pages
              </span>
            </div>
            <h4 className="text-[14px] font-bold text-[#37352F]">
              Side A Only (Fronts)
            </h4>
            <p className="text-[12px] text-[#787774] mt-1">
              Only odd front sheets (1A, 2A, 3A...). Print this file first on single-sided printers.
            </p>
          </div>

          <button
            type="button"
            id="btn-download-side-a-pdf"
            onClick={() => handleDownload('SIDE_A_ONLY')}
            disabled={isExporting}
            className="mt-3.5 w-full px-3 py-2 rounded-[6px] bg-[#F7F6F3] hover:bg-[#E9E9E7] active:bg-[#DFDFDC] text-[#37352F] border border-[#E9E9E7] text-[13px] font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {activeExportMode === 'SIDE_A_ONLY' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#37352F]" />
                <span>{exportStatus || 'Generating...'}</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-[#787774]" />
                <span>Download Side A (Fronts)</span>
              </>
            )}
          </button>
        </div>

        {/* Option 3: Side B Only (Backs) */}
        <div className="border border-[#E9E9E7] rounded-[6px] p-3.5 bg-[#FFFFFF] hover:border-[#37352F]/30 transition-colors flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-medium text-[#D9730D] uppercase tracking-wide">
                Step 2 (Manual Duplex)
              </span>
              <span className="text-[11px] font-mono text-[#787774]">
                {plan.totalPhysicalSheets} Pages
              </span>
            </div>
            <h4 className="text-[14px] font-bold text-[#37352F]">
              Side B Only (Backs)
            </h4>
            <p className="text-[12px] text-[#787774] mt-1">
              Only even back sheets (1B, 2B, 3B...). Flip paper and print this onto the reverse.
            </p>
          </div>

          <button
            type="button"
            id="btn-download-side-b-pdf"
            onClick={() => handleDownload('SIDE_B_ONLY')}
            disabled={isExporting}
            className="mt-3.5 w-full px-3 py-2 rounded-[6px] bg-[#F7F6F3] hover:bg-[#E9E9E7] active:bg-[#DFDFDC] text-[#37352F] border border-[#E9E9E7] text-[13px] font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {activeExportMode === 'SIDE_B_ONLY' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#37352F]" />
                <span>{exportStatus || 'Generating...'}</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-[#787774]" />
                <span>Download Side B (Backs)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Manual Duplex Quick Instructions Banner */}
      <div className="p-3 bg-[#F7F6F3] border border-[#E9E9E7] rounded-[6px] text-[12px] text-[#787774] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#37352F]">Manual 2-Sided Printing Tip:</span>
          <span>
            Print <strong>Side A</strong> → Flip the stack along the {plan.config.duplexMode === 'SHORT_EDGE' ? 'short edge' : 'long edge'} → Print <strong>Side B</strong>.
          </span>
        </div>
        <span className="text-[11px] font-mono text-[#787774] shrink-0">
          Flip: {plan.config.duplexMode === 'SHORT_EDGE' ? 'Short Edge' : 'Long Edge'}
        </span>
      </div>

      {/* Progress Bar when exporting */}
      {isExporting && (
        <div className="mt-2 pt-3 border-t border-[#E9E9E7]">
          <div className="flex items-center justify-between text-[12px] text-[#787774] mb-1.5 font-mono">
            <span>{exportStatus}</span>
            <span>{exportProgress}%</span>
          </div>
          <div className="w-full bg-[#F7F6F3] rounded-full h-1.5 overflow-hidden border border-[#E9E9E7]">
            <div
              className="bg-[#2383E2] h-full rounded-full transition-all duration-300"
              style={{ width: `${exportProgress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
