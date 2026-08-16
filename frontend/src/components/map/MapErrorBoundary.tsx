'use client';

import { Component, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/** 地图加载错误边界：渲染失败时展示友好提示而非白屏 */
export class MapErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div
          role="alert"
          className="flex h-full w-full flex-col items-center justify-center gap-3 bg-muted p-6 text-center"
        >
          <AlertTriangle className="h-8 w-8 text-destructive" aria-hidden />
          <p className="text-sm font-semibold">地图加载失败</p>
          <p className="max-w-xs text-xs text-muted-foreground">
            可能是网络连接或瓦片服务暂时不可用，请检查网络后刷新页面重试。
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}
