import express, { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import { authenticate, AuthRequest } from './middleware/auth';
import { generateJSON, evaluate, validate, preview } from './controllers/engineController';
import { initializeTables } from './models/database';

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || '4003', 10);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'story-engine-service',
    timestamp: new Date().toISOString(),
  });
});

app.post('/engine/generate-json', authenticate, generateJSON);
app.post('/engine/evaluate', authenticate, evaluate);
app.post('/engine/validate', authenticate, validate);
app.get('/engine/preview/:projectId', authenticate, preview);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message,
  });
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

async function start(): Promise<void> {
  try {
    await initializeTables();
    app.listen(PORT, () => {
      console.log(`Story Engine Service running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();

export default app;
