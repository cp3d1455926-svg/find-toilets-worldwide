/**
 * 地理编码客户端。
 * 地址搜索 / 逆地理编码均走同源代理路由（/api/geocode、/api/reverse），
 * 由服务端转发到 Nominatim，避免跨域与客户端直连的合规问题。
 */
import type { GeocodeResult } from './types';

export async function geocodeFetcher(url: string): Promise<GeocodeResult[]> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`地理编码请求失败 (HTTP ${res.status})`);
  const data = (await res.json()) as GeocodeResult[] | { error?: string };
  if (!Array.isArray(data)) throw new Error(data.error ?? '地理编码服务不可用');
  return data;
}

export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    const res = await fetch(`/api/reverse?lat=${lat}&lng=${lng}`);
    if (!res.ok) return null;
    const data = (await res.json()) as { label?: string };
    return data.label ?? null;
  } catch {
    return null;
  }
}
