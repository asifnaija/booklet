import React, { useState, useRef } from 'react';
import { Upload, FileText, AlertCircle, Sparkles } from 'lucide-react';
import { SAMPLE_PRESETS } from '../utils/sampleDocs';

interface UploadZoneProps {
  onFileSelected: (file: File) => void;
  onLoadSample: (presetId: string) => void;
  isProcessing: boolean;
  processingProgress: number;
  processingStatus: string;
  errorMessage?: string | null;
  compact?: boolean;
}

export const UploadZone: React.FC<UploadZoneProps> = ({
  onFileSelected,
  onLoadSample,
  isProcessing,
  processingProgress,
  processingStatus,
  errorMessage,
  compact = false,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      validateAndUpload(file);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      validateAndUpload(file);
    }
  };

  const validateAndUpload = (file: File) => {
    const ext = file.name.toLowerCase().split('.').pop();
    if (ext !== 'pdf' && ext !== 'docx') {
      alert('Please upload a PDF (.pdf) or Word document (.docx).');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      alert('File exceeds the 50MB limit. Please upload a smaller file.');
      return;
    }
    onFileSelected(file);
  };

  if (compact) {
    return (
      <div className="space-y-3">
        <div
          id="compact-dropzone"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !isProcessing && fileInputRef.current?.click()}
          className={`cursor-pointer rounded-[8px] border transition-colors p-3.5 text-center ${
            isDragOver
              ? 'border-[#2383E2] bg-[#2383E2]/5'
              : 'border-dashed border-[#E9E9E7] hover:bg-[#F7F6F3] bg-[#FFFFFF]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={handleInputChange}
          />
          <div className="flex items-center justify-center gap-2 text-[13px] text-[#787774]">
            <Upload className="w-3.5 h-3.5" />
            <span>Replace document (PDF or DOCX)</span>
          </div>
        </div>

        {isProcessing && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[12px] text-[#787774]">
              <span>{processingStatus}</span>
              <span className="font-mono">{processingProgress}%</span>
            </div>
            <div className="w-full bg-[#E9E9E7] h-[2px] rounded-full overflow-hidden">
              <div
                className="bg-[#2383E2] h-[2px] transition-all duration-150"
                style={{ width: `${processingProgress}%` }}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full max-w-xl mx-auto py-10 px-4">
      {/* Title */}
      <div className="text-center mb-6">
        <h1 className="text-[28px] font-bold text-[#37352F] tracking-[-0.01em]">
          Booklet Maker
        </h1>
        <p className="mt-1.5 text-[15px] text-[#787774] leading-[1.6]">
          Impose any PDF or Word document into a print-ready 2-up booklet.
        </p>
      </div>

      {/* Main Dropzone Card */}
      <div
        id="dropzone-container"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !isProcessing && fileInputRef.current?.click()}
        className={`relative cursor-pointer rounded-[8px] transition-all duration-150 p-8 sm:p-10 text-center ${
          isDragOver
            ? 'border border-[#2383E2] bg-[#2383E2]/5'
            : 'border-[1.5px] border-dashed border-[#E9E9E7] hover:border-[#787774] bg-[#FFFFFF] hover:bg-[#F7F6F3]/50'
        } ${isProcessing ? 'pointer-events-none opacity-90' : ''}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
          onChange={handleInputChange}
          id="file-upload-input"
        />

        {isProcessing ? (
          <div className="py-4 flex flex-col items-center space-y-3">
            <div className="text-[14px] font-medium text-[#37352F]">
              {processingStatus}
            </div>
            <div className="w-full max-w-xs bg-[#E9E9E7] h-[2px] rounded-full overflow-hidden my-2">
              <div
                className="bg-[#2383E2] h-[2px] transition-all duration-150"
                style={{ width: `${processingProgress}%` }}
              />
            </div>
            <span className="text-[12px] text-[#787774]">{processingProgress}%</span>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className="w-10 h-10 rounded-[6px] bg-[#F7F6F3] border border-[#E9E9E7] flex items-center justify-center text-[#787774] mb-3">
              <Upload className="w-5 h-5" />
            </div>

            <p className="text-[15px] font-medium text-[#37352F] mb-1">
              Drop a PDF or DOCX here, or click to browse
            </p>
            <p className="text-[13px] text-[#787774] mb-4">
              Standard or custom page sizes up to 50MB
            </p>

            <button
              type="button"
              id="btn-browse-files"
              className="px-3.5 py-1.5 bg-[#2383E2] hover:bg-[#1b6dc2] text-white rounded-[6px] text-[13px] font-medium transition-colors"
            >
              Select document
            </button>
          </div>
        )}
      </div>

      {/* Error display (Notion callout error style) */}
      {errorMessage && (
        <div className="mt-4 p-3 rounded-[6px] bg-[#E03E3E]/5 border-l-4 border-[#E03E3E] text-[#37352F] text-[13px] flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-[#E03E3E] shrink-0 mt-0.5" />
          <div>
            <span className="font-medium block text-[#E03E3E]">This file couldn&apos;t be read.</span>
            <p className="text-[#787774] mt-0.5">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Sample presets list */}
      <div className="mt-8 pt-6 border-t border-[#E9E9E7]">
        <div className="flex items-center justify-between mb-3 text-[13px]">
          <span className="font-medium text-[#37352F]">
            Or test with a sample document:
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SAMPLE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              id={`preset-card-${preset.id}`}
              onClick={() => !isProcessing && onLoadSample(preset.id)}
              className="p-3 rounded-[6px] bg-[#FFFFFF] border border-[#E9E9E7] hover:bg-[#F7F6F3] transition-colors text-left flex items-start justify-between gap-2"
            >
              <div>
                <div className="text-[13px] font-medium text-[#37352F]">
                  {preset.title}
                </div>
                <div className="text-[12px] text-[#787774] mt-0.5 line-clamp-1">
                  {preset.description}
                </div>
              </div>
              <span className="text-[11px] text-[#787774] bg-[#F7F6F3] px-1.5 py-0.5 rounded-[4px] border border-[#E9E9E7] shrink-0">
                {preset.pageCount}p
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

