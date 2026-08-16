import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';

/** 隐藏连接串中的用户名/密码, 避免泄露到日志 */
export function maskMongoUri(uri: string): string {
  try {
    const url = new URL(uri);
    if (url.username) url.username = '***';
    if (url.password) url.password = '***';
    return url.toString();
  } catch {
    return uri;
  }
}

export async function connectDB(uri: string): Promise<void> {
  mongoose.set('strictQuery', true);

  mongoose.connection.on('error', (err) => {
    logger.error('MongoDB 连接错误', { error: err });
  });
  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB 连接已断开');
  });
  mongoose.connection.on('reconnected', () => {
    logger.info('MongoDB 已重连');
  });

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  logger.info(`MongoDB 已连接: ${maskMongoUri(uri)}`);
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
  logger.info('MongoDB 连接已关闭');
}
