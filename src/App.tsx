import React, { useState, useEffect } from 'react';
import {
  Layers,
  FoldHorizontal,
  FileText,
  Download,
  Printer,
  ChevronLeft,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Sliders,
  Maximize2,
} from 'lucide-react';
import {
  LoadedDocument,
  ImpositionConfig,
  ImpositionPlan,
  BlankPagePlacement,
} from './types/booklet';
import { analyzePdfDocument } from './utils/pdfProcessor';
import { convertDocxToPdf } from './utils/docxConverter';
import { generateSamplePdf, SAMPLE_PRESETS } from './utils/sampleDocs';
import { calculateImpositionPlan } from './utils/impositionEngine';

import { Navbar } from './components/Navbar';
import { UploadZone } from './components/UploadZone';
import { PageAnalysisBanner } from './components/PageAnalysisBanner';
import { ConfigurationPanel } from './components/ConfigurationPanel';
import { ImposedSheetViewer } from './components/ImposedSheetViewer';
import { BookletFoldSimulator } from './components/BookletFoldSimulator';
import { OriginalDocViewer } from './components/OriginalDocViewer';
import { ExportSection } from './components/ExportSection';
import { PrintInstructionsModal } from './components/PrintInstructionsModal';
import { PerfectBindingGuideModal } from './components/PerfectBindingGuideModal';
import { FontWarningBanner } from './components/FontWarningBanner';

const DEFAULT_CONFIG: ImpositionConfig = {
  targetPaper: 'US_LETTER',
  customWidthMm: 215.9,
  customHeightMm: 279.4,
  isLandscape: false,
  bindingType: 'SADDLE_STITCH',
  pagesPerSignature: 0,
  duplexMode: 'SHORT_EDGE',
  fitMode: 'FIT_PROPORTIONAL',
  blankPagePlacement: 'END',
  customBlankAfterPage: 1,
  gutterMarginMm: 8,
  outerMarginMm: 6,
  enableCreep: true,
  paperWeightGsm: 80,
  enableBleed: false,
  bleedMm: 3,
  showCropMarks: true,
  showSpineFoldLine: true,
  showPageNumbersOnSheet: false,
  manualScalePercent: 100,
};

export default function App() {
  const [document, setDocument] = useState<LoadedDocument | null>(null);
  const [config, setConfig] = useState<ImpositionConfig>(DEFAULT_CONFIG);
  const [plan, setPlan] = useState<ImpositionPlan | null>(null);

  const [activePreviewTab, setActivePreviewTab] = useState<'IMPOSED' | 'SIMULATOR' | 'ORIGINAL' | 'EXPORT'>('IMPOSED');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isPrintGuideOpen, setIsPrintGuideOpen] = useState(false);
  const [isPerfectBindingGuideOpen, setIsPerfectBindingGuideOpen] = useState(false);
  const [isFontWarningDismissed, setIsFontWarningDismissed] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [processingStatus, setProcessingStatus] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Recalculate imposition plan whenever document or configuration changes
  useEffect(() => {
    if (!document) {
      setPlan(null);
      return;
    }
    const newPlan = calculateImpositionPlan(document.originalPageCount, config);
    setPlan(newPlan);
  }, [document, config]);

  // Handle uploaded file (PDF or Word DOCX)
  const handleFileSelected = async (file: File) => {
    setIsProcessing(true);
    setErrorMessage(null);
    setProcessingProgress(10);
    setProcessingStatus(`Loading ${file.name}...`);

    try {
      let pdfBytes: Uint8Array;
      const fileName = file.name;

      if (file.name.toLowerCase().endsWith('.docx')) {
        setProcessingProgress(30);
        setProcessingStatus('Converting Word DOCX to PDF format...');
        const arrayBuffer = await file.arrayBuffer();
        const docxRes = await convertDocxToPdf(arrayBuffer, file.name);
        pdfBytes = docxRes.pdfBytes;
      } else {
        const arrayBuffer = await file.arrayBuffer();
        pdfBytes = new Uint8Array(arrayBuffer);
      }

      setProcessingProgress(65);
      setProcessingStatus('Analyzing document pages & font metrics...');
      const analysis = await analyzePdfDocument(pdfBytes);

      if (analysis.pageCount === 0) {
        throw new Error(analysis.warnings[0] || 'PDF has 0 pages or could not be loaded.');
      }

      const paddedCount = Math.ceil(analysis.pageCount / 4) * 4;
      const loadedDoc: LoadedDocument = {
        name: fileName,
        fileType: file.name.toLowerCase().endsWith('.docx') ? 'docx' : 'pdf',
        sizeBytes: file.size,
        originalPageCount: analysis.pageCount,
        paddedPageCount: paddedCount,
        pagesAdded: paddedCount - analysis.pageCount,
        pages: analysis.pages,
        pdfBytes,
        fontsEmbedded: analysis.fontsEmbedded,
        unembeddedFonts: analysis.unembeddedFonts,
      };

      setDocument(loadedDoc);
      setIsFontWarningDismissed(false);
      setActivePreviewTab('IMPOSED');
    } catch (err: unknown) {
      console.error('File parsing error:', err);
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Failed to process document. Please make sure the PDF is not password protected.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle loading one of the sample PDF presets
  const handleLoadSample = async (presetId = 'zine-8p') => {
    setIsProcessing(true);
    setErrorMessage(null);
    setProcessingProgress(15);
    setProcessingStatus('Generating sample document...');

    try {
      const { pdfBytes, name } = await generateSamplePdf(presetId);
      setProcessingProgress(60);
      setProcessingStatus('Analyzing document structure...');

      const analysis = await analyzePdfDocument(pdfBytes);

      const paddedCount = Math.ceil(analysis.pageCount / 4) * 4;
      const loadedDoc: LoadedDocument = {
        name: `${name}.pdf`,
        fileType: 'pdf',
        sizeBytes: pdfBytes.byteLength,
        originalPageCount: analysis.pageCount,
        paddedPageCount: paddedCount,
        pagesAdded: paddedCount - analysis.pageCount,
        pages: analysis.pages,
        pdfBytes,
        fontsEmbedded: analysis.fontsEmbedded,
        unembeddedFonts: analysis.unembeddedFonts,
      };

      setDocument(loadedDoc);
      setIsFontWarningDismissed(false);
      setActivePreviewTab('IMPOSED');
    } catch (err: unknown) {
      console.error('Sample load error:', err);
      setErrorMessage('Failed to generate sample preset.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setDocument(null);
    setErrorMessage(null);
    setIsFontWarningDismissed(false);
    setConfig(DEFAULT_CONFIG);
  };

  const handlePlacementChange = (placement: BlankPagePlacement) => {
    setConfig((prev) => ({ ...prev, blankPagePlacement: placement }));
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] flex flex-col font-sans text-[#37352F] selection:bg-[#2383E2]/20 selection:text-[#37352F]">
      {/* Notion-style Top Navbar */}
      <Navbar
        onLoadSample={handleLoadSample}
        onReset={handleReset}
        hasDocument={!!document}
        onOpenPrintGuide={() => setIsPrintGuideOpen(true)}
        isLoadingSample={isProcessing}
      />

      {/* Main Content Area - Expansive Full-Width Layout */}
      <main className="flex-1 w-full max-w-[1680px] mx-auto px-3 sm:px-6 lg:px-8 py-5">
        {!document ? (
          /* Step 1: Upload Zone */
          <div className="max-w-4xl mx-auto py-4">
            <UploadZone
              onFileSelected={handleFileSelected}
              onLoadSample={handleLoadSample}
              isProcessing={isProcessing}
              processingProgress={processingProgress}
              processingStatus={processingStatus}
              errorMessage={errorMessage}
            />
          </div>
        ) : (
          /* Step 2: Workspace with Docked Controls Sidebar and Spacious Preview Stage */
          <div className="space-y-4">
            {/* Font Warning Banner (if unembedded fonts detected) */}
            {document.fontsEmbedded === false &&
              document.unembeddedFonts &&
              document.unembeddedFonts.length > 0 &&
              !isFontWarningDismissed && (
                <FontWarningBanner
                  unembeddedFonts={document.unembeddedFonts}
                  onDismiss={() => setIsFontWarningDismissed(true)}
                />
              )}

            {/* Document Analysis Banner */}
            {plan && (
              <PageAnalysisBanner
                document={document}
                plan={plan}
                onPlacementChange={handlePlacementChange}
                onOpenPerfectBindingGuide={() => setIsPerfectBindingGuideOpen(true)}
              />
            )}

            {/* Main Stage: Controls Sidebar + Large Canvas Preview */}
            <div className="flex flex-col lg:flex-row items-start gap-5">
              {/* Controls Sidebar (Collapsible for maximum preview space) */}
              {!isSidebarCollapsed ? (
                <aside className="w-full lg:w-[320px] xl:w-[340px] shrink-0 lg:sticky lg:top-4 space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[12px] font-bold uppercase tracking-wider text-[#787774]">
                      Imposition Controls
                    </span>
                    <button
                      type="button"
                      id="btn-collapse-sidebar"
                      onClick={() => setIsSidebarCollapsed(true)}
                      className="hidden lg:flex items-center gap-1 text-[11px] text-[#787774] hover:text-[#37352F] px-2 py-1 rounded-[4px] hover:bg-[#F7F6F3] transition-colors cursor-pointer"
                      title="Collapse sidebar to enlarge preview container"
                    >
                      <PanelLeftClose className="w-3.5 h-3.5" />
                      <span>Hide Sidebar</span>
                    </button>
                  </div>

                  {plan && (
                    <ConfigurationPanel
                      config={config}
                      onChange={setConfig}
                      totalPages={plan.totalPaddedPages}
                      maxCreepMm={plan.maxCreepMm}
                    />
                  )}
                </aside>
              ) : (
                /* Collapsed Sidebar Strip Trigger */
                <aside className="hidden lg:flex flex-col items-center py-3 px-2 bg-[#F7F6F3] border border-[#E9E9E7] rounded-[8px] sticky top-4 shrink-0 shadow-xs">
                  <button
                    type="button"
                    id="btn-expand-sidebar"
                    onClick={() => setIsSidebarCollapsed(false)}
                    className="p-2 rounded-[6px] hover:bg-[#FFFFFF] text-[#37352F] border border-transparent hover:border-[#E9E9E7] transition-all flex flex-col items-center gap-1.5 cursor-pointer"
                    title="Expand Imposition Controls Sidebar"
                  >
                    <PanelLeftOpen className="w-4 h-4 text-[#2383E2]" />
                    <span className="text-[10px] font-medium [writing-mode:vertical-rl] text-[#787774] py-1">
                      Controls
                    </span>
                  </button>
                </aside>
              )}

              {/* Main Document Preview & Interactive Stage */}
              <section className="flex-1 min-w-0 w-full space-y-4">
                {/* Preview Navigation Tabs & Quick Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E9E9E7] pb-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      id="tab-btn-imposed"
                      onClick={() => setActivePreviewTab('IMPOSED')}
                      className={`px-3 py-1.5 rounded-[4px] text-[13px] font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                        activePreviewTab === 'IMPOSED'
                          ? 'bg-[#37352F] text-[#FFFFFF] shadow-xs'
                          : 'text-[#787774] hover:bg-[#F7F6F3] hover:text-[#37352F]'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Imposed 2-Up Sheets</span>
                    </button>

                    <button
                      type="button"
                      id="tab-btn-simulator"
                      onClick={() => setActivePreviewTab('SIMULATOR')}
                      className={`px-3 py-1.5 rounded-[4px] text-[13px] font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                        activePreviewTab === 'SIMULATOR'
                          ? 'bg-[#37352F] text-[#FFFFFF] shadow-xs'
                          : 'text-[#787774] hover:bg-[#F7F6F3] hover:text-[#37352F]'
                      }`}
                    >
                      <FoldHorizontal className="w-3.5 h-3.5" />
                      <span>Fold Simulator &amp; 3D Reader</span>
                    </button>

                    <button
                      type="button"
                      id="tab-btn-original"
                      onClick={() => setActivePreviewTab('ORIGINAL')}
                      className={`hidden sm:flex px-3 py-1.5 rounded-[4px] text-[13px] font-medium transition-colors items-center gap-1.5 cursor-pointer ${
                        activePreviewTab === 'ORIGINAL'
                          ? 'bg-[#37352F] text-[#FFFFFF] shadow-xs'
                          : 'text-[#787774] hover:bg-[#F7F6F3] hover:text-[#37352F]'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Original Pages</span>
                    </button>

                    <button
                      type="button"
                      id="tab-btn-export"
                      onClick={() => setActivePreviewTab('EXPORT')}
                      className={`px-3 py-1.5 rounded-[4px] text-[13px] font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                        activePreviewTab === 'EXPORT'
                          ? 'bg-[#37352F] text-[#FFFFFF] shadow-xs'
                          : 'text-[#787774] hover:bg-[#F7F6F3] hover:text-[#37352F]'
                      }`}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export PDF</span>
                    </button>
                  </div>

                  {/* Right Header Stats & Sidebar Toggle */}
                  <div className="flex items-center gap-2.5">
                    {isSidebarCollapsed && (
                      <button
                        type="button"
                        onClick={() => setIsSidebarCollapsed(false)}
                        className="hidden lg:flex items-center gap-1.5 text-[12px] font-medium text-[#2383E2] bg-[#2383E2]/10 hover:bg-[#2383E2]/15 px-2.5 py-1 rounded-[4px] border border-[#2383E2]/20 transition-colors cursor-pointer"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                        <span>Show Controls</span>
                      </button>
                    )}

                    <span className="text-[12px] text-[#787774] font-mono hidden md:inline">
                      {plan ? `${plan.totalPhysicalSheets} Sheet${plan.totalPhysicalSheets > 1 ? 's' : ''} • ${plan.totalPaddedPages}p` : ''}
                    </span>
                  </div>
                </div>

                {/* Tab Views */}
                {activePreviewTab === 'IMPOSED' && plan && (
                  <div className="space-y-4">
                    <ImposedSheetViewer
                      plan={plan}
                      document={document}
                      onOpenPrintGuide={() => setIsPrintGuideOpen(true)}
                    />
                    <ExportSection
                      document={document}
                      plan={plan}
                      onOpenPrintGuide={() => setIsPrintGuideOpen(true)}
                    />
                  </div>
                )}

                {activePreviewTab === 'SIMULATOR' && plan && (
                  <div className="space-y-4">
                    <BookletFoldSimulator plan={plan} document={document} />
                    <ExportSection
                      document={document}
                      plan={plan}
                      onOpenPrintGuide={() => setIsPrintGuideOpen(true)}
                    />
                  </div>
                )}

                {activePreviewTab === 'ORIGINAL' && (
                  <div className="space-y-4">
                    <OriginalDocViewer document={document} />
                    {plan && (
                      <ExportSection
                        document={document}
                        plan={plan}
                        onOpenPrintGuide={() => setIsPrintGuideOpen(true)}
                      />
                    )}
                  </div>
                )}

                {activePreviewTab === 'EXPORT' && plan && (
                  <div className="space-y-4">
                    <ExportSection
                      document={document}
                      plan={plan}
                      onOpenPrintGuide={() => setIsPrintGuideOpen(true)}
                    />
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </main>

      {/* Print Instructions Modal */}
      {plan && (
        <PrintInstructionsModal
          isOpen={isPrintGuideOpen}
          onClose={() => setIsPrintGuideOpen(false)}
          plan={plan}
        />
      )}

      {/* Perfect Binding Guide & Spine Calculator Modal */}
      {plan && (
        <PerfectBindingGuideModal
          isOpen={isPerfectBindingGuideOpen}
          onClose={() => setIsPerfectBindingGuideOpen(false)}
          pageCount={plan.totalPaddedPages}
          currentGsm={config.paperWeightGsm}
        />
      )}
    </div>
  );
}
