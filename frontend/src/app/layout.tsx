import type { Metadata, Viewport } from 'next';
import { ThemeProvider } from '@/components/theme-provider';
import { SWRProvider } from '@/components/swr-provider';
import 'leaflet/dist/leaflet.css';
import 'react-leaflet-cluster/lib/styles.min.css';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: '全球找厕所',
    template: '%s · 全球找厕所',
  },
  description:
    '在全球范围内快速找到附近可用的公共厕所，查看开放时间、费用与无障碍设施。',
  keywords: ['厕所', '洗手间', '卫生间', 'Toilet', 'Restroom', '地图', '附近'],
  applicationName: '全球找厕所',
  icons: {
    icon: '/icon.svg',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0f' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="min-h-dvh">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <SWRProvider>
            <a
              href="#main"
              className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-foreground"
            >
              跳到主要内容
            </a>
            {children}
          </SWRProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
