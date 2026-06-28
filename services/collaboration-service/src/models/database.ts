import { Pool, QueryResult, QueryResultRow } from "pg";

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "5432", 10),
  database: process.env.DB_NAME || "storyweave",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on("error", (err) => {
  console.error("Unexpected error on idle client:", err);
});

export async function query<T extends QueryResultRow = any>(
  text: string,
  params?: any[]
): Promise<QueryResult<T>> {
  const client = await pool.connect();
  try {
    const result = await client.query<T>(text, params);
    return result;
  } finally {
    client.release();
  }
}

export async function getProjectCollaborators(projectId: string): Promise<string[]> {
  const result = await query<{ user_id: string }>(
    "SELECT user_id FROM project_collaborators WHERE project_id = $1",
    [projectId]
  );
  return result.rows.map((row) => row.user_id);
}

export async function isProjectCollaborator(projectId: string, userId: string): Promise<boolean> {
  const result = await query(
    "SELECT 1 FROM project_collaborators WHERE project_id = $1 AND user_id = $2 LIMIT 1",
    [projectId, userId]
  );
  return result.rowCount !== null && result.rowCount > 0;
}

export async function getUserProjects(userId: string): Promise<string[]> {
  const result = await query<{ project_id: string }>(
    "SELECT project_id FROM project_collaborators WHERE user_id = $1",
    [userId]
  );
  return result.rows.map((row) => row.project_id);
}

export async function getProjectOwner(projectId: string): Promise<string | null> {
  const result = await query<{ owner_id: string }>(
    "SELECT owner_id FROM projects WHERE id = $1 LIMIT 1",
    [projectId]
  );
  return result.rows.length > 0 ? result.rows[0].owner_id : null;
}

export default pool;
