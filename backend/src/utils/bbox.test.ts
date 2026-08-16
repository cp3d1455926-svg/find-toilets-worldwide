import { describe, expect, it } from 'vitest';
import { ApiError } from './errors.js';
import {
  assertBBoxValid,
  bboxAreaKm2,
  bboxFromCenter,
  parseBBoxString,
} from './bbox.js';

describe('parseBBoxString', () => {
  it('解析 "south,west,north,east"', () => {
    expect(parseBBoxString('52.5,13.3,52.6,13.5')).toEqual({
      south: 52.5,
      west: 13.3,
      north: 52.6,
      east: 13.5,
    });
  });

  it('非法格式抛出 ApiError(400)', () => {
    expect(() => parseBBoxString('a,b,c,d')).toThrow(ApiError);
    expect(() => parseBBoxString('52.5,13.3')).toThrow(ApiError);
  });

  it('south >= north 抛出 ApiError', () => {
    expect(() => parseBBoxString('52.6,13.3,52.5,13.5')).toThrow(/south/);
  });
});

describe('bboxFromCenter', () => {
  it('半径换算: 赤道附近 111.32km ≈ 1 度', () => {
    const bbox = bboxFromCenter(0, 0, 111_320);
    expect(bbox.north - bbox.south).toBeCloseTo(1, 1);
    expect(bbox.east - bbox.west).toBeCloseTo(1, 1);
  });

  it('高纬度经度跨度变大 (cos 修正)', () => {
    const bbox60 = bboxFromCenter(0, 60, 111_320);
    expect(bbox60.east - bbox60.west).toBeGreaterThan(2);
  });

  it('坐标被钳制在合法范围内', () => {
    const bbox = bboxFromCenter(0, 89.999, 500_000);
    expect(bbox.north).toBeLessThanOrEqual(90);
    expect(bbox.south).toBeGreaterThanOrEqual(-90);
  });
});

describe('assertBBoxValid', () => {
  it('合法 bbox 不抛错', () => {
    expect(() =>
      assertBBoxValid({ south: 52.5, west: 13.3, north: 52.6, east: 13.5 })
    ).not.toThrow();
  });

  it('west >= east 抛出 ApiError', () => {
    expect(() =>
      assertBBoxValid({ south: 52.5, west: 13.5, north: 52.6, east: 13.3 })
    ).toThrow(ApiError);
  });
});

describe('bboxAreaKm2', () => {
  it('约 1°×1° (赤道) 约为 12391 km²', () => {
    const area = bboxAreaKm2({ south: -0.5, west: -0.5, north: 0.5, east: 0.5 });
    expect(area).toBeGreaterThan(12_000);
    expect(area).toBeLessThan(12_500);
  });

  it('零面积返回 0', () => {
    expect(bboxAreaKm2({ south: 1, west: 1, north: 1, east: 1 })).toBe(0);
  });
});
