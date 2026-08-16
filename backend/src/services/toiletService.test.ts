import { describe, expect, it } from 'vitest';
import { elementToToiletInput } from './toiletService.js';
import type { OverpassElement } from '../types/overpass.js';

function makeNode(
  id: number,
  tags: Record<string, string>,
  lat = 52.52,
  lon = 13.405
): OverpassElement {
  return { type: 'node', id, lat, lon, tags };
}

function makeWay(id: number, tags: Record<string, string>, center?: { lat: number; lon: number }): OverpassElement {
  return { type: 'way', id, tags, center };
}

describe('elementToToiletInput', () => {
  it('把带 amenity=toilets 标签的 node 转换为入库数据', () => {
    const input = elementToToiletInput(
      makeNode(123, {
        amenity: 'toilets',
        name: '人民公园厕所',
        wheelchair: 'yes',
        fee: 'no',
        opening_hours: '24/7',
      })
    );

    expect(input).not.toBeNull();
    expect(input).toMatchObject({
      osmId: 'node/123',
      name: '人民公园厕所',
      accessibility: true,
      wheelchairAccessible: true,
      babyFacility: false,
      free: true,
      openingHours: '24/7',
    });
    // GeoJSON 坐标顺序: [经度, 纬度]
    expect(input?.location.coordinates).toEqual([13.405, 52.52]);
  });

  it('非厕所元素返回 null', () => {
    expect(elementToToiletInput(makeNode(1, { amenity: 'restaurant' }))).toBeNull();
  });

  it('无标签元素返回 null (过滤 Overpass 的成员节点)', () => {
    expect(elementToToiletInput({ type: 'node', id: 2 })).toBeNull();
  });

  it('way 使用 center 作为坐标', () => {
    const input = elementToToiletInput(
      makeWay(456, { amenity: 'toilets' }, { lat: 52.5, lon: 13.4 })
    );
    expect(input?.osmId).toBe('way/456');
    expect(input?.location.coordinates).toEqual([13.4, 52.5]);
  });

  it('没有 center 的 way 返回 null', () => {
    expect(elementToToiletInput(makeWay(456, { amenity: 'toilets' }))).toBeNull();
  });

  it('access=private 时 accessibility 为 false', () => {
    const input = elementToToiletInput(
      makeNode(7, { amenity: 'toilets', access: 'private' })
    );
    expect(input?.accessibility).toBe(false);
  });

  it('changing_table=yes 时 babyFacility 为 true', () => {
    const input = elementToToiletInput(
      makeNode(8, { amenity: 'toilets', changing_table: 'yes' })
    );
    expect(input?.babyFacility).toBe(true);
  });

  it('fee=yes 时 free 为 false', () => {
    const input = elementToToiletInput(
      makeNode(9, { amenity: 'toilets', fee: 'yes' })
    );
    expect(input?.free).toBe(false);
  });

  it('坐标越界时返回 null', () => {
    expect(
      elementToToiletInput(makeNode(10, { amenity: 'toilets' }, 95, 13.4))
    ).toBeNull();
  });

  it('osmId 区分 node 与 way', () => {
    const node = elementToToiletInput(makeNode(1, { amenity: 'toilets' }));
    const way = elementToToiletInput(makeWay(1, { amenity: 'toilets' }, { lat: 1, lon: 1 }));
    expect(node?.osmId).toBe('node/1');
    expect(way?.osmId).toBe('way/1');
  });
});
