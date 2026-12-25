export interface CompressedImageResult {
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/webp';
  width: number;
  height: number;
  byteSize: number;
}

const MAX_DATA_URL_LENGTH = 650000;

/**
 * Compresses an uploaded image File into a crisp JPEG/WebP data URL under Firestore's safe threshold.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1280
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('الملف المحدد ليس صورة صالحة.');
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('تعذر قراءة ملف الصورة.'));
      el.src = bitmapUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    let targetW = Math.max(1, Math.round(img.width * scale));
    let targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('المتصفح لا يدعم معالجة الصور.');

    const qualities = [0.84, 0.72, 0.6, 0.48];
    const mimeType: 'image/jpeg' | 'image/webp' = 'image/jpeg';

    for (let attempt = 0; attempt < qualities.length; attempt++) {
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.fillStyle = '#0a1628';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const dataUrl = canvas.toDataURL(mimeType, qualities[attempt]);
      if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
        return {
          dataUrl,
          mimeType,
          width: targetW,
          height: targetH,
          byteSize: dataUrl.length,
        };
      }
      targetW = Math.max(320, Math.round(targetW * 0.8));
      targetH = Math.max(320, Math.round(targetH * 0.8));
    }

    throw new Error('حجم الصورة كبير جدًا حتى بعد الضغط. يُرجى اختيار صورة أصغر.');
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export function formatSafeHttpsUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('https://') || (trimmed.startsWith('/assets/') && !trimmed.includes('..'))) {
    return trimmed;
  }
  return '';
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}
