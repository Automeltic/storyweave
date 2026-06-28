import { createClient, RedisClientType } from "redis";

interface CursorPosition {
  line: number;
  ch: number;
}

interface PresenceData {
  userId: string;
  displayName: string;
  avatarUrl: string;
  status: "online" | "away" | "offline";
  lastActive: number;
  cursorPosition: CursorPosition | null;
}

export class PresenceManager {
  private redis: RedisClientType;
  private connected: boolean = false;

  constructor() {
    const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
    this.redis = createClient({ url: redisUrl });
    this.redis.on("error", (err) => console.error("Redis error:", err));
    this.connect();
  }

  private async connect(): Promise<void> {
    try {
      await this.redis.connect();
      this.connected = true;
    } catch (err) {
      console.error("Failed to connect to Redis:", err);
      this.connected = false;
    }
  }

  private presenceKey(projectId: string): string {
    return `presence:${projectId}`;
  }

  private cursorKey(projectId: string): string {
    return `cursors:${projectId}`;
  }

  async updatePresence(projectId: string, userId: string, data: Omit<PresenceData, "userId">): Promise<void> {
    if (!this.connected) return;
    const presence: PresenceData = { userId, ...data };
    try {
      await this.redis.hSet(this.presenceKey(projectId), userId, JSON.stringify(presence));
      await this.redis.expire(this.presenceKey(projectId), 86400);
    } catch (err) {
      console.error("Error updating presence:", err);
    }
  }

  async getPresence(projectId: string): Promise<PresenceData[]> {
    if (!this.connected) return [];
    try {
      const entries = await this.redis.hGetAll(this.presenceKey(projectId));
      return Object.values(entries).map((entry) => JSON.parse(entry) as PresenceData);
    } catch (err) {
      console.error("Error getting presence:", err);
      return [];
    }
  }

  async setUserCursor(projectId: string, userId: string, cursorData: CursorPosition | null): Promise<void> {
    if (!this.connected) return;
    try {
      if (cursorData === null) {
        await this.redis.hDel(this.cursorKey(projectId), userId);
      } else {
        await this.redis.hSet(this.cursorKey(projectId), userId, JSON.stringify(cursorData));
        await this.redis.expire(this.cursorKey(projectId), 86400);
      }
    } catch (err) {
      console.error("Error setting cursor:", err);
    }
  }

  async getCursors(projectId: string): Promise<Record<string, CursorPosition>> {
    if (!this.connected) return {};
    try {
      const entries = await this.redis.hGetAll(this.cursorKey(projectId));
      const cursors: Record<string, CursorPosition> = {};
      for (const [userId, data] of Object.entries(entries)) {
        cursors[userId] = JSON.parse(data) as CursorPosition;
      }
      return cursors;
    } catch (err) {
      console.error("Error getting cursors:", err);
      return {};
    }
  }

  async removeUser(projectId: string, userId: string): Promise<void> {
    if (!this.connected) return;
    try {
      await this.redis.hDel(this.presenceKey(projectId), userId);
      await this.redis.hDel(this.cursorKey(projectId), userId);
    } catch (err) {
      console.error("Error removing user:", err);
    }
  }
}
