'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  CircleDollarSign,
  Clock,
  MapPin,
  Navigation,
  RefreshCw,
  Share2,
  Check,
  Star,
  Users,
  ExternalLink,
} from 'lucide-react';
import { useToilet } from '@/hooks/useToilet';
import { useGeolocation } from '@/components/location/useGeolocation';
import { FacilityBadges } from './FacilityBadges';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import type { Toilet } from '@/lib/types';
import { feeLabel, formatDistance, formatRatingStars, genderLabel, haversineMeters } from '@/lib/utils';

const DetailMap = dynamic(() => import('@/components/map/DetailMap'), {
  ssr: false,
  loading: () => <Skeleton className="h-56 w-full rounded-xl" />,
});

interface ToiletDetailClientProps {
  id: string;
}

/** 厕所详情页（客户端数据获取 + 交互） */
export function ToiletDetailClient({ id }: ToiletDetailClientProps) {
  const router = useRouter();
  const { data, error, isLoading, mutate } = useToilet(id);
  const { position, status, locate } = useGeolocation();
  const [copied, setCopied] = useState(false);

  // 进入详情页自动定位（用于显示距离与导航）
  useEffect(() => {
    locate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const distance =
    status === 'success' && position && data
      ? haversineMeters(position, data)
      : null;

  const share = async () => {
    const url = window.location.href;
    if (data && typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({ title: data.name, text: data.address, url });
        return;
      } catch {
        // 用户取消分享，回退到复制链接
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // 剪贴板不可用时忽略
    }
  };

  const copyAddress = async () => {
    if (!data?.address) return;
    try {
      await navigator.clipboard.writeText(data.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-dvh bg-background">
      {/* 顶部栏 */}
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b bg-background/90 px-3 py-2.5 backdrop-blur">
        <Button variant="ghost" size="icon-sm" onClick={() => router.back()} aria-label="返回">
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-base font-semibold">
          {isLoading ? '厕所详情' : data?.name ?? '厕所详情'}
        </h1>
        <Button variant="ghost" size="icon-sm" onClick={share} aria-label="分享">
          {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Share2 className="h-4 w-4" />}
        </Button>
      </header>

      <main className="mx-auto w-full max-w-2xl px-4 py-4 pb-16">
        {isLoading && !data ? <DetailSkeleton /> : null}

        {error && !data ? (
          <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/5 px-6 py-10 text-center">
            <AlertTriangle className="h-8 w-8 text-destructive" aria-hidden />
            <p className="text-sm font-medium">加载厕所信息失败</p>
            <p className="max-w-xs text-xs text-muted-foreground">
              {error instanceof Error ? error.message : '网络异常，请稍后重试'}
            </p>
            <Button variant="outline" size="sm" onClick={() => void mutate()}>
              <RefreshCw className="h-4 w-4" aria-hidden />
              重试
            </Button>
          </div>
        ) : null}

        {!isLoading && !error && !data ? <NotFoundState /> : null}

        {data ? (
          <DetailContent
            toilet={data}
            distance={distance}
            userLocation={status === 'success' ? position : null}
            onLocate={locate}
            onCopyAddress={copyAddress}
            copied={copied}
          />
        ) : null}
      </main>
    </div>
  );
}

function DetailContent({
  toilet,
  distance,
  userLocation,
  onLocate,
  onCopyAddress,
  copied,
}: {
  toilet: Toilet;
  distance: number | null;
  userLocation: { lat: number; lng: number } | null;
  onLocate: () => void;
  onCopyAddress: () => void;
  copied: boolean;
}) {
  const navUrl = `https://www.google.com/maps/dir/?api=1&destination=${toilet.lat},${toilet.lng}`;

  return (
    <div className="flex flex-col gap-4">
      {/* 标题与评分 */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-xl font-bold leading-snug">{toilet.name}</h2>
          {toilet.rating != null ? (
            <div className="flex shrink-0 flex-col items-end" aria-label={`评分 ${toilet.rating.toFixed(1)}`}>
              <span className="text-sm font-semibold text-amber-500">
                {formatRatingStars(toilet.rating)}
              </span>
              <span className="text-xs text-muted-foreground">
                {toilet.rating.toFixed(1)} · {toilet.reviewCount ?? 0} 条评价
              </span>
            </div>
          ) : null}
        </div>
        <div className="mt-2">
          <FacilityBadges toilet={toilet} />
        </div>
      </div>

      {/* 地图 */}
      <div className="h-56 w-full overflow-hidden rounded-xl border">
        <DetailMap toilet={toilet} userLocation={userLocation} />
      </div>

      {/* 基本信息 */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 text-sm">
          {toilet.address ? (
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              <div className="min-w-0 flex-1">
                <div className="font-medium">地址</div>
                <div className="text-muted-foreground">{toilet.address}</div>
              </div>
              <Button variant="ghost" size="icon-sm" onClick={onCopyAddress} aria-label="复制地址">
                {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <CopyIcon />}
              </Button>
            </div>
          ) : null}

          <Separator />

          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            <div>
              <div className="font-medium">开放时间</div>
              <div className="text-muted-foreground">{toilet.openingHours || '未知'}</div>
            </div>
          </div>

          <Separator />

          <div className="flex items-start gap-2.5">
            <CircleDollarSign className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            <div>
              <div className="font-medium">费用</div>
              <div className="text-muted-foreground">{feeLabel(toilet.fee)}</div>
            </div>
          </div>

          <Separator />

          <div className="flex items-start gap-2.5">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            <div>
              <div className="font-medium">类型</div>
              <div className="text-muted-foreground">{genderLabel(toilet.gender)}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 设施明细 */}
      {toilet.facilities && toilet.facilities.length > 0 ? (
        <Card>
          <CardContent className="p-4">
            <div className="mb-2 text-sm font-medium">设施</div>
            <div className="flex flex-wrap gap-1.5">
              {toilet.facilities.map((f) => (
                <Badge key={f} variant="secondary">
                  {f}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* 距离与导航 */}
      <div className="flex flex-col gap-2 rounded-xl border bg-muted/50 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">距你的位置</span>
          {distance != null ? (
            <span className="font-semibold">{formatDistance(distance)}</span>
          ) : (
            <button type="button" onClick={onLocate} className="font-medium text-primary hover:underline">
              定位后查看距离
            </button>
          )}
        </div>
        <a
          href={navUrl}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <Navigation className="h-4 w-4" aria-hidden />
          开始导航
          <ExternalLink className="h-3.5 w-3.5 opacity-70" aria-hidden />
        </a>
      </div>

      {/* 数据来源 */}
      <p className="text-center text-xs text-muted-foreground">
        {toilet.source ? `数据来源：${toilet.source}` : '数据来源：OpenStreetMap 社区'}
        {toilet.updatedAt ? ` · 更新于 ${toilet.updatedAt}` : ''}
      </p>
    </div>
  );
}

function CopyIcon() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  );
}

function NotFoundState() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border px-6 py-12 text-center">
      <AlertTriangle className="h-8 w-8 text-muted-foreground" aria-hidden />
      <p className="text-sm font-medium">未找到该厕所</p>
      <p className="max-w-xs text-xs text-muted-foreground">
        该厕所可能已下线或链接有误。
      </p>
      <Button asChild variant="outline" size="sm">
        <Link href="/">
          <MapPin className="h-4 w-4" aria-hidden />
          返回地图
        </Link>
      </Button>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="加载中">
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-56 w-full rounded-xl" />
      <Skeleton className="h-40 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
    </div>
  );
}
