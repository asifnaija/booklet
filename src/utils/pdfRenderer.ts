import * as pdfjsLib from 'pdfjs-dist';

// Import worker directly via Vite asset URL
// @ts-ignore
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

// Configure pdfjs worker safely
if (typeof window !== 'undefined') {
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      pdfjsWorker ||
      `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version || '4.10.38'}/pdf.worker.min.mjs`;
  } catch {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version || '4.10.38'}/pdf.worker.min.mjs`;
  }
}

const docCache = new WeakMap<Uint8Array, any>();

/**
 * Loads and caches a PDF document instance for fast multi-page rendering.
 */
export async function loadPdfJsDoc(pdfBytes: Uint8Array): Promise<any> {
  if (docCache.has(pdfBytes)) {
    return docCache.get(pdfBytes);
  }

  // Create clean cloned buffer to prevent detached ArrayBuffer issues with workers
  const bufferCopy = new Uint8Array(pdfBytes).buffer;

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(bufferCopy),
    cMapUrl: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/standard_fonts/',
  });

  const doc = await loadingTask.promise;
  docCache.set(pdfBytes, doc);
  return doc;
}

/**
 * Renders a specific page of a PDF onto an HTML Canvas element.
 * Handles render cancellation, high-DPI sharpness, and real vector text rendering.
 */
export async function renderPdfPageToCanvas(
  pdfDoc: any,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  targetWidth = 600
): Promise<{ width: number; height: number; aspectRatio: number }> {
  if (!pdfDoc || !canvas || pageNumber < 1 || pageNumber > pdfDoc.numPages) {
    return { width: targetWidth, height: targetWidth * 1.3, aspectRatio: 1 / 1.3 };
  }

  // Cancel any active render on this specific canvas
  const canvasObj = canvas as any;
  if (canvasObj._renderTask) {
    try {
      canvasObj._renderTask.cancel();
    } catch {
      // ignore cancel error
    }
    canvasObj._renderTask = null;
  }

  try {
    const page = await pdfDoc.getPage(pageNumber);
    const unscaledViewport = page.getViewport({ scale: 1 });
    const aspectRatio = unscaledViewport.width / unscaledViewport.height;

    // Calculate crisp render scale based on device pixel ratio (up to 3x for ultra-sharp text)
    const cssScale = targetWidth / unscaledViewport.width;
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 2, 3) : 2;
    const renderScale = Math.max(cssScale * dpr, 1.5);
    const viewport = page.getViewport({ scale: renderScale });

    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Could not get canvas 2D context');

    // Buffer pixel dimensions
    canvas.width = viewport.width;
    canvas.height = viewport.height;

    // Style aspect ratio so container respects natural page dimensions
    canvas.style.aspectRatio = `${unscaledViewport.width} / ${unscaledViewport.height}`;

    // Clear and fill white background
    context.fillStyle = '#FFFFFF';
    context.fillRect(0, 0, canvas.width, canvas.height);

    const renderContext = {
      canvasContext: context,
      viewport: viewport,
      intent: 'display',
    };

    const renderTask = page.render(renderContext);
    canvasObj._renderTask = renderTask;

    await renderTask.promise;
    canvasObj._renderTask = null;

    return {
      width: viewport.width / dpr,
      height: viewport.height / dpr,
      aspectRatio,
    };
  } catch (err: any) {
    if (err?.name === 'RenderingCancelledException') {
      return { width: targetWidth, height: targetWidth * 1.3, aspectRatio: 1 / 1.3 };
    }

    console.warn(`PDF.js render error for page ${pageNumber}:`, err);
    // Draw clean fallback card on canvas
    const ctx = canvas.getContext('2d');
    if (ctx) {
      canvas.width = targetWidth * 2;
      canvas.height = targetWidth * 1.3 * 2;
      canvas.style.aspectRatio = '1 / 1.3';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = '#E9E9E7';
      ctx.lineWidth = 2;
      ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

      ctx.fillStyle = '#37352F';
      ctx.font = 'bold 28px "DM Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Page ${pageNumber}`, canvas.width / 2, canvas.height / 2 - 20);

      ctx.fillStyle = '#787774';
      ctx.font = '20px "DM Sans", sans-serif';
      ctx.fillText('Real Text Page Content', canvas.width / 2, canvas.height / 2 + 20);
    }
    return { width: targetWidth, height: targetWidth * 1.3, aspectRatio: 1 / 1.3 };
  }
}
