import type { LatLng } from './types';
import { env } from './utils';

/** 后端 API 基础地址（默认同源 /api/v1，由 next.config 代理） */
export const API_BASE_URL = env('NEXT_PUBLIC_API_URL') || '/api/v1';

/** 地图默认中心（未定位时的初始视角，默认香港） */
export const DEFAULT_CENTER: LatLng = {
  lat: Number(env('NEXT_PUBLIC_DEFAULT_LAT') ?? 22.3193),
  lng: Number(env('NEXT_PUBLIC_DEFAULT_LNG') ?? 114.1694),
};

export const DEFAULT_ZOOM = 15;
export const DEFAULT_RADIUS_KM = 2;

/** 搜索半径选项（公里） */
export const RADIUS_OPTIONS_KM = [0.5, 1, 2, 5, 10] as const;

/** 地图平移超过该距离后提示"搜索此区域"（米） */
export const SEARCH_AREA_THRESHOLD_M = 800;

/** 定位超时（毫秒） */
export const GEO_TIMEOUT_MS = 12000;

/** 瓦片源（亮色/暗色；可通过 NEXT_PUBLIC_MAP_TILE_URL 覆盖为同一瓦片源） */
const customTiles = env('NEXT_PUBLIC_MAP_TILE_URL');
const OSM_ATTR =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a>';

export const TILE_URLS = {
  light: {
    url:
      customTiles ||
      'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: OSM_ATTR,
  },
  dark: {
    url:
      customTiles ||
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: OSM_ATTR,
  },
} as const;
