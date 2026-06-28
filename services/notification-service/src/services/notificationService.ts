import { query } from '../models/database';
import { websocketNotifier } from './websocketNotifier';
import { sendInviteEmail, sendCommentEmail, sendExportReadyEmail } from './emailService';

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateNotificationInput {
  userId: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

export async function createNotification(
  userId: string,
  type: string,
  title: string,
  body: string,
  data: Record<string, unknown> = {}
): Promise<Notification> {
  const result = await query<Notification>(
    `INSERT INTO notifications (user_id, type, title, body, data)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, user_id as "userId", type, title, body, data, is_read as "isRead", created_at as "createdAt", updated_at as "updatedAt"`,
    [userId, type, title, body, JSON.stringify(data)]
  );

  const notification = result.rows[0];

  if (websocketNotifier.isUserConnected(userId)) {
    await websocketNotifier.emitNotification(userId, notification);
  }

  return notification;
}

export async function sendInviteNotification(
  projectId: string,
  inviterName: string,
  inviteeEmail: string
): Promise<Notification | null> {
  const userResult = await query<{ id: string; email: string }>(
    'SELECT id, email FROM users WHERE email = $1',
    [inviteeEmail]
  );

  if (userResult.rows.length === 0) {
    console.log(`User with email ${inviteeEmail} not found, sending email only`);
    await sendInviteEmail(
      inviteeEmail,
      inviterName,
      'a project',
      `${process.env.APP_URL || 'http://localhost:3000'}/invite?project=${projectId}`
    );
    return null;
  }

  const userId = userResult.rows[0].id;
  const projectResult = await query<{ name: string }>(
    'SELECT name FROM projects WHERE id = $1',
    [projectId]
  );
  const projectName = projectResult.rows[0]?.name || 'Unknown Project';

  const inviteLink = `${process.env.APP_URL || 'http://localhost:3000'}/invite?project=${projectId}`;

  const notification = await createNotification(
    userId,
    'invite',
    `Invitation to "${projectName}"`,
    `${inviterName} invited you to collaborate on "${projectName}"`,
    { projectId, inviterName, inviteLink }
  );

  await sendInviteEmail(inviteeEmail, inviterName, projectName, inviteLink);

  return notification;
}

export async function sendCommentNotification(
  projectId: string,
  sceneId: string,
  commentAuthor: string,
  commentBody: string,
  projectOwnerId: string
): Promise<Notification> {
  const projectResult = await query<{ name: string }>(
    'SELECT name FROM projects WHERE id = $1',
    [projectId]
  );
  const projectName = projectResult.rows[0]?.name || 'Unknown Project';

  const commentPreview = commentBody.length > 150
    ? commentBody.substring(0, 150) + '...'
    : commentBody;

  const projectLink = `${process.env.APP_URL || 'http://localhost:3000'}/project/${projectId}/scene/${sceneId}`;

  const notification = await createNotification(
    projectOwnerId,
    'comment',
    `New comment on "${projectName}"`,
    `${commentAuthor} commented: "${commentPreview}"`,
    { projectId, sceneId, commentAuthor, commentPreview, projectLink }
  );

  const ownerResult = await query<{ email: string }>(
    'SELECT email FROM users WHERE id = $1',
    [projectOwnerId]
  );

  if (ownerResult.rows.length > 0) {
    await sendCommentEmail(ownerResult.rows[0].email, commentAuthor, projectName, commentPreview, projectLink);
  }

  return notification;
}

export async function sendExportReadyNotification(
  projectId: string,
  userId: string,
  format: string,
  downloadUrl: string
): Promise<Notification> {
  const projectResult = await query<{ name: string }>(
    'SELECT name FROM projects WHERE id = $1',
    [projectId]
  );
  const projectName = projectResult.rows[0]?.name || 'Unknown Project';

  const notification = await createNotification(
    userId,
    'export',
    `Export ready: "${projectName}"`,
    `Your project "${projectName}" has been exported as ${format.toUpperCase()} and is ready for download.`,
    { projectId, format, downloadUrl }
  );

  const userResult = await query<{ email: string }>(
    'SELECT email FROM users WHERE id = $1',
    [userId]
  );

  if (userResult.rows.length > 0) {
    await sendExportReadyEmail(userResult.rows[0].email, projectName, format, downloadUrl);
  }

  return notification;
}

export async function sendCollaboratorJoinedNotification(
  projectId: string,
  newCollaboratorName: string,
  projectOwnerId: string
): Promise<Notification> {
  const projectResult = await query<{ name: string }>(
    'SELECT name FROM projects WHERE id = $1',
    [projectId]
  );
  const projectName = projectResult.rows[0]?.name || 'Unknown Project';

  const notification = await createNotification(
    projectOwnerId,
    'collaborator_joined',
    `New collaborator joined "${projectName}"`,
    `${newCollaboratorName} has joined your project "${projectName}" as a collaborator.`,
    { projectId, newCollaboratorName }
  );

  return notification;
}

export async function sendProjectUpdatedNotification(
  projectId: string,
  updaterName: string,
  projectName: string,
  collaborators: string[]
): Promise<void> {
  const notificationPromises = collaborators.map(async (collaboratorId) => {
    if (!collaboratorId) return;

    const notification = await createNotification(
      collaboratorId,
      'project_updated',
      `"${projectName}" was updated`,
      `${updaterName} made changes to "${projectName}".`,
      { projectId, updaterName }
    );

    await websocketNotifier.emitToProject(projectId, 'project:updated', {
      projectId,
      updaterName,
      projectName,
      notificationId: notification.id,
    });
  });

  await Promise.all(notificationPromises);
}

export async function listNotifications(
  userId: string,
  page: number = 1,
  limit: number = 20
): Promise<{ notifications: Notification[]; total: number; page: number; totalPages: number }> {
  const offset = (page - 1) * limit;

  const countResult = await query<{ count: string }>(
    'SELECT COUNT(*) as count FROM notifications WHERE user_id = $1',
    [userId]
  );
  const total = parseInt(countResult.rows[0].count, 10);

  const result = await query<Notification>(
    `SELECT id, user_id as "userId", type, title, body, data, is_read as "isRead", created_at as "createdAt", updated_at as "updatedAt"
     FROM notifications
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );

  return {
    notifications: result.rows,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getUnreadCount(userId: string): Promise<number> {
  const result = await query<{ count: string }>(
    'SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND is_read = FALSE',
    [userId]
  );
  return parseInt(result.rows[0].count, 10);
}

export async function markAsRead(notificationId: string, userId: string): Promise<Notification | null> {
  const result = await query<Notification>(
    `UPDATE notifications
     SET is_read = TRUE, updated_at = NOW()
     WHERE id = $1 AND user_id = $2
     RETURNING id, user_id as "userId", type, title, body, data, is_read as "isRead", created_at as "createdAt", updated_at as "updatedAt"`,
    [notificationId, userId]
  );

  return result.rows[0] || null;
}

export async function markAllAsRead(userId: string): Promise<number> {
  const result = await query(
    `UPDATE notifications
     SET is_read = TRUE, updated_at = NOW()
     WHERE user_id = $1 AND is_read = FALSE`,
    [userId]
  );

  return result.rowCount || 0;
}
