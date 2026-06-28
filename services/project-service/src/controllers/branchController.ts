import { Request, Response } from 'express';
import { createBranchSchema, updateBranchSchema, generateUUID } from '@storyweave/shared';
import { query, queryOne } from '../models/database';

export async function createBranch(req: Request, res: Response): Promise<void> {
  const parsed = createBranchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
    return;
  }

  const { sceneId, targetSceneId, label, priority } = parsed.data;

  const scene = await queryOne('SELECT * FROM scenes WHERE id = $1', [sceneId]);
  if (!scene) {
    res.status(404).json({ error: 'Source scene not found', code: 'NOT_FOUND' });
    return;
  }

  const target = await queryOne('SELECT * FROM scenes WHERE id = $1', [targetSceneId]);
  if (!target) {
    res.status(404).json({ error: 'Target scene not found', code: 'NOT_FOUND' });
    return;
  }

  const id = generateUUID();
  const branch = await queryOne(
    `INSERT INTO branches (id, scene_id, target_scene_id, label, priority)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [id, sceneId, targetSceneId, label || null, priority ?? 0]
  );

  res.status(201).json(branch);
}

export async function updateBranch(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const parsed = updateBranchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
    return;
  }

  const branch = await queryOne('SELECT * FROM branches WHERE id = $1', [id]);
  if (!branch) {
    res.status(404).json({ error: 'Branch not found', code: 'NOT_FOUND' });
    return;
  }

  const { label, priority } = parsed.data;
  const fields: string[] = [];
  const values: any[] = [];
  let idx = 1;

  if (label !== undefined) { fields.push(`label = $${idx++}`); values.push(label); }
  if (priority !== undefined) { fields.push(`priority = $${idx++}`); values.push(priority); }

  if (fields.length === 0) {
    res.json(branch);
    return;
  }

  values.push(id);
  const updated = await queryOne(
    `UPDATE branches SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
    values
  );
  res.json(updated);
}

export async function deleteBranch(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const branch = await queryOne('SELECT * FROM branches WHERE id = $1', [id]);
  if (!branch) {
    res.status(404).json({ error: 'Branch not found', code: 'NOT_FOUND' });
    return;
  }

  await query('DELETE FROM branches WHERE id = $1', [id]);
  res.status(204).send();
}

export async function listBranches(req: Request, res: Response): Promise<void> {
  const { sceneId } = req.params;
  const branches = await query(
    'SELECT * FROM branches WHERE scene_id = $1 ORDER BY priority',
    [sceneId]
  );
  res.json({ branches });
}
