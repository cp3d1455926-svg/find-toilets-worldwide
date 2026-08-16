import cron from 'node-cron';
import { env, SYNC_DEFAULT_BBOX } from '../config/env.js';
import { syncRegion } from '../services/syncService.js';
import { logger } from '../utils/logger.js';

let task: ReturnType<typeof cron.schedule> | null = null;

/** 启动定时同步任务 (SYNC_CRON_SCHEDULE 为空时禁用) */
export function startSyncJob(): void {
  const schedule = env.SYNC_CRON_SCHEDULE;
  if (!schedule) {
    logger.info('定时同步已禁用 (SYNC_CRON_SCHEDULE 为空)');
    return;
  }
  if (!cron.validate(schedule)) {
    logger.warn(`无效的 SYNC_CRON_SCHEDULE "${schedule}", 定时同步已禁用`);
    return;
  }

  const options = env.SYNC_CRON_TIMEZONE ? { timezone: env.SYNC_CRON_TIMEZONE } : {};
  task = cron.schedule(
    schedule,
    async () => {
      try {
        const result = await syncRegion(SYNC_DEFAULT_BBOX);
        logger.info('定时同步完成', { result });
      } catch (err) {
        logger.error('定时同步失败', { error: err });
      }
    },
    options
  );

  logger.info(`定时同步已启用 (cron: "${schedule}", bbox: ${JSON.stringify(SYNC_DEFAULT_BBOX)})`);
}

/** 停止定时同步任务 */
export function stopSyncJob(): void {
  if (task) {
    task.stop();
    task = null;
    logger.info('定时同步已停止');
  }
}
