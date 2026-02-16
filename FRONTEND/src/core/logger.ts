import { IS_PROD } from './env';

type LogMeta = unknown;

function write(method: 'log' | 'warn' | 'error', message: string, meta?: LogMeta) {
  if (IS_PROD && method === 'log') return;
  if (meta !== undefined) {
    console[method](message, meta);
    return;
  }
  console[method](message);
}

export const logger = {
  debug: (message: string, meta?: LogMeta) => write('log', message, meta),
  info: (message: string, meta?: LogMeta) => write('log', message, meta),
  warn: (message: string, meta?: LogMeta) => write('warn', message, meta),
  error: (message: string, meta?: LogMeta) => write('error', message, meta),
};
