import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const TOO_MANY_REQUESTS = {
  success: false,
  error: { code: 'RATE_LIMITED', message: '请求过于频繁, 请稍后再试' },
};

/** 通用 API 限流: 挂在 /api/v1 上 */
export const apiLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  limit: env.RATE_LIMIT_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: TOO_MANY_REQUESTS,
});

/** 同步接口专用限流: 防止滥用 Overpass API */
export const syncLimiter = rateLimit({
  windowMs: env.SYNC_RATE_LIMIT_WINDOW_MS,
  limit: env.SYNC_RATE_LIMIT_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: TOO_MANY_REQUESTS,
});
