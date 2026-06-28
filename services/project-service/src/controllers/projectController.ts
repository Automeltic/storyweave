import { Request, Response } from 'express';
import { createProjectSchema, updateProjectSchema, generateUUID } from '@storyweave/shared';
import { query, queryOne } from '../models/database';

export async function createProject(req: Request, res: Response): Promise<void> {
  const parsed = createProjectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
    return;
  }

  const { title, description } = parsed.data;
  const ownerId = req.user!.id;
  const id = generateUUID();

  await query(
    `INSERT INTO projects (id, owner_id, title, description) VALUES ($1, $2, $3, $4)`,
    [id, ownerId, title, description || null]
  );

  await query(
    `INSERT INTO project_collaborators (project_id, user_id, role) VALUES ($1, $2, 'owner')`,
    [id, ownerId]
  );

  const project = await queryOne('SELECT * FROM projects WHERE id = $1', [id]);
  res.status(201).json(project);
}

export async function getProject(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const project = await queryOne('SELECT * FROM projects WHERE id = $1', [id]);
  if (!project) {
    res.status(404).json({ error: 'Project not found', code: 'NOT_FOUND' });
    return;
  }

  const scenes = await query('SELECT * FROM scenes WHERE project_id = $1 ORDER BY created_at', [id]);
  const branches = await query(
    `SELECT b.* FROM branches b JOIN scenes s ON b.scene_id = s.id WHERE s.project_id = $1 ORDER BY b.priority`,
    [id]
  );
  const conditions = await query(
    `SELECT c.* FROM conditions c LEFT JOIN branches b ON c.branch_id = b.id LEFT JOIN scenes s ON c.scene_id = s.id WHERE s.project_id = $1 OR b.scene_id IN (SELECT id FROM scenes WHERE project_id = $1)`,
    [id]
  );
  const variables = await query('SELECT * FROM variables WHERE project_id = $1', [id]);

  res.json({ ...project, scenes, branches, conditions, variables });
}

export async function listProjects(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id;
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const offset = (page - 1) * limit;

  const rows = await query(
    `SELECT DISTINCT p.* FROM projects p
     LEFT JOIN project_collaborators pc ON p.id = pc.project_id
     WHERE p.owner_id = $1 OR pc.user_id = $1
     ORDER BY p.updated_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );

  const countResult = await queryOne(
    `SELECT COUNT(DISTINCT p.id) as total FROM projects p
     LEFT JOIN project_collaborators pc ON p.id = pc.project_id
     WHERE p.owner_id = $1 OR pc.user_id = $1`,
    [userId]
  );

  res.json({ projects: rows, total: parseInt(countResult?.total || '0'), page, limit });
}

export async function updateProject(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const parsed = updateProjectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
    return;
  }

  const project = await queryOne('SELECT * FROM projects WHERE id = $1', [id]);
  if (!project) {
    res.status(404).json({ error: 'Project not found', code: 'NOT_FOUND' });
    return;
  }
  if (project.owner_id !== req.user!.id) {
    res.status(403).json({ error: 'Forbidden', code: 'FORBIDDEN' });
    return;
  }

  const { title, description, isPublic } = parsed.data;
  const fields: string[] = [];
  const values: any[] = [];
  let idx = 1;

  if (title !== undefined) { fields.push(`title = $${idx++}`); values.push(title); }
  if (description !== undefined) { fields.push(`description = $${idx++}`); values.push(description); }
  if (isPublic !== undefined) { fields.push(`is_public = $${idx++}`); values.push(isPublic); }

  if (fields.length === 0) {
    res.json(project);
    return;
  }

  fields.push(`updated_at = NOW()`);
  values.push(id);

  const updated = await queryOne(
    `UPDATE projects SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
    values
  );
  res.json(updated);
}

export async function deleteProject(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const project = await queryOne('SELECT * FROM projects WHERE id = $1', [id]);
  if (!project) {
    res.status(404).json({ error: 'Project not found', code: 'NOT_FOUND' });
    return;
  }
  if (project.owner_id !== req.user!.id) {
    res.status(403).json({ error: 'Forbidden', code: 'FORBIDDEN' });
    return;
  }

  await query('DELETE FROM projects WHERE id = $1', [id]);
  res.status(204).send();
}

export async function searchProjects(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id;
  const q = req.query.q as string;
  if (!q || q.trim().length === 0) {
    res.json({ projects: [] });
    return;
  }

  const searchTerm = `%${q.trim()}%`;
  const rows = await query(
    `SELECT DISTINCT p.* FROM projects p
     LEFT JOIN project_collaborators pc ON p.id = pc.project_id
     WHERE (p.owner_id = $1 OR pc.user_id = $1)
       AND (p.title ILIKE $2 OR p.description ILIKE $2)
     ORDER BY p.updated_at DESC
     LIMIT 50`,
    [userId, searchTerm]
  );

  res.json({ projects: rows });
}
