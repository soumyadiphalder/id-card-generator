import { toCanvas, toPng, toSvg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';

function triggerDownload(blobOrUrl, filename) {
  const isString = typeof blobOrUrl === 'string';
  const url = isString ? blobOrUrl : URL.createObjectURL(blobOrUrl);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  if (!isString) {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/**
 * Pure JS 24-bit BMP encoder from HTMLCanvasElement so .bmp export works everywhere.
 */
function canvasToBmpBlob(canvas) {
  const width = canvas.width;
  const height = canvas.height;
  const ctx = canvas.getContext('2d');
  const imageData = ctx.getImageData(0, 0, width, height).data;

  const rowStride = Math.floor((24 * width + 31) / 32) * 4;
  const pixelArraySize = rowStride * height;
  const fileSize = 54 + pixelArraySize;
  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);

  // BITMAPFILEHEADER
  view.setUint16(0, 0x424d, false); // 'BM'
  view.setUint32(2, fileSize, true);
  view.setUint32(10, 54, true);

  // BITMAPINFOHEADER
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(34, pixelArraySize, true);

  let offset = 54;
  for (let y = height - 1; y >= 0; y -= 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      view.setUint8(offset, imageData[idx + 2]);     // B
      view.setUint8(offset + 1, imageData[idx + 1]); // G
      view.setUint8(offset + 2, imageData[idx]);     // R
      offset += 3;
    }
    const pad = rowStride - width * 3;
    for (let p = 0; p < pad; p += 1) {
      view.setUint8(offset, 0);
      offset += 1;
    }
  }

  return new Blob([buffer], { type: 'image/bmp' });
}

/**
 * Wraps a PNG-embedded ICO container (modern Windows & browser standard).
 */
async function canvasToIcoBlob(canvas) {
  const iconCanvas = document.createElement('canvas');
  iconCanvas.width = 256;
  iconCanvas.height = 256;
  const ctx = iconCanvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  const scale = Math.min(256 / canvas.width, 256 / canvas.height);
  const w = canvas.width * scale;
  const h = canvas.height * scale;
  ctx.drawImage(canvas, (256 - w) / 2, (256 - h) / 2, w, h);

  const pngBlob = await new Promise((resolve) => iconCanvas.toBlob(resolve, 'image/png'));
  const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());

  const header = new ArrayBuffer(22);
  const view = new DataView(header);
  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // ICO type
  view.setUint16(4, 1, true); // image count
  view.setUint8(6, 0);        // 256px width
  view.setUint8(7, 0);        // 256px height
  view.setUint8(8, 0);
  view.setUint8(9, 0);
  view.setUint16(10, 1, true);
  view.setUint16(12, 32, true);
  view.setUint32(14, pngBytes.length, true);
  view.setUint32(18, 22, true);

  return new Blob([header, pngBytes], { type: 'image/x-icon' });
}

export async function renderElementToImageBlob(element, format = 'png', pixelRatio = 3) {
  if (!element) {
    throw new Error('Card preview element is not mounted.');
  }

  if (format === 'svg') {
    const svgDataUrl = await toSvg(element, { cacheBust: true });
    const res = await fetch(svgDataUrl);
    return res.blob();
  }

  if (format === 'png') {
    const pngDataUrl = await toPng(element, { cacheBust: true, pixelRatio });
    const res = await fetch(pngDataUrl);
    return res.blob();
  }

  const canvas = await toCanvas(element, { cacheBust: true, pixelRatio, backgroundColor: '#ffffff' });

  if (format === 'jpg' || format === 'jpeg') {
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.95));
  }
  if (format === 'webp') {
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.95));
  }
  if (format === 'bmp') {
    return canvasToBmpBlob(canvas);
  }
  if (format === 'ico') {
    return canvasToIcoBlob(canvas);
  }

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

export async function downloadSingleCardImage(element, filenameBase, format = 'png') {
  const blob = await renderElementToImageBlob(element, format, 3);
  triggerDownload(blob, `${filenameBase}.${format}`);
}

export async function downloadBatchImagesZip(entries, format = 'png', onProgress) {
  const zip = new JSZip();
  for (let i = 0; i < entries.length; i += 1) {
    const { element, filename } = entries[i];
    const blob = await renderElementToImageBlob(element, format, 2.5);
    zip.file(`${filename}.${format}`, blob);
    if (onProgress) {
      onProgress(i + 1, entries.length);
    }
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(zipBlob, `id-cards-${format}-${Date.now()}.zip`);
}

export async function downloadCardsPdf({
  entries,
  widthMm,
  heightMm,
  mode = 'sheet', // 'single-card-pages' | 'sheet'
  pageFormat = 'a4',
  onProgress,
}) {
  if (!entries.length) {
    throw new Error('No cards selected for PDF export.');
  }

  if (mode === 'single-card-pages') {
    const orientation = widthMm > heightMm ? 'landscape' : 'portrait';
    const pdf = new jsPDF({
      orientation,
      unit: 'mm',
      format: [widthMm, heightMm],
    });

    for (let i = 0; i < entries.length; i += 1) {
      if (i > 0) pdf.addPage([widthMm, heightMm], orientation);
      const dataUrl = await toPng(entries[i].element, { cacheBust: true, pixelRatio: 3 });
      pdf.addImage(dataUrl, 'PNG', 0, 0, widthMm, heightMm);
      if (onProgress) onProgress(i + 1, entries.length);
    }
    pdf.save(`id-cards-${Date.now()}.pdf`);
    return;
  }

  // Sheet grid layout (A4 or Letter)
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: pageFormat });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const gap = 6;
  const cols = Math.max(1, Math.floor((pageWidth - margin * 2 + gap) / (widthMm + gap)));
  const rows = Math.max(1, Math.floor((pageHeight - margin * 2 + gap) / (heightMm + gap)));
  const perPage = cols * rows;

  for (let i = 0; i < entries.length; i += 1) {
    if (i > 0 && i % perPage === 0) {
      pdf.addPage(pageFormat, 'portrait');
    }
    const indexOnPage = i % perPage;
    const col = indexOnPage % cols;
    const row = Math.floor(indexOnPage / cols);
    const x = margin + col * (widthMm + gap);
    const y = margin + row * (heightMm + gap);

    const dataUrl = await toPng(entries[i].element, { cacheBust: true, pixelRatio: 3 });
    pdf.addImage(dataUrl, 'PNG', x, y, widthMm, heightMm);
    pdf.setDrawColor(203, 213, 225);
    pdf.setLineWidth(0.2);
    pdf.rect(x, y, widthMm, heightMm);

    if (onProgress) onProgress(i + 1, entries.length);
  }

  pdf.save(`id-cards-sheet-${Date.now()}.pdf`);
}
