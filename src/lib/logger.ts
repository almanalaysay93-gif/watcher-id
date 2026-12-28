type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const REDACTED_KEYS = [
  'token',
  'password',
  'passphrase',
  'secret',
  'hash',
  'salt',
  'authorization',
  'contact_number',
  'patient_label',
  'patient_room',
  'watcher_name',
  'notes',
];

function shouldRedactKey(key: string): boolean {
  const lower = key.toLowerCase();
  return REDACTED_KEYS.some((sensitive) => lower.includes(sensitive));
}

function redactValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[TRUNCATED]';
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    const output: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      output[key] = shouldRedactKey(key) ? '[REDACTED]' : redactValue(entry, depth + 1);
    }
    return output;
  }
  return value;
}

function isDevEnvironment(): boolean {
  return typeof import.meta !== 'undefined' && Boolean(import.meta.env?.DEV);
}

function emit(level: LogLevel, scope: string, message: string, meta?: unknown): void {
  const isDev = isDevEnvironment();
  if (!isDev && (level === 'debug' || level === 'info')) {
    return;
  }

  const payload = {
    ts: new Date().toISOString(),
    level,
    scope,
    message,
    ...(meta !== undefined ? { meta: redactValue(meta) } : {}),
  };

  if (level === 'error') {
    console.error('[watcher-id]', payload);
  } else if (level === 'warn') {
    console.warn('[watcher-id]', payload);
  } else if (level === 'info') {
    console.info('[watcher-id]', payload);
  } else {
    console.debug('[watcher-id]', payload);
  }
}

export const logger = {
  debug: (scope: string, message: string, meta?: unknown): void =>
    emit('debug', scope, message, meta),
  info: (scope: string, message: string, meta?: unknown): void =>
    emit('info', scope, message, meta),
  warn: (scope: string, message: string, meta?: unknown): void =>
    emit('warn', scope, message, meta),
  error: (scope: string, message: string, meta?: unknown): void =>
    emit('error', scope, message, meta),
};
