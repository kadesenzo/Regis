import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const LOCAL_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');

export function isR2Configured(): boolean {
  return Boolean(
    process.env['R2_ACCOUNT_ID']?.trim() &&
      process.env['R2_ACCESS_KEY_ID']?.trim() &&
      process.env['R2_SECRET_ACCESS_KEY']?.trim() &&
      process.env['R2_BUCKET_NAME']?.trim(),
  );
}

export function getStorageProviderLabel(): 'r2' | 'local' {
  return isR2Configured() ? 'r2' : 'local';
}

function getSafeExtension(originalName: string, mimeType: string): string | null {
  const ext = path.extname(originalName).toLowerCase();
  if (ALLOWED_EXTENSIONS.has(ext)) return ext;
  if (mimeType === 'image/jpeg') return '.jpg';
  if (mimeType === 'image/png') return '.png';
  if (mimeType === 'image/webp') return '.webp';
  return null;
}

export async function storeImageBuffer(
  buffer: Buffer,
  originalName: string,
  mimeType: string,
  folder: 'vehicles' | 'branding',
): Promise<{ url: string; provider: 'r2' | 'local' }> {
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error('Arquivo inválido ou maior que 5 MB.');
  }

  const ext = getSafeExtension(originalName, mimeType);
  if (!ext) {
    throw new Error('Formato não permitido. Envie JPG, PNG ou WebP.');
  }

  const filename = `${folder}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;

  if (isR2Configured()) {
    const accountId = process.env['R2_ACCOUNT_ID']!.trim();
    const accessKeyId = process.env['R2_ACCESS_KEY_ID']!.trim();
    const secretAccessKey = process.env['R2_SECRET_ACCESS_KEY']!.trim();
    const bucket = process.env['R2_BUCKET_NAME']!.trim();
    const publicBase = process.env['R2_PUBLIC_URL']?.trim().replace(/\/+$/, '');

    const s3 = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
    });

    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: filename,
        Body: buffer,
        ContentType: mimeType,
      }),
    );

    if (publicBase) {
      return { url: `${publicBase}/${filename}`, provider: 'r2' };
    }
    return { url: `/api/media/${filename}`, provider: 'r2' };
  }

  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  const targetPath = path.resolve(LOCAL_UPLOAD_DIR, filename);
  if (!targetPath.startsWith(LOCAL_UPLOAD_DIR + path.sep)) {
    throw new Error('Caminho de arquivo inválido.');
  }
  await fs.writeFile(targetPath, buffer);
  return { url: `/api/media/${filename}`, provider: 'local' };
}
