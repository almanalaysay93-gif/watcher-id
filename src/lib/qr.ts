export const QR_DEFAULT_FOREGROUND = '#121A4A';
export const QR_TEAL_FOREGROUND = '#1A6B78';
export const QR_BACKGROUND = '#FFFFFF';
export const QR_PNG_SIZE = 1024;
export const SKTI_LOGO_RELATIVE_PATH = './brand/spmc-skti-logo.jpg';

/**
 * Produces a safe lowercase filename stem for QR exports.
 */
export function sanitizeQrFilename(slug: string, ext: 'svg' | 'png'): string {
  const safeSlug = slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const stem = safeSlug || 'card';
  return `skti-qr-${stem}.${ext}`;
}

/**
 * Serializes a rendered QRCodeSVG element with explicit XML namespace.
 */
export function serializeQrSvg(svgElement: SVGSVGElement, size: number = QR_PNG_SIZE): string {
  const clone = svgElement.cloneNode(true) as SVGSVGElement;
  if (!clone.getAttribute('xmlns')) {
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }
  if (!clone.getAttribute('xmlns:xlink')) {
    clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  }
  clone.setAttribute('width', String(size));
  clone.setAttribute('height', String(size));

  const images = clone.querySelectorAll('image');
  images.forEach((img) => {
    const href = img.getAttribute('href') ?? img.getAttribute('xlink:href');
    if (href) {
      img.setAttribute('href', href);
      img.setAttribute('xlink:href', href);
    }
  });

  const serializer = new XMLSerializer();
  const markup = serializer.serializeToString(clone);
  return markup.startsWith('<?xml')
    ? markup
    : `<?xml version="1.0" encoding="UTF-8"?>\n${markup}`;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Downloads the rendered QRCodeSVG node as a standalone .svg file.
 */
export function downloadQrSvg(svgElement: SVGSVGElement, slug: string): void {
  const svgString = serializeQrSvg(svgElement);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, sanitizeQrFilename(slug, 'svg'));
}

let cachedEmblemDataUri: string | null = null;

/**
 * Loads the local SPMC SKTI seal as a base64 data URI so canvas PNG export
 * never triggers tainted-canvas security errors.
 */
export async function loadEmblemDataUri(
  relativePath: string = SKTI_LOGO_RELATIVE_PATH
): Promise<string | null> {
  if (cachedEmblemDataUri) return cachedEmblemDataUri;
  try {
    const response = await fetch(relativePath);
    if (!response.ok) return null;
    const blob = await response.blob();
    const dataUri = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Failed to encode emblem image.'));
        }
      };
      reader.onerror = () => reject(reader.error ?? new Error('FileReader error.'));
      reader.readAsDataURL(blob);
    });
    cachedEmblemDataUri = dataUri;
    return dataUri;
  } catch {
    return null;
  }
}

/**
 * Rasterizes the rendered QRCodeSVG onto a crisp 1024x1024 white PNG and triggers download.
 */
export async function downloadQrPng(
  svgElement: SVGSVGElement,
  slug: string,
  size: number = QR_PNG_SIZE
): Promise<void> {
  const svgString = serializeQrSvg(svgElement, size);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not rasterize QR SVG.'));
      image.src = svgUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable.');
    }

    ctx.fillStyle = QR_BACKGROUND;
    ctx.fillRect(0, 0, size, size);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, size, size);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob && (!blob.type || blob.type === 'image/png')) resolve(blob);
        else reject(new Error('Canvas PNG export failed.'));
      }, 'image/png');
    });

    triggerDownload(pngBlob, sanitizeQrFilename(slug, 'png'));
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
