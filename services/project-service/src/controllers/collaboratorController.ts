import { Request, Response } from 'express';
import { generateUUID } from '@storyweave/shared';
import { query, queryOne } from '../models/database';

export async function addCollaborator(req: Request, res: Response): Promise<void> {
  const { projectId } = req.params;
  const { email, role } = req.body;

  if (!email) {
    res.status(400).json({ error: 'Email is required', code: 'VALIDATION_ERROR' });
    return;
  }

  const project = await queryOne('SELECT * FROM projects WHERE id = $1', [projectId]);
  if (!project) {
    res.status(404).json({ error: 'Project not found', code: 'NOT_FOUND' });
    return;
  }

  if (project.owner_id !== req.user!.id) {
    res.status(403).json({ error: 'Only the owner can add collaborators', code: 'FORBIDDEN' });
    return;
  }

  const user = await queryOne('SELECT id, email, display_name FROM users WHERE email = $1', [email]);
  if (!user) {
    res.status(404).json({ error: 'User not found with that email', code: 'NOT_FOUND' });
    return;
  }

  const existing = await queryOne(
    'SELECT * FROM project_collaborators WHERE project_id = $1 AND user_id = $2',
    [projectId, user.id]
  );
  if (existing) {
    res.status(409).json({ error: 'User is already a collaborator', code: 'CONFLICT' });
    return;
  }

  await query(
    `INSERT INTO project_collaborators (project_id, user_id, role) VALUES ($1, $2, $3)`,
    [projectId, user.id, role || 'editor']
  );

  res.status(201).json({ projectId, userId: user.id, role: role || 'editor' });
}

export async function removeCollaborator(req: Request, res: Response): Promise<void> {
  const { projectId, userId } = req.params;

  const project = await queryOne('SELECT * FROM projects WHERE id = $1', [projectId]);
  if (!project) {
    res.status(404).json({ error: 'Project not found', code: 'NOT_FOUND' });
    return;
  }

  if (project.owner_id !== req.user!.id) {
    res.status(403).json({ error: 'Only the owner can remove collaborators', code: 'FORBIDDEN' });
    return;
  }

  await query(
    'DELETE FROM project_collaborators WHERE project_id = $1 AND user_id = $2',
    [projectId, userId]
  );

  res.status(204).send();
}

export async function updateCollaboratorRole(req: Request, res: Response): Promise<void> {
  const { projectId, userId } = req.params;
  const { role } = req.body;

  if (!role) {
    res.status(400).json({ error: 'Role is required', code: 'VALIDATION_ERROR' });
    return;
  }

  const project = await queryOne('SELECT * FROM projects WHERE id = $1', [projectId]);
  if (!project) {
    res.status(404).json({ error: 'Project not found', code: 'NOT_FOUND' });
    return;
  }

  if (project.owner_id !== req.user!.id) {
    res.status(403).json({ error: 'Only the owner can update collaborator roles', code: 'FORBIDDEN' });
    return;
  }

  const updated = await queryOne(
    `UPDATE project_collaborators SET role = $1 WHERE project_id = $2 AND user_id = $3 RETURNING *`,
    [role, projectId, userId]
  );

  if (!updated) {
    res.status(404).json({ error: 'Collaborator not found', code: 'NOT_FOUND' });
    return;
  }

  res.json(updated);
}

export async function listCollaborators(req: Request, res: Response): Promise<void> {
  const { projectId } = req.params;

  const project = await queryOne('SELECT * FROM projects WHERE id = $1', [projectId]);
  if (!project) {
    res.status(404).json({ error: 'Project not found', code: 'NOT_FOUND' });
    return;
  }

  const collaborators = await query(
    `SELECT pc.*, u.email, u.display_name, u.avatar_url
     FROM project_collaborators pc
     JOIN users u ON pc.user_id = u.id
     WHERE pc.project_id = $1`,
    [projectId]
  );

  res.json({ collaborators });
}
