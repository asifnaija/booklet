import React from 'react';
import { BookOpen, FileText, Printer, RotateCcw, Download, Sparkles, Loader2 } from 'lucide-react';
import { SAMPLE_PRESETS } from '../utils/sampleDocs';

interface NavbarProps {
  onLoadSample: (presetId: string) => void;
  onReset: () => void;
  hasDocument: boolean;
  onOpenPrintGuide: () => void;
  onDownloadPdf?: () => void;
  isExporting?: boolean;
  isLoadingSample: boolean;
  documentName?: string;
  totalSheets?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  onLoadSample,
  onReset,
  hasDocument,
  onOpenPrintGuide,
  onDownloadPdf,
  isExporting = false,
  isLoadingSample,
  documentName,
  totalSheets,
}) => {
  return (
    <header className="bg-[#FFFFFF] border-b border-[#E9E9E7] sticky top-0 z-30 text-[#37352F]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-13 flex items-center justify-between">
        {/* Brand & Document Name */}
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-[6px] bg-[#F7F6F3] border border-[#E9E9E7] flex items-center justify-center text-[#37352F]">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-[16px] text-[#37352F] tracking-tight">
              Booklet Maker
            </span>
            {hasDocument && documentName && (
              <>
                <span className="text-[#787774] text-[13px]">/</span>
                <span className="text-[13px] text-[#787774] max-w-[200px] sm:max-w-[320px] truncate font-normal" title={documentName}>
                  {documentName}
                </span>
                {totalSheets !== undefined && (
                  <span className="hidden md:inline-block text-[11px] text-[#787774] bg-[#F7F6F3] px-2 py-0.5 rounded-[4px] border border-[#E9E9E7]">
                    {totalSheets} {totalSheets === 1 ? 'sheet' : 'sheets'}
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {!hasDocument ? (
            <div className="hidden sm:flex items-center gap-1.5 text-[13px] text-[#787774]">
              <span className="text-[12px]">Try sample:</span>
              {SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  id={`nav-sample-${preset.id}`}
                  onClick={() => onLoadSample(preset.id)}
                  disabled={isLoadingSample}
                  className="px-2 py-1 rounded-[4px] text-[12px] text-[#37352F] hover:bg-[#F7F6F3] border border-[#E9E9E7] transition-colors disabled:opacity-50"
                  title={preset.description}
                >
                  {preset.pageCount}p
                </button>
              ))}
            </div>
          ) : (
            <>
              <button
                id="btn-nav-print-guide"
                onClick={onOpenPrintGuide}
                className="px-3 py-1.5 rounded-[6px] text-[13px] font-medium text-[#37352F] hover:bg-[#F7F6F3] border border-[#E9E9E7] transition-colors flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5 text-[#787774]" />
                <span className="hidden sm:inline">Print instructions</span>
              </button>

              <button
                id="btn-nav-reset"
                onClick={onReset}
                className="px-2.5 py-1.5 rounded-[6px] text-[13px] font-medium text-[#787774] hover:text-[#37352F] hover:bg-[#F7F6F3] border border-[#E9E9E7] transition-colors flex items-center gap-1"
                title="Upload a different document"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New file</span>
              </button>

              {onDownloadPdf && (
                <button
                  id="btn-nav-download"
                  onClick={onDownloadPdf}
                  disabled={isExporting}
                  className="px-3.5 py-1.5 rounded-[6px] bg-[#2383E2] hover:bg-[#1b6dc2] active:bg-[#16589e] text-white text-[13px] font-medium transition-colors flex items-center gap-1.5 shadow-none disabled:opacity-50"
                >
                  {isExporting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Generating...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      <span>Download booklet PDF</span>
                    </>
                  )}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
};

