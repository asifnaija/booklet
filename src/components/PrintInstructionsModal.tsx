import React from 'react';
import {
  X,
  Printer,
  FileCheck,
  FoldHorizontal,
  CheckCircle2,
  AlertTriangle,
  Scissors,
  HelpCircle,
} from 'lucide-react';
import { ImpositionPlan } from '../types/booklet';
import { STANDARD_PAPERS } from '../utils/paperSizes';

interface PrintInstructionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: ImpositionPlan;
}

export const PrintInstructionsModal: React.FC<PrintInstructionsModalProps> = ({
  isOpen,
  onClose,
  plan,
}) => {
  if (!isOpen) return null;

  const isShortEdge = plan.config.duplexMode === 'SHORT_EDGE';
  const paper = STANDARD_PAPERS[plan.config.targetPaper];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#37352F]/40 backdrop-blur-xs">
      <div className="bg-[#FFFFFF] w-full max-w-2xl rounded-[8px] border border-[#E9E9E7] shadow-[0_4px_16px_rgba(0,0,0,0.08)] overflow-hidden flex flex-col max-h-[90vh] text-[#37352F]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E9E9E7] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Printer className="w-4 h-4 text-[#37352F]" />
            <div>
              <h3 className="font-semibold text-[15px] text-[#37352F]">
                Printing &amp; Folding Guide
              </h3>
              <p className="text-[12px] text-[#787774]">
                Settings tailored for your {plan.totalPhysicalSheets}-sheet booklet PDF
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

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-[13px] leading-relaxed">
          {/* Summary Box */}
          <div className="p-3.5 rounded-[6px] bg-[#F7F6F3] border border-[#E9E9E7] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[12px]">
            <div>
              <span className="font-medium text-[#37352F] block">
                Job Configuration
              </span>
              <span className="text-[#787774]">
                Total: <strong>{plan.totalPhysicalSheets} double-sided sheets</strong> ({plan.totalPaddedPages} booklet pages)
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-[#FFFFFF] text-[#37352F] font-medium px-2 py-1 rounded-[4px] border border-[#E9E9E7]">
                Paper: {paper ? paper.name : plan.config.targetPaper}
              </span>
              <span className="bg-[#37352F] text-[#FFFFFF] font-medium px-2 py-1 rounded-[4px]">
                {isShortEdge ? 'Flip Short Edge' : 'Flip Long Edge'}
              </span>
            </div>
          </div>

          {/* Steps */}
          <div className="space-y-4">
            {/* Step 1 */}
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-[#F7F6F3] border border-[#E9E9E7] text-[#37352F] flex items-center justify-center text-[11px] font-medium shrink-0 mt-0.5">
                1
              </div>
              <div className="space-y-0.5">
                <h4 className="font-medium text-[#37352F] text-[13px]">
                  Select Landscape Orientation in Printer Dialog
                </h4>
                <p className="text-[12px] text-[#787774]">
                  Choose <strong className="text-[#37352F]">{paper ? paper.name : 'Target Paper'}</strong> in <strong>Landscape</strong> orientation. The generated PDF sheets are already arranged 2-up in landscape format.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-[#F7F6F3] border border-[#E9E9E7] text-[#37352F] flex items-center justify-center text-[11px] font-medium shrink-0 mt-0.5">
                2
              </div>
              <div className="space-y-1">
                <h4 className="font-medium text-[#37352F] text-[13px]">
                  Enable Two-Sided (Duplex) Printing
                </h4>
                <p className="text-[12px] text-[#787774]">
                  In your printer properties or system dialog, check <strong>Double-Sided / Duplex</strong>.
                </p>
                <div className="p-2.5 rounded-[4px] bg-[#F7F6F3] border border-[#E9E9E7] text-[#37352F] text-[12px] flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#D9730D] shrink-0" />
                  <span>
                    Select: <strong>{isShortEdge ? 'Flip on Short Edge (Top-to-Bottom)' : 'Flip on Long Edge (Left-to-Right)'}</strong>. Choosing the wrong flip edge will print reverse sides upside down.
                  </span>
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-[#F7F6F3] border border-[#E9E9E7] text-[#37352F] flex items-center justify-center text-[11px] font-medium shrink-0 mt-0.5">
                3
              </div>
              <div className="space-y-0.5">
                <h4 className="font-medium text-[#37352F] text-[13px]">
                  Set Scaling to &quot;100%&quot; / &quot;Actual Size&quot;
                </h4>
                <p className="text-[12px] text-[#787774]">
                  Do <strong>NOT</strong> select &quot;Fit to Printable Area&quot; or &quot;Shrink to Fit&quot;. The imposition engine has already calculated exact printable margins and spine gutter distances.
                </p>
              </div>
            </div>

            {/* Step 4 */}
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-[#F7F6F3] border border-[#E9E9E7] text-[#37352F] flex items-center justify-center text-[11px] font-medium shrink-0 mt-0.5">
                4
              </div>
              <div className="space-y-0.5">
                <h4 className="font-medium text-[#37352F] text-[13px]">
                  Stack, Fold in Half &amp; Staple
                </h4>
                <p className="text-[12px] text-[#787774]">
                  Keep all {plan.totalPhysicalSheets} printed sheets in the exact order output by the printer. Sheet 1 will be the outer cover. Fold the stack down the center spine and staple 2 times along the fold line.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#F7F6F3] border-t border-[#E9E9E7] flex items-center justify-end">
          <button
            type="button"
            id="btn-close-print-guide"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-[4px] bg-[#37352F] hover:bg-[#201F1D] text-[#FFFFFF] text-[13px] font-medium transition-colors"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};

