import React, { useState } from 'react';
import {
  X,
  BookOpen,
  AlertTriangle,
  Layers,
  Calculator,
  ArrowRight,
  Info,
  CheckCircle2,
} from 'lucide-react';

interface PerfectBindingGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  pageCount: number;
  currentGsm: number;
}

export const PerfectBindingGuideModal: React.FC<PerfectBindingGuideModalProps> = ({
  isOpen,
  onClose,
  pageCount,
  currentGsm,
}) => {
  const [gsm, setGsm] = useState<number>(currentGsm || 80);
  const [customPages, setCustomPages] = useState<number>(pageCount || 96);

  if (!isOpen) return null;

  // Caliper estimation based on gsm (standard uncoated offset paper: ~0.0013 mm per gsm sheet)
  // Each physical leaf is 2 pages.
  const sheetsCount = Math.ceil(customPages / 2);
  const pageCaliperMm = (gsm / 1000) * 1.3;
  const spineThicknessMm = Math.max(1, +(sheetsCount * pageCaliperMm).toFixed(2));
  const spineThicknessInches = +(spineThicknessMm / 25.4).toFixed(3);

  // Recommended inside gutter hinge margin (glue allowance)
  const glueHingeMarginMm = Math.max(6, +(spineThicknessMm * 0.4).toFixed(1));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#37352F]/40 backdrop-blur-xs">
      <div className="bg-[#FFFFFF] w-full max-w-2xl rounded-[8px] border border-[#E9E9E7] shadow-[0_4px_16px_rgba(0,0,0,0.08)] overflow-hidden flex flex-col max-h-[90vh] text-[#37352F]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E9E9E7] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-[#37352F]" />
            <div>
              <h3 className="font-semibold text-[15px] text-[#37352F]">
                Perfect Binding Guide ({customPages} Pages)
              </h3>
              <p className="text-[12px] text-[#787774]">
                Preparing thick documents (&gt;60 pages) for square spine glue binding
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-[4px] text-[#787774] hover:text-[#37352F] hover:bg-[#F7F6F3] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-[13px] leading-relaxed">
          {/* Why Saddle Stitch Fails at >60 pages */}
          <div className="p-3.5 bg-[#F7F6F3] border border-[#E9E9E7] rounded-[6px] space-y-2">
            <div className="flex items-center gap-2 text-[#37352F] font-medium text-[13px]">
              <AlertTriangle className="w-4 h-4 text-[#D9730D]" />
              <span>Why Saddle Stitching is not recommended for this page count:</span>
            </div>
            <p className="text-[#787774]">
              Saddle-stitching (stapling folded sheets together) causes substantial &quot;creep&quot; on documents over 60 pages. The booklet springs open, the spine bulges into a wedge shape, and center pages stick out past the outer cover. For {customPages} pages, <strong>Perfect Binding (Glued Spine)</strong> or <strong>Spiral Wire Binding</strong> produces a far cleaner, professional result.
            </p>
          </div>

          {/* Spine Thickness Calculator */}
          <div className="border border-[#E9E9E7] rounded-[6px] p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[13px] text-[#37352F] flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-[#787774]" />
                Spine Width Calculator
              </span>
              <span className="text-[11px] text-[#787774]">
                {sheetsCount} physical leaves
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-[#787774] mb-1">
                  Total Document Pages
                </label>
                <input
                  type="number"
                  min={12}
                  max={800}
                  step={4}
                  value={customPages}
                  onChange={(e) => setCustomPages(parseInt(e.target.value) || 64)}
                  className="w-full px-2.5 py-1.5 text-[13px] border border-[#E9E9E7] rounded-[4px] bg-[#FFFFFF] text-[#37352F] focus:outline-none focus:border-[#2383E2]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#787774] mb-1">
                  Interior Paper Weight (GSM)
                </label>
                <select
                  value={gsm}
                  onChange={(e) => setGsm(parseInt(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-[13px] border border-[#E9E9E7] rounded-[4px] bg-[#FFFFFF] text-[#37352F] focus:outline-none focus:border-[#2383E2]"
                >
                  <option value={70}>70 gsm (Lightweight book paper)</option>
                  <option value={80}>80 gsm (Standard copier / offset)</option>
                  <option value={100}>100 gsm (Heavy premium text)</option>
                  <option value={120}>120 gsm (Matte coated art text)</option>
                </select>
              </div>
            </div>

            {/* Calculated Results */}
            <div className="bg-[#F7F6F3] p-3 rounded-[4px] border border-[#E9E9E7] flex flex-wrap items-center justify-between gap-3 text-[12px]">
              <div>
                <span className="text-[#787774] block">Calculated Spine Width:</span>
                <span className="text-[16px] font-semibold text-[#37352F]">
                  {spineThicknessMm} mm <span className="text-[12px] font-normal text-[#787774]">({spineThicknessInches} in)</span>
                </span>
              </div>
              <div>
                <span className="text-[#787774] block">Glue Hinge Gutter Margin:</span>
                <span className="text-[14px] font-semibold text-[#2383E2]">
                  +{glueHingeMarginMm} mm inside margin
                </span>
              </div>
            </div>
          </div>

          {/* 3 Key Preparation Steps for Perfect Bound Books */}
          <div className="space-y-3">
            <span className="font-medium text-[13px] text-[#37352F] block">
              How to Prepare Your File for Perfect Binding:
            </span>

            <div className="space-y-2.5">
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#F7F6F3] border border-[#E9E9E7] text-[#37352F] flex items-center justify-center text-[11px] font-medium shrink-0 mt-0.5">
                  1
                </span>
                <div>
                  <span className="font-medium text-[#37352F]">Sequential Single-Page PDF for the Interior Block</span>
                  <p className="text-[12px] text-[#787774]">
                    Unlike saddle stitching, perfect binding interiors are printed sequentially (Page 1, 2, 3, 4...) rather than nested 2-up spreads. Export the interior as standard single pages.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#F7F6F3] border border-[#E9E9E7] text-[#37352F] flex items-center justify-center text-[11px] font-medium shrink-0 mt-0.5">
                  2
                </span>
                <div>
                  <span className="font-medium text-[#37352F]">Expand the Inside Gutter Margin</span>
                  <p className="text-[12px] text-[#787774]">
                    Because the book is glued along the spine, the inner 6mm to 10mm will not lie flat. Keep all text and important graphics at least {glueHingeMarginMm + 8}mm away from the inside edge.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#F7F6F3] border border-[#E9E9E7] text-[#37352F] flex items-center justify-center text-[11px] font-medium shrink-0 mt-0.5">
                  3
                </span>
                <div>
                  <span className="font-medium text-[#37352F]">Create a Separate Wrap-Around Cover Spread</span>
                  <p className="text-[12px] text-[#787774]">
                    The cover must be a single wide sheet comprising: [Back Cover] + [{spineThicknessMm}mm Spine] + [Front Cover], plus 3mm bleed on all outer edges.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#F7F6F3] border-t border-[#E9E9E7] flex items-center justify-between">
          <span className="text-[12px] text-[#787774]">
            Tip: You can still test fold simulation or signature imposition here.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 bg-[#37352F] text-[#FFFFFF] text-[13px] font-medium rounded-[4px] hover:bg-[#201F1D] transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
