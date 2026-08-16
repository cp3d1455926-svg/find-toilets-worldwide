import { Router } from 'express';
import mongoose from 'mongoose';
import toiletRoutes from './toiletRoutes.js';
import syncRoutes from './syncRoutes.js';

const router = Router();

/**
 * 健康检查。
 * 约定 (docker-compose / Render / CI 依赖):
 *   - 数据库可用 → 200 { "status": "ok", "db": "connected" }
 *   - 数据库不可用 → 503 { "status": "degraded", "db": "disconnected" }
 */
router.get('/health', async (_req, res) => {
  const db = mongoose.connection;
  let ok = false;
  let dbStatus = 'disconnected';

  if (db.readyState === 1) {
    try {
      await db.db?.admin().ping();
      ok = true;
      dbStatus = 'connected';
    } catch {
      dbStatus = 'error';
    }
  }

  res.status(ok ? 200 : 503).json({
    status: ok ? 'ok' : 'degraded',
    db: dbStatus,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

router.use('/toilets', toiletRoutes);
router.use('/sync', syncRoutes);

export default router;
