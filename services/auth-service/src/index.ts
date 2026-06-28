import express from 'express';
import dotenv from 'dotenv';
import { initializeDatabase } from './models/database';
import { authMiddleware } from './middleware/authMiddleware';
import {
  signup,
  login,
  loginWithGoogle,
  loginWithGithub,
  refresh,
  logout,
  getMe,
  verify,
} from './controllers/authController';

dotenv.config();

const app = express();
const PORT = parseInt(process.env.AUTH_SERVICE_PORT || '4001', 10);

app.use(express.json());
app.use((_req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', process.env.CORS_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (_req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'auth-service', timestamp: new Date().toISOString() });
});

app.post('/auth/signup', signup);
app.post('/auth/login', login);
app.post('/auth/oauth/google', loginWithGoogle);
app.post('/auth/oauth/github', loginWithGithub);
app.post('/auth/refresh', refresh);
app.post('/auth/logout', logout);
app.get('/auth/me', authMiddleware, getMe);
app.get('/auth/verify', verify);

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

async function start(): Promise<void> {
  try {
    await initializeDatabase();
    app.listen(PORT, () => {
      console.log(`Auth service running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start auth service:', err);
    process.exit(1);
  }
}

start();

export default app;
