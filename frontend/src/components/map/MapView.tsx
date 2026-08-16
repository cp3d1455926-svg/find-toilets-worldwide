'use client';

import { useEffect, useRef } from 'react';
import type { Map as LeafletMap } from 'leaflet';
import {
  AttributionControl,
  MapContainer,
  TileLayer,
  ZoomControl,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { useTheme } from 'next-themes';
import { MapErrorBoundary } from './MapErrorBoundary';
import { ToiletMarkers } from './ToiletMarkers';
import { UserMarker } from './UserMarker';
import type { LatLng, Toilet } from '@/lib/types';
import { DEFAULT_ZOOM, TILE_URLS } from '@/lib/constants';

export interface FlyTarget {
  lat: number;
  lng: number;
  zoom: number;
  /** 递增序号，保证连续两次飞往同一位置也会触发 */
  nonce: number;
}

export interface MapViewProps {
  /** 初始中心（仅在首次挂载时生效，后续通过 flyTarget 移动） */
  center: LatLng;
  zoom?: number;
  toilets: Toilet[];
  userLocation: LatLng | null;
  /** 用户定位精度（米），用于绘制误差圆 */
  accuracy: number | null;
  selectedId: string | null;
  popupOpenKey: number;
  flyTarget: FlyTarget | null;
  onSelect: (id: string | null) => void;
  onMoveEnd: (center: LatLng) => void;
  onMapReady: (map: LeafletMap | null) => void;
}

/** MapContainer 内部逻辑（必须在 Leaflet 上下文中使用） */
function MapInner(props: MapViewProps) {
  const map = useMap();
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === 'dark';
  const prevNonce = useRef(-1);

  useEffect(() => {
    props.onMapReady(map);
    return () => props.onMapReady(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  // 飞往目标位置（定位成功 / 搜索结果 / 点击列表项）
  useEffect(() => {
    const target = props.flyTarget;
    if (!target || target.nonce === prevNonce.current) return;
    prevNonce.current = target.nonce;
    map.flyTo([target.lat, target.lng], target.zoom, { duration: 0.7 });
  }, [map, props.flyTarget]);

  // 地图移动结束 → 通知上层判断是否需要"搜索此区域"
  useMapEvents({
    moveend: () => {
      const c = map.getCenter();
      props.onMoveEnd({ lat: c.lat, lng: c.lng });
    },
  });

  const tiles = dark ? TILE_URLS.dark : TILE_URLS.light;

  return (
    <>
      <TileLayer url={tiles.url} attribution={tiles.attribution} maxZoom={19} />
      <UserMarker position={props.userLocation} accuracy={props.accuracy} />
      <ToiletMarkers
        toilets={props.toilets}
        selectedId={props.selectedId}
        popupOpenKey={props.popupOpenKey}
        onSelect={props.onSelect}
      />
    </>
  );
}

/**
 * 交互式地图（Leaflet + React-Leaflet）。
 * 注意：必须在父组件中用 next/dynamic + ssr:false 引入，
 * 因为 Leaflet 依赖浏览器 DOM。
 */
export default function MapView(props: MapViewProps) {
  const { center, zoom } = props;

  return (
    <MapErrorBoundary>
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={zoom ?? DEFAULT_ZOOM}
        className="h-full w-full"
        preferCanvas
        zoomControl={false}
        attributionControl={false}
        maxZoom={19}
      >
        <MapInner {...props} />
        <ZoomControl position="bottomleft" />
        <AttributionControl position="bottomright" prefix={false} />
      </MapContainer>
    </MapErrorBoundary>
  );
}
