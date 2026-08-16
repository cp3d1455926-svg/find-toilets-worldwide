import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { LatLng } from './types';

/** 合并 Tailwind 类名（shadcn/ui 约定） */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** 两点间球面距离（米） */
export function haversineMeters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(s)));
}

/** 距离格式化：米/公里 */
export function formatDistance(meters?: number | null): string {
  if (meters == null || Number.isNaN(meters)) return '';
  if (meters < 1000) return `${Math.round(meters)} 米`;
  return `${(meters / 1000).toFixed(1)} 公里`;
}

/** 星级文本，如 "★★★★☆" */
export function formatRatingStars(rating?: number | null): string {
  if (rating == null) return '';
  const full = Math.round(Math.max(0, Math.min(5, rating)));
  return '★'.repeat(full) + '☆'.repeat(5 - full);
}

/** 费用类型 → 中文文案 */
export function feeLabel(fee?: string): string {
  switch (fee) {
    case 'free':
      return '免费';
    case 'paid':
      return '收费';
    default:
      return '费用未知';
  }
}

/** 性别类型 → 中文文案 */
export function genderLabel(gender?: string): string {
  switch (gender) {
    case 'male':
      return '男';
    case 'female':
      return '女';
    case 'unisex':
      return '无性别';
    default:
      return '未知';
  }
}

/** 安全访问 process.env（客户端也会被 Next 构建时内联） */
export function env(name: string): string | undefined {
  if (typeof process === 'undefined' || typeof process.env !== 'object') return undefined;
  return process.env[name];
}
