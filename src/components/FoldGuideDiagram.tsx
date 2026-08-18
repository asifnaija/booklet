import React from 'react';

interface FoldGuideDiagramProps {
  sheetNumber: number;
  totalSheets: number;
  isShortEdge: boolean;
  isCover: boolean;
}

export const FoldGuideDiagram: React.FC<FoldGuideDiagramProps> = ({
  sheetNumber,
  totalSheets,
  isShortEdge,
  isCover,
}) => {
  return (
    <div className="w-full bg-[#FFFFFF] border border-[#E9E9E7] rounded-[8px] p-4 text-[#37352F]">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[13px] font-medium text-[#37352F]">
          Sheet assembly & fold guide
        </span>
        <span className="text-[12px] text-[#787774]">
          {isCover ? 'Outer cover sheet' : `Sheet ${sheetNumber} of ${totalSheets}`}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-2">
        {/* Step 1: Flat Sheet Diagram */}
        <div className="flex flex-col items-center">
          <div className="relative w-44 h-28 bg-[#F7F6F3] border border-[#E9E9E7] rounded-[4px] p-2 flex items-center justify-between">
            {/* Left Page Box */}
            <div className="w-[45%] h-full bg-[#FFFFFF] border border-[#E9E9E7] rounded-[2px] flex items-center justify-center">
              <span className="text-[11px] text-[#787774] font-medium">Left</span>
            </div>

            {/* Center Dashed Fold Line */}
            <div className="absolute left-1/2 top-1 bottom-1 -translate-x-1/2 w-0 border-l border-dashed border-[#787774]" />

            {/* Right Page Box */}
            <div className="w-[45%] h-full bg-[#FFFFFF] border border-[#E9E9E7] rounded-[2px] flex items-center justify-center">
              <span className="text-[11px] text-[#787774] font-medium">Right</span>
            </div>

            {/* Fold arrow */}
            <svg
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-6 text-[#2383E2] pointer-events-none"
              viewBox="0 0 40 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M 8 18 C 16 2, 24 2, 32 18" strokeDasharray="2 2" />
              <polyline points="28 17 32 18 33 14" fill="currentColor" />
            </svg>
          </div>
          <span className="text-[12px] text-[#787774] mt-2 text-center">
            1. Print 2-up double sided ({isShortEdge ? 'flip short edge' : 'flip long edge'})
          </span>
        </div>

        {/* Arrow Divider */}
        <div className="hidden sm:block text-[#787774]">
          <svg className="w-5 h-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M 4 10 H 16 M 12 6 L 16 10 L 12 14" />
          </svg>
        </div>

        {/* Step 2: Folded Stack Diagram */}
        <div className="flex flex-col items-center">
          <div className="relative w-28 h-28 bg-[#F7F6F3] border border-[#E9E9E7] rounded-[4px] p-2 flex items-center justify-center">
            {/* Folded Booklet Page */}
            <div className="w-20 h-24 bg-[#FFFFFF] border border-[#E9E9E7] rounded-r-[4px] relative flex flex-col justify-between p-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              {/* Spine edge line */}
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#2383E2]/20 border-r border-[#2383E2]/40 rounded-l-[1px]" />

              {/* Staple ticks */}
              <div className="absolute -left-[1px] top-4 w-1.5 h-3 bg-[#37352F] rounded-[1px]" title="Staple 1" />
              <div className="absolute -left-[1px] bottom-4 w-1.5 h-3 bg-[#37352F] rounded-[1px]" title="Staple 2" />

              <div className="text-right text-[10px] text-[#787774] font-medium pr-1">Cover</div>
              <div className="text-center text-[11px] text-[#37352F] font-medium">Booklet</div>
              <div className="text-right text-[9px] text-[#787774] pr-1">Fold spine</div>
            </div>
          </div>
          <span className="text-[12px] text-[#787774] mt-2 text-center">
            2. Fold nested stack in half & staple spine
          </span>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-[#E9E9E7] text-[12px] text-[#787774] flex flex-wrap items-center justify-between gap-2">
        <span>
          Spine is formed along the center crease. Outer sheet protects inner pages.
        </span>
        <span className="text-[#37352F] font-medium">
          Total sheets in booklet: {totalSheets}
        </span>
      </div>
    </div>
  );
};
