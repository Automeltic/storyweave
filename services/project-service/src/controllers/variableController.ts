import { Request, Response } from 'express';
import { createVariableSchema, generateUUID } from '@storyweave/shared';
import { query, queryOne } from '../models/database';

export async function createVariable(req: Request, res: Response): Promise<void> {
  const parsed = createVariableSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
    return;
  }

  const { projectId, name, type, defaultValue } = parsed.data;

  const project = await queryOne('SELECT * FROM projects WHERE id = $1', [projectId]);
  if (!project) {
    res.status(404).json({ error: 'Project not found', code: 'NOT_FOUND' });
    return;
  }

  const id = generateUUID();
  const variable = await queryOne(
    `INSERT INTO variables (id, project_id, name, type, default_value)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [id, projectId, name, type, JSON.stringify(defaultValue ?? null)]
  );

  res.status(201).json(variable);
}

export async function updateVariable(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const variable = await queryOne('SELECT * FROM variables WHERE id = $1', [id]);
  if (!variable) {
    res.status(404).json({ error: 'Variable not found', code: 'NOT_FOUND' });
    return;
  }

  const { name, type, defaultValue } = req.body;
  const fields: string[] = [];
  const values: any[] = [];
  let idx = 1;

  if (name !== undefined) { fields.push(`name = $${idx++}`); values.push(name); }
  if (type !== undefined) { fields.push(`type = $${idx++}`); values.push(type); }
  if (defaultValue !== undefined) { fields.push(`default_value = $${idx++}`); values.push(JSON.stringify(defaultValue)); }

  if (fields.length === 0) {
    res.json(variable);
    return;
  }

  values.push(id);
  const updated = await queryOne(
    `UPDATE variables SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
    values
  );
  res.json(updated);
}

export async function deleteVariable(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const variable = await queryOne('SELECT * FROM variables WHERE id = $1', [id]);
  if (!variable) {
    res.status(404).json({ error: 'Variable not found', code: 'NOT_FOUND' });
    return;
  }

  await query('DELETE FROM variables WHERE id = $1', [id]);
  res.status(204).send();
}

export async function listVariables(req: Request, res: Response): Promise<void> {
  const { projectId } = req.params;
  const variables = await query(
    'SELECT * FROM variables WHERE project_id = $1 ORDER BY name',
    [projectId]
  );
  res.json({ variables });
}
