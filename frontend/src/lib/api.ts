/**
 * 后端 API 客户端。
 *
 * - 统一走 API_BASE_URL（默认同源 /api/v1，由 next.config 代理到后端）
 * - 请求带超时与错误规范化
 * - 支持演示/兜底：后端不可用时返回确定性模拟数据
 */
import type { LatLng, NearbyResponse, Toilet } from './types';
import { API_BASE_URL } from './constants';
import { getMockNearby, getMockToilet } from './mock-data';
import { env } from './utils';

export class ApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const REQUEST_TIMEOUT_MS = 12000;
const ENABLE_MOCK = env('NEXT_PUBLIC_ENABLE_MOCK') === 'true';
const MOCK_ON_ERROR = env('NEXT_PUBLIC_MOCK_ON_ERROR') === 'true';

async function request<T>(path: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new ApiError(`请求失败 (HTTP ${res.status})`, res.status);
    }
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiError('请求超时，请稍后重试');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/** 兼容多种响应形态：数组 / { data: [...] } / { toilets: [...] } */
function normalizeToilets(raw: unknown): Toilet[] {
  if (Array.isArray(raw)) return raw as Toilet[];
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.toilets)) return obj.toilets as Toilet[];
    if (Array.isArray(obj.data)) return obj.data as Toilet[];
  }
  return [];
}

function normalizeToilet(raw: unknown): Toilet | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.toilet && typeof obj.toilet === 'object') return obj.toilet as Toilet;
  if (obj.data && typeof obj.data === 'object') return obj.data as Toilet;
  if (typeof obj.id === 'string' && typeof obj.lat === 'number') return obj as Toilet;
  return null;
}

/** GET /api/v1/toilets/nearby?lng=&lat=&radius= */
export async function fetchNearby(center: LatLng, radiusKm: number): Promise<NearbyResponse> {
  const params = new URLSearchParams({
    lng: String(center.lng),
    lat: String(center.lat),
    radius: String(radiusKm),
  });
  try {
    const raw = await request<unknown>(`/toilets/nearby?${params.toString()}`);
    const toilets = normalizeToilets(raw);
    return { toilets, total: toilets.length, center, radius: radiusKm, isMock: false };
  } catch (err) {
    if (ENABLE_MOCK || MOCK_ON_ERROR) return getMockNearby(center, radiusKm);
    throw err;
  }
}

/** GET /api/v1/toilets/:id */
export async function fetchToilet(id: string): Promise<Toilet | null> {
  try {
    const raw = await request<unknown>(`/toilets/${encodeURIComponent(id)}`);
    return normalizeToilet(raw);
  } catch (err) {
    if (ENABLE_MOCK || MOCK_ON_ERROR) return getMockToilet(id);
    throw err;
  }
}
