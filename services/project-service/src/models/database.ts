import { Pool, PoolClient } from 'pg';

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: parseInt(process.env.PGPORT || '5432', 10),
  database: process.env.PGDATABASE || 'storyweave',
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'postgres',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('error', (err) => {
  console.error('Unexpected pool error:', err);
});

export async function query(text: string, params?: any[]): Promise<any[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(text, params);
    return result.rows;
  } finally {
    client.release();
  }
}

export async function queryOne(text: string, params?: any[]): Promise<any | null> {
  const rows = await query(text, params);
  return rows.length > 0 ? rows[0] : null;
}

export async function transaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function initializeDatabase(): Promise<void> {
  await query(`
    CREATE TABLE IF NOT EXISTS projects (
      id UUID PRIMARY KEY,
      owner_id UUID NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      thumbnail_url TEXT,
      is_public BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS project_collaborators (
      project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      user_id UUID NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'editor',
      joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (project_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS scenes (
      id UUID PRIMARY KEY,
      project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      title VARCHAR(255) NOT NULL,
      content JSONB NOT NULL DEFAULT '{}',
      position_x DOUBLE PRECISION NOT NULL DEFAULT 0,
      position_y DOUBLE PRECISION NOT NULL DEFAULT 0,
      is_start BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS branches (
      id UUID PRIMARY KEY,
      scene_id UUID NOT NULL REFERENCES scenes(id) ON DELETE CASCADE,
      target_scene_id UUID NOT NULL REFERENCES scenes(id) ON DELETE CASCADE,
      label VARCHAR(255),
      priority INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS conditions (
      id UUID PRIMARY KEY,
      branch_id UUID REFERENCES branches(id) ON DELETE CASCADE,
      scene_id UUID REFERENCES scenes(id) ON DELETE CASCADE,
      variable_name VARCHAR(255) NOT NULL,
      operator VARCHAR(20) NOT NULL,
      value JSONB NOT NULL DEFAULT 'null',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS variables (
      id UUID PRIMARY KEY,
      project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      name VARCHAR(255) NOT NULL,
      type VARCHAR(20) NOT NULL,
      default_value JSONB NOT NULL DEFAULT 'null',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS media_assets (
      id UUID PRIMARY KEY,
      project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      uploaded_by UUID NOT NULL,
      filename VARCHAR(255) NOT NULL,
      mime_type VARCHAR(100) NOT NULL,
      size_bytes BIGINT NOT NULL,
      s3_key VARCHAR(500) NOT NULL,
      url TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS versions (
      id UUID PRIMARY KEY,
      project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      snapshot JSONB NOT NULL,
      message VARCHAR(500) NOT NULL,
      created_by UUID NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS comments (
      id UUID PRIMARY KEY,
      project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      scene_id UUID REFERENCES scenes(id) ON DELETE CASCADE,
      author_id UUID NOT NULL,
      body TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`
    CREATE INDEX IF NOT EXISTS idx_projects_owner_id ON projects(owner_id);
    CREATE INDEX IF NOT EXISTS idx_project_collaborators_user_id ON project_collaborators(user_id);
    CREATE INDEX IF NOT EXISTS idx_scenes_project_id ON scenes(project_id);
    CREATE INDEX IF NOT EXISTS idx_branches_scene_id ON branches(scene_id);
    CREATE INDEX IF NOT EXISTS idx_branches_target_scene_id ON branches(target_scene_id);
    CREATE INDEX IF NOT EXISTS idx_conditions_branch_id ON conditions(branch_id);
    CREATE INDEX IF NOT EXISTS idx_conditions_scene_id ON conditions(scene_id);
    CREATE INDEX IF NOT EXISTS idx_variables_project_id ON variables(project_id);
    CREATE INDEX IF NOT EXISTS idx_media_assets_project_id ON media_assets(project_id);
    CREATE INDEX IF NOT EXISTS idx_versions_project_id ON versions(project_id);
    CREATE INDEX IF NOT EXISTS idx_comments_project_id ON comments(project_id);
    CREATE INDEX IF NOT EXISTS idx_comments_scene_id ON comments(scene_id);
    CREATE INDEX IF NOT EXISTS idx_projects_title_trgm ON projects USING gin (title gin_trgm_ops);
  `);

  console.log('Database tables and indexes initialized');
}

export default pool;
