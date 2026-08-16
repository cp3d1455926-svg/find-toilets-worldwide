/** 经纬度坐标 [经度, 纬度] (GeoJSON 顺序) */
export type LngLat = [number, number];

/** GeoJSON Point 几何 */
export interface GeoPoint {
  type: 'Point';
  coordinates: LngLat;
}

/** 地理范围, 使用 OSM 顺序: south, west, north, east */
export interface BBox {
  south: number;
  west: number;
  north: number;
  east: number;
}
