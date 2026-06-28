import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createServer } from 'http';
import { createHandler } from 'graphql-http/lib/use/express';
import { createProxyMiddleware } from 'http-proxy-middleware';

import { schema } from './graphql/schema';
import { resolvers } from './graphql/resolvers';
import { requireAuth } from './middleware/auth';
import { generalLimiter, authLimiter, exportLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';
import healthRouter from './routes/health';
import { setupWebSocket } from './websocket';

const app = express();
const httpServer = createServer(app);

const PORT = parseInt(process.env.PORT || '4000', 10);
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

app.use(helmet());
app.use(cors({
  origin: FRONTEND_URL,
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(generalLimiter);

app.use('/health', healthRouter);

const proxyOptions = (target: string) => ({
  target,
  changeOrigin: true,
  pathRewrite: undefined as any,
  on: {
    error: (err: Error, _req: any, res: any) => {
      console.error('Proxy error:', err.message);
      if (res.writeHead) {
        res.writeHead(502, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Service unavailable', code: 'SERVICE_UNAVAILABLE' }));
      }
    },
  },
});

app.use('/api/auth', authLimiter, createProxyMiddleware(proxyOptions('http://localhost:4001')));
app.use('/api/projects', requireAuth, createProxyMiddleware(proxyOptions('http://localhost:4002')));
app.use('/api/story', requireAuth, createProxyMiddleware(proxyOptions('http://localhost:4003')));
app.use('/api/export', requireAuth, exportLimiter, createProxyMiddleware(proxyOptions('http://localhost:4005')));
app.use('/api/plugins', requireAuth, createProxyMiddleware(proxyOptions('http://localhost:4006')));
app.use('/api/notifications', requireAuth, createProxyMiddleware(proxyOptions('http://localhost:4007')));

app.use('/graphql', (req, res, next) => {
  const handler = createHandler({
    schema,
    rootValue: resolvers,
    context: { req, res },
  });
  handler(req, res, next);
});

app.use(errorHandler);

const io = setupWebSocket(httpServer);

httpServer.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
  console.log(`Frontend URL: ${FRONTEND_URL}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

export { app, httpServer, io };
