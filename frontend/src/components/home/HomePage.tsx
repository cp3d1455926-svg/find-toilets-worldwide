'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Map as LeafletMap } from 'leaflet';
import { Search } from 'lucide-react';
import { useGeolocation } from '@/components/location/useGeolocation';
import { LocateButton } from '@/components/location/LocateButton';
import { SearchBar } from '@/components/search/SearchBar';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { FilterSheet } from '@/components/toilet/FilterSheet';
import { ToiletPanel } from '@/components/toilet/ToiletPanel';
import { StatusBanner } from './StatusBanner';
import { Skeleton } from '@/components/ui/skeleton';
import { useNearbyToilets } from '@/hooks/useNearbyToilets';
import { DEFAULT_CENTER, DEFAULT_RADIUS_KM, DEFAULT_ZOOM, SEARCH_AREA_THRESHOLD_M } from '@/lib/constants';
import type { Filters, GeocodeResult, LatLng, Toilet } from '@/lib/types';
import { haversineMeters } from '@/lib/utils';

// Leaflet 依赖浏览器 DOM，必须 ssr:false 动态加载
const MapView = dynamic(() => import('@/components/map/MapView'), {
  ssr: false,
  loading: () => <MapLoadingSkeleton />,
});

const DEFAULT_FILTERS: Filters = {
  radiusKm: DEFAULT_RADIUS_KM,
  sort: 'distance',
  wheelchair: false,
  babyChanging: false,
  unisex: false,
  freeOnly: false,
};

function MapLoadingSkeleton() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-muted" role="status">
      <Skeleton className="h-10 w-48" />
      <p className="text-xs text-muted-foreground">地图加载中…</p>
    </div>
  );
}

/** 首页：全屏地图 + 搜索 + 附近厕所列表 + 筛选 */
export function HomePage() {
  const { status, position, accuracy, error: geoError, locate } = useGeolocation();
  const [center, setCenter] = useState<LatLng>(DEFAULT_CENTER);
  const [userPosition, setUserPosition] = useState<LatLng | null>(null);
  const [pendingSearch, setPendingSearch] = useState(false);
  const [flyTarget, setFlyTarget] = useState<{ lat: number; lng: number; zoom: number; nonce: number } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [popupOpenKey, setPopupOpenKey] = useState(0);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [panelOpen, setPanelOpen] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);

  const searchedRef = useRef<LatLng>(center);
  const mapRef = useRef<LeafletMap | null>(null);
  const didAutoLocate = useRef(false);
  const flyNonce = useRef(0);

  const { data, error, isLoading, mutate } = useNearbyToilets(center, filters.radiusKm);

  const requestFly = useCallback((target: LatLng, zoom: number) => {
    flyNonce.current += 1;
    setFlyTarget({ ...target, zoom, nonce: flyNonce.current });
  }, []);

  const updateSearched = useCallback((c: LatLng) => {
    searchedRef.current = c;
    setCenter(c);
    setPendingSearch(false);
  }, []);

  // 进入页面自动尝试定位
  useEffect(() => {
    if (didAutoLocate.current) return;
    didAutoLocate.current = true;
    locate();
  }, [locate]);

  // 定位成功 → 移动地图并搜索该区域
  useEffect(() => {
    if (status === 'success' && position) {
      setUserPosition(position);
      updateSearched(position);
      requestFly(position, 17);
    }
  }, [status, position, updateSearched, requestFly]);

  // 地图平移距离过大 → 提示"搜索此区域"
  const onMoveEnd = useCallback((c: LatLng) => {
    if (haversineMeters(searchedRef.current, c) > SEARCH_AREA_THRESHOLD_M) {
      setPendingSearch(true);
    }
  }, []);

  const onMapReady = useCallback((map: LeafletMap | null) => {
    mapRef.current = map;
  }, []);

  const searchThisArea = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const c = map.getCenter();
    updateSearched({ lat: c.lat, lng: c.lng });
    requestFly({ lat: c.lat, lng: c.lng }, map.getZoom());
  }, [updateSearched, requestFly]);

  const onSearchPick = useCallback(
    (result: GeocodeResult) => {
      updateSearched({ lat: result.lat, lng: result.lng });
      requestFly({ lat: result.lat, lng: result.lng }, 16);
    },
    [updateSearched, requestFly]
  );

  const selectToilet = useCallback((id: string | null, fromList = false) => {
    setSelectedId(id);
    if (fromList && id) setPopupOpenKey((k) => k + 1);
  }, []);

  const onListSelect = useCallback(
    (toilet: Toilet) => {
      selectToilet(toilet.id, true);
      requestFly({ lat: toilet.lat, lng: toilet.lng }, 17);
    },
    [selectToilet, requestFly]
  );

  // 附加距离 → 客户端筛选 + 排序
  const origin = userPosition ?? center;
  const visibleToilets = useMemo(() => {
    const base = data?.toilets ?? [];
    const withDistance = base.map((t) => ({
      ...t,
      distanceMeters: t.distanceMeters ?? haversineMeters(origin, t),
    }));
    const filtered = withDistance.filter((t) => {
      if (filters.wheelchair && !t.wheelchair) return false;
      if (filters.babyChanging && !t.babyChanging) return false;
      if (filters.unisex && !t.unisex) return false;
      if (filters.freeOnly && t.fee !== 'free') return false;
      return true;
    });
    if (filters.sort === 'rating') {
      return [...filtered].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    }
    return [...filtered].sort((a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0));
  }, [data, filters, origin]);

  const isDemo = data?.isMock === true;
  const apiErrorMessage = error instanceof Error ? error.message : error ? String(error) : null;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-muted">
      {/* 地图 */}
      <div id="main" role="main" className="absolute inset-0 z-0" aria-label="附近厕所地图">
        <MapView
          center={center}
          zoom={DEFAULT_ZOOM}
          toilets={visibleToilets}
          userLocation={userPosition}
          accuracy={accuracy}
          selectedId={selectedId}
          popupOpenKey={popupOpenKey}
          flyTarget={flyTarget}
          onSelect={(id) => selectToilet(id, false)}
          onMoveEnd={onMoveEnd}
          onMapReady={onMapReady}
        />
      </div>

      {/* 顶部：品牌 + 操作 + 搜索 */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30">
        <div className="flex items-center justify-between gap-2 p-3 md:p-4">
          <div className="pointer-events-auto flex items-center gap-2 rounded-xl bg-background/90 px-3 py-2 shadow-md backdrop-blur">
            <span className="text-lg leading-none" aria-hidden>
              🚻
            </span>
            <h1 className="text-sm font-bold tracking-tight">全球找厕所</h1>
          </div>
          <div className="pointer-events-auto flex items-center gap-2">
            <LocateButton status={status} onClick={locate} />
            <ThemeToggle />
          </div>
        </div>
        <SearchBar onPick={onSearchPick} onLocate={locate} />
      </header>

      <StatusBanner
        locating={status === 'loading'}
        geoError={status === 'error' ? geoError : null}
        apiError={apiErrorMessage}
        isDemo={isDemo}
        isLoadingFirst={isLoading && !data}
        onRetry={() => void mutate()}
      />

      {/* 搜索此区域 */}
      {pendingSearch ? (
        <button
          type="button"
          onClick={searchThisArea}
          className="absolute bottom-36 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-lg transition-transform hover:scale-105 active:scale-95 md:bottom-8 md:left-auto md:right-[420px] md:translate-x-0"
        >
          <Search className="h-4 w-4" aria-hidden />
          搜索此区域
        </button>
      ) : null}

      {/* 附近厕所面板 */}
      <ToiletPanel
        open={panelOpen}
        onToggle={() => setPanelOpen((o) => !o)}
        toilets={visibleToilets}
        total={data?.total ?? visibleToilets.length}
        isLoading={isLoading && !data}
        selectedId={selectedId}
        onSelect={onListSelect}
        onOpenFilter={() => setFilterOpen(true)}
      />

      {/* 筛选面板 */}
      <FilterSheet
        open={filterOpen}
        onOpenChange={setFilterOpen}
        filters={filters}
        onChange={setFilters}
      />
    </div>
  );
}
