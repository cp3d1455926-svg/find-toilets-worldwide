'use client';

import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { Marker, Popup, useMap } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import Link from 'next/link';
import type { Toilet } from '@/lib/types';
import { formatDistance } from '@/lib/utils';
import { FacilityBadges } from '@/components/toilet/FacilityBadges';

/** 厕所标记图标（divIcon，避免默认图标资源路径问题） */
function createToiletIcon(selected: boolean): L.DivIcon {
  const size = selected ? 36 : 28;
  return L.divIcon({
    className: '',
    html: `<div class="toilet-marker${
      selected ? ' toilet-marker--selected' : ''
    }" style="width:${size}px;height:${size}px">🚻</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2 - 2],
  });
}

/** 聚合簇图标 */
function createClusterIcon(cluster: { getChildCount: () => number }): L.DivIcon {
  return L.divIcon({
    className: '',
    html: `<div class="toilet-cluster">${cluster.getChildCount()}</div>`,
    iconSize: [42, 42],
    iconAnchor: [21, 21],
  });
}

interface ToiletMarkersProps {
  toilets: Toilet[];
  selectedId: string | null;
  popupOpenKey: number;
  onSelect: (id: string | null) => void;
}

/**
 * 厕所标记 + 聚合 + 弹窗。
 * 选中（点击列表项/标记）时自动打开对应弹窗。
 */
export function ToiletMarkers({
  toilets,
  selectedId,
  popupOpenKey,
  onSelect,
}: ToiletMarkersProps) {
  const map = useMap();
  const popupRefs = useRef<Record<string, L.Popup>>({});

  useEffect(() => {
    const popup = selectedId ? popupRefs.current[selectedId] : undefined;
    if (popup && !map.hasLayer(popup)) {
      popup.openOn(map);
    }
  }, [selectedId, popupOpenKey, map]);

  return (
    <MarkerClusterGroup chunkedLoading iconCreateFunction={createClusterIcon}>
      {toilets.map((toilet) => (
        <Marker
          key={toilet.id}
          position={[toilet.lat, toilet.lng]}
          icon={createToiletIcon(toilet.id === selectedId)}
          zIndexOffset={toilet.id === selectedId ? 1000 : 0}
          eventHandlers={{ click: () => onSelect(toilet.id) }}
        >
          <Popup
            ref={(popup: L.Popup | null) => {
              if (popup) popupRefs.current[toilet.id] = popup;
            }}
          >
            <div className="min-w-[200px] text-left">
              <div className="text-sm font-semibold leading-snug">
                {toilet.name}
              </div>
              {toilet.address ? (
                <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                  {toilet.address}
                </p>
              ) : null}
              <div className="mt-1.5 flex flex-wrap gap-1">
                <FacilityBadges toilet={toilet} compact />
              </div>
              {typeof toilet.distanceMeters === 'number' ? (
                <div className="mt-1.5 text-xs font-medium text-primary">
                  📍 {formatDistance(toilet.distanceMeters)}
                </div>
              ) : null}
              <Link
                href={`/toilet/${toilet.id}`}
                className="mt-2 inline-flex items-center rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
              >
                查看详情
              </Link>
            </div>
          </Popup>
        </Marker>
      ))}
    </MarkerClusterGroup>
  );
}
