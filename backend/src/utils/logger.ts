import { isProd } from '../config/env';

// 민감정보(비밀번호/토큰) 키를 자동 마스킹하는 최소 로거
const SENSITIVE = /pass(word)?|token|secret|authorization|cookie/i;

function redact(value: unknown): unknown {
  if (value && typeof value === 'object') {
    const clone: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      clone[k] = SENSITIVE.test(k) ? '[REDACTED]' : redact(v);
    }
    return clone;
  }
  return value;
}

function write(level: string, msg: string, meta?: unknown) {
  const entry = { ts: new Date().toISOString(), level, msg, ...(meta ? { meta: redact(meta) } : {}) };
  // eslint-disable-next-line no-console
  console[level === 'error' ? 'error' : 'log'](JSON.stringify(entry));
}

export const logger = {
  info: (msg: string, meta?: unknown) => write('info', msg, meta),
  warn: (msg: string, meta?: unknown) => write('warn', msg, meta),
  error: (msg: string, meta?: unknown) => write('error', msg, meta),
  debug: (msg: string, meta?: unknown) => { if (!isProd) write('debug', msg, meta); },
};
