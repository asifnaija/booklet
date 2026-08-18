import React, { useState } from 'react';
import {
  ChevronRight,
  ChevronDown,
  Info,
  SlidersHorizontal,
  FileText,
  FoldHorizontal,
  Scissors,
  Check,
  Printer,
  Sparkles,
  Settings2,
} from 'lucide-react';
import {
  ImpositionConfig,
  PaperFormat,
  DuplexMode,
  FitMode,
  BindingType,
  BlankPagePlacement,
} from '../types/booklet';
import { STANDARD_PAPERS, STANDARD_PAPER_WEIGHTS } from '../utils/paperSizes';

interface ConfigurationPanelProps {
  config: ImpositionConfig;
  onChange: (newConfig: ImpositionConfig) => void;
  totalPages: number;
  maxCreepMm: number;
  spineWidthMm?: number;
  blanksAdded?: number;
  onOpenPerfectBindingGuide?: () => void;
  onOpenPrintGuide?: () => void;
}

export const ConfigurationPanel: React.FC<ConfigurationPanelProps> = ({
  config,
  onChange,
  totalPages,
  maxCreepMm,
  spineWidthMm = 0,
  blanksAdded = 0,
  onOpenPerfectBindingGuide,
  onOpenPrintGuide,
}) => {
  const [openPaper, setOpenPaper] = useState(true);
  const [openMargins, setOpenMargins] = useState(true);
  const [openPadding, setOpenPadding] = useState(true);
  const [openAdvanced, setOpenAdvanced] = useState(false);

  const update = (partial: Partial<ImpositionConfig>) => {
    onChange({ ...config, ...partial });
  };

  return (
    <aside className="w-full space-y-3.5 text-[#37352F]">
      {/* Sidebar Section Title */}
      <div className="flex items-center justify-between px-1 pb-1">
        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#37352F]">
          <SlidersHorizontal className="w-4 h-4 text-[#787774]" />
          <span>Imposition Controls</span>
        </div>
        {onOpenPrintGuide && (
          <button
            type="button"
            onClick={onOpenPrintGuide}
            className="text-[12px] text-[#2383E2] hover:underline inline-flex items-center gap-1"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Guide</span>
          </button>
        )}
      </div>

      {/* 1. Paper & Sheet Layout */}
      <div className="border border-[#E9E9E7] rounded-[8px] bg-[#FFFFFF] overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
        <button
          type="button"
          onClick={() => setOpenPaper(!openPaper)}
          className="w-full px-3.5 py-2.5 bg-[#FFFFFF] hover:bg-[#F7F6F3] flex items-center justify-between text-left transition-colors"
        >
          <div className="flex items-center gap-2">
            {openPaper ? (
              <ChevronDown className="w-4 h-4 text-[#787774]" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[#787774]" />
            )}
            <span className="text-[13px] font-semibold text-[#37352F]">
              Paper &amp; Sheet Format
            </span>
          </div>
          <span className="text-[11px] font-mono text-[#787774] truncate max-w-[120px]">
            {STANDARD_PAPERS[config.targetPaper]?.name || config.targetPaper}
          </span>
        </button>

        {openPaper && (
          <div className="p-3.5 pt-1 space-y-3.5 border-t border-[#E9E9E7] bg-[#FFFFFF]">
            {/* Paper Size */}
            <div>
              <label htmlFor="select-paper-format" className="block text-[12px] font-medium text-[#787774] mb-1">
                Target Sheet Size
              </label>
              <select
                id="select-paper-format"
                value={config.targetPaper}
                onChange={(e) => update({ targetPaper: e.target.value as PaperFormat })}
                className="w-full bg-[#FFFFFF] border border-[#E9E9E7] rounded-[6px] px-2.5 py-1.5 text-[13px] text-[#37352F] focus:border-[#2383E2] focus:ring-0 transition-colors"
              >
                {(Object.keys(STANDARD_PAPERS) as PaperFormat[]).map((format) => (
                  <option key={format} value={format}>
                    {STANDARD_PAPERS[format].name} ({STANDARD_PAPERS[format].widthMm} × {STANDARD_PAPERS[format].heightMm} mm)
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-[#787774] mt-1">
                Landscape 2-up sheet (folds in half to form booklet).
              </p>
            </div>

            {/* Duplex Flip Edge */}
            <div>
              <label className="block text-[12px] font-medium text-[#787774] mb-1">
                Duplex Flip Orientation
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  id="btn-duplex-short-edge"
                  onClick={() => update({ duplexMode: 'SHORT_EDGE' })}
                  className={`px-2.5 py-2 rounded-[6px] border text-left transition-colors ${
                    config.duplexMode === 'SHORT_EDGE'
                      ? 'border-[#2383E2] bg-[#2383E2]/5 text-[#37352F]'
                      : 'border-[#E9E9E7] hover:bg-[#F7F6F3] text-[#787774]'
                  }`}
                >
                  <div className="text-[12px] font-medium text-[#37352F] flex items-center justify-between">
                    <span>Short edge</span>
                    {config.duplexMode === 'SHORT_EDGE' && <Check className="w-3.5 h-3.5 text-[#2383E2]" />}
                  </div>
                  <div className="text-[10px] text-[#787774] mt-0.5">
                    Standard for booklet
                  </div>
                </button>

                <button
                  type="button"
                  id="btn-duplex-long-edge"
                  onClick={() => update({ duplexMode: 'LONG_EDGE' })}
                  className={`px-2.5 py-2 rounded-[6px] border text-left transition-colors ${
                    config.duplexMode === 'LONG_EDGE'
                      ? 'border-[#2383E2] bg-[#2383E2]/5 text-[#37352F]'
                      : 'border-[#E9E9E7] hover:bg-[#F7F6F3] text-[#787774]'
                  }`}
                >
                  <div className="text-[12px] font-medium text-[#37352F] flex items-center justify-between">
                    <span>Long edge</span>
                    {config.duplexMode === 'LONG_EDGE' && <Check className="w-3.5 h-3.5 text-[#2383E2]" />}
                  </div>
                  <div className="text-[10px] text-[#787774] mt-0.5">
                    Back side flipped 180°
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 2. Binding Margins & Spacing */}
      <div className="border border-[#E9E9E7] rounded-[8px] bg-[#FFFFFF] overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
        <button
          type="button"
          onClick={() => setOpenMargins(!openMargins)}
          className="w-full px-3.5 py-2.5 bg-[#FFFFFF] hover:bg-[#F7F6F3] flex items-center justify-between text-left transition-colors"
        >
          <div className="flex items-center gap-2">
            {openMargins ? (
              <ChevronDown className="w-4 h-4 text-[#787774]" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[#787774]" />
            )}
            <span className="text-[13px] font-semibold text-[#37352F]">
              Gutter &amp; Edge Margins
            </span>
          </div>
          <span className="text-[11px] font-mono text-[#787774]">
            Gutter: {config.gutterMarginMm}mm
          </span>
        </button>

        {openMargins && (
          <div className="p-3.5 pt-1 space-y-3.5 border-t border-[#E9E9E7] bg-[#FFFFFF]">
            {/* Spine Gutter */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[12px] font-medium text-[#787774]">
                  Spine Gutter Margin
                </label>
                <span className="text-[11px] text-[#37352F] font-mono font-medium">
                  {config.gutterMarginMm} mm
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="20"
                step="1"
                value={config.gutterMarginMm}
                onChange={(e) => update({ gutterMarginMm: Number(e.target.value) })}
                className="w-full accent-[#2383E2] cursor-pointer h-1.5 bg-[#E9E9E7] rounded-lg"
              />
              <p className="text-[11px] text-[#787774] mt-1">
                Center fold gap to protect text from staples.
              </p>
            </div>

            {/* Outer Margin */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[12px] font-medium text-[#787774]">
                  Outer Edge Margin
                </label>
                <span className="text-[11px] text-[#37352F] font-mono font-medium">
                  {config.outerMarginMm} mm
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="25"
                step="1"
                value={config.outerMarginMm}
                onChange={(e) => update({ outerMarginMm: Number(e.target.value) })}
                className="w-full accent-[#2383E2] cursor-pointer h-1.5 bg-[#E9E9E7] rounded-lg"
              />
              <p className="text-[11px] text-[#787774] mt-1">
                Safety margin from edge for trimming &amp; handling.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 3. Blank Page Placement (if blanks added) */}
      {blanksAdded > 0 && (
        <div className="border border-[#E9E9E7] rounded-[8px] bg-[#FFFFFF] overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
          <button
            type="button"
            onClick={() => setOpenPadding(!openPadding)}
            className="w-full px-3.5 py-2.5 bg-[#FFFFFF] hover:bg-[#F7F6F3] flex items-center justify-between text-left transition-colors"
          >
            <div className="flex items-center gap-2">
              {openPadding ? (
                <ChevronDown className="w-4 h-4 text-[#787774]" />
              ) : (
                <ChevronRight className="w-4 h-4 text-[#787774]" />
              )}
              <span className="text-[13px] font-semibold text-[#37352F]">
                Blank Page Placement
              </span>
            </div>
            <span className="text-[11px] font-mono text-[#D9730D]">
              +{blanksAdded} blank{blanksAdded > 1 ? 's' : ''}
            </span>
          </button>

          {openPadding && (
            <div className="p-3.5 pt-1 space-y-2 border-t border-[#E9E9E7] bg-[#FFFFFF]">
              <label className="block text-[11px] text-[#787774]">
                Where to insert blank padding to reach a multiple of 4:
              </label>
              <div className="space-y-1.5">
                {[
                  { id: 'END', label: 'End of booklet' },
                  { id: 'INSIDE_COVER', label: 'Inside front cover (Page 2)' },
                  { id: 'INSIDE_BACK', label: 'Inside back cover' },
                ].map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => update({ blankPagePlacement: pos.id as BlankPagePlacement })}
                    className={`w-full text-left px-2.5 py-1.5 rounded-[4px] text-[12px] flex items-center justify-between transition-colors ${
                      config.blankPagePlacement === pos.id
                        ? 'bg-[#37352F] text-[#FFFFFF] font-medium'
                        : 'bg-[#F7F6F3] hover:bg-[#E9E9E7] text-[#37352F]'
                    }`}
                  >
                    <span>{pos.label}</span>
                    {config.blankPagePlacement === pos.id && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. Advanced: Creep, Marks & Signatures */}
      <div className="border border-[#E9E9E7] rounded-[8px] bg-[#FFFFFF] overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
        <button
          type="button"
          id="btn-toggle-advanced-settings"
          onClick={() => setOpenAdvanced(!openAdvanced)}
          className="w-full px-3.5 py-2.5 bg-[#FFFFFF] hover:bg-[#F7F6F3] flex items-center justify-between text-left transition-colors"
        >
          <div className="flex items-center gap-2">
            {openAdvanced ? (
              <ChevronDown className="w-4 h-4 text-[#787774]" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[#787774]" />
            )}
            <span className="text-[13px] font-semibold text-[#37352F]">
              Advanced Settings
            </span>
          </div>
          <span className="text-[11px] text-[#787774]">
            Creep, marks, spine
          </span>
        </button>

        {openAdvanced && (
          <div className="p-3.5 pt-1 space-y-3.5 border-t border-[#E9E9E7] bg-[#FFFFFF]">
            {/* Creep Compensation */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-[12px] font-medium text-[#37352F] cursor-pointer">
                  <input
                    type="checkbox"
                    id="checkbox-enable-creep"
                    checked={config.enableCreep}
                    onChange={(e) => update({ enableCreep: e.target.checked })}
                    className="rounded-[3px] text-[#2383E2] focus:ring-0 w-3.5 h-3.5"
                  />
                  <span>Creep Compensation</span>
                </label>
                {config.enableCreep && (
                  <span className="text-[11px] text-[#787774] font-mono">
                    max {maxCreepMm} mm
                  </span>
                )}
              </div>

              {config.enableCreep && (
                <div className="pl-5.5 pt-0.5">
                  <label className="block text-[11px] text-[#787774] mb-1">
                    Paper stock thickness
                  </label>
                  <select
                    value={config.paperWeightGsm}
                    onChange={(e) => update({ paperWeightGsm: Number(e.target.value) })}
                    className="w-full bg-[#FFFFFF] border border-[#E9E9E7] rounded-[6px] px-2 py-1 text-[12px] text-[#37352F]"
                  >
                    {STANDARD_PAPER_WEIGHTS.map((pw) => (
                      <option key={pw.weightGsm} value={pw.weightGsm}>
                        {pw.name} ({pw.thicknessMm} mm/sheet)
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Print Marks */}
            <div className="pt-2.5 border-t border-[#E9E9E7] space-y-1.5">
              <span className="block text-[12px] font-medium text-[#787774] mb-1">
                Print &amp; Crop Marks
              </span>
              <label className="flex items-center gap-2 text-[12px] text-[#37352F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showCropMarks}
                  onChange={(e) => update({ showCropMarks: e.target.checked })}
                  className="rounded-[3px] text-[#2383E2] focus:ring-0 w-3.5 h-3.5"
                />
                <span>Corner crop marks</span>
              </label>

              <label className="flex items-center gap-2 text-[12px] text-[#37352F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showSpineFoldLine}
                  onChange={(e) => update({ showSpineFoldLine: e.target.checked })}
                  className="rounded-[3px] text-[#2383E2] focus:ring-0 w-3.5 h-3.5"
                />
                <span>Spine fold marks</span>
              </label>

              <label className="flex items-center gap-2 text-[12px] text-[#37352F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showPageNumbersOnSheet}
                  onChange={(e) => update({ showPageNumbersOnSheet: e.target.checked })}
                  className="rounded-[3px] text-[#2383E2] focus:ring-0 w-3.5 h-3.5"
                />
                <span>Sheet verification footer labels</span>
              </label>
            </div>

            {/* Signatures & Perfect Binding */}
            <div className="pt-2.5 border-t border-[#E9E9E7] space-y-2">
              <span className="block text-[12px] font-medium text-[#787774]">
                Bookbinding Method
              </span>
              <select
                value={config.bindingType}
                onChange={(e) => update({ bindingType: e.target.value as BindingType })}
                className="w-full bg-[#FFFFFF] border border-[#E9E9E7] rounded-[6px] px-2 py-1.5 text-[12px] text-[#37352F]"
              >
                <option value="SADDLE_STITCH">Saddle stitch (Single booklet)</option>
                <option value="MULTI_SIGNATURE">Multi-signature sections (Sewn book)</option>
              </select>

              {onOpenPerfectBindingGuide && (
                <button
                  type="button"
                  onClick={onOpenPerfectBindingGuide}
                  className="w-full text-left p-2 rounded-[4px] bg-[#F7F6F3] hover:bg-[#E9E9E7]/60 border border-[#E9E9E7] text-[11px] text-[#37352F] flex items-center justify-between transition-colors"
                >
                  <span>Spine thickness &amp; binding guide</span>
                  <span className="text-[#787774]">~{spineWidthMm}mm</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};


