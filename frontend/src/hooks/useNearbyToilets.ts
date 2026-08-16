'use client';

import useSWR from 'swr';
import type { LatLng, NearbyResponse } from '@/lib/types';
import { fetchNearby } from '@/lib/api';
import { API_BASE_URL } from '@/lib/constants';

/** 获取某中心点附近的厕所（SWR 缓存 + 防抖去重） */
export function useNearbyToilets(center: LatLng, radiusKm: number) {
  const params = `lng=${center.lng}&lat=${center.lat}&radius=${radiusKm}`;
  const key = `${API_BASE_URL}/toilets/nearby?${params}`;

  return useSWR<NearbyResponse>(key, () => fetchNearby(center, radiusKm), {
    keepPreviousData: true,
    revalidateOnFocus: false,
    revalidateOnReconnect: true,
    dedupingInterval: 15000,
    errorRetryCount: 2,
  });
}
