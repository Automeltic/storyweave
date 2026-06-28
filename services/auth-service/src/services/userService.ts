import { query } from '../models/database';

export interface User {
  id: string;
  email: string;
  password_hash: string | null;
  display_name: string;
  avatar_url: string | null;
  role: string;
  auth_provider: string;
  auth_provider_id: string | null;
  is_verified: boolean;
  refresh_token_version: number;
  last_login_at: Date | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export interface CreateUserData {
  email: string;
  password_hash?: string;
  display_name: string;
  avatar_url?: string;
  role?: string;
  auth_provider?: string;
  auth_provider_id?: string;
  is_verified?: boolean;
}

export async function createUser(data: CreateUserData): Promise<User> {
  const result = await query<User>(
    `INSERT INTO users (email, password_hash, display_name, avatar_url, role, auth_provider, auth_provider_id, is_verified)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      data.email,
      data.password_hash || null,
      data.display_name,
      data.avatar_url || null,
      data.role || 'user',
      data.auth_provider || 'local',
      data.auth_provider_id || null,
      data.is_verified || false,
    ]
  );
  return result.rows[0];
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const result = await query<User>(
    'SELECT * FROM users WHERE email = $1 AND deleted_at IS NULL',
    [email]
  );
  return result.rows[0] || null;
}

export async function findUserById(id: string): Promise<User | null> {
  const result = await query<User>(
    'SELECT * FROM users WHERE id = $1 AND deleted_at IS NULL',
    [id]
  );
  return result.rows[0] || null;
}

export async function findUserByOAuth(provider: string, providerId: string): Promise<User | null> {
  const result = await query<User>(
    'SELECT * FROM users WHERE auth_provider = $1 AND auth_provider_id = $2 AND deleted_at IS NULL',
    [provider, providerId]
  );
  return result.rows[0] || null;
}

export async function updateUser(id: string, data: Partial<Omit<User, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>>): Promise<User | null> {
  const fields: string[] = [];
  const values: any[] = [];
  let paramIndex = 1;

  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) {
      const snakeKey = key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
      fields.push(`${snakeKey} = $${paramIndex}`);
      values.push(value);
      paramIndex++;
    }
  }

  if (fields.length === 0) return findUserById(id);

  fields.push(`updated_at = NOW()`);
  values.push(id);

  const result = await query<User>(
    `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramIndex} AND deleted_at IS NULL RETURNING *`,
    values
  );
  return result.rows[0] || null;
}

export async function deleteUser(id: string): Promise<boolean> {
  const result = await query(
    'UPDATE users SET deleted_at = NOW() WHERE id = $1 AND deleted_at IS NULL',
    [id]
  );
  return (result.rowCount ?? 0) > 0;
}
