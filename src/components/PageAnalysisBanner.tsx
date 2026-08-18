import React from 'react';
import {
  FileText,
  AlertTriangle,
  CheckCircle,
  Info,
  SlidersHorizontal,
  BookOpen,
} from 'lucide-react';
import { LoadedDocument, ImpositionPlan, BlankPagePlacement } from '../types/booklet';
import { formatBytes } from '../utils/paperSizes';

interface PageAnalysisBannerProps {
  document: LoadedDocument;
  plan: ImpositionPlan;
  onPlacementChange: (placement: BlankPagePlacement) => void;
  onOpenPerfectBindingGuide?: () => void;
}

export const PageAnalysisBanner: React.FC<PageAnalysisBannerProps> = ({
  document,
  plan,
  onPlacementChange,
  onOpenPerfectBindingGuide,
}) => {
  const isPadded = plan.blanksAdded > 0;
  const isThick = plan.totalPaddedPages > 60;

  return (
    <div className="bg-[#FFFFFF] rounded-[6px] border border-[#E9E9E7] p-4 text-[#37352F] space-y-3.5">
      {/* Top Document Header & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-8 h-8 rounded-[4px] bg-[#F7F6F3] border border-[#E9E9E7] flex items-center justify-center text-[#787774] shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-[15px] text-[#37352F]">
                {document.name}
              </h2>
              <span className="text-[11px] font-mono uppercase px-1.5 py-0.5 rounded-[3px] bg-[#F7F6F3] text-[#787774] border border-[#E9E9E7]">
                {document.fileType.toUpperCase()} • {formatBytes(document.sizeBytes)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#787774] mt-0.5">
              <span>Original: <strong className="text-[#37352F] font-medium">{plan.totalOriginalPages} pages</strong></span>
              <span className="text-[#E9E9E7]">|</span>
              <span>Imposed booklet: <strong className="text-[#37352F] font-medium">{plan.totalPaddedPages} pages</strong></span>
              <span className="text-[#E9E9E7]">|</span>
              <span>Physical sheets: <strong className="text-[#37352F] font-medium">{plan.totalPhysicalSheets} (double-sided)</strong></span>
            </div>
          </div>
        </div>

        {/* 4-Page Multiple Status Badge */}
        <div className="flex items-center gap-2 shrink-0">
          {isPadded ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[#F7F6F3] border border-[#E9E9E7] text-[12px] text-[#787774]">
              <Info className="w-3.5 h-3.5 text-[#D9730D]" />
              <span>
                <strong className="text-[#37352F] font-medium">+{plan.blanksAdded} blank page{plan.blanksAdded > 1 ? 's' : ''} added</strong> to reach multiple of 4
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[#F7F6F3] border border-[#E9E9E7] text-[12px] text-[#787774]">
              <CheckCircle className="w-3.5 h-3.5 text-[#0F7B6C]" />
              <span className="text-[#0F7B6C] font-medium">Multiple of 4 (No blanks needed)</span>
            </div>
          )}
        </div>
      </div>

      {/* High Page Count Warning (>60 pages) with Perfect Binding Option */}
      {isThick && (
        <div className="p-3 bg-[#F7F6F3] border border-[#E9E9E7] rounded-[6px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px]">
          <div className="flex items-start sm:items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#D9730D] shrink-0 mt-0.5 sm:mt-0" />
            <p className="text-[#37352F]">
              <strong>Document has {plan.totalPaddedPages} pages.</strong> Saddle-stitching is not recommended above 60 pages due to spine bulge and creep.
            </p>
          </div>
          {onOpenPerfectBindingGuide && (
            <button
              type="button"
              id="btn-perfect-binding-guide"
              onClick={onOpenPerfectBindingGuide}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FFFFFF] border border-[#E9E9E7] hover:bg-[#F7F6F3] text-[#37352F] text-[12px] font-medium rounded-[4px] shrink-0 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#2383E2]" />
              <span>Perfect Binding Guide &amp; Spine Calc</span>
            </button>
          )}
        </div>
      )}

      {/* Blank page placement inline changer (if padded) */}
      {isPadded && (
        <div className="pt-2.5 border-t border-[#E9E9E7] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]">
          <div className="flex items-center gap-1.5 text-[#787774]">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Blank page position:</span>
          </div>

          <div className="flex flex-wrap gap-1">
            {(
              [
                { id: 'END', label: 'End of booklet' },
                { id: 'INSIDE_COVER', label: 'Inside front cover (Page 2)' },
                { id: 'INSIDE_BACK', label: 'Inside back cover' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                id={`btn-pad-pos-${opt.id}`}
                onClick={() => onPlacementChange(opt.id)}
                className={`px-2.5 py-1 rounded-[4px] font-medium transition-colors ${
                  plan.config.blankPagePlacement === opt.id
                    ? 'bg-[#37352F] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] text-[#787774] border border-[#E9E9E7] hover:text-[#37352F]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Additional Warnings */}
      {plan.warnings.length > 0 && (
        <div className="space-y-1.5 pt-1">
          {plan.warnings.map((warn, i) => (
            <div
              key={i}
              className="p-2.5 rounded-[4px] bg-[#F7F6F3] border border-[#E9E9E7] text-[12px] text-[#787774] flex items-start gap-2"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-[#D9730D] shrink-0 mt-0.5" />
              <span>{warn}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

