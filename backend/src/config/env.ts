import 'dotenv/config';
import { z } from 'zod';
import type { BBox } from '../types/geo.js';
import { parseBBoxString } from '../utils/bbox.js';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  PORT: z.coerce.number().int().positive().default(5000),
  // 逗号分隔的允许跨域来源; 留空 = 允许所有
  CORS_ORIGIN: z.string().default(''),

  MONGODB_URI: z
    .string()
    .min(1)
    .default('mongodb://127.0.0.1:27017/find-toilets'),

  OVERPASS_API_URL: z
    .string()
    .url()
    .default('https://overpass-api.de/api/interpreter'),
  OVERPASS_TIMEOUT_MS: z.coerce.number().int().min(30_000).max(180_000).default(60_000),
  OVERPASS_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(2),
  OVERPASS_USER_AGENT: z.string().min(1).default('find-toilets-backend/1.0'),

  SYNC_DEFAULT_BBOX: z
    .string()
    .regex(/^-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?$/)
    .default('13.3380,52.5000,13.4550,52.5600'),
  SYNC_MAX_BBOX_AREA_KM2: z.coerce.number().int().positive().default(250_000),
  SYNC_LOCK_TTL_MS: z.coerce.number().int().positive().default(120_000),
  SYNC_CRON_SCHEDULE: z.string().default(''),
  SYNC_CRON_TIMEZONE: z.string().default(''),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),
  SYNC_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(3_600_000),
  SYNC_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(5),

  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'http', 'debug']).default('http'),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('; ');
    console.error(`[env] 环境变量配置无效: ${issues}`);
    console.error('[env] 请复制 .env.example 为 .env 并填写后重启。');
    throw new Error('Invalid environment configuration');
  }
  return parsed.data;
}

export const env: Env = loadEnv();

/** 默认同步区域 (已解析) */
export const SYNC_DEFAULT_BBOX: BBox = parseBBoxString(env.SYNC_DEFAULT_BBOX);
