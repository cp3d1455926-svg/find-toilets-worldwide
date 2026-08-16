'use client';

import { useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { Loader2, LocateFixed, Search, X } from 'lucide-react';
import type { GeocodeResult } from '@/lib/types';
import { geocodeFetcher } from '@/lib/geocode';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

interface SearchBarProps {
  onPick: (result: GeocodeResult) => void;
  onLocate: () => void;
}

/**
 * 地址/地点搜索栏。
 * 输入防抖后通过同源 /api/geocode 代理调用 Nominatim，
 * 支持键盘上下选择与回车确认（combobox 语义）。
 */
export function SearchBar({ onPick, onLocate }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  const debounced = useDebouncedValue(query.trim(), 350);

  const { data: results, isValidating } = useSWR<GeocodeResult[]>(
    debounced.length >= 2 ? `/api/geocode?q=${encodeURIComponent(debounced)}` : null,
    geocodeFetcher,
    { revalidateOnFocus: false, dedupingInterval: 60000, errorRetryCount: 0 }
  );

  const list = useMemo(() => results ?? [], [results]);

  const pick = (result: GeocodeResult) => {
    onPick(result);
    setQuery(result.label);
    setOpen(false);
    setActive(-1);
    inputRef.current?.blur();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || list.length === 0) {
      if (e.key === 'ArrowDown' && list.length > 0) {
        e.preventDefault();
        setOpen(true);
        setActive(0);
      }
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActive((i) => (i + 1) % list.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActive((i) => (i - 1 + list.length) % list.length);
        break;
      case 'Enter':
        e.preventDefault();
        pick(list[active >= 0 ? active : 0]);
        break;
      case 'Escape':
        e.preventDefault();
        setOpen(false);
        setActive(-1);
        break;
    }
  };

  const clear = () => {
    setQuery('');
    setOpen(false);
    setActive(-1);
    inputRef.current?.focus();
  };

  return (
    <div className="pointer-events-auto relative mx-3 md:mx-4 md:max-w-xl">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          ref={inputRef}
          role="combobox"
          aria-expanded={open && list.length > 0}
          aria-controls="geocode-results"
          aria-activedescendant={
            active >= 0 ? `geocode-option-${active}` : undefined
          }
          aria-autocomplete="list"
          aria-label="搜索地点"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={handleKeyDown}
          placeholder="搜索城市、街道或地点…"
          className="h-11 rounded-xl border-0 bg-background/95 pl-9 pr-16 text-sm shadow-md backdrop-blur"
          autoComplete="off"
        />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {isValidating && debounced.length >= 2 ? (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-label="搜索中" />
          ) : null}
          {query ? (
            <button
              type="button"
              onClick={clear}
              className="rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              aria-label="清空搜索"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onLocate}
              className="flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10"
              aria-label="使用当前位置搜索"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              我的位置
            </button>
          )}
        </div>
      </div>

      {open && debounced.length >= 2 ? (
        <ul
          id="geocode-results"
          role="listbox"
          aria-label="搜索结果"
          className="absolute inset-x-0 top-full z-50 mt-2 max-h-72 overflow-y-auto rounded-xl border bg-popover py-1 shadow-xl"
        >
          {list.map((result, i) => (
            <li
              key={`${result.lat}-${result.lng}-${i}`}
              id={`geocode-option-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(result);
              }}
              onMouseEnter={() => setActive(i)}
              className={cn(
                'cursor-pointer px-3 py-2.5 text-sm hover:bg-accent',
                i === active && 'bg-accent'
              )}
            >
              <span className="line-clamp-2">{result.label}</span>
            </li>
          ))}
          {!isValidating && list.length === 0 ? (
            <li className="px-3 py-3 text-sm text-muted-foreground">
              未找到相关地点，换个关键词试试
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
