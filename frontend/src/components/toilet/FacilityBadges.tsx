import type { Toilet } from '@/lib/types';
import { feeLabel } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface FacilityBadgesProps {
  toilet: Toilet;
  /** 紧凑模式（地图弹窗/列表卡片） */
  compact?: boolean;
}

/** 厕所设施徽章：费用 / 无障碍 / 母婴 / 无性别 / 评分 */
export function FacilityBadges({ toilet, compact = false }: FacilityBadgesProps) {
  const items: Array<{ key: string; label: string; className: string }> = [];

  if (toilet.fee === 'free') {
    items.push({
      key: 'free',
      label: '免费',
      className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
    });
  } else if (toilet.fee === 'paid') {
    items.push({
      key: 'paid',
      label: '收费',
      className: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
    });
  }

  if (toilet.wheelchair) {
    items.push({
      key: 'wheelchair',
      label: '♿ 无障碍',
      className: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300',
    });
  }

  if (toilet.babyChanging) {
    items.push({
      key: 'baby',
      label: '🍼 母婴',
      className: 'bg-pink-100 text-pink-800 dark:bg-pink-900/40 dark:text-pink-300',
    });
  }

  if (toilet.unisex) {
    items.push({
      key: 'unisex',
      label: '⚥ 无性别',
      className: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300',
    });
  }

  if (!compact && toilet.rating != null) {
    items.push({
      key: 'rating',
      label: `★ ${toilet.rating.toFixed(1)}`,
      className: 'bg-muted text-foreground',
    });
  }

  if (items.length === 0) {
    return (
      <span className="text-xs text-muted-foreground">
        {toilet.fee ? feeLabel(toilet.fee) : '设施信息未知'}
      </span>
    );
  }

  return (
    <div className="flex flex-wrap gap-1" aria-label="设施信息">
      {items.map((item) => (
        <span
          key={item.key}
          className={cn(
            'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium leading-4',
            item.className
          )}
        >
          {item.label}
        </span>
      ))}
    </div>
  );
}
