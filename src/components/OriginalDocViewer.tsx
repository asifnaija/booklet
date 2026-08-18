import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { LoadedDocument } from '../types/booklet';
import { loadPdfJsDoc, renderPdfPageToCanvas } from '../utils/pdfRenderer';

interface OriginalDocViewerProps {
  document: LoadedDocument;
}

export const OriginalDocViewer: React.FC<OriginalDocViewerProps> = ({ document }) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [pdfDocInstance, setPdfDocInstance] = useState<any>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let isMounted = true;
    loadPdfJsDoc(document.pdfBytes)
      .then((doc) => {
        if (isMounted) setPdfDocInstance(doc);
      })
      .catch((err) => console.warn('Original viewer pdf load err:', err));
    return () => {
      isMounted = false;
    };
  }, [document.pdfBytes]);

  useEffect(() => {
    if (!pdfDocInstance || !canvasRef.current) return;
    renderPdfPageToCanvas(pdfDocInstance, currentPage, canvasRef.current, 500);
  }, [pdfDocInstance, currentPage]);

  const total = document.originalPageCount;
  const pageMeta = document.pages[currentPage - 1];

  return (
    <div className="space-y-4 text-[#37352F]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#FFFFFF] border border-[#E9E9E7] rounded-[8px]">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#787774]" />
          <span className="text-[13px] font-medium text-[#37352F]">
            Original Document Order
          </span>
          <span className="text-[12px] text-[#787774]">
            (Page {currentPage} of {total})
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="p-1 rounded-[4px] bg-[#FFFFFF] border border-[#E9E9E7] hover:bg-[#F7F6F3] disabled:opacity-40 text-[#37352F] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-[12px] font-mono text-[#787774] px-1">
            {currentPage} / {total}
          </span>
          <button
            onClick={() => setCurrentPage(Math.min(total, currentPage + 1))}
            disabled={currentPage === total}
            className="p-1 rounded-[4px] bg-[#FFFFFF] border border-[#E9E9E7] hover:bg-[#F7F6F3] disabled:opacity-40 text-[#37352F] transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Canvas View */}
      <div className="bg-[#F7F6F3] border border-[#E9E9E7] rounded-[8px] p-4 sm:p-6 flex flex-col items-center justify-center min-h-[380px]">
        <div className="bg-[#FFFFFF] rounded-[6px] shadow-[0_1px_2px_rgba(0,0,0,0.04)] p-3 border border-[#E9E9E7]">
          <canvas ref={canvasRef} className="max-h-[520px] w-auto object-contain rounded-[4px] block" />
        </div>

        {pageMeta && (
          <div className="mt-3 text-[12px] text-[#787774] flex items-center gap-2 font-mono">
            <span>{Math.round(pageMeta.widthPt)} × {Math.round(pageMeta.heightPt)} pt</span>
            <span>•</span>
            <span>{pageMeta.isLandscape ? 'Landscape' : 'Portrait'}</span>
          </div>
        )}
      </div>
    </div>
  );
};

