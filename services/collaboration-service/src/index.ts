import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import dotenv from "dotenv";
import { authMiddleware } from "./middleware/auth";
import { CollaborationManager } from "./services/collaborationManager";
import { ConflictResolver } from "./services/conflictResolver";
import { PresenceManager } from "./services/presenceManager";
import { OperationStore } from "./services/operationStore";

dotenv.config();

const PORT = parseInt(process.env.COLLAB_PORT || "4004", 10);
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: FRONTEND_URL,
    methods: ["GET", "POST"],
    credentials: true,
  },
  pingInterval: 25000,
  pingTimeout: 20000,
});

const collaborationManager = new CollaborationManager();
const conflictResolver = new ConflictResolver();
const presenceManager = new PresenceManager();
const operationStore = new OperationStore();

io.use(authMiddleware);

io.on("connection", (socket) => {
  const user = socket.data.user;
  if (!user) {
    socket.disconnect(true);
    return;
  }

  const userId = user.id;

  socket.on("join-project", async (projectId: string, callback?: (response: { success: boolean; users?: string[]; error?: string }) => void) => {
    try {
      const users = collaborationManager.joinProject(projectId, userId, socket.id);
      socket.join(`project:${projectId}`);
      socket.to(`project:${projectId}`).emit("user-joined", { userId, displayName: user.displayName });
      await presenceManager.updatePresence(projectId, userId, {
        displayName: user.displayName || "Unknown",
        avatarUrl: user.avatarUrl || "",
        status: "online",
        lastActive: Date.now(),
        cursorPosition: null,
      });
      if (callback) callback({ success: true, users: Array.from(users) });
    } catch (err) {
      if (callback) callback({ success: false, error: "Failed to join project" });
    }
  });

  socket.on("leave-project", async (projectId: string) => {
    try {
      collaborationManager.leaveProject(projectId, userId, socket.id);
      socket.leave(`project:${projectId}`);
      socket.to(`project:${projectId}`).emit("user-left", { userId });
      await presenceManager.removeUser(projectId, userId);
    } catch (err) {
      console.error("Error leaving project:", err);
    }
  });

  socket.on("scene-update", async (data: { projectId: string; sceneData: any; lastModified?: number }, callback?: (response: { success: boolean; error?: string }) => void) => {
    try {
      const { projectId, sceneData, lastModified } = data;
      const existingSnapshot = await operationStore.getLatestSnapshot(projectId);
      if (existingSnapshot && lastModified) {
        const resolved = conflictResolver.resolveConflict(existingSnapshot, sceneData, lastModified);
        sceneData.content = resolved.content;
        sceneData.lastModified = resolved.lastModified;
      }
      collaborationManager.handleSceneUpdate(projectId, userId, sceneData);
      const operation = {
        type: "scene-update",
        userId,
        timestamp: Date.now(),
        data: sceneData,
        version: (existingSnapshot?.version || 0) + 1,
      };
      await operationStore.appendOperation(projectId, operation);
      await operationStore.saveSnapshot(projectId, { ...sceneData, version: operation.version });
      socket.to(`project:${projectId}`).emit("scene-updated", { userId, sceneData });
      if (callback) callback({ success: true });
    } catch (err) {
      console.error("Error handling scene update:", err);
      if (callback) callback({ success: false, error: "Failed to update scene" });
    }
  });

  socket.on("cursor-move", async (data: { projectId: string; position: { line: number; ch: number } | null }) => {
    try {
      const { projectId, position } = data;
      collaborationManager.handleCursorMove(projectId, userId, position);
      await presenceManager.setUserCursor(projectId, userId, position);
      socket.to(`project:${projectId}`).emit("cursor-moved", { userId, position });
    } catch (err) {
      console.error("Error handling cursor move:", err);
    }
  });

  socket.on("get-presence", async (projectId: string, callback?: (response: { success: boolean; presence?: any[]; error?: string }) => void) => {
    try {
      const presence = await presenceManager.getPresence(projectId);
      if (callback) callback({ success: true, presence });
    } catch (err) {
      if (callback) callback({ success: false, error: "Failed to get presence" });
    }
  });

  socket.on("get-cursors", async (projectId: string, callback?: (response: { success: boolean; cursors?: any; error?: string }) => void) => {
    try {
      const cursors = await presenceManager.getCursors(projectId);
      if (callback) callback({ success: true, cursors });
    } catch (err) {
      if (callback) callback({ success: false, error: "Failed to get cursors" });
    }
  });

  socket.on("get-operations", async (data: { projectId: string; since: number }, callback?: (response: { success: boolean; operations?: any[]; error?: string }) => void) => {
    try {
      const operations = await operationStore.getOperationsSince(data.projectId, data.since);
      if (callback) callback({ success: true, operations });
    } catch (err) {
      if (callback) callback({ success: false, error: "Failed to get operations" });
    }
  });

  socket.on("disconnect", async () => {
    const projects = collaborationManager.getUserProjects(userId);
    for (const projectId of projects) {
      collaborationManager.leaveProject(projectId, userId, socket.id);
      socket.to(`project:${projectId}`).emit("user-left", { userId });
      await presenceManager.removeUser(projectId, userId);
    }
  });
});

app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "collaboration-service", timestamp: Date.now() });
});

app.get("/api/projects/:projectId/users", (req, res) => {
  const { projectId } = req.params;
  const users = collaborationManager.getProjectUsers(projectId);
  res.json({ users: Array.from(users) });
});

app.get("/api/users/:userId/projects", (req, res) => {
  const { userId } = req.params;
  const projects = collaborationManager.getUserProjects(userId);
  res.json({ projects });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Internal server error" });
});

httpServer.listen(PORT, () => {
  console.log(`Collaboration service running on port ${PORT}`);
});

export { app, httpServer, io };
