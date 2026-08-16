import { Router } from 'express';
import { getById, getNearby, nearbyQuerySchema } from '../controllers/toiletController.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

// 注意: /nearby 必须注册在 /:id 之前, 否则会被当作 id 匹配
router.get('/nearby', validate(nearbyQuerySchema, 'query'), getNearby);
router.get('/:id', getById);

export default router;
