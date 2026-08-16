/**
 * 一次性同步脚本: npm run sync:now
 * 可选环境变量 (与 .env 一致):
 *   SYNC_BBOX=south,west,north,east   指定范围, 缺省用 SYNC_DEFAULT_BBOX
 */
import { connectDB, disconnectDB } from '../config/db.js';
import { env, SYNC_DEFAULT_BBOX } from '../config/env.js';
import { syncRegion } from '../services/syncService.js';
import { parseBBoxString } from '../utils/bbox.js';
import { logger } from '../utils/logger.js';

async function main(): Promise<void> {
  await connectDB(env.MONGODB_URI);

  const bboxEnv = process.env.SYNC_BBOX;
  const bbox = bboxEnv ? parseBBoxString(bboxEnv) : SYNC_DEFAULT_BBOX;

  const result = await syncRegion(bbox);
  logger.info('一次性同步结果', { result });

  console.log(JSON.stringify(result, null, 2));
  await disconnectDB();
}

main().catch((err) => {
  logger.error('同步失败', { error: err });
  process.exit(1);
});
