import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';

interface AuthUser {
  id: string;
  email: string;
  username: string;
  role: string;
}

interface ConnectedUser {
  userId: string;
  username: string;
  socketId: string;
}

const projectUsers = new Map<string, Map<string, ConnectedUser>>();

function getProjectRoom(projectId: string): string {
  return `project:${projectId}`;
}

export function setupWebSocket(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) {
      next(new Error('Authentication required'));
      return;
    }

    try {
      const secret = process.env.JWT_SECRET || 'storyweave-dev-secret';
      const decoded = jwt.verify(token as string, secret) as AuthUser;
      (socket as any).user = decoded;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = (socket as any).user as AuthUser;
    console.log(`WebSocket connected: ${user.username} (${user.id})`);

    socket.on('join-project', (projectId: string) => {
      const room = getProjectRoom(projectId);
      socket.join(room);

      if (!projectUsers.has(projectId)) {
        projectUsers.set(projectId, new Map());
      }
      const users = projectUsers.get(projectId)!;
      users.set(user.id, {
        userId: user.id,
        username: user.username,
        socketId: socket.id,
      });

      io.to(room).emit('collaborator-joined', {
        userId: user.id,
        username: user.username,
        projectId,
      });

      socket.to(room).emit('project-users', Array.from(users.values()));
    });

    socket.on('leave-project', (projectId: string) => {
      const room = getProjectRoom(projectId);
      socket.leave(room);

      const users = projectUsers.get(projectId);
      if (users) {
        users.delete(user.id);
        if (users.size === 0) {
          projectUsers.delete(projectId);
        }
      }

      io.to(room).emit('collaborator-left', {
        userId: user.id,
        username: user.username,
        projectId,
      });
    });

    socket.on('scene-update', (data: { projectId: string; sceneId: string; content: string }) => {
      const room = getProjectRoom(data.projectId);
      socket.to(room).emit('scene-updated', {
        userId: user.id,
        username: user.username,
        sceneId: data.sceneId,
        content: data.content,
        timestamp: new Date().toISOString(),
      });
    });

    socket.on('cursor-move', (data: { projectId: string; sceneId: string; position: { line: number; ch: number } }) => {
      const room = getProjectRoom(data.projectId);
      socket.to(room).emit('cursor-moved', {
        userId: user.id,
        username: user.username,
        sceneId: data.sceneId,
        position: data.position,
      });
    });

    socket.on('disconnect', () => {
      console.log(`WebSocket disconnected: ${user.username} (${user.id})`);
      for (const [projectId, users] of projectUsers.entries()) {
        if (users.has(user.id)) {
          users.delete(user.id);
          if (users.size === 0) {
            projectUsers.delete(projectId);
          }
          const room = getProjectRoom(projectId);
          io.to(room).emit('collaborator-left', {
            userId: user.id,
            username: user.username,
            projectId,
          });
        }
      }
    });
  });

  return io;
}
