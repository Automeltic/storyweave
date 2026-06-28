import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { query } from '../models/database';
import { publishExportJob } from '../services/messageQueue';
import { getDownloadUrl } from '../services/storageService';

const startExportSchema = z.object({
  projectId: z.string().uuid(),
  format: z.enum(['epub', 'twine', 'ink', 'html', 'json', 'pdf']),
});

export async function startExport(req: Request, res: Response): Promise<void> {
  try {
    const validation = startExportSchema.safeParse(req.body);
    if (!validation.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: validation.error.issues.map(i => ({
          field: i.path.join('.'),
          message: i.message,
        })),
      });
      return;
    }

    const { projectId, format } = validation.data;
    const userId = req.user?.userId || 'anonymous';

    const projectResult = await query(
      'SELECT id, title, content FROM projects WHERE id = $1',
      [projectId]
    );

    if (projectResult.rows.length === 0) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const project = projectResult.rows[0];
    const storyJSON = typeof project.content === 'string'
      ? project.content
      : JSON.stringify(project.content);

    const jobId = uuidv4();

    await query(
      `INSERT INTO export_jobs (id, project_id, format, status)
       VALUES ($1, $2, $3, 'pending')`,
      [jobId, projectId, format]
    );

    await publishExportJob({
      jobId,
      projectId,
      format,
      storyJSON,
      userId,
    });

    res.status(202).json({
      jobId,
      status: 'pending',
      message: 'Export job queued',
      _links: {
        status: `/export/${jobId}`,
        download: `/export/${jobId}/download`,
      },
    });
  } catch (err) {
    console.error('Error starting export:', err);
    res.status(500).json({ error: 'Failed to start export job' });
  }
}

export async function getExportStatus(req: Request, res: Response): Promise<void> {
  try {
    const { jobId } = req.params;

    const result = await query(
      `SELECT id, project_id, format, status, download_url, error_message,
              created_at, updated_at, completed_at
       FROM export_jobs WHERE id = $1`,
      [jobId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Export job not found' });
      return;
    }

    const job = result.rows[0];

    const response: any = {
      jobId: job.id,
      projectId: job.project_id,
      format: job.format,
      status: job.status,
      createdAt: job.created_at,
      updatedAt: job.updated_at,
    };

    if (job.status === 'completed') {
      response.downloadUrl = job.download_url;
      response.completedAt = job.completed_at;
      response._links = {
        download: `/export/${jobId}/download`,
      };
    }

    if (job.status === 'failed') {
      response.error = job.error_message;
    }

    res.json(response);
  } catch (err) {
    console.error('Error getting export status:', err);
    res.status(500).json({ error: 'Failed to get export status' });
  }
}

export async function downloadExport(req: Request, res: Response): Promise<void> {
  try {
    const { jobId } = req.params;

    const result = await query(
      `SELECT id, status, download_url, format FROM export_jobs WHERE id = $1`,
      [jobId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Export job not found' });
      return;
    }

    const job = result.rows[0];

    if (job.status !== 'completed') {
      res.status(400).json({
        error: 'Export not ready',
        status: job.status,
        message: job.status === 'failed'
          ? 'Export job failed'
          : 'Export is still processing',
      });
      return;
    }

    if (!job.download_url) {
      try {
        const storageKey = `exports/${job.project_id}/${jobId}.${job.format}`;
        const url = await getDownloadUrl(storageKey);
        res.redirect(url);
      } catch {
        res.status(500).json({ error: 'Failed to generate download URL' });
      }
      return;
    }

    res.redirect(job.download_url);
  } catch (err) {
    console.error('Error downloading export:', err);
    res.status(500).json({ error: 'Failed to download export' });
  }
}
