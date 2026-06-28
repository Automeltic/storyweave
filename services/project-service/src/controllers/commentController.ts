import { Request, Response } from 'express';
import { createCommentSchema, generateUUID } from '@storyweave/shared';
import { query, queryOne } from '../models/database';

export async function createComment(req: Request, res: Response): Promise<void> {
  const parsed = createCommentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
    return;
  }

  const { projectId, sceneId, body } = parsed.data;
  const authorId = req.user!.id;

  const project = await queryOne('SELECT * FROM projects WHERE id = $1', [projectId]);
  if (!project) {
    res.status(404).json({ error: 'Project not found', code: 'NOT_FOUND' });
    return;
  }

  if (sceneId) {
    const scene = await queryOne('SELECT * FROM scenes WHERE id = $1', [sceneId]);
    if (!scene) {
      res.status(404).json({ error: 'Scene not found', code: 'NOT_FOUND' });
      return;
    }
  }

  const id = generateUUID();
  const comment = await queryOne(
    `INSERT INTO comments (id, project_id, scene_id, author_id, body)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [id, projectId, sceneId || null, authorId, body]
  );

  res.status(201).json(comment);
}

export async function listComments(req: Request, res: Response): Promise<void> {
  const { projectId, sceneId } = req.query;

  if (projectId) {
    const comments = await query(
      `SELECT c.*, u.email as author_email, u.display_name as author_name
       FROM comments c
       LEFT JOIN users u ON c.author_id = u.id
       WHERE c.project_id = $1
       ORDER BY c.created_at DESC`,
      [projectId]
    );
    res.json({ comments });
    return;
  }

  if (sceneId) {
    const comments = await query(
      `SELECT c.*, u.email as author_email, u.display_name as author_name
       FROM comments c
       LEFT JOIN users u ON c.author_id = u.id
       WHERE c.scene_id = $1
       ORDER BY c.created_at DESC`,
      [sceneId]
    );
    res.json({ comments });
    return;
  }

  res.status(400).json({ error: 'projectId or sceneId query param required', code: 'VALIDATION_ERROR' });
}

export async function deleteComment(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const comment = await queryOne('SELECT * FROM comments WHERE id = $1', [id]);
  if (!comment) {
    res.status(404).json({ error: 'Comment not found', code: 'NOT_FOUND' });
    return;
  }

  if (comment.author_id !== req.user!.id) {
    res.status(403).json({ error: 'Forbidden', code: 'FORBIDDEN' });
    return;
  }

  await query('DELETE FROM comments WHERE id = $1', [id]);
  res.status(204).send();
}
