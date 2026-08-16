import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { startSyncJob, stopSyncJob } from './jobs/syncJob.js';
import { logger } from './utils/logger.js';

async function main(): Promise<void> {
  // 1. 连接数据库 (失败则快速退出)
  await connectDB(env.MONGODB_URI);

  // 2. 启动定时同步 (可选)
  startSyncJob();

  // 3. 启动 HTTP 服务
  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`Find Toilets API 已启动: http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  // 4. 优雅停机
  let shuttingDown = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`收到 ${signal}, 开始优雅停机...`);

    stopSyncJob();

    server.close(async () => {
      try {
        await disconnectDB();
        logger.info('停机完成');
        process.exit(0);
      } catch (err) {
        logger.error('停机时出错', { error: err });
        process.exit(1);
      }
    });

    // 兜底: 15 秒内未完成则强制退出
    setTimeout(() => {
      logger.warn('优雅停机超时, 强制退出');
      process.exit(1);
    }, 15_000).unref();
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));

  process.on('unhandledRejection', (reason) => {
    logger.error('未处理的 Promise 拒绝', { reason });
  });
  process.on('uncaughtException', (err) => {
    logger.error('未捕获的异常', { error: err });
  });
}

main().catch((err) => {
  logger.error('启动失败', { error: err });
  process.exit(1);
});
