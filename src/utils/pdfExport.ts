import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';

export interface ExportPdfResult {
  filename: string;
  blobUrl?: string;
  file?: File;
  method: 'save' | 'share' | 'manual';
}

/** Detect iOS / iPadOS (all browsers on iOS run on WebKit). */
export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

/** Wait for every <img> inside containerElement to load and decode before rasterizing. */
async function waitForImagesToDecode(containerElement: HTMLElement): Promise<void> {
  const images = Array.from(containerElement.querySelectorAll<HTMLImageElement>('img'));
  if (images.length === 0) return;

  const decodeSingle = async (img: HTMLImageElement) => {
    if (!img.complete) {
      await new Promise<void>((resolve) => {
        const done = () => {
          img.removeEventListener('load', done);
          img.removeEventListener('error', done);
          resolve();
        };
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
      });
    }
    if (typeof img.decode === 'function') {
      await img.decode().catch(() => undefined);
    }
  };

  await Promise.race([
    Promise.allSettled(images.map(decodeSingle)),
    new Promise<void>((resolve) => setTimeout(resolve, 4000)),
  ]);
}

async function renderPageJpeg(pageEl: HTMLElement, pixelRatio: number, ios: boolean): Promise<string> {
  const baseOpts = {
    quality: 0.92,
    pixelRatio,
    backgroundColor: '#FFFFFF',
  };

  // WebKit <foreignObject> frequently skips embedded images on the first paint pass.
  if (ios) {
    await toJpeg(pageEl, baseOpts).catch(() => undefined);
  }

  let dataUrl = '';
  try {
    dataUrl = await toJpeg(pageEl, baseOpts);
  } catch {
    dataUrl = await toJpeg(pageEl, { ...baseOpts, skipFonts: true });
  }

  if (!dataUrl || dataUrl === 'data:,') {
    throw new Error('Could not render proposal page image. Try fewer items or retry.');
  }
  return dataUrl;
}

/** Export proposal pages to an A4 PDF and deliver it cleanly on desktop and iOS WebKit. */
export async function exportProposalElementToPdf(
  containerElement: HTMLElement,
  filename: string
): Promise<ExportPdfResult> {
  const pageElements = Array.from(
    containerElement.querySelectorAll<HTMLElement>('[data-pdf-page="true"]')
  );

  if (pageElements.length === 0) {
    throw new Error('No proposal pages were found to export.');
  }

  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  await waitForImagesToDecode(containerElement);

  const ios = isIosDevice();
  // Cap pixelRatio on iOS to stay well below WebKit's per-tab canvas memory limit.
  const pixelRatio = ios ? 1.5 : 2.2;

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidthMm = pdf.internal.pageSize.getWidth();
  const pageHeightMm = pdf.internal.pageSize.getHeight();

  for (let i = 0; i < pageElements.length; i++) {
    if (i > 0) {
      pdf.addPage('a4', 'portrait');
    }
    const dataUrl = await renderPageJpeg(pageElements[i], pixelRatio, ios);
    pdf.addImage(dataUrl, 'JPEG', 0, 0, pageWidthMm, pageHeightMm, undefined, 'FAST');
  }

  const cleanBase =
    filename
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'lighting-quotation';
  const finalFilename = `${cleanBase}.pdf`;

  if (!ios) {
    pdf.save(finalFilename);
    return { filename: finalFilename, method: 'save' };
  }

  const pdfBlob = pdf.output('blob');
  const pdfFile = new File([pdfBlob], finalFilename, { type: 'application/pdf' });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    navigator.canShare?.({ files: [pdfFile] })
  ) {
    try {
      await navigator.share({ files: [pdfFile], title: finalFilename });
      return { filename: finalFilename, method: 'share' };
    } catch (err) {
      // User dismissed the iOS share sheet cleanly; no fallback needed.
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { filename: finalFilename, method: 'share' };
      }
      // NotAllowedError (user gesture expired after async capture) falls through to one-tap bar.
    }
  }

  const blobUrl = URL.createObjectURL(pdfBlob);
  return { filename: finalFilename, blobUrl, file: pdfFile, method: 'manual' };
}
