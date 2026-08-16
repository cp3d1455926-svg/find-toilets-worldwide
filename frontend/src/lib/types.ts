/** 全局共享类型定义 */

export interface LatLng {
  lat: number;
  lng: number;
}

export type FeeType = 'free' | 'paid' | 'unknown';

export type GenderType = 'male' | 'female' | 'unisex' | 'unknown';

export type ToiletSort = 'distance' | 'rating';

export interface Toilet {
  id: string;
  name: string;
  /** 地址（可为空字符串，由后端或数据源决定） */
  address?: string;
  lat: number;
  lng: number;
  /** 与查询点的距离（米），由后端返回或前端计算 */
  distanceMeters?: number;
  /** 开放时间描述，如 "24小时" / "06:00-22:00" */
  openingHours?: string;
  fee?: FeeType;
  /** 无障碍（轮椅）设施 */
  wheelchair?: boolean;
  /** 母婴设施 */
  babyChanging?: boolean;
  /** 无性别洗手间 */
  unisex?: boolean;
  gender?: GenderType;
  rating?: number;
  reviewCount?: number;
  /** 附加设施列表，如 ["洗手液", "纸巾", "坐便器"] */
  facilities?: string[];
  city?: string;
  country?: string;
  source?: string;
  updatedAt?: string;
}

export interface NearbyResponse {
  toilets: Toilet[];
  total: number;
  center: LatLng;
  radius: number;
  /** 是否为演示（模拟）数据 */
  isMock?: boolean;
}

export interface GeocodeResult {
  label: string;
  lat: number;
  lng: number;
}

/** 首页筛选状态 */
export interface Filters {
  radiusKm: number;
  sort: ToiletSort;
  wheelchair: boolean;
  babyChanging: boolean;
  unisex: boolean;
  freeOnly: boolean;
}
