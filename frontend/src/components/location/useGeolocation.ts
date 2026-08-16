'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { LatLng } from '@/lib/types';
import { GEO_TIMEOUT_MS } from '@/lib/constants';

export type GeoStatus = 'idle' | 'loading' | 'success' | 'error';

export interface GeoState {
  status: GeoStatus;
  position: LatLng | null;
  /** 定位精度（米） */
  accuracy: number | null;
  error: string | null;
}

const UNSUPPORTED_MSG = '当前浏览器不支持定位功能';
const DENIED_MSG = '定位权限被拒绝，请在浏览器设置中允许访问位置信息';
const TIMEOUT_MSG = '定位超时，请重试';
const UNAVAILABLE_MSG = '无法获取当前位置，请检查 GPS 或网络连接';

/** 获取用户位置（Geolocation API），返回状态与 locate 触发函数 */
export function useGeolocation(): GeoState & { locate: () => void } {
  const [state, setState] = useState<GeoState>({
    status: 'idle',
    position: null,
    accuracy: null,
    error: null,
  });
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const locate = useCallback(() => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      setState({ status: 'error', position: null, accuracy: null, error: UNSUPPORTED_MSG });
      return;
    }
    setState((s) => ({ ...s, status: 'loading', error: null }));

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!mounted.current) return;
        setState({
          status: 'success',
          position: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          accuracy: pos.coords.accuracy,
          error: null,
        });
      },
      (err) => {
        if (!mounted.current) return;
        const msg =
          err.code === err.PERMISSION_DENIED
            ? DENIED_MSG
            : err.code === err.TIMEOUT
              ? TIMEOUT_MSG
              : UNAVAILABLE_MSG;
        setState({ status: 'error', position: null, accuracy: null, error: msg });
      },
      { enableHighAccuracy: true, timeout: GEO_TIMEOUT_MS, maximumAge: 30000 }
    );
  }, []);

  return { ...state, locate };
}
