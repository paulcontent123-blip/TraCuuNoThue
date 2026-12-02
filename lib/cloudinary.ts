import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { slugify } from '@/lib/format';

/**
 * Tải ảnh lên Cloudinary bằng REST API có ký (signed upload), không cần SDK.
 *
 * Folder đích (có thể đổi bằng biến môi trường):
 *   ảnh trong bài viết → CLOUDINARY_FOLDER_CONTENT (mặc định nothue/article-content)
 *   ảnh đại diện bài   → CLOUDINARY_FOLDER_COVER   (mặc định nothue/article-covers)
 */

export type UploadKind = 'content' | 'cover';

export type UploadedImage = {
  /** Link ảnh đã tối ưu (tự chọn định dạng/chất lượng, giới hạn 1600px) để chèn vào bài */
  url: string;
  /** Link ảnh gốc */
  originalUrl: string;
  publicId: string;
  width: number;
  height: number;
  bytes: number;
  folder: string;
};

export function hasCloudinary(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  );
}

export function folderFor(kind: UploadKind): string {
  const raw =
    kind === 'cover'
      ? process.env.CLOUDINARY_FOLDER_COVER || 'nothue/article-covers'
      : process.env.CLOUDINARY_FOLDER_CONTENT || 'nothue/article-content';
  return raw.replace(/^\/+|\/+$/g, '');
}

/** Chữ ký: các tham số xếp theo bảng chữ cái, nối bằng &, cộng secret rồi băm SHA-1 */
function sign(params: Record<string, string>, secret: string): string {
  const text = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return createHash('sha1')
    .update(text + secret)
    .digest('hex');
}

/** Nhận diện định dạng thật của ảnh qua byte đầu file, không tin vào phần mở rộng hay Content-Type do trình duyệt gửi */
export function detectImageMime(buf: Buffer): 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp' | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  if (buf.toString('ascii', 0, 4) === 'GIF8') return 'image/gif';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export async function uploadImage(
  file: { buffer: Buffer; mime: string; name: string },
  kind: UploadKind = 'content',
): Promise<UploadedImage> {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !apiKey || !secret) {
    throw new Error(
      'Chưa cấu hình Cloudinary (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).',
    );
  }

  const folder = folderFor(kind);
  const base = slugify(file.name.replace(/\.[^.]+$/, '')).slice(0, 60) || 'anh';
  const publicId = `${base}-${randomBytes(4).toString('hex')}`;
  const timestamp = String(Math.floor(Date.now() / 1000));
  const allowedFormats = 'jpg,png,webp,gif';

  const signed = {
    allowed_formats: allowedFormats,
    folder,
    public_id: publicId,
    timestamp,
  };

  const form = new FormData();
  form.set('file', new Blob([new Uint8Array(file.buffer)], { type: file.mime }), file.name);
  form.set('api_key', apiKey);
  form.set('timestamp', timestamp);
  form.set('signature', sign(signed, secret));
  form.set('folder', folder);
  form.set('public_id', publicId);
  form.set('allowed_formats', allowedFormats);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
    method: 'POST',
    body: form,
  });
  const json = (await res.json().catch(() => ({}))) as {
    secure_url?: string;
    public_id?: string;
    width?: number;
    height?: number;
    bytes?: number;
    format?: string;
    error?: { message?: string };
  };

  if (!res.ok || !json.secure_url) {
    throw new Error('Cloudinary từ chối ảnh: ' + (json.error?.message ?? 'lỗi không rõ'));
  }

  // Ảnh GIF giữ nguyên để không mất hiệu ứng chuyển động
  const optimized =
    json.format === 'gif'
      ? json.secure_url
      : json.secure_url.replace('/image/upload/', '/image/upload/f_auto,q_auto,w_1600,c_limit/');

  return {
    url: optimized,
    originalUrl: json.secure_url,
    publicId: json.public_id ?? `${folder}/${publicId}`,
    width: json.width ?? 0,
    height: json.height ?? 0,
    bytes: json.bytes ?? file.buffer.length,
    folder,
  };
}
