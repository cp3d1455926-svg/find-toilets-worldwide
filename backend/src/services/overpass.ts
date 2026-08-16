import axios from 'axios';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { OverpassError } from '../utils/errors.js';
import type { BBox } from '../types/geo.js';
import type { OverpassElement, OverpassResponse } from '../types/overpass.js';

const OVERPASS_MAX_TIMEOUT_S = 180;

/**
 * 构造查询指定 bbox 内所有厕所 (node + way) 的 Overpass QL 查询。
 * 使用 `out center` 让 way 也返回中心点坐标。
 */
export function buildToiletsQuery(bbox: BBox, timeoutSeconds: number): string {
  const bboxStr = `${bbox.south},${bbox.west},${bbox.north},${bbox.east}`;
  return `[out:json][timeout:${timeoutSeconds}];
(
  node["amenity"="toilets"](${bboxStr});
  way["amenity"="toilets"](${bboxStr});
);
out body;
>;
out center;`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 从 Overpass API 抓取指定 bbox 内的厕所元素。
 * - 携带 User-Agent (OSM 使用政策要求)
 * - 429/503/504 及网络错误自动指数退避重试
 * - 参数错误等永久性错误立即抛出, 不重试
 */
export async function fetchToilets(
  bbox: BBox,
  options: { signal?: AbortSignal } = {}
): Promise<OverpassElement[]> {
  const timeoutSeconds = Math.min(
    Math.max(Math.round(env.OVERPASS_TIMEOUT_MS / 1000), 30),
    OVERPASS_MAX_TIMEOUT_S
  );
  const query = buildToiletsQuery(bbox, timeoutSeconds);
  const axiosTimeoutMs = env.OVERPASS_TIMEOUT_MS + 30_000;

  let lastError: unknown;

  for (let attempt = 0; attempt <= env.OVERPASS_MAX_RETRIES; attempt += 1) {
    if (attempt > 0) {
      const delayMs = Math.min(1000 * 2 ** attempt + Math.random() * 500, 15_000);
      logger.info(`Overpass 请求重试中 (第 ${attempt + 1}/${env.OVERPASS_MAX_RETRIES + 1} 次), ${delayMs}ms 后重试`);
      await sleep(delayMs);
    }

    try {
      const response = await axios.post<OverpassResponse>(
        env.OVERPASS_API_URL,
        `data=${encodeURIComponent(query)}`,
        {
          headers: {
            'User-Agent': env.OVERPASS_USER_AGENT,
            'Content-Type': 'application/x-www-form-urlencoded',
            Accept: 'application/json',
          },
          timeout: axiosTimeoutMs,
          signal: options.signal,
          validateStatus: () => true, // 自行处理各状态码
        }
      );

      const status = response.status;

      // 可重试的上游状态码
      if (status === 429 || status === 503 || status === 504) {
        logger.warn(`Overpass 限流/过载 (HTTP ${status})`);
        lastError = new OverpassError(`Overpass 返回 HTTP ${status}`, {
          status,
          retryable: true,
        });
        if (attempt < env.OVERPASS_MAX_RETRIES) continue;
        throw lastError;
      }

      if (status >= 400) {
        throw new OverpassError(`Overpass 请求失败 (HTTP ${status})`, { status });
      }

      const data = response.data;
      if (!data || typeof data !== 'object' || !Array.isArray(data.elements)) {
        throw new OverpassError('Overpass 响应缺少 elements 数组', { status });
      }

      const remark = data.remark;
      if (typeof remark === 'string' && remark.trim().length > 0) {
        if (/runtime error|timed out|timeout|too many requests/i.test(remark)) {
          throw new OverpassError(`Overpass 查询失败: ${remark.trim()}`, { status });
        }
        logger.warn(`Overpass 提示: ${remark.trim()}`);
      }

      logger.info(`Overpass 返回 ${data.elements.length} 个元素`, { bbox, status });
      return data.elements;
    } catch (err) {
      // 永久性错误直接抛出
      if (err instanceof OverpassError && !err.retryable) throw err;
      // 请求被取消 / 中断, 直接抛出
      if (axios.isCancel(err) || (err instanceof Error && err.name === 'AbortError')) throw err;

      lastError = new OverpassError(
        `Overpass 请求异常: ${err instanceof Error ? err.message : String(err)}`,
        { retryable: true }
      );
      if (attempt < env.OVERPASS_MAX_RETRIES) continue;
      throw lastError;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new OverpassError('Overpass 请求在重试后仍然失败');
}
