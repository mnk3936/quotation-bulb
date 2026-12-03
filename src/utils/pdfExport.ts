import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';

export async function exportProposalElementToPdf(
  containerElement: HTMLElement,
  filename: string
): Promise<void> {
  const pageElements = Array.from(
    containerElement.querySelectorAll<HTMLElement>('[data-pdf-page="true"]')
  );

  if (pageElements.length === 0) {
    throw new Error('No proposal pages were found to export.');
  }

  // Ensure fonts have finished loading before capturing
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidthMm = pdf.internal.pageSize.getWidth();
  const pageHeightMm = pdf.internal.pageSize.getHeight();

  for (let i = 0; i < pageElements.length; i++) {
    const pageEl = pageElements[i];
    if (i > 0) {
      pdf.addPage('a4', 'portrait');
    }

    let dataUrl: string;
    try {
      dataUrl = await toJpeg(pageEl, {
        quality: 0.95,
        pixelRatio: 2.2,
        backgroundColor: '#FBF9F5',
        cacheBust: true,
      });
    } catch {
      dataUrl = await toJpeg(pageEl, {
        quality: 0.95,
        pixelRatio: 2.2,
        backgroundColor: '#FBF9F5',
        skipFonts: true,
      });
    }

    pdf.addImage(dataUrl, 'JPEG', 0, 0, pageWidthMm, pageHeightMm, undefined, 'FAST');
  }

  const cleanName =
    filename
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'lighting-quotation';

  pdf.save(`${cleanName}.pdf`);
}
