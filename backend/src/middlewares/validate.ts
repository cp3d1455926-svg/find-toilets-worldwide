import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { ApiError } from '../utils/errors.js';

type Source = 'query' | 'body';

/**
 * zod 请求校验中间件。
 * 校验通过后把结果挂到 req.validated[source], 控制器从中读取。
 */
export function validate(schema: ZodType, source: Source = 'query'): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      next(
        new ApiError(400, 'VALIDATION_ERROR', '请求参数无效', {
          fields: result.error.flatten(),
        })
      );
      return;
    }
    req.validated = { ...(req.validated ?? {}), [source]: result.data };
    next();
  };
}
