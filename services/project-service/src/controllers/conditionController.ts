import { Request, Response } from 'express';
import { createConditionSchema, updateConditionSchema, generateUUID } from '@storyweave/shared';
import { query, queryOne } from '../models/database';

export async function createCondition(req: Request, res: Response): Promise<void> {
  const parsed = createConditionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
    return;
  }

  const { branchId, sceneId, variableName, operator, value } = parsed.data;

  if (!branchId && !sceneId) {
    res.status(400).json({ error: 'Either branchId or sceneId is required', code: 'VALIDATION_ERROR' });
    return;
  }

  if (branchId) {
    const branch = await queryOne('SELECT * FROM branches WHERE id = $1', [branchId]);
    if (!branch) {
      res.status(404).json({ error: 'Branch not found', code: 'NOT_FOUND' });
      return;
    }
  }

  if (sceneId) {
    const scene = await queryOne('SELECT * FROM scenes WHERE id = $1', [sceneId]);
    if (!scene) {
      res.status(404).json({ error: 'Scene not found', code: 'NOT_FOUND' });
      return;
    }
  }

  const id = generateUUID();
  const condition = await queryOne(
    `INSERT INTO conditions (id, branch_id, scene_id, variable_name, operator, value)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [id, branchId || null, sceneId || null, variableName, operator, JSON.stringify(value)]
  );

  res.status(201).json(condition);
}

export async function updateCondition(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const parsed = updateConditionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
    return;
  }

  const condition = await queryOne('SELECT * FROM conditions WHERE id = $1', [id]);
  if (!condition) {
    res.status(404).json({ error: 'Condition not found', code: 'NOT_FOUND' });
    return;
  }

  const { variableName, operator, value } = parsed.data;
  const fields: string[] = [];
  const values: any[] = [];
  let idx = 1;

  if (variableName !== undefined) { fields.push(`variable_name = $${idx++}`); values.push(variableName); }
  if (operator !== undefined) { fields.push(`operator = $${idx++}`); values.push(operator); }
  if (value !== undefined) { fields.push(`value = $${idx++}`); values.push(JSON.stringify(value)); }

  if (fields.length === 0) {
    res.json(condition);
    return;
  }

  values.push(id);
  const updated = await queryOne(
    `UPDATE conditions SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
    values
  );
  res.json(updated);
}

export async function deleteCondition(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const condition = await queryOne('SELECT * FROM conditions WHERE id = $1', [id]);
  if (!condition) {
    res.status(404).json({ error: 'Condition not found', code: 'NOT_FOUND' });
    return;
  }

  await query('DELETE FROM conditions WHERE id = $1', [id]);
  res.status(204).send();
}

export async function listConditions(req: Request, res: Response): Promise<void> {
  const { branchId, sceneId } = req.query;

  if (branchId) {
    const conditions = await query('SELECT * FROM conditions WHERE branch_id = $1', [branchId]);
    res.json({ conditions });
    return;
  }

  if (sceneId) {
    const conditions = await query('SELECT * FROM conditions WHERE scene_id = $1', [sceneId]);
    res.json({ conditions });
    return;
  }

  res.status(400).json({ error: 'branchId or sceneId query param required', code: 'VALIDATION_ERROR' });
}
