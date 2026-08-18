import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Layers,
  Sparkles,
  Info,
} from 'lucide-react';
import { ImpositionPlan, ImposedSheet, LoadedDocument } from '../types/booklet';
import { loadPdfJsDoc, renderPdfPageToCanvas } from '../utils/pdfRenderer';
import { STANDARD_PAPERS } from '../utils/paperSizes';
import { FoldGuideDiagram } from './FoldGuideDiagram';

interface ImposedSheetViewerProps {
  plan: ImpositionPlan;
  document: LoadedDocument;
  onOpenPrintGuide?: () => void;
}

export const ImposedSheetViewer: React.FC<ImposedSheetViewerProps> = ({
  plan,
  document,
}) => {
  const [selectedSheetIndex, setSelectedSheetIndex] = useState(0);
  const [selectedSide, setSelectedSide] = useState<'A' | 'B'>('A');
  const [zoomScale, setZoomScale] = useState<number>(100); // 75, 100, 125, 150%
  const [pdfDocInstance, setPdfDocInstance] = useState<any>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const leftCanvasRef = useRef<HTMLCanvasElement>(null);
  const rightCanvasRef = useRef<HTMLCanvasElement>(null);

  const totalSheets = plan.sheets.length;
  const currentSheet: ImposedSheet | undefined = plan.sheets[selectedSheetIndex];

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'Escape' && isFullscreen) {
        e.preventDefault();
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

  // Initialize PDF.js document for preview rendering
  useEffect(() => {
    let isMounted = true;
    loadPdfJsDoc(document.pdfBytes)
      .then((doc) => {
        if (isMounted) setPdfDocInstance(doc);
      })
      .catch((err) => {
        console.warn('PDF.js preview initialization error:', err);
      });
    return () => {
      isMounted = false;
    };
  }, [document.pdfBytes]);

  // Render left and right page canvases when sheet or side changes
  useEffect(() => {
    if (!pdfDocInstance || !currentSheet) return;

    const sideData = selectedSide === 'A' ? currentSheet.sideA : currentSheet.sideB;
    const leftSlot = sideData.left;
    const rightSlot = sideData.right;
    const renderWidth = Math.round(550 * (zoomScale / 100));

    // Render Left Canvas
    if (leftCanvasRef.current) {
      if (leftSlot.sourcePageNumber) {
        renderPdfPageToCanvas(pdfDocInstance, leftSlot.sourcePageNumber, leftCanvasRef.current, renderWidth);
      } else {
        const ctx = leftCanvasRef.current.getContext('2d');
        if (ctx) {
          leftCanvasRef.current.width = renderWidth;
          leftCanvasRef.current.height = Math.round(renderWidth * 1.3);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, leftCanvasRef.current.width, leftCanvasRef.current.height);
          ctx.fillStyle = '#787774';
          ctx.font = '14px "DM Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Blank page (Padding)', leftCanvasRef.current.width / 2, leftCanvasRef.current.height / 2);
        }
      }
    }

    // Render Right Canvas
    if (rightCanvasRef.current) {
      if (rightSlot.sourcePageNumber) {
        renderPdfPageToCanvas(pdfDocInstance, rightSlot.sourcePageNumber, rightCanvasRef.current, renderWidth);
      } else {
        const ctx = rightCanvasRef.current.getContext('2d');
        if (ctx) {
          rightCanvasRef.current.width = renderWidth;
          rightCanvasRef.current.height = Math.round(renderWidth * 1.3);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, rightCanvasRef.current.width, rightCanvasRef.current.height);
          ctx.fillStyle = '#787774';
          ctx.font = '14px "DM Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Blank page (Padding)', rightCanvasRef.current.width / 2, rightCanvasRef.current.height / 2);
        }
      }
    }
  }, [pdfDocInstance, selectedSheetIndex, selectedSide, currentSheet, zoomScale]);

  if (!currentSheet) return null;

  const sideData = selectedSide === 'A' ? currentSheet.sideA : currentSheet.sideB;
  const isCoverSheet = selectedSheetIndex === 0;
  const paperInfo = STANDARD_PAPERS[plan.config.targetPaper];

  return (
    <div
      className={`text-[#37352F] space-y-4 ${
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#F7F6F3] p-4 sm:p-6 overflow-y-auto flex flex-col justify-between'
          : 'relative'
      }`}
    >
      {/* Top Toolbar: Sheet Info, Side Toggle, Stepper, Zoom Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#FFFFFF] border border-[#E9E9E7] rounded-[8px] shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
        {/* Sheet Number & Side Selector */}
        <div className="flex items-center gap-3">
          <span className="text-[13px] font-medium text-[#37352F]">
            Sheet {selectedSheetIndex + 1} of {totalSheets}
          </span>
          <span className="text-[#E9E9E7]">|</span>
          <div className="flex items-center bg-[#F7F6F3] p-0.5 rounded-[6px] border border-[#E9E9E7]">
            <button
              type="button"
              id="btn-select-side-a"
              onClick={() => setSelectedSide('A')}
              className={`px-3 py-1 rounded-[4px] text-[12px] font-medium transition-colors cursor-pointer ${
                selectedSide === 'A'
                  ? 'bg-[#FFFFFF] text-[#37352F] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                  : 'text-[#787774] hover:text-[#37352F]'
              }`}
            >
              Side A (Front)
            </button>
            <button
              type="button"
              id="btn-select-side-b"
              onClick={() => setSelectedSide('B')}
              className={`px-3 py-1 rounded-[4px] text-[12px] font-medium transition-colors cursor-pointer ${
                selectedSide === 'B'
                  ? 'bg-[#FFFFFF] text-[#37352F] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                  : 'text-[#787774] hover:text-[#37352F]'
              }`}
            >
              Side B (Back)
            </button>
          </div>
        </div>

        {/* Stepper, Zoom, and Fullscreen */}
        <div className="flex items-center gap-3">
          {/* Zoom controls */}
          <div className="hidden sm:flex items-center gap-1 bg-[#F7F6F3] px-1.5 py-0.5 rounded-[6px] border border-[#E9E9E7]">
            <button
              type="button"
              onClick={() => setZoomScale(Math.max(75, zoomScale - 25))}
              disabled={zoomScale <= 75}
              className="p-1 text-[#787774] hover:text-[#37352F] disabled:opacity-30 cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono text-[#787774] px-1 min-w-[38px] text-center">
              {zoomScale}%
            </span>
            <button
              type="button"
              onClick={() => setZoomScale(Math.min(150, zoomScale + 25))}
              disabled={zoomScale >= 150}
              className="p-1 text-[#787774] hover:text-[#37352F] disabled:opacity-30 cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Stepper */}
          <div className="flex items-center gap-1.5">
            <button
              id="btn-sheet-prev"
              onClick={() => setSelectedSheetIndex(Math.max(0, selectedSheetIndex - 1))}
              disabled={selectedSheetIndex === 0}
              className="p-1 rounded-[4px] text-[#37352F] hover:bg-[#F7F6F3] border border-[#E9E9E7] disabled:opacity-40 transition-colors cursor-pointer"
              title="Previous Sheet"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[12px] font-mono text-[#787774] px-1">
              {selectedSheetIndex + 1} / {totalSheets}
            </span>
            <button
              id="btn-sheet-next"
              onClick={() => setSelectedSheetIndex(Math.min(totalSheets - 1, selectedSheetIndex + 1))}
              disabled={selectedSheetIndex === totalSheets - 1}
              className="p-1 rounded-[4px] text-[#37352F] hover:bg-[#F7F6F3] border border-[#E9E9E7] disabled:opacity-40 transition-colors cursor-pointer"
              title="Next Sheet"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Fullscreen Expand Button */}
          <button
            type="button"
            id="btn-sheet-toggle-fullscreen"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 rounded-[6px] border border-[#E9E9E7] bg-[#FFFFFF] hover:bg-[#F7F6F3] text-[#37352F] transition-colors flex items-center gap-1 text-[12px] font-medium cursor-pointer shadow-xs"
            title={isFullscreen ? 'Exit Fullscreen (Esc)' : 'Expand Preview to Fullscreen'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5 text-[#2383E2]" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5 text-[#787774]" />
            )}
          </button>
        </div>
      </div>

      {/* Main Preview Board Canvas */}
      <div className="bg-[#F7F6F3] border border-[#E9E9E7] rounded-[8px] p-4 sm:p-8 flex flex-col items-center justify-center min-h-[440px] overflow-x-auto">
        {/* Physical Paper Sheet Card */}
        <div
          className="relative w-full max-w-4xl bg-[#FFFFFF] rounded-[8px] border border-[#E9E9E7] shadow-[0_2px_8px_rgba(0,0,0,0.06)] p-5 sm:p-8 transition-all"
          style={{
            transform: zoomScale !== 100 ? `scale(${zoomScale / 100})` : 'none',
            transformOrigin: 'top center',
          }}
        >
          {/* Crop Marks Indicator */}
          {plan.config.showCropMarks && (
            <div className="absolute inset-0 pointer-events-none p-1.5">
              <div className="w-3.5 h-3.5 border-t-2 border-l-2 border-[#37352F]/50 absolute top-1 left-1" />
              <div className="w-3.5 h-3.5 border-t-2 border-r-2 border-[#37352F]/50 absolute top-1 right-1" />
              <div className="w-3.5 h-3.5 border-b-2 border-l-2 border-[#37352F]/50 absolute bottom-1 left-1" />
              <div className="w-3.5 h-3.5 border-b-2 border-r-2 border-[#37352F]/50 absolute bottom-1 right-1" />
            </div>
          )}

          {/* Center Spine Fold Line */}
          <div className="absolute inset-y-3 left-1/2 -translate-x-1/2 flex flex-col items-center justify-between pointer-events-none z-20">
            <span className="text-[10px] text-[#787774] font-medium bg-[#FFFFFF] px-1.5 py-0.5 border border-[#E9E9E7] rounded-[3px] shadow-xs">
              Spine fold
            </span>
            <div className="h-full w-0 border-l border-dashed border-[#787774]/50 my-1" />
            <span className="text-[9px] text-[#787774] bg-[#FFFFFF] px-1.5 py-0.5 border border-[#E9E9E7] rounded-[3px] shadow-xs">
              {plan.config.gutterMarginMm}mm gutter
            </span>
          </div>

          {/* 2-Up Side-by-Side Pages */}
          <div className="grid grid-cols-2 gap-4 sm:gap-8 w-full">
            {/* Left Page Slot */}
            <div className="flex flex-col items-center">
              <div className="w-full min-h-[280px] max-h-[520px] bg-[#F7F6F3] rounded-[4px] border border-[#E9E9E7] overflow-hidden flex items-center justify-center relative p-1.5 shadow-xs">
                {sideData.left.sourcePageNumber ? (
                  <canvas ref={leftCanvasRef} className="w-full h-auto max-h-[500px] object-contain block" />
                ) : (
                  <div className="text-center p-4 text-[#787774] text-[13px]">
                    Blank Page (Padding)
                  </div>
                )}
                <div className="absolute top-2 left-2 bg-[#FFFFFF]/95 border border-[#E9E9E7] px-2 py-0.5 rounded-[4px] text-[11px] font-bold text-[#37352F] shadow-xs">
                  Page {sideData.left.sourcePageNumber ?? 'Blank'}
                </div>
              </div>
              <span className="mt-2 text-[12px] font-semibold text-[#37352F]">
                {sideData.left.sourcePageNumber ? `Page ${sideData.left.sourcePageNumber}` : 'Blank (Padding)'}
                {isCoverSheet && selectedSide === 'A' && ' • Back Cover'}
                {isCoverSheet && selectedSide === 'B' && ' • Inside Front'}
              </span>
            </div>

            {/* Right Page Slot */}
            <div className="flex flex-col items-center">
              <div className="w-full min-h-[280px] max-h-[520px] bg-[#F7F6F3] rounded-[4px] border border-[#E9E9E7] overflow-hidden flex items-center justify-center relative p-1.5 shadow-xs">
                {sideData.right.sourcePageNumber ? (
                  <canvas ref={rightCanvasRef} className="w-full h-auto max-h-[500px] object-contain block" />
                ) : (
                  <div className="text-center p-4 text-[#787774] text-[13px]">
                    Blank Page (Padding)
                  </div>
                )}
                <div className="absolute top-2 right-2 bg-[#FFFFFF]/95 border border-[#E9E9E7] px-2 py-0.5 rounded-[4px] text-[11px] font-bold text-[#37352F] shadow-xs">
                  Page {sideData.right.sourcePageNumber ?? 'Blank'}
                </div>
              </div>
              <span className="mt-2 text-[12px] font-semibold text-[#37352F]">
                {sideData.right.sourcePageNumber ? `Page ${sideData.right.sourcePageNumber}` : 'Blank (Padding)'}
                {isCoverSheet && selectedSide === 'A' && ' • Front Cover'}
                {isCoverSheet && selectedSide === 'B' && ' • Inside Back'}
              </span>
            </div>
          </div>

          {/* Footer Metadata */}
          <div className="mt-5 pt-3 border-t border-[#E9E9E7] flex flex-wrap items-center justify-between text-[11px] text-[#787774]">
            <div className="flex items-center gap-2">
              <span className="font-medium text-[#37352F]">
                Sheet {selectedSheetIndex + 1} of {totalSheets}
              </span>
              <span>•</span>
              <span>{selectedSide === 'A' ? 'Side A (Front side of physical paper)' : 'Side B (Back side of physical paper)'}</span>
            </div>
            <span>
              Target: {paperInfo ? `${paperInfo.name} (${paperInfo.widthMm} × ${paperInfo.heightMm} mm)` : plan.config.targetPaper}
            </span>
          </div>
        </div>
      </div>

      {/* Signature Element: Fold Guide Diagram */}
      <FoldGuideDiagram
        sheetNumber={selectedSheetIndex + 1}
        totalSheets={totalSheets}
        isShortEdge={plan.config.duplexMode === 'SHORT_EDGE'}
        isCover={isCoverSheet}
      />
    </div>
  );
};
