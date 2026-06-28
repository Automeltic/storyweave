import { Socket } from "socket.io";
import jwt from "jsonwebtoken";

interface JwtPayload {
  id: string;
  email: string;
  displayName?: string;
  avatarUrl?: string;
  [key: string]: any;
}

const JWT_SECRET = process.env.JWT_SECRET || "storyweave-dev-secret";

export function authMiddleware(socket: Socket, next: (err?: Error) => void): void {
  try {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;

    if (!token) {
      return next(new Error("Authentication required"));
    }

    const tokenStr = Array.isArray(token) ? token[0] : token;

    const decoded = jwt.verify(tokenStr, JWT_SECRET) as JwtPayload;

    socket.data.user = {
      id: decoded.id,
      email: decoded.email,
      displayName: decoded.displayName || decoded.email?.split("@")[0] || "Unknown",
      avatarUrl: decoded.avatarUrl || "",
    };

    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      return next(new Error("Token expired"));
    }
    if (err instanceof jwt.JsonWebTokenError) {
      return next(new Error("Invalid token"));
    }
    return next(new Error("Authentication failed"));
  }
}
