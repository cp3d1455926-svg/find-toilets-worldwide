'use client';

import useSWR from 'swr';
import type { Toilet } from '@/lib/types';
import { fetchToilet } from '@/lib/api';
import { API_BASE_URL } from '@/lib/constants';

/** 获取单个厕所详情 */
export function useToilet(id: string) {
  const key = `${API_BASE_URL}/toilets/${encodeURIComponent(id)}`;
  return useSWR<Toilet | null>(id ? key : null, () => fetchToilet(id), {
    revalidateOnFocus: false,
    revalidateOnReconnect: true,
    errorRetryCount: 1,
  });
}
