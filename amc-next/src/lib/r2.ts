import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import path from 'path';

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
  },
});

const BUCKET = process.env.R2_BUCKET || 'amc-uploads';
const PUBLIC_URL = process.env.R2_PUBLIC_URL || '';

export async function uploadToR2(
  file: Buffer,
  originalName: string,
  folder: string,
  mimeType: string
): Promise<{ url: string; key: string; filename: string }> {
  const ext = path.extname(originalName);
  const filename = `${randomUUID()}${ext}`;
  const key = `${folder}/${filename}`;

  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: file,
      ContentType: mimeType,
    })
  );

  const url = PUBLIC_URL ? `${PUBLIC_URL}/${key}` : `https://${BUCKET}.r2.dev/${key}`;

  return { url, key, filename };
}

export async function deleteFromR2(url: string): Promise<void> {
  let key = url;
  if (PUBLIC_URL && url.startsWith(PUBLIC_URL)) {
    key = url.slice(PUBLIC_URL.length + 1);
  } else if (url.includes('.r2.dev/')) {
    key = url.split('.r2.dev/')[1];
  }

  if (!key) return;

  await s3.send(
    new DeleteObjectCommand({
      Bucket: BUCKET,
      Key: key,
    })
  );
}

export async function parseFormDataFile(
  formData: FormData,
  fieldName: string
): Promise<{ buffer: Buffer; originalName: string; mimeType: string; size: number } | null> {
  const file = formData.get(fieldName);
  if (!file || !(file instanceof File)) return null;

  const buffer = Buffer.from(await file.arrayBuffer());
  return {
    buffer,
    originalName: file.name,
    mimeType: file.type,
    size: file.size,
  };
}
