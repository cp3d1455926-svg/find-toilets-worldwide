'use client';

import L from 'leaflet';
import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import { useTheme } from 'next-themes';
import type { LatLng, Toilet } from '@/lib/types';
import { TILE_URLS } from '@/lib/constants';

const toiletIcon = L.divIcon({
  className: '',
  html: '<div class="toilet-marker" style="width:32px;height:32px">🚻</div>',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

const userIcon = L.divIcon({
  className: '',
  html: '<div class="user-marker"></div>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

interface DetailMapProps {
  toilet: Toilet;
  userLocation: LatLng | null;
}

/** 详情页小地图：展示厕所位置与用户位置（只读交互） */
export default function DetailMap({ toilet, userLocation }: DetailMapProps) {
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === 'dark';
  const tiles = dark ? TILE_URLS.dark : TILE_URLS.light;

  return (
    <MapContainer
      center={[toilet.lat, toilet.lng]}
      zoom={16}
      scrollWheelZoom={false}
      className="h-full w-full"
      zoomControl={false}
      attributionControl={false}
      maxZoom={19}
    >
      <TileLayer url={tiles.url} attribution={tiles.attribution} maxZoom={19} />
      <Marker position={[toilet.lat, toilet.lng]} icon={toiletIcon} zIndexOffset={1000} />
      {userLocation ? (
        <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon} zIndexOffset={2000} />
      ) : null}
    </MapContainer>
  );
}
