import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { apiLimiter } from './middlewares/rateLimiter.js';
import routes from './routes/index.js';
import { logger } from './utils/logger.js';

export function createApp(): express.Express {
  const app = express();

  app.disable('x-powered-by');
  // 部署在反向代理/负载均衡后时, 保证限流能拿到真实客户端 IP
  app.set('trust proxy', 1);

  app.use(helmet());

  const corsOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.use(cors({ origin: corsOrigins.length > 0 ? corsOrigins : '*' }));

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false }));

  // HTTP 请求日志 (输出到 winston)
  app.use(
    morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev', {
      stream: { write: (message: string) => logger.http(message.trim()) },
    })
  );

  app.use('/api/v1', apiLimiter, routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
