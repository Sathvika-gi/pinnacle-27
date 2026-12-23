export interface CompressedPaymentProof {
  blob: Blob;
  bytes: Uint8Array;
  mimeType: 'image/webp' | 'image/jpeg' | 'image/png';
  fileName: string;
  originalSize: number;
  compressedSize: number;
  width: number;
  height: number;
  savingsPercent: number;
}

const ALLOWED_INPUT_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const MAX_INPUT_FILE_BYTES = 15 * 1024 * 1024; // 15 MB raw input cap
const TARGET_COMPRESSED_BYTES = 600 * 1024; // 600 KB target for crisp text + fast upload
export const MAX_PAYMENT_PROOF_BYTES = 850 * 1024; // 850 KB hard cap (Firestore 1 MiB doc limit margin)
const KEEP_ORIGINAL_THRESHOLD_BYTES = 300 * 1024; // Skip lossy re-encode if already tiny & crisp
const MAX_INITIAL_DIMENSION = 1600;

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function validatePaymentProofFile(file: File | null | undefined): string | null {
  if (!file) {
    return 'Please attach a proof of payment screenshot (e.g., UPI screenshot).';
  }
  const type = (file.type || '').toLowerCase();
  if (!ALLOWED_INPUT_TYPES.has(type)) {
    return 'Only JPG, PNG, or WebP image files are supported.';
  }
  if (file.size === 0) {
    return 'The selected image file is empty.';
  }
  if (file.size > MAX_INPUT_FILE_BYTES) {
    return 'Image file is too large (max 15 MB before compression).';
  }
  return null;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image. Please try another screenshot.'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: 'image/webp' | 'image/jpeg',
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function detectWebpEncodeSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 2;
    return canvas.toDataURL('image/webp', 0.8).startsWith('data:image/webp');
  } catch {
    return false;
  }
}

function computeScaledDimensions(
  naturalWidth: number,
  naturalHeight: number,
  maxEdge: number
): { width: number; height: number } {
  const longest = Math.max(naturalWidth, naturalHeight);
  if (longest <= maxEdge) {
    return { width: naturalWidth, height: naturalHeight };
  }
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(naturalWidth * scale)),
    height: Math.max(1, Math.round(naturalHeight * scale)),
  };
}

/**
 * Compresses a payment screenshot (e.g., UPI receipt) for storage as a single
 * Cloud Firestore binary blob document while keeping text and UTR IDs sharp.
 *
 * Strategy:
 * - Prefers WebP (significantly sharper text per byte than JPEG), falls back to JPEG.
 * - Keeps resolution up to 1600px on the longest edge so small digits stay legible.
 * - Uses high-quality scaling and steps quality down gently only if needed to fit
 *   comfortably within Firestore's 1 MiB document size limit.
 */
export async function compressPaymentProofImage(
  file: File
): Promise<CompressedPaymentProof> {
  const fileError = validatePaymentProofFile(file);
  if (fileError) {
    throw new Error(fileError);
  }

  const img = await loadImage(file);
  const naturalWidth = img.naturalWidth || img.width;
  const naturalHeight = img.naturalHeight || img.height;

  if (!naturalWidth || !naturalHeight) {
    throw new Error('Could not determine image dimensions.');
  }

  const normalizedType =
    file.type === 'image/png'
      ? 'image/png'
      : file.type === 'image/webp'
        ? 'image/webp'
        : 'image/jpeg';

  // If the screenshot is already compact and reasonably sized, keep original bytes untouched
  // so we never introduce unnecessary lossy artifacts on small, crisp screenshots.
  if (
    file.size <= KEEP_ORIGINAL_THRESHOLD_BYTES &&
    Math.max(naturalWidth, naturalHeight) <= MAX_INITIAL_DIMENSION
  ) {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    return {
      blob: file,
      bytes,
      mimeType: normalizedType,
      fileName: file.name,
      originalSize: file.size,
      compressedSize: bytes.byteLength,
      width: naturalWidth,
      height: naturalHeight,
      savingsPercent: 0,
    };
  }

  const useWebp = detectWebpEncodeSupport();
  const outputMime: 'image/webp' | 'image/jpeg' = useWebp ? 'image/webp' : 'image/jpeg';

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas is unavailable in this browser to compress the image.');
  }

  const drawAt = (maxEdge: number) => {
    const dims = computeScaledDimensions(naturalWidth, naturalHeight, maxEdge);
    canvas.width = dims.width;
    canvas.height = dims.height;
    // White background so transparent PNGs render legibly in JPEG fallback
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, dims.width, dims.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, dims.width, dims.height);
    return dims;
  };

  // Pass 1: Keep high resolution (up to 1600px) and try high-text-clarity qualities first.
  const dimensionSteps = [MAX_INITIAL_DIMENSION, 1400, 1200, 1024, 900];
  const qualityByPass = [
    useWebp ? [0.84, 0.78, 0.72, 0.66, 0.6] : [0.86, 0.8, 0.74, 0.68, 0.62],
    useWebp ? [0.76, 0.68, 0.6] : [0.78, 0.7, 0.62],
    useWebp ? [0.74, 0.64, 0.56] : [0.74, 0.64, 0.56],
    useWebp ? [0.7, 0.6, 0.52] : [0.7, 0.6, 0.52],
    useWebp ? [0.66, 0.54, 0.45] : [0.66, 0.54, 0.45],
  ];

  let bestBlob: Blob | null = null;
  let bestDims = { width: naturalWidth, height: naturalHeight };

  for (let dIdx = 0; dIdx < dimensionSteps.length; dIdx += 1) {
    const maxEdge = dimensionSteps[dIdx];
    const dims = drawAt(maxEdge);
    const qualities = qualityByPass[dIdx];

    for (const q of qualities) {
      const candidate = await canvasToBlob(canvas, outputMime, q);
      if (!candidate) continue;

      if (!bestBlob || candidate.size < bestBlob.size) {
        bestBlob = candidate;
        bestDims = dims;
      }

      if (candidate.size <= TARGET_COMPRESSED_BYTES) {
        bestBlob = candidate;
        bestDims = dims;
        break;
      }
    }

    if (bestBlob && bestBlob.size <= TARGET_COMPRESSED_BYTES) {
      break;
    }
  }

  // If the original file is somehow smaller than our best re-encoded version AND within limits,
  // prefer the original so we preserve exact pixel-perfect text.
  if (
    bestBlob &&
    file.size < bestBlob.size &&
    file.size <= MAX_PAYMENT_PROOF_BYTES
  ) {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    return {
      blob: file,
      bytes,
      mimeType: normalizedType,
      fileName: file.name,
      originalSize: file.size,
      compressedSize: bytes.byteLength,
      width: naturalWidth,
      height: naturalHeight,
      savingsPercent: 0,
    };
  }

  if (!bestBlob) {
    throw new Error('Failed to compress the payment screenshot. Please try another image.');
  }

  if (bestBlob.size > MAX_PAYMENT_PROOF_BYTES) {
    throw new Error(
      `Compressed image is still too large (${formatFileSize(bestBlob.size)}). Please crop the screenshot to just the payment receipt and try again.`
    );
  }

  const buffer = await bestBlob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const savingsPercent =
    file.size > 0
      ? Math.max(0, Math.round(((file.size - bytes.byteLength) / file.size) * 100))
      : 0;

  return {
    blob: bestBlob,
    bytes,
    mimeType: outputMime,
    fileName: file.name,
    originalSize: file.size,
    compressedSize: bytes.byteLength,
    width: bestDims.width,
    height: bestDims.height,
    savingsPercent,
  };
}
