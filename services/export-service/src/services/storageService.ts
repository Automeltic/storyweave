import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { randomUUID } from 'crypto';

const readFile = promisify(fs.readFile);
const unlink = promisify(fs.unlink);

const EXPORT_BUCKET = process.env.EXPORT_BUCKET || 'storyweave-exports';
const EXPORT_DIR = process.env.EXPORT_DIR || path.join(process.cwd(), 'exports');
const S3_ENDPOINT = process.env.S3_ENDPOINT || 'http://localhost:9000';
const S3_ACCESS_KEY = process.env.S3_ACCESS_KEY || 'minioadmin';
const S3_SECRET_KEY = process.env.S3_SECRET_KEY || 'minioadmin';
const S3_REGION = process.env.S3_REGION || 'us-east-1';
const DOWNLOAD_BASE_URL = process.env.DOWNLOAD_BASE_URL || `http://localhost:4005/export`;

let s3Client: any = null;

function getS3Client() {
  if (s3Client) return s3Client;

  const { S3Client } = require('@aws-sdk/client-s3') as any;
  const { getSignedUrl } = require('@aws-sdk/s3-request-presigner') as any;
  const { PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3') as any;

  s3Client = {
    client: new S3Client({
      region: S3_REGION,
      endpoint: S3_ENDPOINT,
      forcePathStyle: true,
      credentials: {
        accessKeyId: S3_ACCESS_KEY,
        secretAccessKey: S3_SECRET_KEY,
      },
    }),
    PutObjectCommand,
    GetObjectCommand,
    DeleteObjectCommand,
    getSignedUrl,
  };

  return s3Client;
}

export async function uploadToS3(filePath: string, key: string): Promise<string> {
  const s3 = getS3Client();
  const fileContent = await readFile(filePath);

  const command = new s3.PutObjectCommand({
    Bucket: EXPORT_BUCKET,
    Key: key,
    Body: fileContent,
    ContentType: getContentType(path.extname(filePath)),
  });

  await s3.client.send(command);

  return key;
}

export async function getDownloadUrl(key: string, expiresIn: number = 3600): Promise<string> {
  const s3 = getS3Client();

  const command = new s3.GetObjectCommand({
    Bucket: EXPORT_BUCKET,
    Key: key,
  });

  try {
    const url = await s3.getSignedUrl(s3.client, command, { expiresIn });
    return url;
  } catch {
    return `${DOWNLOAD_BASE_URL}/download/${key}`;
  }
}

export async function deleteFromS3(key: string): Promise<void> {
  const s3 = getS3Client();

  const command = new s3.DeleteObjectCommand({
    Bucket: EXPORT_BUCKET,
    Key: key,
  });

  await s3.client.send(command);
}

export async function saveToLocal(filePath: string, content: string | Buffer): Promise<string> {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(filePath, content);
  return filePath;
}

export async function cleanupLocalFile(filePath: string): Promise<void> {
  try {
    await unlink(filePath);
  } catch (err) {
    console.warn(`Failed to clean up file ${filePath}:`, err);
  }
}

export function generateStorageKey(projectId: string, format: string): string {
  const id = randomUUID().replace(/-/g, '').slice(0, 12);
  const ext = getExtension(format);
  return `exports/${projectId}/${id}.${ext}`;
}

function getExtension(format: string): string {
  const map: Record<string, string> = {
    epub: 'epub',
    twine: 'html',
    ink: 'ink',
    html: 'html',
    json: 'json',
    pdf: 'pdf',
  };
  return map[format] || format;
}

function getContentType(ext: string): string {
  const map: Record<string, string> = {
    '.epub': 'application/epub+zip',
    '.html': 'text/html',
    '.ink': 'text/plain',
    '.json': 'application/json',
    '.pdf': 'application/pdf',
  };
  return map[ext] || 'application/octet-stream';
}
