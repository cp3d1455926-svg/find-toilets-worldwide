import { z } from 'zod';
import { asyncHandler } from '../middlewares/asyncHandler.js';
import { env, SYNC_DEFAULT_BBOX } from '../config/env.js';
import { syncRegion } from '../services/syncService.js';
import { ApiError } from '../utils/errors.js';
import {
  assertBBoxValid,
  bboxAreaKm2,
  bboxFromCenter,
  type BBox,
} from '../utils/bbox.js';

const bboxTupleSchema = z.tuple([
  z.number().min(-90).max(90),
  z.number().min(-180).max(180),
  z.number().min(-90).max(90),
  z.number().min(-180).max(180),
]);

/** POST /api/v1/sync 请求体 */
export const syncBodySchema = z
  .object({
    /** [south, west, north, east] */
    bbox: bboxTupleSchema.optional(),
    center: z
      .object({
        lng: z.number().min(-180).max(180),
        lat: z.number().min(-90).max(90),
      })
      .optional(),
    radius: z.number().int().min(100).max(50_000).optional(),
  })
  .refine((value) => !(value.bbox && value.center), {
    message: 'bbox 与 center 只能提供其一',
  });
export type SyncBody = z.infer<typeof syncBodySchema>;

/** 触发一次数据同步 */
export const sync = asyncHandler(async (req, res) => {
  const body = (req.validated?.body ?? {}) as SyncBody;

  let bbox: BBox;
  if (body.bbox) {
    bbox = {
      south: body.bbox[0],
      west: body.bbox[1],
      north: body.bbox[2],
      east: body.bbox[3],
    };
    assertBBoxValid(bbox);
  } else if (body.center) {
    bbox = bboxFromCenter(body.center.lng, body.center.lat, body.radius ?? 5_000);
  } else {
    bbox = SYNC_DEFAULT_BBOX;
  }

  // 面积保护, 防止误操作全量查询
  const areaKm2 = bboxAreaKm2(bbox);
  if (areaKm2 > env.SYNC_MAX_BBOX_AREA_KM2) {
    throw new ApiError(
      400,
      'BBOX_TOO_LARGE',
      `同步区域过大 (~${areaKm2.toFixed(0)} km²), 超过上限 ${env.SYNC_MAX_BBOX_AREA_KM2} km²`
    );
  }

  const result = await syncRegion(bbox);

  // 与 docs/api.md 契约一致: success + message + syncId (+ 附上完整统计)
  const syncId = `sync_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  res.status(200).json({
    success: true,
    message: '数据同步完成',
    syncId,
    data: result,
  });
});
