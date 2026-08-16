import { z } from 'zod';
import { asyncHandler } from '../middlewares/asyncHandler.js';
import {
  findNearbyToilets,
  findToiletByIdOrOsmId,
  toToiletResponse,
} from '../services/toiletService.js';
import { ApiError } from '../utils/errors.js';

/** GET /api/v1/toilets/nearby 查询参数 */
export const nearbyQuerySchema = z.object({
  lng: z.coerce.number().min(-180).max(180),
  lat: z.coerce.number().min(-90).max(90),
  radius: z.coerce.number().int().min(1).max(50_000).default(2000),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
export type NearbyQuery = z.infer<typeof nearbyQuerySchema>;

/** 查询附近厕所 */
export const getNearby = asyncHandler(async (req, res) => {
  const { lng, lat, radius, limit } = req.validated?.query as NearbyQuery;

  const toilets = await findNearbyToilets(lng, lat, radius, limit);

  res.json({
    success: true,
    count: toilets.length,
    data: toilets.map(toToiletResponse),
    meta: { query: { lng, lat, radius, limit } },
  });
});

/** 获取厕所详情 (支持 Mongo _id 或 osmId, 如 "node/12345") */
export const getById = asyncHandler(async (req, res) => {
  const id = req.params.id ?? '';
  const toilet = await findToiletByIdOrOsmId(id);

  if (!toilet) {
    throw new ApiError(404, 'TOILET_NOT_FOUND', `未找到厕所: ${id}`);
  }

  res.json({ success: true, data: toToiletResponse(toilet) });
});
