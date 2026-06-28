import express, { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import { initializeDatabase } from './models/database';
import { authMiddleware } from './middleware/auth';
import {
  registerPlugin,
  listPlugins,
  getPlugin,
  updatePlugin,
  deletePlugin,
  executePlugin,
  togglePlugin,
} from './controllers/pluginController';

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PLUGIN_SERVICE_PORT || '4006', 10);

app.use(express.json({ limit: '5mb' }));

app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'plugin-service',
    timestamp: new Date().toISOString(),
  });
});

app.post('/plugins/register', authMiddleware, registerPlugin);
app.get('/plugins', authMiddleware, listPlugins);
app.get('/plugins/:id', authMiddleware, getPlugin);
app.put('/plugins/:id', authMiddleware, updatePlugin);
app.delete('/plugins/:id', authMiddleware, deletePlugin);
app.post('/plugins/:id/execute', authMiddleware, executePlugin);
app.post('/plugins/:id/toggle', authMiddleware, togglePlugin);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

async function start(): Promise<void> {
  try {
    await initializeDatabase();
    console.log('Database initialized successfully');

    app.listen(PORT, () => {
      console.log(`Plugin service running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start plugin service:', err);
    process.exit(1);
  }
}

start();

export default app;
