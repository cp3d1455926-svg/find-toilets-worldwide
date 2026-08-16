import mongoose from 'mongoose';
import { Toilet, type ToiletLean } from '../models/Toilet.js';
import type { GeoPoint } from '../types/geo.js';
import type { OverpassElement } from '../types/overpass.js';

/** 入库用的厕所数据 */
export interface ToiletInput {
  osmId: string;
  name: string;
  location: GeoPoint;
  address?: string;
  openingHours?: string;
  accessibility: boolean;
  wheelchairAccessible: boolean;
  babyFacility: boolean;
  free: boolean;
  lastUpdated: Date;
}

/** API 响应用户可见的厕所对象 (与 docs/api.md 契约一致, 使用 _id) */
export interface ToiletResponse {
  _id: string;
  osmId: string;
  name: string;
  location: GeoPoint;
  address?: string;
  openingHours?: string;
  accessibility: boolean;
  wheelchairAccessible: boolean;
  babyFacility: boolean;
  free: boolean;
  lastUpdated: Date;
}

const NON_PUBLIC_ACCESS = new Set(['no', 'private', 'employees', 'delivery']);
const WHEELCHAIR_YES = new Set(['yes', 'designated', 'limited']);
const BABY_YES = new Set(['yes', 'designated']);

function isPublicAccess(access: string | undefined): boolean {
  return !access || !NON_PUBLIC_ACCESS.has(access);
}

function isWheelchairAccessible(tags: Record<string, string>): boolean {
  return WHEELCHAIR_YES.has(tags.wheelchair) || WHEELCHAIR_YES.has(tags['toilets:wheelchair']);
}

function isBabyFriendly(tags: Record<string, string>): boolean {
  return (
    BABY_YES.has(tags['baby_feeding']) ||
    BABY_YES.has(tags['changing_table']) ||
    BABY_YES.has(tags['diaper']) ||
    BABY_YES.has(tags['toilets:baby_feeding']) ||
    BABY_YES.has(tags['toilets:changing_table'])
  );
}

function buildAddress(tags: Record<string, string>): string | undefined {
  const street = tags['addr:street']?.trim();
  const houseNumber = tags['addr:housenumber']?.trim();
  const line1 = street ? (houseNumber ? `${street} ${houseNumber}` : street) : houseNumber;
  const rest = [
    tags['addr:postcode']?.trim(),
    tags['addr:city']?.trim(),
    tags['addr:country']?.trim(),
  ].filter((part): part is string => Boolean(part));
  const parts = [line1, ...rest].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(', ') : undefined;
}

/** 提取元素坐标 (node 取自身坐标, way 取 center), 返回 [经度, 纬度] */
function getElementCoordinates(el: OverpassElement): [number, number] | null {
  if (el.type === 'node') {
    if (typeof el.lat === 'number' && typeof el.lon === 'number') {
      const coords: [number, number] = [el.lon, el.lat];
      return coords;
    }
    return null;
  }
  if (el.type === 'way') {
    if (el.center && typeof el.center.lat === 'number' && typeof el.center.lon === 'number') {
      const coords: [number, number] = [el.center.lon, el.center.lat];
      return coords;
    }
    return null;
  }
  return null;
}

/**
 * 把 Overpass 元素转换为入库数据。
 * 仅接受带 amenity=toilets 标签且坐标合法的 node/way;
 * 不满足条件的返回 null (调用方计入 skipped)。
 */
export function elementToToiletInput(el: OverpassElement, now: Date = new Date()): ToiletInput | null {
  if (el.type !== 'node' && el.type !== 'way') return null;

  const tags = el.tags;
  if (!tags || tags.amenity !== 'toilets') return null;

  const coords = getElementCoordinates(el);
  if (!coords) return null;

  const [lng, lat] = coords;
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;
  if (lng < -180 || lng > 180 || lat < -90 || lat > 90) return null;

  const fee = tags.fee;
  return {
    osmId: `${el.type}/${el.id}`,
    name: tags.name?.trim() || '',
    location: { type: 'Point', coordinates: coords },
    address: buildAddress(tags),
    openingHours: tags.opening_hours?.trim() || undefined,
    accessibility: isPublicAccess(tags.access),
    wheelchairAccessible: isWheelchairAccessible(tags),
    babyFacility: isBabyFriendly(tags),
    free: !fee || fee === 'no' || fee === 'free',
    lastUpdated: now,
  };
}

/**
 * 批量写入 (upsert), 以 osmId 去重:
 * - 已存在 → 更新字段并刷新 lastUpdated
 * - 不存在 → 插入新文档
 * 返回新增/更新数量。
 */
export async function upsertToilets(inputs: ToiletInput[]): Promise<{ created: number; updated: number }> {
  if (inputs.length === 0) return { created: 0, updated: 0 };

  // 按 osmId 去重, 防止同批出现重复键导致批量写入失败
  const unique = new Map<string, ToiletInput>();
  for (const input of inputs) unique.set(input.osmId, input);

  const operations = [...unique.values()].map((t) => ({
    updateOne: {
      filter: { osmId: t.osmId },
      update: {
        $set: {
          name: t.name,
          location: t.location,
          address: t.address ?? null,
          openingHours: t.openingHours ?? null,
          accessibility: t.accessibility,
          wheelchairAccessible: t.wheelchairAccessible,
          babyFacility: t.babyFacility,
          free: t.free,
          lastUpdated: t.lastUpdated,
        },
        $setOnInsert: { osmId: t.osmId },
      },
      upsert: true,
    },
  }));

  const result = await Toilet.bulkWrite(operations, { ordered: false });
  return { created: result.upsertedCount, updated: result.modifiedCount };
}

/** $nearSphere 附近查询, 按距离升序, 返回半径内的厕所 */
export async function findNearbyToilets(
  lng: number,
  lat: number,
  radiusMeters: number,
  limit: number
): Promise<ToiletLean[]> {
  return Toilet.find({
    location: {
      $nearSphere: {
        $geometry: { type: 'Point', coordinates: [lng, lat] },
        $maxDistance: radiusMeters,
      },
    },
  })
    .limit(limit)
    .lean<ToiletLean>();
}

/** 按 Mongo _id 或 osmId 查询单个厕所 (兼容纯数字 OSM id) */
export async function findToiletByIdOrOsmId(id: string): Promise<ToiletLean | null> {
  if (mongoose.isValidObjectId(id)) {
    const byId = await Toilet.findById(id).lean<ToiletLean>();
    if (byId) return byId;
  }
  if (/^\d+$/.test(id)) {
    // 兼容 "12345" 形式的 OSM id, 同时匹配 node/way 两种前缀
    const byOsm = await Toilet.findOne({
      osmId: { $in: [`node/${id}`, `way/${id}`] },
    }).lean<ToiletLean>();
    if (byOsm) return byOsm;
  }
  return Toilet.findOne({ osmId: id }).lean<ToiletLean>();
}

/** 文档 → API 响应对象 */
export function toToiletResponse(doc: ToiletLean): ToiletResponse {
  return {
    _id: doc._id.toString(),
    osmId: doc.osmId,
    name: doc.name,
    location: {
      type: 'Point',
      coordinates: [...doc.location.coordinates],
    },
    address: doc.address ?? undefined,
    openingHours: doc.openingHours ?? undefined,
    accessibility: doc.accessibility,
    wheelchairAccessible: doc.wheelchairAccessible,
    babyFacility: doc.babyFacility,
    free: doc.free,
    lastUpdated: doc.lastUpdated,
  };
}
