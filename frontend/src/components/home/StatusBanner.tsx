'use client';

import { Loader2, RefreshCw, TriangleAlert, FlaskConical } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface StatusBannerProps {
  locating: boolean;
  geoError: string | null;
  apiError: string | null;
  isDemo: boolean;
  isLoadingFirst: boolean;
  onRetry: () => void;
}

/** 顶部状态提示：定位中 / 定位失败 / API 错误 / 演示数据 / 首次加载 */
export function StatusBanner({
  locating,
  geoError,
  apiError,
  isDemo,
  isLoadingFirst,
  onRetry,
}: StatusBannerProps) {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-28 z-40 flex flex-col items-center gap-2 px-4 md:top-32"
      aria-live="polite"
    >
      {isLoadingFirst ? (
        <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-background/95 px-4 py-2 text-xs font-medium shadow-md backdrop-blur">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden />
          正在搜索附近的厕所…
        </div>
      ) : null}

      {locating ? (
        <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-background/95 px-4 py-2 text-xs font-medium shadow-md backdrop-blur">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden />
          正在获取你的位置…
        </div>
      ) : null}

      {geoError ? (
        <div
          role="alert"
          className="pointer-events-auto flex max-w-md items-center gap-2 rounded-xl bg-destructive/10 px-4 py-2 text-xs font-medium text-destructive shadow-md backdrop-blur"
        >
          <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden />
          <span>{geoError}</span>
        </div>
      ) : null}

      {apiError ? (
        <div
          role="alert"
          className="pointer-events-auto flex max-w-md items-center gap-2 rounded-xl bg-destructive/10 px-4 py-2 text-xs font-medium text-destructive shadow-md backdrop-blur"
        >
          <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1 truncate">{apiError}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={onRetry}
            className="h-7 shrink-0 px-2 text-xs"
          >
            <RefreshCw className="h-3 w-3" aria-hidden />
            重试
          </Button>
        </div>
      ) : null}

      {isDemo ? (
        <div
          className={cn(
            'pointer-events-auto flex items-center gap-2 rounded-full bg-amber-100 px-4 py-1.5 text-xs font-medium text-amber-800 shadow-md dark:bg-amber-900/50 dark:text-amber-300'
          )}
        >
          <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden />
          演示模式：正在显示模拟数据（未连接后端）
        </div>
      ) : null}
    </div>
  );
}
