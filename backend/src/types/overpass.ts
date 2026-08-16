/** Overpass API 返回的单个元素 */
export interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  /** node 的坐标 */
  lat?: number;
  lon?: number;
  /** way 的中心点 (来自 `out center`) */
  center?: { lat: number; lon: number };
  /** way 的成员节点 id 列表 */
  nodes?: number[];
  /** OSM 标签 */
  tags?: Record<string, string>;
}

/** Overpass API 响应体 */
export interface OverpassResponse {
  version: number;
  generator: string;
  osm3s?: {
    timestamp_osm_base?: string;
    copyright?: string;
  };
  /** 服务端提示 (超时 / 负载过高时会带有 remark) */
  remark?: string;
  elements: OverpassElement[];
}
