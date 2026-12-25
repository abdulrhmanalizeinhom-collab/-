export interface AiMediaAttachment {
  type: 'image' | 'video';
  mimeType: string;
  data: string; // pure base64 (no data:... prefix)
  previewUrl: string; // object/data URL for instant local preview
  fileName: string;
  sizeBytes: number;
}

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);

const MAX_VIDEO_BYTES = 12 * 1024 * 1024; // 12 MB
const MAX_IMAGE_INPUT_BYTES = 15 * 1024 * 1024; // 15 MB (auto-compressed below)
const IMAGE_TARGET_MAX_DIM = 1440;

function readFileAsBase64(file: File): Promise<{ base64: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('تعذر قراءة الملف.'));
        return;
      }
      resolve({ base64: result.slice(commaIdx + 1), dataUrl: result });
    };
    reader.onerror = () => reject(new Error('تعذر قراءة الملف.'));
    reader.readAsDataURL(file);
  });
}

function compressImageIfNeeded(file: File): Promise<{ base64: string; mimeType: string; dataUrl: string; sizeBytes: number }> {
  return new Promise((resolve, reject) => {
    const imgUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(imgUrl);
      const maxDim = Math.max(img.width, img.height);
      const scale = maxDim > IMAGE_TARGET_MAX_DIM ? IMAGE_TARGET_MAX_DIM / maxDim : 1;
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        void readFileAsBase64(file).then(
          ({ base64, dataUrl }) => resolve({ base64, mimeType: file.type, dataUrl, sizeBytes: file.size }),
          reject
        );
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      const outMime = file.type === 'image/png' && file.size < 1.5 * 1024 * 1024 ? 'image/png' : 'image/jpeg';
      const dataUrl = canvas.toDataURL(outMime, 0.82);
      const commaIdx = dataUrl.indexOf(',');
      const base64 = commaIdx === -1 ? '' : dataUrl.slice(commaIdx + 1);
      resolve({
        base64,
        mimeType: outMime,
        dataUrl,
        sizeBytes: Math.round((base64.length * 3) / 4),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(imgUrl);
      void readFileAsBase64(file).then(
        ({ base64, dataUrl }) => resolve({ base64, mimeType: file.type, dataUrl, sizeBytes: file.size }),
        reject
      );
    };
    img.src = imgUrl;
  });
}

export function formatFileSizeAr(bytes: number): string {
  if (bytes < 1024) return `${bytes} بايت`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} ك.ب`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} م.ب`;
}

export async function prepareAiMediaAttachment(file: File): Promise<AiMediaAttachment> {
  const mime = (file.type || '').toLowerCase();

  if (ALLOWED_IMAGE_MIMES.has(mime)) {
    if (file.size > MAX_IMAGE_INPUT_BYTES) {
      throw new Error('حجم الصورة كبير جداً (الحد الأقصى ١٥ ميجابايت).');
    }
    const processed = await compressImageIfNeeded(file);
    return {
      type: 'image',
      mimeType: processed.mimeType,
      data: processed.base64,
      previewUrl: processed.dataUrl,
      fileName: file.name || 'صورة',
      sizeBytes: processed.sizeBytes,
    };
  }

  if (ALLOWED_VIDEO_MIMES.has(mime)) {
    if (file.size > MAX_VIDEO_BYTES) {
      throw new Error('حجم الفيديو كبير جداً — اختر مقطعاً قصيراً أقل من ١٢ ميجابايت.');
    }
    const { base64 } = await readFileAsBase64(file);
    const previewUrl = URL.createObjectURL(file);
    return {
      type: 'video',
      mimeType: mime,
      data: base64,
      previewUrl,
      fileName: file.name || 'فيديو',
      sizeBytes: file.size,
    };
  }

  throw new Error('اختر صورة (JPG/PNG/WebP) أو فيديو قصيراً (MP4/WebM).');
}
