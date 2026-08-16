'use client';

import { Loader2, LocateFixed, LocateOff } from 'lucide-react';
import type { GeoStatus } from '@/components/location/useGeolocation';
import { Button } from '@/components/ui/button';

interface LocateButtonProps {
  status: GeoStatus;
  onClick: () => void;
}

/** 定位按钮：加载中转圈，失败显示警示色 */
export function LocateButton({ status, onClick }: LocateButtonProps) {
  const loading = status === 'loading';
  return (
    <Button
      variant="secondary"
      size="icon"
      onClick={onClick}
      disabled={loading}
      aria-label={loading ? '正在定位…' : '定位到我的位置'}
      title={loading ? '正在定位…' : '定位到我的位置'}
      className="h-10 w-10 rounded-xl bg-background/90 shadow-md backdrop-blur"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : status === 'error' ? (
        <LocateOff className="h-4 w-4 text-destructive" />
      ) : (
        <LocateFixed className="h-4 w-4" />
      )}
    </Button>
  );
}
