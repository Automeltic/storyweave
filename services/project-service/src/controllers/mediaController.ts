import { Request, Response } from 'express';
import multer from 'multer';
import { S3Client } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { generateUUID } from '@storyweave/shared';
import { query, queryOne } from '../models/database';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/', 'audio/', 'video/', 'application/pdf', 'text/'];
    if (allowed.some((t) => file.mimetype.startsWith(t))) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type'));
    }
  },
});

const s3Client = new S3Client({
  endpoint: process.env.S3_ENDPOINT || 'http://localhost:9000',
  region: process.env.S3_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID || 'minioadmin',
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || 'minioadmin',
  },
  forcePathStyle: true,
});

const BUCKET = process.env.S3_BUCKET || 'storyweave-media';

export { upload };

export async function uploadMedia(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ error: 'No file provided', code: 'VALIDATION_ERROR' });
    return;
  }

  const { projectId } = req.body;
  if (!projectId) {
    res.status(400).json({ error: 'projectId is required', code: 'VALIDATION_ERROR' });
    return;
  }

  const project = await queryOne('SELECT * FROM projects WHERE id = $1', [projectId]);
  if (!project) {
    res.status(404).json({ error: 'Project not found', code: 'NOT_FOUND' });
    return;
  }

  const id = generateUUID();
  const ext = req.file.originalname.split('.').pop() || 'bin';
  const s3Key = `projects/${projectId}/${id}.${ext}`;

  const uploader = new Upload({
    client: s3Client,
    params: {
      Bucket: BUCKET,
      Key: s3Key,
      Body: req.file.buffer,
      ContentType: req.file.mimetype,
    },
  });

  await uploader.done();

  const url = `${process.env.S3_ENDPOINT || 'http://localhost:9000'}/${BUCKET}/${s3Key}`;

  const media = await queryOne(
    `INSERT INTO media_assets (id, project_id, uploaded_by, filename, mime_type, size_bytes, s3_key, url)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [id, projectId, req.user!.id, req.file.originalname, req.file.mimetype, req.file.size, s3Key, url]
  );

  res.status(201).json(media);
}

export async function deleteMedia(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const media = await queryOne('SELECT * FROM media_assets WHERE id = $1', [id]);
  if (!media) {
    res.status(404).json({ error: 'Media not found', code: 'NOT_FOUND' });
    return;
  }

  try {
    const { DeleteObjectCommand } = await import('@aws-sdk/client-s3');
    await s3Client.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: media.s3_key }));
  } catch (err) {
    console.error('S3 delete error:', err);
  }

  await query('DELETE FROM media_assets WHERE id = $1', [id]);
  res.status(204).send();
}

export async function listMedia(req: Request, res: Response): Promise<void> {
  const { projectId } = req.params;
  const media = await query(
    'SELECT * FROM media_assets WHERE project_id = $1 ORDER BY created_at DESC',
    [projectId]
  );
  res.json({ media });
}
