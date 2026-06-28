import { Request, Response } from 'express';
import { createVersionSchema, generateUUID } from '@storyweave/shared';
import { query, queryOne } from '../models/database';

function arrayToMap(arr: any[], key: string = 'id'): Record<string, any> {
  const map: Record<string, any> = {};
  for (const item of arr || []) {
    map[item[key]] = item;
  }
  return map;
}

function diffArrays(oldArr: any[], newArr: any[], key: string = 'id'): any {
  const oldMap = arrayToMap(oldArr, key);
  const newMap = arrayToMap(newArr, key);
  const added: any[] = [];
  const removed: any[] = [];
  const changed: any[] = [];

  for (const id of Object.keys(newMap)) {
    if (!(id in oldMap)) {
      added.push(newMap[id]);
    } else if (JSON.stringify(oldMap[id]) !== JSON.stringify(newMap[id])) {
      changed.push({ id, from: oldMap[id], to: newMap[id] });
    }
  }

  for (const id of Object.keys(oldMap)) {
    if (!(id in newMap)) {
      removed.push(oldMap[id]);
    }
  }

  return { added, removed, changed };
}

export async function createVersion(req: Request, res: Response): Promise<void> {
  const parsed = createVersionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
    return;
  }

  const { projectId, message } = parsed.data;
  const userId = req.user!.id;

  const project = await queryOne('SELECT * FROM projects WHERE id = $1', [projectId]);
  if (!project) {
    res.status(404).json({ error: 'Project not found', code: 'NOT_FOUND' });
    return;
  }

  const scenes = await query('SELECT * FROM scenes WHERE project_id = $1 ORDER BY created_at', [projectId]);
  const branches = await query(
    `SELECT b.* FROM branches b JOIN scenes s ON b.scene_id = s.id WHERE s.project_id = $1 ORDER BY b.priority`,
    [projectId]
  );
  const conditions = await query(
    `SELECT c.* FROM conditions c
     LEFT JOIN branches b ON c.branch_id = b.id
     LEFT JOIN scenes s ON c.scene_id = s.id
     WHERE s.project_id = $1 OR b.scene_id IN (SELECT id FROM scenes WHERE project_id = $1)`,
    [projectId]
  );
  const variables = await query('SELECT * FROM variables WHERE project_id = $1', [projectId]);

  const snapshot = { scenes, branches, conditions, variables };

  const id = generateUUID();
  const version = await queryOne(
    `INSERT INTO versions (id, project_id, snapshot, message, created_by)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [id, projectId, JSON.stringify(snapshot), message, userId]
  );

  res.status(201).json(version);
}

export async function listVersions(req: Request, res: Response): Promise<void> {
  const { projectId } = req.params;
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const offset = (page - 1) * limit;

  const versions = await query(
    `SELECT id, project_id, message, created_by, created_at FROM versions
     WHERE project_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
    [projectId, limit, offset]
  );

  const countResult = await queryOne(
    'SELECT COUNT(*) as total FROM versions WHERE project_id = $1',
    [projectId]
  );

  res.json({ versions, total: parseInt(countResult?.total || '0'), page, limit });
}

export async function getVersion(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const version = await queryOne('SELECT * FROM versions WHERE id = $1', [id]);
  if (!version) {
    res.status(404).json({ error: 'Version not found', code: 'NOT_FOUND' });
    return;
  }

  res.json(version);
}

export async function restoreVersion(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const version = await queryOne('SELECT * FROM versions WHERE id = $1', [id]);
  if (!version) {
    res.status(404).json({ error: 'Version not found', code: 'NOT_FOUND' });
    return;
  }

  const snapshot = typeof version.snapshot === 'string' ? JSON.parse(version.snapshot) : version.snapshot;
  const projectId = version.project_id;

  const project = await queryOne('SELECT * FROM projects WHERE id = $1', [projectId]);
  if (!project) {
    res.status(404).json({ error: 'Project not found', code: 'NOT_FOUND' });
    return;
  }

  await query('DELETE FROM conditions WHERE branch_id IN (SELECT id FROM branches WHERE scene_id IN (SELECT id FROM scenes WHERE project_id = $1))', [projectId]);
  await query('DELETE FROM conditions WHERE scene_id IN (SELECT id FROM scenes WHERE project_id = $1)', [projectId]);
  await query('DELETE FROM branches WHERE scene_id IN (SELECT id FROM scenes WHERE project_id = $1)', [projectId]);
  await query('DELETE FROM scenes WHERE project_id = $1', [projectId]);
  await query('DELETE FROM variables WHERE project_id = $1', [projectId]);

  for (const scene of snapshot.scenes || []) {
    await query(
      `INSERT INTO scenes (id, project_id, title, content, position_x, position_y, is_start, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [scene.id, projectId, scene.title, JSON.stringify(scene.content), scene.position_x, scene.position_y, scene.is_start, scene.created_at, scene.updated_at]
    );
  }

  for (const branch of snapshot.branches || []) {
    await query(
      `INSERT INTO branches (id, scene_id, target_scene_id, label, priority, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [branch.id, branch.scene_id, branch.target_scene_id, branch.label, branch.priority, branch.created_at]
    );
  }

  for (const condition of snapshot.conditions || []) {
    await query(
      `INSERT INTO conditions (id, branch_id, scene_id, variable_name, operator, value, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [condition.id, condition.branch_id, condition.scene_id, condition.variable_name, condition.operator, JSON.stringify(condition.value), condition.created_at]
    );
  }

  for (const variable of snapshot.variables || []) {
    await query(
      `INSERT INTO variables (id, project_id, name, type, default_value, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [variable.id, projectId, variable.name, variable.type, JSON.stringify(variable.default_value), variable.created_at]
    );
  }

  await query('UPDATE projects SET updated_at = NOW() WHERE id = $1', [projectId]);

  res.json({ message: 'Version restored successfully', projectId });
}

export async function diffVersions(req: Request, res: Response): Promise<void> {
  const { id1, id2 } = req.query;

  if (!id1 || !id2) {
    res.status(400).json({ error: 'id1 and id2 query params required', code: 'VALIDATION_ERROR' });
    return;
  }

  const version1 = await queryOne('SELECT * FROM versions WHERE id = $1', [id1]);
  const version2 = await queryOne('SELECT * FROM versions WHERE id = $1', [id2]);

  if (!version1 || !version2) {
    res.status(404).json({ error: 'One or both versions not found', code: 'NOT_FOUND' });
    return;
  }

  const snap1 = typeof version1.snapshot === 'string' ? JSON.parse(version1.snapshot) : version1.snapshot;
  const snap2 = typeof version2.snapshot === 'string' ? JSON.parse(version2.snapshot) : version2.snapshot;

  const diff = {
    scenes: diffArrays(snap1.scenes || [], snap2.scenes || []),
    branches: diffArrays(snap1.branches || [], snap2.branches || []),
    conditions: diffArrays(snap1.conditions || [], snap2.conditions || []),
    variables: diffArrays(snap1.variables || [], snap2.variables || []),
  };

  res.json({ version1: version1.id, version2: version2.id, diff });
}
