'use client';

import { useEffect, useState } from 'react';
import { Baby, Banknote, RotateCcw, Users, Accessibility } from 'lucide-react';
import type { Filters } from '@/lib/types';
import { RADIUS_OPTIONS_KM } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { useMediaQuery } from '@/hooks/useMediaQuery';

const DEFAULT_FILTERS: Filters = {
  radiusKm: 2,
  sort: 'distance',
  wheelchair: false,
  babyChanging: false,
  unisex: false,
  freeOnly: false,
};

const RADIUS_LABELS: Record<number, string> = {
  0.5: '500 米',
  1: '1 公里',
  2: '2 公里',
  5: '5 公里',
  10: '10 公里',
};

interface FilterSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filters: Filters;
  onChange: (filters: Filters) => void;
}

/** 筛选面板（移动端底部抽屉 / 桌面端右侧抽屉） */
export function FilterSheet({ open, onOpenChange, filters, onChange }: FilterSheetProps) {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const [draft, setDraft] = useState<Filters>(filters);

  // 每次打开时同步外部筛选值到草稿
  useEffect(() => {
    if (open) setDraft(filters);
  }, [open, filters]);

  const update = (patch: Partial<Filters>) => setDraft((d) => ({ ...d, ...patch }));

  const applyAndClose = () => {
    onChange(draft);
    onOpenChange(false);
  };

  const reset = () => {
    setDraft(DEFAULT_FILTERS);
    onChange(DEFAULT_FILTERS);
    onOpenChange(false);
  };

  const toggleRows: Array<{
    key: keyof Pick<Filters, 'wheelchair' | 'babyChanging' | 'unisex' | 'freeOnly'>;
    label: string;
    description: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'wheelchair',
      label: '无障碍设施',
      description: '仅显示轮椅可进入的厕所',
      icon: <Accessibility className="h-4 w-4 text-sky-500" aria-hidden />,
    },
    {
      key: 'babyChanging',
      label: '母婴设施',
      description: '仅显示配备母婴室的厕所',
      icon: <Baby className="h-4 w-4 text-pink-500" aria-hidden />,
    },
    {
      key: 'unisex',
      label: '无性别洗手间',
      description: '仅显示无性别厕所',
      icon: <Users className="h-4 w-4 text-violet-500" aria-hidden />,
    },
    {
      key: 'freeOnly',
      label: '仅看免费',
      description: '排除收费厕所',
      icon: <Banknote className="h-4 w-4 text-emerald-500" aria-hidden />,
    },
  ];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={isDesktop ? 'right' : 'bottom'} className="flex flex-col gap-0 overflow-y-auto">
        <SheetHeader className="pb-4">
          <SheetTitle>筛选与排序</SheetTitle>
          <SheetDescription>按距离、设施等条件过滤附近厕所</SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-6 pb-6">
          {/* 搜索半径 */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="radius">搜索半径</Label>
            <Select
              value={String(draft.radiusKm)}
              onValueChange={(v) => update({ radiusKm: Number(v) })}
            >
              <SelectTrigger id="radius">
                <SelectValue placeholder="选择半径" />
              </SelectTrigger>
              <SelectContent>
                {RADIUS_OPTIONS_KM.map((r) => (
                  <SelectItem key={r} value={String(r)}>
                    {RADIUS_LABELS[r]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 排序 */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="sort">排序方式</Label>
            <Select
              value={draft.sort}
              onValueChange={(v) => update({ sort: v as Filters['sort'] })}
            >
              <SelectTrigger id="sort">
                <SelectValue placeholder="选择排序" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="distance">距离最近</SelectItem>
                <SelectItem value="rating">评分最高</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator />

          {/* 设施开关 */}
          <div className="flex flex-col gap-4">
            <Label className="text-muted-foreground">设施要求</Label>
            {toggleRows.map((row) => (
              <div key={row.key} className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  {row.icon}
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{row.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {row.description}
                    </span>
                  </div>
                </div>
                <Switch
                  id={`filter-${row.key}`}
                  checked={draft[row.key]}
                  onCheckedChange={(checked) => update({ [row.key]: checked })}
                  aria-label={row.label}
                />
              </div>
            ))}
          </div>
        </div>

        <SheetFooter className="mt-auto gap-2 border-t pt-4">
          <Button
            variant="outline"
            onClick={reset}
            className={cn('w-full sm:w-auto')}
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
            重置
          </Button>
          <Button onClick={applyAndClose} className="w-full sm:w-auto">
            应用筛选
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
