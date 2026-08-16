import { describe, expect, it } from 'vitest';
import { buildToiletsQuery } from './overpass.js';
import type { BBox } from '../types/geo.js';

const bbox: BBox = { south: 52.5, west: 13.3, north: 52.6, east: 13.5 };

describe('buildToiletsQuery', () => {
  it('包含 bbox、timeout 与 amenity=toilets 过滤', () => {
    const query = buildToiletsQuery(bbox, 60);
    expect(query).toContain('[out:json][timeout:60]');
    expect(query).toContain('node["amenity"="toilets"](52.5,13.3,52.6,13.5)');
    expect(query).toContain('way["amenity"="toilets"](52.5,13.3,52.6,13.5)');
    expect(query).toContain('out center');
  });

  it('timeout 参数生效', () => {
    expect(buildToiletsQuery(bbox, 120)).toContain('[timeout:120]');
  });
});
