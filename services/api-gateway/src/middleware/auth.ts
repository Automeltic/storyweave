import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  role: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

function getTokenFromHeader(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7);
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = getTokenFromHeader(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required', code: 'UNAUTHORIZED' });
    return;
  }

  try {
    const secret = process.env.JWT_SECRET || 'storyweave-dev-secret';
    const decoded = jwt.verify(token, secret) as AuthUser;
    req.user = decoded;
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
      return;
    }
    res.status(401).json({ error: 'Invalid token', code: 'INVALID_TOKEN' });
  }
}

export function optionalAuth(req: Request, res: Response, next: NextFunction): void {
  const token = getTokenFromHeader(req);
  if (!token) {
    next();
    return;
  }

  try {
    const secret = process.env.JWT_SECRET || 'storyweave-dev-secret';
    const decoded = jwt.verify(token, secret) as AuthUser;
    req.user = decoded;
  } catch {
    // Token invalid or expired — continue without user
  }
  next();
}
