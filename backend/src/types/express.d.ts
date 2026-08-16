/**
 * Express Request 全局类型扩展。
 * `validate()` 中间件校验通过后, 把解析结果挂到 req.validated 上,
 * 控制器据此读取已校验的 query / body。
 */
export {};

declare global {
  namespace Express {
    interface Request {
      validated?: {
        query?: unknown;
        body?: unknown;
      };
    }
  }
}
