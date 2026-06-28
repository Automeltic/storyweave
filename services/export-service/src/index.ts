import express from 'express';
import dotenv from 'dotenv';
import { initializeDatabase } from './models/database';
import { connect as connectQueue, consumeExportJobs } from './services/messageQueue';
import { processExportJob } from './services/exportOrchestrator';
import { authenticate } from './middleware/auth';
import { startExport, getExportStatus, downloadExport } from './controllers/exportController';

dotenv.config();

const PORT = parseInt(process.env.PORT || '4005', 10);
const app = express();

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'export-service',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.post('/export', authenticate, startExport);
app.get('/export/:jobId', authenticate, getExportStatus);
app.get('/export/:jobId/download', authenticate, downloadExport);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

async function start(): Promise<void> {
  try {
    await initializeDatabase();
    console.log('Database initialized');

    await connectQueue();
    console.log('Message queue connected');

    await consumeExportJobs(async (job) => {
      console.log(`Processing export job ${job.jobId} for project ${job.projectId} (${job.format})`);
      await processExportJob(job);
    });
    console.log('Export job consumer started');

    app.listen(PORT, () => {
      console.log(`Export service running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start export service:', err);
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down...');
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down...');
  process.exit(0);
});

start();

export default app;
