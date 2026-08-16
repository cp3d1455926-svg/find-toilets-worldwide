import { model, Schema, Types } from 'mongoose';
import type { GeoPoint } from '../types/geo.js';

/** 厕所文档的字段定义 (与 API 数据模型一致) */
export interface ToiletAttrs {
  /** OpenStreetMap 唯一 ID, 格式如 "node/12345" 或 "way/678" */
  osmId: string;
  name: string;
  /** GeoJSON Point, coordinates = [经度, 纬度] */
  location: GeoPoint;
  address?: string | null;
  openingHours?: string | null;
  /** 是否对公众开放 */
  accessibility: boolean;
  wheelchairAccessible: boolean;
  babyFacility: boolean;
  free: boolean;
  lastUpdated: Date;
}

/** 查询 (lean) 返回的文档形状 */
export type ToiletLean = ToiletAttrs & {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

const toiletSchema = new Schema<ToiletAttrs>(
  {
    osmId: { type: String, required: true, unique: true },
    name: { type: String, default: '' },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: (coords: number[]) => coords.length === 2,
          message: 'coordinates 必须是 [经度, 纬度] 两个数值',
        },
      },
    },
    address: { type: String, default: null },
    openingHours: { type: String, default: null },
    accessibility: { type: Boolean, default: true },
    wheelchairAccessible: { type: Boolean, default: false },
    babyFacility: { type: Boolean, default: false },
    free: { type: Boolean, default: true },
    lastUpdated: { type: Date, default: Date.now },
  },
  { timestamps: true, versionKey: false }
);

// 地理空间索引: 支撑 $nearSphere 附近查询 (必须建在 GeoJSON 字段上)
toiletSchema.index({ location: '2dsphere' });

// osmId 的唯一索引已在字段声明中通过 unique: true 创建 (用于数据去重)

export const Toilet = model<ToiletAttrs>('Toilet', toiletSchema);
