'use client';

import { MapPin } from 'lucide-react';
import type { Toilet } from '@/lib/types';
import { formatDistance } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { FacilityBadges } from './FacilityBadges';

interface ToiletCardProps {
  toilet: Toilet;
  selected: boolean;
  onSelect: (toilet: Toilet) => void;
}

/** 厕所简要信息卡片 */
export function ToiletCard({ toilet, selected, onSelect }: ToiletCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(toilet)}
      className={cn(
        'w-full rounded-xl text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
        selected ? 'ring-2 ring-primary' : 'hover:opacity-90'
      )}
      aria-pressed={selected}
      aria-label={`查看 ${toilet.name} 详情`}
    >
      <Card
        className={cn(
          'p-3 transition-colors',
          selected ? 'border-primary bg-accent/40' : 'hover:bg-accent/50'
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 flex-1 truncate text-sm font-semibold leading-snug">
            {toilet.name}
          </h3>
          {typeof toilet.distanceMeters === 'number' ? (
            <span className="shrink-0 text-xs font-medium text-muted-foreground">
              {formatDistance(toilet.distanceMeters)}
            </span>
          ) : null}
        </div>
        {toilet.address ? (
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="h-3 w-3 shrink-0" aria-hidden />
            <span className="truncate">{toilet.address}</span>
          </p>
        ) : null}
        <div className="mt-2">
          <FacilityBadges toilet={toilet} compact />
        </div>
      </Card>
    </button>
  );
}
