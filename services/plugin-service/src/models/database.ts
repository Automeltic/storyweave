import { Pool, QueryResult, QueryResultRow } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  host: process.env.PLUGIN_DB_HOST || 'localhost',
  port: parseInt(process.env.PLUGIN_DB_PORT || '5432', 10),
  database: process.env.PLUGIN_DB_NAME || 'storyweave_plugins',
  user: process.env.PLUGIN_DB_USER || 'postgres',
  password: process.env.PLUGIN_DB_PASSWORD || 'postgres',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('error', (err: Error) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

export async function initializeDatabase(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS plugins (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL UNIQUE,
        version VARCHAR(50) NOT NULL,
        description TEXT DEFAULT '',
        author VARCHAR(255) DEFAULT '',
        entry_point VARCHAR(255) NOT NULL,
        permissions TEXT[] DEFAULT '{}',
        code TEXT DEFAULT '',
        enabled BOOLEAN DEFAULT true,
        config JSONB DEFAULT '{}',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_plugins_name ON plugins(name);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_plugins_enabled ON plugins(enabled);
    `);
  } finally {
    client.release();
  }
}

export async function query<T extends QueryResultRow = any>(
  text: string,
  params?: any[]
): Promise<QueryResult<T>> {
  return pool.query<T>(text, params);
}

export async function getClient() {
  return pool.connect();
}

export default pool;
