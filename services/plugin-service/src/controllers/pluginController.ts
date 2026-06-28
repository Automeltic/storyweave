import { Response } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../middleware/auth';
import { query } from '../models/database';
import { executeInSandbox } from '../services/sandboxManager';
import { loadPluginCode, validatePluginCode, getPluginEntryPoint, compilePlugin, PluginLoadError } from '../services/pluginLoader';
import { validatePermissionRequest, checkPermissions } from '../services/permissionManager';

const registerSchema = z.object({
  name: z.string().min(1).max(255),
  version: z.string().min(1).max(50),
  description: z.string().max(2000).default(''),
  author: z.string().max(255).default(''),
  entryPoint: z.string().min(1).max(255),
  permissions: z.array(z.string()).default([]),
  code: z.string().default(''),
  config: z.record(z.unknown()).default({}),
});

const updateSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  version: z.string().min(1).max(50).optional(),
  description: z.string().max(2000).optional(),
  author: z.string().max(255).optional(),
  entryPoint: z.string().min(1).max(255).optional(),
  permissions: z.array(z.string()).optional(),
  code: z.string().optional(),
  config: z.record(z.unknown()).optional(),
});

const executeSchema = z.object({
  args: z.array(z.unknown()).default([]),
  context: z.record(z.unknown()).default({}),
});

export async function registerPlugin(req: AuthRequest, res: Response): Promise<void> {
  try {
    const parsed = registerSchema.parse(req.body);

    const permValidation = validatePermissionRequest(parsed.permissions);
    if (!permValidation.valid) {
      res.status(400).json({
        error: 'Invalid permissions',
        invalid: permValidation.invalid,
      });
      return;
    }

    if (parsed.code) {
      const codeValidation = validatePluginCode(parsed.code);
      if (!codeValidation.valid) {
        res.status(400).json({
          error: 'Plugin code contains dangerous patterns',
          violations: codeValidation.violations,
        });
        return;
      }
    }

    const result = await query(
      `INSERT INTO plugins (name, version, description, author, entry_point, permissions, code, config)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        parsed.name,
        parsed.version,
        parsed.description,
        parsed.author,
        parsed.entryPoint,
        parsed.permissions,
        parsed.code,
        JSON.stringify(parsed.config),
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation error', details: err.errors });
      return;
    }
    if ((err as any)?.code === '23505') {
      res.status(409).json({ error: 'Plugin with this name already exists' });
      return;
    }
    console.error('Error registering plugin:', err);
    res.status(500).json({ error: 'Failed to register plugin' });
  }
}

export async function listPlugins(req: AuthRequest, res: Response): Promise<void> {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
    const offset = (page - 1) * limit;
    const enabledFilter = req.query.enabled;

    let whereClause = '';
    const params: any[] = [];
    let paramIndex = 1;

    if (enabledFilter === 'true' || enabledFilter === 'false') {
      whereClause = `WHERE enabled = $${paramIndex}`;
      params.push(enabledFilter === 'true');
      paramIndex++;
    }

    const countResult = await query(
      `SELECT COUNT(*) FROM plugins ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count, 10);

    params.push(limit);
    params.push(offset);

    const result = await query(
      `SELECT id, name, version, description, author, entry_point, permissions, enabled, config, created_at, updated_at
       FROM plugins ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      params
    );

    res.json({
      plugins: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error('Error listing plugins:', err);
    res.status(500).json({ error: 'Failed to list plugins' });
  }
}

export async function getPlugin(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT id, name, version, description, author, entry_point, permissions, enabled, config, created_at, updated_at
       FROM plugins WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Plugin not found' });
      return;
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error getting plugin:', err);
    res.status(500).json({ error: 'Failed to get plugin' });
  }
}

export async function updatePlugin(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const parsed = updateSchema.parse(req.body);

    if (Object.keys(parsed).length === 0) {
      res.status(400).json({ error: 'No fields to update' });
      return;
    }

    if (parsed.permissions) {
      const permValidation = validatePermissionRequest(parsed.permissions);
      if (!permValidation.valid) {
        res.status(400).json({
          error: 'Invalid permissions',
          invalid: permValidation.invalid,
        });
        return;
      }
    }

    if (parsed.code) {
      const codeValidation = validatePluginCode(parsed.code);
      if (!codeValidation.valid) {
        res.status(400).json({
          error: 'Plugin code contains dangerous patterns',
          violations: codeValidation.violations,
        });
        return;
      }
    }

    const setClauses: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    const fieldMap: Record<string, string> = {
      name: 'name',
      version: 'version',
      description: 'description',
      author: 'author',
      entryPoint: 'entry_point',
      permissions: 'permissions',
      code: 'code',
      config: 'config',
    };

    for (const [key, value] of Object.entries(parsed)) {
      const dbField = fieldMap[key];
      if (dbField && value !== undefined) {
        setClauses.push(`${dbField} = $${paramIndex}`);
        values.push(key === 'config' ? JSON.stringify(value) : value);
        paramIndex++;
      }
    }

    if (setClauses.length === 0) {
      res.status(400).json({ error: 'No valid fields to update' });
      return;
    }

    setClauses.push(`updated_at = NOW()`);
    values.push(id);

    const result = await query(
      `UPDATE plugins SET ${setClauses.join(', ')} WHERE id = $${paramIndex}
       RETURNING id, name, version, description, author, entry_point, permissions, enabled, config, created_at, updated_at`,
      values
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Plugin not found' });
      return;
    }

    res.json(result.rows[0]);
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation error', details: err.errors });
      return;
    }
    console.error('Error updating plugin:', err);
    res.status(500).json({ error: 'Failed to update plugin' });
  }
}

export async function deletePlugin(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    const result = await query(
      'DELETE FROM plugins WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Plugin not found' });
      return;
    }

    res.json({ message: 'Plugin deleted successfully', id });
  } catch (err) {
    console.error('Error deleting plugin:', err);
    res.status(500).json({ error: 'Failed to delete plugin' });
  }
}

export async function executePlugin(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const parsed = executeSchema.parse(req.body);

    const plugin = await loadPluginCode(id);

    checkPermissions(plugin, plugin.permissions || []);

    const codeValidation = validatePluginCode(plugin.code);
    if (!codeValidation.valid) {
      res.status(400).json({
        error: 'Plugin code contains dangerous patterns',
        violations: codeValidation.violations,
      });
      return;
    }

    const entryPoint = getPluginEntryPoint(plugin);
    const compiledCode = compilePlugin(plugin, plugin.code);

    const sandboxContext = {
      ...parsed.context,
      args: parsed.args,
      pluginName: plugin.name,
      pluginVersion: plugin.version,
    };

    const result = await executeInSandbox(compiledCode, sandboxContext);

    res.json(result);
  } catch (err) {
    if (err instanceof PluginLoadError) {
      res.status(400).json({ error: err.message, code: err.code });
      return;
    }
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation error', details: err.errors });
      return;
    }
    if ((err as any)?.name === 'PermissionError') {
      res.status(403).json({ error: (err as Error).message });
      return;
    }
    if ((err as any)?.name === 'SandboxError') {
      res.status(400).json({
        error: (err as Error).message,
        code: (err as any).code,
      });
      return;
    }
    console.error('Error executing plugin:', err);
    res.status(500).json({ error: 'Failed to execute plugin' });
  }
}

export async function togglePlugin(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    const current = await query(
      'SELECT enabled FROM plugins WHERE id = $1',
      [id]
    );

    if (current.rows.length === 0) {
      res.status(404).json({ error: 'Plugin not found' });
      return;
    }

    const newEnabled = !current.rows[0].enabled;

    const result = await query(
      `UPDATE plugins SET enabled = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, name, version, description, author, entry_point, permissions, enabled, config, created_at, updated_at`,
      [newEnabled, id]
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error toggling plugin:', err);
    res.status(500).json({ error: 'Failed to toggle plugin' });
  }
}
