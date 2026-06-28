import { Request, Response } from 'express';
import { createSceneSchema, updateSceneSchema, generateUUID } from '@storyweave/shared';
import { query, queryOne } from '../models/database';

export async function createScene(req: Request, res: Response): Promise<void> {
  const parsed = createSceneSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
    return;
  }

  const { projectId, title, positionX, positionY } = parsed.data;
  const id = generateUUID();

  const project = await queryOne('SELECT * FROM projects WHERE id = $1', [projectId]);
  if (!project) {
    res.status(404).json({ error: 'Project not found', code: 'NOT_FOUND' });
    return;
  }

  const scene = await queryOne(
    `INSERT INTO scenes (id, project_id, title, position_x, position_y)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [id, projectId, title, positionX ?? 0, positionY ?? 0]
  );

  res.status(201).json(scene);
}

export async function getScene(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const scene = await queryOne('SELECT * FROM scenes WHERE id = $1', [id]);
  if (!scene) {
    res.status(404).json({ error: 'Scene not found', code: 'NOT_FOUND' });
    return;
  }

  const branches = await query('SELECT * FROM branches WHERE scene_id = $1 ORDER BY priority', [id]);
  const conditions = await query('SELECT * FROM conditions WHERE scene_id = $1', [id]);

  res.json({ ...scene, branches, conditions });
}

export async function updateScene(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const parsed = updateSceneSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
    return;
  }

  const scene = await queryOne('SELECT * FROM scenes WHERE id = $1', [id]);
  if (!scene) {
    res.status(404).json({ error: 'Scene not found', code: 'NOT_FOUND' });
    return;
  }

  const { title, content, positionX, positionY, isStart } = parsed.data;
  const fields: string[] = [];
  const values: any[] = [];
  let idx = 1;

  if (title !== undefined) { fields.push(`title = $${idx++}`); values.push(title); }
  if (content !== undefined) { fields.push(`content = $${idx++}`); values.push(JSON.stringify(content)); }
  if (positionX !== undefined) { fields.push(`position_x = $${idx++}`); values.push(positionX); }
  if (positionY !== undefined) { fields.push(`position_y = $${idx++}`); values.push(positionY); }
  if (isStart !== undefined) { fields.push(`is_start = $${idx++}`); values.push(isStart); }

  if (fields.length === 0) {
    res.json(scene);
    return;
  }

  fields.push(`updated_at = NOW()`);
  values.push(id);

  const updated = await queryOne(
    `UPDATE scenes SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
    values
  );
  res.json(updated);
}

export async function deleteScene(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const scene = await queryOne('SELECT * FROM scenes WHERE id = $1', [id]);
  if (!scene) {
    res.status(404).json({ error: 'Scene not found', code: 'NOT_FOUND' });
    return;
  }

  await query('DELETE FROM scenes WHERE id = $1', [id]);
  res.status(204).send();
}

export async function listScenes(req: Request, res: Response): Promise<void> {
  const { projectId } = req.params;
  const scenes = await query(
    'SELECT * FROM scenes WHERE project_id = $1 ORDER BY position_y, position_x, created_at',
    [projectId]
  );
  res.json({ scenes });
}
