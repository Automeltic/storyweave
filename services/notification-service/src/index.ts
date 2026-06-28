import express, { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import { initializeDatabase } from './models/database';
import { authenticate, requireAdmin } from './middleware/auth';
import { websocketNotifier } from './services/websocketNotifier';
import {
  listNotificationsHandler,
  getUnreadCountHandler,
  markAsReadHandler,
  markAllAsReadHandler,
  sendNotificationHandler,
} from './controllers/notificationController';

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || '4007', 10);

app.use(express.json());

app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'notification-service',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.get('/notifications', authenticate, listNotificationsHandler);
app.get('/notifications/unread-count', authenticate, getUnreadCountHandler);
app.put('/notifications/:id/read', authenticate, markAsReadHandler);
app.put('/notifications/read-all', authenticate, markAllAsReadHandler);
app.post('/notifications/send', authenticate, requireAdmin, sendNotificationHandler);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong' : err.message,
  });
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

async function start(): Promise<void> {
  try {
    await initializeDatabase();
    console.log('Database initialized');

    await websocketNotifier.connect();
    console.log('WebSocket notifier connected');

    app.listen(PORT, () => {
      console.log(`Notification service running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start notification service:', error);
    process.exit(1);
  }
}

start();

export default app;
