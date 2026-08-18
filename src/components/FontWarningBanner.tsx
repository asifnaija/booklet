import React from 'react';
import { Type, AlertCircle, X, ExternalLink } from 'lucide-react';

interface FontWarningBannerProps {
  unembeddedFonts: string[];
  onDismiss: () => void;
}

export const FontWarningBanner: React.FC<FontWarningBannerProps> = ({
  unembeddedFonts,
  onDismiss,
}) => {
  return (
    <div className="bg-[#FFFFFF] border-l-4 border-l-[#EB5757] border border-[#E9E9E7] rounded-[6px] p-3.5 text-[#37352F] mb-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Type className="w-4 h-4 text-[#EB5757] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-[#37352F]">
                Fonts Not Fully Embedded
              </span>
              <span className="text-[11px] px-1.5 py-0.5 rounded-[3px] bg-[#EB5757]/10 text-[#EB5757] font-medium">
                Visual Risk
              </span>
            </div>
            <p className="text-[13px] text-[#787774] leading-relaxed">
              This document references fonts that may not be embedded inside the PDF (
              <span className="font-mono text-[12px] text-[#37352F]">
                {unembeddedFonts.slice(0, 3).join(', ')}
                {unembeddedFonts.length > 3 ? ` +${unembeddedFonts.length - 3} more` : ''}
              </span>
              ). When printed on another device, substitute fonts might alter line breaks and layout.
            </p>
            <p className="text-[12px] text-[#787774]">
              Recommendation: In your original editor (Word, InDesign, Pages), choose &quot;Embed all fonts&quot; or export as PDF/X-1a before imposing.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="text-[#787774] hover:text-[#37352F] p-1 rounded-[4px] hover:bg-[#F7F6F3] transition-colors"
          title="Dismiss font warning"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
