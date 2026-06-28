import { createClient, RedisClientType } from "redis";

interface Operation {
  type: string;
  userId: string;
  timestamp: number;
  data: any;
  version: number;
}

interface Snapshot {
  content?: any;
  lastModified?: number;
  version: number;
  [key: string]: any;
}

export class OperationStore {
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

  private operationListKey(projectId: string): string {
    return `operations:${projectId}`;
  }

  private snapshotKey(projectId: string): string {
    return `snapshot:${projectId}`;
  }

  async appendOperation(projectId: string, operation: Operation): Promise<void> {
    if (!this.connected) return;
    try {
      const serialized = JSON.stringify(operation);
      await this.redis.rPush(this.operationListKey(projectId), serialized);
      await this.redis.expire(this.operationListKey(projectId), 604800);
    } catch (err) {
      console.error("Error appending operation:", err);
    }
  }

  async getOperationsSince(projectId: string, timestamp: number): Promise<Operation[]> {
    if (!this.connected) return [];
    try {
      const length = await this.redis.lLen(this.operationListKey(projectId));
      if (length === 0) return [];

      const raw = await this.redis.lRange(this.operationListKey(projectId), 0, -1);
      const operations: Operation[] = raw.map((entry) => JSON.parse(entry) as Operation);
      return operations.filter((op) => op.timestamp > timestamp);
    } catch (err) {
      console.error("Error getting operations:", err);
      return [];
    }
  }

  async getLatestSnapshot(projectId: string): Promise<Snapshot | null> {
    if (!this.connected) return null;
    try {
      const raw = await this.redis.get(this.snapshotKey(projectId));
      if (!raw) return null;
      return JSON.parse(raw) as Snapshot;
    } catch (err) {
      console.error("Error getting snapshot:", err);
      return null;
    }
  }

  async saveSnapshot(projectId: string, state: Snapshot): Promise<void> {
    if (!this.connected) return;
    try {
      const serialized = JSON.stringify(state);
      await this.redis.set(this.snapshotKey(projectId), serialized, { EX: 604800 });
    } catch (err) {
      console.error("Error saving snapshot:", err);
    }
  }
}
