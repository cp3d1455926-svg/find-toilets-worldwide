'use client';

import { ChevronDown, SlidersHorizontal, ToiletIcon } from 'lucide-react';
import type { Toilet } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ToiletList } from './ToiletList';

interface ToiletPanelProps {
  open: boolean;
  onToggle: () => void;
  toilets: Toilet[];
  total: number;
  isLoading: boolean;
  selectedId: string | null;
  onSelect: (toilet: Toilet) => void;
  onOpenFilter: () => void;
}

/**
 * 厕所结果面板：
 * - 移动端：底部抽屉（可折叠）
 * - 桌面端：右侧卡片（可折叠为小按钮）
 */
export function ToiletPanel({
  open,
  onToggle,
  toilets,
  total,
  isLoading,
  selectedId,
  onSelect,
  onOpenFilter,
}: ToiletPanelProps) {
  return (
    <div
      className={cn(
        'absolute z-30',
        'inset-x-0 bottom-0',
        'md:inset-x-auto md:bottom-4 md:right-4 md:top-24 md:w-[360px]'
      )}
    >
      {/* 移动端底部抽屉 */}
      <section
        className={cn(
          'pointer-events-auto bg-background shadow-2xl md:hidden',
          open
            ? 'max-h-[48dvh] rounded-t-2xl border-t'
            : 'rounded-t-2xl border-t'
        )}
        aria-label="附近厕所列表"
      >
        <PanelHeader
          total={total}
          open={open}
          onToggle={onToggle}
          onOpenFilter={onOpenFilter}
        />
        {open ? (
          <div className="max-h-[calc(48dvh-3.5rem)] overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
            <ToiletList
              toilets={toilets}
              loading={isLoading}
              selectedId={selectedId}
              onSelect={onSelect}
            />
          </div>
        ) : null}
      </section>

      {/* 桌面端右侧卡片 */}
      <section
        className={cn(
          'pointer-events-auto hidden h-full flex-col overflow-hidden rounded-2xl border bg-background shadow-xl md:flex',
          !open && 'w-14 items-center justify-center'
        )}
        aria-label="附近厕所列表"
      >
        {open ? (
          <>
            <PanelHeader
              total={total}
              open={open}
              onToggle={onToggle}
              onOpenFilter={onOpenFilter}
            />
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <ToiletList
                toilets={toilets}
                loading={isLoading}
                selectedId={selectedId}
                onSelect={onSelect}
              />
            </div>
          </>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggle}
            className="h-14 w-14"
            aria-label="展开厕所列表"
          >
            <ToiletIcon className="h-5 w-5" />
          </Button>
        )}
      </section>
    </div>
  );
}

interface PanelHeaderProps {
  total: number;
  open: boolean;
  onToggle: () => void;
  onOpenFilter: () => void;
}

function PanelHeader({ total, open, onToggle, onOpenFilter }: PanelHeaderProps) {
  return (
    <div className="flex items-center gap-2 px-3 py-2.5">
      {/* 移动端抓手 */}
      <div className="mx-auto absolute left-1/2 top-1 h-1 w-10 -translate-x-1/2 rounded-full bg-muted-foreground/30 md:hidden" aria-hidden />
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <ToiletIcon className="h-4 w-4 shrink-0 text-primary" aria-hidden />
        <span className="truncate text-sm font-semibold">
          附近厕所{total > 0 ? ` · ${total}` : ''}
        </span>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onOpenFilter}
        aria-label="筛选条件"
        className="shrink-0"
      >
        <SlidersHorizontal className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onToggle}
        aria-label={open ? '收起列表' : '展开列表'}
        className="shrink-0"
      >
        <ChevronDown
          className={cn('h-4 w-4 transition-transform', !open && 'rotate-180')}
        />
      </Button>
    </div>
  );
}
