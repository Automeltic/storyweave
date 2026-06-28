import { useEffect, useCallback } from 'react';
import { useCollaborationStore } from '../stores/collaborationStore';
import { getSocket, emitCursorMove, emitSceneUpdate } from '../lib/socket';

export function useCollaboration(projectId?: string) {
  const { connectedUsers, cursors, activeUsers } = useCollaborationStore();

  const sendCursorMove = useCallback((position: { x: number; y: number }) => {
    emitCursorMove(position);
  }, []);

  const sendSceneUpdate = useCallback((sceneId: string, data: Record<string, unknown>) => {
    emitSceneUpdate(sceneId, data);
  }, []);

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !projectId) return;

    socket.emit('join:project', projectId);

    return () => {
      socket.emit('leave:project', projectId);
    };
  }, [projectId]);

  return {
    connectedUsers,
    cursors,
    activeUsers,
    sendCursorMove,
    sendSceneUpdate,
  };
}
