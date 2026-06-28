import { io as SocketIOClient, Socket } from 'socket.io-client';
import dotenv from 'dotenv';

dotenv.config();

const WS_URL = process.env.WS_URL || 'http://localhost:4003';

interface UserSocket {
  socketId: string;
  userId: string;
  connectedAt: Date;
}

interface NotificationPayload {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  isRead: boolean;
  createdAt: string;
}

class WebSocketNotifier {
  private socket: Socket | null = null;
  private userSocketMap: Map<string, Set<string>> = new Map();
  private socketUserMap: Map<string, string> = new Map();
  private connected: boolean = false;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 10;

  async connect(): Promise<void> {
    if (this.socket) return;

    return new Promise((resolve) => {
      this.socket = SocketIOClient(WS_URL, {
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 10000,
        auth: {
          token: process.env.SERVICE_TOKEN || 'notification-service-token',
          service: 'notification-service',
        },
      });

      this.socket.on('connect', () => {
        console.log(`WebSocket connected to ${WS_URL} with id ${this.socket!.id}`);
        this.connected = true;
        this.reconnectAttempts = 0;
        resolve();
      });

      this.socket.on('disconnect', (reason) => {
        console.log(`WebSocket disconnected: ${reason}`);
        this.connected = false;
      });

      this.socket.on('connect_error', (error) => {
        console.error(`WebSocket connection error: ${error.message}`);
        this.reconnectAttempts++;
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
          console.error('Max reconnect attempts reached. Giving up.');
          resolve();
        }
      });

      this.socket.on('user:connected', (data: { userId: string; socketId: string }) => {
        this.trackUserConnection(data.userId, data.socketId);
      });

      this.socket.on('user:disconnected', (data: { userId: string; socketId: string }) => {
        this.untrackUserConnection(data.userId, data.socketId);
      });

      this.socket.on('user:socketIds', (data: { userId: string; socketIds: string[] }) => {
        const existing = this.userSocketMap.get(data.userId) || new Set();
        data.socketIds.forEach((id) => existing.add(id));
        this.userSocketMap.set(data.userId, existing);
        data.socketIds.forEach((id) => this.socketUserMap.set(id, data.userId));
      });
    });
  }

  trackUserConnection(userId: string, socketId: string): void {
    const sockets = this.userSocketMap.get(userId) || new Set();
    sockets.add(socketId);
    this.userSocketMap.set(userId, sockets);
    this.socketUserMap.set(socketId, userId);
  }

  untrackUserConnection(userId: string, socketId: string): void {
    const sockets = this.userSocketMap.get(userId);
    if (sockets) {
      sockets.delete(socketId);
      if (sockets.size === 0) {
        this.userSocketMap.delete(userId);
      }
    }
    this.socketUserMap.delete(socketId);
  }

  isUserConnected(userId: string): boolean {
    const sockets = this.userSocketMap.get(userId);
    return sockets !== undefined && sockets.size > 0;
  }

  getConnectedUserIds(): string[] {
    return Array.from(this.userSocketMap.keys());
  }

  async emitNotification(userId: string, notification: NotificationPayload): Promise<void> {
    if (!this.connected || !this.socket) {
      console.log(`Cannot emit notification to ${userId}: WebSocket not connected`);
      return;
    }

    this.socket.emit('notification:send', {
      userId,
      notification,
    });

    console.log(`Notification emitted to user ${userId}: ${notification.type}`);
  }

  async emitToProject(projectId: string, event: string, data: unknown): Promise<void> {
    if (!this.connected || !this.socket) {
      console.log(`Cannot emit to project ${projectId}: WebSocket not connected`);
      return;
    }

    this.socket.emit('project:event', {
      projectId,
      event,
      data,
    });

    console.log(`Event "${event}" emitted to project ${projectId}`);
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.connected = false;
    this.userSocketMap.clear();
    this.socketUserMap.clear();
  }
}

export const websocketNotifier = new WebSocketNotifier();
export default WebSocketNotifier;
