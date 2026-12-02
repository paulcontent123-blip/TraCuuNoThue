import { NextResponse } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { detectImageMime, hasCloudinary, uploadImage, type UploadKind } from '@/lib/cloudinary';
import { isRateLimited } from '@/lib/data/ratelimit';

export const runtime = 'nodejs';

const MAX_BYTES = 8 * 1024 * 1024; // 8MB

/** Tải ảnh lên Cloudinary cho trình soạn thảo bài viết. Cần đăng nhập quản trị. */
export async function POST(request: Request) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: 'Chưa đăng nhập.' }, { status: 401 });

  if (!hasCloudinary()) {
    return NextResponse.json(
      { error: 'Chưa cấu hình Cloudinary (thiếu CLOUDINARY_* trong .env.local).' },
      { status: 500 },
    );
  }

  if (await isRateLimited(`upload:${user.id}`, { max: 40, windowSeconds: 600 })) {
    return NextResponse.json({ error: 'Bạn tải ảnh quá nhiều. Vui lòng thử lại sau ít phút.' }, { status: 429 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Dữ liệu tải lên không hợp lệ.' }, { status: 400 });
  }

  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Chưa chọn ảnh.' }, { status: 400 });
  }
  if (file.size === 0) {
    return NextResponse.json({ error: 'File ảnh rỗng.' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'Ảnh vượt quá 8MB. Hãy nén ảnh trước khi tải lên.' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const mime = detectImageMime(buffer);
  if (!mime) {
    return NextResponse.json(
      { error: 'Chỉ nhận ảnh JPG, PNG, WebP hoặc GIF.' },
      { status: 400 },
    );
  }

  const kind: UploadKind = form.get('kind') === 'cover' ? 'cover' : 'content';

  try {
    const image = await uploadImage({ buffer, mime, name: file.name || 'anh' }, kind);
    return NextResponse.json({ ok: true, ...image });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Không tải được ảnh.';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
