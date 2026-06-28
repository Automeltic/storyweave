import { Request, Response } from 'express';
import {
  listNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  createNotification,
} from '../services/notificationService';

export async function listNotificationsHandler(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user!.userId;
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));

    const result = await listNotifications(userId, page, limit);
    res.json(result);
  } catch (error) {
    console.error('Error listing notifications:', error);
    res.status(500).json({ error: 'Failed to list notifications' });
  }
}

export async function getUnreadCountHandler(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user!.userId;
    const count = await getUnreadCount(userId);
    res.json({ unreadCount: count });
  } catch (error) {
    console.error('Error getting unread count:', error);
    res.status(500).json({ error: 'Failed to get unread count' });
  }
}

export async function markAsReadHandler(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;

    if (!id) {
      res.status(400).json({ error: 'Notification ID is required' });
      return;
    }

    const notification = await markAsRead(id, userId);

    if (!notification) {
      res.status(404).json({ error: 'Notification not found' });
      return;
    }

    res.json(notification);
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
}

export async function markAllAsReadHandler(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user!.userId;
    const updatedCount = await markAllAsRead(userId);
    res.json({ message: 'All notifications marked as read', updatedCount });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ error: 'Failed to mark all notifications as read' });
  }
}

export async function sendNotificationHandler(req: Request, res: Response): Promise<void> {
  try {
    const { userId, type, title, body, data } = req.body;

    if (!userId || !type || !title || !body) {
      res.status(400).json({ error: 'userId, type, title, and body are required' });
      return;
    }

    const validTypes = ['invite', 'comment', 'export', 'collaborator_joined', 'project_updated', 'system'];
    if (!validTypes.includes(type)) {
      res.status(400).json({
        error: `Invalid type. Must be one of: ${validTypes.join(', ')}`,
      });
      return;
    }

    const notification = await createNotification(userId, type, title, body, data || {});
    res.status(201).json(notification);
  } catch (error) {
    console.error('Error sending notification:', error);
    res.status(500).json({ error: 'Failed to send notification' });
  }
}
