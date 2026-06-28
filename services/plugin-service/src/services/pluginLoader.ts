import { query } from '../models/database';

const DANGEROUS_PATTERNS = [
  { pattern: /\brequire\s*\(/g, name: 'require' },
  { pattern: /\bimport\s+/g, name: 'import statement' },
  { pattern: /\beval\s*\(/g, name: 'eval' },
  { pattern: /\bprocess\b/g, name: 'process' },
  { pattern: /\b__dirname\b/g, name: '__dirname' },
  { pattern: /\b__filename\b/g, name: '__filename' },
  { pattern: /\bglobal\b/g, name: 'global' },
  { pattern: /\bmodule\b/g, name: 'module' },
  { pattern: /\bexports\b/g, name: 'exports' },
  { pattern: /\bchild_process\b/g, name: 'child_process' },
  { pattern: /\bfs\b/g, name: 'fs' },
  { pattern: /\bnet\b/g, name: 'net' },
  { pattern: /\bcluster\b/g, name: 'cluster' },
  { pattern: /\bworker_threads\b/g, name: 'worker_threads' },
  { pattern: /new\s+Function\s*\(/g, name: 'new Function' },
  { pattern: /Reflect\./g, name: 'Reflect' },
  { pattern: /Proxy\s*\(/g, name: 'Proxy' },
];

export class PluginLoadError extends Error {
  public code: string;

  constructor(message: string, code: string = 'PLUGIN_LOAD_ERROR') {
    super(message);
    this.name = 'PluginLoadError';
    this.code = code;
  }
}

export interface PluginRecord {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  entry_point: string;
  permissions: string[];
  code: string;
  enabled: boolean;
  config: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export async function loadPluginCode(pluginId: string): Promise<PluginRecord> {
  const result = await query<PluginRecord>(
    'SELECT * FROM plugins WHERE id = $1',
    [pluginId]
  );

  if (result.rows.length === 0) {
    throw new PluginLoadError(`Plugin not found: ${pluginId}`, 'NOT_FOUND');
  }

  const plugin = result.rows[0];

  if (!plugin.enabled) {
    throw new PluginLoadError(`Plugin is disabled: ${plugin.name}`, 'DISABLED');
  }

  if (!plugin.code || plugin.code.trim().length === 0) {
    throw new PluginLoadError(`Plugin has no code: ${plugin.name}`, 'NO_CODE');
  }

  return plugin;
}

export function validatePluginCode(code: string): { valid: boolean; violations: string[] } {
  const violations: string[] = [];

  for (const { pattern, name } of DANGEROUS_PATTERNS) {
    if (pattern.test(code)) {
      violations.push(name);
      pattern.lastIndex = 0;
    }
  }

  return {
    valid: violations.length === 0,
    violations,
  };
}

export function getPluginEntryPoint(plugin: { entry_point: string }): string {
  return plugin.entry_point || 'run';
}

export function compilePlugin(
  plugin: { name: string; version: string; entry_point: string },
  code: string
): string {
  const entryPoint = plugin.entry_point || 'run';

  const wrappedCode = `
    const pluginInfo = {
      name: ${JSON.stringify(plugin.name)},
      version: ${JSON.stringify(plugin.version)},
    };

    ${code}

    if (typeof ${entryPoint} !== 'function') {
      throw new Error('Entry point "${entryPoint}" is not a function in plugin "${plugin.name}"');
    }

    return ${entryPoint};
  `;

  return wrappedCode;
}
