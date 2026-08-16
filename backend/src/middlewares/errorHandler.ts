import type { ErrorRequestHandler, RequestHandler } from 'express';
import mongoose from 'mongoose';
import { ApiError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

/** 404 兜底 */
export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: `接口不存在: ${req.method} ${req.originalUrl}` },
  });
};

/** 统一错误处理: 业务错误按状态码返回, 未知错误记录日志并返回 500 */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  // 业务错误
  if (err instanceof ApiError) {
    res.status(err.status).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  // Mongoose 校验错误
  if (err instanceof mongoose.Error.ValidationError) {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: err.message },
    });
    return;
  }

  // Mongoose 类型转换错误 (非法 ObjectId 等)
  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({
      success: false,
      error: { code: 'INVALID_ID', message: `无效的 id: ${String(err.value)}` },
    });
    return;
  }

  // 唯一键冲突
  const rawCode = (err as { code?: unknown } | null)?.code;
  if (rawCode === 11000) {
    res.status(409).json({
      success: false,
      error: { code: 'DUPLICATE_KEY', message: '存在相同唯一键的记录' },
    });
    return;
  }

  // 数据库不可用
  const errName = err instanceof Error ? err.name : '';
  if (
    errName === 'MongoNetworkError' ||
    errName === 'MongoServerSelectionError' ||
    errName === 'MongoTimeoutError'
  ) {
    res.status(503).json({
      success: false,
      error: { code: 'DB_UNAVAILABLE', message: '数据库暂时不可用' },
    });
    return;
  }

  logger.error('未处理的异常', {
    method: req.method,
    url: req.originalUrl,
    error: err,
  });

  res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: '服务器内部错误' },
  });
};
