import type { BBox } from '../types/geo.js';
import { ApiError } from './errors.js';

const KM_PER_DEG_LAT = 111.32;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * 校验 bbox 是否合法。
 * 注意: 暂不支持跨越 180° 经线 (antimeridian) 的 bbox。
 */
export function assertBBoxValid(bbox: BBox): void {
  const { south, west, north, east } = bbox;
  if (south < -90 || north > 90 || west < -180 || east > 180) {
    throw new ApiError(400, 'INVALID_BBOX', 'bbox 坐标超出范围');
  }
  if (south >= north) {
    throw new ApiError(400, 'INVALID_BBOX', 'south 必须小于 north');
  }
  if (west >= east) {
    throw new ApiError(400, 'INVALID_BBOX', 'west 必须小于 east (暂不支持跨 180° 经线的范围)');
  }
}

/** 解析 "south,west,north,east" 格式的字符串为 BBox */
export function parseBBoxString(value: string): BBox {
  const parts = value.split(',').map((part) => Number(part.trim()));
  if (parts.length !== 4 || parts.some((part) => !Number.isFinite(part))) {
    throw new ApiError(400, 'INVALID_BBOX', 'bbox 必须是 "south,west,north,east" 格式的数字串');
  }
  const bbox: BBox = { south: parts[0], west: parts[1], north: parts[2], east: parts[3] };
  assertBBoxValid(bbox);
  return bbox;
}

/**
 * 由圆心 + 半径(米)计算一个覆盖半径的方形 bbox。
 * 纬度每度约 111.32 km; 经度每度随纬度收缩 (cos 修正)。
 */
export function bboxFromCenter(lng: number, lat: number, radiusMeters: number): BBox {
  const dLat = radiusMeters / 1000 / KM_PER_DEG_LAT;
  const cosLat = Math.cos((lat * Math.PI) / 180) || 1e-9;
  const dLng = radiusMeters / 1000 / (KM_PER_DEG_LAT * cosLat);

  const bbox: BBox = {
    south: clamp(lat - dLat, -90, 90),
    west: clamp(lng - dLng, -180, 180),
    north: clamp(lat + dLat, -90, 90),
    east: clamp(lng + dLng, -180, 180),
  };
  assertBBoxValid(bbox);
  return bbox;
}

/** 近似计算 bbox 面积(平方公里), 用于防止过大的同步请求 */
export function bboxAreaKm2(bbox: BBox): number {
  const midLatRad = ((bbox.south + bbox.north) / 2) * (Math.PI / 180);
  const kmPerDegLng = KM_PER_DEG_LAT * Math.cos(midLatRad);
  return (bbox.north - bbox.south) * KM_PER_DEG_LAT * (bbox.east - bbox.west) * kmPerDegLng;
}
