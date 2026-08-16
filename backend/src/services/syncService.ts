import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { SyncLockedError } from '../utils/errors.js';
import type { BBox } from '../types/geo.js';
import { fetchToilets } from './overpass.js';
import { elementToToiletInput, upsertToilets, type ToiletInput } from './toiletService.js';

export interface SyncResult {
  bbox: BBox;
  /** Overpass 返回的元素总数 */
  fetched: number;
  /** 新增入库数 */
  created: number;
  /** 更新数 */
  updated: number;
  /** 因无标签/无坐标被跳过的元素数 */
  skipped: number;
  durationMs: number;
}

/** 进程内同步锁, 防止并发触发同步打爆 Overpass 与数据库 */
const syncLock: { active: boolean; startedAt: number } = { active: false, startedAt: 0 };

function acquireSyncLock(): void {
  const now = Date.now();
  if (syncLock.active) {
    if (now - syncLock.startedAt < env.SYNC_LOCK_TTL_MS) {
      throw new SyncLockedError();
    }
    logger.warn('检测到过期同步锁 (上次同步可能异常退出), 强制接管');
  }
  syncLock.active = true;
  syncLock.startedAt = now;
}

function releaseSyncLock(): void {
  syncLock.active = false;
}

/** 同步指定 bbox: 抓取 → 转换 → 去重入库, 返回统计结果 */
export async function syncRegion(bbox: BBox): Promise<SyncResult> {
  acquireSyncLock();
  const startedAt = Date.now();
  try {
    logger.info('开始同步', { bbox });

    const elements = await fetchToilets(bbox);

    const inputs = elements
      .map((el) => elementToToiletInput(el))
      .filter((input): input is ToiletInput => input !== null);

    const { created, updated } = await upsertToilets(inputs);

    const result: SyncResult = {
      bbox,
      fetched: elements.length,
      created,
      updated,
      skipped: elements.length - inputs.length,
      durationMs: Date.now() - startedAt,
    };
    logger.info('同步完成', { result });
    return result;
  } finally {
    releaseSyncLock();
  }
}
