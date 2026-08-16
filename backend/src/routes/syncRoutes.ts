import { Router } from 'express';
import { sync, syncBodySchema } from '../controllers/syncController.js';
import { syncLimiter } from '../middlewares/rateLimiter.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

router.post('/', syncLimiter, validate(syncBodySchema, 'body'), sync);

export default router;
