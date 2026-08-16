'use client';

import { MapPinOff, SearchX } from 'lucide-react';
import type { Toilet } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { ToiletCard } from './ToiletCard';

interface ToiletListProps {
  toilets: Toilet[];
  loading: boolean;
  selectedId: string | null;
  onSelect: (toilet: Toilet) => void;
}

/** 厕所列表（含加载骨架与空状态） */
export function ToiletList({ toilets, loading, selectedId, onSelect }: ToiletListProps) {
  if (loading) {
    return (
      <div className="flex flex-col gap-2 p-2" aria-busy="true" aria-label="加载中">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[86px] w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (toilets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 px-6 py-10 text-center">
        <SearchX className="h-8 w-8 text-muted-foreground" aria-hidden />
        <p className="text-sm font-medium">此范围内没有找到厕所</p>
        <p className="max-w-xs text-xs text-muted-foreground">
          试试扩大搜索半径、换个位置，或点击「搜索此区域」。
        </p>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-2 p-2">
      {toilets.map((toilet) => (
        <li key={toilet.id}>
          <ToiletCard
            toilet={toilet}
            selected={toilet.id === selectedId}
            onSelect={onSelect}
          />
        </li>
      ))}
    </ul>
  );
}
