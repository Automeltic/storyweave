import { io, Socket } from 'socket.io-client';
import { useCollaborationStore } from '../stores/collaborationStore';

let socket: Socket | null = null;

export function getSocket(): Socket | null {
  return socket;
}

export function connectSocket(projectId: string, token: string): Socket {
  if (socket?.connected) {
    socket.disconnect();
  }

  socket = io('/', {
    auth: { token },
    query: { projectId },
    transports: ['websocket', 'polling'],
  });

  socket.on('connect', () => {
    socket?.emit('join:project', projectId);
  });

  socket.on('user:joined', (user) => {
    useCollaborationStore.getState().addConnectedUser(user);
  });

  socket.on('user:left', (userId: string) => {
    useCollaborationStore.getState().removeConnectedUser(userId);
  });

  socket.on('cursor:moved', ({ userId, position }) => {
    useCollaborationStore.getState().updateCursor(userId, position);
  });

  socket.on('scene:updated', (scene) => {
    useCollaborationStore.getState().addActiveUser(scene.updatedBy, scene);
  });

  socket.on('project:updated', (data) => {
    useCollaborationStore.getState().setLastUpdate(data);
  });

  socket.on('disconnect', () => {
    useCollaborationStore.getState().clearConnectedUsers();
  });

  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function emitCursorMove(position: { x: number; y: number }): void {
  socket?.emit('cursor:move', position);
}

export function emitSceneUpdate(sceneId: string, data: Record<string, unknown>): void {
  socket?.emit('scene:update', { sceneId, data });
}
