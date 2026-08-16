/**
 * 模拟数据生成器（演示模式 / 后端不可用时的兜底）。
 *
 * 设计目标：任何位置都能得到一致的"附近厕所"。
 * 做法：把地球划分成约 0.125°×0.125° 的网格，每个网格用确定性 PRNG
 * 生成一组厕所（id 为 `mock-<网格key>-<序号>`），附近查询与详情页
 * 都从同一网格推导，保证数据自洽。
 */
import type { LatLng, NearbyResponse, Toilet } from './types';
import { haversineMeters } from './utils';

const NAMES = [
  '地铁站洗手间',
  '市政公园洗手间',
  '商场公共洗手间',
  '图书馆洗手间',
  '加油站洗手间',
  '咖啡厅洗手间',
  '体育中心洗手间',
  '码头候船厅洗手间',
  '步行街公共卫生间',
  '社区服务中心洗手间',
  '火车站东广场洗手间',
  '博物馆洗手间',
];

const STREETS = [
  '中山路',
  '人民广场',
  '科技园',
  '滨河公园',
  '中央商务区',
  '旧城街区',
  '大学城',
  '火车站东广场',
  '河滨步道',
  '市民中心',
];

const HOURS = ['24小时', '06:00-22:00', '08:00-20:00', '07:00-23:00', '全天开放'];

const FACILITY_POOL = ['洗手液', '纸巾', '坐便器', '蹲便器', '洗手台', '烘干机'];

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(h, 31) + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/** mulberry32 确定性伪随机数生成器 */
function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return function () {
    t = (t + 0x6d2b79f5) | 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** 网格 key：lat*8 与 lng*8 取整 */
export function gridKey(lat: number, lng: number): string {
  return `${Math.round(lat * 8)}:${Math.round(lng * 8)}`;
}

function parseGridKey(key: string): LatLng {
  const [a, b] = key.split(':').map(Number);
  return { lat: a / 8, lng: b / 8 };
}

function pick<T>(arr: readonly T[], rand: () => number): T {
  return arr[Math.floor(rand() * arr.length)];
}

/** 为某个网格生成一组确定性厕所 */
export function getMockToiletsForCell(cellKey: string, radiusKm?: number): Toilet[] {
  const rand = mulberry32(hashString(cellKey));
  const cellCenter = parseGridKey(cellKey);
  const count = 12 + Math.floor(rand() * 6);
  const toilets: Toilet[] = [];

  for (let i = 0; i < count; i++) {
    // ±0.03° ≈ ±3.3km 范围内散布
    const lat = cellCenter.lat + (rand() - 0.5) * 0.06;
    const lng = cellCenter.lng + (rand() - 0.5) * 0.075;
    const dist = haversineMeters(cellCenter, { lat, lng });
    if (radiusKm != null && dist > radiusKm * 1000) continue;

    const free = rand() > 0.3;
    const genderPool = ['male', 'female', 'unisex', 'unknown'] as const;
    const facilities = FACILITY_POOL.filter(() => rand() > 0.5);

    toilets.push({
      id: `mock-${cellKey}-${i}`,
      name: pick(NAMES, rand),
      address: `${pick(STREETS, rand)} ${Math.floor(rand() * 300) + 1}号`,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      distanceMeters: dist,
      openingHours: pick(HOURS, rand),
      fee: free ? 'free' : 'paid',
      wheelchair: rand() > 0.35,
      babyChanging: rand() > 0.6,
      unisex: rand() > 0.7,
      gender: pick(genderPool, rand),
      rating: Number((3.5 + rand() * 1.5).toFixed(1)),
      reviewCount: Math.floor(rand() * 200),
      facilities,
      city: '演示城市',
      country: '演示数据',
      source: 'demo',
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  }

  return toilets.sort(
    (a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0)
  );
}

/** 附近厕所（模拟） */
export function getMockNearby(center: LatLng, radiusKm: number): NearbyResponse {
  const cellKey = gridKey(center.lat, center.lng);
  const toilets = getMockToiletsForCell(cellKey, radiusKm);
  return { toilets, total: toilets.length, center, radius: radiusKm, isMock: true };
}

/** 详情（模拟）：id 形如 mock-<网格key>-<序号> */
export function getMockToilet(id: string): Toilet | null {
  const m = /^mock-(.+)-(\d+)$/.exec(id);
  if (!m) return null;
  const toilets = getMockToiletsForCell(m[1]);
  return toilets[Number(m[2])] ?? null;
}
