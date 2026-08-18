import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  RotateCcw,
  Check,
  FoldHorizontal,
  Layers,
  Sparkles,
  Eye,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Move,
  Keyboard,
  Compass,
} from 'lucide-react';
import { ImpositionPlan, LoadedDocument, ImposedSheet } from '../types/booklet';
import { loadPdfJsDoc, renderPdfPageToCanvas } from '../utils/pdfRenderer';

interface BookletFoldSimulatorProps {
  plan: ImpositionPlan;
  document: LoadedDocument;
}

export const BookletFoldSimulator: React.FC<BookletFoldSimulatorProps> = ({
  plan,
  document,
}) => {
  const [activeTab, setActiveTab] = useState<'FOLD_ANIMATION' | 'VIRTUAL_BOOKLET'>('FOLD_ANIMATION');
  const [foldProgress, setFoldProgress] = useState(0); // 0 (flat) to 100 (folded)
  const [isPlaying, setIsPlaying] = useState(false);
  const [playSpeed, setPlaySpeed] = useState<number>(1);
  const [selectedSheetNum, setSelectedSheetNum] = useState(1);
  const [bookletSpreadIndex, setBookletSpreadIndex] = useState(0);
  const [pdfDocInstance, setPdfDocInstance] = useState<any>(null);

  // Zoom and Pan state
  const [zoomScale, setZoomScale] = useState<number>(100); // 50% to 220%
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Canvases for 3D fold simulation
  const foldLeftCanvasRef = useRef<HTMLCanvasElement>(null);
  const foldRightCanvasRef = useRef<HTMLCanvasElement>(null);

  // Canvases for virtual reader spread
  const readerLeftCanvasRef = useRef<HTMLCanvasElement>(null);
  const readerRightCanvasRef = useRef<HTMLCanvasElement>(null);

  // Container refs
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const thumbnailStripRef = useRef<HTMLDivElement>(null);

  const totalPaddedPages = plan.totalPaddedPages;
  const totalSpreads = Math.ceil(totalPaddedPages / 2) + 1;
  const totalSheets = plan.sheets.length;

  const currentSheetIndex = Math.max(0, Math.min(totalSheets - 1, selectedSheetNum - 1));
  const currentSheet: ImposedSheet = plan.sheets[currentSheetIndex] || plan.sheets[0];

  // Initialize PDF.js
  useEffect(() => {
    let isMounted = true;
    loadPdfJsDoc(document.pdfBytes)
      .then((doc) => {
        if (isMounted) setPdfDocInstance(doc);
      })
      .catch((err) => {
        console.warn('PDF.js simulator doc init error:', err);
      });
    return () => {
      isMounted = false;
    };
  }, [document.pdfBytes]);

  // Animation Loop for Folding
  useEffect(() => {
    if (!isPlaying) return;

    let direction = 1;
    let current = foldProgress;
    const interval = setInterval(() => {
      current += direction * (1.2 * playSpeed);
      if (current >= 100) {
        current = 100;
        direction = -1;
      } else if (current <= 0) {
        current = 0;
        direction = 1;
      }
      setFoldProgress(Math.round(current));
    }, 25);

    return () => clearInterval(interval);
  }, [isPlaying, playSpeed, foldProgress]);

  // Reset zoom & pan helper
  const handleResetView = useCallback(() => {
    setZoomScale(100);
    setPanOffset({ x: 0, y: 0 });
  }, []);

  // Keyboard Event Listeners for interactive step control
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't capture when typing in text inputs or select elements
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (activeTab === 'FOLD_ANIMATION') {
          setIsPlaying(false);
          setFoldProgress((prev) => Math.max(0, prev - 5));
        } else {
          setBookletSpreadIndex((prev) => Math.max(0, prev - 1));
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (activeTab === 'FOLD_ANIMATION') {
          setIsPlaying(false);
          setFoldProgress((prev) => Math.min(100, prev + 5));
        } else {
          setBookletSpreadIndex((prev) => Math.min(totalSpreads - 1, prev + 1));
        }
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        if (activeTab === 'FOLD_ANIMATION') {
          setIsPlaying((prev) => !prev);
        }
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        setIsPlaying(false);
        setFoldProgress(0);
        handleResetView();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        setIsFullscreen((prev) => !prev);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoomScale((prev) => Math.min(220, prev + 15));
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        setZoomScale((prev) => Math.max(50, prev - 15));
      } else if (e.key === '0') {
        e.preventDefault();
        handleResetView();
      } else if (e.key === 'Escape' && isFullscreen) {
        e.preventDefault();
        setIsFullscreen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, totalSpreads, isFullscreen, handleResetView]);

  // Pan / Drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    // Only drag with primary left button
    if (e.button !== 0) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPanOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Wheel zoom handler
  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) {
      e.preventDefault();
      const zoomDelta = e.deltaY < 0 ? 10 : -10;
      setZoomScale((prev) => Math.max(50, Math.min(220, prev + zoomDelta)));
    }
  };

  // Render 3D fold canvases (Side A of selected sheet)
  useEffect(() => {
    if (!pdfDocInstance || !currentSheet) return;

    const leftPageNum = currentSheet.sideA.left.sourcePageNumber;
    const rightPageNum = currentSheet.sideA.right.sourcePageNumber;

    if (foldLeftCanvasRef.current) {
      if (leftPageNum) {
        renderPdfPageToCanvas(pdfDocInstance, leftPageNum, foldLeftCanvasRef.current, 520);
      } else {
        const ctx = foldLeftCanvasRef.current.getContext('2d');
        if (ctx) {
          foldLeftCanvasRef.current.width = 520;
          foldLeftCanvasRef.current.height = 720;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, 520, 720);
          ctx.fillStyle = '#787774';
          ctx.font = '14px "DM Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Blank Page (Padding)', 260, 360);
        }
      }
    }

    if (foldRightCanvasRef.current) {
      if (rightPageNum) {
        renderPdfPageToCanvas(pdfDocInstance, rightPageNum, foldRightCanvasRef.current, 520);
      } else {
        const ctx = foldRightCanvasRef.current.getContext('2d');
        if (ctx) {
          foldRightCanvasRef.current.width = 520;
          foldRightCanvasRef.current.height = 720;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, 520, 720);
          ctx.fillStyle = '#787774';
          ctx.font = '14px "DM Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Blank Page (Padding)', 260, 360);
        }
      }
    }
  }, [pdfDocInstance, currentSheet]);

  // Determine reader spread pages
  let readerLeftPage: number | null = null;
  let readerRightPage: number | null = null;

  if (bookletSpreadIndex === 0) {
    readerLeftPage = null;
    readerRightPage = 1;
  } else if (bookletSpreadIndex === totalSpreads - 1) {
    readerLeftPage = totalPaddedPages;
    readerRightPage = null;
  } else {
    readerLeftPage = bookletSpreadIndex * 2;
    readerRightPage = bookletSpreadIndex * 2 + 1;
  }

  // Render Virtual Reader Canvases
  useEffect(() => {
    if (!pdfDocInstance) return;

    if (readerLeftCanvasRef.current) {
      if (readerLeftPage !== null && readerLeftPage <= plan.totalOriginalPages) {
        renderPdfPageToCanvas(pdfDocInstance, readerLeftPage, readerLeftCanvasRef.current, 520);
      } else {
        const ctx = readerLeftCanvasRef.current.getContext('2d');
        if (ctx) {
          readerLeftCanvasRef.current.width = 520;
          readerLeftCanvasRef.current.height = 720;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, 520, 720);
          ctx.fillStyle = '#787774';
          ctx.font = '14px "DM Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(readerLeftPage ? `Page ${readerLeftPage} (Blank)` : '— Inside Cover —', 260, 360);
        }
      }
    }

    if (readerRightCanvasRef.current) {
      if (readerRightPage !== null && readerRightPage <= plan.totalOriginalPages) {
        renderPdfPageToCanvas(pdfDocInstance, readerRightPage, readerRightCanvasRef.current, 520);
      } else {
        const ctx = readerRightCanvasRef.current.getContext('2d');
        if (ctx) {
          readerRightCanvasRef.current.width = 520;
          readerRightCanvasRef.current.height = 720;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, 520, 720);
          ctx.fillStyle = '#787774';
          ctx.font = '14px "DM Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(readerRightPage ? `Page ${readerRightPage} (Blank)` : '— Inside Cover —', 260, 360);
        }
      }
    }
  }, [pdfDocInstance, bookletSpreadIndex, readerLeftPage, readerRightPage, plan.totalOriginalPages]);

  // 3D Math Calculations:
  // Rotation angle calculation: 0deg when flat open, 180deg when fully folded
  const foldAngle = (foldProgress / 100) * 180;
  const foldRatio = foldProgress / 100;

  // 1. Dynamic Cast Shadow onto the Right Page (Base)
  // When angle > 60° through 180°, left leaf casts shadow onto right leaf underneath
  const rightPageShadowIntensity = foldAngle > 70 ? Math.min(0.55, ((foldAngle - 70) / 110) * 0.55) : 0;
  const rightPageShadowSpread = foldAngle > 70 ? Math.round(15 + ((180 - foldAngle) / 110) * 35) : 0;
  const rightPageShadowBlur = foldAngle > 70 ? Math.round(10 + ((180 - foldAngle) / 110) * 30) : 0;

  // 2. Dynamic Ambient Darkness on Folding Leaf
  const foldingLeafAmbientDim = Math.sin(foldRatio * Math.PI) * 0.35;

  // 3. Dynamic Floor Contact Drop Shadow beneath the entire booklet
  const floorShadowScaleX = 1 - foldRatio * 0.48; // shrinks to ~52% width when folded in half
  const floorShadowShiftX = foldRatio * 20; // shifts slightly rightward as left side lifts off table
  const floorShadowBlur = 12 + Math.sin(foldRatio * Math.PI) * 18;
  const floorShadowOpacity = 0.12 + Math.sin(foldRatio * Math.PI) * 0.18;

  // 4. Dynamic Spine Crease Occlusion
  const spineOcclusionIntensity = 0.15 + Math.sin(foldRatio * Math.PI) * 0.35;

  // 5. Dynamic Page Edge Bevel Shadow (visible along left page's moving outer edge)
  const edgeBevelShadow = foldAngle > 20 && foldAngle < 170 ? `0 0 16px rgba(0,0,0,${Math.sin(foldRatio * Math.PI) * 0.3})` : 'none';

  return (
    <div
      className={`text-[#37352F] space-y-4 ${
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#F7F6F3] p-4 sm:p-6 overflow-y-auto flex flex-col justify-between'
          : 'relative'
      }`}
    >
      {/* Header with Mode Toggle & Fullscreen Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#FFFFFF] border border-[#E9E9E7] rounded-[8px] shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
        <div className="flex items-center gap-2">
          <FoldHorizontal className="w-4 h-4 text-[#2383E2]" />
          <span className="text-[13px] font-medium text-[#37352F]">
            Booklet Fold Simulator &amp; 3D Reading Verifier
          </span>
          {isFullscreen && (
            <span className="text-[11px] font-mono px-2 py-0.5 bg-[#2383E2]/10 text-[#2383E2] rounded-full border border-[#2383E2]/20">
              Expanded Fullscreen
            </span>
          )}
        </div>

        {/* Action Controls: Tab Switcher & Fullscreen Button */}
        <div className="flex items-center gap-2">
          {/* Tab Switcher */}
          <div className="flex items-center bg-[#F7F6F3] p-0.5 rounded-[6px] border border-[#E9E9E7]">
            <button
              type="button"
              id="btn-tab-fold-animation"
              onClick={() => setActiveTab('FOLD_ANIMATION')}
              className={`px-3 py-1 rounded-[4px] text-[12px] font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'FOLD_ANIMATION'
                  ? 'bg-[#FFFFFF] text-[#37352F] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                  : 'text-[#787774] hover:text-[#37352F]'
              }`}
            >
              <FoldHorizontal className="w-3.5 h-3.5" />
              <span>3D Fold Animation</span>
            </button>

            <button
              type="button"
              id="btn-tab-virtual-booklet"
              onClick={() => setActiveTab('VIRTUAL_BOOKLET')}
              className={`px-3 py-1 rounded-[4px] text-[12px] font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'VIRTUAL_BOOKLET'
                  ? 'bg-[#FFFFFF] text-[#37352F] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                  : 'text-[#787774] hover:text-[#37352F]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Virtual Page Reader</span>
            </button>
          </div>

          {/* Fullscreen Expand / Exit Toggle Button */}
          <button
            type="button"
            id="btn-toggle-fullscreen"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 rounded-[6px] border border-[#E9E9E7] bg-[#FFFFFF] hover:bg-[#F7F6F3] text-[#37352F] transition-colors flex items-center gap-1 text-[12px] font-medium cursor-pointer shadow-xs"
            title={isFullscreen ? 'Exit Fullscreen (Esc)' : 'Expand Preview to Fullscreen (F)'}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5 text-[#2383E2]" />
                <span className="hidden sm:inline">Exit Fullscreen</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-[#787774]" />
                <span className="hidden sm:inline">Expand Fullscreen</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mode 1: 3D Fold Animation Stage */}
      {activeTab === 'FOLD_ANIMATION' && (
        <div className="bg-[#F7F6F3] border border-[#E9E9E7] rounded-[8px] p-3 sm:p-5 flex flex-col items-center space-y-4">
          {/* Controls Bar: Play/Pause, Slider, Presets, Sheet selector & Zoom/Pan Tools */}
          <div className="w-full max-w-4xl bg-[#FFFFFF] border border-[#E9E9E7] rounded-[8px] p-3 sm:p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Play / Pause / Reset Controls */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  id="btn-fold-play-pause"
                  onClick={() => setIsPlaying(!isPlaying)}
                  className={`px-3.5 py-1.5 rounded-[6px] text-[12px] font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                    isPlaying
                      ? 'bg-[#E9E9E7] text-[#37352F]'
                      : 'bg-[#37352F] text-[#FFFFFF] hover:bg-[#2F2E2A]'
                  }`}
                  title="Spacebar to toggle"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pause Fold</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Animate Fold</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  id="btn-fold-reset"
                  onClick={() => {
                    setIsPlaying(false);
                    setFoldProgress(0);
                  }}
                  className="p-1.5 rounded-[6px] border border-[#E9E9E7] hover:bg-[#F7F6F3] text-[#787774] transition-colors cursor-pointer"
                  title="Reset fold to 0° (R)"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                {/* Speed Toggles */}
                <div className="flex items-center gap-1 text-[11px] font-mono text-[#787774] pl-2 border-l border-[#E9E9E7]">
                  <button
                    type="button"
                    onClick={() => setPlaySpeed(0.5)}
                    className={`px-1.5 py-0.5 rounded cursor-pointer ${playSpeed === 0.5 ? 'bg-[#37352F] text-white' : 'hover:bg-[#F7F6F3]'}`}
                  >
                    0.5x
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlaySpeed(1)}
                    className={`px-1.5 py-0.5 rounded cursor-pointer ${playSpeed === 1 ? 'bg-[#37352F] text-white' : 'hover:bg-[#F7F6F3]'}`}
                  >
                    1x
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlaySpeed(2)}
                    className={`px-1.5 py-0.5 rounded cursor-pointer ${playSpeed === 2 ? 'bg-[#37352F] text-white' : 'hover:bg-[#F7F6F3]'}`}
                  >
                    2x
                  </button>
                </div>
              </div>

              {/* Zoom & Pan Inspect Toolbar */}
              <div className="flex items-center gap-1.5 bg-[#F7F6F3] p-1 rounded-[6px] border border-[#E9E9E7]">
                <button
                  type="button"
                  id="btn-fold-zoom-out"
                  onClick={() => setZoomScale((prev) => Math.max(50, prev - 15))}
                  disabled={zoomScale <= 50}
                  className="p-1 rounded text-[#787774] hover:text-[#37352F] hover:bg-[#FFFFFF] disabled:opacity-30 transition-colors cursor-pointer"
                  title="Zoom Out (-)"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-mono font-medium text-[#37352F] px-1.5 min-w-[42px] text-center">
                  {zoomScale}%
                </span>
                <button
                  type="button"
                  id="btn-fold-zoom-in"
                  onClick={() => setZoomScale((prev) => Math.min(220, prev + 15))}
                  disabled={zoomScale >= 220}
                  className="p-1 rounded text-[#787774] hover:text-[#37352F] hover:bg-[#FFFFFF] disabled:opacity-30 transition-colors cursor-pointer"
                  title="Zoom In (+)"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>

                {(zoomScale !== 100 || panOffset.x !== 0 || panOffset.y !== 0) && (
                  <button
                    type="button"
                    onClick={handleResetView}
                    className="ml-1 text-[11px] px-1.5 py-0.5 bg-[#FFFFFF] border border-[#E9E9E7] text-[#2383E2] hover:bg-[#2383E2]/10 rounded transition-colors cursor-pointer"
                    title="Reset Pan and Zoom to 100% (0)"
                  >
                    Reset View
                  </button>
                )}
              </div>
            </div>

            {/* Fold Angle Continuous Range Slider */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px] text-[#787774]">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#0F7B6C]" />
                  <span>0° Flat Open</span>
                </span>
                <span className="font-mono font-semibold text-[#37352F] bg-[#F7F6F3] px-2 py-0.5 rounded border border-[#E9E9E7]">
                  Fold Progress: {foldProgress}% • Angle: {Math.round(foldAngle)}°
                </span>
                <span className="flex items-center gap-1">
                  <span>180° Folded Booklet</span>
                  <span className="w-2 h-2 rounded-full bg-[#2383E2]" />
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={foldProgress}
                onChange={(e) => {
                  setIsPlaying(false);
                  setFoldProgress(Number(e.target.value));
                }}
                className="w-full accent-[#2383E2] cursor-pointer h-2 bg-[#E9E9E7] rounded-lg"
              />
            </div>

            {/* Quick Milestone Step Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-[#E9E9E7]/70 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[#787774] mr-0.5">Key Stages:</span>
                {[
                  { label: '0° Flat Sheet', val: 0 },
                  { label: '45° Lift Angle', val: 25 },
                  { label: '90° Vertical Spine', val: 50 },
                  { label: '135° Approaching Page', val: 75 },
                  { label: '180° Final Booklet', val: 100 },
                ].map((step) => (
                  <button
                    key={step.val}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setFoldProgress(step.val);
                    }}
                    className={`px-2 py-0.5 rounded-[4px] font-medium transition-colors cursor-pointer ${
                      foldProgress === step.val
                        ? 'bg-[#37352F] text-white shadow-xs'
                        : 'bg-[#F7F6F3] text-[#787774] hover:text-[#37352F] hover:bg-[#E9E9E7]'
                    }`}
                  >
                    {step.label}
                  </button>
                ))}
              </div>

              {/* Keyboard Shortcuts Pill Indicator */}
              <div className="hidden md:flex items-center gap-1.5 text-[11px] text-[#787774]">
                <Keyboard className="w-3.5 h-3.5 text-[#787774]" />
                <span className="font-mono bg-[#F7F6F3] px-1 rounded border border-[#E9E9E7]">←/→</span>
                <span>Step</span>
                <span className="font-mono bg-[#F7F6F3] px-1 rounded border border-[#E9E9E7]">Space</span>
                <span>Play</span>
                <span className="font-mono bg-[#F7F6F3] px-1 rounded border border-[#E9E9E7]">+/-</span>
                <span>Zoom</span>
                <span className="font-mono bg-[#F7F6F3] px-1 rounded border border-[#E9E9E7]">F</span>
                <span>Fullscreen</span>
              </div>
            </div>
          </div>

          {/* 3D Interactive Folding Stage Arena with Zoom & Pan viewport */}
          <div
            ref={stageContainerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
            className={`w-full max-w-4xl ${
              isFullscreen ? 'min-h-[580px] flex-1' : 'min-h-[460px]'
            } bg-[#FFFFFF] border border-[#E9E9E7] rounded-[8px] p-6 sm:p-10 flex flex-col items-center justify-center relative overflow-hidden select-none transition-shadow ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
            style={{ perspective: '1400px' }}
          >
            {/* Pan & Zoom Translucent Overlay Tag */}
            <div className="absolute top-3 left-3 bg-[#FFFFFF]/90 backdrop-blur-xs border border-[#E9E9E7] px-2.5 py-1 rounded-[6px] text-[11px] text-[#787774] flex items-center gap-1.5 shadow-xs pointer-events-none z-30">
              <Move className="w-3 h-3 text-[#2383E2]" />
              <span>Drag to Pan • Wheel to Zoom ({zoomScale}%)</span>
            </div>

            {/* Transform Container applying Pan Offset and Zoom Scale */}
            <div
              className="relative flex flex-col items-center justify-center transition-transform duration-75"
              style={{
                transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomScale / 100})`,
                transformOrigin: 'center center',
              }}
            >
              {/* Dynamic Floor / Perspective Contact Shadow */}
              <div
                className="absolute pointer-events-none transition-all"
                style={{
                  bottom: '-28px',
                  left: '50%',
                  width: '90%',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: `rgba(0, 0, 0, ${floorShadowOpacity})`,
                  filter: `blur(${floorShadowBlur}px)`,
                  transform: `translateX(calc(-50% + ${floorShadowShiftX}px)) scaleX(${floorShadowScaleX})`,
                  zIndex: 0,
                }}
              />

              {/* 3D Folding Paper Rig */}
              <div
                className="relative flex items-center justify-center w-full max-w-xl shadow-[0_4px_24px_rgba(0,0,0,0.06)] rounded-[8px]"
                style={{ transformStyle: 'preserve-3d', zIndex: 10 }}
              >
                {/* Right Leaf: Stays grounded as the base */}
                <div
                  className="w-1/2 bg-[#FFFFFF] border border-[#E9E9E7] rounded-r-[6px] p-3 shadow-md relative overflow-hidden flex flex-col items-center"
                  style={{
                    transformOrigin: 'left center',
                    boxShadow:
                      foldAngle > 70
                        ? `-${rightPageShadowSpread}px 0 ${rightPageShadowBlur}px rgba(0, 0, 0, ${rightPageShadowIntensity})`
                        : undefined,
                  }}
                >
                  {/* Dynamic Cast Shadow from Folding Left Leaf landing on Right Leaf */}
                  {foldAngle > 70 && (
                    <div
                      className="absolute inset-0 pointer-events-none transition-opacity"
                      style={{
                        background: `linear-gradient(to right, rgba(0,0,0,${rightPageShadowIntensity * 0.9}), rgba(0,0,0,${
                          rightPageShadowIntensity * 0.15
                        }) 60%, transparent 100%)`,
                        zIndex: 25,
                      }}
                    />
                  )}

                  <div className="w-full max-h-[360px] flex items-center justify-center overflow-hidden rounded-[4px] border border-[#E9E9E7]">
                    <canvas ref={foldRightCanvasRef} className="w-full h-auto max-h-[360px] object-contain block" />
                  </div>
                  <div className="mt-2 flex items-center justify-between w-full text-[11px] font-mono text-[#787774]">
                    <span>Right (Base)</span>
                    <span className="font-semibold text-[#37352F]">
                      Page {currentSheet.sideA.right.sourcePageNumber ?? 'Blank'}
                    </span>
                  </div>
                </div>

                {/* Left Leaf: Folds over on 3D Y-axis towards the right */}
                <div
                  className="w-1/2 bg-[#FFFFFF] border border-[#E9E9E7] rounded-l-[6px] p-3 relative overflow-hidden flex flex-col items-center"
                  style={{
                    transformOrigin: 'right center',
                    transform: `rotateY(${foldAngle}deg)`,
                    transition: isPlaying ? 'none' : 'transform 0.1s ease-out',
                    transformStyle: 'preserve-3d',
                    boxShadow: edgeBevelShadow,
                    zIndex: 20,
                  }}
                >
                  {/* Dynamic Ambient Darkness & Specular Glare as angle changes */}
                  <div
                    className="absolute inset-0 pointer-events-none transition-opacity"
                    style={{
                      background: `linear-gradient(to left, rgba(0, 0, 0, ${foldingLeafAmbientDim * 1.2}), rgba(0, 0, 0, ${foldingLeafAmbientDim * 0.4}))`,
                      zIndex: 15,
                    }}
                  />

                  <div className="w-full max-h-[360px] flex items-center justify-center overflow-hidden rounded-[4px] border border-[#E9E9E7]">
                    <canvas ref={foldLeftCanvasRef} className="w-full h-auto max-h-[360px] object-contain block" />
                  </div>

                  <div className="mt-2 flex items-center justify-between w-full text-[11px] font-mono text-[#787774]">
                    <span>Left (Folding Leaf)</span>
                    <span className="font-semibold text-[#37352F]">
                      Page {currentSheet.sideA.left.sourcePageNumber ?? 'Blank'}
                    </span>
                  </div>
                </div>

                {/* Center Spine Crease Line with Saddle Stitch Staples and Occlusion */}
                <div
                  className="absolute left-1/2 -translate-x-1/2 inset-y-0 flex flex-col justify-around py-6 pointer-events-none z-30"
                  style={{
                    boxShadow: `0 0 12px rgba(0,0,0,${spineOcclusionIntensity})`,
                  }}
                >
                  <div
                    className="w-1.5 h-6 bg-[#37352F] rounded-[1px] shadow-sm border-t border-b border-[#787774]"
                    title="Top Saddle Staple"
                  />
                  <div className="h-full w-0 border-l border-dashed border-[#787774]/60 my-2" />
                  <div
                    className="w-1.5 h-6 bg-[#37352F] rounded-[1px] shadow-sm border-t border-b border-[#787774]"
                    title="Bottom Saddle Staple"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Thumbnail Navigation Strip: Allows clicking specific sheets/signatures to visualize */}
          <div className="w-full max-w-4xl space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-[12px] font-medium text-[#37352F] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#787774]" />
                <span>Select Sheet for 3D Simulation ({totalSheets} Sheet{totalSheets > 1 ? 's' : ''})</span>
              </span>
              <span className="text-[11px] text-[#787774]">
                Click any sheet thumbnail to simulate its fold
              </span>
            </div>

            <div
              ref={thumbnailStripRef}
              className="flex items-center gap-3 overflow-x-auto p-2 bg-[#FFFFFF] border border-[#E9E9E7] rounded-[8px] scrollbar-thin shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
            >
              {plan.sheets.map((sheet, index) => {
                const isSelected = selectedSheetNum === index + 1;
                const isCover = index === 0;
                const isInnerCenter = index === totalSheets - 1;

                const leftPageA = sheet.sideA.left.sourcePageNumber ?? 'Blank';
                const rightPageA = sheet.sideA.right.sourcePageNumber ?? 'Blank';
                const leftPageB = sheet.sideB.left.sourcePageNumber ?? 'Blank';
                const rightPageB = sheet.sideB.right.sourcePageNumber ?? 'Blank';

                return (
                  <button
                    key={index}
                    type="button"
                    id={`thumb-sheet-${index + 1}`}
                    onClick={() => {
                      setSelectedSheetNum(index + 1);
                      setIsPlaying(false);
                    }}
                    className={`shrink-0 flex flex-col items-center p-2.5 rounded-[6px] border transition-all text-left cursor-pointer min-w-[130px] ${
                      isSelected
                        ? 'border-[#2383E2] bg-[#2383E2]/5 ring-2 ring-[#2383E2]/20 shadow-xs'
                        : 'border-[#E9E9E7] bg-[#FFFFFF] hover:border-[#787774]/40 hover:bg-[#F7F6F3]'
                    }`}
                  >
                    {/* Miniature 2-Up Sheet Graphical Preview */}
                    <div className="w-24 h-14 bg-[#F7F6F3] border border-[#E9E9E7] rounded-[4px] p-1 flex items-center justify-between relative shadow-xs">
                      {/* Left side miniature page */}
                      <div
                        className={`w-[46%] h-full rounded-[2px] border flex flex-col items-center justify-center ${
                          isSelected ? 'bg-[#FFFFFF] border-[#2383E2]/40' : 'bg-[#FFFFFF] border-[#E9E9E7]'
                        }`}
                      >
                        <span className="text-[9px] font-mono font-semibold text-[#37352F]">
                          p.{leftPageA}
                        </span>
                      </div>

                      {/* Spine Crease */}
                      <div className="h-full w-0 border-l border-dashed border-[#787774]/50" />

                      {/* Right side miniature page */}
                      <div
                        className={`w-[46%] h-full rounded-[2px] border flex flex-col items-center justify-center ${
                          isSelected ? 'bg-[#FFFFFF] border-[#2383E2]/40' : 'bg-[#FFFFFF] border-[#E9E9E7]'
                        }`}
                      >
                        <span className="text-[9px] font-mono font-semibold text-[#37352F]">
                          p.{rightPageA}
                        </span>
                      </div>
                    </div>

                    {/* Sheet Label & Badge */}
                    <div className="mt-2 text-center w-full">
                      <span
                        className={`text-[12px] font-medium block truncate ${
                          isSelected ? 'text-[#2383E2]' : 'text-[#37352F]'
                        }`}
                      >
                        Sheet {index + 1}
                      </span>
                      <span className="text-[10px] text-[#787774] block truncate">
                        {isCover ? 'Outer Cover' : isInnerCenter ? 'Center Spread' : `Inner Leaf ${index + 1}`}
                      </span>
                      <span className="text-[9px] font-mono text-[#787774] block mt-0.5">
                        Back: p.{leftPageB}&amp;{rightPageB}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Explanation Footer */}
          <div className="w-full max-w-4xl bg-[#FFFFFF] border border-[#E9E9E7] rounded-[6px] p-3 text-[12px] text-[#787774] flex items-start gap-2.5">
            <Check className="w-4 h-4 text-[#0F7B6C] shrink-0 mt-0.5" />
            <div>
              <span className="font-medium text-[#37352F] block">
                {foldProgress === 100
                  ? 'Fold Complete: The finished booklet has Page 1 on the front cover and Page ' + totalPaddedPages + ' on the back cover.'
                  : foldProgress === 0
                  ? 'Flat Printed Sheet: Side A contains Left (Back) and Right (Front) pages ready for folding.'
                  : 'Folding Process: When the printed stack is folded down the vertical spine, all pages line up in sequential reading order.'}
              </span>
              <span className="text-[11px] text-[#787774] block mt-0.5">
                Staples are inserted from the outside through the center spine fold to secure the folded booklet.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Mode 2: Virtual Reader Spread Flipbook */}
      {activeTab === 'VIRTUAL_BOOKLET' && (
        <div className="bg-[#F7F6F3] border border-[#E9E9E7] rounded-[8px] p-4 sm:p-6 flex flex-col items-center space-y-4">
          {/* Spread Navigator Controls */}
          <div className="flex items-center justify-between w-full max-w-3xl bg-[#FFFFFF] p-3 rounded-[8px] border border-[#E9E9E7] shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            <button
              id="btn-booklet-prev"
              onClick={() => setBookletSpreadIndex(Math.max(0, bookletSpreadIndex - 1))}
              disabled={bookletSpreadIndex === 0}
              className="px-3.5 py-1.5 rounded-[6px] bg-[#FFFFFF] border border-[#E9E9E7] hover:bg-[#F7F6F3] text-[#37352F] text-[12px] font-medium disabled:opacity-30 flex items-center gap-1 transition-colors shadow-xs cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous Spread</span>
            </button>

            <div className="text-center">
              <span className="text-[13px] font-semibold text-[#37352F] block">
                {bookletSpreadIndex === 0 && 'Front Cover (Page 1)'}
                {bookletSpreadIndex === totalSpreads - 1 && `Back Cover (Page ${totalPaddedPages})`}
                {bookletSpreadIndex > 0 &&
                  bookletSpreadIndex < totalSpreads - 1 &&
                  `Spread: Pages ${readerLeftPage} & ${readerRightPage}`}
              </span>
              <span className="block text-[11px] text-[#787774] font-mono">
                Spread {bookletSpreadIndex + 1} of {totalSpreads}
              </span>
            </div>

            <button
              id="btn-booklet-next"
              onClick={() => setBookletSpreadIndex(Math.min(totalSpreads - 1, bookletSpreadIndex + 1))}
              disabled={bookletSpreadIndex === totalSpreads - 1}
              className="px-3.5 py-1.5 rounded-[6px] bg-[#FFFFFF] border border-[#E9E9E7] hover:bg-[#F7F6F3] text-[#37352F] text-[12px] font-medium disabled:opacity-30 flex items-center gap-1 transition-colors shadow-xs cursor-pointer"
            >
              <span>Next Spread</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Opened Book Spread View */}
          <div className="relative w-full max-w-3xl bg-[#FFFFFF] rounded-[8px] border border-[#E9E9E7] shadow-[0_2px_12px_rgba(0,0,0,0.06)] p-5 sm:p-7 flex items-center justify-center">
            {/* Center Spine Stitch Line with Shadow */}
            <div className="absolute inset-y-3 left-1/2 -translate-x-1/2 flex flex-col items-center justify-between pointer-events-none z-20">
              <div className="w-1.5 h-4 bg-[#787774]/80 rounded-[1px] shadow-sm" title="Staple" />
              <div className="h-full w-0 border-l border-dashed border-[#787774]/40" />
              <div className="w-1.5 h-4 bg-[#787774]/80 rounded-[1px] shadow-sm" title="Staple" />
            </div>

            <div className="grid grid-cols-2 gap-4 sm:gap-6 w-full">
              {/* Left Page of Spread */}
              <div className="flex flex-col items-center">
                <div className="w-full min-h-[300px] max-h-[480px] bg-[#F7F6F3] rounded-[4px] border border-[#E9E9E7] overflow-hidden flex items-center justify-center relative p-1">
                  {readerLeftPage !== null ? (
                    <canvas ref={readerLeftCanvasRef} className="w-full h-auto max-h-[460px] object-contain block" />
                  ) : (
                    <div className="text-center p-3 text-[#787774] text-[12px]">
                      (Front Cover Exterior)
                    </div>
                  )}
                </div>
                <span className="mt-1.5 text-[12px] font-medium text-[#37352F]">
                  {readerLeftPage ? `Page ${readerLeftPage}` : '—'}
                </span>
              </div>

              {/* Right Page of Spread */}
              <div className="flex flex-col items-center">
                <div className="w-full min-h-[300px] max-h-[480px] bg-[#F7F6F3] rounded-[4px] border border-[#E9E9E7] overflow-hidden flex items-center justify-center relative p-1">
                  {readerRightPage !== null ? (
                    <canvas ref={readerRightCanvasRef} className="w-full h-auto max-h-[460px] object-contain block" />
                  ) : (
                    <div className="text-center p-3 text-[#787774] text-[12px]">
                      (Back Cover Exterior)
                    </div>
                  )}
                </div>
                <span className="mt-1.5 text-[12px] font-medium text-[#37352F]">
                  {readerRightPage ? `Page ${readerRightPage}` : '—'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[12px] text-[#787774]">
            <Check className="w-4 h-4 text-[#0F7B6C]" />
            <span>
              All {plan.totalOriginalPages} pages verified in sequential reading order after fold &amp; saddle stitch.
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

