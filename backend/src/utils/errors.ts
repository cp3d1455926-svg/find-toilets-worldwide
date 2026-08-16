/** 业务错误基类: 携带 HTTP 状态码与稳定错误码, 由 errorHandler 统一渲染 */
export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** 同步锁被占用 (另一个同步正在进行) */
export class SyncLockedError extends ApiError {
  constructor(message = '已有同步任务正在进行, 请稍后重试') {
    super(409, 'SYNC_IN_PROGRESS', message);
    this.name = 'SyncLockedError';
  }
}

/** Overpass API 调用失败 */
export class OverpassError extends ApiError {
  public readonly upstreamStatus?: number;
  /** 是否为可重试错误 (限流/过载/网络错误) */
  public readonly retryable: boolean;

  constructor(message: string, options: { status?: number; retryable?: boolean } = {}) {
    super(502, 'OVERPASS_ERROR', message);
    this.name = 'OverpassError';
    this.upstreamStatus = options.status;
    this.retryable = options.retryable ?? false;
  }
}
