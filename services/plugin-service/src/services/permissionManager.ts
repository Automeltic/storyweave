const ALLOWED_PERMISSIONS = [
  'read:projects',
  'write:projects',
  'read:scenes',
  'write:scenes',
  'export',
  'media:read',
  'media:write',
  'webhook',
] as const;

export type Permission = typeof ALLOWED_PERMISSIONS[number];

export class PermissionError extends Error {
  public missingPermissions: string[];

  constructor(missingPermissions: string[]) {
    super(`Missing required permissions: ${missingPermissions.join(', ')}`);
    this.name = 'PermissionError';
    this.missingPermissions = missingPermissions;
  }
}

export function validatePermissionRequest(permissions: string[]): { valid: boolean; invalid: string[] } {
  const invalid = permissions.filter(p => !ALLOWED_PERMISSIONS.includes(p as Permission));
  return {
    valid: invalid.length === 0,
    invalid,
  };
}

export function checkPermissions(
  plugin: { permissions?: string[] },
  requiredPermissions: string[]
): boolean {
  if (!plugin.permissions || plugin.permissions.length === 0) {
    return requiredPermissions.length === 0;
  }

  const missing = requiredPermissions.filter(
    required => !plugin.permissions!.includes(required)
  );

  if (missing.length > 0) {
    throw new PermissionError(missing);
  }

  return true;
}

export function getEffectivePermissions(plugin: { permissions?: string[] }): string[] {
  if (!plugin.permissions) {
    return [];
  }
  return plugin.permissions.filter(p => ALLOWED_PERMISSIONS.includes(p as Permission));
}

export { ALLOWED_PERMISSIONS };
