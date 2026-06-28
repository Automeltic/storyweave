import jwt, { SignOptions } from 'jsonwebtoken';
import { createClient, RedisClientType } from 'redis';

let redisClient: RedisClientType | null = null;

async function getRedisClient(): Promise<RedisClientType> {
  if (!redisClient) {
    redisClient = createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379',
    });
    redisClient.on('error', (err) => console.error('Redis client error', err));
    await redisClient.connect();
  }
  return redisClient;
}

export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
}

export function generateAccessToken(user: { id: string; email: string; role: string }): string {
  const payload: TokenPayload = { userId: user.id, email: user.email, role: user.role };
  const secret = process.env.JWT_SECRET || 'default-jwt-secret';
  const expiresIn = (process.env.JWT_EXPIRY || '15m') as SignOptions['expiresIn'];
  return jwt.sign(payload, secret, { expiresIn });
}

export function generateRefreshToken(user: { id: string; email: string; role: string; refreshTokenVersion: number }): string {
  const payload = { userId: user.id, email: user.email, role: user.role, version: user.refreshTokenVersion };
  const secret = process.env.JWT_REFRESH_SECRET || 'default-refresh-secret';
  const expiresIn = (process.env.JWT_REFRESH_EXPIRY || '7d') as SignOptions['expiresIn'];
  return jwt.sign(payload, secret, { expiresIn });
}

export function verifyAccessToken(token: string): TokenPayload {
  const secret = process.env.JWT_SECRET || 'default-jwt-secret';
  return jwt.verify(token, secret) as TokenPayload;
}

export function verifyRefreshToken(token: string): TokenPayload & { version: number } {
  const secret = process.env.JWT_REFRESH_SECRET || 'default-refresh-secret';
  return jwt.verify(token, secret) as TokenPayload & { version: number };
}

export async function blacklistRefreshToken(token: string): Promise<void> {
  const client = await getRedisClient();
  const decoded = verifyRefreshToken(token);
  const exp = jwt.decode(token) as { exp: number } | null;
  if (!exp) return;
  const ttl = Math.max(0, exp.exp - Math.floor(Date.now() / 1000));
  await client.set(`blacklist:${token}`, 'true', { EX: ttl });
}

export async function isTokenBlacklisted(token: string): Promise<boolean> {
  const client = await getRedisClient();
  const result = await client.get(`blacklist:${token}`);
  return result !== null;
}
