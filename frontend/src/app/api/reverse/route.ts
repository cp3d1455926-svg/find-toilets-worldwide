import { NextRequest, NextResponse } from 'next/server';

/**
 * 逆地理编码代理：坐标 → 地址描述（Nominatim）。
 */
const NOMINATIM = 'https://nominatim.openstreetmap.org';
const USER_AGENT = 'find-toilets-worldwide/1.0 (web frontend reverse geocoding proxy)';

export async function GET(req: NextRequest) {
  const lat = req.nextUrl.searchParams.get('lat');
  const lng = req.nextUrl.searchParams.get('lng');

  if (!lat || !lng) {
    return NextResponse.json({ error: '缺少查询参数 lat/lng' }, { status: 400 });
  }

  try {
    const url = new URL(`${NOMINATIM}/reverse`);
    url.searchParams.set('lat', lat);
    url.searchParams.set('lon', lng);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('zoom', '16');
    url.searchParams.set('accept-language', 'zh-CN,zh,en');

    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `逆地理编码服务异常 (HTTP ${res.status})` },
        { status: 502 }
      );
    }

    const data = (await res.json()) as { display_name?: string; error?: string };
    if (data.error || !data.display_name) {
      return NextResponse.json({ label: null });
    }
    return NextResponse.json({ label: data.display_name });
  } catch {
    return NextResponse.json(
      { error: '逆地理编码服务不可用' },
      { status: 502 }
    );
  }
}
