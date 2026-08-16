import { NextRequest, NextResponse } from 'next/server';

/**
 * 地址搜索代理：转发到 OpenStreetMap Nominatim。
 * 服务端代理避免浏览器直接请求 Nominatim 的合规问题（User-Agent / 限流）。
 */
const NOMINATIM = 'https://nominatim.openstreetmap.org';
const USER_AGENT = 'find-toilets-worldwide/1.0 (web frontend geocoding proxy)';

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim();

  if (!q) {
    return NextResponse.json({ error: '缺少查询参数 q' }, { status: 400 });
  }

  try {
    const url = new URL(`${NOMINATIM}/search`);
    url.searchParams.set('q', q);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('limit', '5');
    url.searchParams.set('accept-language', 'zh-CN,zh,en');

    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `地理编码服务异常 (HTTP ${res.status})` },
        { status: 502 }
      );
    }

    const data = (await res.json()) as Array<{
      display_name?: string;
      lat?: string;
      lon?: string;
    }>;

    const results = data
      .filter((item) => item.display_name && item.lat && item.lon)
      .map((item) => ({
        label: item.display_name as string,
        lat: Number.parseFloat(item.lat as string),
        lng: Number.parseFloat(item.lon as string),
      }));

    return NextResponse.json(results);
  } catch {
    return NextResponse.json(
      { error: '地理编码服务不可用，请稍后重试' },
      { status: 502 }
    );
  }
}
