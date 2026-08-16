'use client';

import L from 'leaflet';
import { Circle, Marker } from 'react-leaflet';
import type { LatLng } from '@/lib/types';

const userIcon = L.divIcon({
  className: '',
  html: '<div class="user-marker"></div>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

interface UserMarkerProps {
  position: LatLng | null;
  /** 定位精度（米），非空时绘制误差圆 */
  accuracy: number | null;
}

/** 用户当前位置标记（脉冲蓝点 + 误差圆） */
export function UserMarker({ position, accuracy }: UserMarkerProps) {
  if (!position) return null;

  return (
    <>
      {accuracy != null && accuracy > 0 ? (
        <Circle
          center={[position.lat, position.lng]}
          radius={accuracy}
          pathOptions={{
            color: '#3b82f6',
            weight: 1,
            fillColor: '#3b82f6',
            fillOpacity: 0.12,
          }}
        />
      ) : null}
      <Marker position={[position.lat, position.lng]} icon={userIcon} zIndexOffset={2000} />
    </>
  );
}
