import { MAX_IMAGE_DATA_URL_LENGTH } from '../types/studio';

export interface CompressOptions {
  maxDimension?: number;
  maxChars?: number;
}

export async function compressImageFile(
  file: File,
  options: CompressOptions = {}
): Promise<string> {
  const maxDimension = options.maxDimension ?? 520;
  const maxChars = options.maxChars ?? 95000;

  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (PNG, JPG, or WebP).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid or corrupted image file.'));
    image.src = rawDataUrl;
  });

  let targetWidth = img.naturalWidth || img.width;
  let targetHeight = img.naturalHeight || img.height;

  if (targetWidth <= 0 || targetHeight <= 0) {
    throw new Error('Image dimensions could not be determined.');
  }

  if (targetWidth > maxDimension || targetHeight > maxDimension) {
    const ratio = Math.min(maxDimension / targetWidth, maxDimension / targetHeight);
    targetWidth = Math.max(1, Math.round(targetWidth * ratio));
    targetHeight = Math.max(1, Math.round(targetHeight * ratio));
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable for image processing.');
  }

  const qualities = [0.84, 0.72, 0.6, 0.48];
  let scale = 1;

  for (let pass = 0; pass < 3; pass++) {
    const w = Math.max(1, Math.round(targetWidth * scale));
    const h = Math.max(1, Math.round(targetHeight * scale));
    canvas.width = w;
    canvas.height = h;

    // Warm ivory background prevents transparent PNGs from turning black in JPEG
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    for (const quality of qualities) {
      const encoded = canvas.toDataURL('image/jpeg', quality);
      if (encoded.length <= maxChars && encoded.length <= MAX_IMAGE_DATA_URL_LENGTH) {
        return encoded;
      }
    }
    scale *= 0.72;
  }

  const fallback = canvas.toDataURL('image/jpeg', 0.42);
  if (fallback.length > MAX_IMAGE_DATA_URL_LENGTH) {
    throw new Error('Image is still too large after compression. Try a smaller photo.');
  }
  return fallback;
}
