'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';

const ORDER = ['light', 'dark', 'system'] as const;
const ICONS = {
  light: Sun,
  dark: Moon,
  system: Monitor,
} as const;
const LABELS = {
  light: '亮色主题',
  dark: '暗色主题',
  system: '跟随系统主题',
} as const;

/** 主题切换按钮：点击在 亮色 → 暗色 → 跟随系统 间循环 */
export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const current = (theme as (typeof ORDER)[number]) ?? 'system';
  const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length];
  const Icon = ICONS[current];
  const displayIcon = current === 'system' ? (resolvedTheme === 'dark' ? Moon : Sun) : Icon;

  return (
    <Button
      variant="secondary"
      size="icon"
      onClick={() => setTheme(next)}
      aria-label={`当前：${LABELS[current]}，点击切换为${LABELS[next]}`}
      title={`当前：${LABELS[current]}，点击切换为${LABELS[next]}`}
      className="h-10 w-10 rounded-xl bg-background/90 shadow-md backdrop-blur"
    >
      <displayIcon className="h-4 w-4" />
    </Button>
  );
}
