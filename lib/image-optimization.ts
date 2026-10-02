export type ImageOptimizationKind = 'product' | 'journal' | 'config-layer';

export const imageOptimizationPolicy: Record<ImageOptimizationKind, { maxDimension: number; quality: number }> = {
  product: { maxDimension: 2048, quality: 0.86 },
  journal: { maxDimension: 2048, quality: 0.86 },
  'config-layer': { maxDimension: 1600, quality: 0.95 },
};

export function fitImageWithin(width: number, height: number, maxDimension: number) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error('Image dimensions must be positive numbers.');
  }
  if (!Number.isFinite(maxDimension) || maxDimension <= 0) {
    throw new Error('Image maximum dimension must be a positive number.');
  }
  const scale = Math.min(1, maxDimension / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export function optimizedImageFile(fileName: string) {
  const base = fileName
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80) || 'image';
  return { fileName: `${base}.webp`, contentType: 'image/webp' as const };
}

export type OptimizedImage = {
  file: File;
  width: number;
  height: number;
  originalSize: number;
  optimizedSize: number;
  optimized: boolean;
};

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The image could not be read.'));
    image.src = url;
  });
}

function canvasBlob(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', quality));
}

export async function optimizeImage(file: File, kind: ImageOptimizationKind): Promise<OptimizedImage> {
  if (typeof window === 'undefined') {
    return { file, width: 0, height: 0, originalSize: file.size, optimizedSize: file.size, optimized: false };
  }

  const policy = imageOptimizationPolicy[kind];
  const sourceUrl = URL.createObjectURL(file);
  try {
    const source = await loadImage(sourceUrl);
    const target = fitImageWithin(source.naturalWidth, source.naturalHeight, policy.maxDimension);
    const needsResize = target.width !== source.naturalWidth || target.height !== source.naturalHeight;
    const canvas = document.createElement('canvas');
    canvas.width = target.width;
    canvas.height = target.height;
    const context = canvas.getContext('2d');
    if (!context) return { file, ...target, originalSize: file.size, optimizedSize: file.size, optimized: false };
    context.drawImage(source, 0, 0, target.width, target.height);
    const blob = await canvasBlob(canvas, policy.quality);
    if (!blob) return { file, ...target, originalSize: file.size, optimizedSize: file.size, optimized: false };
    if (!needsResize && blob.size >= file.size) {
      return { file, ...target, originalSize: file.size, optimizedSize: file.size, optimized: false };
    }
    const name = optimizedImageFile(file.name);
    const optimizedFile = new File([blob], name.fileName, { type: name.contentType, lastModified: file.lastModified });
    return { file: optimizedFile, ...target, originalSize: file.size, optimizedSize: optimizedFile.size, optimized: true };
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}
